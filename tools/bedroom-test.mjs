// Exercise real input through the canvas and check the coupled objects,
// independent of frame rate and user preferences on the host.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const host=process.env.URL||'http://localhost:5177'
const mobile=!!Number(process.env.MOBILE)
const width=mobile?428:1280,height=mobile?866:744
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){console.log(m.text().slice(0,800));errors.push(m.text().slice(0,200))}})
  await page.goto(host+'/?study&room=5')
  await page.waitForSelector('body[data-drawn=true]',{timeout:45000,state:'attached'})
  const frames=async n=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},n)
  const look=async(eye,to)=>{
    await page.evaluate(({eye,to})=>{
      const {player:cam,current:{p}}=study
      p.eyeHeight=eye[1];cam.position.set(...eye);cam.lookAt(...to);cam.updateMatrixWorld()
    },{eye,to})
    await frames(4)
  }
  const hit=async()=>{
    if(mobile)await page.touchscreen.tap(width*.5,height*.5)
    else await page.mouse.click(width*.5,height*.5)
    await frames(3)
  }
  const inspect=()=>page.evaluate(()=>{
    const {gear:g,scene}=study.current
    const pose=scene.getObjectByName('Voile 0 -1').geometry.attributes.position
    const p=pose.count-1
    return {n:g.fan.state.setting,power:g.fan.state.power,yaw:g.fan.state.yaw,rotor:g.fan.state.rotor,
      time:g.fan.state.t,hem:[pose.getX(p),pose.getY(p),pose.getZ(p)],lamp:g.lamp.on,
      channels:Object.fromEntries(Object.entries(g.displays).map(([k,d])=>[k,JSON.stringify(d.state)]))}
  })
  const f0=await inspect()
  await look([.925,1.126,-1.57],[1.704,1.065,-.579])
  for(const expected of [3,0,1,2]){
    await hit()
    const f1=await inspect()
    assert.equal(f1.n,expected,'four position fan control')
    if(!expected){
      await page.waitForFunction(()=>study.current.gear.fan.state.power<.23)
      const f2=await inspect()
      assert(f2.power<f1.power)
    }
  }
  console.log('Fan 2→3→0→1→2, deceleration OK')
  const f=await inspect()
  assert(f.rotor!==f0.rotor&&f.yaw!==f0.yaw)
  assert(Math.hypot(...f.hem.map((v,i)=>v-f0.hem[i]))>1e-5)
  console.log('Hem',f0.hem,f.hem)
  await look([1.161,1.25,-3.13],[2.021,1.083,-3.044])
  await hit();assert.equal((await inspect()).lamp,false)
  await hit();assert.equal((await inspect()).lamp,true)
  console.log('Nickel switch off/on OK')
  for(const [key,eye,to] of [
    ['Stereo',[.572,1.143,1.572],[1.706,.927,.767]],
    ['Portable',[-1.074,.903,1.061],[-2.006,.871,1.059]],
    ['Desktop',[1.35,1.098,-2.39],[2.186,1.056,-2.588]],
    ['Loft',[-1,1.139,-4.591],[-2.254,1.128,-4.994]]
  ]){
    if(!f.channels[key])continue
    await look(eye,to)
    // the computer runs a program of his own: a key starts it
    if(key==='Desktop'){assert.equal(await page.evaluate(()=>study.current.live.sky.on),false);await hit();assert.equal(await page.evaluate(()=>study.current.live.sky.on),true);await page.waitForTimeout(1300);await page.keyboard.down('s');await page.waitForTimeout(1500);await page.keyboard.up('s');console.log(key,'OK');continue}   // one sat down to it; and gets up
    const start=(await inspect()).channels[key]
    await hit()
    const end=(await inspect()).channels[key]
    if(key==='Stereo')assert.equal(JSON.parse(end).taps,JSON.parse(start).taps+1)
    else assert.notEqual(JSON.parse(start).channel,JSON.parse(end).channel,key+' channel')
    console.log(key,'OK')
  }
  if(!mobile){
    await look([0,1.116,3.876],[0,1.116,-12])
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    // round what lies about, and past the ship
    for(const [x,z] of [[.5,-1.6],[.1,-3.4],[.45,-5.4],[.3,-7.2],[1.2,-8.6],[1.15,-9.8],[.5,-11.6],[0,-14.3]])
      await page.waitForFunction(([x,z])=>{const c=study.player,dx=x-c.position.x,dz=z-c.position.z;c.rotation.set(0,Math.atan2(-dx,-dz),0);return Math.hypot(dx,dz)<.3},[x,z],{timeout:12000,polling:30})
    await page.keyboard.up('w');await page.keyboard.up('Shift')
    console.log('Walk through to door OK')
  }
  assert.equal(errors.length,0)
  console.log(mobile?'Touch':'Mouse', 'passed')
}finally{await browser.close()}
