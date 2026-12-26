import * as T from 'three'
import {objects} from './objects.js'
import {random} from './plan.js'
// What was dry this morning. Every piece is one cloth, cut flat and then folded along its creases, so that it can come
// undone the way it was done: out of the basket one after the other, open in the air, and in a heap wherever it comes down.
const {clamp,lerp,smoothstep}=T.MathUtils,PI=Math.PI,THICK=.0017
// rows from the hem up: [y, half as wide, middle]; gap: up to where there are two legs; side, body: where it is folded, and how round
const shirt=(w,l)=>({rows:[[-l/2,w*.36],[-l/2+.022,w*.36],[l*.16,w*.355],[l*.162,w*.485],[l*.40,w*.5],[l*.44,w*.30],[l/2,w*.17]],neck:.055,side:[[w/6,.0045],[-w/6,.0090]],body:[[0,.0190]]})
const trousers=(w,l)=>({rows:[[-l/2,w*.46],[-l/2+.02,w*.46],[l*.16,w*.52],[l*.42,w*.42],[l*.425,w*.42],[l/2,w*.42]],gap:l*.16,side:[[0,.0060]],body:[[0,.0125],[-l/4,.0260]]})
const towel=(w,l)=>({rows:[[-l/2,w/2],[-l/2+.05,w/2],[-l/2+.052,w/2],[-l/2+.075,w/2],[-l/2+.077,w/2],[l/2,w/2]],side:[[0,.0060]],body:[[0,.0130]]})
const sock=()=>({rows:[[-.085,.022,.034],[-.074,.035,.028],[-.050,.040,.016],[-.030,.036,.004],[-.005,.031,0],[.060,.031,0],[.062,.032,0],[.085,.032,0]],side:[],body:[]})
const KINDS={shirt,trousers,towel,sock}

function cloth(parent,name,{kind,size,color,trim,band},seed){
  const cut=KINDS[kind](...size||[]),r=random(seed),R=cut.rows,ys=[],step=kind==='sock'?.012:.026,g=new T.Group();g.name=name;parent.add(g)
  for(let i=0;i<R.length-1;i++){const a=R[i][0],b=R[i+1][0],n=Math.max(1,Math.round((b-a)/step));for(let k=0;k<n;k++)ys.push(a+(b-a)*k/n)}ys.push(R.at(-1)[0])
  // where the colour changes there is a row on either side of the seam
  const seams=[...(band||[]),...(kind==='sock'?[]:[R[0][0]+.013])];for(const v of seams)ys.push(v-.0004,v+.0004);ys.sort((a,b)=>a-b)
  const us=[];{const n=kind==='sock'?5:11;for(let i=0;i<=n;i++)us.push(-1+i/n);us.push(...us.map(v=>-v).reverse())}
  const at=y=>{let i=0;while(i<R.length-2&&y>R[i+1][0])i++;const k=clamp((y-R[i][0])/(R[i+1][0]-R[i][0]),0,1);return [lerp(R[i][1],R[i+1][1],k),lerp(R[i][2]||0,R[i+1][2]||0,k)]}
  // the cut: x, y and how thick, for one sheet and for the one behind it; they meet all round the edge
  const W=us.length,H=ys.length,half=W/2,flat=[],col=[],idx=[],main=new T.Color(color),edge=new T.Color(trim??color),c=new T.Color()
  for(const s of [1,-1])ys.forEach((y,j)=>us.forEach((u,i)=>{
    const [w,m]=at(y),legs=cut.gap!==undefined&&y<cut.gap-.001,slit=legs?.006+.030*clamp((cut.gap-y)/.5,0,1):0,x=m+Math.sign(i<half?-1:1)*(slit+Math.abs(u)*(w-slit)),top=j===H-1,rim=j===0||top||i===0||i===W-1||legs&&(i===half-1||i===half)
    flat.push(x,y-(cut.neck&&y>R.at(-2)[0]-.001?cut.neck*Math.exp(-((x/(R.at(-1)[1]*.8))**2))*clamp((y-R.at(-3)[0])/(R.at(-1)[0]-R.at(-3)[0]),0,1):0),rim?0:s*THICK)
    const hem=y<R[0][0]+(kind==='sock'?-1:.013)||kind==='shirt'&&top||kind==='trousers'&&y>R.at(-2)[0]-.001||kind==='sock'&&(y>R.at(-2)[0]-.001||y<-.06),strip=band&&y>band[0]&&y<band[1];c.copy(hem||strip?edge:main);col.push(c.r,c.g,c.b)}))
  for(let q=0;q<2;q++)for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){if(i===half-1&&cut.gap!==undefined&&ys[j]<cut.gap-.001)continue;const a=q*W*H+j*W+i,b=a+1,d=a+W,e=d+1;q?idx.push(a,b,d,b,e,d):idx.push(a,d,b,b,d,e)}
  // handed over in the way everything else in this room is, so that it is made of the same cotton
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(flat,3));G.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(flat.length).fill(.5),3));G.setIndex(idx)
  const o=objects(g,name);o.solid(G,color,[0,0,0],[0,0,0],'cotton');o.finish();const mesh=g.children[0],P=mesh.geometry.attributes.position,n=P.count
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));P.setUsage(T.DynamicDrawUsage);mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),.8)
  // a bend at x=k of what lies beyond it, by a turn t, as cloth of its own thickness bends
  const bend=(v,z,k,rho,t,dir)=>{const d=(v-k)*dir;if(d<=0||t<1e-4)return [v,z];const a=Math.min(d/rho,t),rest=Math.max(0,d-rho*t);return [k+dir*((rho-z)*Math.sin(a)+rest*Math.cos(a)),rho-(rho-z)*Math.cos(a)+rest*Math.sin(a)]}
  const folded={s:cut.side.map(()=>PI),b:cut.body.map(()=>PI),wave:0,heap:0,air:0},air={s:cut.side.map(()=>.35+.5*r()),b:cut.body.map(()=>.25+.6*r()),wave:1,heap:0,air:1}
  const one=Math.floor(r()*2),down={s:cut.side.map((_,i)=>i===one%cut.side.length?PI*(.93+.05*r()):0),b:cut.body.map((_,i)=>i===0&&r()<.45?PI*.96:0),wave:0,heap:1,air:0},f=Array.from({length:8},()=>r()*6.28),turn=.5+r()*.9
  let high=0
  function shape(A,B,k,t){
    const S=A.s.map((v,i)=>lerp(v,B.s[i],clamp(k*1.7-.55,0,1))),Bo=A.b.map((v,i)=>lerp(v,B.b[i],clamp(k*1.6-.25*(A.b.length-1-i),0,1))),wave=lerp(A.wave,B.wave,k),heap=lerp(A.heap,B.heap,k),fly=lerp(A.air,B.air,k),small=kind==='sock'?.35:1;let mx=0,my=0,low=9,mz=0;high=-9
    for(let i=0;i<n;i++){
      let x=flat[3*i],y=flat[3*i+1],z=flat[3*i+2]
      z+=small*wave*(.020*Math.sin(x*9+y*5+t*1.1+f[0])+.013*Math.sin(y*15-x*7-t*1.6+f[1])+.006*Math.sin(x*24+t*2.1+f[2]))+(1-wave)*(1-heap)*.0006*Math.sin(x*40+y*31+f[3])
      cut.side.forEach(([c,rho],q)=>{const v=bend(x,z,c,rho*(fly>.5?6:1),S[q]*(1+.12*wave*Math.sin(t*.8+f[4]+q)),c<0?-1:1);x=v[0];z=v[1]})
      cut.body.forEach(([c,rho],q)=>{const v=bend(y,z,c,rho*(1+4*fly),Bo[q]*(1+.15*wave*Math.sin(t*.7+f[5]+q)),c<0?-1:1);y=v[0];z=v[1]})
      if(heap>0){   // where it has come down it is drawn together, and stands up in ridges
        const a=x*Math.cos(turn)+y*Math.sin(turn),b=y*Math.cos(turn)-x*Math.sin(turn),d=small>.5?1:2.2
        const ridge=1-Math.abs(Math.sin(a*17*d+1.3*Math.sin(b*11*d+f[1])+f[0])),fine=1-Math.abs(Math.sin(b*23*d+1.6*Math.sin(a*15*d+f[2])+f[3])),lump=.5+.5*Math.sin(a*8+f[4])*Math.sin(b*7+f[5])
        z+=heap*small*(.030*ridge*ridge*(.3+.7*lump)+.017*fine*fine+.020*lump);x*=1-.24*heap;y*=1-.24*heap;x+=heap*.012*small*Math.sin(y*22+f[6]);y+=heap*.012*small*Math.sin(x*19+f[7])
      }
      P.setXYZ(i,x,z,-y);mx+=x;my-=y;mz+=z;if(z<low)low=z;if(z>high)high=z
    }
    mx/=n;my/=n;const up=lerp(-low,.030-mz/n,fly);for(let i=0;i<n;i++)P.setXYZ(i,P.getX(i)-mx,P.getY(i)+up,P.getZ(i)-my)
    high-=low;P.needsUpdate=true;mesh.geometry.computeVertexNormals()
  }
  shape(folded,folded,0,0)
  return {g,mesh,shape,folded,air,down,high,at:new T.Matrix4(),lift:0,k:0,phase:'in',fell:0}
}

const PILES=[[-.112,[
  {kind:'towel',size:[.40,.50],color:0x8fa9c4,trim:0xe9e4d8,band:[-.199,-.174]},{kind:'shirt',size:[.62,.50],color:0xe6dcc6,trim:0xb4574a},{kind:'trousers',size:[.38,.80],color:0x4f6a8c,trim:0x3d5472},{kind:'shirt',size:[.60,.50],color:0xb4574a,trim:0xe9e4d8,band:[-.02,.05]}]],[.112,[
  {kind:'trousers',size:[.38,.80],color:0x6f8f86,trim:0x587269},{kind:'towel',size:[.40,.50],color:0xe9e4d8,trim:0xd9b25a,band:[-.199,-.174]},{kind:'shirt',size:[.62,.50],color:0x7d97b8,trim:0x35507c},{kind:'shirt',size:[.60,.50],color:0xd9b25a,trim:0x7a5a2a}]]]
export function laundry(own,basket,drift){
  const list=[];let seed=41
  for(const [x,pile] of PILES){let y=.013;pile.forEach((q,i)=>{const c=cloth(own,'Washed '+q.kind,q,seed+=17);c.at.makeRotationY(.05*Math.sin(i*4+x*30)).setPosition(x+.003*Math.sin(i*5),y,.003*Math.sin(i*7));y+=c.high+.0012;list.push(c)})
    const c=cloth(own,'Washed sock',{kind:'sock',color:0xece7db,trim:x<0?0x35507c:0xb4574a},seed+=17);c.at.makeRotationY(x<0?.5:2.3).setPosition(x+.02,y,x<0?.03:-.02);list.push(c)}
  basket.updateMatrix();const m=new T.Matrix4(),S=new T.Vector3(),v=new T.Vector3(),b0=new T.Matrix4()
  const follow=c=>{m.copy(c.at);m.elements[13]+=c.lift;m.premultiply(basket.matrix);m.decompose(c.g.position,c.g.quaternion,S)}
  for(const c of list){follow(c);c.e=drift.add(c.g,{mass:c.g.name.endsWith('sock')?.03:.12,drag:.35,kick:.5});c.e.held=true}
  // the topmost first, from one pile and then the other
  const A=list.slice(0,5).reverse(),B=list.slice(5).reverse(),order=A.flatMap((c,i)=>[c,B[i]]);let next=0,wait=.7,turn=0
  return {list,tick(t,dt,weight){
    if(!dt)return;turn++;basket.updateMatrix();const moved=!b0.equals(basket.matrix);b0.copy(basket.matrix)
    if(weight<.05&&next<order.length&&(wait-=dt)<0){order[next++].phase='rising';wait=.75}
    list.forEach((c,i)=>{
      const e=c.e
      if(c.phase==='in'){if(moved)follow(c);return}
      if(c.phase==='rising'){
        c.lift+=dt*.24*smoothstep(c.lift,-.05,.06);follow(c)
        if(c.lift>.36){   // clear of the rim. How it will lie is what it is measured by
          c.shape(c.down,c.down,1,t);e.held=false;drift.settle(e,c.g.matrix.compose(c.g.position,c.g.quaternion,c.g.scale));e.turn.identity();e.mid=null
          v.set(.42*Math.sin(i*2.4),.15,.42*Math.cos(i*2.4)).applyQuaternion(basket.quaternion);drift.loose(e,v);c.phase='out'}
        else return
      }
      if(c.phase==='lying'){if(e.awake&&!e.fall){c.phase='out';c.from=c.down;c.k=0;c.fell=0}else return}
      if(c.phase==='flat'){if(!e.awake)c.phase='lying';return}
      if(!e.fall){c.k=Math.min(1,c.k+dt/2.6);if(c.k<1||(turn+i)%3===0)c.shape(c.from||c.folded,c.air,c.k,t);c.t0=t}
      else{c.fell=Math.min(1,Math.max(c.fell,smoothstep(e.fall.f,.15,1)));c.shape(c.k>.5?c.air:c.from||c.folded,c.down,c.fell,c.t0);if(c.fell>=1)c.phase='flat'}
    })
  }}
}
