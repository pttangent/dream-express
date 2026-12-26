import {Plan} from './plan.js'
import {pack,panels} from './panels.js'

// 11, the waiting car: the inside of the first coach, the one that stands at the platform with its
// door open. Same train, same sizes as railcar.js: windows and doors are where they are outside.
// See docs/waiting-car/design.md.
//
// Light and colours follow the morning train at the end of the first part of "5 Centimeters per
// Second": nobody has switched the tubes on, the sun comes in from behind on the right, pale and
// not golden, what it does not reach is blue, and outside everything is white.
//
// s runs back from the front of the car, as in railcar.js, and z=0 is the door one came in by. The
// driver is behind the visitor (+z), the platform side is +x, and the next carriage is at -z.
export const ID=11
export const WIDE=1.36,HIGH=2.24,WALL=1.88,SLOPE=.78                  // half the width, ceiling, top of the walls, edge of the flat ceiling
export const START=3.35,FRONT=START-19.40,BACK=START-2.02
export const at=s=>START-s
export const DOORS=[3.35,9.75,16.15],DOOR={w:1.30,h:1.85}
export const SILL=.875,LINTEL=1.675
const LENGTH=19.5,other=s=>LENGTH-s
const half=[[4.42,.46,true],[5.26,.76],[6.10,.76],[7.00,.76],[7.84,.76],[8.68,.46,true]]
export const PANES=[[2.33,.46,true],...half,...half.map(([s,...r])=>[other(s),...r]),[17.76,.76],[18.60,.76]].map(([s,w,slim=false])=>({s,w,slim})).sort((a,b)=>a.s-b.s)
// Seats in fours: where the back is, which way one looks (1: towards the next carriage), and
// whether the back is a board that closes the group off
const four=[[4.87,1,true],[6.55,-1],[6.55,1],[8.23,-1,true]]
export const SEATS=[...four,...four.map(([s,d,b])=>[other(s),-d,b])].map(([s,dir,board=false])=>({s,dir,board})).sort((a,b)=>a.s-b.s||a.dir-b.dir)
export const BENCHES=[[4.06,4.83],[8.27,9.04],[10.46,11.23],[14.67,15.44],[16.87,19.33]]
export const AISLE=.42,DEEP=.54                                        // from the middle to the seats, and how far a seat reaches from its back
export const TUBES={x:.70,y:2.185,from:2.45,step:1.31,n:13,l:1.18}
// Bills hang across the aisle, as they do in every train
export const BILL={w:1.03,h:.364,y:1.835},BILLS=[5.05,6.55,8.22,11.28,12.95,14.62]
export const EXIT={w:.74,h:1.83}
export const GLASS={w:.38,y0:1.24,y1:1.66}                              // its window
export const PORT={x:.90,y:1.50,w:.40,h:.17}                             // the small round-ended windows either side of it
// Blinds, pulled down a little and forgotten
export const BLINDS=[{k:-1,s:5.26,y:1.40},{k:-1,s:6.10,y:1.46},{k:1,s:12.40,y:1.30},{k:-1,s:13.40,y:1.36},{k:1,s:17.76,y:1.42}].map(q=>({w:.76,...q}))

export function foyerPlan(){
  const obstacles=[]
  for(const k of [-1,1]){
    const block=(a,b,x)=>{const q=[Math.min(k*x,k*2),at(b),Math.max(k*x,k*2),at(a)];obstacles.push(q)}
    for(const {s,dir} of SEATS)block(Math.min(s-.02,s+dir*DEEP),Math.max(s+.02,s+dir*DEEP),AISLE)
    for(const [a,b] of BENCHES)block(a,b,WIDE-.50)
  }
  const p=new Plan(ID,{width:2*WIDE,height:HIGH,front:FRONT,back:BACK,threshold:0,doorWidth:EXIT.w,doorHeight:EXIT.h,
    span:[-WIDE-.1,WIDE+.1],shade:[FRONT-.2,BACK+.2],eyeHeight:1.55,
    camera:{eye:[.02,1.55,.92],target:[-.05,1.30,-7],fov:62,tall:{eye:[0,1.55,.95],target:[0,1.38,-7]}},
    home:{eye:[0,1.55,FRONT+1.1],target:[.05,1.28,-6]},
    sun:[.80,.50,.40],sunRGB:[19,17.6,14.2],sky:[.9,.95,1.1],air:[.62,.70,.84],fog:.004,scatter:.0070,exposure:1.26,
    baseline:.012,tint:[1,1,1.02],grain:.012,vignette:.34,env:1,bloom:.7,obstacles})
  p.material('lino',0x6a6b5a,'lino',.30)
  p.material('mint',0x9da8a0,'enamel',.38)
  p.material('ceiling',0x787a9a,'enamel',.50)
  p.material('steel',0x939d94,'enamel',.36)                             // the doors, painted
  p.material('seat',0x774634,'moquette',.86)
  p.material('board',0xa9baa3,'enamel',.34)
  p.material('leaf',0x90a992,'enamel',.36)
  p.material('paper',0xd8d2c2,'plain',.7)
  p.material('blind',0x8f866c,'plain',.8,0,[.30,.27,.19])
  p.material('dark',0x101112,'plain',.8)

  const panel=panels(p),X=n=>[n,0,0],Y=n=>[0,n,0],Z=n=>[0,0,n],L=BACK-FRONT
  const solid=(mat,x0,x1,y0,y1,z0,z1,show='XxYyZz')=>p.block(mat,x0,x1,y0,y1,z0,z1,{show,detail:true,proxy:true})
  // floor and ceiling, in lengths, or one wide chart makes a wide sheet
  const cuts=[BACK,-3.05,-6.4,-9.75,-12.8,FRONT]
  for(let i=0;i<cuts.length-1;i++){
    const a=cuts[i],b=cuts[i+1],l=a-b
    panel('floor','lino',[-WIDE,0,a],X(2*WIDE),Z(-l),52,l*20)
    panel('ceiling','ceiling',[-SLOPE,HIGH,b],X(2*SLOPE),Z(l),14,l*7)
    for(const k of [-1,1])k>0?panel('cove','ceiling',[SLOPE,HIGH-.02,b],[WIDE-SLOPE,WALL-HIGH+.02,0],Z(l),10,l*7):panel('cove','ceiling',[-WIDE,WALL,b],[WIDE-SLOPE,HIGH-.02-WALL,0],Z(l),10,l*7)
  }
  // Sides. A piece of wall from s=a to b, y0 to y1, seen from the inside
  const side=(group,mat,k,a,b,y0,y1,x=WIDE,n=18)=>k>0?panel(group,mat,[x,y0,at(b)],Z(b-a),Y(y1-y0),(b-a)*n,(y1-y0)*n):panel(group,mat,[-x,y0,at(a)],Z(a-b),Y(y1-y0),(b-a)*n,(y1-y0)*n)
  const gaps=DOORS.map(s=>[s-DOOR.w/2,s+DOOR.w/2]),runs=[[2.02,gaps[0][0]],[gaps[0][1],gaps[1][0]],[gaps[1][1],gaps[2][0]],[gaps[2][1],19.40]]
  for(const k of [-1,1]){
    for(const [a,b] of runs){
      side('side','mint',k,a,b,0,SILL);side('side','mint',k,a,b,LINTEL,WALL)
      let from=a
      for(const {s,w} of PANES.filter(q=>q.s>a&&q.s<b)){side('side','mint',k,from,s-w/2,SILL,LINTEL);from=s+w/2}
      side('side','mint',k,from,b,SILL,LINTEL)
    }
    DOORS.forEach((c,i)=>{
      const [a,b]=gaps[i],x=WIDE+.05
      side('door','steel',k,a,b,0,.935,x,14);side('door','steel',k,a,b,1.735,WALL+.02,x,14)
      for(const [q,r] of [[a,c-.525],[c-.125,c+.125],[c+.525,b]])side('door','steel',k,q,r,.935,1.735,x,14)
      for(const [z,n] of [[a,-1],[b,1]])p.quad('steel',[[k*WIDE,0,at(z)],[k*(WIDE+.05),0,at(z)],[k*(WIDE+.05),WALL,at(z)],[k*WIDE,WALL,at(z)]],{detail:true,proxy:true})
    })
  }
  for(const {k,s,w,y} of BLINDS)p.quad('blind',k>0?[[WIDE+.03,y,at(s+w/2)],[WIDE+.03,y,at(s-w/2)],[WIDE+.03,LINTEL,at(s-w/2)],[WIDE+.03,LINTEL,at(s+w/2)]]:[[-WIDE-.03,y,at(s-w/2)],[-WIDE-.03,y,at(s+w/2)],[-WIDE-.03,LINTEL,at(s+w/2)],[-WIDE-.03,LINTEL,at(s-w/2)]],{detail:true,proxy:true})
  // ends: the driver's bulkhead, and the wall with the way on
  panel('end','mint',[WIDE,0,BACK],X(-2*WIDE),Y(HIGH),44,38)
  const e=EXIT.w/2
  for(const [a,b] of [[-WIDE,-e],[e,WIDE]]){
    const c=Math.sign(a+b)*PORT.x,q=PORT.w/2,lo=PORT.y-PORT.h/2,hi=PORT.y+PORT.h/2,part=(x0,x1,y0,y1)=>panel('end','mint',[x0,y0,FRONT],X(x1-x0),Y(y1-y0),(x1-x0)*18,(y1-y0)*18)
    part(a,b,0,lo);part(a,b,hi,HIGH);part(a,c-q,lo,hi);part(c+q,b,lo,hi)
  }
  panel('end','mint',[-e,EXIT.h,FRONT],X(2*e),Y(HIGH-EXIT.h),14,8)
  {const part=(x0,x1,y0,y1)=>panel('leaf','leaf',[x0,y0,FRONT-.03],X(x1-x0),Y(y1-y0),(x1-x0)*18,(y1-y0)*18);part(-e,e,0,GLASS.y0);part(-e,e,GLASS.y1,EXIT.h);part(-e,-GLASS.w/2,GLASS.y0,GLASS.y1);part(GLASS.w/2,e,GLASS.y0,GLASS.y1)}

  // Seats, each with its own few panels
  SEATS.forEach(({s,dir,board},i)=>{for(const k of [-1,1]){
    const g='seat'+k+i,x0=k>0?AISLE+.03:-WIDE+.01,w=WIDE-AISLE-.04,z=at(s),d=n=>z-dir*n,f=-dir
    // looking along -dir: the edge that runs across, from the left hand of whoever faces the thing
    const across=(mat,dn,y0,dt,y1,nv,back=false)=>{const n=back?-f:f,o=n>0?x0:x0+w;return panel(g,mat,[o,y0,d(dn)],X(n>0?w:-w),[0,y1-y0,d(dt)-d(dn)],w*16,nv)}
    panel(g,'seat',f>0?[x0,.44,d(DEEP)]:[x0,.44,d(.12)],X(w),Z(f>0?d(.12)-d(DEEP):d(DEEP)-d(.12)),w*16,8)
    across('seat',DEEP,.30,DEEP,.44,3);across('seat',.135,.44,.04,1.14,12);across('steel',.24,0,.24,.30,5)
    if(board)across('board',-.012,.05,-.012,1.16,18,true)
    // the end that shows to the aisle
    const zz=[d(0),d(.5)].sort((a,b)=>a-b);k>0?panel(g,'board',[AISLE,0,zz[0]],Z(zz[1]-zz[0]),Y(1.14),8,18,false):panel(g,'board',[-AISLE,0,zz[1]],Z(zz[0]-zz[1]),Y(1.14),8,18,false)
  }})
  BENCHES.forEach(([a,b],i)=>{for(const k of [-1,1]){
    const g='bench'+k+i,l=b-a,x0=WIDE-.48,n=16
    panel(g,'seat',[k>0?x0:-WIDE+.08,.44,at(a)],X(.40),Z(-l),7,l*n)
    side(g,'seat',k,a,b,.31,.44,x0,n);side(g,'seat',k,a,b,.44,.87,WIDE-.10,n);side(g,'steel',k,a,b,0,.31,x0+.08,n)
    for(const z of [a,b])p.quad('seat',[[k*x0,.31,at(z)],[k*(WIDE-.02),.31,at(z)],[k*(WIDE-.02),.80,at(z)],[k*(WIDE-.10),.44,at(z)]],{detail:true,proxy:true})
  }})
  // bills, both sides
  BILLS.forEach((s,i)=>{const z=at(s),w=BILL.w;panel('bill'+i,'paper',[-w/2,BILL.y,z+.004],X(w),Y(BILL.h),12,5);panel('bill'+i,'paper',[w/2,BILL.y,z-.004],X(-w),Y(BILL.h),12,5)})
  // the body of the car, so that no sun comes through the roof
  solid('dark',-1.45,1.45,2.40,2.42,FRONT-.1,BACK+.1,'Yy')

  p.finish();pack(p)
  p.probeMin=[-WIDE,0,FRONT];p.probeSize=[2*WIDE,HIGH,L];p.grid=[8,7,46]
  return p
}
