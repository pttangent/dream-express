// node tools/films/short.mjs <out dir> [room ...]    fifteen seconds for a phone held upright: no words, nothing over the picture.
// The page's clock is stopped and moved on by hand, a sixtieth of a second at a time, so that no picture is ever late.
import {createRequire} from 'node:module'
import {mkdirSync,rmSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright'),[out,...only]=process.argv.slice(2),HOST=process.env.HOST||'http://localhost:5253/',EVERY=+(process.env.EVERY||1)
// room, seconds, metres forward, and what is different: [dx, dy, turn]
export const CUT=[[0,1.5,1.9],[1,.95,1.5],[3,.95,1.7],[2,.95,1.7],[4,.95,1.3],[5,.95,1.6],[6,.95,1.4],[7,.95,1.7],[9,.95,.9],[8,.95,1.1],[10,.95,1.7],[12,1.4,0,'drawn'],[12,2.6,1.15,'arches']]
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']}),p=await b.newPage({viewport:{width:540,height:1170},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)))
await p.addInitScript(()=>{const now=performance.now.bind(performance),raf=requestAnimationFrame.bind(window);let v=null,q=[];performance.now=()=>v??now();window.requestAnimationFrame=f=>v===null?raf(t=>v===null?f(t):q.push(f)):q.push(f)
  window.hold=()=>{v=now()};window.step=()=>{v+=1000/60;const l=q;q=[];for(const f of l)f(v)}})
for(const [i,[room,secs,far,part]] of CUT.entries()){if(only.length&&!only.includes(part||String(room)))continue
  const d=`${out}/${String(i).padStart(2,'0')}`;rmSync(d,{recursive:true,force:true});mkdirSync(d,{recursive:true});await p.goto(HOST+'?study&capture&room='+room);await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:90000});await p.waitForTimeout(400)
  await p.evaluate(room=>{const r=study.renderer;r.setPixelRatio(2);r.setSize(540,1170);const c=study.player;window.from=c.position.clone();window.way=c.getWorldDirection(c.position.clone());way.y=0;way.normalize();window.head=c.rotation.clone()
    if(room===12){const l=study.current.live;l.hold(1.6e6);l.me.x=4.95;from.x=-.42;way.set(0,0,-1);head.set(-.13,-.45,0,'YXZ')}hold()},room)
  const go=(s,far,shot)=>p.evaluate(async([s,far,shot,room])=>{const c=study.player;c.position.x=from.x+way.x*far*s;c.position.z=from.z+way.z*far*s;c.rotation.copy(head);step();if(!shot)return
    const x=await new Promise(f=>study.renderer.domElement.toBlob(f,'image/jpeg',.95));return new Promise(f=>{const r=new FileReader();r.onload=()=>f(r.result.split(',')[1]);r.readAsDataURL(x)})},[s,far,shot,room])
  for(let k=0;k<90;k++)await go(0,far,false)
  const n=Math.round(secs*60);if(part)await p.evaluate(()=>study.current.live.touch())
  // length and hours have changed places when he has gone ahead: seven and a half seconds that are left out
  if(part==='arches'){for(let k=0;k<470;k++)await go(0,far,false);await p.evaluate(()=>{from.x=-.62;head.set(-.10,-.30,0,'YXZ')});for(let k=0;k<20;k++)await go(0,far,false)}
  for(let k=0;k<n;k++){const x=await go(k/n,far,k%EVERY===0);if(x)writeFileSync(`${d}/${String(k/EVERY).padStart(4,'0')}.jpg`,Buffer.from(x,'base64'))}
  console.log(room,'done')}
await b.close()
