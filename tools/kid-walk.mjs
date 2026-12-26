import {chromium} from 'playwright'
import {mkdirSync,rmSync} from 'node:fs'
// Plays the afternoon in carriage 04 a part at a time: node tools/kid-walk.mjs slide chase ride castle
const PARTS=process.argv.slice(2),host=process.env.URL||'http://localhost:5214/'
const b=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':'d3d11'),'--ignore-gpu-blocklist']})
async function part(which){
const out='.work/kid/'+which;rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
const p=await b.newPage({viewport:{width:1120,height:630}})
p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,900)))
await p.goto(host+'?capture&free&room=4&study');await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
let n=0;const w=ms=>p.waitForTimeout(ms),ev=(f,a)=>p.evaluate(f,a)
const st=()=>ev(()=>{const {act,kid,me,ride,seat,ball}=study.current.live;return `${act.name}.${act.step} kid ${kid.in?'in':'no'} ${kid.x.toFixed(2)},${kid.z.toFixed(2)} me ${me.x.toFixed(2)},${me.z.toFixed(2)} w${ride.omega.toFixed(2)} p${ride.seats.map(q=>q.press.toFixed(3))} b${ball.w}/${ball.out.toFixed(1)}/${ball.rounds}${ball.fell?'F':''}`})
const shot=async l=>{await p.screenshot({path:`${out}/${String(n++).padStart(2,'0')}-${l}.png`});console.log(which,l.padEnd(10),await st())}
const at=(e,t)=>ev(([e,t])=>{study.player.position.set(...e);study.player.lookAt(...t);study.player.updateMatrixWorld()},[e,t])
const until=(e,ms=30000)=>p.waitForFunction(e,null,{timeout:ms}).catch(()=>console.log('TIMEOUT',e))
const go=s=>ev(s=>study.current.live.go(s),s),film=async(l,k,gap)=>{for(let i=0;i<k;i++){await shot(l+i);await w(gap)}}
await ({
 async slide(){await w(2150);await film('red',9,90);await at([-1.45,.86,1.35],[-2.17,.80,.86]);await w(300);await shot('shoes');await at([-1.7,.855,1.75],[-2.17,.80,.9]);await w(200);await shot('shoes2');await at([.0,.855,.9],[.2,.75,-6]);await p.keyboard.down('KeyW');await w(700);await film('beside',8,420);await p.keyboard.up('KeyW');await w(700);await shot('stop')},
 async chase(){await go('chase');await at([-.1,.855,-7.4],[-1.2,1.9,-9.2]);await until("study.current.live.act.step===2");await at([.35,.855,-8.0],[-.95,2.1,-10.4]);await film('tube',6,330);await until("study.current.live.act.step===3");await film('drop',6,130);await at([.1,.855,-7.2],[-.6,1.2,-11]);await w(5200);await film('toss',4,300)},
 async ride(){await go('ride');await at([-.05,.95,-10.6],[-1.14,1.05,-11.75]);await w(1200);await shot('merry');await at([.2,.855,-10.9],[-1.14,.95,-11.72]);await w(500)
  const px=await ev(()=>{const s=study.current.live.ride.seats[1],v=s.o.getWorldPosition(study.player.position.clone());v.y+=.04;v.project(study.camera);return [(v.x+1)*560,(1-v.y)*315]});await p.mouse.click(...px);await w(1200);await shot('before');await until("study.current.live.seat.down");await film('sink',4,110);await w(700);await shot('sunk');await w(3500);await shot('turning');await ev(()=>{const {seat}=study.current.live;seat.since-=30;seat.own-=9});await until("study.current.live.act.name==='hide'");await film('sprung',5,200)},
 async castle(){await ev(()=>{const l=study.current.live;l.kid.x=.2;l.kid.z=-12.4;l.go('hide')});await at([.9,.855,-11.2],[1.38,1.2,-12.8]);await until("study.current.live.act.step===2");await w(1000);await shot('peek');await at([.35,.855,-13.0],[1.2,1.0,-12.6]);await film('side',6,230);await at([.6,.855,-11.6],[1.38,1.1,-12.8]);await ev(()=>study.current.live.ball.rounds=5);await until("study.current.live.act.step===4");await w(1300);await shot('two');await until("study.current.live.act.name==='home'");await until("study.current.live.act.step===3");await at([.6,.855,-11.2],[0,.7,0]);await film('pass',6,330);await until("study.current.live.act.name==='gone'");await at([-1.2,.95,1.9],[-2.2,.9,.8]);await w(300);await shot('left')
  await ev(()=>study.jump(5));await until("study.current.p.id===5&&!study.moving");await ev(()=>document.querySelector('#previous').click());await until("study.current.p.id===4&&!study.moving");await w(500);console.log('back in',await st(),'red',await ev(()=>study.current.live.shoes.red.visible))}
})[which]()
await p.close()
}
await Promise.all((PARTS.length?PARTS:['slide','chase','ride','castle']).map(part))
await b.close()
