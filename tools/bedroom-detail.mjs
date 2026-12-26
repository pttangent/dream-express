// Run against a local Vite development instance of this source tree.
// URL=http://localhost:5177 node tools/bedroom-detail.mjs 128
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {deflateSync} from 'node:zlib'
import {mkdir,readFile,writeFile,rename,open} from 'node:fs/promises'

const host=new URL(process.env.URL||'http://localhost:5177')
if(!['localhost','127.0.0.1','[::1]'].includes(host.hostname))throw Error('Pass the local development URL')
const spp=process.argv[2]||'128'
const geom='.work/room5-detail.bin',output='.work/room5-visibility.bin',info='.work/room5-index.json'
await mkdir('.work',{recursive:true})
execFileSync('bash',['tools/compile.sh','contact'],{stdio:'inherit'})
if(!process.env.REUSE){
  const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
  const file=await open(geom,'w')
  try{
    const page=await browser.newPage({viewport:{width:720,height:422}})
    await page.exposeFunction('takeChunk',async data=>{await file.write(Buffer.from(data,'base64'))})
    await page.goto(new URL('/?capture&room=5&time=0&study&noContacts',host).href)
    await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
    const index=await page.evaluate(async()=>{
      const {contactLayout,detailMeshes}=await import('/src/bedroomContact.js')
      const {scene,p:plan}=study.current
      const items=detailMeshes(scene,plan),{rects,w,h}=contactLayout(plan)
      let size=0,nv=0,ni=0
      for(const {o,atlas,count} of items){
        if(!atlas)size+=count
        nv+=count;ni+=o.geometry.index?.count||count
      }
      const header=new Uint32Array([w,h,rects.length,size,nv,ni/3])
      const tiles=new Float32Array(rects.flatMap(q=>[...q.p,...q.a,...q.b,...q.s,q.x,q.y,q.w,q.h]))
      const points=new Float32Array(size*6),v=new Float32Array(nv*3),indices=new Uint32Array(ni)
      let pv=0,k=0,offset=0
      const world=study.player.position.clone()
      const im=study.player.matrix.clone()
      const integer=new Uint32Array(1)
      const table=[]
      for(const {o,atlas,count,signature} of items){
        const g=o.geometry,{position:a,normal:n}=g.attributes
        const mat=o.matrixWorld,index=g.index
        im.copy(mat).invert().transpose()
        table.push({item:o.name,signature,count,atlas})
        for(let i=0;i<count;i++){
          world.fromBufferAttribute(a,i).applyMatrix4(mat).toArray(v,(offset+i)*3)
          if(atlas)continue
          world.toArray(points,pv)
          world.fromBufferAttribute(n,i).transformDirection(im).toArray(points,pv+3)
          pv+=6
        }
        const end=index?.count||count
        for(let i=0;i<end;i++)indices[k++]=offset+(index?index.getX(i):i)
        offset+=count
      }
      for(const array of [header,tiles,points,v,indices]){
        const bytes=new Uint8Array(array.buffer)
        for(let j=0;j<bytes.length;j+=524288){
          const part=bytes.subarray(j,Math.min(bytes.length,j+524288))
          let s=''
          for(let off=0;off<part.length;off+=16384)s+=String.fromCharCode(...part.subarray(off,off+16384))
          await window.takeChunk(btoa(s))
        }
      }
      return {table,w,h,size}
    })
    await writeFile(info,JSON.stringify(index,null,1))
  }finally{await file.close();await browser.close()}
}
const {table,w,h,size}=JSON.parse(await readFile(info,'utf8'))
execFileSync('.work/bedroom-contact',[geom,output,spp],{stdio:'inherit'})
const header=new Uint32Array([0x43543542,w,h,table.length,...table.map(v=>v.signature)])
const bytes=await readFile(output)
if(bytes.length!==w*h+size)throw new Error('Invalid visibility output')
const packed=deflateSync(Buffer.concat([Buffer.from(header.buffer),bytes]),{level:8})
console.log('Contact file',packed.byteLength,'bytes')
await writeFile('.work/room5-contact.ocd',packed)
await rename('.work/room5-contact.ocd','public/bedroom/contact.ocd')
