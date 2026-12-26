// The baker for computers without Embree: the same light transport as bake.cpp, traced on the graphics card in Chrome (WebGPU).
//   node tools/export.mjs 9 && node tools/gpu-bake.mjs 9 [samples]         writes public/gi/9.bin and 9-stone.bin
//   node tools/gpu-bake.mjs 1 1024 --compare public/gi                     bakes beside it and measures against what is there
// It knows carved stone, probes and a dome of sky (1, 2 and 9). Rooms with glowing faces or an atlas still need bake.cpp.
import {createServer} from 'node:http'
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const args=process.argv.slice(2),cmp=args.indexOf('--compare'),against=cmp<0?null:args[cmp+1],[id,spp='1024']=args.filter((_,i)=>cmp<0||i<cmp)
const WORK=process.env.WORK||'.work',OUT=process.env.OUT||'public/gi',t0=Date.now(),has=f=>stat(f).then(()=>true,()=>false)
const src=await readFile(new URL('./gpu-bake.js',import.meta.url))
const out={}
const server=createServer(async(q,r)=>{
  const u=q.url.split('?')[0]
  if(q.method==='POST'){const c=[];for await(const x of q)c.push(x);out[u.slice(5)]=Buffer.concat(c);return r.end()}
  if(u==='/')return r.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>bake</title>')
  if(u==='/bake.js')return r.writeHead(200,{'content-type':'text/javascript'}).end(src)
  const f=WORK+'/'+id+'.'+u.slice(4);if(!u.startsWith('/in/')||!await has(f))return r.writeHead(204).end()
  r.end(await readFile(f))
}).listen(0,'127.0.0.1');await new Promise(r=>server.on('listening',r))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--ignore-gpu-blocklist','--force_high_performance_gpu']}),p=await b.newPage()
p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message))
try{
  await p.goto('http://localhost:'+server.address().port+'/')
  await p.evaluate(async n=>{const {bake}=await import('/bake.js');await bake(n)},+spp)
}finally{await b.close();server.close()}
if(!out.volume)throw Error('nothing came back')
if(against){
  // both are fourth roots, eight bits deep: open them, and compare what light they stand for
  const open=v=>4*(v/255)**4
  for(const [mine,name] of [[out.volume,id+'.bin'],[out.stone,id+'-stone.bin']]){
    if(!mine)continue;const ref=await readFile(against+'/'+name),a=ref.subarray(ref.length-mine.length)
    let s=0,t=0,d=0,dd=0,far=0;for(let i=0;i<a.length;i++){const x=open(a[i]),y=open(mine[i]);s+=x;t+=y;dd+=(x-y)**2;d+=Math.abs(x-y);if(Math.abs(a[i]-mine[i])>8)far++}
    console.log(name.padEnd(12),'mean',(s/a.length).toFixed(4),'here',(t/a.length).toFixed(4),'ratio',(t/s).toFixed(4),' mean error',(100*d/s).toFixed(2)+'%',' more than 8 steps off',(100*far/a.length).toFixed(2)+'%')
  }
}else{
  await mkdir(OUT,{recursive:true})
  // the atlas of a room without charts is a strip of nothing, but it is read
  const strip=Buffer.alloc(1024*4*3*2);await writeFile(OUT+'/'+id+'.bin',Buffer.concat([strip,out.volume]));if(out.stone)await writeFile(OUT+'/'+id+'-stone.bin',out.stone)
}
console.log('done',((Date.now()-t0)/1000).toFixed(1)+' s')
