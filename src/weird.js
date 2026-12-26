import {Plan,random} from './plan.js'
import {Mason,steps,range,ovolo,cavetto,cyma} from './mason.js'
import {doorPair} from './joinery.js'
import {turns} from './turns.js'

// A room that cannot be crossed on foot. Walls stand in the grass, higher than anyone; there is a way in between
// them, and it turns, and turns again, and stops. They stop two paces short of the ceiling, and the ceiling is laid
// like a floor. But up there other walls stand, and those stop two paces short of the grass. Metres; the way on is -z.
export const HALF=2.4,TOP=4.8,BACK=4,FRONT=-17,TILE=.6,DEEP=.34
export const DOOR={w:1.3,h:2.42}
export const COPE=.055,LOW=2.3,HIGH=2.2
// the walls on the plan: x from, z from, x to, z to. First those in the grass
export const GRASS=[
  [-HALF,-.12,.90,.12],[.66,-2.85,.90,.12],[-1.05,-2.85,.90,-2.61],[-1.05,-2.85,-.81,.12],
  [-1.05,-4.44,HALF,-4.20],[-1.05,-5.80,-.81,-4.20],[-1.05,-5.80,HALF,-5.56],
  [-HALF,-7.34,HALF,-7.10]]
// and those on the marble. A hair inside the joints, so that no corner of a tile is buried in one
export const CEIL=[[-HALF,-10.636,.956,-10.404],[-HALF,-12.436,HALF,-12.204]]
export const within=(list,x,z,e=0)=>list.some(([a,b,c,d])=>x>a-e&&x<c+e&&z>b-e&&z<d+e)
// openings: z from, z to, sill, head. The sun comes in on the left.
export const LEFT=[[2.9,.75,.93,4.2],[-1.75,-3.95,.70,4.2],[-4.85,-6.65,.80,4.2],[-7.9,-9.9,.90,4.1],[-12.9,-16.2,1.16,4.44]]
export const RIGHT=[[-.45,-2.75,.92,4.0],[-7.8,-9.9,1.10,2.96],[-10.90,-11.95,1.30,4.20],[-12.9,-15.2,2.40,3.96]]
// what is left out of the ceiling, by tile: first across, first along, how many across, how many along. Glazed.
export const LIGHTS=[[1,14,6,8]]
export const lightAt=([i,j,a,b])=>[-HALF+i*TILE,-HALF+(i+a)*TILE,BACK-(j+b)*TILE,BACK-j*TILE]
// x, y, z, radius
export const EYES=[[-1.05,1.60,1.45,.31],[-.08,2.98,-1.45,.42],[-1.72,1.46,-.80,.27],[.75,2.92,-5.0,.38],[1.25,1.75,-9.0,.33],[-1.25,3.10,-14.2,.56],
  // they lean over the walls where it stops, and stand under the place where it stops again
  [1.80,3.52,-5.02,.26],[-.30,3.45,-4.92,.23],[.55,3.66,-7.95,.30],[-.35,3.60,-7.85,.22],[-.48,3.48,-.95,.25],[-.55,1.90,-11.35,.28],[1.15,1.62,-11.75,.22]]
// and the one outside, over the glass
export const BIG=[0,10.05,-6.8,4.0]

// Somebody has been walking in here for a long time: in at the opening, round, and back again.
const WAYS=[[0,4],[.25,3.1],[1.3,1.35],[1.65,.3],[1.65,-2.9],[1.15,-3.52],[-1.15,-3.52],[-1.70,-4.15],[-1.72,-5.85],[-1.2,-6.45],[1.72,-6.45]],SIDE=[[-1.2,-3.5],[-1.72,-2.8],[-1.72,-1.45]]
const along=(l,x,z)=>{let m=9;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],u=l[i][0]-a,v=l[i][1]-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));m=Math.min(m,Math.hypot(x-a-u*t,z-b-v*t))}return m}
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// two places among the walls have no way into them at all
export const shut=(x,z)=>x>-.81&&(z>-2.61&&z<-.12&&x<.66||z<-4.44&&z>-5.56)
// 1 where nobody has set foot, 0 where nothing is left standing
export function standing(x,z){
  if(z<GRASS[7][1]||shut(x,z))return 1
  const w=.05*Math.sin(z*2.1+x)+.04*Math.sin(x*3.7-z*1.3)
  // where it stops they have stood about
  const stood=Math.min(Math.hypot(x-1.72,(z+6.45)*1.1),Math.hypot(x+1.72,z+1.65)+.12)
  return smooth(Math.min(along(WAYS,x,z)+w,along(SIDE,x,z)+w+.05,stood-.20),.17,.50)
}

function* laying(){
  const p=new Plan(9,{
    width:HALF*2,height:TOP,front:FRONT,back:BACK,nearFloor:0,eyeHeight:1.55,share:.5,threshold:0,doorWidth:DOOR.w,doorHeight:DOOR.h,
    camera:{eye:[-.10,1.55,3.40],target:[.72,1.86,-3],fov:62,tall:{eye:[.35,1.55,3.5],target:[1.05,2.0,-3]}},
    sun:[-.80,.50,.50],sunRGB:[10.2,8.3,5.7],sky:[1,1.1,1.4],
    dome:{up:[.55,.94,1.86],side:[1.70,1.84,2.05],down:[2.62,2.54,2.48],glow:[2.2,1.6,1.0],power:6},
    air:[.80,.87,.92],fog:.0014,scatter:0,exposure:1.42,baseline:0,grain:.008,vignette:.26,bloom:.6,env:.8,ppm:14,
    tint:[1.0,1.0,1.0],heavens:{sun:[4.9,4.2,3.2],up:[.24,.40,.80],side:[.60,.64,.74],gain:[9.5,9.5,9.5],lid:[-7,-7,.24],house:[0,(FRONT+BACK)/2,3.4,(BACK-FRONT)/2],wind:[1.4,.3],from:[300,900]}
  })
  p.material('lime',0xddd6c4,'plain',.86)
  p.material('cobalt',0x2145a8,'plain',.82)
  p.material('ochre',0xd9a02c,'plain',.62)
  p.material('white',0xe4e0d6,'plain',.16)
  p.material('black',0x1b1b1e,'plain',.15)
  p.material('steel',0x1d2433,'plain',.42,.0)
  p.material('casing',0x7c1a1c,'plain',.34)
  p.material('soil',0x4a3626,'plain',.95)
  p.material('outside',0xa89a80,'plain',.9)
  const ALL=[...EYES,BIG]
  ALL.forEach((_,i)=>p.material('eye'+i,0xd9d0c6,'plain',.1))
  const m=p.mason=new Mason(),S=.15
  // lines a wall is cut along: evenly, and at every edge something has
  const lines=(a,b,at)=>{const s=[a,b,...at].sort((x,y)=>x-y).filter((v,i,l)=>!i||v-l[i-1]>1e-6),o=[s[0]];for(let i=1;i<s.length;i++)o.push(...steps(s[i-1],s[i],S).slice(1));return o}
  // a wall with holes in it: P(u,v) a place, holes as [u0,u1,v0,v1]
  const pierced=(mat,us,vs,holes,P,normal,uv)=>{
    const U=[us[0],us.at(-1),...holes.flatMap(h=>[h[0],h[1]])].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-6),V=[vs[0],vs.at(-1),...holes.flatMap(h=>[h[2],h[3]])].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-6),cut=(l,a,b)=>l.filter(x=>x>a-1e-6&&x<b+1e-6)
    for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){const a=(U[i]+U[i-1])/2,b=(V[j]+V[j-1])/2;if(holes.some(h=>a>h[0]&&a<h[1]&&b>h[2]&&b<h[3]))continue;m.patch(mat,cut(us,U[i-1],U[i]),cut(vs,V[j-1],V[j]),P,{normal:()=>normal,uv:uv||((u,v)=>[u,v])})}
  }

  yield
  // --- the ground
  const beside=(l,a,b)=>l.flatMap(r=>[r[a]-.006,r[a]+.006,r[b]-.006,r[b]+.006]).filter(v=>Math.abs(v)<HALF||a%2)
  m.patch('soil',lines(-HALF,HALF,beside(GRASS,0,2)),lines(FRONT,BACK,beside(GRASS,1,3)),(x,z)=>[x,0,z],{normal:()=>[0,1,0],uv:(x,z)=>[x,z]})

  yield
  // --- the floor overhead: black and white marble, bedded in the roof
  const open=(i,j)=>LIGHTS.some(([a,b,c,d])=>i>=a&&i<a+c&&j>=b&&j<b+d),NX=Math.round(2*HALF/TILE),NZ=Math.round((BACK-FRONT)/TILE)
  for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++){
    if(open(i,j))continue
    const x=-HALF+i*TILE,z=BACK-(j+1)*TILE
    m.patch((i+j)%2?'black':'white',steps(x,x+TILE,.12),steps(z,z+TILE,.12),(a,b)=>[a,TOP,b],{normal:()=>[0,-1,0],uv:(a,b)=>[a+HALF,BACK-b]})
    m.patch('outside',[x,x+TILE],[z,z+TILE],(a,b)=>[a,TOP+.30,b],{normal:()=>[0,1,0]})
  }
  // seen from above: a parapet round a flat roof
  {const a=HALF+DEEP,b=FRONT-DEEP,c=BACK+DEEP,y=TOP+.42,flat=(x0,x1,z0,z1)=>m.patch('ochre',steps(x0,x1,.6),steps(z0,z1,.6),(x,z)=>[x,y,z],{normal:()=>[0,1,0],uv:(x,z)=>[x,z]})
    flat(-a,-HALF,b,c);flat(HALF,a,b,c);flat(-HALF,HALF,b,FRONT);flat(-HALF,HALF,BACK,c)
    for(const s of [-1,1])m.patch('outside',steps(FRONT,BACK,.6),[TOP+.30,y],(z,q)=>[s*HALF,q,z],{normal:()=>[-s,0,0]})
    for(const [z,n] of [[FRONT,1],[BACK,-1]])m.patch('outside',steps(-HALF,HALF,.6),[TOP+.30,y],(x,q)=>[x,q,z],{normal:()=>[0,0,n]})
    m.patch('outside',steps(-a,a,.8),steps(b,c,.8),(x,z)=>[x,-.4,z],{normal:()=>[0,-1,0]})}
  for(const l of LIGHTS){
    const [x0,x1,z0,z1]=lightAt(l),y=TOP,o={step:.1},r=.03
    m.flat('steel',[x0,y,z0],[0,.30,0],[0,0,z1-z0],o);m.flat('steel',[x1,y,z1],[0,.30,0],[0,0,z0-z1],o);m.flat('steel',[x1,y,z0],[0,.30,0],[x0-x1,0,0],o);m.flat('steel',[x0,y,z1],[0,.30,0],[x1-x0,0,0],o)
    // a flat rim level with the stone, and two beams under the glass
    for(const [a,b,c,d] of [[x0,x0+r,z0,z1],[x1-r,x1,z0,z1],[x0+r,x1-r,z0,z0+r],[x0+r,x1-r,z1-r,z1]])m.block('steel',[(a+b)/2,y+.012,(c+d)/2],[b-a,.024,d-c],{step:.2})
    for(const k of [1,2])m.block('steel',[(x0+x1)/2,y+.10,z0+(z1-z0)*k/3],[x1-x0-.01,.16,.042],{step:.15})
  }

  yield
  // --- the two long walls, with their windows
  for(const [s,wins] of [[-1,LEFT],[1,RIGHT]]){
    yield
    // cut round the blue walls: a corner buried in one is black, and would bleed out over the plaster
    const X=s*HALF,O=s*(HALF+DEEP),zs=lines(FRONT,BACK,[...wins.flatMap(w=>[w[0],w[1]]),...[...GRASS,...CEIL].filter(r=>s<0?r[0]===-HALF:r[2]===HALF).flatMap(r=>[r[1]-.036,r[3]+.036])]),ys=lines(0,TOP,[...wins.flatMap(w=>[w[2],w[3]]),LOW+COPE+.008,TOP-HIGH-COPE-.008]),holes=wins.map(w=>[w[1],w[0],w[2],w[3]])
    pierced('lime',zs,ys,holes,(z,y)=>[X,y,z],[-s,0,0]);pierced('outside',[FRONT-DEEP,...zs.slice(1,-1),BACK+DEEP],[-.4,...ys,TOP+.42],holes,(z,y)=>[O,y,z],[s,0,0])
    for(const [z1,z0,a,b] of wins){
      const xs=steps(X,O,.085),zz=steps(z0,z1,S),yy=steps(a,b,S)
      for(const [z,n] of [[z0,1],[z1,-1]])m.patch('lime',xs,yy,(x,y)=>[x,y,z],{normal:()=>[0,0,n],uv:(x,y)=>[x+z,y]})
      m.patch('lime',xs,zz,(x,z)=>[x,b,z],{normal:()=>[0,-1,0],uv:(x,z)=>[x,z]});m.patch('lime',xs,zz,(x,z)=>[x,a,z],{normal:()=>[0,1,0],uv:(x,z)=>[x,z]})
      // the board one leans on, with a rounded nose
      const nose=[[-.24,.0],[-.24,.045],[.045,.045],...ovolo([.045,.045],[.062,.026],4),[.062,.018],...ovolo([.062,.018],[.052,.0],3),[-.24,0]].reverse()
      m.line('ochre',nose,[X,a,s>0?z0-.05:z1+.05],[X,a,s>0?z1+.05:z0-.05],[-s,0,0],[0,1,0],{step:.12})
      for(const z of [z0-.05,z1+.05])m.flat('ochre',z<z0?[s>0?X-.055:X+.055,a+.002,z]:[X,a+.002,z],z<z0?[s*.055,0,0].map(v=>v):[-s*.055,0,0],[0,.041,0],{step:.1})
      // steel, set back in the reveal
      const x=X+s*.21,bar=(w,d,q,r)=>m.bar('steel',[[-d/2,-w/2],[d/2,-w/2],[d/2,w/2],[-d/2,w/2]],q,r,[1,0,0],{step:.2}),mid=(z0+z1)/2
      bar(.05,.07,[x,a+.045,z0+.025],[x,b,z0+.025]);bar(.05,.07,[x,a+.045,z1-.025],[x,b,z1-.025]);bar(.05,.07,[x,b-.025,z0],[x,b-.025,z1]);bar(.05,.07,[x,a+.07,z0],[x,a+.07,z1])
      const n=Math.max(2,Math.round((z1-z0)/1.0));for(let k=1;k<n;k++){const z=z0+(z1-z0)*k/n;bar(.034,.05,[x,a+.09,z],[x,b-.05,z])}
      if(b-a>2.2){const y=a+(b-a)*.70;bar(.034,.05,[x,y,z0+.05],[x,y,z1-.05])}
    }
    // where a skirting would be if this were the floor, there is one
    const board=[[0,0],[.022,0],[.022,.205],...cyma([.022,.205],[.006,.262],6),[0,.268]].map(([a,b])=>[a,-b]).reverse()
    const bits=[BACK,...CEIL.filter(r=>s<0?r[0]===-HALF:r[2]===HALF).flatMap(r=>[r[3],r[1]]),FRONT]
    for(let i=0;i<bits.length;i+=2){const a=bits[i],b=bits[i+1];m.wrap('cobalt',board,s>0?[[X,a],[X,b]]:[[X,b],[X,a]],TOP,{turn:1,step:S})}
  }

  yield
  // --- what stands in the way, and what hangs in it. Only the faces that can be seen are laid, corner to corner
  const masonry=(list,up,h)=>{
    const uniq=l=>[...new Set(l.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b),U=uniq(list.flatMap(r=>[r[0],r[2]])),V=uniq(list.flatMap(r=>[r[1],r[3]]))
    const solid=(i,j)=>i>=0&&j>=0&&i<U.length-1&&j<V.length-1&&within(list,(U[i]+U[i+1])/2,(V[j]+V[j+1])/2),Y=y=>up?y:TOP-y,ys=steps(0,h,.12),r=.018,w=.028,edges=new Map()
    const key=(a,b)=>a+','+b,edge=(a,b)=>{const k=key(...a);if(edges.has(k))throw Error('Walls touch at a corner only, at '+k);edges.set(k,b)}
    for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++)if(solid(i,j)){
      const a=U[i],b=U[i+1],c=V[j],d=V[j+1]
      m.patch('ochre',steps(a,b,.12),steps(c,d,.12),(x,z)=>[x,Y(h+COPE),z],{normal:()=>[0,up?1:-1,0],uv:(x,z)=>[x,z]})
      const side=(x,n)=>{if(Math.abs(x)<HALF)m.patch('cobalt',steps(c,d,.12),ys,(z,y)=>[x,Y(y),z],{normal:()=>[n,0,0],uv:(z,y)=>[z+x,y]})},face=(z,n)=>m.patch('cobalt',steps(a,b,.12),ys,(x,y)=>[x,Y(y),z],{normal:()=>[0,0,n],uv:(x,y)=>[x+z*.7,y]})
      if(!solid(i+1,j)){side(b,1);edge([b,c],[b,d])}
      if(!solid(i-1,j)){side(a,-1);edge([a,d],[a,c])}
      if(!solid(i,j+1)){face(d,1);edge([b,d],[a,d])}
      if(!solid(i,j-1)){face(c,-1);edge([a,c],[b,c])}
    }
    // a coping of ochre tile, a thumb wider than the wall, carried round every corner
    const cope=[[0,0],[w,0],[w,COPE-r],...range(5).map(t=>[w-r+r*Math.cos(t*Math.PI/2),COPE-r+r*Math.sin(t*Math.PI/2)]).slice(1),[0,COPE]],line=up?cope:cope.map(([a,b])=>[a,-b]).reverse()
    while(edges.size){
      const [first]=edges.keys(),pts=[first.split(',').map(Number)];let k=first
      do{const q=edges.get(k);edges.delete(k);k=key(...q);if(k!==first)pts.push(q)}while(k!==first)
      const n=pts.length,turns=pts.filter((q,i)=>{const a=pts[(i+n-1)%n],b=pts[(i+1)%n];return Math.abs((q[0]-a[0])*(b[1]-q[1])-(q[1]-a[1])*(b[0]-q[0]))>1e-9})
      m.wrap('ochre',line,turns,Y(h),{turn:1,step:.12,closed:true})
    }
  }
  masonry(GRASS,true,LOW);yield;masonry(CEIL,false,HIGH)

  yield
  // --- the two ends
  const dw=DOOR.w/2,arch=[[0,0],[.036,0],[.036,.058],[.048,.064],[.048,.112],...ovolo([.048,.112],[.072,.146],5),[.072,.165],[0,.17]]
  const end=(z,n,hole)=>{
    const xs=lines(-HALF,HALF,[-dw,dw]),ys=lines(0,TOP,[hole[0],hole[1]])
    pierced('lime',xs,ys,[[-dw,dw,...hole]],(x,y)=>[x,y,z],[0,0,n]);pierced('outside',[-HALF-DEEP,...xs,HALF+DEEP],[-.4,...ys,TOP+.42],[[-dw,dw,...hole]],(x,y)=>[x,y,z-n*DEEP],[0,0,-n])
  }
  end(BACK,-1,[0,DOOR.h]);end(FRONT,1,[0,DOOR.h])
  const board=[[0,0],[.022,0],[.022,.205],...cyma([.022,.205],[.006,.262],6),[0,.268]].map(([a,b])=>[a,-b]).reverse()
  m.wrap('cobalt',board,[[-HALF,BACK],[HALF,BACK]],TOP,{turn:1,step:S})
  m.wrap('cobalt',board,[[HALF,FRONT],[-HALF,FRONT]],TOP,{turn:1,step:S})
  // the way one came in by: an ordinary door in an ordinary place
  const N=[0,0,-1]
  for(const s of [-1,1])m.line('casing',arch,[s*dw,0,BACK],[s*dw,DOOR.h,BACK],N,[s,0,0],{step:.15})
  m.line('casing',arch,[-dw-.17,DOOR.h,BACK],[dw+.17,DOOR.h,BACK],N,[0,1,0],{step:.15})
  for(const s of [-1,1])m.patch('casing',range(2),range(16),(t,y)=>[s*dw,y*DOOR.h,BACK+DEEP*t],{normal:()=>[-s,0,0]})
  m.patch('casing',range(2),range(8),(t,x)=>[(x*2-1)*dw,DOOR.h,BACK+DEEP*t],{normal:()=>[0,-1,0]});m.patch('casing',range(8),range(12),(x,y)=>[(x*2-1)*dw,y*DOOR.h,BACK+.12],{normal:()=>N})
  m.patch('casing',range(8),range(3),(x,t)=>[(x*2-1)*dw,.006,BACK-.02+.16*t],{normal:()=>[0,1,0]})
  // and the way out: the same door again, on the grass, as doors are
  const spare={mason:new Mason(),front:FRONT,back:BACK,material:(...a)=>p.material(...a)}
  doorPair(spare,{wall:'casing',z:FRONT,width:DOOR.w,height:DOOR.h,rails:[[.004,.20],[.93,.13],[DOOR.h-.14,.13]],hex:0xb3171d,bronze:0xb08a4c,ends:[[FRONT,1]]})
  const M=spare.mason;p.hang=spare.hang
  for(const s of [-1,1])M.line('casing',arch,[s*dw,0,FRONT],[s*dw,DOOR.h,FRONT],[0,0,1],[s,0,0],{step:.15})
  M.line('casing',arch,[-dw-.17,DOOR.h,FRONT],[dw+.17,DOOR.h,FRONT],[0,0,1],[0,1,0],{step:.15})
  for(const s of [-1,1])M.patch('casing',range(2),range(16),(t,y)=>[s*dw,y*DOOR.h,FRONT-.12-(DEEP-.12)*t],{normal:()=>[-s,0,0]})
  M.patch('casing',range(2),range(8),(t,x)=>[(x*2-1)*dw,DOOR.h,FRONT-.12-(DEEP-.12)*t],{normal:()=>[0,-1,0]});M.patch('casing',range(2),range(8),(t,x)=>[(x*2-1)*dw,0,FRONT-.12-(DEEP-.12)*t],{normal:()=>[0,1,0]})
  for(const [name,q] of Object.entries(M.parts)){
    const P=m.part(name),k=P.p.length/3
    for(let i=0;i<q.p.length;i+=3){P.p.push(q.p[i],q.p[i+1],q.p[i+2]);P.n.push(q.n[i],q.n[i+1],q.n[i+2])}
    P.uv.push(...q.uv)
    for(let i=0;i<q.i.length;i+=3){const t=[q.i[i],q.i[i+1],q.i[i+2]]
      // nothing behind it but the open air
      if(name==='casing'&&t.every(j=>Math.abs(q.p[3*j+2]-(FRONT-.12))<1e-6&&Math.abs(q.n[3*j+2])>.9))continue
      P.i.push(k+t[0],k+t[1],k+t[2])}
  }
  for(const g of ['gripL','gripR'])p.materials[g].rough=.24

  yield
  // --- the eyes: round things in the light. Each keeps, for every way a part of it can face, what light it gets
  ALL.forEach(([x,y,z,r],i)=>m.patch('eye'+i,range(48),range(24),(a,b)=>{const t=b*Math.PI,f=a*2*Math.PI,s=Math.sin(t);return [x+r*s*Math.cos(f),y+r*Math.cos(t),z+r*s*Math.sin(f)]},{normal:(a,b)=>{const t=b*Math.PI,f=a*2*Math.PI,s=Math.sin(t);return [s*Math.cos(f),Math.cos(t),s*Math.sin(f)]},uv:(a,b)=>[a,b]}))
  p.hollow=EYES.map((_,i)=>'eye'+i)
  // what one runs into, on the grass and overhead
  const round=([x,,z,r],k=.86)=>[x-r*k,z-r*k,x+r*k,z+r*k]
  const thick=([a,b,c,d])=>[a-.03,b-.03,c+.03,d+.03]
  p.below=[...GRASS.map(thick),...EYES.filter(e=>e[1]-e[3]<1.95).map(e=>round(e))]
  p.above=[...CEIL.map(thick),...EYES.filter(e=>e[1]+e[3]>TOP-1.95).map(e=>round(e))]
  p.obstacles=p.below
  p.exit={door:'leafL',trim:'casing',frame:.03}
  p.finish()
  // Narrow places need the air measured closer; and what is measured inside a wall is not worth having
  p.grid=[18,12,64];p.buried=[...GRASS.map(([a,b,c,d])=>[a,0,b,c,LOW+COPE,d]),...CEIL.map(([a,b,c,d])=>[a,TOP-HIGH-COPE,b,c,TOP,d])]
  return p
}
export function weirdRoom(){const g=laying();for(;;){const r=g.next();if(r.done)return r.value}}
// the same, in short turns
export async function weirdRoomSlowly(){const g=laying(),turn=turns();for(;;){const r=g.next();if(r.done)return r.value;await turn()}}
// Grass, for the bake only: enough of it to shade the foot of the walls and turn the light green.
// Four numbers for the leaf, then nine to a triangle.
export function veil(){
  const r=random(909),o=[.115,.205,.048,.42]
  for(let n=0;n<52000;n++){
    const x=-HALF+.03+(2*HALF-.06)*r(),z=FRONT+.03+(BACK-FRONT-.06)*r();if(within(GRASS,x,z,.01))continue
    const k=standing(x,z);if(r()>.25+.8*k)continue
    const h=(.16+.60*k)*(.65+.6*r()),a=r()*6.283,b=r()*6.283,w=.0055,l=h*(.15+.4*r()),ex=Math.cos(a)*w,ez=Math.sin(a)*w,lx=Math.cos(b)*l,lz=Math.sin(b)*l
    const cx=Math.max(-HALF+.005,Math.min(HALF-.005,x+lx)),cz=z+lz
    o.push(x-ex,0,z-ez,x+ex,0,z+ez,(x+cx)/2+ex*.8-lx*.2,h*.62,(z+cz)/2+ez*.8-lz*.2, x+ex*.6-lx*.0+lx*.3,h*.62,z+ez*.6+lz*.3,x-ex*.6+lx*.3,h*.62,z-ez*.6+lz*.3,cx,h,cz)
  }
  return new Float32Array(o)
}
