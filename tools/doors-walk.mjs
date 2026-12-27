// Does every door want its small thing, and does it give once that is done? All of it by looking and clicking.
// node tools/doors-walk.mjs [room ...]   HOST, SHOTS=directory for pictures along the way
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {AsyncLocalStorage} from 'node:async_hooks'
const HOST=process.env.HOST||'http://localhost:5214/',SHOTS=process.env.SHOTS,gl=process.env.GL||(process.platform==='darwin'?'metal':'d3d11')
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+gl,'--ignore-gpu-blocklist']})
const only=process.argv.slice(2).map(Number),complaints=[],mine=new AsyncLocalStorage()      // the pages of one walk, closed when it is over
async function open(room,extra=''){
  const page=await browser.newPage({viewport:{width:1200,height:740}});mine.getStore()?.push(page);page.on('pageerror',e=>complaints.push(room+' '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))complaints.push(room+' '+m.text().slice(0,300))})
  const broken=new Promise((_,no)=>page.once('pageerror',e=>no(e)));broken.catch(()=>{})
  await page.goto(HOST+'?study&room='+room+extra,{waitUntil:'commit'});await Promise.race([broken,page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000})]);return page
}
const look=(page,eye,to)=>page.evaluate(([e,t])=>{const c=study.player;if(e){c.position.x=e[0];c.position.z=e[1]}const p=typeof t==='string'?(0,eval)(t):t;c.lookAt(p.x??p[0],p.y??p[1],p.z??p[2]);c.rotation.z=0},[eye,to]).then(()=>page.waitForTimeout(140)).then(()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))))      // and until it has been drawn so
const middle=page=>page.mouse.click(600,370)
const shut=page=>page.evaluate(()=>study.shut),at=page=>page.evaluate(()=>Number(document.body.dataset.room))
const until=(page,what,ms=9000)=>page.waitForFunction(what,null,{timeout:ms,polling:60})
const shot=async(page,name)=>SHOTS&&page.screenshot({path:SHOTS+'/'+name+'.png'})
const hidden=async p=>{for(const b of ['#go','#previous'])assert.equal(await p.locator(b).isVisible(),false,'nothing to press that leads through a door')}
// the door is tried first, by hand and on foot, and stays shut
async function tried(page,eye,to){
  const id=await at(page);assert.equal(await shut(page),true,id+' starts shut');await hidden(page)
  await page.evaluate(()=>{const l=study.current.gear.lock,f=l.tried;window.__n=0;l.tried=function(){window.__n++;return f.call(l)}})
  await look(page,eye,to);await page.mouse.click(622,370);await page.waitForTimeout(350);assert.ok(await page.evaluate(()=>window.__n)>0,id+': it can be tried by hand');assert.equal(await page.evaluate(()=>study.moving),false,id+': the door does not give')
  await page.keyboard.down('w');await page.waitForTimeout(1900);await page.keyboard.up('w');for(const k of ['ArrowRight','e'])await page.keyboard.press(k);await page.mouse.wheel(0,300);await page.waitForTimeout(120);assert.ok(await page.evaluate(()=>window.__n)>1,id+': and on foot')
  assert.equal(await page.evaluate(()=>study.moving),false,id+' cannot be walked out of');assert.equal(await at(page),id)
}
// it gives; touching it is not enough, and walking up to it is
async function go(page,next,x=0){
  const id=await at(page);await until(page,()=>!study.shut);await page.waitForTimeout(500);await page.evaluate(x=>{const c=study.player,p=study.current.p;c.position.x=x;c.position.z=p.front+2.6;c.rotation.set(0,0,0)},x);await page.waitForTimeout(300);await shot(page,id+'-ajar');await middle(page);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>study.moving),false,id+': a touch does not lead through')
  await page.keyboard.down('w');await page.waitForTimeout(650);await shot(page,id+'-open');await until(page,()=>study.moving,6000);await page.keyboard.up('w');await until(page,'!study.moving&&document.body.dataset.room==="'+next+'"',60000);assert.equal(await at(page),next,id+' leads on to '+next)
}
const back=async p=>{await p.evaluate(()=>{const c=study.player,q=study.current.p;c.position.x=q.gate?.x||0;c.position.z=q.back-1.2;c.rotation.set(0,Math.PI,0)});await p.keyboard.down('w');await p.waitForTimeout(700)}
const walks={
  // windows in front of the door, each of them clicked away wherever one hits it
  async 7(){const p=await open(7);await p.evaluate(()=>study.current.gear.hall.skip());const n=()=>p.evaluate(()=>study.current.scene.children.filter(o=>o.name==='門前的視窗'&&o.visible).length);assert.equal(await n(),0);await look(p,[0,-11.6],[0,1.4,-15.2]);await p.waitForTimeout(1300);assert.equal(await n(),5);await shot(p,'7-up');await tried(p,[.1,-12.4],[.72,.5,-15.2]);assert.equal(await n(),5)
    for(let i=4;i>=0;i--){await look(p,[.1,-12.6],`study.current.scene.children.filter(o=>o.name==='門前的視窗')[${i}].position`);await middle(p);await p.waitForTimeout(250);assert.equal(await n(),i)}await go(p,9)},
  async 11(){const p=await open(11);await tried(p,[0,-14.6],[0,1.2,-16.05]);await look(p,[-.28,-15.35],'study.current.scene.getObjectByName("stamp").position');await shot(p,'11-desk');await middle(p);await go(p,1)
    // and from the first stop there is no way back into the car
    await back(p);await p.waitForTimeout(900);assert.equal(await p.evaluate(()=>study.moving),false,'no way back from the first stop')},
  async 1(){const p=await open(1);await tried(p,[0,-18.6],[.05,1.3,-20]);await look(p,[.95,-16.75],'study.current.scene.getObjectByName("door key").position');await shot(p,'1-key');await middle(p);await p.waitForTimeout(900);await shot(p,'1-hand')
    await look(p,[0,-18.7],[.07,1.1,-20]);await middle(p);await p.waitForTimeout(700);await shot(p,'1-lock');await go(p,3);await back(p);await until(p,()=>document.body.dataset.room==='1'&&!study.moving,60000);await p.keyboard.up('w');assert.equal(await shut(p),false,'a door that was opened stays open')},
  async 3(){const p=await open(3);await tried(p,[0,-25],[0,1.2,-26])
    const duck='study.current.live.toy.o.position.clone().setY(study.current.live.toy.o.position.y+.12*study.current.live.toy.o.scale.x)'
    await p.evaluate(()=>{const t=study.current.live.toy;study.current.live.lead.mode='stay';t.x=.2;t.z=t.lz=-22.6;t.vx=t.vz=0});await look(p,[.2,-21.2],duck);await p.waitForTimeout(500);await look(p,null,duck);await shot(p,'3-duck');await middle(p);await until(p,()=>study.current.live.lead.mode==='held');await p.waitForTimeout(1300);await shot(p,'3-held')
    // turned by dragging: the head stays where it is
    const spot=await p.evaluate(()=>{const o=study.current.live.toy.o,v=o.position.clone();v.y+=.08*o.scale.x;v.project(study.player);return [(v.x+1)*600,(1-v.y)*370,study.player.rotation.y,...o.quaternion.toArray()]})
    await p.mouse.move(spot[0],spot[1]);await p.mouse.down();await p.mouse.move(spot[0]+90,spot[1]+10,{steps:6});await p.mouse.up();const now=await p.evaluate(()=>[study.player.rotation.y,...study.current.live.toy.o.quaternion.toArray()]);assert.ok(Math.abs(now[0]-spot[2])<1e-6,'the head does not turn');assert.ok(Math.abs(now[2]-spot[4])>.02,'the duck does')
    // put down on the floor, nothing happens; on the clothes, the door gives
    await p.waitForTimeout(400);await look(p,[.9,-25],[.9,.4,-25.9]);await p.waitForTimeout(500);const own=await p.evaluate(()=>{const o=study.current.live.toy.o,v=o.position.clone();v.y+=.08*o.scale.x;v.project(study.player);return [(v.x+1)*600,(1-v.y)*370]});await p.mouse.click(...own);await until(p,()=>study.current.live.lead.mode==='stay'&&!study.current.live.toy.fall);assert.equal(await shut(p),true)
    await look(p,[.9,-24.9],duck);await p.waitForTimeout(200);await middle(p);await until(p,()=>study.current.live.lead.mode==='held');await look(p,[-1.35,-23.9],'(o=>new study.current.scene.position.constructor().setFromMatrixPosition(o.matrixWorld).setY(.95))(study.current.scene.getObjectByName("疊好的衣服"))');await p.waitForTimeout(700);await shot(p,'3-pile')
    const pile=await p.evaluate(()=>{const o=study.current.scene.getObjectByName('疊好的衣服'),v=o.position.clone();v.y+=.62;v.x-=.10;v.project(study.player);return [(v.x+1)*600,(1-v.y)*370]});await p.mouse.click(...pile);await until(p,()=>!study.shut);await p.waitForTimeout(700);await shot(p,'3-done');await go(p,2)},
  // a flower that cannot be had, a vase that cannot be moved, and nothing to do but turn round
  async 2(){const p=await open(2),mode=()=>p.evaluate(()=>study.current.live.bloom.mode);await look(p,[.1,1.6],'study.current.live.bloom.flower.position');await p.waitForTimeout(1800);await shot(p,'2-start');await middle(p);await p.waitForTimeout(250);assert.equal(await mode(),'start','it does not come up')
    await p.evaluate(()=>{study.player.position.x=0;study.player.rotation.set(0,0,0)});await p.keyboard.down('Shift');await p.keyboard.down('w');await until(p,()=>study.player.position.z<-12,16000);assert.equal(await mode(),'theirs','it is not there any more');await p.keyboard.up('Shift');await until(p,()=>study.player.position.z<-17.6,12000);await p.keyboard.up('w');await shot(p,'2-come');await p.keyboard.down('w');await until(p,()=>study.player.position.z<-19.7,12000);await p.keyboard.up('w');await shot(p,'2-vase')
    assert.equal(await shut(p),true);await p.mouse.click(640,370);await p.waitForTimeout(1500);await shot(p,'2-petal');await p.waitForTimeout(700);await look(p,null,[.1,.35,-20.9]);await p.waitForTimeout(700);await shot(p,'2-petal2');assert.equal(await mode(),'theirs')
    await p.evaluate(()=>{const c=study.player,s=study.current.live.feet.she;c.lookAt(s.x,.9,s.z);c.rotation.z=0});await until(p,()=>study.current.live.bloom.mode==='left',5000);await p.waitForTimeout(900);await shot(p,'2-turned');await p.waitForTimeout(2600);await shot(p,'2-turned2')
    await p.evaluate(()=>{const c=study.player,f=study.current.live.bloom.flower.position,dx=c.position.x-f.x,dz=c.position.z-f.z,l=Math.hypot(dx,dz);c.position.x=f.x+dx/l*1.15;c.position.z=f.z+dz/l*1.15});await look(p,null,'study.current.live.bloom.flower.position');await p.waitForTimeout(1500);await shot(p,'2-flower');await middle(p);await until(p,()=>study.current.live.bloom.mode==='hand',4000);await p.waitForTimeout(900);await look(p,[.1,-19.6],[.02,.2,-20.96]);await p.waitForTimeout(200);await shot(p,'2-hand');await middle(p);await p.waitForTimeout(1450);await shot(p,'2-in')
    await until(p,()=>study.current.live.bloom.open)
    const vase=()=>p.evaluate(()=>study.current.live.bloom.vase.position.toArray())
    assert.deepEqual(await vase(),[0,0,await p.evaluate(()=>study.current.p.front+.24)])
    await p.evaluate(()=>study.current.gear.lock.skip())
    assert.deepEqual(await vase(),[0,0,await p.evaluate(()=>study.current.p.front+.24)])
    await go(p,4)},
  async 4(){const p=await open(4);await tried(p,[-.1,-13.7],[0,1,-15]);await look(p,[-.7,-13.2],[-1.2,.98,-15]);await shot(p,'4-board')
    const touch=async()=>{const q=await p.evaluate(()=>{const s=study.current.pit,l=study.current.live.tidy,c=study.player;let b=null,d=9;for(let i=0;i<s.count;i++){if(l.wants(i)<0||l.holds(i))continue;const v=c.position.clone().set(s.x[i],s.y[i],s.z[i]),e=v.distanceTo(c.position);v.project(c);if(v.z>1||Math.abs(v.x)>.85||Math.abs(v.y)>.8||e>3.2||e>=d)continue;const r=v.clone().unproject(c).sub(c.position).normalize();if(s.pick(c.position,r,5).id!==i)continue;d=e;b=[(v.x+1)*600,(1-v.y)*370]}return b});assert.ok(q,'a ball of a colour that is wanted is in sight');await p.mouse.click(...q)}
    await p.evaluate(()=>{study.player.lookAt(-.9,.35,-14.6);study.player.rotation.z=0});await p.waitForTimeout(150);await touch();await p.waitForTimeout(900);assert.equal(await p.evaluate(()=>study.current.live.tidy.count()),1);await p.waitForTimeout(3200);assert.equal(await p.evaluate(()=>study.current.live.tidy.count()),2,'somebody else puts one in');await shot(p,'4-two');await touch();await go(p,5)},
  async 5(){const p=await open(5);await tried(p,[0,-12.4],[0,1.2,-15]);await look(p,[-.95,-1.2],'(()=>{const o=study.current.live.items.bear.obj,c=study.player.position.clone();o.getWorldPosition(c);c.y+=.12;return c})()');await middle(p);assert.equal(await p.evaluate(()=>study.current.live.items.bear.where),'hand','the bear comes along')
    await p.waitForTimeout(400);await look(p,[-.35,-12.6],[-1.55,.3,-13.62]);await middle(p);await shot(p,'5-box');await go(p,6);await back(p);await until(p,()=>document.body.dataset.room==='5'&&!study.moving,60000);await p.keyboard.up('w');assert.equal(await shut(p),false,'it stays open for whoever comes back')},
  async 6(){const p=await open(6);await tried(p,[-.5,-11.6],[0,1.3,-12.5]);const n=await p.evaluate(()=>{const l=[];study.current.scene.traverse(o=>{if(o.name==='jigsaw piece')l.push(o.position.toArray())});return l});assert.equal(n.length,3);await look(p,[-1.0,-6.9],[-1.52,.72,-7.35]);await shot(p,'6-before')
    for(const [x,y,z] of n){assert.ok(z<2&&z>-12.4,'in the room, short of the door');await look(p,[x>0?x-.75:x+.55,z+.35],[x,y,z]);await shot(p,'6-piece'+n.findIndex(q=>q[2]===z));if(z>1&&z<1.3)for(let i=0;i<2;i++){await middle(p);await p.waitForTimeout(950);assert.ok(await p.evaluate(z=>{let v=false;study.current.scene.traverse(o=>{if(o.name==='jigsaw piece'&&Math.abs(o.position.z-z)<.002)v=o.visible});return v},z),'the one in the glue comes away the third time')}await middle(p);await p.waitForTimeout(250)}
    await p.waitForTimeout(1500);await look(p,[-1.0,-6.9],[-1.52,.72,-7.35]);await shot(p,'6-whole');await go(p,7)},
  // the maze itself is what keeps the door: over, and over again. Its walls and eyes are looked after in weird-walk.mjs
  async 9(){const p=await open(9),over=async(x,z,to)=>{await p.evaluate(([x,z,to])=>{const c=study.player;c.position.x=x;c.position.z=z;c.rotation.set(to?1.2:-1.2,0,to?0:Math.PI)},[x,z,to]);await p.waitForFunction(to=>study.current.gear.over===to&&!study.current.gear.turning,to,{timeout:9000})}
    await hidden(p);assert.equal(await shut(p),true);await over(1.3,-6.45,true);assert.equal(await shut(p),true,'half way is not enough');await over(-1.6,-11.42,false);assert.equal(await shut(p),false);await go(p,8)
    const q=await open(9);await back(q);await until(q,()=>document.body.dataset.room==='7'&&!study.moving,60000);await q.keyboard.up('w')},
  // the sets: the switch behind them, and the door is found by its light
  async 8(){const p=await open(8);await tried(p,[0,-13.0],[0,1.2,-15]);await look(p,[.6,-10.2],'study.current.live.things.find(q=>q.name==="lever").at');await p.waitForTimeout(300);await middle(p);await until(p,()=>!study.shut);await shot(p,'8-off');await p.waitForTimeout(3500);await go(p,10);await p.waitForTimeout(6000);assert.equal(await p.evaluate(()=>study.moving),false,'the concrete room is walked, not run through');
    await hidden(p);assert.equal(await p.evaluate(()=>study.journey.back(10)),null,'from the sets on there is no way back');assert.equal(await p.locator('nav button[aria-disabled=false]').count(),0,'not by the map either')},
  // nothing to do in the empty one but cross it
  async 10(){const p=await open(10);await go(p,12);
    await hidden(p);assert.equal(await shut(p),true,'the last carriage is seen through');for(const k of ['ArrowLeft','ArrowRight','Home'])await p.keyboard.press(k);await p.mouse.wheel(0,-300);await p.waitForTimeout(300);assert.equal(await at(p),12);assert.equal(await p.evaluate(()=>study.moving),false)
    assert.ok(await p.locator('nav button[aria-disabled=false]').count()>0,'whoever has been to the end goes where they like')},
  // whoever has not been anywhere cannot start in the middle
  async 0(){const p=await browser.newPage({viewport:{width:1200,height:740}});await p.goto(HOST+'?room=6',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000});assert.equal(await at(p),0,'an address alone leads to the platform');await p.waitForTimeout(5400);await p.locator('nav button').nth(3).click({force:true});await p.waitForTimeout(300);assert.equal(await at(p),0);await p.close()
    // and into the train one walks
    const q=await open(0);await hidden(q);await q.evaluate(()=>{const c=study.player;c.position.x=0;c.position.z=.2;c.rotation.set(0,0,0)});await q.waitForTimeout(200);await middle(q);await q.waitForTimeout(200);assert.equal(await q.evaluate(()=>study.moving),false);await q.keyboard.down('w');await until(q,()=>study.moving,5000);await q.keyboard.up('w');await until(q,()=>document.body.dataset.room==='11'&&!study.moving,60000)}
}
const names=Object.keys(walks).map(Number).filter(n=>!only.length||only.includes(n)),LANES=Number(process.env.LANES||4)
await Promise.all(Array.from({length:LANES},(_,k)=>(async()=>{for(const n of names.filter((_,i)=>i%LANES===k)){const s=Date.now(),pages=[];try{await mine.run(pages,walks[n]);console.log('✓ '+n+'  '+((Date.now()-s)/1000).toFixed(0)+' s')}catch(e){console.log('✗ '+n+'  '+String(e.message).slice(0,700));process.exitCode=1}finally{await Promise.all(pages.map(q=>q.close().catch(()=>{})))}}})()))
await browser.close();if(complaints.length){console.log([...new Set(complaints)].join('\n'));process.exitCode=1}
