// Takes out every line that goes through a set, ends in the air or hangs over a picture: node tools/analog-lines.mjs   (after
// tools/analog-leads.mjs; an empty run in public/analog/leads.json is a line that is not there). Measured against the real surfaces.
import {readFileSync,writeFileSync} from 'node:fs';import {inflateSync} from 'node:zlib';import * as T from 'three';import {TURNED} from '../src/analogTurned.js'
const z=inflateSync(readFileSync('public/analog/room.bin')),raw=z.buffer.slice(z.byteOffset,z.byteOffset+z.length),size=new Uint32Array(raw,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,size))),at=4+size
const KIND={float32:Float32Array,uint8:Uint8Array,int8:Int8Array,uint16:Uint16Array,uint32:Uint32Array}
const get=i=>{const [type,r,count,pos,delta]=H.arrays[i],K=KIND[type],w=K.BYTES_PER_ELEMENT*r,src=new Uint8Array(raw,at+pos,count*w),out=new Uint8Array(count*w);for(let c=0;c<w;c++){let p=0;const o=c*count;for(let k=0;k<count;k++)out[k*w+c]=delta?p=p+src[o+k]&255:src[o+k]}return new K(out.buffer)}
const L=H.lines,P=get(L.p),A=get(L.a),anew=new Map(JSON.parse(readFileSync('public/analog/leads.json')).filter(q=>q[1].length))
let tube=-1;const sets=H.sets.map((q,i)=>{const k=H.kinds[q.key],m=new T.Matrix4().fromArray(q.m);let turned=false;if(k.screen&&TURNED.includes(++tube)){turned=true;m.multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,k.z[0]+k.z[1]))}const [w,h]=k.size;return {i,key:q.key,turned,screen:k.screen,m,inv:m.clone().invert(),b:[-w/2,w/2,0,h,k.z[0],k.z[1]]}})
const v=new T.Vector3();let rows=[]
for(let k=0;k+1<A.length;k++){const f=anew.get(k),n=f?f.length/4:A[k+1]-A[k],p=j=>f?[f[4*j]/1000,f[4*j+1]/1000,f[4*j+2]/1000]:[...P.slice(3*(A[k]+j),3*(A[k]+j)+3)]
  let inside=0,front=0,len=0,by=new Set();for(let j=0;j<n-1;j++){const a=p(j),b=p(j+1),l=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);len+=l;for(let t=0;t<1;t+=.25){for(const q of sets){v.set(...a.map((x,d)=>x+(b[d]-x)*t)).applyMatrix4(q.inv);const B=q.b,e=.02;if(v.x>B[0]+e&&v.x<B[1]-e&&v.y>B[2]+e&&v.y<B[3]-e&&v.z>B[4]+e&&v.z<B[5]-e){inside+=l/4;by.add(q.i)}
    else if(q.screen){const [X,Y,Z,W,G]=q.screen;if(v.z>Z-.03&&v.z<Z+.5&&Math.abs(v.x-X)<W/2&&Math.abs(v.y-Y)<G/2)front+=l/4}}}}
  const a=p(0),b=p(n-1);rows.push({k,re:!!f,n,len:+len.toFixed(2),r:L.r[k],inside:+inside.toFixed(2),front:+front.toFixed(2),a:a.map(x=>x.toFixed(2)).join(),b:b.map(x=>x.toFixed(2)).join(),by:[...by].slice(0,6).join()})}

// the real surfaces
const geoms={};for(const [key,k] of Object.entries(H.kinds)){geoms[key]={p:get(k.p),f:get(k.f)}}
const O=new T.Vector3(),E=new T.Vector3(),D=new T.Vector3(),a_=new T.Vector3(),b_=new T.Vector3(),c_=new T.Vector3(),h_=new T.Vector3(),R=new T.Ray()
function pierce(q,a,b){O.set(...a).applyMatrix4(q.inv);E.set(...b).applyMatrix4(q.inv);const B=q.b;for(const [n,i] of [['x',0],['y',2],['z',4]])if(Math.max(O[n],E[n])<B[i]-.02||Math.min(O[n],E[n])>B[i+1]+.02)return 0
 D.subVectors(E,O);const l=D.length();if(l<1e-6)return 0;D.divideScalar(l);R.set(O,D);const {p,f}=geoms[q.key];let c=0;for(let i=0;i<f.length;i+=3){a_.fromArray(p,3*f[i]);b_.fromArray(p,3*f[i+1]);c_.fromArray(p,3*f[i+2]);const h=R.intersectTriangle(a_,b_,c_,false,h_);if(h&&h.distanceTo(O)<=l)c++}return c}
const near=p=>{let d=Math.min(p[1],5.0-p[1]),w='';d=Math.min(d,2.9-Math.abs(p[0]));for(const q of sets){v.set(...p).applyMatrix4(q.inv);const B=q.b,dx=Math.max(B[0]-v.x,0,v.x-B[1]),dy=Math.max(B[2]-v.y,0,v.y-B[3]),dz=Math.max(B[4]-v.z,0,v.z-B[5]),e=Math.hypot(dx,dy,dz);if(e<d){d=e;w=q.i}}return [d,w]}
const out=[];for(let k=0;k+1<A.length;k++){const one=(f)=>{const n=f?f.length/4:A[k+1]-A[k],p=j=>f?[f[4*j]/1000,f[4*j+1]/1000,f[4*j+2]/1000]:[...P.slice(3*(A[k]+j),3*(A[k]+j)+3)],pts=Array.from({length:n},(_,j)=>p(j));let s=[0];for(let j=1;j<n;j++)s[j]=s[j-1]+Math.hypot(...[0,1,2].map(d=>pts[j][d]-pts[j-1][d]));const L_=s.at(-1);let c=0;for(let j=0;j<n-1;j++){if(s[j+1]<.10||s[j]>L_-.10)continue;for(const q of sets)c+=pierce(q,pts[j],pts[j+1])}
   const e=[pts[0],pts[n-1]].map(x=>{if(x[1]>2.2&&x[0]<-2.55||x[2]<-10.4)return 0;return near(x)[0]});return {c,e,pts,len:L_}};const o=one(anew.get(k));out.push({k,re:anew.has(k),...o,front:rows[k].front,old:anew.has(k)?one(null):null})}
const bad=out.filter(r=>r.c>0||r.e.some(d=>d>.06)||r.front>.12)
for(const r of bad)anew.set(r.k,null)
writeFileSync('public/analog/leads.json',JSON.stringify([...anew].sort((a,b)=>a[0]-b[0]).map(([k,f])=>[k,f?[...f]:[]])))
console.log(out.length,'lines;',out.filter(r=>r.c>0).length,'go through a set,',out.filter(r=>r.e.some(d=>d>.06)).length,'end in the air,',out.filter(r=>r.front>.12).length,'hang over a picture;',out.length-bad.length,'left')
