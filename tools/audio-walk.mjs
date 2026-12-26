// HOST=http://127.0.0.1:5173/ node tools/audio-walk.mjs
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
try{
  const page=await browser.newPage({viewport:{width:880,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.contacts=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop)contacts.push(this.buffer.duration)
      return start.apply(this,args)
    }
  })
  const load=async id=>{
    await page.goto((process.env.HOST||'http://127.0.0.1:5173/')+'?study&room='+id)
    await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
  }
  const move=async(x,z,d)=>{
    await page.evaluate(([x,z])=>{
      study.player.position.x=x;study.player.position.z=z;study.player.rotation.set(0,0,0)
    },[x,z])
    await page.waitForTimeout(240)
    await page.evaluate(()=>{contacts.length=0})
    await page.keyboard.down('w')
    try{await page.waitForFunction(limit=>study.player.position.z<limit,z-d,{timeout:12000})}
    finally{await page.keyboard.up('w')}
    return page.evaluate(()=>contacts)
  }
  await load(1)
  const mode=page.locator('#spatial'),sound=page.locator('#soundEnabled'),hud=page.locator('#sound')
  const prefs=()=>page.evaluate(()=>[localStorage.dreamMuted,localStorage.dreamSpatial])
  assert.equal(await hud.getAttribute('aria-label'),'空間音效')
  assert.equal(await hud.getAttribute('aria-pressed'),'true')
  await hud.click()
  assert.deepEqual(await prefs(),[undefined,'0'])
  await page.keyboard.press('m')
  assert.deepEqual(await prefs(),['1','0'])
  await page.keyboard.press('e')
  assert.equal(await hud.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await prefs(),['1','1'])
  await page.keyboard.press('Escape')
  assert.deepEqual(await page.locator('.ticket-controls input[type=checkbox]').evaluateAll(boxes=>boxes.map(b=>b.id)),['soundEnabled','spatial','screen'])
  assert.ok(!await sound.isChecked()&&await mode.isChecked())
  await mode.click()
  assert.deepEqual(await prefs(),['1','0'])
  await page.keyboard.press('m')
  assert.ok(await sound.isChecked()&&!await mode.isChecked())
  assert.deepEqual(await prefs(),['0','0'])
  await page.locator('#close').click()
  console.log('HUD, keyboard, checkboxes and independent preferences OK')
  const floor=await page.evaluate(()=>{
    const g=study.current.gear,surface=g.surface
    window.layers=[]
    g.surface=(x,z)=>{
      const layer=surface(x,z)
      layers.push([layer.soil,layer.brush])
      return layer
    }
    const front=surface(.1,2),bed=surface(1.6,-8)
    return [front.soil,front.brush,bed.soil,bed.brush]
  })
  assert.deepEqual(floor.slice(0,3),[0,0,1])
  assert.ok(floor[3]>.5)
  await move(0,3.1,1.35);await move(1.6,-7,1.8)
  const layers=await page.evaluate(()=>layers)
  assert.ok(layers.some(([s,b])=>!s&&!b)&&layers.some(([s,b])=>s===1&&b>.5))
  console.log('oak, soil, brush',layers)
  await load(3)
  await page.keyboard.press('Escape')
  assert.ok(await sound.isChecked()&&!await mode.isChecked())
  await mode.click()
  assert.ok(await mode.isChecked())
  await page.locator('#close').click()
  await page.evaluate(()=>{
    const g=study.current.gear,sound=g.sound
    window.waves=[]
    g.sound=(name,k,at,step)=>{
      if(name==='ford')waves.push([step.depth,step.pace,at])
      return sound(name,k,at,step)
    }
  })
  const splashes=await move(-.7,3.32,4.6)
  const waves=await page.evaluate(()=>waves)
  assert.ok(waves.some(([d])=>d>0&&d<.9)&&waves.some(([d])=>d>.999))
  assert.ok(waves.every(([d,p,pan],i)=>p>0&&(!i||pan*waves[i-1][2]<0)))
  assert.equal(splashes.filter(d=>Math.abs(d-.62)<.0001).length,waves.length)
  console.log('water depth, speed, pan',waves)
  await load(9)
  // Parallel lines on and off the worn path. Count grains, not frames.
  const path=await move(1.65,.05,2.6),grass=await move(-1.93,3.4,2.6)
  console.log('surface grains',path.length,grass.length)
  assert.ok(path.length>0&&grass.length>path.length,'more blade contacts off the path')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
