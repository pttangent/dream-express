import './saveCode.js'
import {language} from './language.js'
// How a ride went. Two things come of it: what a visitor can look up on the ticket (kept in this browser only), and, unless
// that has been switched off, a few numbers for whoever builds the train: where doors stay shut, and where people get off.
// No name, no address, nothing that is the same from one ride to the next.
const KEY='dreamDiary',QUIET=10,SHOP='https://drmexp.aifree.win/ride'
const read=(s,k)=>{try{return JSON.parse(s()[k]||'null')}catch{return null}}
const me={rides:0,ends:0,rooms:{},...read(()=>localStorage,KEY)}
const run=read(()=>sessionStorage,'dreamRun')||{id:globalThis.crypto?.randomUUID?.()||'',leg:0}
const keep=()=>{try{localStorage[KEY]=JSON.stringify(me)}catch{}try{sessionStorage.dreamRun=JSON.stringify(run)}catch{}}
const one=v=>Math.round(v*10)/10
let leg=null,shop=null,still=0,since=0,moved=0,place=null,asks=false,clock=0
const trail=[],note=(what,more)=>{trail.push([one(clock),what,...(place?[one(place.x),one(place.z)]:[]),...(more==null?[]:[more])]);if(trail.length>70)trail.shift()}
const allowed=()=>{try{const s=localStorage.dreamShare;if(s)return s==='1'}catch{}return !(navigator.globalPrivacyControl||navigator.doNotTrack==='1')}
function send(end){
  if(!leg||!shop||!allowed()||!run.id)return
  const {room,things,...n}=leg,frames=n.frames||1;delete n.frames;delete n.late
  const body=JSON.stringify({ride:run.id,leg:run.leg,room,end,things,slow:Math.round(leg.late/frames*100),input:document.body.dataset.input||'mouse',language,tall:innerHeight>innerWidth,...Object.fromEntries(Object.entries(n).map(([k,v])=>[k,typeof v==='number'?one(v):v]))})
  try{fetch(shop,{method:'POST',body,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain'}}).catch(()=>{})}catch{}
}
export const diary={
  me,trail,get leg(){return leg},get asks(){return asks},
  get sharing(){return allowed()},set sharing(on){try{localStorage.dreamShare=on?'1':'0'}catch{}},
  open(url){shop=url===true?SHOP:url||null},
  // into a room. known: its door gives already, from an earlier time
  enter(room,{known=false,wait=0,how='on'}={}){
    if(leg){send(how);if(leg.room===12&&room===0)me.ends++}
    if(leg?.room===0&&room)me.rides++
    run.leg++;leg={room,known,wait,s:0,idle:0,first:-1,try:-1,tries:0,open:-1,hints:0,miss:0,far:0,asked:0,frames:0,late:0,things:{}}
    still=since=0;asks=false;place=null;note('room',room);keep()
  },
  tried(){if(!leg)return;leg.tries++;if(leg.try<0)leg.try=leg.s;note('door shut')},
  opened(){if(!leg||leg.open>=0||leg.known)return;leg.open=leg.s;note('door open')},
  hint(){if(leg){leg.hints++;note('hints')}},
  touched(tone){if(!leg)return;const k=typeof tone==='string'&&/^[\w-]{1,20}$/.test(tone)?tone:'thing';if(leg.first<0)leg.first=leg.s;leg.things[k]=(leg.things[k]||0)+1;note('touch',k)},
  missed(){if(leg){leg.miss++;note('click')}},
  note,stir(){still=0},
  // on: one can move about just now. shut: the way out does not give
  tick(dt,cam,{on,shut,p}){
    clock+=dt;if(!leg||!on||document.hidden){return asks=false}
    const q=cam.position,turn=cam.rotation.y+cam.rotation.x
    if(!place)place={x:q.x,z:q.z,turn}
    else if(Math.abs(turn-place.turn)>.01||Math.hypot(q.x-place.x,q.z-place.z)>.02){
      still=0;moved+=Math.hypot(q.x-place.x,q.z-place.z);place.x=q.x;place.z=q.z;place.turn=turn;if(moved>2){moved=0;note('at')}}
    still+=dt;leg.frames++;if(dt>.034)leg.late++
    if(still<45){leg.s+=dt;if(leg.room)me.rooms[leg.room]=(me.rooms[leg.room]||0)+dt}else leg.idle+=dt
    if(p.back>p.front)leg.far=Math.max(leg.far,Math.min(100,Math.max(0,(p.back-q.z)/(p.back-p.front)*100)))
    if((since+=dt)>5){since=0;keep()}
    const was=asks;asks=still>QUIET||shut&&!leg.known&&(leg.try>=0&&leg.s-leg.try>75||leg.s>240)
    if(asks&&!was)leg.asked++
    return asks
  },
  // what goes along with a report: enough to stand in the same spot and look the same way
  context(cam,more={}){
    const r=v=>Math.round(v*100)/100,d=cam.getWorldDirection(cam.position.clone())
    return {eye:cam.position.toArray().map(r),to:d.add(cam.position).toArray().map(r),leg:leg&&{...leg,s:one(leg.s),idle:one(leg.idle),try:one(leg.try),first:one(leg.first),open:one(leg.open),far:one(leg.far)},trail:trail.map(q=>[one(q[0]-clock),...q.slice(1)]),screen:[innerWidth,innerHeight,devicePixelRatio],agent:navigator.userAgent.slice(0,180),build:typeof __BUILD__==='string'?__BUILD__:'',...more}
  }
}
// whoever closes the page has got off here; whoever only looked away writes over it when they come back
const off=()=>{keep();send('gone')}
globalThis.addEventListener?.('pagehide',off);globalThis.document?.addEventListener('visibilitychange',()=>{if(document.hidden)off()})
globalThis.addEventListener?.('error',e=>note('error',String(e.message).slice(0,120)))
for(const n of ['pointerdown','keydown','touchstart','wheel'])globalThis.addEventListener?.(n,()=>{still=0},{passive:true,capture:true})
