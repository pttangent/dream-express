import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from 'three'
// Lays the leads at the back of the heap anew: node tools/analog-leads.mjs   (some seconds; writes public/analog/leads.json)
// They were laid when five of the sets there still had their backs to the switch. Now those look at one, and nobody would let a
// lead hang over a picture, or plug it into one. So the whole face of such a set is out of bounds: a lead looks for the
// shortest way past it, through the gaps, and comes down on what stands in front there, as a string that is drawn tight.
// What was plugged in at the old back goes in at the side, to the back there is now.
import {TURNED} from '../src/analogTurned.js'
const z=inflateSync(readFileSync('public/analog/room.bin')),raw=z.buffer.slice(z.byteOffset,z.byteOffset+z.length),size=new Uint32Array(raw,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,size))),at=4+size
const KIND={float32:Float32Array,uint32:Uint32Array}
const get=i=>{const [type,r,count,pos,delta]=H.arrays[i],K=KIND[type],w=K.BYTES_PER_ELEMENT*r,src=new Uint8Array(raw,at+pos,count*w),out=new Uint8Array(count*w);for(let c=0;c<w;c++){let p=0;const o=c*count;for(let k=0;k<count;k++)out[k*w+c]=delta?p=p+src[o+k]&255:src[o+k]}return new K(out.buffer)}
const L=H.lines,P=get(L.p),A=get(L.a),hash=(k,n)=>{const s=Math.sin(k*127.1+n*311.7)*43758.5453;return s-Math.floor(s)},clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
let tube=-1;const sets=H.sets.map(q=>{const k=H.kinds[q.key],m=new T.Matrix4().fromArray(q.m);let turned=false;if(k.screen&&TURNED.includes(++tube)){turned=true;m.multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,k.z[0]+k.z[1]))}
  const [w,h]=k.size;return {turned,screen:k.screen,m,inv:m.clone().invert(),box:new T.Box3(new T.Vector3(-w/2,0,k.z[0]),new T.Vector3(w/2,h,k.z[1]))}}),faces=sets.filter(q=>q.turned)
// The back of the heap is looked at along z, from where z is least. How far towards one do things stand there?
const v=new T.Vector3(),u=new T.Vector3(),ray=new T.Ray(),near=new Map()
function front(x,y){const id=Math.round(x*100)*4096+Math.round(y*100);let d=near.get(id);if(d!==undefined)return d;d=0;for(const q of sets){ray.origin.set(x,y,-9).applyMatrix4(q.inv);ray.direction.set(0,0,1).transformDirection(q.inv);const hit=ray.intersectBox(q.box,u);if(hit)d=Math.min(d,v.copy(hit).applyMatrix4(q.m).z)}near.set(id,d);return d}
// Is that place on the face of one of the five? More or less of its edge may count
const local=(q,x,y,zz)=>v.set(x,y,zz).applyMatrix4(q.inv)
function face(q,x,y,more){local(q,x,y,-9);u.set(0,0,1).transformDirection(q.inv);const s=(q.box.max.z-v.z)/u.z;v.addScaledVector(u,s);return Math.min(q.box.max.x+more-Math.abs(v.x),v.y+more,q.box.max.y+more-v.y)}   // >0: on it
const onFace=(x,y,more)=>y<.07?undefined:faces.find(q=>face(q,x,y,more)>0)      // along the floor there is always a way
const EDGE=-.012,X0=-2.2,Y0=.01,CELL=.02,NX=250,NY=240
function way(a,b,more){ // the shortest way in the plane one looks at
  const id=(x,y)=>clamp(Math.round((x-X0)/CELL),0,NX-1)+NX*clamp(Math.round((y-Y0)/CELL),0,NY-1),s=id(...a),e=id(...b),cost=new Float64Array(NX*NY).fill(1e9),from=new Int32Array(NX*NY).fill(-1),shut=way[more]??=Uint8Array.from({length:NX*NY},(_,i)=>onFace(X0+i%NX*CELL,Y0+(i/NX|0)*CELL,more)?1:0)
  const heap=[[0,s]],push=q=>{let i=heap.push(q)-1;while(i){const j=i-1>>1;if(heap[j][0]<=q[0])break;heap[i]=heap[j];i=j}heap[i]=q},pop=()=>{const top=heap[0],q=heap.pop();if(heap.length){let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=q[0])break;heap[i]=heap[j];i=j}heap[i]=q}return top}
  cost[s]=0;const ex=e%NX,ey=e/NX|0;while(heap.length){const [,i]=pop();if(i===e)break;const x=i%NX,y=i/NX|0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const X=x+dx,Y=y+dy;if(!dx&&!dy||X<0||Y<0||X>=NX||Y>=NY)continue;const j=X+NX*Y;if(shut[j]&&j!==e)continue;const c=cost[i]+Math.hypot(dx,dy)*(dy>0?1.6:1);if(c<cost[j]-1e-6){cost[j]=c;from[j]=i;push([c+Math.hypot(X-ex,Y-ey),j])}}}
  if(cost[e]>1e8)return null;const out=[];for(let i=e;i>=0;i=from[i])out.push([X0+i%NX*CELL,Y0+(i/NX|0)*CELL]);out.reverse();out[0]=a;out[out.length-1]=b;return out}
const out=[],STEP=.03;let ends=0
for(let k=0;k+1<A.length;k++){
  // evenly spaced, and which of the old points each belongs to: its light is found there
  const a=A[k],n=A[k+1]-a,r=L.r[k],q=[];for(let i=0;i<n-1;i++){const p=3*(a+i),l=Math.hypot(P[p+3]-P[p],P[p+4]-P[p+1],P[p+5]-P[p+2]),m=Math.max(1,Math.round(l/STEP));for(let j=0;j<m;j++){const t=j/m;q.push([P[p]+(P[p+3]-P[p])*t,P[p+1]+(P[p+4]-P[p+1])*t,P[p+2]+(P[p+5]-P[p+2])*t,i+t])}}
  {const p=3*(a+n-1);q.push([P[p],P[p+1],P[p+2],n-1])}
  if(!q.some(w=>w[2]<-4.9))continue
  // before a face, in it, or plugged into it
  const over=w=>w[1]>=.07&&w[2]>-6.9&&faces.some(f=>{if(face(f,w[0],w[1],.004)<=0)return false;local(f,...w);const d=v.z-f.box.max.z;return d>-.13&&d<1.1}),bad=q.map(over);if(!bad.some(Boolean))continue
  // the piece that has to go another way, and half a metre more on either side to get there
  let i=bad.indexOf(true),e=bad.lastIndexOf(true);const more=Math.round(.45/STEP);i=Math.max(0,i-more);e=Math.min(q.length-1,e+more);while(e>bad.lastIndexOf(true)+1&&q[e][2]<-6.75)e--;while(i>0&&onFace(q[i][0],q[i][1],.02))i--;while(e<q.length-1&&onFace(q[e][0],q[e][1],.02))e++
  // one that is deep in the heap there has to come to the front, and needs a longer way for it
  const under=w=>w[2]-front(w[0],w[1])>.12;for(let n=0;n<40&&i>0&&(under(q[i])||onFace(q[i][0],q[i][1],.02));n++)i--;for(let n=0;n<40&&e<q.length-1&&q[e][2]>-6.5&&q[e][1]>=.07&&(under(q[e])||onFace(q[e][0],q[e][1],.02));n++)e++
  const pick=hash(k,1),edge=[EDGE,EDGE+.012,EDGE+.024][pick*3|0]
  // an end that was in there goes in at the side, wherever that is nearer to the rest of it
  const plug=(w,other)=>{const f=onFace(w[0],w[1],.02);if(!f)return null;ends++;let best=null;for(const side of [-1,1])for(const up of [0,.12]){u.set(side*(f.box.max.x+.030),clamp(local(f,...w).y+up,.06,f.box.max.y-.03),f.box.max.z).applyMatrix4(f.m);const s=[u.x,u.y];if(onFace(s[0],s[1],edge))continue;const g=way(s,other,edge);if(g&&(!best||g.length<best.g.length))best={g,s,z:u.z}}return best}
  let line,behind=[null,null];const pa=[q[i][0],q[i][1]],pb=[q[e][0],q[e][1]]
  if(onFace(...pa,.02)){const b=plug(q[i],onFace(...pb,.02)?[q[e][0],0.02]:pb);if(!b){console.log('no way for',k);continue}line=b.g;behind[0]=b.z}
  else if(onFace(...pb,.02)){const b=plug(q[e],pa);if(!b){console.log('no way for',k);continue}line=b.g.reverse();behind[1]=b.z}
  else line=way(pa,pb,edge);if(!line){console.log('no way for',k);continue}
  // drawn tight, but never over a face; and evenly spaced again
  let s=[0];for(let j=1;j<line.length;j++)s[j]=s[j-1]+Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1]);const M=Math.max(8,Math.round(s.at(-1)/STEP)),g=[];for(let j=0,m=0;j<=M;j++){const d=s.at(-1)*j/M;while(m<line.length-2&&s[m+1]<d)m++;const t=(d-s[m])/Math.max(1e-9,s[m+1]-s[m]);g.push([line[m][0]+(line[m+1][0]-line[m][0])*t,line[m][1]+(line[m+1][1]-line[m][1])*t,0,q[i][3]+(q[e][3]-q[i][3])*j/M])}
  const wide=(pick-.5)*.05;for(let round=0;round<160;round++)for(let j=1;j<M;j++){const x=(g[j-1][0]+g[j+1][0])/2,y=(g[j-1][1]+g[j+1][1])/2;if(!onFace(x,y,edge)){g[j][0]=x;g[j][1]=y}}
  for(let j=1;j<M;j++){const f=Math.sin(Math.PI*j/M),x=g[j][0]+wide*f;if(!onFace(x,g[j][1],edge))g[j][0]=x}
  // how it lies on what is there: as near to one as the farthest thing makes it, and straight in between. Several lie on one another
  const lie=r+.003+.022*hash(k,2),deep=g.map(w=>front(w[0],w[1])),D=deep.map((d,j)=>Math.min(d,deep[j-1]??0,deep[j+1]??0)-lie)
  const za=behind[0]===null?q[i][2]:behind[0]+.20,zb=behind[1]===null?q[e][2]:behind[1]+.20;g.forEach((w,j)=>w[2]=Math.min(za+(zb-za)*j/M,D[j]));g[0][2]=za;g[M][2]=zb
  {const at=g.map((w,j)=>[j,j===0?za:j===M?zb:behind[0]!==null&&j<5||behind[1]!==null&&j>M-5?9:D[j]]),hull=[];for(const c of at){while(hull.length>1){const [a,b]=hull.slice(-2);if((b[1]-a[1])*(c[0]-a[0])>=(c[1]-a[1])*(b[0]-a[0]))hull.pop();else break}hull.push(c)}
    for(let j=0,m=0;j<=M;j++){while(m<hull.length-2&&hull[m+1][0]<j)m++;const [a,b]=[hull[m],hull[m+1]];g[j][2]=a[1]+(b[1]-a[1])*(j-a[0])/(b[0]-a[0])}}
  // nothing that thick turns a sharp corner
  for(let round=0;round<14;round++)for(let j=1;j<M;j++){const x=(g[j-1][0]+g[j][0]+g[j+1][0])/3,y=(g[j-1][1]+g[j][1]+g[j+1][1])/3;if(!onFace(x,y,edge-.022)){g[j][0]=x;g[j][1]=y}}
  for(let round=0;round<8;round++)for(let j=1;j<M;j++)g[j][2]=Math.min(g[j][2],(g[j-1][2]+2*g[j][2]+g[j+1][2])/4)
  // the same points, spaced evenly in the room and not as one sees them; and a lead has a bend it cannot go below
  let all=[...q.slice(0,i),...g,...q.slice(e+1)];{const a=Math.max(0,i-8),b=Math.min(all.length-1,i+g.length+7),c=all.slice(a,b+1),l=[0];for(let j=1;j<c.length;j++)l[j]=l[j-1]+Math.hypot(...[0,1,2].map(d=>c[j][d]-c[j-1][d]));const N=Math.round(l.at(-1)/STEP),w=[];for(let j=0,m=0;j<=N;j++){const d=l.at(-1)*j/N;while(m<c.length-2&&l[m+1]<d)m++;const t=(d-l[m])/Math.max(1e-9,l[m+1]-l[m]);w.push(c[m].map((x,n)=>x+(c[m+1][n]-x)*t))}
    const inside=(...p)=>onFace(p[0],p[1],edge-.022)&&p[2]>-6&&faces.some(f=>{if(face(f,p[0],p[1],0)<=0)return false;local(f,...p);return v.z>f.box.max.z-.03})||sets.some(f=>{local(f,...p);return v.z>f.box.min.z+.02&&v.z<f.box.max.z-.02&&v.y>.02&&v.y<f.box.max.y-.02&&Math.abs(v.x)<f.box.max.x-.02})
    for(let round=0;round<26;round++)for(let j=1;j<N;j++){const n=[0,1,2].map(d=>(w[j-1][d]+w[j][d]*2+w[j+1][d])/4);if(!inside(...n))for(let d=0;d<3;d++)w[j][d]=n[d]}
    all=[...all.slice(0,a),...w,...all.slice(b+1)]}
  const flat=[];for(const w of all)flat.push(...w.slice(0,3).map(x=>Math.round(x*1000)),Math.round(w[3]*50));out.push([k,flat])}
// what still hangs less than half a metre before the glass of one of them, of all the leads there are
const anew=new Map(out),left=new Set();for(let k=0;k+1<A.length;k++){const f=anew.get(k),n=f?f.length/4:A[k+1]-A[k],x=(j,d)=>f?f[4*j+d]/1000:P[3*(A[k]+j)+d];for(let j=0;j<n-1;j++)for(let t=0;t<1;t+=.2)for(const q of faces){local(q,...[0,1,2].map(d=>x(j,d)+(x(j+1,d)-x(j,d))*t));const [X,Y,Z,W,G]=q.screen;if(v.z>Z-.03&&v.z<Z+.5&&Math.abs(v.x-X)<W/2&&Math.abs(v.y-Y)<G/2)left.add(k)}}
writeFileSync('public/analog/leads.json',JSON.stringify(out));console.log(out.length,'leads laid anew,',ends,'plugged in at the side;',left.size,'still over a picture',[...left].join(' '),';',(JSON.stringify(out).length/1024).toFixed(0),'KB')
