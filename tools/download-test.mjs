import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
// Serves the built site badly, each time in another way, and looks whether one gets in all the same.
//   npm run build && node tools/download-test.mjs
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.avif':'image/avif','.jpg':'image/jpeg','.svg':'image/svg+xml','.wasm':'application/wasm'}
const nap=ms=>new Promise(r=>setTimeout(r,ms)),big=f=>/\.(bin|glb|webp|avif|jpg|png|ocd)$/.test(f)
function serve(port,how){
  const seen={},log=[]
  const s=createServer(async(q,r)=>{
    const file=decodeURIComponent(new URL(q.url,'http://x').pathname).slice(1)||'index.html',n=seen[file]=(seen[file]||0)+1
    let data;try{data=await readFile('dist/'+file)}catch{r.writeHead(404).end();return}
    const act=how({file,n,big:big(file)})||'';if(act)log.push(act+' '+file+' #'+n)
    if(act==='refuse')return void q.socket.destroy()
    if(act==='busy')return void r.writeHead(503).end()
    r.writeHead(200,{'content-type':TYPES[extname(file)]||'application/octet-stream','content-length':data.length,'cache-control':'no-store'})
    if(act==='break'){r.write(data.subarray(0,data.length>>1));await nap(60);return void q.socket.destroy()}
    if(act==='hang'){r.write(data.subarray(0,data.length>>1));return}
    if(act==='trickle'){const k=Math.max(700,Math.ceil(data.length/15));for(let i=0;i<data.length;i+=k){if(!r.write(data.subarray(i,i+k)))await Promise.race([new Promise(d=>r.once('drain',d)),nap(3000)]);await nap(500)}return void r.end()}
    r.end(data)
  }).listen(port)
  return {seen,log,close:()=>{s.closeAllConnections();s.close()}}
}
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
const drawn=(p,s=60)=>p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:s*1000})
let port=+process.env.PORT||5300
async function visit(name,how,then,path='/?study&free'){
  const here=++port,s=serve(here,how),p=await browser.newPage({viewport:{width:960,height:540}}),t=Date.now(),errors=[];p.on('pageerror',e=>errors.push(e.message))
  try{await p.goto('http://localhost:'+here+path);const more=await then(p,s,()=>((Date.now()-t)/1000).toFixed(1)+' s')
    assert.deepEqual(errors,[]);return 'ok    '+name.padEnd(34)+more}
  finally{await p.close();s.close()}
}
const small=p=>p.evaluate(()=>document.querySelector('#loader').innerText.split('\n').pop())
const twice=s=>Math.max(...Object.entries(s.seen).filter(q=>big(q[0])).map(q=>q[1]))
const tests=[
  visit('broken off half way, once each',({n,big})=>big&&n===1?'break':'',async(p,s,t)=>{await drawn(p);assert(s.log.length>15);return t()+', '+s.log.length+' broken'}),
  visit('refused, then too busy',({n,big})=>big?n===1?'refuse':n===2?'busy':'':'',async(p,s,t)=>{await drawn(p);return t()+', '+s.log.length+' refused'}),
  visit('three files fall silent',({file,n})=>n===1&&/stove|weather|boards\.webp/.test(file)?'hang':'',async(p,s,t)=>{await p.waitForTimeout(13500);const say=await small(p);await drawn(p);assert.equal(s.log.length,3);return t()+', said: '+say}),
  visit('slow, but never silent',({big})=>big?'trickle':'',async(p,s,t)=>{await p.waitForTimeout(14000);const say=await small(p);await drawn(p,80);assert.equal(twice(s),1,'something was asked for twice');return t()+', nothing asked twice, said: '+say}),
  ...[3,4,5,6].map(room=>visit('room '+room+', everything broken once',({n,big})=>big&&n===1?'break':'',async(p,s,t)=>{await drawn(p);assert.equal(await p.evaluate(()=>study.current.p.id),room);return t()+', '+s.log.length+' broken'},'/?study&free&room='+room)),
  visit('5 to 6, classroom model interrupted',({file,n})=>file==='trauma/room.glb'&&n===1?'break':'',async(p,s,t)=>{
    await drawn(p)
    await p.evaluate(()=>document.querySelector('#go').click())
    await p.waitForTimeout(450)
    assert.equal(await p.locator('#transfer').isVisible(),false,'progress hidden while still inside the room')
    await p.waitForSelector('#transfer:not([hidden]) [role=progressbar][aria-valuenow]',{timeout:45000})
    await p.waitForFunction(()=>study.current.p.id===6&&!study.moving,null,{timeout:75000})
    assert.equal(s.seen['trauma/room.glb'],2)
    assert.equal(s.seen['trauma/puzzle.jpg'],1)
    assert.equal(await p.locator('#transfer').isVisible(),false)
    return t()+', retried only the model'
  },'/?study&free&room=5'),
  // a piece of the program itself
  visit('a room whose code is refused',({file,n})=>/cloudcore.*\.js$/.test(file)&&n===1?'refuse':'',async(p,s,t)=>{await drawn(p);assert.equal(await p.evaluate(()=>study.current.p.id),2);assert(s.log.length);return t()+', '+s.log.join()},'/?study&room=2'),
  // gone for good, and then back again: the second try must not remember the first
  (()=>{let down=false;return visit('off the air, and back',({file})=>down&&!/html$/.test(file)?'refuse':'',async(p,s,t)=>{
    await drawn(p);down=true;await p.evaluate(()=>document.querySelector('#go').click())
    await p.waitForFunction(()=>/連不上/.test(document.querySelector('#toast').textContent),null,{timeout:60000});await p.waitForFunction(()=>!study.moving,null,{timeout:20000});assert.equal(await p.evaluate(()=>study.current.p.id),0)
    down=false;await p.evaluate(()=>document.querySelector('#go').click());await p.waitForFunction(()=>study.current.p.id===11&&!study.moving,null,{timeout:40000});return t()+', stayed, then went on'})})()
]
const r=await Promise.allSettled(tests);await browser.close()
for(const q of r)console.log(q.status==='fulfilled'?q.value:'FAILED '+q.reason.message.slice(0,400))
if(r.some(q=>q.status!=='fulfilled'))process.exitCode=1
