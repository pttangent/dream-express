import './saveCode.js'
import {STOPS,WAKE,FOYER,isOpen,nextOpen} from './curation.js'
// What this browser remembers. The train goes one way: a carriage is entered on foot, by the door of the one before it, and
// most doors want a small thing done first. Where one has once been one can go again, by the map, from anywhere and also from
// the platform on another day; and a door one has once opened lets one through, whatever has been put back in its place.
// The last stretch, from the room with the sets to the end of the line, is gone through in one piece: one can go in, and comes
// out at the end. That holds for the first time. Whoever comes there again may leave as they please: by the map, by the door one
// came in by, and past the sets while they are on. The sets and the last carriage begin anew every time.
const WHOLE=new Set([8,WAKE]),NOBACK=new Set([8,10,WAKE])
const KEY='dreamRide',reached=new Set(),done=new Set(),undone=new Set(),again=new Set()     // been in; opened once; opened on this ride; come back to
const read=(s,k)=>{try{return JSON.parse(s()[k]||'null')}catch{return null}},own=n=>Number.isInteger(n)&&n>0
const kept=read(()=>localStorage,KEY)||{},ride=read(()=>sessionStorage,KEY)||{}
for(const n of [...kept.reached||[],...ride.reached||[]])if(own(n))reached.add(n)
for(const n of kept.done||[])if(own(n))done.add(n)
for(const n of ride.undone||[])if(own(n)){undone.add(n);done.add(n)}
// a page that is loaded anew is still the same visit
let now=ride.now??null;for(const n of ride.again||[])if(own(n))again.add(n)
// whoever came before there was this list has the stamps to show for it
if(!kept.reached){const s=read(()=>localStorage,'dreamStations');if(Array.isArray(s))for(const n of s)if(own(n)&&STOPS.includes(n))reached.add(n)}
const keep=()=>{try{localStorage[KEY]=JSON.stringify({reached:[...reached],done:[...done]})}catch{}try{sessionStorage[KEY]=JSON.stringify({undone:[...undone],again:[...again],now})}catch{}}
export const journey={
  // the platform is where a ride begins: everything is in its place again
  enter(n){if(n!==now&&reached.has(n))again.add(n);now=n;if(n===0)undone.clear();else{reached.add(n);if(WHOLE.has(n))undone.delete(n)}keep()},
  unlock(n){if(n!==WAKE){undone.add(n);done.add(n);keep()}},
  unlocked:n=>undone.has(n),
  been:n=>reached.has(n),
  // the door gives, though nothing has been done yet this time
  passed:n=>WHOLE.has(n)?n!==WAKE&&again.has(n):(done.has(n)||reached.has(n)&&reached.has(nextOpen(n,1))),
  back:n=>n===0||n===WAKE||journey.held(n)||n===FOYER||n===STOPS.find(isOpen)?null:nextOpen(n,-1),
  // in the middle of something that wants to be seen through; whoever has been to the end of the line goes where they like, also after a reload
  held:n=>NOBACK.has(n)&&!again.has(n)&&!reached.has(WAKE),
  // whether the map leads there from here
  may:(n,from)=>n!==from&&isOpen(n)&&reached.has(n)&&(STOPS.includes(n)||n===WAKE)&&!journey.held(from)
}
