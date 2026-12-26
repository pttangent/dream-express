import * as T from 'three'
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Hard-surface modelling in plain numbers. A thing has two lists of parts: what is solid, and the
// coloured shell round it that light goes through. Everything is in metres.
const STACK=[new T.Matrix4()]
export const at=(p,r,f)=>{const m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]),'YXZ')),new T.Vector3(1,1,1));STACK.push(STACK.at(-1).clone().multiply(m));f();STACK.pop()}
export class Thing{
  constructor(name){this.name=name;this.parts={solid:[],shell:[]}}
  // o: rough, metal, glow, map (a cell of the picture) and over (x0,z0,x1,z1: which part of the top it covers), crease
  solid(g,color,o={}){return this.put('solid',g,color,o)}
  // t: what is left of red, green and blue after one wall of it. frost: how cloudy
  shell(g,t,frost=.10,o={}){return this.put('shell',g,t,{...o,frost})}
  put(kind,g,color,o){
    g=g.clone();const uv0=g.attributes.uv;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='uv')g.deleteAttribute(k)
    const crease=o.crease??.62;g=toCreasedNormals(g,crease);const P=g.attributes.position,n=P.count,uv=new Float32Array(n*2),col=new Float32Array(n*3),mat=new Float32Array(n*4)
    const c=Array.isArray(color)?color:new T.Color(color).toArray(),cell=o.map?CELLS[o.map]:null
    for(let i=0;i<n;i++){
      if(cell){let u,v;if(o.over){const [a,b,d,e]=o.over;u=(P.getX(i)-a)/(d-a);v=(P.getZ(i)-b)/(e-b)}else{u=g.attributes.uv.getX(i);v=1-g.attributes.uv.getY(i)}u=Math.min(1,Math.max(0,u));v=Math.min(1,Math.max(0,v));uv[i*2]=(cell[0]+.5+u*(cell[2]-1))/SHEET;uv[i*2+1]=(cell[1]+.5+v*(cell[3]-1))/SHEET}
      else{uv[i*2]=4/SHEET;uv[i*2+1]=4/SHEET}
      const k=o.paint?o.paint(P.getX(i),P.getY(i),P.getZ(i)):null;col.set(k?(Array.isArray(k)?k:new T.Color(k).toArray()):c,i*3)
      mat.set(kind==='shell'?[o.rough??.06,0,0,o.frost]:[o.rough??.42,o.metal||0,o.glow||0,0],i*4)
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('mat',new T.BufferAttribute(mat,4));g.applyMatrix4(STACK.at(-1));this.parts[kind].push(g);return this
  }
}
export const SHEET=1024
// the picture everything small is printed on: x, y, w, h. Drawn when the room opens (src/webcoreGoods.js)
export const CELLS={white:[0,0,8,8],green:[16,0,336,336],blue:[360,0,336,336],tape:[704,0,160,320],vhs:[16,344,360,150],lcdpet:[384,344,96,96],lcdgame:[488,344,120,120],lcdpad:[616,344,96,72],lcdphone:[720,344,150,56],floppy0:[16,504,160,130],floppy1:[184,504,160,130],floppy2:[352,504,160,130],cassette:[520,504,220,140],keys:[752,504,150,200],scale:[720,408,200,30],perf:[16,650,256,256],coil:[280,650,256,128],cover:[544,720,160,160]}
// ---- outlines, as [x,z] all the way round
export const rr=(w,h,r,n=5)=>{const R=Array.isArray(r)?r:[r,r,r,r],o=[];[[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([sx,sz],k)=>{const q=Math.min(R[k],w/2,h/2);for(let i=0;i<=n;i++){const a=(k+i/n)*Math.PI/2;o.push([(w/2-q)*sx+q*Math.cos(a),(h/2-q)*sz+q*Math.sin(a)])}});return o}
export const ring=(a,b=a,n=40)=>Array.from({length:n},(_,i)=>[a*Math.cos(i/n*2*Math.PI),b*Math.sin(i/n*2*Math.PI)])
export const curve=(pts,n=6)=>{const N=pts.length,o=[];for(let i=0;i<N;i++){const [a,b,c,d]=[-1,0,1,2].map(k=>pts[(i+k+N)%N]);for(let s=0;s<n;s++){const t=s/n;o.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}}return o}
const geo=(P,I)=>{const g=new T.BufferGeometry();let vol=0;const v=i=>P[i];for(let i=0;i<I.length;i+=3){const [a,b,c]=[v(I[i]),v(I[i+1]),v(I[i+2])];vol+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}
  if(vol<0)for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];g.setAttribute('position',new T.Float32BufferAttribute(P.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length*2),2));g.setIndex(I);return g}
// rings of the same number of points, joined; open ends are closed
export const loft=(rings,cap=[true,true])=>{const n=rings[0].length,P=rings.flat(),I=[];for(let i=0;i<rings.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
  cap.forEach((on,e)=>{if(!on)return;const R=rings[e?rings.length-1:0],o=e?(rings.length-1)*n:0,c=R.reduce((s,p)=>s.map((v,i)=>v+p[i]/n),[0,0,0]),k=P.length;P.push(c);for(let i=0;i<n;i++)e?I.push(o+i,o+(i+1)%n,k):I.push(o+(i+1)%n,o+i,k)});return geo(P,I)}
const inward=(o,d)=>{const N=o.length;let area=0;for(let i=0;i<N;i++){const [a,b]=[o[i],o[(i+1)%N]];area+=a[0]*b[1]-b[0]*a[1]}const s=Math.sign(area);return o.map((p,i)=>{const a=o[(i+N-1)%N],b=o[(i+1)%N];let x=b[0]-a[0],z=b[1]-a[1];const l=Math.hypot(x,z)||1;return [p[0]-s*z/l*d*1,p[1]+s*x/l*d*1]})}
// a plate with rounded edges. Flat tops of any shape; dome raises the middle (round shapes only)
export const slab=(o,h,r=.001,{y=0,n=4,dome=0,belly=0,turn=2.2}={})=>{
  r=Math.min(r,h/2);n=Math.min(n,Math.max(1,Math.round(1+r*1300)));const R=[],N=o.length,I=[],P=[],put=(d,yy)=>{const q=inward(o,d);R.push(P.length);for(const p of q)P.push([p[0],y+yy,p[1]])}
  for(let i=0;i<=n;i++){const a=-Math.PI/2*(1-i/n);put(r*(1-Math.cos(a)),r+r*Math.sin(a))}for(let i=0;i<=n;i++){const a=Math.PI/2*i/n;put(r*(1-Math.cos(a)),h-r+r*Math.sin(a))}
  for(let i=0;i<R.length-1;i++)for(let k=0;k<N;k++){const a=R[i]+k,b=R[i]+(k+1)%N,c=R[i+1]+k,d=R[i+1]+(k+1)%N;I.push(a,c,b,b,c,d)}
  const close=(from,yy,lift,flip)=>{if(lift){const c=[0,1].map(m=>o.reduce((s,p)=>s+p[m]/N,0)),S=Math.abs(lift)<.0014?3:8;let last=from;for(let s=1;s<S;s++){const k=1-s/S,here=P.length;for(let i=0;i<N;i++){const p=P[from+i];P.push([c[0]+(p[0]-c[0])*k,y+yy+(flip?-1:1)*lift*(1-k**turn),c[1]+(p[2]-c[1])*k])}for(let i=0;i<N;i++){const a=last+i,b=last+(i+1)%N,d=here+i,e=here+(i+1)%N;flip?I.push(a,b,d,b,e,d):I.push(a,d,b,b,d,e)}last=here}
      const m=P.length;P.push([c[0],y+yy+(flip?-1:1)*lift,c[1]]);for(let i=0;i<N;i++)flip?I.push(last+i,last+(i+1)%N,m):I.push(last+i,m,last+(i+1)%N);return}
    const q=P.slice(from,from+N).map(p=>new T.Vector2(p[0],p[2])),cw=T.ShapeUtils.isClockWise(q),idx=T.ShapeUtils.triangulateShape(cw?[...q].reverse():q,[]);for(const t of idx){const m=t.map(i=>from+(cw?N-1-i:i));flip?I.push(m[0],m[1],m[2]):I.push(m[0],m[2],m[1])}}
  close(R[0],0,belly,true);close(R.at(-1),h,dome,false);return geo(P,I)}
export const box=(w,h,d,r=0)=>r?slab(rr(w,d,Math.min(r*1.2,w/2,d/2),3),h,r,{n:3}).translate(0,-h/2,0):new T.BoxGeometry(w,h,d)
export const cyl=(r,h,n=28,r2=r,e=0)=>{n=Math.min(n,Math.max(6,Math.round(8+r*1400)));if(Math.max(r,r2)<.0026&&!e)return loft([ring(r,r,n).map(([x,z])=>[x,0,z]),ring(r2,r2,n).map(([x,z])=>[x,h,z])]);e=Math.min(e||Math.min(r,h)*.08,h/2);return loft([[r-e,0],[r,e],[r2,h-e],[r2-e,h]].map(([q,y])=>ring(q,q,n).map(([x,z])=>[x,y,z])))}
// a ring with a hole: profile in (radius, y), closed
export const turned=(prof,n=48)=>{const P=[],I=[],m=prof.length;for(let i=0;i<n;i++){const a=i/n*2*Math.PI;for(const [r,y] of prof)P.push([r*Math.cos(a),y,r*Math.sin(a)])}for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i*m+k,b=i*m+(k+1)%m,c=(i+1)%n*m+k,d=(i+1)%n*m+(k+1)%m;I.push(a,b,c,b,d,c)}return geo(P,I)}
export const washer=(a,b,h,e=.0004,n=48)=>turned([[a+e,0],[b-e,0],[b,e],[b,h-e],[b-e,h],[a+e,h],[a,h-e],[a,e]],n)
export const tube=(pts,r,n=8,closed=false,most=r<.0011?26:64)=>{n=r<.0011?5:n;const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),L=c.getLength(),g=new T.TubeGeometry(c,Math.max(6,Math.min(most,Math.ceil(L/Math.max(r*1.6,.0015)))),r,n,closed);return g}
export const ball=(a,b=a,c=a,n=24)=>(n=Math.min(n,Math.max(6,Math.round(6+a*1800))),new T.SphereGeometry(1,n,Math.round(n*.7)).scale(a,b,c))
export const random=s=>()=>{s=(s*16807)%2147483647;return s/2147483647}
// ---- what is inside: a board with its parts. Lies in x,z with its parts on top
export function board(t,w,d,{kind='green',seed=3,chips=5,small=26,h=.0012,o=rr(w,d,.001,2),tall=.0035,clear=()=>true}={}){
  const r=random(seed);t.solid(slab(o,h,.0002,{n:1}),0xffffff,{map:kind,over:[-w/2,-d/2,w/2,d/2],rough:.5})
  const taken=[],fit=(a,b)=>{for(let k=0;k<40;k++){const x=(r()-.5)*(w-a-.003),z=(r()-.5)*(d-b-.003);if(clear(x,z)&&taken.every(q=>Math.abs(q[0]-x)>(q[2]+a)/2+.0012||Math.abs(q[1]-z)>(q[3]+b)/2+.0012)){taken.push([x,z,a,b]);return [x,z]}}return null}
  for(let i=0;i<chips;i++){const a=.007+r()*.011,b=.006+r()*.007,q=fit(a+.003,b);if(!q)continue;at([q[0],h,q[1]],[0,0,0],()=>{t.solid(box(a,.0018,b,.0002).translate(0,.0013,0),0x17181d,{rough:.5});const n=Math.min(7,Math.floor(b/.0015));for(let k=0;k<n;k++)t.solid(box(a+.0026,.0003,.0006).translate(0,.0003,(k-(n-1)/2)*.0015),0xd6d8dc,{rough:.3,metal:1})})}
  for(let i=0;i<small;i++){const kind=r();if(kind<.18){const R=.0016+r()*.0016,H=tall*(.6+.6*r()),q=fit(R*2,R*2);if(!q)continue;at([q[0],h,q[1]],0,()=>{t.solid(cyl(R,H,16),r()<.5?0x20304a:0x1d1e24,{rough:.35});t.solid(cyl(R*.86,.0002,16).translate(0,H,0),0xc9ccd2,{rough:.3,metal:1})})}
    else if(kind<.32){const q=fit(.0065,.002);if(!q)continue;at([q[0],h+.0009,q[1]],[0,r()<.5?0:Math.PI/2,0],()=>{t.solid(cyl(.0009,.0036,10).rotateZ(Math.PI/2).translate(.0018,0,0),0xcdb48a,{rough:.5});[0x8a3a20,0x2a2a2a,0xc88a20].forEach((c,k)=>t.solid(cyl(.00096,.0004,10).rotateZ(Math.PI/2).translate(.0009-k*.0009,0,0),c));t.solid(cyl(.00022,.0066,6).rotateZ(Math.PI/2).translate(.0033,0,0),0xd6d8dc,{metal:1,rough:.3})})}
    else{const q=fit(.0022,.0014);if(!q)continue;const a=r()<.5;at([q[0],h+.0004,q[1]],[0,a?0:Math.PI/2,0],()=>{t.solid(box(.0010,.0007,.0010),[0x8a6a48,0x26272c,0xc8b89a][Math.floor(r()*3)]);for(const s of [-1,1])t.solid(box(.0004,.00075,.00105).translate(s*.0007,0,0),0xd6d8dc,{metal:1,rough:.3})})}}
}
export const screw=(t,x,y,z,r=.0018)=>at([x,y,z],0,()=>{t.solid(cyl(r,.0009,14),0x8c9098,{metal:1,rough:.32});for(const a of [0,Math.PI/2])t.solid(box(r*1.3,.0002,r*.28).rotateY(a).translate(0,.0010,0),0x20222a)})
export const wire=(t,pts,c,r=.0006)=>t.solid(tube(pts,r,6),c,{rough:.5})
// ---- to a file: every thing on its own, in small numbers
export function pack(list){
  const heads=[],bufs=[];let off=0;const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),p=(4-b.length%4)%4;bufs.push(b,Buffer.alloc(p));const o=off;off+=b.length+p;return o}
  for(const t of list){const h={name:t.name};for(const kind of ['solid','shell']){if(!t.parts[kind].length)continue
    const names=['position','normal','uv','color','mat'],n=t.parts[kind].reduce((s,g)=>s+g.attributes.position.count,0),all={};for(const k of names){const size=t.parts[kind][0].attributes[k].itemSize,a=new Float32Array(n*size);let o=0;for(const g of t.parts[kind]){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}all[k]=[a,size]}
    let g=new T.BufferGeometry();for(const k of names)g.setAttribute(k,new T.BufferAttribute(...all[k]));g=mergeVertices(g,2e-6);g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new T.Vector3()).toArray(),k=Math.max(...b.getSize(new T.Vector3()).toArray())/2,m=g.attributes.position.count
    const pos=new Int16Array(m*4),nor=new Int8Array(m*4),uv=new Uint16Array(m*2),col=new Uint16Array(m*4),mat=new Uint8Array(m*4),A=g.attributes
    for(let i=0;i<m;i++){for(let j=0;j<3;j++){pos[i*4+j]=Math.round((A.position.array[i*3+j]-c[j])/k*32767);nor[i*4+j]=Math.round(A.normal.array[i*3+j]*127);col[i*4+j]=Math.round(Math.min(1,A.color.array[i*3+j])*65535)}col[i*4+3]=65535;uv[i*2]=A.uv.array[i*2]*65535;uv[i*2+1]=A.uv.array[i*2+1]*65535;for(let j=0;j<4;j++)mat[i*4+j]=Math.round(Math.min(1,A.mat.array[i*4+j])*255)}
    const ix=m<65536?new Uint16Array(g.index.array):new Uint32Array(g.index.array);h[kind]={n:m,i:ix.length,wide:m>=65536,c,k,at:[pos,nor,uv,col,mat,ix].map(push)}}heads.push(h)}
  const j=Buffer.from(JSON.stringify(heads)),p=(4-(j.length%4))%4,len=Buffer.alloc(4);len.writeUInt32LE(j.length+p);return [Buffer.concat([len,j,Buffer.alloc(p,32),...bufs]),heads]
}
