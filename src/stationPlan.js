import {Plan} from './plan.js'
import {pack,panels} from './panels.js'

// 00, the platform. A country station above the clouds, and a train that has just come in. The train
// is a Japanese 115 series, the one in the first part of "5 Centimeters per Second": 19.5 m of body,
// 20 m from coupler to coupler, 2.9 m wide, three double doors to a side.
// See docs/platform/design.md.
//
// Everything runs along x. y=0 is the platform, 0.92 m above the rail. The train stands at -z with its
// driver to the west, towards the open track. The door behind the driver is the one that is open, at
// x=0. The other cars go back into the clouds, and nobody has seen the last one.
export const RAIL=-.92,SOLE=.14,FLOOR=.305,CANT=2.18,CREST=2.735       // rail, lower edge, floor, gutter, top of the roof
export const SKIN=-2.04,AXIS=-3.49,FAR=-4.94                          // near side, middle and far side of the train
export const CAR={length:19.5,pitch:20,wide:2.9,door:3.35}            // the first door stands this far from the front
export const DOOR={w:1.30,h:1.85},SILL=FLOOR-.12,HEAD=FLOOR+DOOR.h
export const CARS=[0,1,2].map(k=>-CAR.door+k*CAR.pitch)               // where each body begins
export const HALL=[-1.33,5.70,FAR+.09,SKIN,FLOOR,FLOOR+2.24]           // the first car as far as one can see into it through the open door; see interior.js
export const roofLine=[[SKIN,CANT],[SKIN,CANT+.34],[SKIN-.45,CREST],[AXIS,CREST]]

export const EDGE=-1.9,BACK=4.1,WEST=-13,EAST=13                      // a little longer than one car
// The waiting hut: boards on a frame, open towards the train. Seats along two walls, and a stove in the middle.
export const HUT={x0:-3.22,x1:1.18,z0:.55,z1:3.74,h:2.34,wall:.09,open:[-2.62,0.48],lintel:2.06}
export const ROOF={front:-.42,back:3.90,over:.24,y0:2.98,y1:2.50}                // one slope, falling away from the train
export const pitch=z=>ROOF.y0+(ROOF.y1-ROOF.y0)*(z-ROOF.front)/(ROOF.back-ROOF.front)
// its windows, frosted: which wall, from, to, sill, head
export const LIGHTS=[{on:'back',a:-2.58,b:-1.22,y0:1.10,y1:2.00},{on:'west',a:1.50,b:2.86,y0:1.10,y1:2.00},{on:'back',a:0.24,b:0.88,y0:1.10,y1:2.00}]
export const FENCE={z:3.96,step:2,h:1.12}
export const LAMP=[-.58,1.98,1.42]
// Where two people sat all night; see waiting.js. A row on the back wall, and a row on the west wall.
export const SEATS={x:-.96,z:3.66,pitch:.5,n:5},SIDE={x:-3.14,z:2.08,n:4},STOVE=[-1.02,1.98]
export const FLUE=[STOVE[0]-.055,STOVE[1]+.204]                       // where its pipe goes up
export const bezier=(q,s)=>[0,1].map(k=>q.reduce((sum,v,j)=>sum+v[k]*[1,3,3,1][j]*(1-s)**(3-j)*s**j,0))

export function stationPlan(){
  const p=new Plan(0,{width:2*(-WEST-.05),height:4,front:SKIN+.06,back:BACK-.14,threshold:0,
    span:[-15,25],shade:[FAR-.2,BACK+.2],eyeHeight:1.55,
    camera:{eye:[-11.3,1.55,-.55],target:[2,1.86,-.55],fov:52,tall:{eye:[-11.8,1.55,-.2],target:[-2,1.85,-1.35]}},
    home:{eye:[.36,1.55,-.86],target:[-1.42,1.0,2.7]},
    sun:[.875,.172,.452],sunRGB:[6.2,3.7,2.1],sky:[.9,.85,.95],air:[.66,.56,.66],fog:.0028,scatter:.0012,exposure:1.0,
    baseline:.02,tint:[1,1,1],grain:.012,vignette:.24,env:.9,bloom:.6,
    obstacles:[[EAST-.35,-9,99,9],
      [HUT.x0-HUT.wall,HUT.z0-HUT.wall,HUT.x0,9],[HUT.x1,HUT.z0-HUT.wall,HUT.x1+HUT.wall,9],[HUT.x0-HUT.wall,HUT.z1,HUT.x1+HUT.wall,9],
      [HUT.x0,HUT.z0-HUT.wall,HUT.open[0],HUT.z0],[HUT.open[1],HUT.z0-HUT.wall,HUT.x1,HUT.z0],
      [SEATS.x-.5*SEATS.n*SEATS.pitch,SEATS.z-.52,SEATS.x+.5*SEATS.n*SEATS.pitch,9],[HUT.x0,SIDE.z-.5*SIDE.n*SEATS.pitch,SIDE.x+.52,SIDE.z+.5*SIDE.n*SEATS.pitch],
      [STOVE[0]-.36,STOVE[1]-.36,STOVE[0]+.72,STOVE[1]+.36]]})
  p.material('pave',0xa39c93,'pave',.74,0,[0,0,0],{photo:{name:'paving',size:1.9,depth:.32,contrast:.55}})
  p.material('stone',0x9d9993,'wash',.8,0,[0,0,0],{photo:{name:'paving',size:1.8,depth:.35,contrast:.55}})
  p.material('ballast',0x7a736b,'ballast',.95,0,[0,0,0],{photo:{name:'ballast',size:1.5,depth:1.1,contrast:.85}})
  p.material('concrete',0xb4ada4,'wash',.88,0,[0,0,0],{photo:{name:'paving',size:1.9,depth:.28,contrast:.45}})
  p.material('orange',0xd2560a,'coach',.28)
  p.material('green',0x15503f,'coach',.28)
  p.material('roof',0x85878a,'coach',.62)
  p.material('timber',0x5a5a4c,'plank',.78,0,[0,0,0],{photo:{name:'boards',size:1.2,grain:2,boards:8,depth:.8,contrast:.85}})
  p.material('iron',0xd0cabd,'coach',.5,0,[0,0,0],{spacing:.12})
  p.material('boards',0x6b6a58,'plank',.80,0,[0,0,0],{photo:{name:'boards',size:1.2,boards:8,depth:.9}})
  p.material('inner',0x434c57,'plank',.66,0,[0,0,0],{photo:{name:'inner',size:1.2,boards:8,depth:.8}})
  p.material('screed',0x938470,'wash',.66,0,[0,0,0],{photo:{name:'floor',size:2.6,depth:.5}})
  p.material('sheet',0x9a9890,'sheet',.8)
  p.material('mint',0x9da8a0,'enamel',.38)                             // the inside, as in foyerPlan.js
  p.material('steel',0x939d94,'enamel',.36)
  p.material('board',0xa9baa3,'enamel',.34)
  p.material('seat',0x774634,'moquette',.86)
  p.material('ceiling',0x787a9a,'enamel',.50)
  p.material('lino',0x6a6b5a,'lino',.30)
  p.material('dark',0x1a1715,'plain',.8)
  p.material('mouth',0,'plain',.5,0,[17,10.4,5.0])     // under the shade; what it throws on the floor is a light of its own
  p.material('milk',0,'plain',.5,0,[17,10,4.9])        // through it
  p.material('frost',0x7f8aa0,'plain',.6,0,[.30,.36,.56]);p.materials.frost.always=true
  p.material('ember',0,'plain',.5,0,[30,11,3]);p.materials.ember.always=true
  p.material('morning',0,'plain',.5,0,[1.1,1.1,1.4]);p.materials.morning.always=true
  p.material('tube',0,'plain',.5,0,[8.6,7.9,6.6]);p.materials.tube.always=true

  // Every panel is a receiver in the bake. station.js and railcar.js model the real thing over it and
  // look its light up here.
  const panel=panels(p)
  const wall=(mat,o,u,v)=>p.quad(mat,[o,o.map((x,i)=>x+u[i]),o.map((x,i)=>x+u[i]+v[i]),o.map((x,i)=>x+v[i])],{detail:true,proxy:true})
  const solid=(mat,x0,x1,y0,y1,z0,z1,show='XxYyZz')=>p.block(mat,x0,x1,y0,y1,z0,z1,{show,detail:true,proxy:true})
  const X=n=>[n,0,0],Y=n=>[0,n,0],Z=n=>[0,0,n],deep=BACK-EDGE

  // platform, its front, and the bed of the track
  for(const [a,b,k] of [[WEST,-7,9],[-7,3.4,21],[3.4,EAST,8]])panel('floor','pave',[a,0,BACK],X(b-a),Z(-deep),(b-a)*k,deep*Math.min(22,k*1.6))
  panel('front','stone',[EAST,0,EDGE],X(WEST-EAST),Y(-1.1),90,8)
  solid('concrete',WEST,EAST,-1.1,-.001,EDGE,BACK,'XxZ')
  panel('bed','ballast',[-90,RAIL-.2,EDGE],X(140),Z(FAR-.6-EDGE),230,26)

  // the train: what the light sees of it is a long box, orange over green, with one door open
  const belt=RAIL+1.95
  CARS.forEach((a,i)=>{
    const b=a+CAR.length,open=i===0,near=i<2,m=z=>2*AXIS-z
    const part=(x0,x1,y0,y1)=>{for(const [mat,p0,p1] of [['green',y0,Math.min(y1,belt)],['orange',Math.max(y0,belt),y1]])if(p1>p0+.001)wall(mat,[x0,p0,SKIN],X(x1-x0),Y(p1-p0))}
    if(near){
      panel('side','green',[a,SOLE,SKIN],X(b-a),Y(CANT-SOLE),(b-a)*9,26,false)
      panel('under','dark',[a,RAIL-.1,SKIN-.34],X(b-a),Y(SOLE-RAIL+.1),(b-a)*4,12,false)
      panel('roof','roof',[a,CREST,SKIN],X(b-a),Z(AXIS-SKIN),(b-a)*3,8,false)
    }
    if(open){const w=DOOR.w/2;part(a,-w,SOLE,CANT);part(w,b,SOLE,CANT);part(-w,w,HEAD,CANT);part(-w,w,SOLE,SILL)}else part(a,b,SOLE,CANT)
    wall('dark',[a,SOLE,FAR],X(b-a),Z(SKIN-FAR));wall('green',[b,SOLE,FAR],X(a-b),Y(CANT-SOLE))
    wall('green',[b,SOLE,SKIN],Z(FAR-SKIN),Y(CREST-SOLE-.1));wall('orange',[a,SOLE,FAR],Z(SKIN-FAR),Y(CREST-SOLE-.1))
    for(let j=0;j<6;j++){
      const [z0,y0]=bezier(roofLine,j/6),[z1,y1]=bezier(roofLine,(j+1)/6)
      p.quad('roof',[[a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1]],{detail:true,proxy:true})
      p.quad('roof',[[b,y0,m(z0)],[a,y0,m(z0)],[a,y1,m(z1)],[b,y1,m(z1)]],{detail:true,proxy:true})
    }
  })
  panel('face','orange',[CARS[0],RAIL,FAR],Z(SKIN-FAR),Y(CREST-RAIL),26,30,false)
  p.lay.body=[...p.lay.side,...p.lay.roof,...p.lay.face]
  {
    // the inside of the first car: evening in the windows on its far side, and its lamps are on
    const [x0,x1,z0,z1,y0,y1]=HALL,L=x1-x0,D=z1-z0,floor=RAIL+1.225
    panel('hall','lino',[x0,y0,z1],X(L),Z(-D),L*16,46)
    panel('hall','ceiling',[x0,y1,z0],X(L),Z(D),L*8,20)
    panel('hall','mint',[x0,y0,z1],Z(-D),Y(y1-y0),40,30);panel('hall','mint',[x1,y0,z0],Z(D),Y(y1-y0),30,24)
    panel('hall','mint',[x0,y0,z0],X(L),Y(y1-y0),L*12,30)
    // the platform side: beside the door, and over it
    const w=DOOR.w/2;panel('hall','mint',[x1,y0,z1-.075],X(w-x1),Y(y1-y0),(x1-w)*8,24,false);panel('hall','mint',[-w,y0,z1-.075],X(x0+w),Y(y1-y0),8,24,false);panel('hall','mint',[w,HEAD,z1-.075],X(-2*w),Y(y1-HEAD),12,6,false)
    // a bench and the first board
    solid('seat',.71,1.48,y0+.31,y0+.44,z1-.55,z1-.10);solid('board',1.49,1.52,y0,y0+1.16,z1-1.03,z1-.07);solid('board',1.49,1.52,y0,y0+1.16,z0+.02,z0+.96)
    for(let i=0;i<5;i++)for(const k of [-.70,.70])solid('tube',-.9+1.31*i-.59,-.9+1.31*i+.59,floor+2.155,floor+2.16,AXIS+k-.05,AXIS+k+.05,'y')
    for(const d of [-.325,.325,1.07,1.91,2.75,3.65,4.49,5.33])p.quad('morning',[[d-.2,floor+.94,z0+.02],[d+.2,floor+.94,z0+.02],[d+.2,floor+1.70,z0+.02],[d-.2,floor+1.70,z0+.02]],{detail:true,proxy:true})
  }

  // the hut
  const H=HUT,t=H.wall,hw=H.x1-H.x0,hd=H.z1-H.z0,at=(x,z)=>[x,pitch(z),z],W=hw+2*t+2*ROOF.over,rx=H.x0-t-ROOF.over
  panel('hutfloor','screed',[H.x0,.004,H.z1],X(hw),Z(-hd),hw*28,hd*28)
  panel('ceiling','inner',[H.x0,H.h,H.z0],X(hw),Z(hd),40,30)
  // a wall with its windows, inside (towards the room) and outside
  const walls={back:{o:(u,y,k)=>[u,y,k?H.z1+t:H.z1],e:[H.x0,H.x1],d:X},west:{o:(u,y,k)=>[k?H.x0-t:H.x0,y,u],e:[H.z0-t,H.z1+t],d:Z},east:{o:(u,y,k)=>[k?H.x1+t:H.x1,y,u],e:[H.z0-t,H.z1+t],d:Z}}
  for(const [name,w] of Object.entries(walls)){
    const holes=LIGHTS.filter(q=>q.on===name).sort((a,b)=>a.a-b.a),[a,b]=w.e
    const both=(u0,u1,y0,y1)=>{if(u1-u0<.01)return;for(const k of [0,1]){
      // which way round: the room is at -z of the back wall, +x of the west one, -x of the east one
      const plus=name==='east'?k===0:k===1,o=plus?w.o(u0,y0,k):w.o(u1,y0,k),run=plus?u1-u0:u0-u1
      panel(k?'outside':'inside',k?'boards':'inner',o,w.d(run),Y(y1-y0),Math.abs(run)*13,(y1-y0)*13)}}
    let u=a;for(const q of holes){both(u,q.a,0,H.h+.1);both(q.a,q.b,0,q.y0);both(q.a,q.b,q.y1,H.h+.1);u=q.b
      const p0=w.o(q.a,q.y0,0),n=name==='back';p.quad('frost',n?[w.o(q.b,q.y0,0),p0,w.o(q.a,q.y1,0),w.o(q.b,q.y1,0)]:[w.o(q.b,q.y0,0),p0,w.o(q.a,q.y1,0),w.o(q.b,q.y1,0)],{detail:true,proxy:true})
      wall('boards',p0,w.d(q.b-q.a),Y(q.y1-q.y0))}
    both(u,b,0,H.h+.1)
  }
  for(const [a,b,y0] of [[H.x0-t,H.open[0],0],[H.open[1],H.x1+t,0],[H.open[0],H.open[1],H.lintel]]){
    panel('outside','boards',[b,y0,H.z0-t],X(a-b),Y(H.h+.3-y0),(b-a)*13,(H.h+.3-y0)*13);panel('inside','inner',[a,y0,H.z0],X(b-a),Y(H.h-y0),(b-a)*13,(H.h-y0)*13)
  }
  const fall=[0,pitch(ROOF.back)-pitch(ROOF.front),ROOF.back-ROOF.front]
  panel('eaves','timber',at(rx,ROOF.front),X(W),fall,W*8,34);panel('roofing','sheet',[rx,pitch(ROOF.back)+.05,ROOF.back],X(W),[0,-fall[1],-fall[2]],W*5,20)
  for(let x=WEST+.2;x<EAST;x+=FENCE.step)solid('concrete',x-.065,x+.065,0,FENCE.h,FENCE.z-.065,FENCE.z+.065,'XxYZz')

  const [lx,ly,lz]=LAMP,r=.15
  solid('mouth',lx-r,lx+r,ly,ly+.01,lz-r,lz+r,'y')
  solid('milk',lx-r,lx+r,ly,ly+.12,lz-r,lz+r,'XxYZz')

  // The stove never goes out, so its fire belongs to the daylight and not to the lamp.
  p.material('stove',0x232324,'plain',.5)
  p.material('shell',0x5a5048,'plain',.4)
  const [sx,sz]=STOVE,back=SEATS.z
  solid('stove',sx-.40,sx+.40,0,.03,sz-.40,sz+.40,'XxYZz');solid('stove',sx-.20,sx+.20,.10,.89,sz-.20,sz+.20);solid('stove',sx-.10,sx-.01,.89,H.h,sz+.16,sz+.25,'XxZz');solid('stove',sx-.11,sx+.11,.90,1.02,sz-.13,sz+.09,'XxYZz');solid('stove',sx+.46,sx+.71,0,.27,sz-.14,sz+.11,'XxYZz')
  p.quad('ember',[[sx+.075,.475,sz-.225],[sx-.075,.475,sz-.225],[sx-.075,.595,sz-.225],[sx+.075,.595,sz-.225]],{detail:true,proxy:true})
  const sit=(x0,x1,z0,z1,y0,y1)=>solid('shell',Math.min(x0,x1),Math.max(x0,x1),y0,y1,Math.min(z0,z1),Math.max(z0,z1))
  for(let i=0;i<SEATS.n;i++){const x=SEATS.x+(i-(SEATS.n-1)/2)*SEATS.pitch;sit(x-.21,x+.21,back-.49,back-.10,.395,.42);sit(x-.19,x+.19,back-.075,back-.045,.50,.80)}
  for(let i=0;i<SIDE.n;i++){const z=SIDE.z+(i-(SIDE.n-1)/2)*SEATS.pitch,x=SIDE.x;sit(x+.10,x+.49,z-.21,z+.21,.395,.42);sit(x+.045,x+.075,z-.19,z+.19,.50,.80)}

  p.finish();pack(p)
  // Loose things stand in the hut or near it. Everything further off reads the nearest side.
  p.probeMin=[-8.23,0,-1.5];p.probeSize=[13.6,2.9,5.12];p.grid=[30,10,15]
  return p
}
