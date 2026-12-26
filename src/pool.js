import {Plan} from './plan.js'
import {facing} from './curves.js'

// One white room, one wall left empty. Everything the room has to say is said by
// daylight, by the water, and by the few things that float in it.
//
// The six openings start small and high, out of a child's reach, and come down and
// open up along the way, until in the last two there is only a kerb between the water and
// the clouds, as high as the floor one steps out on.
export const HALF=3.6,REVEAL=.55,COVE=1.5,DEPTH=1.18
export const DECK=.12,ENTRY=2.5,EXIT=-24.4,RISE=.26,RUN=.34
export const bays=[
  {z:.35,h:.40,sill:2.24,spring:2.76},
  {z:-3.45,h:.54,sill:1.74,spring:2.68},
  {z:-7.75,h:.72,sill:1.16,spring:2.58},
  {z:-12.65,h:.96,sill:.56,spring:2.42},
  {z:-18.1,h:1.26,sill:-.05,spring:2.2},
  {z:-23.85,h:1.72,sill:-.05,spring:1.86}
]
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// Where the feet are.
export function ground(z){
  const run=RUN*5
  if(z>ENTRY-run-.2)return DECK-(DECK+DEPTH)*clamp((ENTRY+.12-z)/(run+.12),0,1)
  return DECK-(DECK+DEPTH)*clamp((z-EXIT+.12)/(run+.12),0,1)
}
// And how tall the one is who stands on them. It goes by the farthest point ever
// reached: nobody grows down again by walking back.
export const stature=reach=>1.32+.38*smooth(-reach,-1,20.5)

export function pool(){
  const p=new Plan(3,{
    width:HALF*2,front:-26,back:4,height:4.6,nearFloor:-DEPTH,waterLevel:0,
    threshold:DECK,doorWidth:1.36,doorHeight:2.42,
    camera:{eye:[-.55,DECK+1.32,3.42],target:[.35,.92,-9],fov:62},eyeHeight:DECK+1.70,
    sun:[-1,.49,.22],sunRGB:[4.7,4.1,3.3],sky:[1.32,1.42,1.54],
    air:[.80,.90,.93],fog:.0045,scatter:0,exposure:1.3,baseline:.012,
    tint:[1.05,.99,1],cloudColor:[2.1,2.0,1.95],ppm:14,vignette:.14,tone:'neutral',bloom:.45,grain:.011
  })
  // White glaze, not white light: it has to leave room for the sun to be brighter.
  p.material('white',0xdce6e2,'tile',.13,0,[0,0,0],{spacing:.1})
  p.material('cove',0xdce6e2,'tile',.13,0,[0,0,0],{spacing:.1})
  // Not the colour of the tile but of the tile under a metre of water, which is
  // what the ceiling gets back.
  p.material('basin',0xb4d8da,'tile',.3,0,[0,0,0],{spacing:.1})
  p.material('deck',0xc8d4ce,'tile',.22,0,[0,0,0],{spacing:.1})
  p.material('daylight',0xffffff,'plain',.5,0,[5.2,5.4,5.6],{visibleEmission:.34})
  p.material('behind',0xe0e4e0,'plain',.9,0,[.62,.66,.64],{visibleEmission:0})
  p.material('leaf',0xe6ebe6,'paint',.36)
  p.material('steel',0xb9c2c2,'steel',.24,.6)
  const w=HALF,H=p.height,z0=p.front,z1=p.back
  p.floor('basin');p.rear('white')
  // The ceiling stops short of the window wall. Daylight comes down through the gap
  // and slides over the white.
  const gap=.72,up=.09
  p.block('white',-w+gap,w-COVE,H,H+up,z0,z1,{show:'yx',charts:'y'})
  p.block('white',-w-.1,-w,H,H+up,z0,z1,{show:'X',detail:true})
  for(const [a,b,s] of [[z0-.05,z0,'Z'],[z1,z1+.05,'z']])p.block('white',-w,-w+gap,H-.01,H+up,a,b,{show:s,detail:true})
  // in short lengths, so that each spot of wall asks the piece nearest to it
  for(let k=0;k<40;k++)p.block('daylight',-w,-w+gap,H+up,H+up+.05,z0+(z1-z0)*k/40,z0+(z1-z0)*(k+1)/40,{show:'y',detail:true})
  // The corner behind the cove is closed off, and given the brightness of the room:
  // the end walls reach into it, and light maps bleed.
  p.block('behind',w-COVE-.1,w+.1,H+.03,H+.1,z0-.2,z1+.2,{detail:true,show:'yY'})
  p.block('behind',w+.02,w+.1,-DEPTH,H+.1,z0-.2,z1+.2,{detail:true,show:'xX'})
  facing(p,'white',[[w,-DEPTH,z0],[w,-DEPTH,z1],[w,H-COVE,z1],[w,H-COVE,z0]],[-1,0,0])
  // Wall turns into ceiling without an edge to rest the eye on.
  const K=24,at=k=>{const a=k*Math.PI/2/K;return [w-COVE+COVE*Math.cos(a),H-COVE+COVE*Math.sin(a)]}
  for(let k=0;k<K;k++){
    const [a,b]=at(k),[c,d]=at(k+1)
    facing(p,'cove',[[a,b,z0],[a,b,z1],[c,d,z1],[c,d,z0]],[-1,-1,0])
    const f=p.faces.at(-1)
    f.normals=f.p.map(([x,y])=>[(w-COVE-x)/COVE,(H-COVE-y)/COVE,0])
  }
  // The window wall, cut round its openings.
  const wall=(a,b,lo,hi)=>facing(p,'white',[[-w,lo,a],[-w,lo,b],[-w,hi,b],[-w,hi,a]],[1,0,0])
  let edge=z1
  const N=20
  for(const {z,h,sill,spring} of bays){
    wall(z+h,edge,-DEPTH,H);edge=z-h
    wall(z-h,z+h,-DEPTH,sill)
    const o=-w-REVEAL
    facing(p,'white',[[-w,sill,z-h],[-w,sill,z+h],[o,sill,z+h],[o,sill,z-h]],[0,1,0])
    for(const s of [-1,1])facing(p,'white',[[-w,sill,z+s*h],[-w,spring,z+s*h],[o,spring,z+s*h],[o,sill,z+s*h]],[0,0,-s])
    const arc=k=>{const a=k*Math.PI/N;return [spring+h*Math.sin(a),z+h*Math.cos(a)]}
    for(let k=0;k<N;k++){
      const [ya,za]=arc(k),[yb,zb]=arc(k+1),m=(k+.5)*Math.PI/N
      facing(p,'white',[[-w,ya,za],[-w,yb,zb],[-w,H,zb],[-w,H,za]],[1,0,0])
      facing(p,'white',[[-w,ya,za],[-w,yb,zb],[o,yb,zb],[o,ya,za]],[0,-Math.sin(m),-Math.cos(m)])
      const f=p.faces.at(-1)
      f.normals=f.p.map(([,y,q])=>[0,(spring-y)/h,(z-q)/h])
    }
  }
  wall(z0,edge,-DEPTH,H)
  // The kerb. It came after the light was traced, has no chart and is not traced itself
  for(const {z,h,sill} of bays)if(sill<0)p.block('white',-w-REVEAL,-w,sill,DECK,z-h,z+h,{show:'XY',detail:true,trace:false})
  // Five steps down, five steps up.
  for(const s of [1,-1])for(let k=0;k<5;k++){
    const y=DECK-k*RISE,e=(s>0?ENTRY:EXIT)-s*k*RUN,end=s>0?z1:z0
    const m=k?'basin':'deck'
    facing(p,m,[[-w,y,k?e+s*RUN:end],[w,y,k?e+s*RUN:end],[w,y,e],[-w,y,e]],[0,1,0])
    facing(p,m,[[-w,y,e],[w,y,e],[w,y-RISE,e],[-w,y-RISE,e]],[0,0,-s])
  }
  p.end('white','leaf','steel',{frame:.05})
  // A rail at a child's height. It does not go all the way.
  p.extras.push({kind:'rail',from:2.95,to:-7.2,y:.42})
  p.obstacles.push([-2.42,-25.55,-1.62,-24.72])
  // Main asks these where the eye is and how fast legs go.
  p.reach=z1
  let y=null
  p.pace=z=>1.02-.42*clamp(-ground(z)/DEPTH,0,1)
  p.stand=(eye,dt,arrived)=>{
    if(arrived)p.reach=eye.z<-13?-26:p.reach
    p.reach=Math.min(p.reach,eye.z)
    const to=ground(eye.z)+stature(p.reach)
    y=y===null||arrived?eye.y:y
    return y+=(to-y)*(1-Math.exp(-5.5*dt))
  }
  return p.finish()
}
