// node tools/nostalgia/clip.mjs rest|float|down ['regex of what to test'] : what runs through what
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const HOST=process.env.HOST||'http://localhost:5214/'
const {chromium}=createRequire(import.meta.url)('playwright'),[state='rest',re='^(~|SHIP|TOYBOX|rocket|SaturnV|Columbia|PLANETS|SPARE|OSC|CHR|TEL|@)']=process.argv.slice(2),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)))
await p.goto(HOST+'?study&capture&room=5',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.waitForTimeout(600);await p.addScriptTag({content:readFileSync(new URL('geo.js',import.meta.url),'utf8')})
const r=await p.evaluate(async([state,re])=>{const L=study.current.live,d=L.drift,all=[],R=new RegExp(re)
  const small=h=>[...h.size].sort((a,b)=>a-b)[1]
  if(state==='adrift')return GEO.adrift().r
  if(state==='all'){const e=GEO.every();return e.r.filter(h=>Math.min(...h.size)>=3)}
  if(state==='rest')return GEO.audit(R).filter(h=>small(h)>2)
  // the bodies' own clock: seconds of it in no time. What is seen of the page stands still
  const f=L.flight;f.start();f.s.phase='lift';f.s.t=16.9;await new Promise(r=>setTimeout(r,250));f.s.phase='space';const T=d.tick;let t=1e4;d.tick=()=>true;const cam=study.player.clone(),bad=new Map()
  const look=n=>{for(const h of GEO.audit(/^~/)){if(small(h)<4)continue;const k=h.a+' x '+h.b.replace(/\|\d+$/,'');const o=bad.get(k)||{n:0,h};o.n++;if(small(h)>small(o.h))o.h=h;bad.set(k,o)}}
  const step=(n,w,c)=>{for(let i=0;i<n;i++){t+=1/60;if(c)c(i);T(t,1/60,w,0,c?cam:null);L.kits.planets.meet(1/60,d.dist)}}
  let snaps=0;for(let i=0;i<8;i++){step(420,0,j=>{cam.position.set(.6+.5*Math.sin((i*420+j)/300),1.09,3-16*(((i*420+j)/1500)%1))});look();snaps++}
  if(state==='down'){bad.clear();snaps=1;for(let i=0;i<900;i++)step(1,Math.min(1,i/290));f.s.weight=1;look()}
  return {snaps,awake:d.list.filter(e=>e.awake&&!e.fast&&!e.held).length,list:[...bad].map(([k,o])=>({k,seen:o.n,size:o.h.size,at:o.h.at,n:o.h.n})).sort((a,b)=>b.seen-a.seen)}},[state,re])
if(state==='rest'||state==='all'||state==='adrift'){r.sort((a,b)=>Math.min(...b.size)-Math.min(...a.size));console.log(r.length,'pairs');for(const h of r)console.log(h.a.padEnd(30).slice(0,34),'x',h.b.padEnd(38).slice(0,44),String(h.n).padStart(6),h.size.join('×').padEnd(14),h.at.join(' '))}
else{console.log(r.snaps,'looks; still moving',r.awake,'; pairs',r.list.length);for(const h of r.list)console.log(String(h.seen).padStart(2),h.k.slice(0,90).padEnd(90),h.size.join('×').padEnd(13),h.at.join(' '))}
await b.close()
