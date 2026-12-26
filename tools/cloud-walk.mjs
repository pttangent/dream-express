import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
// Four visitors in carriage 02, at once: one who looks round at the end, one who does not, one who
// wanders between the columns, and one with a phone who comes in by the far door.
const host=process.env.URL||'http://localhost:5190',out='.work/story/';await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']}),problems=[]
async function open(size={width:1280,height:720},touch=false,extra=''){
  const page=await browser.newPage({viewport:size,hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>problems.push(e.stack.slice(0,600)));page.on('console',x=>{if(['error','warning'].includes(x.type())&&!x.text().includes('X4000'))problems.push(x.text().slice(0,900))})
  await page.goto(host+'/?study&room=2'+extra);await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000})
  await page.evaluate(()=>{window.heard=[];const g=study.current.gear,f=g.sound;g.sound=(n,l,at)=>{heard.push([n,+l.toFixed(2),+at.x.toFixed(1),+at.z.toFixed(1),performance.now()/1000]);f?.(n,l,at)}});return page
}
const logs=[],told=n=>{const l=[n];logs.push(l);return l}
const she=page=>page.evaluate(()=>{const {she,me}=study.current.live.feet;return {mode:she.mode,x:+she.x.toFixed(2),z:+she.z.toFixed(2),me:+me.z.toFixed(2),apart:+Math.hypot(she.x-me.x,she.z-me.z).toFixed(2),hers:heard.filter(q=>q[0]==='hers').length,his:heard.filter(q=>q[0]==='his').length}})
const face=(page,yaw,pitch=0)=>page.evaluate(([y,p])=>study.player.rotation.set(p,y,0,'YXZ'),[yaw,pitch])
const go=async(page,ms,keys=['KeyW'])=>{for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(k)}
const shot=(page,n)=>page.screenshot({path:out+n+'.png'})
async function back(){
  const page=await open(),log=told('looks round');const say=async n=>{const s=await she(page);log.push(n.padEnd(12)+JSON.stringify(s));return s}
  await face(page,0);await go(page,4000);const a=await say('on the way');assert.equal(a.mode,'follow');assert(a.apart>2&&a.apart<4.7,'too near or too far');assert(a.hers>1,'nobody behind')
  // early on one may look as long as one likes
  await face(page,Math.PI,-.32);await page.waitForTimeout(1500);await shot(page,'w-early');assert.equal((await say('early')).mode,'follow')
  await face(page,0);await go(page,2400);await face(page,Math.PI-.05,-.25);await page.waitForTimeout(250);await shot(page,'w-middle');await page.waitForTimeout(1400);assert.equal((await say('middle')).mode,'follow')
  await face(page,0);await go(page,2150);const c=await say('late');await page.waitForTimeout(3600);const d=await say('waited');assert.equal(d.mode,'follow');assert(d.apart>3.6,'she should have fallen behind')
  await face(page,.02);await go(page,560)
  // a glance does nothing, looking does
  await face(page,Math.PI,-.2);await page.waitForTimeout(350);await face(page,0);await page.waitForTimeout(500);assert.equal((await say('a glance')).mode,'follow')
  const s=await she(page);await page.evaluate(()=>{const {she}=study.current.live.feet,c=study.player;c.lookAt(she.x,.25,she.z);c.rotation.order='YXZ'});await page.waitForTimeout(1250);assert.equal((await say('a look')).mode,'go');assert.equal(await page.evaluate(()=>study.current.live.bloom.mode),'left','nothing was put down')
  for(const [n,ms] of [['w-go1',700],['w-go2',1500],['w-go3',2400],['w-go4',3600],['w-go5',3400]]){await page.waitForTimeout(ms);await shot(page,n)}
  const n=(await she(page)).hers;await page.waitForTimeout(4600);await face(page,0);await go(page,1200);await page.waitForTimeout(1600);const e=await say('after');assert.equal(e.mode,'gone');assert.equal(e.hers,n,'she is still heard');await page.close();return log.join('\n')
}
async function on(){
  const page=await open(),log=told('does not');await face(page,0);await go(page,11200);let s=await she(page);log.push('at the door '+JSON.stringify(s))
  await page.waitForFunction(()=>study.current.live.feet.she.mode==='beside',null,{timeout:16000});s=await she(page);log.push('beside      '+JSON.stringify(s));assert(s.apart<.9,'not beside one');assert.equal(await page.evaluate(()=>study.shut),true,'the way on is still shut')
  await face(page,-.35,-1.05);await page.waitForTimeout(1500);await shot(page,'w-beside');assert.equal((await she(page)).mode,'beside')
  // and turns round after all
  await face(page,Math.PI,-.4);await page.waitForFunction(()=>study.current.live.bloom.mode==='left',null,{timeout:4000});await page.waitForTimeout(1500);await shot(page,'w-beside-left');await page.close();return log.join('\n')
}
async function wander(){
  const page=await open(),log=told('wanders');await face(page,0);await go(page,2600);await face(page,-Math.PI/2);await go(page,1100);await face(page,0);await go(page,900);await face(page,Math.PI/2);await go(page,1500);await face(page,Math.PI);await go(page,1100);await page.waitForTimeout(1600)
  const s=await she(page);log.push('round       '+JSON.stringify(s));assert(s.apart>1&&s.apart<4,'lost');
  await face(page,0);await go(page,1700,['KeyW','ShiftLeft']);const r=await she(page);log.push('ran         '+JSON.stringify(r));await page.waitForTimeout(2200);const q=await she(page);log.push('caught up   '+JSON.stringify(q));assert(r.apart>q.apart-.2,'she never fell behind')
  await page.waitForTimeout(1200);const n=(await she(page)).hers;await page.waitForTimeout(1500);assert.equal((await she(page)).hers,n,'she does not stop');await page.close();return log.join('\n')
}
async function phone(){
  const page=await open({width:390,height:844},true),log=told('phone');await page.waitForTimeout(1200);await shot(page,'w-phone')
  await page.evaluate(()=>{study.player.position.set(0,1.6,-19)});await page.close()
  const far=await open({width:390,height:844},true,'&eye=0,1.6,-19.5&to=0,1.5,0');await far.waitForTimeout(700);const s=await she(far);log.push('far door    '+JSON.stringify(s));assert.equal(s.mode,'gone');await far.close();return log.join('\n')
}
const all={back,on,wander,phone},r=await Promise.allSettled((process.env.ONLY?.split(',')||Object.keys(all)).map(k=>all[k]()));await browser.close()
for(const l of logs)console.log(l.join('\n'))
for(const q of r)if(q.status!=='fulfilled')console.log('FAILED '+q.reason.message.slice(0,500))
if(problems.length)console.log('PROBLEMS\n'+[...new Set(problems)].join('\n'))
if(problems.length||r.some(q=>q.status!=='fulfilled'))process.exitCode=1
