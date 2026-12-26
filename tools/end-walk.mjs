import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {PARTS,FIRST,DAY,B,middle} from '../src/lastLine.js'
// Goes through the last carriage as a visitor would, with the keys, from waking up in the night to the platform.
//   HOST=http://localhost:5214/ node tools/end-walk.mjs        about four minutes: it is walked at walking pace
// Only by keeping up with him does one get anywhere; standing still, nothing goes by; going back passes hours, not the car.
const HOST=process.env.HOST||'http://localhost:5177/',OUT='.work/end/';await mkdir(OUT,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:640,height:360}});let bad=0
const fail=(...a)=>{bad++;console.log('FAIL',...a)}
p.on('pageerror',e=>fail(e.message));p.on('crash',()=>fail('the page crashed'));p.on('console',m=>{if(m.type()==='error')fail(m.text().slice(0,400))})
const ok=(n,v,x='')=>v?console.log('ok  ',n,x):fail(n,x),wait=n=>p.waitForTimeout(n),shot=n=>p.screenshot({path:OUT+n+'.png'})
const me=()=>p.evaluate(day=>{const m=study.current.live?.me;return m?{room:study.current.p.id,part:m.part,x:m.x,h:((m.t/1.2-20)%day+day)%day+20,z:study.player.position.x,shut:study.shut,gone:m.gone,t:m.t}:{room:study.current.p.id}},DAY/B)
const until=async(f,s,what)=>{const t=Date.now();for(;;){const m=await me();if(f(m))return m;if(Date.now()-t>s*1000){fail('waited too long for',what,JSON.stringify(m));return m}await wait(40)}}
const look=y=>p.evaluate(y=>study.player.rotation.set(-.04,y,0,'YXZ'),y),down=(k='KeyW')=>p.keyboard.down(k),up=(k='KeyW')=>p.keyboard.up(k)
const t0=Date.now(),clock=()=>((Date.now()-t0)/1000).toFixed(0)+' s'
await p.goto(HOST+'?study&room=12',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})
let a=await me(),c;ok('it is night, and the doors are shut',a.part==='night'&&a.shut);ok('there is no way back',!await p.locator('#previous').isVisible()&&!await p.locator('#go').isVisible());await shot('1-night')
// he stands by the next door and looks out, for as long as one likes: nothing happens, and no door opens
await wait(14000);a=await me();ok('he waits, and so does everything',a.part==='night'&&a.shut)
const him=(back=0)=>p.evaluate(()=>{const L=study.current.live,c=study.player;c.rotation.set(-.05,-Math.atan2(L.HIS[1]-c.position.x,L.HIS[0]-L.me.x),0,'YXZ');return Math.hypot(L.HIS[0]-L.me.x,L.HIS[1]-c.position.x)})
await look(0);await down();await until(m=>m.x>4.3,20,'walking up to him');await up();let far=await him();if(process.env.BUMP){await down();await until(m=>m.part!=='night',6,'running into him');await up()}else{for(let i=0;i<6&&far>1.7;i++){await down();await wait(220);await up();far=await him()}await wait(150);await p.mouse.click(320,180);await wait(120)}
a=await me();ok(process.env.BUMP?'run into, he is drawn out':'touched, he is drawn out',a.part==='turning',far.toFixed(2)+' m away')
a=await until(m=>m.part==='hours',12,'length and time to change places');ok('length and time change places at night',a.h>105&&a.x>4,a.h.toFixed(1)+', at '+a.x.toFixed(1))
c=a;await wait(3000);a=await me();ok('standing still, nothing goes by',Math.abs(a.x-c.x)<.01&&Math.abs(a.h-c.h)<.01)
await look(0);await down();a=await until(m=>m.x<-6,50,'the train to go by');await up();await shot('2-following');ok('following him, the train goes by',a.x<-6,a.x.toFixed(2))
await wait(1500);c=await me();await wait(2000);a=await me();ok('stopping, it stops',Math.abs(a.x-c.x)<.01)
await down('KeyS');await wait(2500);await up('KeyS');c=a;a=await me();ok('going back only passes hours',Math.abs(a.x-c.x)<.01&&a.h>c.h+1,(a.h-c.h).toFixed(1))
// through every room, and each has come before one is in it
const way=PARTS.filter(p=>p.kind===2),still=[],held=new Set();let most=0;await down()
for(const q of way){a=await until(m=>{if(Math.abs(m.x-middle(2))<.06)still.push(m.h);return m.x<(q.a+q.b)/2+.02},60,'room '+q.room);const g=await p.evaluate(r=>{const l=study.current.live.rooms;return {here:!!l[r].strip,where:study.current.live.u.where.value,unpacked:Object.values(l).filter(x=>x.strip).length,rows:l[r].strip?.image?.height}},q.room);most=Math.max(most,g.unpacked);if(!g.here||g.where!==2)held.add(q.room);await shot('room-'+q.room)}
ok('all '+way.length+' rooms are there: '+way.map(q=>q.room).join(' '),!held.size,[...held].join());ok('never more than three of them unpacked',most<=3,most)
a=await until(m=>{if(Math.abs(m.x-middle(2))<.06)still.push(m.h);return m.x<FIRST+5},60,'the first car');const span=still.length?Math.max(...still)-Math.min(...still):0;ok('one walks along him by the clouds',span>5,span.toFixed(1)+' hours, '+clock());await shot('3-rooms')
a=await until(m=>m.x<FIRST+.01&&m.h<24.8,75,'the first door');await up();await shot('4-door');ok('he leads to the first door, in the morning',a.x<FIRST+.01&&a.h<24.9,a.h.toFixed(1)+', '+clock())
await look(-1.5708);await down();a=await until(m=>m.part==='back'||m.part==='still',8,'stepping out');await up();ok('and it is open',a.part==='back')
a=await until(m=>m.part==='still',14,'the train at a stand');ok('nobody is there, and the door lets one off',a.gone===1&&!a.shut);await wait(700);c=await me();ok('nothing moves',c.t===a.t);await shot('5-empty')
await look(-1.5708);await down();a=await until(m=>m.room===0,25,'the platform');await up();ok('outside is the platform where it began',a.room===0,clock());await wait(2500);await shot('6-platform')
console.log(bad?'something is wrong':'all well');await b.close();process.exit(bad?1:0)
