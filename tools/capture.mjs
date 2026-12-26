import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const w=Number(process.env.W||1280),h=Number(process.env.H||Math.round(w*9/16)),mobile=process.env.MOBILE==='1'
const host=process.env.URL||'http://localhost:5177'
try{
 const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile})
 let errors=[]
 page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 page.on('console',m=>{if(['error','warning'].includes(m.type())){console.log(m.text().slice(0,950));errors.push(m.text())}})
 let i=0
 for(let arg of process.argv.slice(2)){
   const name=process.env.BY_ROOM?arg.split("&")[0]:arg.includes('&')?++i:arg
   await page.goto(host+'/?study&room='+arg)
   await page.waitForSelector('body[data-drawn=true]',{timeout:20000,state:'attached'})
   await page.waitForTimeout(Number(process.env.SETTLE||680))
   const info=await page.evaluate(async()=>{
     const t=performance.now()
     for(let i=0;i<15;i++)await new Promise(requestAnimationFrame)
     const {render,memory}=study.renderer.info
     return [study.current.p.id,render.calls,render.triangles,memory.textures,(15000/(performance.now()-t)).toFixed(1)+' fps']
   })
   console.log(info)
   if(process.env.LENS){
     const lens=await page.evaluate(()=>({
       room:study.current.p.id,eye:study.camera.position.toArray(),quaternion:study.camera.quaternion.toArray(),
       verticalFOV:study.camera.fov,aspect:study.camera.aspect,clip:[study.camera.near,study.camera.far],
       width:study.renderer.domElement.width,height:study.renderer.domElement.height
     }))
     const {writeFile}=await import('node:fs/promises')
     await writeFile((process.env.DIR||'.work')+'/'+(process.env.PREFIX||'proof')+name+'.json',JSON.stringify(lens,null,2))
   }
   await page.screenshot({path:(process.env.DIR||'.work')+'/'+(process.env.PREFIX||'proof')+name+'.png'})
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
