import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './plan.js'
import {WIDTH,FURNITURE} from './webcorePlan.js'
import {fur} from './webcoreFur.js'

// Her own room. It is where the carriage begins, and the net grows out of it.
// The furniture is in blender/webcore_things.py; here is only what glows, melts or grows as a pile.
const HW=WIDTH/2
export const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=new Float32Array(g.attributes.position.count*3),q=new T.Color(c);for(let i=0;i<a.length;i+=3)q.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
export const B=(w,h,d,c,x=0,y=0,z=0)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c),C=(a,b,h,c,x=0,y=0,z=0,n=20)=>paint(new T.CylinderGeometry(a,b,h,n).translate(x,y,z),c)
// superellipsoid, for cushions
export function pad(w,h,d,c,dent=0){const g=new T.SphereGeometry(1,22,14),p=g.attributes.position,s=(v,e)=>Math.sign(v)*Math.abs(v)**e;for(let i=0;i<p.count;i++){const x=s(p.getX(i),.45),y=p.getY(i),z=s(p.getZ(i),.45),r=Math.max(Math.abs(x),Math.abs(z));p.setXYZ(i,x*w/2,y*h/2*(1-.55*r**4)-(y>0?dent*Math.exp(-(x*x+z*z)*3.2):0),z*d/2)}g.computeVertexNormals();return paint(g,c)}
export function bedroom(scene,still,set,mobile){
  const r=random(23);let rug
  // a lamp that never makes up its mind
  const L=[FURNITURE.night[0]-.10,FURNITURE.night[4],FURNITURE.night[1]+.10],wax=new T.InstancedMesh(new T.SphereGeometry(1,18,14),new T.MeshBasicMaterial({color:'#4f7dff'}),6);wax.position.set(...L);wax.frustumCulled=false;wax.name='熔岩';scene.add(wax)
  // the rug: a violet with a deep pile. Petals darker towards the seams, white round the eye, as on every page
  {const A=120,R=16,edge=a=>.52+.24*Math.abs(Math.cos(a*2.5+.3))**.8,P=[],N=[],I=[];for(let i=0;i<=R;i++)for(let k=0;k<A;k++){const a=k/A*6.28319,q=edge(a)*Math.sin(i/R*1.5708)*.992,out=Math.max(0,(i/R-.86)/.14)*.55;P.push(q*Math.cos(a),0,-q*Math.sin(a));N.push(out*Math.cos(a),1,-out*Math.sin(a))}
    for(let i=0;i<R;i++)for(let k=0;k<A;k++){const a=i*A+k,b=i*A+(k+1)%A;I.push(a,a+A,b,b,a+A,b+A)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I)
    const m=fur(g,new T.MeshStandardMaterial({roughness:1}),{flat:true,layers:mobile?12:26,length:.024,cell:.0058,lean:.55,root:.30,tint:`
      {float a=atan(-vRoot.z,vRoot.x),r=length(vRoot.xz)+(sm(vRoot.xz*60.)-.5)*.016,e=.52+.24*pow(abs(cos(a*2.5+.3)),.8),seam=1.-pow(abs(cos(a*2.5+.3)),.55);vec3 v=mix(vec3(.05,.05,.26),vec3(.12,.13,.46),smoothstep(.18,1.,r/e));v*=1.-.62*seam*smoothstep(.15,.4,r/e);
       v=mix(vec3(.58,.50,.62),v,smoothstep(.165,.195,r+.02*sin(a*10.)));v=mix(vec3(.60,.34,.05),v,smoothstep(.095,.115,r));diffuseColor.rgb=v;}`})
    m.name='花地毯的毛';m.position.set(-.72,.012,5.75);m.rotation.y=.3;scene.add(m);rug=m}
  // fairy lights: they start over the bed and go out one by one as the wall goes
  const bulbs=[];for(let k=0;k<13;k++){const a=8.35-k*1.1;for(let i=1;i<10;i+=2){const u=i/10;bulbs.push([-HW+.34,2.53-.17*4*u*(1-u)-.026,a-1.1*u])}}
  const hue=['#ffe2b0','#cfe4ff','#8fd0ff','#a9b8ff'],string=new T.InstancedMesh(new T.SphereGeometry(.0085,12,10).scale(1,1.7,1),new T.MeshBasicMaterial(),bulbs.length),o=new T.Object3D(),q=new T.Color(),dull=new T.Color('#5c5d66');string.name='燈串的燈';string.frustumCulled=false;scene.add(string)
  const alive=bulbs.map(b=>r()>T.MathUtils.smoothstep(-b[2],-3.4,3.4));bulbs.forEach((b,i)=>{o.position.set(...b);o.scale.setScalar(1);o.rotation.set(0,0,0);o.updateMatrix();string.setMatrixAt(i,o.matrix)})
  let beat=-1
  return (time,cam)=>{const t=still?0:time;if(cam)rug.userData.thin(cam,4,9)
    for(let i=0;i<6;i++){const a=t*(.13+i*.024)+i*1.7,y=.225+.095*Math.sin(a),k=(.0125+.006*Math.sin(a*1.7+i))*(1-.9*Math.max(0,y-.25)*2);o.position.set(.009*Math.sin(a*2),y,.009*Math.cos(a*1.3));o.scale.set(k,k*(1.25+.35*Math.cos(a)),k);o.updateMatrix();wax.setMatrixAt(i,o.matrix)}wax.instanceMatrix.needsUpdate=true
    const b=Math.floor(t*4);if(b===beat)return;beat=b;for(let i=0;i<bulbs.length;i++)string.setColorAt(i,alive[i]?q.set(hue[i%4]).multiplyScalar(2.1+.9*Math.sin(t*1.1+i%4*1.57)):dull);string.instanceColor.needsUpdate=true}
}
// plush over whatever is soft enough for it; eyes and nose stay bare
export function plush(mesh,mobile){
  // its picture is cut into thousands of scraps: let the surface be one again, or the plush opens at every seam
  {const g=mesh.geometry,P=g.attributes.position,I=g.index,sum=new Map(),key=i=>[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*2500)).join(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    for(let i=0;i<I.count;i+=3){const t=[0,1,2].map(k=>I.getX(i+k));a.fromBufferAttribute(P,t[0]);b.fromBufferAttribute(P,t[1]).sub(a);c.fromBufferAttribute(P,t[2]).sub(a);b.cross(c);for(const k of t){const q=key(k);if(!sum.has(q))sum.set(q,new T.Vector3());sum.get(q).add(b)}}
    const n=new Float32Array(P.count*3);for(let i=0;i<P.count;i++)a.copy(sum.get(key(i))).normalize().toArray(n,i*3);g.setAttribute('normal',new T.BufferAttribute(n,3))}
  const m=mesh.material.clone();m.onBeforeCompile=mesh.material.onBeforeCompile;m.customProgramCacheKey=mesh.material.customProgramCacheKey
  const f=fur(mesh.geometry,m,{layers:mobile?6:11,length:.0042,cell:.00125,root:.74,tint:''});// two beads sewn on, where the sewn-over picture had them
  const e=mesh.userData.eyes||mesh.parent?.userData.eyes;if(e)for(let i=0;i<e.length;i+=3){const q=new T.Mesh(new T.SphereGeometry(.0072,20,14),new T.MeshStandardMaterial({color:'#0b0709',roughness:.08}));q.name='兔子的眼睛';q.position.set(e[i]+.0015,e[i+1],e[i+2]);q.castShadow=true;mesh.add(q)}
  f.name='兔子的毛';f.castShadow=false;mesh.add(f);return f
}
