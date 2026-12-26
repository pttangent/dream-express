import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
// Four visitors in carriage 01, at once: one who waters the boards by the door, one who waters what is
// about to open, one who sits down and then walks through, and one with a phone.
const host=process.env.URL||'http://localhost:5190',out='.work/story/';await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']}),problems=[]
async function open(size={width:1100,height:640},touch=false){
  const page=await browser.newPage({viewport:size,hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>problems.push(e.stack.slice(0,600)));page.on('console',x=>{if(['error','warning'].includes(x.type())&&!x.text().includes('X4000'))problems.push(x.text().slice(0,900))})
  await page.goto(host+'/?study&free&room=1');await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000})
  await page.evaluate(()=>{window.heard=[];const g=study.current.gear,f=g.sound;g.sound=(n,l,at)=>{heard.push(n);f?.(n,l,at)}});return page
}
const logs=[],told=n=>{const l=[n];logs.push(l);return l}
// what is touched is what was last drawn
const stand=async(page,x,z,tx,ty,tz)=>{await page.evaluate(([x,z,tx,ty,tz])=>{const c=study.player;c.position.x=x;c.position.z=z;c.rotation.order='YXZ';c.lookAt(tx,ty,tz)},[x,z,tx,ty,tz]);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
const state=page=>page.evaluate(()=>{const {water:w,beds}=study.current.live,b=beds.list,g=a=>b.filter(a).length;return {held:w.me.held,pours:w.me.pour,fallen:w.fallen,sprouts:g(o=>o.h&&o.age>.5),open:g(o=>o.open>.6),wetted:g(o=>o.wet>.1),can:study.current.live.room.can.position.toArray().map(v=>+v.toFixed(2)),heard:[...new Set(heard)].join(' ')}})
const wait=(page,ms)=>page.waitForTimeout(ms),shot=(page,n)=>page.screenshot({path:out+n+'.png'})
// where on the screen a thing of the room is
const spot=(page,name,up=.2)=>page.evaluate(([n,up])=>{const o=study.current.live.room[n],c=study.player;c.updateMatrixWorld();const v=o.position.clone();v.y+=up;v.project(c);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[name,up])
const press=async(page,x,y,touch)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
async function take(page,touch){await stand(page,-1.3,-12.6,-2.36,.55,-13.25);await wait(page,500);await press(page,...await spot(page,'can',.12),touch);await wait(page,900);const s=await state(page);assert(s.held,'the can was not taken');return s}

async function boards(){
  const page=await open(),log=told('by the door'),say=async n=>{const s=await state(page);log.push(n.padEnd(8)+JSON.stringify(s));return s}
  await take(page);await stand(page,0,2.9,0,0,1.3);await wait(page,500);await page.mouse.click(550,440);await wait(page,900);await shot(page,'b-pour')
  for(let i=0;i<12;i++){await page.mouse.move(420+i*25,400+34*(i%3));await wait(page,380)}
  const a=await say('watered');assert(a.pours&&a.fallen>200,'no water');assert(a.heard.includes('patter'),'not heard')
  await page.mouse.click(550,440);await wait(page,500);assert(!(await state(page)).pours,'does not stop');await wait(page,8500);const b=await say('waited');assert(b.sprouts>=3&&b.open>=2,'nothing grew');await shot(page,'b-grown')
  // the wood dries, the flowers stay
  const wet=()=>page.evaluate(()=>{const w=study.current.live.water;return w.wet.held?.(0,1.6)??null}),w0=await wet()
  await page.evaluate(()=>{for(let i=0;i<60;i++)study.current.live.water.wet.tick(2)});await wait(page,300);log.push('wet '+w0+' then '+await wet());await shot(page,'b-dry');assert((await state(page)).open>=2)
  // and it is put down where one stands
  await press(page,...await spot(page,'can',.1));await wait(page,900);const c=await say('put');assert(!c.held&&c.can[1]<.02,'not put down');await stand(page,.4,2.4,c.can[0],.1,c.can[2]);await wait(page,300);await shot(page,'b-put')
  await press(page,...await spot(page,'can',.12));await wait(page,700);assert((await state(page)).held,'cannot be taken again');await page.close();return log.join('\n')
}
async function buds(){
  const page=await open(),log=told('among the flowers');await take(page)
  // where most of them stand close together
  const [x,z]=await page.evaluate(()=>{const b=study.current.live.beds.list.filter(o=>o.age===1&&o.z<-3);let k=[0];for(const o of b){const n=b.filter(q=>Math.hypot(q.x-o.x,q.z-o.z)<.6).length;if(n>k[0])k=[n,o.x,o.z]}return k.slice(1)})
  const before=await state(page);await stand(page,x*.3,z+1.55,x,0,z);await wait(page,500);await shot(page,'b-buds');await page.mouse.click(550,330);
  for(let i=0;i<14;i++){await page.mouse.move(470+40*(i%5),270+45*(i%4));await wait(page,330)}
  await shot(page,'b-rain');await page.mouse.click(550,330);await wait(page,7000);const s=await state(page);log.push(JSON.stringify(s));assert(s.open-before.open>=3,'nothing opened');await shot(page,'b-open')
  await stand(page,x*.5,z+.62,x,.12,z);await wait(page,500);await shot(page,'b-beads');await page.close();return log.join('\n')
}
async function sits(){
  const page=await open(),log=told('sits down');await stand(page,.35,-15.7,1.52,.5,-16.55);await wait(page,600);await shot(page,'b-seat0')
  await press(page,...await spot(page,'chair',.5));await wait(page,2600);const p=await page.evaluate(()=>study.player.position.toArray());log.push('sits at '+p.map(v=>v.toFixed(2)));assert(p[1]<1.3,'does not sit');await shot(page,'b-seat1')
  await page.evaluate(()=>{const c=study.player;c.lookAt(1.70,.7,-17.2)});await wait(page,500);await shot(page,'b-seat2')
  await press(page,...await spot(page,'note',0));await wait(page,500);const read=await page.evaluate(()=>document.querySelector('#panel').open&&document.querySelector('#panel .verse')?.innerText);log.push('reads '+String(read).split('\n')[0]);assert(read?.includes('那朵白的還在'),'the sheet cannot be read');await shot(page,'b-sheet');await page.click('#close');await wait(page,300)
  await page.keyboard.down('KeyW');await wait(page,900);await page.keyboard.up('KeyW');await wait(page,1300);assert((await page.evaluate(()=>study.player.position.y))>1.4,'does not get up')
  // from one door to the other nothing stands in the way
  await stand(page,0,3.2,0,1.5,-20);await page.keyboard.down('KeyW');await wait(page,23000);await page.keyboard.up('KeyW');const e=await page.evaluate(()=>study.player.position.z);log.push('walked to '+e.toFixed(1));assert(e<-18.5,'stopped at '+e);await page.close();return log.join('\n')
}
async function phone(){
  const page=await open({width:390,height:844},true),log=told('phone');await take(page,true);await shot(page,'b-phone0');await stand(page,0,2.9,0,0,1.5);await wait(page,500);await page.touchscreen.tap(180,420);await wait(page,5000);await shot(page,'b-phone1');let s=await state(page);log.push(JSON.stringify(s));assert(s.pours&&s.fallen>100)
  await page.touchscreen.tap(180,420);await wait(page,7000);s=await state(page);log.push(JSON.stringify(s));assert(!s.pours&&s.sprouts>0,'nothing grew');await shot(page,'b-phone2');await press(page,...await spot(page,'can',.1),true);await wait(page,900);assert(!(await state(page)).held,'not put down');await page.close();return log.join('\n')
}
const all={boards,buds,sits,phone},only=process.env.ONLY?.split(',')
const r=await Promise.allSettled(Object.entries(all).filter(([k])=>!only||only.includes(k)).map(([,f])=>f()))
for(const l of logs)console.log(l.join('\n'));const bad=r.filter(q=>q.status==='rejected');for(const b of bad)console.log('FAIL',b.reason.message.slice(0,500))
console.log(problems.length?problems.slice(0,6).join('\n'):'no complaints');await browser.close();process.exit(bad.length||problems.length?1:0)
