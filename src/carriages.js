// The carriages in carriages/. Each folder is one, and says what it is in its carriage.json; nothing else has to be told about it.
// A folder whose name begins with _ is an example and is not coupled on. One that names a line runs on that line only: ?line=name
const read=()=>{
  if(import.meta.env)return import.meta.glob('../carriages/*/carriage.json',{eager:true,import:'default'})
  const fs=process.getBuiltinModule('node:fs'),at=new URL('../carriages/',import.meta.url)
  return Object.fromEntries(fs.readdirSync(at,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(new URL(d.name+'/carriage.json',at))).map(d=>['../carriages/'+d.name+'/carriage.json',JSON.parse(fs.readFileSync(new URL(d.name+'/carriage.json',at),'utf8'))]))
}
const scenes=import.meta.env?import.meta.glob('../carriages/*/scene.js'):{}
const cuts=import.meta.env?import.meta.glob('../carriages/*/passage*.webp',{eager:true,query:'?url',import:'default'}):{}
// The number has to stay the same when others are coupled on: a browser remembers by it where one has been
const number=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return 1000+(h>>>0)%899999}
export const carriages=Object.entries(read()).map(([file,q])=>{const folder=file.split('/').at(-2),dir=file.slice(0,-'carriage.json'.length)
  return {length:13,width:4.6,height:3.1,order:0,...q,folder,name:folder.replace(/^_/,''),number:number(folder),example:folder[0]==='_',
    open:()=>scenes[dir+'scene.js']?scenes[dir+'scene.js']():import.meta.env?import('./emptyCar.js'):import(new URL(dir+'scene.js',import.meta.url).href),
    // how it is seen by somebody who walks through it and does not stop: tools/last-rooms.mjs
    passage:cuts[dir+'passage.webp']&&cuts[dir+'passage-far.webp']?[cuts[dir+'passage.webp'],cuts[dir+'passage-far.webp']]:null}})
export const carriage=n=>carriages.find(c=>c.number===n||c.name===n)
export const line=typeof location==='undefined'?null:new URLSearchParams(location.search).get('line')
export const coupled=carriages.filter(c=>!c.example&&(!c.line||c.line===line)).sort((a,b)=>a.order-b.order||(a.folder<b.folder?-1:1))
