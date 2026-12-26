import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
// Six visitors at once. One walks the platform with the keys and tries to get off it. One has
// something to eat. One pulls the cord on a phone, rides, comes back, and looks at the lamp. One is
// far along the platform when it is time to leave, one in the corner of the hut, and one is in a hurry.
const host=process.env.URL||'http://localhost:5190',out='.work/platform/'
await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
const problems=[]
async function open(size,touch,search=''){
  const page=await browser.newPage({viewport:size,hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>problems.push(e.stack.slice(0,600)))
  page.on('console',x=>{if(['error','warning'].includes(x.type()))problems.push(x.text().slice(0,600))})
  await page.goto(host+'/?study&free'+search)
  await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:30000})
  return page
}
const where=page=>page.evaluate(()=>{const p=study.player.position;return {room:study.current.p.id,x:+p.x.toFixed(2),z:+p.z.toFixed(2),y:+p.y.toFixed(2),lit:study.current.gear?.lit}})
// What is touched is what was last drawn: whoever is put somewhere has to be seen there first, however long
// a busy graphics card takes over it.
const drawn=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
const put=async(page,x,z,yaw,pitch=0)=>{await page.evaluate(([x,z,yaw,pitch])=>{study.player.position.set(x,1.55,z);study.player.rotation.set(pitch,yaw,0,'YXZ')},[x,z,yaw,pitch]);await drawn(page)}
const WIDE={width:1280,height:720},WEST=Math.PI/2,EAST=-Math.PI/2,OUT=Math.PI,IN=0
async function walk(){
  const page=await open(WIDE,false),log=[]
  const go=async(name,x,z,yaw,ms,test)=>{
    await put(page,x,z,yaw);await page.keyboard.down('KeyW');await page.waitForTimeout(ms);await page.keyboard.up('KeyW')
    const q=await where(page);log.push(name.padEnd(8)+JSON.stringify([q.x,q.z]));assert(q.room===0&&test(q),name+' '+JSON.stringify(q))
  }
  await go('hut',-4.4,2,EAST,700,q=>q.x<-3.5&&q.x>-3.62);await go('jamb',-2.9,-.4,OUT,700,q=>q.z<.26);await go('way in',.1,-.4,OUT,1700,q=>q.z>2.8&&q.z<2.94)
  await go('stove',-1.02,.4,OUT,900,q=>q.z<1.42);await go('side row',-1.9,2.9,WEST,700,q=>q.x>-2.42);await go('wall',.3,1.4,EAST,700,q=>q.x<.97)
  await go('west',-11.6,1,WEST,900,q=>q.x>-12.8&&q.x<-12.4);await go('east',11.6,1,EAST,900,q=>q.x<12.7&&q.x>12.2)
  await go('fence',4,2.6,OUT,900,q=>q.z<3.75);await go('edge',4,-.6,IN,900,q=>q.z>-1.62);await go('door',0,-.6,IN,900,q=>q.z>-1.62)
  await page.close();return 'walk\n'+log.join('\n')
}
async function eat(){
  const page=await open(WIDE,false),log=[],rice=()=>page.evaluate(()=>study.current.gear.rice)
  const aim=()=>page.evaluate(()=>{const v=study.current.scene.getObjectByName('rice ball').parent.getWorldPosition(study.player.position.clone()).project(study.player);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})
  await put(page,-.96,.08,OUT,-.2);await page.waitForTimeout(150)
  await page.mouse.click(...await aim());assert.equal(await rice(),4,'too far away to reach')
  await put(page,-.71,2.50,OUT+.25,-.83);await page.waitForTimeout(150)
  const at=await aim();await page.mouse.move(...at);await page.waitForTimeout(80);assert(await page.evaluate(()=>document.querySelector('body>canvas').classList.contains('door')),'no sign that it can be touched')
  assert.equal(await rice(),4,'looking is not eating')
  for(const n of [3,1]){
    await page.mouse.click(...at);assert.equal(await rice(),n);await page.mouse.click(...at);assert.equal(await rice(),n,'one at a time')
    await page.waitForTimeout(700);await page.screenshot({path:out+'rice-'+n+'.png'});await page.waitForTimeout(2700);assert.equal(await rice(),n-1,'nobody else is eating');log.push('you '+n+' · someone '+(n-1))
  }
  await page.close();return 'eat\n'+log.join('\n')
}
// Every frame of a ride: which room, where the eyes are, how far they are open, where the train is
const record=(page,n)=>page.evaluate(n=>new Promise(done=>{
  const q=[],t0=performance.now(),from=study.current.p.id;study.jump(n,n===0)
  const step=()=>{const p=study.player.position;q.push([study.current.p.id,p.x,p.z,study.eyes.lids,study.current.gear?.rolled??0,(performance.now()-t0)/1000,study.current.gear?.gape??0,study.eyes.white||0]);study.current.p.id!==from&&!study.moving?done(q):requestAnimationFrame(step)};step()}),n)
// Nobody shuts their eyes. Boarding is one take: no dark and no light either; coming home by the map one goes through the light.
function judge(q,name,light){
  const cut=q.findIndex(f=>f[0]!==q[0][0]);assert(cut>0,name+': went nowhere');assert(q.every(f=>f[3]>.97),name+': it went dark, '+Math.min(...q.map(f=>f[3])))
  if(light)assert(q[cut-1][7]>.97&&q.at(-1)[7]<.02,name+': not through the light');else assert(q.every(f=>f[7]<.02),name+': there was light in between')
  return name+' '+(light?'through the light':'in one take')+', there after '+q[cut][5].toFixed(1)+' s, free to go at '+q.at(-1)[5].toFixed(1)+' s'
}
async function ride(){
  const page=await open({width:390,height:844},true),log=[]
  const door=await page.evaluate(()=>[-.39,.39].map(x=>{const v=study.player.position.clone().set(x,1.7,-2.1).project(study.player);return Math.round((v.x+1)/2*innerWidth)}))
  // the cord is in the hut
  await page.evaluate(()=>{const c=study.player,h=study.current.p.home;c.position.set(...h.eye);c.lookAt(...h.target);c.updateMatrixWorld()});await page.waitForTimeout(150);await page.screenshot({path:out+'phone-hut.png'})
  const spot=await page.evaluate(()=>{const v=study.current.scene.getObjectByName('shade').getWorldPosition(study.player.position.clone()).project(study.player);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight+8]})
  log.push('lamp at '+spot.map(Math.round)+' · doorway from '+door+' of 390')
  assert(spot[0]>12&&spot[0]<378&&door.every(x=>x>6&&x<384),'lamp or door out of frame')
  await page.touchscreen.tap(...spot);await page.waitForTimeout(600)
  const out1=await where(page);assert(out1.lit<.05&&await page.evaluate(()=>study.moving),'the cord does nothing')
  await page.waitForFunction(()=>study.current.p.id===11&&!study.moving,null,{timeout:40000})
  log.push(judge(await record(page,0),'home',true));const home=await where(page);assert(home.lit>.95,'nobody left the lamp on')
  assert.equal(await page.evaluate(()=>study.current.gear.rolled),0,'the train is not where it was')
  await page.close();return 'ride\n'+log.join('\n')
}
async function late(){
  const page=await open(WIDE,false);await put(page,12.2,2.8,WEST);await page.waitForTimeout(100)
  const q=await record(page,11),out0=q.filter(f=>f[0]===0)
  const wrong=out0.find(([,x,z,,roll])=>z<-2.1&&Math.abs(x-roll)>.42);assert(!wrong,'through the side of the train '+wrong)
  const away=out0.at(-1)[4];assert(away<-4,'it did not leave '+away);assert(!out0.some(f=>f[4]<-.02&&f[6]>.02),'it left with the door open')
  await page.close();return 'late\n'+judge(q,'boarding')+', train '+(-away).toFixed(1)+' m on its way'
}
async function hut(){
  const page=await open(WIDE,false);await put(page,.7,3.0,WEST);await page.waitForTimeout(100)
  const q=(await record(page,11)).filter(f=>f[0]===0),wrong=q.find(([,x,z])=>z>.3&&z<.75&&(x<-2.5||x>.36)||x>.85&&z>.3||z>1.4&&z<2.6&&Math.abs(x+1.02)<.5);assert(!wrong,'through the hut or the stove '+wrong)
  await page.close();return 'hut\nout by the doorway'
}
async function hurry(){
  const page=await open(WIDE,false),t=Date.now()
  await page.evaluate(()=>study.jump(11));await page.waitForTimeout(500);await page.mouse.click(640,360)
  await page.waitForFunction(()=>study.current.p.id===11&&!study.moving,null,{timeout:40000})
  const s=(Date.now()-t)/1000;assert(s<11,'no shorter for being asked twice '+s);await page.close();return 'hurry\nin the next room and awake after '+s.toFixed(1)+' s'
}
const r=await Promise.allSettled([walk(),ride(),eat(),late(),hut(),hurry()])
for(const q of r)console.log(q.status==='fulfilled'?q.value:'FAILED '+q.reason.message)
await browser.close()
if(problems.length)console.log('PROBLEMS\n'+[...new Set(problems)].join('\n'))
if(problems.length||r.some(q=>q.status!=='fulfilled'))process.exitCode=1
