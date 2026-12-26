import {chromium} from 'playwright'
import fs from 'node:fs'
// Films a carriage frame by frame on a fixed clock, so the picture is smooth whatever the speed.
//   ROOM=2 node tools/room-film.mjs out.mp4 seconds 'x,y,z>x,y,z|...' (camera places, evenly spaced in time)
const [out,secs,path]=process.argv.slice(2),fps=+(process.env.FPS||30),W=+(process.env.W||1280),H=+(process.env.H||720)
const keys=path.split('|').map(k=>k.split('>').map(q=>q.split(',').map(Number))),dir=out+'.frames'
fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const pg=await b.newPage({viewport:{width:W,height:H}});pg.on('pageerror',e=>console.log(e.message))
await pg.goto((process.env.URL||'http://localhost:5183')+'/?capture&study&time=0&room='+(process.env.ROOM||2)+(process.env.EXTRA||''))
await pg.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
const n=Math.round(secs*fps),sm=t=>t*t*(3-2*t)
for(let i=-20;i<n;i++){
  const u=Math.max(0,i)/Math.max(1,n-1)*(keys.length-1),k=Math.min(keys.length-2,Math.floor(u)),t=keys.length>2?u-k:sm(u-k)
  const a=keys[Math.max(0,k)],c=keys[Math.min(keys.length-1,k+1)],mix=(p,q)=>p.map((v,j)=>v+(q[j]-v)*t)
  await pg.evaluate(async([eye,to,time])=>{const s=window.study;s.time=time;s.current.p.eyeHeight=eye[1];s.current.p.stand=null;s.player.position.set(...eye);s.player.lookAt(...to);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[mix(a[0],c[0]),mix(a[1],c[1]),(i+20)/fps])
  if(i>=0)fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',await pg.screenshot({type:'jpeg',quality:92}))
}
// Put together in the browser: this needs no other program.
const q=await b.newPage();await q.setContent('<canvas width='+W+' height='+H+'></canvas>')
await q.exposeFunction('frameAt',i=>fs.readFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg').toString('base64'))
const data=await q.evaluate(async([n,fps])=>{
  const c=document.querySelector('canvas'),g=c.getContext('2d'),all=[]
  for(let i=0;i<n;i++){const m=new Image();m.src='data:image/jpeg;base64,'+await frameAt(i);await m.decode();all.push(m)}
  const r=new MediaRecorder(c.captureStream(fps),{mimeType:'video/mp4;codecs=avc1.640028',videoBitsPerSecond:9e6}),parts=[]
  r.ondataavailable=e=>parts.push(e.data);g.drawImage(all[0],0,0);r.start()
  const t0=performance.now();await new Promise(ok=>{const f=()=>{const i=Math.floor((performance.now()-t0)/1000*fps);if(i>=n)return ok();g.drawImage(all[i],0,0);requestAnimationFrame(f)};f()})
  await new Promise(ok=>{r.onstop=ok;r.stop()})
  return await new Promise(ok=>{const f=new FileReader();f.onloadend=()=>ok(f.result.split(',')[1]);f.readAsDataURL(new Blob(parts))})
},[n,fps])
fs.writeFileSync(out,Buffer.from(data,'base64'));fs.rmSync(dir,{recursive:true});await b.close()
