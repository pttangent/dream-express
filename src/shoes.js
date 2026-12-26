import * as T from 'three'
import {objects} from './objects.js'
import {RACK} from './pitPhysics.js'

// Two long racks, one beside each door, the way such places have them. By the door one comes in at
// there are two pairs of shoes. Nobody has written on them whose they are.
const WALL=-2.32

function rack(batch,[z0,z1]){
  const {depth:d,y0,y1}=RACK,len=z1-z0,mid=(z0+z1)/2,x=WALL+d/2,wood=0xe9c08b,edge=0xffdca4,t=.022,n=5
  batch.box(0xc99a68,WALL+.012,(y0+y1)/2,mid,.016,y1-y0-.02,len-.02,0,'paint')
  for(const [y,w] of [[y0+t/2,d],[y1-t/2,d+.012]])batch.box(wood,WALL+w/2,y,mid,w,t,len+(y>.7?.03:0),.008,'polish')
  for(let i=0;i<=n;i++)batch.box(i%n?edge:wood,x-.004,(y0+y1)/2,z0+.011+(len-.022)*i/n,d-.01,y1-y0-t*2,t*.82,.006,'polish')
  // a coloured dot over each place, for whoever cannot read numbers yet
  for(let i=0;i<n;i++)batch.cyl([0xd9434c,0xf4b730,0x4fa06c,0x3f7fc4,0xa574bf][i],WALL+d+.013,y1-t/2,z0+len*(i+.5)/n,.0085,.0085,.006,'polish',[0,0,Math.PI/2],18)
}

// Sixteen centimetres long. Lofted from heel to toe; +x is where the toes point.
const LENGTH=.158
const lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const half=(u,s)=>{ // width of the sole at u, bent a little inwards like a foot
  const round=Math.pow(Math.max(0,1-Math.pow(Math.abs(2*u-1),3.1)),.5)
  return round*lerp(.0245,.0305,ease(clamp((u-.15)/.6,0,1)))*(1-.09*Math.exp(-(((u-.42)/.16)**2))*(s>0?1:.2))
}
const bend=u=>.0055*Math.sin(u*Math.PI*.9)
function loft(rows,close=true){
  const m=rows[0].length,pos=[],idx=[]
  for(const r of rows)for(const p of r)pos.push(...p)
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<m-(close?0:1);i++){
    const a=j*m+i,b=j*m+(i+1)%m
    idx.push(a,b,b+m,a,b+m,a+m)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function shoe(batch,left,colour,dark){
  const f=left?1:-1,ring=(grow,y,n=44)=>Array.from({length:n},(_,i)=>{
    const a=i/n*Math.PI*2,u=clamp(.5+.5*Math.cos(a),.0005,.9995),s=Math.sin(a)>=0?1:-1
    const w=half(u,s*f)+grow*(.4+.6*Math.abs(Math.sin(a)))
    return [(u-.5)*(LENGTH+2*grow),y+(u>.72?.006*((u-.72)/.28)**2:0),s*w+f*bend(u)]
  })
  const cap=(r,down)=>{const c=[r.reduce((s,p)=>s+p[0],0)/r.length,r[0][1],r.reduce((s,p)=>s+p[2],0)/r.length];return down?[r.map(()=>c),r]:[r,r.map(()=>c)]}
  // sole: a pale rubber cup with a line round it
  batch.solid(loft([...cap(ring(-.002,0),true),ring(.0012,.0016),ring(.0022,.010),ring(.0018,.0185),ring(-.0012,.0205),ring(-.004,.0206)]),0xf7efe0,[0,0,0],[0,0,0],'polish')
  batch.solid(loft([ring(.0022,.0118),ring(.0030,.0132),ring(.0022,.0146)]),colour,[0,0,0],[0,0,0],'polish')
  // upper: arches across, low over the toes, rising to the collar and staying open behind it
  const rows=[],N=30,M=20
  const height=u=>u>.60?lerp(.0555,.0330,ease((u-.60)/.27))*Math.pow(Math.max(0,1-Math.pow(clamp((u-.84)/.16,0,1),2.6)),.5):lerp(.056,.0555,u/.6)
  const gape=u=>u<.56?Math.pow(clamp(1-((u-.27)/.285)**2,0,1),.5):0     // half width of the mouth
  for(let j=0;j<=N;j++){
    const u=lerp(.004,.996,j/N),h=height(u),row=[]
    for(let i=0;i<=M;i++){
      const s=i/M*2-1,w=half(u,s*f)-.0012,open=gape(u),a=Math.abs(s)
      // the side goes up and leans in; where the shoe is open the arch stops at the collar
      const top=open>0?lerp(1,.62,open):1,q=a<1?1-a:0,ang=Math.min(1,q)*Math.PI/2*top
      const y=.0185+(h-.0185)*Math.pow(Math.sin(ang/top*(open>0?1:1)),.72),z=Math.sign(s||1)*w*Math.pow(Math.cos(ang),.62)
      row.push([(u-.5)*LENGTH,y,z*(1-.10*(y-.0185)/.04)+f*bend(u)])
    }
    rows.push(row)
  }
  const flip=loft(rows.map(r=>[...r].reverse()),false);batch.solid(flip,colour,[0,0,0],[0,0,0],'cloth')
  // the dark of the inside, and a padded collar round it
  const mouth=(k,y)=>Array.from({length:30},(_,i)=>{const a=i/30*Math.PI*2,u=.27+.232*Math.cos(a);return [(u-.5)*LENGTH,y+.004*Math.cos(a)*-1,Math.sin(a)*.0195*k+f*bend(u)]})
  batch.solid(loft(cap(mouth(1.02,.0552),false)),0x2b2126,[0,0,0],[0,0,0],'cloth')
  const collar=mouth(1.08,.0553);collar.push(collar[0]);batch.wire(dark,collar,.0040,'cloth',60,8)
  // two straps, each with its square of hook tape, and a rubber toe
  for(const [u,h] of [[.60,.0560],[.735,.0470]]){
    const w=half(u,1),arc=[];for(let i=0;i<=12;i++){const a=lerp(-1,1,i/12),c=Math.cos(a*Math.PI/2);arc.push([(u-.5)*LENGTH,.021+(h-.0185)*Math.pow(Math.max(c,0),.6),a*(w+.0004)*(1-.05*c)+f*bend(u)])}
    const strap=[arc.map(([a,b,c])=>[a-.0078,b,c]),arc.map(([a,b,c])=>[a-.0066,b+.0024,c*1.03]),arc.map(([a,b,c])=>[a+.0066,b+.0022,c*1.03]),arc.map(([a,b,c])=>[a+.0078,b-.0006,c])]
    batch.solid(loft(strap.map(r=>[...r]),false),0xfff4e2,[0,0,0],[0,0,0],'cloth')
  }
  batch.solid(new T.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2),0xf7efe0,[LENGTH*.405,.0165,f*bend(.9)],[0,0,0],'polish',[.0165,.0118,.0225])
}
function pair(root,name,colour,dark,z){
  const o=new T.Group();o.name=name;o.position.set(WALL+.149,RACK.y1,z);root.add(o)
  const b=objects(o,name)
  // toes to the room, set down neatly, though not with a ruler
  b.at([.004,0,-.044],-.30,1.18,()=>shoe(b,true,colour,dark))
  b.at([-.003,0,.046],-.37,1.18,()=>shoe(b,false,colour,dark))
  b.finish();return o
}
export function shoes(root){
  const batch=objects(root,'Shoe racks')
  for(const span of RACK.spans)rack(batch,span)
  batch.finish()
  return {red:pair(root,'red shoes',0xe2343c,0xa3222e,.76),blue:pair(root,'blue shoes',0x3f8ae0,0x2560a8,.99)}
}
