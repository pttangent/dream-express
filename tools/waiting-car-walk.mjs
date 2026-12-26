import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
// Visitors to the waiting car, all at once: one comes from the platform and goes on to the first
// station and back again; one walks into everything; one reads and sits down; one has a phone.
const host=process.env.URL||'http://localhost:5190',out='.work/platform/',CAR=11
await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
const problems=[]
async function open(size,touch,search='&room=11'){
  const page=await browser.newPage({viewport:size,hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>problems.push(e.stack.slice(0,600)))
  page.on('console',x=>{if(['error','warning'].includes(x.type())&&!x.text().includes('X4000'))problems.push(x.text().slice(0,600))})
  await page.goto(host+'/?study&free'+search);await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:30000})
  return page
}
const WIDE={width:1280,height:720}
const where=page=>page.evaluate(()=>{const p=study.player.position,d=study.player.getWorldDirection(p.clone());return {room:study.current.p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),dx:+d.x.toFixed(2),dz:+d.z.toFixed(2)}})
// What is touched is what was last drawn: whoever is put somewhere has to be seen there first, however long
// a busy graphics card takes over it.
const drawn=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
const put=async(page,x,z,yaw,pitch=0)=>{await page.evaluate(([x,z,yaw,pitch])=>{study.player.position.set(x,1.55,z);study.player.rotation.set(pitch,yaw,0,'YXZ')},[x,z,yaw,pitch]);await drawn(page)}
const settle=(page,n)=>page.waitForFunction(n=>study.current.p.id===n&&!study.moving,n,{timeout:40000})
// the first station: which one that is depends on what is open today
const onward=async page=>{await page.waitForFunction(c=>study.current.p.id!==c&&!study.moving,CAR,{timeout:40000});const {room}=await where(page);assert(room>0&&room<11,'on to '+room);return room}
const project=(page,at)=>page.evaluate(at=>{const v=study.player.position.clone().set(...at).project(study.player);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},at)
async function through(){
  const page=await open(WIDE,false,''),log=[]
  await page.click('#go');await settle(page,CAR);const a=await where(page);log.push('from the platform '+JSON.stringify(a));assert(Math.abs(a.x-.63)<.05&&Math.abs(a.z+.06)<.05,'not where one stood on the train')
  assert.equal(await page.locator('h1').innerText(),'等待室');assert.equal(await page.locator('#count span').innerText(),'00 / 10','the waiting car is not a station')
  await page.click('#go');log.push('on to '+await onward(page))
  await page.click('#previous');await settle(page,CAR);const b=await where(page);log.push('and back '+JSON.stringify(b));assert(b.z<-14&&b.dz>.9,'not at the far end, looking back')
  await page.click('#previous');await settle(page,0);log.push('home '+JSON.stringify(await where(page)))
  await page.close();return 'through\n'+log.join('\n')
}
async function walk(){
  const page=await open(WIDE,false),log=[]
  const go=async(name,x,z,yaw,ms,test)=>{await put(page,x,z,yaw);await page.keyboard.down('KeyW');await page.waitForTimeout(ms);await page.keyboard.up('KeyW');const q=await where(page);log.push(name.padEnd(10)+JSON.stringify([q.x,q.z]));assert(q.room===CAR&&test(q),name+' '+JSON.stringify(q))}
  const {PI}=Math
  await go('bulkhead',0,.6,PI,700,q=>q.z<1.10&&q.z>.95);await go('exit',0,-15,0,700,q=>q.z>-15.65&&q.z<-15.55)
  await go('door',0,0,-PI/2,900,q=>q.x>1.0&&q.x<1.12);await go('bench',.2,-1.1,-PI/2,700,q=>q.x<.67);await go('board',.9,-.4,0,700,q=>q.z>-1.32)
  await go('seat',0,-3.15,-PI/2,700,q=>q.x<.25);await go('window',0,-2.31,-PI/2,900,q=>q.x>1.0)
  // the whole length of it, straight on
  await put(page,0,.9,0);await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');await page.waitForTimeout(5200);await page.keyboard.up('KeyW');const e=await where(page);log.push('length    '+JSON.stringify([e.x,e.z]));assert(e.z<-15.4,'something stands in the aisle '+e.z)
  await page.close();return 'walk\n'+log.join('\n')
}
async function read(){
  const page=await open(WIDE,false),log=[],title=()=>page.evaluate(()=>document.querySelector('#panel').open?document.querySelector('#panel h2').textContent:null)
  const click=async(name,x,z,yaw,pitch,at,want)=>{await put(page,x,z,yaw,pitch);await page.waitForTimeout(120);const p=await project(page,at);await page.mouse.move(...p);await page.waitForTimeout(80);assert(await page.evaluate(()=>document.querySelector('body>canvas').classList.contains('door')),name+': no sign that it can be touched');await page.mouse.click(...p);await page.waitForTimeout(150);const t=await title();log.push(name+': '+t);assert.equal(t,want);await page.click('#close')}
  await click('first bill',0,.4,0,.18,[0,2.0,-1.70],'夢遊列車');await click('second',0,-1.9,0,.2,[0,2.0,-3.2],'什麼是「核」')
  await click('left half',0,-3.6,0,.2,[-.25,2.0,-4.87],'池核');await click('right half',0,-3.6,0,.2,[.25,2.0,-4.87],'童核')
  await click('from behind',0,-6.2,Math.PI,.2,[.25,2.0,-4.87],'池核');await click('visit',0,-8.2,0,.2,[-.25,2.0,-9.60],'參觀方式');await click('soon',0,-10,0,.2,[0,2.0,-11.27],'策展中')
  await click('notice',0,-14.6,-.3,-.1,[.62,1.1,-16.04],'觀展提示');await click('imprint',0,-14.6,.3,-.1,[-.62,1.1,-16.04],'製作與授權');await click('line',-.2,-.3,-Math.PI/2+.4,.3,[1.18,1.98,0],'沿途印章')
  // sitting down, looking about, getting up
  await put(page,0,-2.3,-Math.PI/2-.45,-.8);await page.waitForTimeout(150);const p=await project(page,[.95,.44,-1.85]);await page.mouse.click(...p);await page.waitForTimeout(1300)
  const s=await where(page);log.push('seated '+JSON.stringify(s));assert(s.y<1.2&&s.x>.9,'still standing');await page.screenshot({path:out+'c-sit.png'})
  await page.keyboard.down('KeyW');await page.waitForTimeout(1200);await page.keyboard.up('KeyW');const u=await where(page);log.push('up '+JSON.stringify(u));assert(u.y>1.5&&Math.abs(u.x)<.35,'did not get up')
  await page.close();return 'read\n'+log.join('\n')
}
async function phone(){
  const page=await open({width:390,height:844},true),log=[]
  await page.waitForTimeout(400);await page.screenshot({path:out+'c-phone.png'});const p=await project(page,[0,2.0,-1.70]);assert(p[0]>40&&p[0]<350&&p[1]>90,'first bill out of the picture '+p)
  await page.touchscreen.tap(...p);await page.waitForTimeout(300);log.push(await page.locator('#panel h2').innerText());await page.locator('#close').tap()
  await page.locator('#info').tap();await page.waitForTimeout(200);assert((await page.locator('#panel section').innerText()).includes('校園霸凌'));await page.locator('#close').tap()
  await page.locator('#go').tap();log.push('on to '+await onward(page));await page.close();return 'phone\n'+log.join('\n')
}
const r=await Promise.allSettled([through(),walk(),read(),phone()])
for(const q of r)console.log(q.status==='fulfilled'?q.value:'FAILED '+q.reason.message.slice(0,500))
await browser.close()
if(problems.length)console.log('PROBLEMS\n'+[...new Set(problems)].join('\n'))
if(problems.length||r.some(q=>q.status!=='fulfilled'))process.exitCode=1
