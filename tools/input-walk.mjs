// Mouse and keys, a controller, a telephone: node tools/input-walk.mjs [mouse|pad|phone|sit]   HOST, SHOTS=directory
import {mkdirSync} from 'node:fs';import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright'),HOST=process.env.HOST||'http://localhost:5214/',S=(process.env.SHOTS||'.work/input')+'/';mkdirSync(S,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':'d3d11'),'--ignore-gpu-blocklist']}),t0=Date.now();let bad=0
const ok=(n,v,more='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n+' '+more)}
async function open(q,o={},before){const x=await b.newContext({viewport:{width:1100,height:660},...o}),p=await x.newPage();p.on('pageerror',e=>ok('no errors',false,e.message.slice(0,200)));if(before)await p.addInitScript(before);await p.goto(HOST+'?study&lock&'+q);await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:90000});await p.waitForTimeout(700);return p}
const yaw=p=>p.evaluate(()=>[study.player.rotation.y,study.player.rotation.x]),at=p=>p.evaluate(()=>study.player.position.toArray()),w=(p,ms)=>p.waitForTimeout(ms),has=(p,c)=>p.evaluate(c=>document.body.classList.contains(c),c),panel=p=>p.evaluate(()=>document.querySelector('#panel').open),picked=p=>p.evaluate(()=>[...document.querySelectorAll('nav button')].findIndex(b=>b.classList.contains('picked')))
const aim=(p,o)=>p.evaluate(o=>{const f=eval(o),v=study.player.position.clone();f.updateWorldMatrix(true,false);f.getWorldPosition(v);const d=v.clone().sub(study.player.position);d.y=0;d.normalize();study.player.position.x=v.x-d.x*1.3;study.player.position.z=v.z-d.z*1.3;study.player.lookAt(v);study.player.rotation.z=0},o)
const room=(p,n)=>p.waitForFunction(n=>study.current.p.id===n&&!study.moving,n,{timeout:60000}).then(()=>true,()=>false)
const PADS=()=>{const g={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.G=g;navigator.getGamepads=()=>[g,null,null,null]}
const jobs={
  async duck(){
    const p=await open('room=3',{},PADS)
    await p.evaluate(()=>{
      const c=study.player,l=study.current.live
      c.position.set(-.45,1.6,-25.3);c.lookAt(-2.02,.84,-25.12)
      window.pileLit=()=>{
        let lit=false
        study.current.scene.getObjectByName('疊好的衣服').traverse(o=>{
          if(o.name==='glint'&&o.visible&&Math.abs(o.material.uniforms.uAt.value)<.55)lit=true
        })
        return lit
      }
    })
    ok('no clothes cue before picking up',!await p.evaluate(()=>pileLit()))
    await p.evaluate(()=>study.current.live.take())
    await p.waitForFunction(()=>pileLit(),null,{timeout:8000})
    await p.screenshot({path:S+'duck-cue.png'})
    await p.waitForFunction(()=>!pileLit())
    await p.waitForFunction(()=>pileLit(),null,{timeout:8000})
    ok('the light returns while the duck is held',await p.evaluate(()=>study.current.gear.held))
    await p.evaluate(()=>G.buttons[1].pressed=true)
    await p.waitForFunction(()=>!study.current.gear.held)
    await p.evaluate(()=>G.buttons[1].pressed=false)
    await w(p,150)
    ok('no glint after the drop',await p.evaluate(()=>!pileLit()))
    await p.waitForFunction(()=>study.current.live.toy.home&&!study.current.live.toy.fall,null,{timeout:5000})
    ok('the clothes accept the duck',await p.evaluate(()=>study.current.gear.lock.open))
  },
  async mixed(){
    const p=await open('room=1',{viewport:{width:390,height:844},hasTouch:true,isMobile:true},PADS)
    async function input(button,axis=0){
      await p.evaluate(async ([button,axis])=>{
        const frame=()=>new Promise(r=>requestAnimationFrame(r))
        if(button!=null)G.buttons[button].pressed=true
        G.axes[0]=axis;await frame();await frame()
        if(button!=null)G.buttons[button].pressed=false
        G.axes[0]=0;await frame();await frame()
      },[button,axis])
    }
    const focus=()=>p.evaluate(()=>document.activeElement.id)
    async function check(mode){
      const show=mode==='touch'
      ok(mode+' tutorial',await p.locator('#hint .by-'+mode).isVisible()&&await p.locator('#hint>span:visible').count()===1)
      for(const id of ['gyro','glow','joystick'])ok(mode+' '+id,await p.locator('#'+id).isVisible()===show)
    }
    await check('touch')
    await input(9);await check('pad')
    ok('ticket opens on sound',await focus()==='soundEnabled')
    await input(0);await w(p,200)
    ok('A mutes sound',!await p.locator('#soundEnabled').isChecked())
    await input(2)
    ok('X selects stereo while muted',await focus()==='spatial'&&!await p.locator('#spatial').isChecked()&&await p.locator('#switchResult').innerText()==='一般立體聲（目前靜音）')
    await input(8)
    ok('View enables sound only',await p.locator('#soundEnabled').isChecked()&&!await p.locator('#spatial').isChecked())
    await input(null,1)
    ok('left stick selects spatial',await focus()==='spatial')
    await input(null,1)
    ok('left stick selects fullscreen',await focus()==='screen')
    await input(5);await w(p,300)
    ok('RB enters fullscreen',await p.evaluate(()=>!!document.fullscreenElement),await p.locator('#switchResult').innerText())
    await p.screenshot({path:S+'mixed-ticket.png'})
    await input(0);await w(p,300)
    ok('A exits fullscreen',await p.evaluate(()=>!document.fullscreenElement))
    await input(14);ok('D-pad returns to spatial',await focus()==='spatial')
    await input(14);ok('D-pad returns to sound',await focus()==='soundEnabled')
    await input(13);ok('D-pad selects report',await focus()==='report')
    await input(0);ok('A opens report',await focus()==='bugText')
    await input(1);ok('B returns to ticket',await focus()==='report')
    await input(1);ok('B closes ticket',!await panel(p))
    await p.screenshot({path:S+'mixed-pad.png'})
    await p.keyboard.press('w');await check('mouse')
    await p.touchscreen.tap(270,350);await check('touch')
    await p.screenshot({path:S+'mixed-phone.png'})
  },
  async mouse(){const p=await open('room=1');await p.mouse.move(550,330);await p.screenshot({path:S+'mouse-0.png'});await p.mouse.click(550,330);await w(p,500);ok('a click catches the pointer',await has(p,'locked'))
    let a=await yaw(p);await p.mouse.move(650,330,{steps:6});await w(p,150);let c=await yaw(p);ok('to the right is to the right',c[0]<a[0]-.1,(c[0]-a[0]).toFixed(2));await p.mouse.move(650,390,{steps:5});await w(p,150);ok('down is down',(await yaw(p))[1]<c[1]-.05)
    await p.evaluate(()=>study.player.rotation.set(0,0,0));const s=await at(p);await p.keyboard.down('KeyW');await w(p,2000);await p.keyboard.up('KeyW');const e=await at(p),v=Math.hypot(e[0]-s[0],e[2]-s[2])/2;ok('one strolls',v>1&&v<1.6,v.toFixed(2)+' m/s')
    await aim(p,'study.current.live.room.can');await w(p,300);ok('the mark opens on the can',await has(p,'onto'));await p.screenshot({path:S+'mouse-1.png'})
    await p.mouse.down();await p.mouse.up();await w(p,700);ok('left takes it',await p.evaluate(()=>study.current.gear.held));ok('and says how to put it down',await p.locator('#drop').isVisible());await p.screenshot({path:S+'mouse-2.png'})
    await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});await w(p,600);ok('right puts it down',!await p.evaluate(()=>study.current.gear.held))
    await p.keyboard.press('KeyQ');await w(p,1000);const n=await p.evaluate(()=>{let n=new Set();study.current.scene.traverse(o=>{if(o.name==='glint'&&o.visible)n.add(o.material)});return n.size});ok('Q shows what there is',n>0,n+' lights');await p.screenshot({path:S+'mouse-q.png'})
    await p.keyboard.press('KeyE');await w(p,300);ok('E switches to stereo',await p.locator('#sound').getAttribute('aria-pressed')==='false');await p.keyboard.press('KeyE')
    await p.evaluate(()=>{for(const n of [1,3,2])study.journey.enter(n)});await p.keyboard.press('Digit3');await w(p,200);ok('3 once only points',await picked(p)===2&&!await p.evaluate(()=>study.moving));await p.screenshot({path:S+'mouse-3.png'});await w(p,2900);ok('and is forgotten',await picked(p)===-1)
    await p.keyboard.press('Digit3');await p.keyboard.press('Digit3');ok('3 twice goes there',await room(p,2))
    await p.keyboard.press('Digit9');await p.keyboard.press('Digit9');await w(p,500);ok('not to where one has not been',await p.evaluate(()=>study.current.p.id===2&&!study.moving))
    await p.evaluate(()=>document.exitPointerLock());await w(p,500);ok('let go, the stamps are there',await panel(p));await p.screenshot({path:S+'mouse-esc.png'});await p.mouse.click(550,60);await p.locator('#close').click().catch(()=>{});await w(p,600);ok('closed, the pointer is caught again',!await panel(p)&&await has(p,'locked'))},
  async sit(){const p=await open('room=11');await p.mouse.click(550,330);await w(p,400);await p.evaluate(()=>{let q=null;study.current.scene.traverse(o=>{if(!q&&o.userData.sit&&o.geometry)q=o});q.geometry.computeBoundingBox();const v=study.player.position.clone();q.geometry.boundingBox.getCenter(v);study.player.position.set(0,study.player.position.y,v.z+.2);study.player.lookAt(v);study.player.rotation.z=0});await w(p,350);ok('the mark opens on a seat',await has(p,'onto'));
    const s=await at(p);await p.mouse.down();await p.mouse.up();await w(p,1300);
    const e=await at(p);ok('one sits',e[1]<s[1]-.15,(e[1]-s[1]).toFixed(2));await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});await w(p,1400);ok('right stands up',(await at(p))[1]>s[1]-.08)},
  async pad(){const p=await open('room=1',{},PADS),press=async(i,ms=90)=>{await p.evaluate(i=>{G.buttons[i]={pressed:true,value:1}},i);await w(p,ms);await p.evaluate(i=>{G.buttons[i]={pressed:false,value:0}},i);await w(p,120)},axes=l=>p.evaluate(l=>{G.axes=l},l)
    let a=await yaw(p);await axes([0,0,.9,0]);await w(p,500);await axes([0,0,0,0]);let c=await yaw(p);ok('the right stick looks',c[0]<a[0]-.4,(c[0]-a[0]).toFixed(2));ok('and the signs are those of a controller',await p.locator('#hint .by-pad').isVisible())
    await p.evaluate(()=>study.player.rotation.set(0,0,0));const s=await at(p);await axes([0,-1,0,0]);await w(p,1000);await axes([0,-.45,0,0]);const m=await at(p);await w(p,1000);await axes([0,0,0,0]);const e=await at(p);ok('the left stick walks, half pressed more slowly',s[2]-m[2]>.9&&m[2]-e[2]>.2&&m[2]-e[2]<.75*(s[2]-m[2]),(s[2]-m[2]).toFixed(2)+' '+(m[2]-e[2]).toFixed(2));await p.screenshot({path:S+'pad-0.png'})
    await aim(p,'study.current.live.room.can');await w(p,300);await press(0);await w(p,600);ok('A takes',await p.evaluate(()=>study.current.gear.held));await press(1);await w(p,500);ok('B puts down',!await p.evaluate(()=>study.current.gear.held))
    await press(3);await w(p,900);ok('Y shows what there is',await p.evaluate(()=>{let n=new Set();study.current.scene.traverse(o=>{if(o.name==='glint'&&o.visible)n.add(o.material)});return n.size})>0);await press(2);await w(p,300);ok('X switches to stereo',await p.locator('#sound').getAttribute('aria-pressed')==='false')
    await press(8);ok('View mutes in game',!await panel(p)&&await p.evaluate(()=>localStorage.dreamMuted==='1'&&localStorage.dreamSpatial==='0'))
    await press(8);ok('View restores sound',await p.evaluate(()=>localStorage.dreamMuted==='0'))
    await press(4);ok('LB shows info',await panel(p)&&await p.locator('#setSpeed').isVisible());await press(1)
    await p.evaluate(()=>{for(const n of [1,3,2])study.journey.enter(n)});await press(15);ok('the cross opens the line',await picked(p)===0);await press(15);await press(15);ok('and goes along it',await picked(p)===2);await p.screenshot({path:S+'pad-line.png'});const q=await at(p);await axes([0,-1,0,0]);await w(p,400);await axes([0,0,0,0]);ok('nobody walks meanwhile',Math.abs((await at(p))[2]-q[2])<.02);await press(1);ok('B goes back to the game',await picked(p)===-1)
    await press(15);await press(15);await press(0);ok('A goes there',await room(p,3));await press(9);await w(p,300);ok('Start is the stamps',await panel(p));await press(13);await press(13);await press(15);ok('the cross moves in them',await p.evaluate(()=>document.activeElement?.closest('#ledger')!=null),await p.evaluate(()=>document.activeElement?.innerText?.replace(/\s+/g,' ')));await p.screenshot({path:S+'pad-start.png'});await press(9);await w(p,200);ok('Start again closes them',!await panel(p))
    await p.evaluate(()=>{study.current.live.take();});await w(p,600);await press(1);await w(p,500);ok('the duck is put down too',!await p.evaluate(()=>study.current.gear.held))},
  async phone(){const p=await open('room=5',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}),turn=(a,be)=>p.evaluate(([a,be])=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:a,beta:be,gamma:0})),[a,be]);await p.screenshot({path:S+'phone-0.png'})
    ok('its own signs',await p.locator('#hint .by-touch').isVisible()&&await p.locator('#glow').isVisible());await p.locator('#gyro').tap();await w(p,300);await turn(10,90);const a=await yaw(p);for(let i=1;i<=10;i++)await turn(10+i*3,90);let c=await yaw(p);ok('turned to the left, one looks left',Math.abs(c[0]-a[0]-.5236)<.02,(c[0]-a[0]).toFixed(3));for(let i=1;i<=8;i++)await turn(40,90-i*3);const d=await yaw(p);ok('tipped, one looks down',Math.abs(d[1]-c[1]+.419)<.03,(d[1]-c[1]).toFixed(3))
    for(let i=0;i<=20;i++)await turn(40+i*18,66);await p.evaluate(()=>study.player.rotation.set(0,0,0));await p.locator('#glow').tap()
    // The reveal samples the view over several frames, especially on phones.
    const n=await p.waitForFunction(()=>{const lights=new Set();study.current.scene.traverse(o=>{if(o.name==='glint'&&o.visible)lights.add(o.material)});return lights.size>4&&lights.size},null,{timeout:10000}).then(h=>h.jsonValue())
    ok('the light button shows things',n>4,n+' lights');await p.screenshot({path:S+'phone-1.png'})
    const e=await yaw(p);const x=await p.context().newCDPSession(p),f=(type,...l)=>x.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y])=>({x,y}))});await f('touchStart',[200,300]);for(let i=1;i<6;i++)await f('touchMove',[200+i*20,300]);await f('touchEnd');ok('a finger still turns it',(await yaw(p))[0]>e[0]+.3);await w(p,700);await p.locator('#gyro').tap();await w(p,500);const g=await yaw(p);await turn(200,60);await turn(205,60);ok('and it can be left off',Math.abs((await yaw(p))[0]-g[0])<.001,await p.locator('#gyro').getAttribute('aria-pressed')+' '+((await yaw(p))[0]-g[0]).toFixed(3))}
}
const only=process.argv.slice(2),todo=Object.entries(jobs).filter(([n])=>!only.length||only.includes(n));for(const [n,f] of todo)await f().catch(e=>ok(n,false,e.message.split('\n')[0]));await b.close();console.log(bad?bad+' failed':'all ok',((Date.now()-t0)/1000|0)+' s');process.exit(bad?1:0)
