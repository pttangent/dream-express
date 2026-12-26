// A matched pair from the live renderer. Same instant, light, ambient draft,
// exposure and camera for both runs. Only the fan switch is changed.
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const host=process.env.URL||'http://localhost:5177'
const dir=process.env.DIR||'.work/fan-light'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const pairs=[]
try{
  for(const strength of [0,3]){
    const page=await browser.newPage({viewport:{width:1024,height:648},reducedMotion:'no-preference'})
    const errors=[]
    page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,560))})
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(host+'/?study&room=5&time=0&capture&ev=1.12')
    await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
    const result=await page.evaluate(async({strength})=>{
      const f=()=>new Promise(requestAnimationFrame)
      const {player:cam,current:{p,scene,gear},renderer}=study
      const fan=gear.fan.state
      fan.sweeping=false;fan.swing=-Math.PI/2;fan.setting=strength;fan.power=0
      const get=(eye,to,fov)=>{
        p.eyeHeight=eye[1];cam.position.set(...eye);cam.lookAt(...to);cam.fov=fov;cam.updateProjectionMatrix()
      }
      const curtain=scene.getObjectByName('Voile 0 -1')
      get([.815,1.115,.602],[2.046,.976,-.791],49)
      const times=[]
      for(let i=1;i<=78;i++){
        study.time=i/30;times.push(await f())
      }
      await f()
      const photo=async()=>await new Promise(resolve=>requestAnimationFrame(()=>resolve(renderer.domElement.toDataURL('image/png').split(',')[1])))
      const cloth=await photo()
      const samples=[]
      const pos=curtain.geometry.attributes.position
      for(let i=0;i<pos.count;i+=5)samples.push(pos.getX(i),pos.getY(i),pos.getZ(i))
      get([-.732,1.248,2.236],[-.39,.024,1.154],49)
      for(let j=0;j<5;j++)await f()
      const shadow=await photo()
      const rate=(times.length-8)/(times.at(-1)-times[7])*1000
      return {shadow,samples,cloth,rate,load:curtain.userData.strip.impulse}
    },{strength})
    assert.deepEqual(errors,[])
    pairs.push(result)
    for(const s of ['cloth','shadow'])await writeFile(dir+'/'+s+'-'+strength+'.png',Buffer.from(result[s],'base64'))
    console.log(strength, {fps:result.rate,pressure:result.load})
    await page.close()
  }
  const page=await browser.newPage()
  const compare=async k=>page.evaluate(async images=>{
    const read=async data=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.width;canvas.height=img.height
      const g=canvas.getContext('2d');g.drawImage(img,0,0)
      return g.getImageData(0,0,img.width,img.height).data
    }
    const [a,b]=await Promise.all(images.map(read))
    let changed=0,max=0,sum=0
    for(let i=0;i<a.length;i+=4){
      const diff=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
      if(diff>12)changed++
      sum+=diff;max=Math.max(diff,max)
    }
    return {pixels:a.length/4,changed,mean:4*sum/(3*a.length),peak:max/3}
  },pairs.map(p=>p[k]))
  const diff=pairs[1].samples.map((v,i)=>v-pairs[0].samples[i])
  let max=0
  for(let j=0;j<diff.length;j+=3)max=Math.max(max,Math.hypot(diff[j],diff[j+1],diff[j+2]))
  const report={seconds:2.6,peakOffsetMM:max*1000,cloth:await compare('cloth'),rug:await compare('shadow')}
  console.log(report)
  await writeFile(dir+'/same-instant.json',JSON.stringify(report,null,2))
  assert(max>.06)
  assert(report.rug.changed>500)
}finally{await browser.close()}
