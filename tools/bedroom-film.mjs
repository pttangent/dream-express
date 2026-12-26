// Capture the actual WebGL room at a controlled simulation rate, even
// where a screenshot takes longer than the interval between two frames.
// FFMPEG=/path/to/ffmpeg URL=http://localhost:5177 node tools/bedroom-film.mjs
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'

const width=Number(process.env.W||1280),height=Number(process.env.H||720)
const fps=Number(process.env.FPS||24),duration=Number(process.env.SEC||13)
const dir=process.env.DIR||'.work/film'
const host=process.env.URL||'http://localhost:5177'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const output=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-framerate',String(fps),
  '-f','image2pipe','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-preset','fast','-threads','3','-crf','16','-vf','format=yuv420p','-movflags','+faststart',dir+'/fan.mp4'],
  {stdio:['pipe','inherit','inherit']})
const result=once(output,'exit')
try {
  const page=await browser.newPage({viewport:{width,height}})
  const error=[]
  page.on('pageerror',e=>{error.push(e.message);console.error(e.stack)})
  page.on('console',m=>{if(m.type()==='error')error.push(m.text())})
  await page.goto(host+'/?study&room=5&capture&time=0')
  await page.waitForSelector('body[data-drawn=true]',{timeout:55000,state:'attached'})
  await page.evaluate(async()=>{
    const {player:cam,current:{p,gear}}=study
    p.eyeHeight=1.091
    cam.position.set(.861,1.091,.564)
    cam.lookAt(2.078,.932,-.817)
    cam.fov=48.3;cam.updateProjectionMatrix()
    gear.fan.state.swing=-Math.PI/2
    gear.fan.state.sweeping=false
    gear.fan.state.setting=0
    gear.fan.state.power=0
    for(let i=0;i<60;i++)await new Promise(requestAnimationFrame)
  })
  const metrics=[]
  for(let k=0;k<duration*fps;k++){
    if(error.length)throw new Error(error[0].slice(0,350))
    const [jpeg,power,turn,load]=await page.evaluate(async({k,fps})=>{
      const {current:{gear,scene}}=study
      if(k===fps)gear.fan.press(3)
      if(k===4*fps)gear.fan.press(4)
      if(k===10*fps)gear.fan.press(0)
      study.time=k/fps
      await new Promise(requestAnimationFrame)
      const data=await new Promise(res=>requestAnimationFrame(()=>res(study.renderer.domElement.toDataURL('image/jpeg',.959))))
      return [data.slice(data.indexOf(',')+1),gear.fan.state.power,gear.fan.state.yaw,
        scene.getObjectByName('Voile 0 -1').userData.strip.impulse]
    },{k,fps})
    metrics.push([k/fps,power,turn,load].map(x=>x.toFixed(4)).join(','))
    const buf=Buffer.from(jpeg,'base64')
    if(k%fps===0){
      console.log(k/fps,metrics.at(-1))
      await writeFile(dir+'/sample-'+(k/fps)+'.jpg',buf)
    }
    if(!output.stdin.write(buf))await once(output.stdin,'drain')
  }
  await writeFile(dir+'/capture.csv','seconds,fan,yaw,pressure\n'+metrics.join('\n')+'\n')
}finally{
  output.stdin.end()
  await browser.close()
}
if((await result)[0]!==0)process.exitCode=1
