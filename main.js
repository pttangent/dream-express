import {t,language} from './src/language.js'
import {showVisits} from './src/visits.js'
import {input,hands} from './src/input.js'
import {revealer} from './src/reveal.js'
import * as T from 'three'
import {buildWorld} from './src/world.js'
import {controls,save} from './src/interface.js'
import {pulse} from './src/haptics.js'
import {audioEngine} from './src/audio.js'
import {optics} from './optics.js'
import {carriage} from './src/carriages.js'
import {storage} from './src/maintenance.js'
import route from './route.json'
import {DEPOT,isOpen,nextOpen,place,FOYER,WAKE,STOPS} from './src/curation.js'
import {journey} from './src/journey.js'
import {diary} from './src/diary.js'
import {brought} from './src/saveCode.js'
import {traffic} from './src/download.js'
import {tape} from './src/tape.js'
import {down,inset} from './src/passage.js'

const query=new URLSearchParams(location.search)
const touch=matchMedia('(pointer:coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
// ?free: every door open and the whole map to jump about on, as it was before there were locks. For whoever is hanging the exhibition.
// The copy on GitHub Pages is where things are tried out: there it is always so, unless one asks for ?locked, to walk it as a visitor.
const free=query.has('free')||location.hostname==='pttangent.github.io'&&!query.has('locked')
let muted=false,spatial=true
try{muted=localStorage.dreamMuted==='1';spatial=localStorage.dreamSpatial!=='0'}catch{}
const audio=audioEngine(pulse,{spatial,reduced})
if(!muted&&window.AudioContext)audio.start()
const unlockSound=()=>audio.unlock()?.catch(()=>{})
for(const event of ['pointerdown','pointerup','keydown','touchend','gamepadconnected'])
  window.addEventListener(event,unlockSound,{capture:true,passive:true})
const ui=controls({visit,again,skip},audio,go,{may:n=>free?isOpen(n)&&n!==at:!!world&&journey.may(n,at),held:()=>!free&&journey.held(at),context:()=>world&&diary.context(cam,{shut:shut(),held:!!world.gear?.held,over:!!world.gear?.over,sitting:!!rest,free})})
const loader=document.querySelector('#loader')
if(language==='en'){
  loader.querySelector('span').textContent=t('夢遊列車')
  loader.querySelector('small').textContent=''
}
document.title=t('夢遊列車')
let renderer
try{renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance'})}
catch(error){loadError(error);throw error}
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.info.autoReset=false
const canvas=renderer.domElement
const describeCanvas=()=>canvas.setAttribute('aria-label',t('可步行的夢遊列車展覽'))
describeCanvas()
document.addEventListener('dreamlanguage',describeCanvas)
document.body.prepend(canvas)
// The visible canvas is a full-screen composite. Multisample the HDR
// geometry target instead, including curved analytic silhouettes.
const gl=renderer.getContext()
const samplesFor=format=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[])
const depthModes=samplesFor(gl.DEPTH_COMPONENT24)
const aaChoice=query.get('aa')
const requestedSamples=aaChoice==='0'?0:aaChoice==='2'?2:4
const samples=Math.max(0,...samplesFor(gl.RGBA16F).filter(n=>n<=requestedSamples&&depthModes.includes(n)))
const draw=optics(renderer,touch,samples)
const cam=new T.PerspectiveCamera(57,1,.035,156)
cam.rotation.order='YXZ'
const ray=new T.Raycaster(),keys=new Set(),stick=new T.Vector2()
const bounce={value:query.get('bounce')==='0'?0:1}
let world,trip,drag,clock=0,at=0,bob=0,wheel=0,cooldown=0,last=0,saveNext=false
let dist=0,stepSpeed=0,arriving=false
const {clamp,lerp,smoothstep,damp}=T.MathUtils
const actions=document.querySelectorAll('#go,#previous')
const scale=Number(query.get('dpr'))||Math.min(devicePixelRatio,2)
const maxPixels=touch?1810000:4096000
// Cloud and flowers fill the whole picture with fine work: they are drawn a little smaller,
// and when a computer still cannot keep up it gives away a little more, a step at a time
let ease=1,late=0,seenFrames=0
const budget=()=>maxPixels*(world?.p.share?world.p.share*ease:1)
function keepUp(dt){
  if(!world?.p.share||trip||document.hidden||dt>.25||query.has('capture'))return
  if(++seenFrames<200)return
  late+=((dt>.025?1:0)-late)*.02
  if(late>.22&&ease>.4){ease*=.82;late=0;seenFrames=0;resize()}
}
function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(scale,Math.sqrt(budget()/(w*h))))
  renderer.setSize(w,h);cam.aspect=w/h
  if(world)cam.fov=fov(world.p)
  cam.updateProjectionMatrix()
}
function fov(p){
  const a=innerWidth/innerHeight,wide=p.camera.fov
  const portrait=({0:86,4:83,5:98,7:91,8:97,10:75,11:84,12:84})[p.id]||wide+20
  return lerp(wide,portrait,smoothstep(1-a,0,.56))
}
addEventListener('resize',resize);resize()
// Coming back through a carriage's exit one stands at its far end, facing the way one came.
function pose(p,c,returning=false){
  c.rotation.order='YXZ'
  if(returning&&p.home){c.position.set(...p.home.eye);c.lookAt(...p.home.target)}
  else if(returning&&p.gate){c.position.set(0,p.eyeHeight,p.front+1.25);c.lookAt(p.gate.x*.5,p.eyeHeight*.94,p.back)}
  else{const q=innerWidth<innerHeight&&p.camera.tall||p.camera;c.position.set(...q.eye);c.lookAt(...q.target)}
  c.fov=fov(p);c.updateProjectionMatrix();c.updateMatrixWorld()
}
// Back on the platform after the whole way, for the first time: as soon as the eyes are open one is asked how it was. Once only
let home=null
const heard=()=>{try{return localStorage.dreamAsked==='1'}catch{return true}}
function askOnce(){if(home==null)return;if(at!==0){home=null;return}if(trip||ui.panel.open)return;home=null;try{localStorage.dreamAsked='1'}catch{}ui.report(true)}
function swap(target,returning=false){
  traffic.finish()
  if(at===WAKE&&target.p.id===0&&!heard())home=true
  world=target;at=world.p.id;if(world.p.share){ease=1;late=0;seenFrames=0}
  if(Math.abs(renderer.getPixelRatio()-Math.min(scale,Math.sqrt(budget()/(innerWidth*innerHeight))))>.01)resize()
  pose(world.p,cam,returning)
  bob=stepSpeed=dist=0;arriving=true
  audio.room(at,world.p,world.gear?.anchors)
  if(world.gear?.speaks)world.gear.sound=(...args)=>{if(world!==target)return;const said=audio.device(...args);if(typeof said==='string')ui.toast(said,1800);return said}
  if(!free&&STOPS.includes(at)&&!journey.been(at))audio.latch('collect')
  journey.enter(at);const lock=world.gear?.lock
  if(lock){lock.sound=audio.latch;if(journey.unlocked(at)||returning||free&&at!==WAKE&&!lock.show)lock.skip?.();else if(journey.passed(at))lock.known?.()}
  diary.enter(at,{known:ends()||!shut(),wait:trip?.since?(performance.now()-trip.since)/1000:trip?0:performance.now()/1000,how:trip?.how||(trip?.map?at?'map':'new':trip?.rear?'back':'on')})
  hinge={gap:shut()||!lock?0:1,near:0,shake:9,base:world.gear?.leave?null:world.doors.map(d=>d.position.x)}
  ui.arrive(at);ways()
  const url=new URL(location.href)
  if(at)url.searchParams.set('room',at);else url.searchParams.delete('room')
  history.replaceState(null,'',url)
}
function enable(on){
  document.body.classList.toggle('travel',!on)
  actions.forEach(b=>b.disabled=!on)
}
// The way on may want something first, and the way back ends at the first stop.
// the last carriage that is open for now: its own small thing can be done, but its door leads nowhere yet
const ends=()=>at!==0&&at!==WAKE&&(world?.p.next??nextOpen(at,1))==null
const shut=()=>ends()||!(free&&at!==WAKE)&&!!world?.gear?.lock&&!world.gear.lock.open&&!journey.passed(at)
// how far a leaf slides. In the stone rooms its handle stays on this side of the frame; the others go into the wall (passage.js)
const slides=()=>world.p.doorWidth*(world.p.pocket?.way??.36)
// the leaf's place for k from 0, shut or ajar, to 1: first back, then aside
const leaf=(d,x0,x1,k)=>{const back=world.p.pocket?.back||0;d.position.x=lerp(x0,x1,back?clamp((k-.16)/.84,0,1):k);d.position.z=(d.userData.z??=d.position.z)-back*smoothstep(k,0,.20)}
let hinge={gap:0,shake:9},told=''
function ways(){
  // buttons are for whoever is hanging the exhibition; a visitor walks
  const back=free&&at!==0&&nextOpen(at,-1)!=null,on=free,now=at+(back?'<':'')+(on?'>':'')
  if(now!==told){told=now;ui.ways(back,on)}
}
// A door that gives stands open a finger's width, and opens for whoever comes up to it; one that does not, rattles.
function hang(dt){
  const lock=world.gear?.lock
  if((!lock||lock.open)&&!journey.unlocked(at)&&at!==WAKE){journey.unlock(at);diary.opened();ui.map()}
  ways()
  const {base}=hinge;if(!base||trip&&trip.phase!=='wake')return
  const to=lock&&!shut()?1:0;if(to&&!hinge.gap&&!hinge.rung){hinge.rung=true;audio.latch('open')}
  hinge.gap=reduced?to:damp(hinge.gap,to,3.2,dt);if(Math.abs(hinge.gap-to)<.002)hinge.gap=to
  const p=world.p,close=shut()||world.gear?.over?0:(1-smoothstep(cam.position.z-p.front,1.15,2.5))*(1-smoothstep(Math.abs(cam.position.x),1.1,1.9))
  if(close>.02&&hinge.near<.01&&!hinge.slid){hinge.slid=true;audio.latch('slide')}else if(!close&&hinge.near<.01)hinge.slid=false
  hinge.near=reduced?close:damp(hinge.near,close,3.6,dt);if(hinge.near<.002&&!close)hinge.near=0
  hinge.shake+=dt;const j=hinge.shake<.6?.0032*Math.sin(hinge.shake*72)*Math.exp(-hinge.shake*8):0
  world.doors.forEach((d,k)=>{const w=k?1:-1;leaf(d,base[k]+w*.021*hinge.gap+j,base[k]+w*slides(),hinge.near)})
}
// At the threshold the stamp shelf is below the field of view, even on
// a wide screen. Only an intentional interaction can press the stamp.
const atStampDoor=()=>at===FOYER&&cam.position.z-world.p.front<1.25
function refuse(){
  if(ends()&&(!world.gear?.lock||world.gear.lock.open||journey.passed(at))){
    hinge.shake=0;audio.latch('locked');diary.note('not open yet')
    ui.toast('策展中',3000,true)
    return
  }
  diary.tried()
  // in the clouds, and before the windows, the room answers in its own way; it is said there as well
  if(world.gear.lock.tried?.()===true)return void((at===2||at===7)&&!world.gear.lock.open&&ui.toast('還沒通關',2600,true))
  hinge.shake=0;audio.latch('locked')
  // which of the two it is: something is still to be done here, or (above) there is nothing beyond yet
  if(at!==FOYER)ui.toast('還沒通關',2600,true)
  if(at===FOYER){
    const near=hand.mode==='pad'?'對準門按 A 蓋章，再向前走':'點門蓋章，再向前走進花核'
    ui.toast(atStampDoor()?near:'請在車廂盡頭的門左下方蓋章',3500)
  }
}
const behind=()=>world?.p.prev??journey.back(at)
// One carriage on, or one back
function go(way){
  if(way>0&&!trip&&shut())return void(ends()&&free&&refuse())
  if(way<0&&!trip&&!free&&behind()==null)return
  const n=way>0?world.p.next??nextOpen(at,1):world.p.prev??nextOpen(at,-1)
  if(n!=null||trip)jump(n??at)
  // the end of the line: one gets off, and wakes up where it all began
  else if(at===WAKE&&way>0){try{localStorage.dreamHome='1'}catch{}jump(0)}
  else if(at===route.length)ui.ticket()
  else if(way>0)ui.toast('下一節策展中，敬請期待')
}
function jump(n,map=false){
  // asked twice: they would rather not wait for the train
  if(trip?.phase==='out')return void(trip.hurry??=trip.s??(performance.now()-trip.start)/1000)
  if(!world||trip||n<0||n===at||!isOpen(n)&&n!==world.p.next&&n!==world.p.prev)return
  rest=null;ui.panel.close();ui.quiet(true);enable(false)
  // The platform and the waiting car have their own ways of being left; see station.js and foyer.js
  const rear=(n===world.p.prev||place(n)<place(at)&&n!==world.p.next&&!DEPOT.includes(at))&&at!==WAKE&&!!world.back,leave=map?null:world.gear?.leave,leaves=map||leave?[]:rear?world.back:world.doors
  traffic.begin(n,touch)
  trip={n,map,rear:rear&&!map,leave,leaves,phase:'out',start:performance.now(),cam:cam.clone(),near:rear?0:hinge.near,origX:leaves.map((d,k)=>rear||!hinge.base?d.position.x:hinge.base[k]+(k?1:-1)*.021*hinge.gap),goal:leaves.map((d,k)=>(rear||!hinge.base?d.position.x:hinge.base[k])+(k?1:-1)*slides())}
  audio[leave||map?'device':'trigger']('switch')
}
// By the map: only to where one has been
function visit(n){if(free||journey.may(n,at))jump(n,true)}
// A new ride, from the platform; not out of the last carriage
function again(){if(free||!journey.held(at))jump(0,true)}
// Traumacore can be passed by, from the one before it or from inside
function skip(n){if(at!==n&&nextOpen(at,1)!==n)return;const to=nextOpen(n,1);if(to==null)return;journey.unlock(at);journey.unlock(n);jump(to);if(trip)trip.how='skip'}
// In the dark: build where one is going, and wake up there. If that fails, wake up here.
async function cross(a){
  a.phase='dark';a.since=performance.now();let next
  try{
    const rest=new Promise(done=>setTimeout(done,a.leave&&!reduced?1100:380))
    // what was seen through the door already is what one steps out into
    next=await world.gear?.ahead?.(a.n)||await buildWorld(a.n,bounce,touch,renderer,samples);await rest
    const old=world
    swap(next,a.rear);old.dispose()
  }catch(error){next?.dispose();fail(a,error);return}
  wake(a)
}
function fail(a,error){
  traffic.finish()
  if(error.update){
    try{
      const url=new URL(location.href)
      sessionStorage.setItem('dreamResume',JSON.stringify({from:at,to:a.n,time:Date.now()}))
      url.searchParams.set('refresh',Date.now())
      ui.toast('正在更新列車');location.replace(url);return
    }catch{} // Storage unavailable: leave the current room intact.
  }
  console.error(error)
  a.leaves.forEach((d,k)=>leaf(d,a.origX[k],a.goal[k],a.near||0));world.gear?.stay?.()
  cam.copy(a.cam);audio.room(at);ui.toast(error.offline?'網路連不上，請稍後再試一次':'這節暫時無法載入，請再試一次')
  wake()
}
// From the platform's train into the same car as one can walk about in it: no dark between them. What was last seen
// lies over the page and goes, while one already stands in the other, on the same spot and looking the same way.
let seam=null
function join(a){
  seam=null;const veil=document.createElement('canvas');veil.width=canvas.width;veil.height=canvas.height;veil.getContext('2d').drawImage(canvas,0,0);veil.id='seam';canvas.after(veil)
  const spot=world.gear.aboard(cam),old=world;swap(a.next);old.dispose();world.gear.emerge?.()
  spot.decompose(cam.position,cam.quaternion,new T.Vector3());cam.rotation.reorder('YXZ');cam.rotation.z=0;cam.updateMatrixWorld()
  trip=null;eyes.lids=1;eyes.daze=eyes.white=0;eyes.since=null;enable(true);cooldown=performance.now()+400
  if(at===FOYER&&!free)ui.toast(shut()?'向左看，沿走道到盡頭蓋章':'向左看，沿走道前往花核',5200)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{veil.style.opacity=0;setTimeout(()=>veil.remove(),2200)}))
}
// Out of the dark into the light there is no blinking: the eyes are open, and see nothing yet
function wake(from){transfer.hidden=true;if(tape.white){trip=null;eyes.lids=1;eyes.white=0;eyes.daze=0;eyes.since=null;enable(true);cooldown=performance.now()+400;return}trip={phase:'wake',start:null,cam:cam.clone(),light:!!from?.light,rear:!!from?.rear}}
const AHEAD=new T.Quaternion(),ABOUT=new T.Quaternion(0,1,0,0),DROWSY=new T.Quaternion()
const eyes={lids:1,daze:0,white:0}
// Out of the light the room is there before it is clear: first where things are, then what they are
const dazzled=s=>.95*(1-smoothstep(s,.55,3.1))
// Two heavy blinks, and then the eyes stay open; it takes them longer than that to see clearly.
const LIDS=[[0,0],[.30,0],[.62,.34],[.82,.30],[1.04,0],[1.22,0],[1.62,.62],[1.86,.56],[2.06,.06],[2.18,.06],[2.95,1]]
const DAZE=[[0,1],[.6,1],[1.7,.74],[2.4,.62],[3.1,.30],[3.6,.36],[4.9,0]]
function along(curve,t){
  let i=1;while(i<curve.length-1&&curve[i][0]<t)i++
  const [a,p]=curve[i-1],[b,q]=curve[i];return lerp(p,q,smoothstep(t,a,b))
}
function transit(ms){
  const a=trip
  if(!a){
    if(eyes.soft!=null){eyes.daze=dazzled((ms-eyes.soft)/1000);if(eyes.daze<=0)eyes.soft=null}
    else if(eyes.daze>0&&eyes.since!=null){const s=(ms-eyes.since)/1000;eyes.daze=reduced?0:along(DAZE,s)}
    eyes.lids=1;eyes.white=0;world.gear?.eyes?.(eyes);return 0
  }
  if(a.phase==='dark'){eyes.lids=a.light?1:0;eyes.daze=1;eyes.white=a.light?1:0;return 0}
  if(a.phase==='wake'){
    a.start??=ms
    const s=(ms-a.start)/1000,end=reduced?.9:2.95
    if(a.light)return intoRoom(a,s)
    eyes.since=a.start;eyes.lids=reduced?smoothstep(s,.1,.8):along(LIDS,s);eyes.daze=reduced?0:along(DAZE,s)
    // the head comes up last
    const heavy=reduced?0:1-smoothstep(s,1.0,2.9)
    cam.position.copy(a.cam.position);cam.position.y-=.16*heavy
    cam.quaternion.copy(a.cam.quaternion).multiply(DROWSY.setFromEuler(new T.Euler(-.17*heavy,.05*heavy,.075*heavy)))
    if(s>=end){cam.position.copy(a.cam.position);cam.quaternion.copy(a.cam.quaternion);eyes.lids=1;trip=null;enable(true);cooldown=performance.now()+400;if(world.gear?.listen&&!audio.on)ui.toast('這一節有聲音，可以在票根開啟',4200)}
    return 0
  }
  // by the map there is no door and no walking: it grows light, and one is there
  if(a.map){
    const s=(ms-a.start)/1000;eyes.lids=1;eyes.white=smoothstep(s,0,reduced?.4:.85);eyes.daze=reduced?0:.5*eyes.white;a.light=true
    if(s>(reduced?.45:.95))cross(a)
    return 0
  }
  if(a.leave){
    // its own clock: when the page was busy no time has passed
    const s=a.s=(a.s??0)+clamp((ms-(a.was??ms))/1000,0,.07);a.was=ms
    const e=a.leave(s,a.cam,cam,reduced?Math.min(a.hurry??9,1.2):a.hurry,a.rear,!!a.next)
    if(e.want&&!a.ahead)a.ahead=buildWorld(a.n,bounce,touch,renderer,samples).then(w=>a.next=w,error=>{a.ahead=null;fail(a,error)})
    // the two cars are looked at a little wider or narrower: that is evened out on the way
    if(a.next&&e.sound==='depart'){cam.fov=damp(cam.fov,fov(a.next.p),1.1,Math.min(.07,s-(a.last??s)));cam.updateProjectionMatrix()}a.last=s
    if(e.cut&&trip===a){seam=a;return 0}
    eyes.lids=e.lids;eyes.daze=reduced?0:e.daze;eyes.white=e.white||0;a.light=!!e.white
    if(e.sound&&e.sound!==a.heard){a.heard=e.sound;audio[e.sound]()}
    if(e.done)cross(a)
    return 0
  }
  // through the door and down the passage behind it, towards the light at its end
  const s=(ms-a.start)/1000,p=world.p,w=down(s,a.cam.position,a.rear?p.gate.x:0,p.threshold||0,a.rear?p.back:p.front,a.rear?1:-1,a.hurry,inset(p))
  a.inPassage=!reduced&&w.gone>=0
  cam.position.set(...w.at)
  cam.quaternion.copy(a.cam.quaternion).slerp(a.rear?ABOUT:AHEAD,smoothstep(s,0,.75))
  a.leaves.forEach((d,k)=>leaf(d,a.origX[k],a.goal[k],Math.max(a.near,smoothstep(w.gone,-1.5,-.35))))
  eyes.lids=1;eyes.white=w.white;eyes.daze=reduced?0:.5*w.white;a.light=true
  if(w.done)cross(a)
  return 0
}
// Out of the light: a last step or two, and the room comes out of it
function intoRoom(a,s){
  const end=reduced?.7:1.9,k=reduced?1:1-Math.pow(1-clamp(s/end,0,1),2.4),way=a.rear?-1:1,z=a.cam.position.z,p=world.p
  const from=at===WAKE||at===8||at===0||at===11?z:a.rear?Math.max(p.front+.45,z-.95):Math.min(p.back-.35,z+.95)
  cam.position.copy(a.cam.position);cam.position.z=lerp(from,z,k);if(!reduced&&from!==z)cam.position.y+=.014*Math.sin(s*8.4)*(1-k)
  cam.quaternion.copy(a.cam.quaternion)
  eyes.lids=1;eyes.white=1-smoothstep(s,.05,end*.80);eyes.daze=reduced?0:dazzled(s);eyes.since=null
  if(s>=end){cam.position.copy(a.cam.position);eyes.white=0;eyes.soft=reduced?null:a.start;trip=null;enable(true);cooldown=performance.now()+400;if(world.gear?.listen&&!audio.on)ui.toast('這一節有聲音，可以在票根開啟',4200)}
  return 0
}
function collision(x,z){
  const radius=.216
  return world.p.obstacles.some(([x0,z0,x1,z1])=>{
    const dx=x-clamp(x,x0,x1),dz=z-clamp(z,z0,z1)
    return dx*dx+dz*dz<radius*radius
  })
}
// Sitting down: the eyes go to the seat, and the first step one takes stands one up again.
let rest=null
function sit(q){
  const aim=new T.PerspectiveCamera();aim.position.set(...q.at);aim.lookAt(...q.to)
  rest={...q,k:0,from:cam.position.clone(),turn:cam.quaternion.clone(),facing:aim.quaternion.clone()}
}
function resting(dt){
  // on something that turns, left and right turn it, and the other two get one off
  const sideways=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stick.x+hand.pad.x,ahead=stick.y+hand.pad.y
  if((rest.ride?['KeyW','KeyS']:['KeyW','KeyA','KeyS','KeyD']).some(k=>keys.has(k))||(rest.ride?Math.abs(ahead)>.55:Math.hypot(sideways,ahead)>.2))rest.leaves=true
  const turned=rest.ride?.(dt,Math.abs(sideways)>.25?sideways:0,!!rest.leaves)
  rest.k=reduced?Number(!rest.leaves):clamp(rest.k+(rest.leaves?-1:1)*dt/.95,0,1)
  const e=smoothstep(rest.k,0,1),[x,y,z]=rest.leaves?rest.up:rest.from.toArray()
  const side=rest.watch&&!rest.leaves?smoothstep(rest.k,0,.72):e      // first in front of it, then up to it
  cam.position.set(lerp(x,rest.at[0],side),lerp(y,rest.at[1],side),lerp(z,rest.at[2],e))
  if(!rest.leaves&&!rest.free){
    // when it is one small thing one bends down to, the eye does not leave it on the way
    if(rest.watch){const o=rest.aim??=new T.PerspectiveCamera();o.position.copy(cam.position);o.lookAt(...rest.watch);cam.quaternion.slerpQuaternions(rest.turn,o.quaternion,smoothstep(rest.k,0,.45));cam.quaternion.slerp(rest.facing,smoothstep(e,.8,1))}
    else cam.quaternion.slerpQuaternions(rest.turn,rest.facing,e)
    if(e===1)rest.free=true}
  else if(turned){cam.rotation.y+=turned;if(drag)drag.yaw+=turned}
  if(rest.view){const f=rest.view(e,cam,dt);cam.fov=f||fov(world.p);cam.updateProjectionMatrix()}
  if(rest.leaves&&!rest.k)rest=null
}
const glide=new T.Vector3()
function walk(dt){
  if(rest)return resting(dt)
  const p=world.p,r=.265
  // there are moments at which one can only stand and watch
  const held=world.gear?.holds?.()?0:1
  const sideways=held*(Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stick.x+hand.pad.x)*(world.gear?.over?-1:1)
  const forward=held*(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-stick.y-hand.pad.y)
  const len=Math.hypot(forward,sideways)
  const speed=(keys.has('ShiftLeft')||hand.pad.run?2.5:1.38)*(p.pace?.(cam.position.z)??1)
  const stride=dt*speed/Math.max(len,1)
  const yaw=cam.rotation.y,s=Math.sin(yaw),c=Math.cos(yaw)
  const ox0=cam.position.x,oz0=cam.position.z
  let x=clamp(cam.position.x+(sideways*c-forward*s)*stride,-p.width*.5+r,p.width*.5-r)
  let z=clamp(cam.position.z-(forward*c+sideways*s)*stride,p.front+.44,p.back-r)
  if(p.annex){
    // a place outside the walls: the room, the way through and the yard are three rectangles
    const wx=cam.position.x+(sideways*c-forward*s)*stride,wz=cam.position.z-(forward*c+sideways*s)*stride
    const stand=(a,b)=>Math.abs(a)<=p.width*.5-r&&b>=p.front+.44&&b<=p.back-r||[p.annex.gate,p.annex.yard].some(q=>a>=q[0]&&a<=q[1]&&b>=q[2]&&b<=q[3])
    x=stand(wx,cam.position.z)?wx:Math.abs(cam.position.x)<=p.width*.5-r?x:cam.position.x
    z=stand(x,wz)?wz:Math.abs(x)<=p.width*.5-r?z:cam.position.z
  }
  const ox=cam.position.x,oz=cam.position.z
  const k=p.adrift||0;if(k>.02&&!reduced){const w=1-Math.exp(-dt*lerp(22,1.7,k));glide.x+=((x-ox0)/Math.max(dt,.001)-glide.x)*w;glide.z+=((z-oz0)/Math.max(dt,.001)-glide.z)*w;x=clamp(ox0+glide.x*dt,-p.width*.5+r,p.width*.5-r);z=clamp(oz0+glide.z*dt,p.front+.44,p.back-r)}else glide.set(0,0,0)
  if(!collision(x,oz))cam.position.x=x;else glide.x*=-.2
  if(!collision(cam.position.x,z))cam.position.z=z;else glide.z*=-.2
  const walked=Math.hypot(cam.position.x-ox,cam.position.z-oz)
  audio.walk(walked,dt,1-k,world.gear?.wetAt?.(cam.position.z),world.gear?.surface,cam)
  // one foot after the other is felt alike in every carriage, whatever lies on the floor
  if(Math.floor((dist+walked)/.70)>Math.floor(dist/.70)&&k<.5&&!reduced)pulse('step')
  dist+=walked
  stepSpeed=damp(stepSpeed,Math.min(1,walked/Math.max(.001,dt)),10,dt)
  bob=reduced?0:.017*stepSpeed*Math.sin(dist*8.9)*(1-k)+k*(.022+.012*Math.sin(performance.now()/1000*.8))
  // a floor that is not level, or a visitor who is not always the same height
  cam.position.y=(p.stand?p.stand(cam.position,dt,arriving):p.eyeHeight)+bob
  arriving=false
  walkedOff+=walked;if(walkedOff>1&&(turned>1.2||hand.mode==='touch'))ui.quiet()
  if(len>.3&&!free)through((forward*s+-sideways*c)/len*-1,(forward*c+sideways*s)/len)
}
// On foot: up to a door, facing it, and on. dz: how squarely one is walking towards the front
let pushed=0
function through(_,dz){
  const p=world.p,{x,z}=cam.position,ahead=Math.cos(cam.rotation.y),now=performance.now()
  if(at===0){if(Math.abs(x)<.75&&z<p.front+.62&&dz>.3&&ahead>.3)jump(nextOpen(0,1));return}
  // a door that hangs upside down is not gone through
  if(at===WAKE||world.gear?.over)return
  if(Math.abs(x)<p.doorWidth*.5+.12&&z<p.front+.60&&dz>.35&&ahead>.35){
    if(!shut())go(1);else if(now-pushed>2200){pushed=now;refuse()}
  }else if(p.gate&&Math.abs(x-p.gate.x)<p.doorWidth*.5+.12&&z>p.back-.42&&dz<-.35&&ahead<-.35)go(-1)
}
// 1 the exit, -1 the door one came in by, 0 neither
function isDoor(e){
  if(!world||trip)return 0
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
  const way=[[1,world.doors],[-1,free||behind()!=null?world.back||[]:[]]].map(([n,d])=>[n,ray.intersectObjects(d,true)[0]]).filter(q=>q[1]).sort((a,b)=>a[1].distance-b[1].distance)[0]
  if(!way)return 0
  const hit=way[1]
  if(world.gear?.before?.(ray,hit.distance))return 0
  // Avoid selecting the door through an opaque column.
  const hitWorld=ray.intersectObjects(world.scene.children.filter(o=>o.userData.barrier),false)
  return hitWorld.some(h=>h.object.userData.barrier&&h.distance<hit.distance-.09)?0:way[0]
}
// what a click, a tap or the A button does to what is there
function touchAt(e){
  // a door is not gone through by touching it. One that is shut can be tried
  if(world?.gear?.inspect?.held)return
  const way=isDoor(e)
  if(way&&free)return go(way)
  if(way>0&&shut()){
    if(atStampDoor())return answer(world.gear.stamp())
    return refuse()
  }
  if(!world.gear){if(world.interact?.(ray)){diary.touched('ball');audio.ball()}else diary.missed();return}
  const got=world.gear.hit(ray);if(got)diary.touched(got.tone||got.notice);else diary.missed()
  answer(got)
}
function answer(device){
  if(!device)return
  const playback=audio.device(device.tone,1,device.source)
  if(device.board)return go(1)
  if(device.source&&typeof playback==='string')ui.toast(playback,1600)
  if(device.message)ui.toast(device.message,world.gear?.play?.on?4500:3200)
  if(device.notice)ui.notice(device.notice)
  if(device.sit)sit(device.sit)
}
// something in one's arms, or a game, is played with instead
function playing(e){const play=world.gear?.play;if(!play?.on)return null;ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);return play.down(ray,e)?play:null}
function hurry(){if(trip?.phase==='out')trip.hurry??=trip.s??(performance.now()-trip.start)/1000}
function look(yaw,pitch){
  if(!trip&&world?.gear?.inspect?.held)return world.gear.inspect.turn(yaw,pitch)
  if(trip||!world||world.gear?.holds?.())return
  if(rest)rest.free=true
  // whoever stands on the ceiling still sees the picture go the way the hand goes
  const over=world.gear?.over?-1:1
  cam.rotation.set(clamp(cam.rotation.x+over*pitch,-1.39,1.39),cam.rotation.y+over*yaw,over<0?Math.PI:0,'YXZ')
  if(Math.abs(yaw)+Math.abs(pitch)>.004)turned+=Math.abs(yaw)+Math.abs(pitch);if(turned>1.2&&walkedOff>1)ui.quiet()
}
let turned=0,walkedOff=0
// B, or the right button: what one holds is put down; whoever holds nothing and sits, gets up
function putDown(e){
  if(trip||!world)return
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
  // a game may have a use for the other button
  if(world.gear?.play?.on&&e.pointerId===-1&&world.gear.play.down(ray,{...e,button:2})){world.gear.play.up({...e,button:2});return}
  if(world.gear?.held)return answer(world.gear.drop?.(ray))
  if(rest)rest.leaves=true
}
const lights=revealer(cam)
// a window that is being used, as it lies on the screen: the pointer stays in there
const corner=new T.Vector3()
function edges(m){
  if(!m)return null
  m.updateWorldMatrix(true,false);cam.updateMatrixWorld();if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  const {min,max}=m.geometry.boundingBox,r={l:1e9,t:1e9,r:-1e9,b:-1e9}
  for(const x of [min.x,max.x])for(const y of [min.y,max.y]){corner.set(x,y,max.z).applyMatrix4(m.matrixWorld).project(cam);const a=(corner.x*.5+.5)*innerWidth,b=(.5-corner.y*.5)*innerHeight;r.l=Math.min(r.l,a);r.r=Math.max(r.r,a);r.t=Math.min(r.t,b);r.b=Math.max(r.b,b)}
  return r
}
const hand=input({canvas,ui,
  changed(mode){
    if(mode==='pad')unlockSound()
    if(mode!=='touch')release()
    turned=walkedOff=0
    ui.controls()
  },
  able:()=>!!world&&!trip&&!ui.panel.open,busy:()=>!world||!!trip,look,putDown,
  press(e){hurry();if(trip||!world)return;if(rest)rest.free=true;e.play=playing(e);if(!e.play&&e.button===0)touchAt(e)},
  drag(e){if(!e.play)return false;e.play.move(e);return true},
  lift(e){e.play?.up(e)},
  reveal(){if(world&&!trip&&!ui.panel.open){diary.hint();lights.start(world);if(hand.mode!=='touch')ui.controls(true)}},
  travel:j=>ui.travel(j),
  leaveGame(){
    const play=world?.gear?.play
    if(!(play?.on&&play.key?.('Escape'))){
      // in 07 whatever is before the eyes goes first, also what lies in the hand; the ticket comes with the next one
      if(at!==7||trip||!world.gear.held)return false
      answer(world.gear.drop?.(ray))
    }
    ui.hush()
    return true
  },
  game([,x,y]){const play=world?.gear?.play;return !!(play?.on&&play.key?.(x<0?'ArrowLeft':x>0?'ArrowRight':y<0?'ArrowUp':'ArrowDown',true))},
  played(){const play=world?.gear?.play;return play?.on&&play.pad||null},
  // whoever measures or films the page drags as before
  catches:query.has('lock')||!(query.has('study')||query.has('capture')||navigator.webdriver)
})
canvas.onpointerdown=e=>{
  hurry();hand.use(e.pointerType==='touch'?'touch':'mouse')
  if(hand.locked)return
  if(e.pointerType==='mouse'){if(e.button===2)return putDown(e);if(e.button)return;hand.grab()}
  if(trip||!world||drag)return
  try{canvas.setPointerCapture(e.pointerId)}catch{}   // a pointer that has just been caught is held already
  if(rest)rest.free=true
  const play=playing(e);if(play){drag={id:e.pointerId,play};return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:[e.clientX,e.clientY],yaw:cam.rotation.y,pitch:cam.rotation.x,t:performance.now()}
}
canvas.onpointermove=e=>{
  if(trip||hand.locked)return
  if(!drag){if(e.pointerType==='mouse')canvas.classList.toggle('door',(way=>free?!!way:way>0&&shut())(isDoor(e))||!!world?.gear?.hit(ray,true));return}
  if(drag.id!==e.pointerId)return
  if(drag.play)return drag.play.move(e)
  // step by step, so that the telephone may be turned at the same time
  const gain=(touch?.006:.0041)*hands.speed,[x,y]=drag.at;drag.at=[e.clientX,e.clientY]
  look((e.clientX-x)*gain,(e.clientY-y)*gain)
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)ui.quiet()
}
canvas.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(drag.play){drag.play.up(e);drag=null;return}
  const {x,y,t,yaw,pitch}=drag;drag=null
  const dx=e.clientX-x,dy=e.clientY-y
  if(free&&!world.gear?.inspect?.held&&e.pointerType==='touch'&&Math.abs(dy)>72&&Math.abs(dy)>2*Math.abs(dx)&&performance.now()-t<450){cam.rotation.set(pitch,yaw,0,'YXZ');go(-Math.sign(dy));return}
  // the click that catches the pointer does nothing else
  if(Math.hypot(dx,dy)<7&&!trip&&!hand.locked)touchAt(e)
}
canvas.onpointercancel=()=>{drag?.play?.up({cancelled:true});drag=null}
// what is in the middle of the view can be touched: the mark there opens. Asked a few times a second
let asked=0,sign=''
function regard(dt){
  hand.within(trip||ui.panel.open?null:edges(world?.gear?.play?.pane));hand.tick(dt);lights.tick(dt,world)
  const held=!trip&&!!world.gear?.held,arcade=!!world.gear?.play?.on&&!world.gear.play.hand&&held
  const now=(arcade?world.gear.cabinet?.on?'cabinet':'game':held?'held':'')+hand.mode+language
  if(now!==sign){
    sign=now
    const drop=document.querySelector('#drop')
    drop.hidden=!held
    drop.querySelector('.by-mouse kbd').textContent=arcade&&!world.gear.cabinet?.on?'Esc':t('右鍵')
    drop.lastElementChild.textContent=t(arcade?'離開遊戲':'放下')
  }
  if((asked-=dt)>0)return;asked=.09
  let on=false;if(hand.centred&&!trip&&!ui.panel.open){const e={clientX:innerWidth/2,clientY:innerHeight/2},way=isDoor(e);on=way?free||way>0&&shut():!!world.gear?.hit(ray,true)}
  document.body.classList.toggle('onto',on)
}
const joystick=document.querySelector('#joystick'),nub=joystick.firstElementChild
function steer(e){
  const box=joystick.getBoundingClientRect()
  stick.set((e.clientX-box.left-box.width*.5)/32,(e.clientY-box.top-box.height*.5)/32).clampLength(0,1)
  nub.style.transform='translate('+stick.x*28+'px,'+stick.y*28+'px)'
}
function release(){stick.set(0,0);nub.style.transform=''}
joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);steer(e)}
joystick.onpointermove=e=>{if(joystick.hasPointerCapture(e.pointerId))steer(e)}
joystick.onlostpointercapture=release
addEventListener('blur',()=>{keys.clear();drag=null;release()})
addEventListener('wheel',e=>{
  if(!free||ui.panel.open||trip||performance.now()<cooldown||Math.abs(e.deltaY)<2||e.ctrlKey)return
  if(performance.now()-last>145)wheel=0
  last=performance.now();wheel+=e.deltaY*(e.deltaMode===1?20:1)
  if(Math.abs(wheel)>49){go(Math.sign(wheel));wheel=0}
},{passive:true})
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||ui.panel.open)return
  // a game that is being played has the keys
  if(world?.gear?.play?.on&&world.gear.play.key?.(e.code)){e.preventDefault();return}
  keys.add(e.code);if(e.repeat)return
  if(e.code==='KeyH')document.body.classList.toggle('clean')
  if(e.code==='KeyI')ui.info()
  if(e.code==='KeyT')ui.record()
  if(e.code==='KeyR'){e.preventDefault();ui.report()}
  if(e.code==='KeyP')saveNext=true
  if(e.code==='KeyG'){
    bounce.value=1-bounce.value
    ui.toast(bounce.value?'間接光已開啟':'間接光已關閉')
  }
  if(free&&e.code==='ArrowRight')go(1)
  if(free&&e.code==='ArrowLeft')go(-1)
})
addEventListener('keyup',e=>keys.delete(e.code))
if(query.has('capture'))document.body.classList.add('clean')
const first=query.has('carriage')?carriage(query.get('carriage'))?.number??0:Number(query.get('room'))
let previous=performance.now()
async function start(){
  // an address leads into a carriage only for whoever has got there on this ride
  const known=(DEPOT.includes(first)||!!carriage(first))&&query.has('study')||Number.isInteger(first)&&isOpen(first)&&(free||query.has('study')||query.has('capture')||journey.been(first))
  let destination=known?first:0
  destination=storage(query)??destination
  if(query.has('refresh')){
    try{
      const resume=JSON.parse(sessionStorage.getItem('dreamResume'))
      sessionStorage.removeItem('dreamResume')
      if(resume&&resume.from===destination&&Date.now()-resume.time<120000&&isOpen(resume.to))destination=resume.to
    }catch{}
    const url=new URL(location.href);url.searchParams.delete('refresh');history.replaceState(null,'',url)
  }
  const initial=await buildWorld(destination,bounce,touch,renderer,samples)
  swap(initial)
  if(brought!==null)ui.toast(brought?'存檔已帶過來':'存檔碼不對，請再檢查一次',5000)
  if(['pttangent.github.io','drmexp.aifree.win','drmcotrain.aifree.win'].includes(location.hostname)){
    const trial=query.has('study')||query.has('capture')||free||navigator.webdriver
    void showVisits('https://drmexp.aifree.win/visits',trial)
    if(!trial)diary.open(true)
  }
  // The first thing one sees is the train coming to a stand.
  if(!query.has('capture')&&!query.has('study')||query.has('wake')){world.gear?.arrive?.();enable(false);wake()}
  if(query.has('eye')){
    const eye=query.get('eye').split(',').map(Number)
    if(eye.length===3&&eye.every(Number.isFinite)){
      cam.position.set(...eye)
      if(query.has('study')){initial.p.eyeHeight=eye[1];initial.p.stand=null}
    }
  }
  if(query.has('to'))cam.lookAt(...query.get('to').split(',').map(Number))
  if(query.has('study'))window.study={time:query.has('time')?Number(query.get('time')):null,get camera(){return cam},get spot(){return hand.spot},edges,get player(){return cam},get current(){return world},renderer,samples,get moving(){return !!trip},get eyes(){return eyes},get phase(){return trip?.phase},get shut(){return shut()},journey,diary,ui,jump,go}
  let frames=0
  renderer.setAnimationLoop(ms=>{
    renderer.info.reset()
    keepUp((ms-previous)/1000)
    const dt=Math.max(0,Math.min(.07,(ms-previous)/1000));previous=ms
    clock=query.has('time')?(window.study?.time??Number(query.get('time'))):clock+dt
    const blur=transit(ms)
    regard(dt)
    if(!trip&&!ui.panel.open&&!hand.choosing){walk(dt);if(world.gear?.tilt?.(cam,dt))drag=null}
    world.tick(clock,cam,!!trip);hang(dt);askOnce();ui.stuck(diary.tick(dt,cam,{on:!trip&&!ui.panel.open&&!world.gear?.play?.on,shut:shut()&&!ends(),p:world.p})&&!rest&&!query.has('capture'));audio.tick(clock,world.gear?.fan?.state,cam.position,world.gear?.pace,cam.quaternion)
    if(!trip&&world.gear?.out?.())go(1)
    draw(world,cam,dt,blur,clock,Number(query.get('ev')||0),eyes)
    if(seam)join(seam)
    if(!trip){tape.watch(canvas,at,ms,at===4&&!['gone','out'].includes(world.live?.act?.name));world.tick.see?.(canvas,ms)}
    if(saveNext){saveNext=false;save(canvas.toDataURL('image/png'),t('夢遊列車')+'-'+at+'.png')}
    if(++frames===5)document.body.setAttribute('data-drawn','true')
  })
}
// Whoever has to wait for long is told that something is still coming.
const transfer=document.querySelector('#transfer'),bar=transfer.querySelector('div')
let patience=0
const loading=setInterval(()=>{
  if(world){
    const waiting=trip?.phase==='dark'&&trip.light||trip?.phase==='out'&&trip.inPassage
    transfer.hidden=!waiting
    if(!waiting)return
    transfer.classList.toggle('light',eyes.white>.48)
    const busy=traffic.busy,part=Math.round(traffic.progress*100),known=traffic.count>0
    const label=t(traffic.trouble?'正在重試':busy?'正在下載':'正在布置')
    transfer.querySelector('span').textContent=label+(known?'  '+traffic.done+' / '+traffic.count+' · '+(traffic.bytes/1e6).toFixed(1)+' MB':'')
    bar.setAttribute('aria-label',label)
    if(known){
      bar.setAttribute('aria-valuenow',busy?Math.min(99,part):100)
      bar.firstElementChild.style.transform='scaleX('+traffic.progress+')'
    }else{
      bar.removeAttribute('aria-valuenow');bar.firstElementChild.style.transform=''
    }
    return
  }
  if(++patience<60&&!traffic.trouble)return
  const small=loader.querySelector('small')
  if(small)small.textContent=traffic.trouble?t('正在重試'):traffic.busy?t('還在下載　{size} MB').replace('{size}',(traffic.bytes/1e6).toFixed(1)):t('正在布置')
},100)
function loadError(e){
  loader.textContent=t(e.offline?'網路連不上，場景還沒載完。':'場景載入失敗。請確認瀏覽器已啟用 WebGL 2。')
  const again=document.createElement('button')
  again.textContent=t('重新整理')
  again.onclick=()=>location.reload()
  loader.append(again)
}
start().catch(e=>{
  clearInterval(loading)
  console.error(e)
  loadError(e)
})
