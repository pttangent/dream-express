import {Plan,surfaceNormal,random} from './plan.js'

// 傷核〈站好〉. One classroom, 16.5 m long. The ceiling tells the story: normal,
// then down to a tall girl's hair, then up. Everything above 1.60 m is hers alone.
export const HALF=2.2,FRONT=-12.5,BACK=4
export const LINE=1.60      // everybody's height: the top of the pink paint and of the frosted glass
export const EYE=1.69       // her eyes, the player's eyes, and the line that crosses her out
export const PITCH=(BACK-FRONT)/17
export const BEAMS=[.85,-2.5,-5.9,-9.1]
export const WINDOWS=[[3.5,1.1],[.55,-2.2],[-2.8,-5.6],[-6.2,-8.8],[-9.4,-12]]
export const LAMPS=[2.4,-.9,-4.2,-7.5,-10.8]
export const smooth=(a,b,t)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q)}
export const ceiling=z=>z>-4.4?2.9-.95*smooth(1,-3.4,z):1.95+1.75*smooth(-5.6,-9.2,z)
export const spine=z=>.62-1.02*(z>-4?smooth(3.2,-4,z):1-smooth(-4.9,-8.6,z))
export const fade=z=>Math.max(0,Math.min(1,(1.5-z)/12))
const mix=(a,b,t)=>[16,8,0].reduce((n,s)=>n|Math.round(((a>>s)&255)+(((b>>s)&255)-((a>>s)&255))*t)<<s,0)
export const TONES={
  pink:[0xf9cad5,0xfbdce2],cream:[0xfff0f0,0xfff6f5],floor:[0xe9d6d5,0xecdcda],
  lid:[0xfff3f3,0xfff7f6],wood:[0xe9c9ab,0xf1dcc6]
}
export const tone=(k,z)=>mix(...TONES[k],fade(z))

// Seventeen seats. The same girl's chair every time; one of them is gone.
export const seats=[]
for(let i=0;i<16;i++){
  const z=BACK-(i+.5)*PITCH
  if(i===12)continue
  seats.push({i,x:spine(z),z,yaw:z<-8.7?0:(spine(z-.4)-spine(z+.4))*.45,hers:true,gone:i===11})
}
export const others=[]
for(let i=1;i<16;i++)others.push({i,x:1.72,z:BACK-(i+.5)*PITCH,yaw:0})
export const SHELF={z0:-6.3,z1:-8.8,x:-HALF,depth:.34,tiers:[.04,.46,.88,1.30,1.72,2.14],uprights:[-6.3,-7.12,-7.97,-8.8]}
export const TABLE={x:-1.53,z:-7.55,w:.62,d:.98,h:.72}
// Where the row bends there is a toilet cubicle, and the row bends because of it.
// Four walls and a gap no taller than a hand: the water gets out, nobody looks in.
export const STALL={x0:.12,x1:1.10,z0:-3.30,z1:-4.60,gap:.12,top:1.80,door:.62}
// Her seat in the row. And the one she takes for herself at the far end: back to the
// wall, facing the sky, raised until it fits.
export const HER=3
const CORNER_Z=-10.45
export const CORNER={x:-1.53,z:CORNER_Z,h:.80,yaw:-Math.PI/2}
// In front of the blackboard: a step up. On it, everybody is as tall as she is.
export const STAGE={x0:-HALF,x1:-1.46,z0:.66,z1:-2.32,h:.12}
// She came in by the door at the back, in line with the aisle.
export const GATE={x:-1.0,height:2.30}
export const LECTERN={x:-1.72,z:.20,w:.78,d:.40,h:.98}
// The seventeen loose pieces of the jigsaw: x, height, z, turn. The desks leave room for them.
const die=random(23),seatTop=(a,b)=>.4432-.010*Math.exp(-(((b-.02)/.10)**2))*(1-(a/.2)**2)
export const LOOSE=seats.filter(s=>!s.gone).map(s=>{
  const u=die()-.5,v=die()-.5,t=die()*6.283
  return s.i%3===1?[s.x+u*.14,seatTop(u*.14,v*.08)+.0012,s.z+.42+v*.08,t]:[s.x+(u<0?-1:1)*(.14+Math.abs(u)*.16),.7135,s.z+.160,t]
})
LOOSE.push([.60,.0012,BACK-11.5*PITCH,die()*6.283],[-.98,.0012,-8.55,die()*6.283],[-1.83,.8137,CORNER_Z+.235,die()*6.283])
// The five that are gone from the picture lie where one looks anyway, coming in from the platform end, and each on something it stands
// out from: stuck in the glue on the chair, on the ball in the basket by the blackboard, on the white of a notebook beside the locked
// door, on the lace on her own table in the far corner; and one next to the jigsaw itself, on the open book, so that whoever stops at it
// finds out what the holes are for. Nothing else goes on these spots. x, height, z, turn, and which way is up where that is not up.
export const BALL=[-1.80,.4905,-1.985,.119]
const onBall=(x,y,z,t)=>{const l=Math.hypot(x,y,z),n=[x/l,y/l,z/l];return [...n.map((v,i)=>BALL[i]+v*(BALL[3]+.0012)),t,n]}
export const LEFT=[[0,0,0,.4],[-1.415,.8150,-10.572,.5],[-.328,.7402,-2.262,.9],onBall(.62,.70,.30,.5),[-1.46,.7536,-7.765,2.2]]
{const s=seats[HER],c=Math.cos(.38),q=Math.sin(.38),[a,b]=[.012,-.004];LEFT[0]=[s.x-.10+a*c+b*q,.4412,s.z+.52-a*q+b*c,.4]}
export const TV={x:1.02,z:-1.12,w:.66,h:.50,d:.46}
TV.y=ceiling(TV.z)-.11-TV.h/2

export function traumaPlan(){
  const p=new Plan(6,{
    width:HALF*2,front:FRONT,back:BACK,height:3.7,doorWidth:1.36,doorHeight:2.85,
    camera:{eye:[-1.04,EYE,3.42],target:[-.34,1.24,-5],fov:57},eyeHeight:EYE,
    sun:[1,.62,-.46],sunRGB:[8.8,6.3,5.0],sky:[1.75,1.68,1.86],
    air:[.72,.62,.60],fog:.007,scatter:.010,dust:.016,exposure:1.34,baseline:.045,
    cloudColor:[2.2,1.9,1.86],tint:[1.02,.99,.985],ppm:15,env:.55
  })
  // Shell surfaces take their colour from the vertices at run time. The baker
  // sees one averaged pigment per bay, so the pink still bleeds onto the floor.
  const bays=[BACK,...BEAMS,FRONT].map((z,i,a)=>[z,a[i+1]]).slice(0,-1)
  bays.forEach(([a,b],i)=>{
    const m=(a+b)/2
    for(const k of ['pink','cream','floor','lid'])p.material(k+i,tone(k,m),'plain',.7)
  })
  p.material('end',0xfff0f0,'plain',.84);p.material('rear',0xfbdde2,'plain',.84)
  // the hidden space over the slope is lit like the room, so nothing near the
  // ceiling borrows darkness from it
  p.material('void',0xe8ddd2,'plain',.9,0,[.34,.31,.30])
  p.material('exit',0xf9cbd6,'paint',.36);p.material('sash',0xfdf3f1,'paint',.44)
  p.material('base',0xe487a0,'paint',.5);p.material('steel',0xe6a9b8,'steel',.38,.5)
  p.material('optic',0xffffff,'plain',.25,0,[.95,1.02,1.16])
  p.material('frost',0xfbeeee,'plain',.7,0,[1.50,1.32,1.36],{visibleEmission:.52})
  p.material('neon',0xffffff,'plain',.32,0,[4.3,4.0,3.6],{visibleEmission:.62})
  p.material('desk',0xdcab88,'wood',.5);p.material('deskPale',0xe4c09f,'wood',.55)
  p.material('board',0x2c5146,'plain',.8);p.material('paper',0xece6da,'plain',.9)
  p.material('ink',0x17131a,'plain',.6);p.material('case',0xe9d3d2,'plain',.5);p.material('stall',0xf9c6d2,'paint',.4)

  // Orient by the room, not by the order the corners were typed in.
  const towards=(q,x,y=0)=>{const n=surfaceNormal(q);return n[0]*x+n[1]*y<0?[...q].reverse():q}
  const shell=(mat,kind,q,scale=1)=>{
    q=kind==='floor'?towards(q,0,1):kind==='lid'?towards(q,0,-1):towards(q,-Math.sign(q[0][0]))
    const f=p.quad(mat,q,{proxy:true,scale});if(f)f.shell=kind;return f
  }
  const h=p.height
  bays.forEach(([a,b],i)=>{
    shell('floor'+i,'floor',[[-HALF,0,a],[HALF,0,a],[HALF,0,b],[-HALF,0,b]],1.35)
    // left wall, facing +x
    const wall=(mat,kind,y0,y1,z0,z1)=>shell(mat,kind,[[-HALF,y0,z0],[-HALF,y0,z1],[-HALF,y1,z1],[-HALF,y1,z0]],1.2)
    wall('pink'+i,'wall',0,LINE,a,b);wall('cream'+i,'wall',LINE,h,a,b)
    const right=(mat,y0,y1,z0,z1)=>shell(mat,'wall',[[HALF,y0,z0],[HALF,y0,z1],[HALF,y1,z1],[HALF,y1,z0]],1.2)
    right('pink'+i,0,1,a,b)
    const holes=WINDOWS.filter(w=>w[0]<a+.01&&w[1]>b-.01)
    let z=a
    for(const [z0,z1] of [...holes,[b,b]]){
      if(z-z0>.02){right('pink'+i,1,LINE,z,z0);right('cream'+i,LINE,h,z,z0)}
      z=z1
    }
    for(const [z0,z1] of holes)for(let k=0;k<8;k++){
      const u=z0+(z1-z0)*k/8,v=z0+(z1-z0)*(k+1)/8,tu=ceiling(u)-.17,tv=ceiling(v)-.17
      const f=p.quad('cream'+i,towards([[HALF,tu,u],[HALF,tv,v],[HALF,h,v],[HALF,h,u]],-1),{proxy:true,detail:true});if(f)f.shell='wall'
      // soffit through the thickness of the wall
      p.quad('sash',towards([[HALF,tu,u],[HALF+.2,tu,u],[HALF+.2,tv,v],[HALF,tv,v]],0,-1),{detail:true})
    }
  })
  // The lid. Short planar strips; normals are smoothed when it is drawn.
  const N=34
  for(let k=0;k<N;k++){
    const a=BACK+(FRONT-BACK)*k/N,b=BACK+(FRONT-BACK)*(k+1)/N,m=(a+b)/2
    const i=bays.findIndex(([u,v])=>m<=u&&m>=v)
    shell('lid'+i,'lid',[[-HALF,ceiling(a),a],[-HALF,ceiling(b),b],[HALF,ceiling(b),b],[HALF,ceiling(a),a]])
  }
  // Closed void above it: no daylight may leak through the slope.
  p.quad('void',towards([[-HALF-.3,h+.01,BACK+.2],[HALF+.3,h+.01,BACK+.2],[HALF+.3,h+.01,FRONT-.2],[-HALF-.3,h+.01,FRONT-.2]],0,-1),{proxy:true,detail:true})
  p.rear('rear')
  // cornice hides the joint, skirting and paint line run the whole room
  for(let k=0;k<N;k++){
    const a=BACK+(FRONT-BACK)*k/N,b=BACK+(FRONT-BACK)*(k+1)/N,A=ceiling(a)+.03,B=ceiling(b)+.03
    for(const s of [-1,1]){
      const x=s*HALF,i=s*(HALF-.055),q=(m,v)=>p.quad(m,s<0?v:[...v].reverse(),{detail:true,trace:false})
      q('sash',[[i,A,a],[i,B,b],[i,B-.095,b],[i,A-.095,a]].reverse());q('sash',[[i,A-.095,a],[i,B-.095,b],[x,B-.095,b],[x,A-.095,a]].reverse())
    }
  }
  const len=BACK-FRONT,mid=(BACK+FRONT)/2
  for(const s of [-1,1]){
    p.trim('base',[s*(HALF-.012),.055,mid],[.024,.11,len])
  }
  for(const z of BEAMS){
    const c=ceiling(z)
    for(const s of [-1,1])p.box('end',[s*(HALF-.09),c/2,z],[.18,c,.26],{charts:s<0?'XZz':'xZz'})
    p.box('end',[0,c-.045,z],[2*HALF,.09,.22],{charts:'yZz'})
  }
  // windows: frost to everybody's height, clear above it
  for(const [a,b] of WINDOWS){
    const l=a-b,m=(a+b)/2
    p.quad('frost',towards([[HALF+.045,1,a],[HALF+.045,1,b],[HALF+.045,LINE,b],[HALF+.045,LINE,a]],-1),{detail:true})
    p.trim('sash',[HALF-.03,1.0,m],[.30,.045,l+.12])
    p.trim('sash',[HALF+.045,LINE,m],[.07,.05,l]);
    p.block('sash',HALF+.006,HALF+.2,.9,1,b,a,{detail:true})
    for(const z of [a,b])p.block('sash',HALF+.006,HALF+.2,1,ceiling(z)-.17,z-.01,z+.01,{detail:true})
    const n=l>2?4:3
    for(let k=0;k<=n;k++){
      const z=a-l*k/n,t=ceiling(z)-.17
      p.trim('sash',[HALF+.05,(1+t)/2,z],[.06,t-1,k%n?.045:.06])
    }
    for(let k=0;k<8;k++){
      const u=a-l*k/8,v=a-l*(k+1)/8,U=ceiling(u)-.17,W=ceiling(v)-.17
      p.quad('sash',towards([[HALF+.02,U,u],[HALF+.02,W,v],[HALF+.02,W-.055,v],[HALF+.02,U-.055,u]],-1),{detail:true})
    }
  }
  for(const z of LAMPS){
    const c=ceiling(z)
    p.trim('sash',[-.42,c-.045,z],[.17,.05,1.28])
    for(const x of [-.045,.045])p.trim('neon',[-.42+x,c-.083,z],[.030,.026,1.18])
  }
  for(const f of p.faces)f.proxy=true
  p.end('end','exit','sash',{frame:.08,panes:'optic'});p.gate=GATE
  for(const s of [-1,1])p.trim('steel',[s*.10,1.12,FRONT+.075],[.04,.26,.05],{door:s})
  furniture(p)
  return p.finish()
}

// Silhouettes that matter to the light. trauma.js draws the real objects.
function furniture(p){
  const ghost=(mat,c,s,show='XxYyZz')=>p.box(mat,c,s,{detail:true,proxy:true,show})
  const block=(x0,z0,x1,z1)=>p.obstacles.push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)])
  for(const d of [...seats,...others]){
    if(d.gone)continue
    const m=d.z<-5?'deskPale':'desk'
    ghost(m,[d.x,.70,d.z],[.60,.03,.40]);ghost('steel',[d.x,.61,d.z],[.50,.12,.32])
    ghost(m,[d.x,.42,d.z+.42],[.37,.03,.35]);ghost(m,[d.x,.70,d.z+.60],[.37,.19,.02])
    block(d.x-.29,d.z-.19,d.x+.29,d.z+.60)
  }
  // cupboard, blackboard, class lists, height stand
  ghost('desk',[-HALF+.18,.405,3.35],[.36,.81,.78]);block(-HALF,2.96,-HALF+.36,3.74)
  ghost('board',[-HALF+.035,1.50,-.95],[.05,1.0,2.6])
  ghost('paper',[-1.90,.05,-4.42],[.46,.10,.42]);ghost('paper',[-1.98,.65,-4.56],[.05,1.1,.03]);block(-HALF,-4.64,-1.62,-4.2)
  const A=STAGE,q=LECTERN
  ghost('deskPale',[(A.x0+A.x1)/2,A.h/2,(A.z0+A.z1)/2],[A.x1-A.x0,A.h,A.z0-A.z1]);ghost('deskPale',[q.x,A.h+q.h/2,q.z],[q.d,q.h,q.w]);block(A.x0,A.z1,A.x1,A.z0)
  // her bookcase and her table
  // the cubicle, and the desk at the far end
  const C=STALL,cz=(C.z0+C.z1)/2,ch=(C.top+C.gap)/2,cl=C.z0-C.z1
  for(const x of [C.x0,C.x1])ghost('stall',[x,ch,cz],[.022,C.top-C.gap,cl]);for(const z of [C.z0,C.z1])ghost('stall',[(C.x0+C.x1)/2,ch,z],[C.x1-C.x0,C.top-C.gap,.022])
  block(C.x0-.02,C.z1,C.x1+.02,C.z0+.10)
  ghost('desk',[CORNER.x,CORNER.h,CORNER.z],[.40,.03,.60]);ghost('desk',[CORNER.x-.42,.45,CORNER.z],[.35,.03,.37])
  block(-HALF,CORNER.z-.32,CORNER.x+.21,CORNER.z+.32);block(1.62,3.60,HALF,BACK)
  const S=SHELF
  block(-HALF,S.z1,-HALF+S.depth,S.z0)
  ghost('deskPale',[TABLE.x,TABLE.h,TABLE.z],[TABLE.w,.03,TABLE.d]);block(TABLE.x-TABLE.w/2,TABLE.z-TABLE.d/2,TABLE.x+TABLE.w/2,TABLE.z+TABLE.d/2)
  ghost('case',[TV.x,TV.y,TV.z],[TV.w,TV.h,TV.d])
}
