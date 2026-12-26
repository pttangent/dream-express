import {Plan} from './plan.js'
import {Mason,steps,range,ovolo,cavetto,cyma,arcTo} from './mason.js'
import {doorPair} from './joinery.js'

// A loggia above the clouds. Nothing is glazed and nothing has a sill: seven bays of slender
// columns stand open on both sides, so that what drifts outside can walk in on the left,
// cross the floor between them and fall off the steps on the right.
export const BAY=3.6,BAYS=7,BACK=4,FRONT=BACK-BAY*BAYS
export const AXIS=3.35,INNER=3.09,OUTER=3.61,SPRING=2.92,ARCH=1.5,DECK=4.08,STEP=.16,TREAD=.36
export const axes=Array.from({length:BAYS+1},(_,k)=>BACK-k*BAY)
const LUNETTE=1.65,RIB=.15

export function cloud(){
  const p=new Plan(2,{
    width:6.9,height:6.02,front:FRONT,back:BACK,nearFloor:0,eyeHeight:1.6,share:.5,threshold:0,doorWidth:1.44,doorHeight:2.44,
    camera:{eye:[-.55,1.6,2.75],target:[.35,1.72,-9],fov:64},
    sun:[-1,.195,-.66],sunRGB:[9.6,6.15,3.15],sky:[1.1,1.2,1.5],
    dome:{up:[.30,.46,.95],side:[.82,.70,.74],down:[.95,.82,.86],glow:[2.4,1.15,.38],power:7},
    air:[.9,.84,.84],fog:.0012,scatter:0,exposure:.66,baseline:0,grain:.010,vignette:.26,bloom:.6,env:.85,ppm:14,
    tint:[.97,1,1.06],
    heavens:{lid:[-.35,-3.4,.19],house:[0,(FRONT+BACK)/2,5.2,(BACK-FRONT)/2+1],wind:[2.2,.5],from:[310,120]}
  })
  p.material('stone',0xe6e0d4,'plain',.74)
  p.material('vault',0xefebe2,'plain',.82)
  p.material('paving',0xd8d2c6,'plain',.42)
  p.material('leaf',0x8fa9b8,'paint',.46)
  p.material('bronze',0x8d6a43,'steel',.34,.7)
  const m=p.mason=new Mason()

  // --- floor and the three steps that go down into the white
  const zs=[FRONT,BACK]
  m.flat('paving',[-DECK,0,BACK],[2*DECK,0,0],[0,0,FRONT-BACK],{step:.13})
  for(const s of [-1,1]){
    const go=(x,y,X,Y,step)=>s>0?m.flat('stone',[x,y,BACK],[X-x,Y-y,0],[0,0,FRONT-BACK],{step}):m.flat('stone',[-x,y,FRONT],[x-X,Y-y,0],[0,0,BACK-FRONT],{step})
    // a rounded nosing, then the riser
    for(let k=0;k<3;k++){
      const x=DECK+k*TREAD,y=-k*STEP
      m.patch('stone',range(5),steps(...zs,.24),(u,z)=>{const a=u*Math.PI/2;return [s*(x+.022*Math.sin(a)),y-.022+.022*Math.cos(a),z]},{normal:(u)=>[s*Math.sin(u*Math.PI/2),Math.cos(u*Math.PI/2),0]})
      go(x+.022,y-.022,x+.022,y-STEP,.2);go(x+.022,y-STEP,x+TREAD,y-STEP,.2)
    }
    go(DECK+3*TREAD,-3*STEP,DECK+3*TREAD,-3.4,.7)
  }

  // --- columns
  const base=[[.30,0],[.30,.09],...arcTo(.272,.125,.035,-90,90),[.266,.166],...cavetto([.262,.17],[.246,.205]).reverse().map(([x,y])=>[.508-x,.375-y]),[.258,.215],...arcTo(.246,.236,.021,-90,90),[.244,.262],[.236,.27]]
  const shaft=Array.from({length:25},(_,i)=>{const t=i/24,y=.27+t*2.10;return [.231-.034*Math.pow(t,2.1),y]})
  const neck=[[.197,2.37],[.205,2.376],...arcTo(.205,2.389,.013,-90,90),[.197,2.403],[.197,2.49],[.207,2.496],[.207,2.512],...ovolo([.207,2.512],[.262,2.572],8),[.262,2.58]]
  const abacus=[[.262,2.58],[.276,2.58],[.276,2.632],[.288,2.638],[.288,2.655]]
  const dado=[[.262,2.655],[.262,2.80],...cyma([.264,2.80],[.300,2.86],8),[.300,2.92]]
  for(const s of [-1,1])for(const z of axes){
    const x=s*AXIS
    m.square('stone',[[.312,0],[.312,.082],[.306,.09]],[x,0,z]);m.top('stone',[x,.09,z],.306,.306,{step:.12})
    m.turn('stone',base.slice(1),[x,0,z],{segs:44});m.turn('stone',shaft,[x,0,z],{segs:40})
    m.turn('stone',neck,[x,0,z],{segs:44})
    m.square('stone',abacus.slice(1),[x,0,z]);m.top('stone',[x,2.58,z],.276,.276,{down:true,step:.09});m.top('stone',[x,2.655,z],.288,.288,{step:.3})
    m.square('stone',dado,[x,0,z]);m.top('stone',[x,SPRING,z],.3,.3,{step:.1})
    p.obstacles.push([x-.27,z-.27,x+.27,z+.27])
  }

  // --- arches: the soffit, what stands above it, and the moulding round its edge
  const N=30,turnA=range(N).map(t=>t*Math.PI)
  const architrave=[[0,0],[.030,0],[.030,.075],[.040,.082],[.040,.165],[.050,.172],...ovolo([.050,.172],[.082,.205],5),[.082,.232],[0,.232]]
  const inside=[[0,0],[.022,0],[.022,.052],[.030,.058],...ovolo([.030,.058],[.050,.092],4),[.050,.112],[0,.112]]
  for(const s of [-1,1])for(let k=0;k<BAYS;k++){
    const c=BACK-(k+.5)*BAY,at=(r,a)=>[SPRING+r*Math.sin(a),c+r*Math.cos(a)]
    m.patch('stone',turnA,steps(INNER,OUTER,.13),(a,x)=>{const [y,z]=at(ARCH,a);return [s*x,y,z]},{normal:a=>[0,-Math.sin(a),-Math.cos(a)],uv:(a,x)=>[a*ARCH,x]})
    // inner spandrel up to where the vault takes over
    m.patch('stone',turnA,range(2),(a,t)=>{const [y,z]=at(ARCH+(LUNETTE-ARCH)*t,a);return [s*INNER,y,z]},{normal:()=>[-s,0,0],uv:(a,t)=>[a*ARCH,t*.15]})
    // outer wall: from the arch out to a straight edge
    const top=5.24,edge=a=>{const C=Math.cos(a),S=Math.sin(a),t=Math.min(Math.abs(C)>1e-6?BAY/2/Math.abs(C):99,S>1e-6?(top-SPRING)/S:99);return t}
    const corner=Math.atan2(top-SPRING,BAY/2),angles=[...turnA,corner,Math.PI-corner].sort((a,b)=>a-b)
    m.patch('stone',angles,range(7),(a,t)=>{const [y,z]=at(ARCH+(edge(a)-ARCH)*t,a);return [s*OUTER,y,z]},{normal:()=>[s,0,0],uv:(a,t,q)=>[q[2],q[1]]})
    const frames=(x,out)=>turnA.map(a=>({p:[s*x,...at(ARCH,a)],a:[s*out,0,0],b:[0,Math.sin(a),Math.cos(a)]}))
    m.draw('stone',architrave,frames(OUTER,1),{flip:1});m.draw('stone',inside,frames(INNER,-1),{flip:1})
  }
  // string course and cornice outside; the roof only has to keep the sun out
  for(const s of [-1,1]){
    const cornice=[[0,4.98],[.03,4.98],[.03,5.05],...cavetto([.05,5.05],[.09,5.10],5),[.19,5.12],[.19,5.18],...cyma([.19,5.18],[.26,5.25],8),[.26,5.28],[0,5.34]]
    m.line('stone',cornice,[s*OUTER,0,BACK],[s*OUTER,0,FRONT],[s,0,0],[0,1,0],{step:.3})
  }

  // walls round the top of the vault and a roof on them, seen by nobody but the sun
  for(const s of [-1,1])m.patch('stone',steps(BACK+.5,FRONT-.5,1.2),[5.2,6.4],(z,y)=>[s*(OUTER-.06),y,z],{normal:()=>[s,0,0]})
  m.patch('stone',steps(-3.6,3.6,1.8),steps(BACK+.5,FRONT-.5,1.2),(x,z)=>[x,6.4,z],{normal:()=>[0,1,0]})
  // --- the vault: a long barrel cut by a smaller one in every bay
  const xs=range(32).map(t=>Math.sin((t-.5)*Math.PI)*INNER)
  const bow=x=>Math.sqrt(Math.max(0,1-(x/INNER)**2)),yMain=x=>SPRING+INNER*bow(x)
  const crown=x=>LUNETTE+(INNER-LUNETTE)*bow(x),groin=x=>LUNETTE*Math.sqrt(Math.max(0,1-(INNER*bow(x)/crown(x))**2))
  const ySide=(x,z)=>SPRING+crown(x)*Math.sqrt(Math.max(0,1-(z/LUNETTE)**2))
  for(let k=0;k<BAYS;k++){
    const c=BACK-(k+.5)*BAY
    for(const s of [-1,1]){
      m.patch('vault',xs,range(12),(x,t)=>{const g=groin(x);return [x,yMain(x),c+s*(g+(BAY/2-RIB-g)*t)]},{face:q=>[-q[0],SPRING-q[1]-.4,0]})
      const half=range(16).map(t=>s*INNER*Math.sin(t*Math.PI/2))
      m.patch('vault',half,range(20),(x,t)=>{const g=groin(x),z=-g*Math.cos(t*Math.PI);return [x,ySide(x,z),c+z]},{face:q=>[-s*.2,-1,0]})
    }
  }
  const under=.045
  for(const z of axes){
    const half=z===BACK||z===FRONT,a=half?(z===BACK?-RIB:0):-RIB,b=half?(z===BACK?0:RIB):RIB
    m.patch('stone',range(44).map(t=>t*Math.PI),steps(a,b,.08),(u,d)=>[(INNER-under)*Math.cos(u),SPRING+(INNER-under)*Math.sin(u),z+d],{normal:u=>[-Math.cos(u),-Math.sin(u),0],uv:(u,d)=>[u*INNER,d]})
    for(const [d,s] of [[a,-1],[b,1]])if(!(half&&d===0))
      m.patch('stone',range(44).map(t=>t*Math.PI),[0,1],(u,t)=>[(INNER-under*(1-t))*Math.cos(u),SPRING+(INNER-under*(1-t))*Math.sin(u),z+d],{normal:()=>[0,0,s],uv:(u,t)=>[u*INNER,t*under]})
  }

  // --- end walls: a door, and over it a round window with nothing in it
  const W=OUTER,dw=p.doorWidth/2,dh=p.doorHeight,OY=4.5,OR=.60
  for(const [z,n] of [[FRONT,1],[BACK,-1]]){
    const flat=(x0,x1,y0,y1,step=.16)=>n>0?m.flat('stone',[x0,y0,z],[x1-x0,0,0],[0,y1-y0,0],{step,uv:[x0,y0]}):m.flat('stone',[x1,y0,z],[x0-x1,0,0],[0,y1-y0,0],{step,uv:[-x1,y0]})
    flat(-W,-dw,0,dh);flat(dw,W,0,dh);m.patch('stone',[...steps(-W,-dw,.16),...steps(-dw,dw,.16).slice(1,-1),...steps(dw,W,.16)],steps(dh,SPRING,.16),(x,y)=>[x,y,z],{normal:()=>[0,0,n],uv:(x,y)=>[n*x,y]})
    const reach=a=>{const C=Math.cos(a),S=Math.sin(a),low=S<-1e-6?(SPRING-OY)/S:99;const b=S*(OY-SPRING),q=-b+Math.sqrt(b*b-(OY-SPRING)**2+(INNER+.02)**2);return Math.min(low,q)}
    const corner=Math.atan2(SPRING-OY,INNER+.02),as=[...range(72).map(t=>-Math.PI+t*2*Math.PI),corner,-Math.PI-corner].sort((a,b)=>a-b)
    m.patch('stone',as,range(12),(a,t)=>{const r=OR+(reach(a)-OR)*t;return [r*Math.cos(a),OY+r*Math.sin(a),z]},{normal:()=>[0,0,n],uv:(a,t,q)=>[n*q[0],q[1]]})
    m.patch('stone',range(56).map(t=>t*2*Math.PI),steps(0,.5,.1),(a,d)=>[OR*Math.cos(a),OY+OR*Math.sin(a),z-n*d],{normal:a=>[-Math.cos(a),-Math.sin(a),0],uv:(a,d)=>[a*OR,d]})
    // the outer face, with the same round hole, and the edges of the wall
    m.patch('stone',as,range(4),(a,t)=>{const r=OR+(reach(a)-OR)*t;return [r*Math.cos(a),OY+r*Math.sin(a),z-n*.5]},{normal:()=>[0,0,-n],uv:(a,t,q)=>[-n*q[0],q[1]]})
    m.patch('stone',steps(-W,W,.4),steps(-.5,SPRING,.4),(x,y)=>[x,y,z-n*.5],{normal:()=>[0,0,-n],uv:(x,y)=>[x,y]})
    for(const s of [-1,1])m.patch('stone',steps(0,.5,.17),steps(-.5,5.2,.3),(d,y)=>[s*W,y,z-n*d],{normal:()=>[s,0,0],uv:(d,y)=>[d,y]})
    const eye=[[0,0],[.045,0],[.045,.055],[.058,.062],...ovolo([.058,.062],[.092,.11],6),[.092,.13],[.03,.15],[.03,.185],[0,.19]]
    m.draw('stone',eye,range(64).map(t=>{const a=t*2*Math.PI;return {p:[OR*Math.cos(a),OY+OR*Math.sin(a),z],a:[0,0,n],b:[Math.cos(a),Math.sin(a),0]}}))
    // skirting and string course carry the lines of the arcade round the end
    const skirt=[[0,0],[.05,0],[.05,.20],...cyma([.05,.20],[.022,.25],7).map(([x,y])=>[x,y]),[0,.26]]
    const string=[[0,2.655],[.03,2.655],[.03,2.78],...cyma([.032,2.80],[.075,2.86],8),[.075,2.92],[0,2.935]]
    for(const s of [-1,1]){m.line('stone',skirt,[s*(dw+.2),0,z],[s*(AXIS-.31),0,z],[0,0,n],[0,1,0],{step:.2});m.line('stone',string,[s*.98,0,z],[s*(AXIS-.262),0,z],[0,0,n],[0,1,0],{step:.2})}
    // the door's surround: architrave with ears cut to a mitre, frieze, hood
    const arch=[[0,0],[.045,0],[.045,.07],[.058,.078],[.058,.145],...ovolo([.058,.145],[.092,.185],5),[.092,.205],[0,.205]]
    const X=dw,Y=dh
    for(const s of [-1,1])m.line('stone',arch,[s*X,0,z],[s*X,Y,z],[0,0,n],[s,0,0],{step:.2})
    // corners are mitred: the upright's profile leans into the lintel's
    m.line('stone',arch,[-X-.205,Y,z],[X+.205,Y,z],[0,0,n],[0,1,0],{step:.2})
    const hood=[[0,2.645],[.05,2.645],[.05,2.69],...cavetto([.06,2.69],[.12,2.75],5),[.20,2.762],[.20,2.80],...cyma([.20,2.80],[.265,2.87],8),[.265,2.89],[0,2.93]]
    m.line('stone',hood,[-X-.27,0,z],[X+.27,0,z],[0,0,n],[0,1,0],{step:.15})
    for(const s of [-1,1])m.patch('stone',[0,1],range(hood.length-1),(u,t)=>{const i=Math.round(t*(hood.length-1));return [s*(X+.27),hood[i][1],z+n*hood[i][0]*u]},{normal:()=>[s,0,0]})
  }

  // --- the door itself: two leaves, three sunk panels each
  p.exit={door:'leaf',trim:'leaf',frame:.03}
  doorPair(p,{wall:'stone',z:FRONT,width:p.doorWidth,height:p.doorHeight,rails:[[.004,.19],[.86,.13],[1.74,.10],[p.doorHeight-.13,.13]],hex:0x9db3bf,bronze:0x8d6a43})
  return p.finish()
}
