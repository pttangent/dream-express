// Exercise the real controls from a fresh visit. Study exposes the camera for
// measurements only. No pose changes, free travel or pre-unlocked doors.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const host=process.env.HOST||'http://localhost:5215/'
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'),'--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1100,height:690}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(60000)
  const ready=()=>page.waitForSelector('body.ready[data-drawn=true]:not(.travel)',{state:'attached'})
  const enter=id=>page.waitForFunction(id=>study.current.p.id===id&&!study.moving,id)
  await page.goto(host+'?study&lock')
  await ready()
  await page.keyboard.press('Escape')
  const toggle=async(id,on)=>{
    await page.locator(id).click()
    await page.waitForFunction(([id,on])=>{
      const state=id==='#screen'?!!document.fullscreenElement:id==='#soundEnabled'?localStorage.dreamMuted==='0':localStorage.dreamSpatial==='1'
      return state===on&&document.querySelector(id).checked===on
    },[id,on])
  }
  assert.ok(await page.locator('#soundEnabled').isChecked())
  await toggle('#soundEnabled',false)
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
  await toggle('#spatial',false)
  await toggle('#soundEnabled',true)
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false')
  await toggle('#spatial',true)
  if(await page.evaluate(()=>document.fullscreenEnabled)){
    await toggle('#screen',true)
    await toggle('#screen',false)
  }
  console.log('✓ ticket controls')
  await page.locator('#close').click()
  if(!await page.evaluate(()=>!!document.pointerLockElement))await page.mouse.click(900,345)
  await page.waitForFunction(()=>!!document.pointerLockElement)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>study.player.position.x>-.12)
  await page.keyboard.up('w')
  await face(0)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>study.moving)
  await page.keyboard.up('w')
  await enter(11)
  console.log('✓ boarded from platform',await page.evaluate(()=>[study.player.position.toArray(),study.player.rotation.y]))
  async function face(yaw){
    await page.evaluate(yaw=>{
      const delta=Math.round((study.player.rotation.y-yaw)/.0021)
      for(let i=0;i<16;i++){
        const movementX=Math.round(delta*(i+1)/16)-Math.round(delta*i/16)
        document.dispatchEvent(new MouseEvent('mousemove',{movementX}))
      }
    },yaw)
  }
  await face(Math.PI/2)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>study.player.position.x<.06)
  await page.keyboard.up('w')
  await face(0)
  console.log('aisle',await page.evaluate(()=>[study.player.position.toArray(),study.player.rotation.y]))
  await page.keyboard.down('w')
  await page.waitForFunction(()=>document.querySelector('#toast.show')?.textContent.includes('點門蓋章'))
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  assert.equal(await page.evaluate(()=>study.shut),true)
  await page.mouse.down();await page.mouse.up()
  await page.waitForFunction(()=>!study.shut)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>study.moving)
  await page.keyboard.up('w')
  await enter(1)
  console.log('✓ stamped at the threshold and entered Bloomcore')
  await page.goto(host+'?study&room=0')
  await ready()
  await page.goto(host+'?study&room=11')
  await ready()
  assert.equal(await page.evaluate(()=>study.current.gear.lock.open&&!study.shut),true)
  assert.deepEqual(errors,[])
  console.log('✓ stamp restored on a new trip')
}finally{await browser.close()}
