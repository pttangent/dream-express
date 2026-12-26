// Scan the real platform perpendicular to the track, starting just beyond the sill.
// node tools/last-platform.mjs
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
import {FLOOR,SKIN} from '../src/stationPlan.js'
const server=await createServer({logLevel:'error',server:{hmr:false,watch:null},plugins:[{
  name:'platform-scan',enforce:'pre',transform(code,id){
    if(id.endsWith('/main.js'))return code.replace('window.study={','window.study={draw,T,')
  }
}]})
await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--ignore-gpu-blocklist']})
try{
  const p=await b.newPage()
  p.on('pageerror',console.error)
  await p.goto(server.resolvedUrls.local[0]+'?study&capture&room=0')
  await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
  const data=await p.evaluate(({floor,skin})=>{
    const {draw,T,renderer:r,current:w}=study,gl=r.getContext()
    const n=1024,h=768,width=32
    r.setAnimationLoop(null);r.setPixelRatio(1);r.setSize(width,h,false)
    w.p.vignette=w.p.grain=0
    const cam=new T.PerspectiveCamera(90,width/h,.03,160)
    cam.rotation.y=Math.PI
    const canvas=document.createElement('canvas');canvas.width=n;canvas.height=h
    const g=canvas.getContext('2d'),out=g.createImageData(n,h),col=new Uint8Array(h*4)
    for(let i=0;i<n;i++){
      cam.position.set(24*((i+.5)/n-.5),floor+1.5,skin+.095)
      cam.updateMatrixWorld(true)
      draw(w,cam,.016,0,30,w.p.exposure,null)
      r.setRenderTarget(null);gl.readPixels(width/2,0,1,h,gl.RGBA,gl.UNSIGNED_BYTE,col)
      for(let j=0;j<h;j++)out.data.set(col.subarray(j*4,j*4+4),((h-1-j)*n+i)*4)
    }
    g.putImageData(out,0,0)
    return canvas.toDataURL('image/webp',.94).split(',')[1]
  },{floor:FLOOR,skin:SKIN})
  await writeFile('public/last/platform.webp',Buffer.from(data,'base64'))
}finally{await b.close();await server.close()}
