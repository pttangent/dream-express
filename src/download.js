import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Limit parallel requests. A stalled file must not cancel healthy transfers.
const PAUSES=[.5,1.5,4,8],queue=[]
let running=0
async function limited(task){
  if(running>=6)await new Promise(resolve=>queue.push(resolve))
  else running++
  try{return await task()}
  finally{if(queue.length)queue.shift()();else running--}
}
function batch(){return {files:[],retrying:0}}
let current=batch()
const staged=new Map()
const manifest=typeof __CLASSROOM_FILES__==='undefined'?{}:__CLASSROOM_FILES__
export const traffic={
  begin(id,mobile){
    staged.clear();current=batch()
    if(id!==6)return
    for(const [file,size] of Object.entries(manifest)){
      if(file===(mobile?'trauma/light.webp':'trauma/light-2k.webp'))continue
      const job=download(file,size)
      // The consumer receives the original error even if the request failed
      // during the walk, before the destination began building.
      job.catch(()=>{})
      staged.set(file,job)
    }
  },
  finish(){staged.clear()},
  get busy(){return current.files.some(f=>!f.done)},
  get trouble(){return current.retrying>0},
  get bytes(){return current.files.reduce((n,f)=>n+f.loaded,0)},
  get progress(){
    // New dependencies can appear after parsing a model. Count each file once,
    // using its streamed fraction only when the transfer length is known.
    const files=current.files
    if(staged.size){
      const total=files.reduce((n,f)=>n+f.total,0)
      if(total)return Math.min(1,this.bytes/total)
    }
    return files.reduce((n,f)=>n+(f.done?1:f.total?Math.min(.99,f.loaded/f.total):0),0)/(files.length||1)
  },
  get count(){return current.files.length},
  get done(){return current.files.filter(f=>f.done).length}
}
const wait=s=>new Promise(done=>setTimeout(done,s*1000))
const online=()=>navigator.onLine===false?Promise.race([new Promise(done=>addEventListener('online',done,{once:true})),wait(30)]):null
async function once(url,file,attempt){
  const stop=new AbortController()
  let timer
  const heard=()=>{clearTimeout(timer);timer=setTimeout(()=>stop.abort(),15000)}
  heard()
  try{
    const r=await fetch(url,{signal:stop.signal,cache:attempt?'reload':'default'})
    if(!r.ok)throw Object.assign(new Error('無法下載 '+url+'（'+r.status+'）'),{final:r.status<500&&r.status!==408&&r.status!==429})
    heard()
    file.total=file.total||(r.headers.has('content-encoding')?0:Number(r.headers.get('content-length'))||0)
    let received=0
    const parts=[],reader=r.body.getReader()
    for(;;){const {done,value}=await reader.read();if(done)break;heard();received+=value.length;file.loaded=Math.max(file.loaded,received);parts.push(value)}
    return new Blob(parts,{type:r.headers.get('content-type')||''})
  }finally{clearTimeout(timer)}
}
// Do it again, a little later each time, unless there is no point.
export async function patiently(what){
  const group=current
  let retrying=false
  try{
    for(let i=0;;i++){
      try{return await what(i)}
      catch(e){
        if(e.final||i>=PAUSES.length)throw Object.assign(e,{offline:!e.final})
        if(!retrying){group.retrying++;retrying=true}
        await online();await wait(PAUSES[i]*(.8+.4*Math.random()))
      }
    }
  }finally{if(retrying)group.retrying--}
}
// A piece of the program. A browser remembers that one could not be had and will not ask again
// under the same address, so it is asked for under a slightly different one.
export function piece(get){
  let where
  return patiently(async i=>{
    try{return await (where?import(/* @vite-ignore */where+'?retry='+i):get())}
    catch(e){
      if(!/fetch|import|module script|load failed/i.test(e.message))throw Object.assign(e,{final:true})
      where??=/https?:\S+?\.js/.exec(e.message)?.[0]
      if(!i&&await newBuild())throw Object.assign(e,{final:true,update:true})
      throw e
    }
  })
}
// A tab can outlive the hashed chunks of its deployment. Never mix modules
// from two builds. Check the entry point before asking to resume on a new page.
async function newBuild(){
  const entry=document.querySelector('script[type=module][src*="assets/index-"]')
  if(!entry)return false
  try{
    const r=await fetch(location.pathname,{cache:'no-store',signal:AbortSignal.timeout(5000)})
    if(!r.ok)return false
    const html=new DOMParser().parseFromString(await r.text(),'text/html')
    const next=html.querySelector('script[type=module][src*="assets/index-"]')
    return !!next&&new URL(next.getAttribute('src'),location.href).href!==entry.src
  }catch{return false}
}
// For what is fetched once and kept. If it could not be had, that is not what is kept.
export function kept(get){let p=null;return (...a)=>p??=get(...a).catch(e=>{p=null;throw e})}
const at=file=>import.meta.env.BASE_URL+file
export function blob(file){return staged.get(file)??download(file)}
async function download(file,total=0){
  const info={loaded:0,total,done:false}
  current.files.push(info)
  try{return await patiently(i=>limited(()=>once(at(file),info,i)))}
  finally{info.done=true}
}
// Numbers may have been written down in a shorter way (packed.js). They are worked out again beside the page, not in it.
const helper=kept(async()=>{
  const {default:Helper}=await piece(()=>import('./packed.js?worker&inline')),w=new Helper(),waiting=new Map();let n=0
  w.onmessage=({data:[id,b,wrong]})=>{const [done,fail]=waiting.get(id);waiting.delete(id);b?done(b):fail(new Error(wrong))}
  w.onerror=e=>{for(const [,fail] of waiting.values())fail(new Error(e.message));waiting.clear()}
  return b=>new Promise((done,fail)=>{waiting.set(++n,[done,fail]);w.postMessage([n,b],[b])})
})
const slim=b=>b.byteLength>8&&new DataView(b).getUint32(0,true)===0x6d696c73
export const bytes=async file=>{const b=await (await blob(file)).arrayBuffer();return slim(b)?(await helper())(b):b}
export const json=async file=>JSON.parse(await (await blob(file)).text())
export async function picture(file){
  const url=URL.createObjectURL(await blob(file)),i=new Image()
  try{await new Promise((done,fail)=>{i.onload=done;i.onerror=()=>fail(new Error('圖片讀不出來 '+file));i.src=url});return i}
  finally{URL.revokeObjectURL(url)}
}
// Half as wide and half as high, for a hand-held screen
export async function fitting(file){
  const i=await picture(file);if(typeof matchMedia!=='function'||!matchMedia('(pointer:coarse)').matches)return i
  const c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);return c
}
async function unpacker(){
  const o=new DRACOLoader()
  o._loadLibrary=async(_,type)=>type==='arraybuffer'?bytes('draco/draco_decoder.wasm'):(await blob('draco/draco_wasm_wrapper.js')).text()
  return o
}
export async function model(file,{draco=false}={}){
  const loader=new GLTFLoader(),tool=draco?await unpacker():null;if(tool)loader.setDRACOLoader(tool)
  try{return await loader.parseAsync(await bytes(file),at(file.slice(0,file.lastIndexOf('/')+1)))}
  finally{tool?.dispose()}
}
