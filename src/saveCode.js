import {STOPS,LINE as WHOLE} from './curation.js'
// the train as it was when these figures were agreed on; carriages coupled on later are not in them, so that a code reads
// the same on every copy
const LINE=WHOLE.filter(n=>n<=12),place=n=>LINE.indexOf(n)
// What this browser remembers, to go on with elsewhere. Six figures to read off and type in: how far along the line one has
// been, and roughly how long it took. And twenty-five signs for an address or a QR code, with every carriage by itself.
// Nobody keeps either for one. Taken in elsewhere it only ever adds; nothing that was there already is lost.
const SIGNS='0123456789ABCDEFGHJKMNPQRSTVWXYZ',ROOMS=12,read=k=>{try{return JSON.parse(localStorage[k]||'null')}catch{return null}}
const whole=a=>new Set((Array.isArray(a)?a:[]).filter(n=>Number.isInteger(n)&&n>0&&n<=ROOMS))
// thirty-one lengths of time from five seconds to four hours, each about a quarter longer than the last
const step=s=>s<5?0:Math.min(31,1+Math.round(Math.log(s/5)/Math.log(2880)*30)),long=k=>k?Math.round(5*2880**((k-1)/30)):0
const check=v=>{let h=2166136261;for(let i=0;i<13;i++){h=Math.imul(h^Number(v>>BigInt(i*8)&255n),16777619)>>>0}return BigInt((h^h>>>13)&0xfffff)}
export function gather(){
  const r=read('dreamRide')||{},d=read('dreamDiary')||{},been=whole(r.reached);for(const n of whole(read('dreamStations')))been.add(n)
  let last=false;try{last=localStorage.dreamLast==='1'}catch{}
  return {been,done:whole(r.done),last,rides:Math.min(255,d.rides||0),ends:Math.min(15,d.ends||0),rooms:d.rooms||{},extra:d.extra||0}
}
export function write(m=gather()){
  let v=0n;const put=(n,bits)=>{v=v<<BigInt(bits)|BigInt(n)}
  put(1,3);for(const s of [m.been,m.done])for(let n=1;n<=ROOMS;n++)put(s.has(n)?1:0,1)
  put(m.last?1:0,1);put(m.rides,8);put(m.ends,4);for(let n=1;n<=ROOMS;n++)put(step(m.rooms[n]||0),5)
  put(step(m.extra),5)
  v=v<<20n|check(v);let out='';for(let i=0;i<25;i++){out=SIGNS[Number(v&31n)]+out;v>>=5n}
  return out
}
// The line has one direction, so the farthest carriage says which others one has been in. 13 places, 2, and 38 lengths of time
// make 988: three figures; the other three are there to notice a slip of the finger.
const TIMES=37,sum=m=>Object.values(m.rooms).reduce((a,b)=>a+b,0)+(m.extra||0),proof=n=>(n*7919+271)%997
const coarse=s=>s<30?0:Math.min(TIMES,1+Math.round(Math.log(s/30)/Math.log(1200)*(TIMES-1))),fine=k=>k?Math.round(30*1200**((k-1)/(TIMES-1))):0
export function brief(m=gather()){
  const far=Math.max(0,...[...m.been].map(place)),n=(far*2+(m.last?1:0))*(TIMES+1)+coarse(sum(m))
  return String(n).padStart(3,'0')+String(proof(n)).padStart(3,'0')
}
function short(s){
  const n=+s.slice(0,3);if(proof(n)!==+s.slice(3))return null
  const k=Math.floor(n/(TIMES+1)),far=k>>1;if(far>=LINE.length)return null
  return {been:new Set(LINE.slice(1,far+1)),done:new Set(LINE.slice(1,far)),last:!!(k&1),rides:far?1:0,ends:0,rooms:{},total:fine(n%(TIMES+1))}
}
// what somebody typed: small letters, spaces, an O for a nought. null if it is not one of ours
export function understand(text){
  const s=String(text).normalize('NFKC').toUpperCase().replace(/^.*#S=/,'').replace(/[\s\-‐-―－]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1')
  if(/^\d{6}$/.test(s))return short(s)
  if(s.length!==25||[...s].some(c=>!SIGNS.includes(c)))return null
  let v=0n;for(const c of s)v=v<<5n|BigInt(SIGNS.indexOf(c))
  const sum=v&0xfffffn;v>>=20n;if(sum!==check(v))return null
  let at=105;const take=b=>{at-=b;return Number(v>>BigInt(at)&(1n<<BigInt(b))-1n)}
  if(take(3)!==1)return null
  const m={been:new Set(),done:new Set(),rooms:{}};for(const k of [m.been,m.done])for(let n=1;n<=ROOMS;n++)if(take(1))k.add(n)
  m.last=!!take(1);m.rides=take(8);m.ends=take(4);for(let n=1;n<=ROOMS;n++){const s=long(take(5));if(s)m.rooms[n]=s}
  m.extra=long(take(5))
  return m
}
export function merge(m){
  const mine=gather(),r=read('dreamRide')||{},d=read('dreamDiary')||{},both=(a,b)=>[...new Set([...a,...b])],been=both(mine.been,m.been),list=a=>Array.isArray(a)?a:[]
  localStorage.dreamRide=JSON.stringify({...r,reached:both(list(r.reached),been),done:both(list(r.done),both(mine.done,m.done))})
  localStorage.dreamStations=JSON.stringify(been.filter(n=>STOPS.includes(n)))
  // what has only been rounded on the way here does not replace what was counted
  const rooms={...mine.rooms};for(const n in m.rooms)if(m.rooms[n]>(rooms[n]||0)*1.16)rooms[n]=m.rooms[n]
  // time of which only the whole is known
  let extra=Math.max(mine.extra,m.extra>mine.extra*1.16?m.extra:0);const have=sum({rooms,extra});if(m.total>have*1.12)extra+=m.total-have
  localStorage.dreamDiary=JSON.stringify({...d,rides:Math.max(mine.rides,m.rides),ends:Math.max(mine.ends,m.ends),rooms,extra})
  if(m.last)localStorage.dreamLast='1'
}
export const address=code=>location.origin+location.pathname+'#s='+code
// An address with a code behind the # (it never leaves the browser) is taken in before anything else looks at what is remembered
export let brought=null
if(globalThis.location?.hash?.startsWith('#s=')){
  const m=understand(location.hash)
  try{if(m)merge(m);brought=!!m}catch{brought=false}
  history.replaceState(null,'',location.pathname+location.search)
}
globalThis.addEventListener?.('hashchange',()=>{if(location.hash.startsWith('#s='))location.reload()})
