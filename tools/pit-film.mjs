// Capture the live WebGL canvas, including the moving contact geometry.
// No camera cuts or synthetic frames. Launch with an existing Vite server.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const host=process.env.URL||'http://localhost:5177/'
const output=process.env.DIR||'docs/kidcore'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>console.error(e))
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1000))})
  await p.goto(host+'?room=4&study&capture')
  await p.waitForSelector('body[data-drawn=true]',{state:'attached'})
  await p.waitForFunction(()=>study.current.pit.liveCount===0,null,{timeout:8500})
  await p.waitForTimeout(580)
  const video=await p.evaluate(async()=>{
    const c=document.querySelector('body>canvas')
    const stream=c.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.42002a',videoBitsPerSecond:11000000})
    const done=new Promise(ok=>{const parts=[];rec.ondataavailable=e=>parts.push(e.data)
      rec.onstop=()=>{const reader=new FileReader();reader.onloadend=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(parts,{type:'video/mp4'}))}})
    const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
    const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
    const click=(x,y)=>{
      const opts={clientX:x*innerWidth,clientY:y*innerHeight,pointerId:55,pointerType:'mouse'}
      // pointer capture requires a real hardware pointer. For the film,
      // directly call the exact interaction callback with a projected ray.
      const cam=study.camera,V=cam.position.constructor
      const origin=cam.position.clone()
      const direction=new V(x*2-1,1-y*2,.5).unproject(cam).sub(origin).normalize()
      const target=study.current.pit.pick(origin,direction,5.5)
      if(target.id>=0)study.current.pit.throwBall(target.id,direction.x,direction.z)
    }
    const look=async(yaw,pitch,ms)=>{
      const r=study.player.rotation,y=r.y,x=r.x,t0=performance.now()
      while(true){
        const t=Math.min(1,(performance.now()-t0)/ms),s=t*t*(3-2*t)
        r.set(x+(pitch-x)*s,y+(yaw-y)*s,0,'YXZ')
        if(t===1)break
        await new Promise(requestAnimationFrame)
      }
    }
    rec.start()
    await wait(400)
    key('KeyW')
    await wait(1800)
    key('KeyW',false)
    await wait(180)
    await look(1.566,-.148,1270)
    key('KeyD')
    await wait(500)
    key('KeyC')
    await wait(1480)
    key('KeyC')
    await wait(490)
    key('KeyD',false)
    await look(3.092,-.087,1500)
    key('KeyS')
    await wait(1320)
    key('KeyS',false)
    await wait(650)
    await wait(490)
    click(.47,.78)
    await wait(1350)
    rec.stop()
    return done
  })
  const file=output+'/walk.mp4'
  writeFileSync(file,Buffer.from(video,'base64'))
  console.log(file,Math.round(video.length*.75/1024)+' KiB')
  // Decode one frame to guard against unsupported or empty H.264 output.
  console.log(await p.evaluate(async payload=>{
    const bytes=Uint8Array.from(atob(payload),ch=>ch.charCodeAt(0))
    const v=document.createElement('video')
    const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
    const ready=new Promise((ok,bad)=>{v.onloadedmetadata=ok;v.onerror=()=>bad('decode error')})
    v.src=url;await ready
    const seek=new Promise(ok=>v.onseeked=ok)
    v.currentTime=1.35;await seek
    const result={width:v.videoWidth,height:v.videoHeight,length:v.duration}
    const probe=document.createElement('canvas');probe.width=32;probe.height=18
    const ctx=probe.getContext('2d');ctx.drawImage(v,0,0,32,18)
    const pixels=ctx.getImageData(0,0,32,18).data
    if(!pixels.some((x,i)=>i%4!==3&&x>64))throw new Error('Empty stream')
    URL.revokeObjectURL(url);return result
  },video))
}finally{await browser.close()}
