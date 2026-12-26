import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':'d3d11'),'--ignore-gpu-blocklist']})
const root=process.env.URL||'http://localhost:5177/'
const dest=process.env.DIR||'.work'
mkdirSync(dest,{recursive:true})
const results={}
try{
 for(const mobile of [false,true]){
   const width=mobile?393:1600,height=mobile?852:900
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile})
   const errors=[]
   page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,850))}})
   await page.goto(root+'?room=4&study')
   await page.waitForSelector('body[data-drawn=true]',{timeout:16000,state:'attached'})
   await page.waitForTimeout(550)
   const mode=mobile?'touch':'desktop'
   const start=await page.evaluate(()=>{
     const s=study.current.pit
     window.trace={toss:[],tube:[],peak:0}
     for(const key of ['throwBall','launch']){
       const original=s[key]
       s[key]=function(id,...args){
         window.trace[key==='launch'?'tube':'toss'].push(id)
         return original.call(s,id,...args)
       }
     }
     window.sample=function(){
       window.trace.peak=Math.max(window.trace.peak,s.liveCount)
       requestAnimationFrame(window.sample)
     }
     sample()
     return {canvas:[study.renderer.domElement.width,study.renderer.domElement.height],initial:s.liveCount,balls:s.count}
   })
   const click=async(x,y)=>mobile?page.touchscreen.tap(x*width,y*height):page.mouse.click(x*width,y*height)
   const stat=()=>page.evaluate(()=>({...window.trace,live:study.current.pit.liveCount,tests:study.current.pit.tests}))
   assert.equal(start.initial,0)
   for(const x of [.51,.425,.585,.394]){
     await click(x,.817)
     if((await stat()).toss.length)break
   }
   await page.waitForTimeout(180)
   const touch=await stat()
   assert.ok(touch.toss.length>0,'A pointer should hit a foreground ball')
   await page.screenshot({path:dest+'/throw-'+mode+'.png'})
   await page.waitForTimeout(1180)
   // The same point is in the throat of the slide from the starting camera.
   const coords=await page.evaluate(()=>{
     const c=study.camera,p=c.position.clone().set(1.217,1.52,.245).project(c)
     return [(1+p.x)*.5,(1-p.y)*.5]
   })
   for(let t=0;t<4;t++){
     await click(Math.min(.957,coords[0]),coords[1])
     await page.waitForTimeout(315)
   }
   await page.waitForTimeout(1300)
   const tube=await stat()
   console.log('Input',mode,tube)
   // whoever is up there answers every knock, and has sent one down of their own accord
   assert.ok(tube.tube.length>=4,'The slide should send a ball down for every click/tap')
   await page.screenshot({path:dest+'/chute-'+mode+'.png'})
   // What follows measures one visitor alone in the bed.
   await page.evaluate(()=>study.current.live.go('gone'))
   await page.waitForTimeout(1900)
   const initialZ=await page.evaluate(()=>study.camera.position.z)
   await page.evaluate(()=>{
     window.log={frames:[],cpu:[],awake:[],tests:[],t0:performance.now()}
     const s=study.current
     const tick=s.tick
     let last=performance.now()
     s.tick=function(...args){
       const now=performance.now()
       tick.apply(s,args)
       log.cpu.push(performance.now()-now)
       log.frames.push(now-last);last=now
       log.awake.push(s.pit.liveCount);log.tests.push(s.pit.tests)
     }
     window.finish=()=>{
       s.tick=tick
       const stats=arr=>{
         const a=arr.slice(3).sort((a,b)=>a-b)
         return {mean:+(a.reduce((a,b)=>a+b,0)/a.length).toFixed(3),p95:+a[Math.floor(a.length*.95)].toFixed(3),peak:+a.at(-1).toFixed(3)}
       }
       const frame=stats(log.frames)
       return {camera:study.camera.position.toArray(),frame,fps:+(1000/frame.mean).toFixed(1),physicsAndUploadsMs:stats(log.cpu),awake:stats(log.awake),tests:stats(log.tests),drawCalls:study.renderer.info.render.calls,triangles:study.renderer.info.render.triangles}
     }
   })
   if(mobile){
     const {x,y,width:w,height:h}=await page.locator('#joystick').boundingBox()
     const session=await page.context().newCDPSession(page)
     const pt={x:x+w/2,y:y+h/2}
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
     await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pt.x,y:pt.y-53}]})
     await page.waitForTimeout(3370)
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }else{
     await page.keyboard.down('w')
     await page.waitForTimeout(2180)
     await page.keyboard.down('Shift')
     await page.waitForTimeout(3600)
     await page.keyboard.up('w')
     await page.keyboard.up('Shift')
   }
   const travel=await page.evaluate(()=>finish())
   assert.ok(initialZ-travel.camera[2]>(mobile?4:13),'Walk through the bed')
   await page.waitForTimeout(4500)
   const after=await stat()
   console.log(mode,start,travel,after)
   results[mode]={...start,...travel,after}
   assert.equal(after.live,0,'The pool should return to sleep')
   assert.equal(errors.length,0)
   await page.close()
 }
 writeFileSync(dest+'/interaction.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
