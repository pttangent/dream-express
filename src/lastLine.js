// The train as the last carriage sees it: one line, in metres, with x = 0 at the door one boarded the last car by. Behind it lie
// all the cars one came through, back to the first. He got on there in the morning and has been walking to the back ever since
import {coupled} from './carriages.js'
export const B=1.2,CELL=6.4                       // a pace; a car's pattern
// between two cars, and the rooms from the last to the first: number, length
const GANG=.9,ROOMS=[...coupled.map(c=>[c.number,c.length]).reverse(),[10,7.7],[8,7.6],[9,7.6],[7,10.3],[6,7.2],[5,7.7],[4,7.7],[2,7.2],[3,8.24],[1,8.23]]
export const LAST=6.725,ASIDE=.70,SPOT=6.075,FIRST=-Math.ceil((1.33+ROOMS.reduce((n,[,l])=>n+l+GANG,0)+6.1)/CELL)*CELL   // where he stands at night, by the window in the second door, and how far aside; and the first door: whole patterns away
export const BALL_SIDE=1.06 // at his right hand, nearer the door than he is
// a carriage nobody has taken pictures of is one more length of corridor
const seen=room=>{const c=coupled.find(c=>c.number===room);return !c||!!c.passage}
export const PARTS=[]                             // {kind:1 between|2 room, room, a, b}: from a up to b
{let x=-1.33;for(const [room,l] of ROOMS){PARTS.push({kind:1,a:x-GANG,b:x});x-=GANG;PARTS.push({kind:seen(room)?2:1,room,a:x-l,b:x});x-=l}PARTS.push({kind:1,a:FIRST+5.2,b:x})}
export const partAt=x=>x>=-1.33||x<FIRST+5.2?null:PARTS.find(p=>x>=p.a&&x<p.b)
export const middle=room=>{const p=PARTS.find(p=>p.room===room);return (p.a+p.b)/2}
// his day: seat, pace, and the one place where he stops to look out, among the clouds: x, how long, how far aside
export const SEAT=25.7,PACE=1.1,STOP={x:middle(2),stays:6,aside:.75}
export const T1=SEAT+(STOP.x-FIRST)/PACE
// In the morning, in seconds: he comes out of the hut on the platform, and sits in the car. The train comes to a stand,
// the doors open, the doors shut, and it goes on
export const BOARD=SEAT-4.9,STAND=[17.2,19.4],OPEN=[19.6,20.4],SHUT=[25.0,25.8],GOES=[25.8,28.3]
// so long is he on his way; the day is as long as it has to be for that (a longer train, a longer day), in metres walked
export const DONE=SEAT+(LAST-FIRST)/PACE+STOP.stays,LATE=DONE-106.6,DAY=B*(96+LATE+9)   // and nine paces of night more, in which he stands and one lets him
const cl=(v,a,b)=>Math.min(b,Math.max(a,v))
export const hisX=h=>cl(FIRST+(h-SEAT-cl(h-T1,0,STOP.stays))*PACE,FIRST,LAST)
export const rests=h=>h>T1-.6&&h<T1+STOP.stays+.6?STOP.x:null
// How far the train has come at an hour: twice as fast as somebody walks, but for the stop. HALT: where that is
const RATE=2.1453,round=n=>((n%DAY)+DAY)%DAY,eased=(w,a,b)=>{const u=cl((w-a)/(b-a),0,1);return (b-a)*(u**3-.5*u**4)+Math.max(w-b,0)}
export const HALT=RATE*B*(STAND[0]+STAND[1])/2
export const goneBy=t=>{const w=round(t);return RATE*(w-eased(w,B*STAND[0],B*STAND[1])+eased(w,B*GOES[0],B*GOES[1]))}
