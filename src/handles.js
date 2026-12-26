import * as T from 'three'
import {merged} from './interior.js'
import {rounded} from './railcar.js'
import {aged} from './patina.js'
// What a hand takes hold of on a door. The doors were baked with a plain bar where the handle goes, so that the light
// has something to fall past; these hang in its place and ask the room for their light, like everything that is held.
const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI
const solid=(shape,depth,bevel,n=3,seg=16)=>new T.ExtrudeGeometry(shape,{depth:depth-bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:n,curveSegments:seg})
// turned on a lathe, standing out of the door
const turned=(pts,n=30)=>new T.LatheGeometry(pts.map(([r,z])=>new T.Vector2(r,z)),n).rotateX(PI/2)
// a bar whose thickness changes along the way: pts to pass through, size(t) -> [across, up]
function bar(pts,size,n=40,m=16){
  const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),P=[],U=[],I=[],at=V(),t=V(),u=V(),w=V()
  for(let i=0;i<=n;i++){const k=i/n;c.getPoint(k,at);c.getTangent(k,t);u.set(0,1,0).addScaledVector(t,-t.y);if(u.lengthSq()<.05)u.set(1,0,0).addScaledVector(t,-t.x);u.normalize();w.crossVectors(t,u);const [a,b]=size(k)
    for(let j=0;j<=m;j++){const q=j/m*2*PI,x=Math.cos(q)*a,y=Math.sin(q)*b;P.push(at.x+w.x*x+u.x*y,at.y+w.y*x+u.y*y,at.z+w.z*x+u.z*y);U.push(j/m,k)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const k=i*(m+1)+j,l=k+m+1;I.push(k,l,k+1,l,l+1,k+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals()
  // the first and the last corner of a ring are one place
  const N=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*(m+1),b=a+m;t.fromBufferAttribute(N,a).add(u.fromBufferAttribute(N,b)).normalize();N.setXYZ(a,t.x,t.y,t.z);N.setXYZ(b,t.x,t.y,t.z)}
  return g
}
// a round head with a slot, never two turned alike
function screw(x,y,z,turn,r=.0031){
  const s=new T.Shape();s.absarc(0,0,r,0,2*PI);const h=new T.Path(),a=r*.74,b=r*.15;h.moveTo(-a,-b);h.lineTo(-a,b);h.lineTo(a,b);h.lineTo(a,-b);h.closePath();s.holes.push(h)
  return solid(s,.0011,.0003,1,14).rotateZ(turn).translate(x,y,z)
}
// A lever on a long plate: s is the side it points to. The plate lies on z=0, its middle at the origin
export function lever(s=1){
  const plate=solid(rounded(0,-.090,.036,.180,.0172),.0030,.0012),raised=solid(rounded(0,-.082,.0275,.164,.0131),.0018,.0009).translate(0,0,.0026)
  const boss=turned([[0,.0040],[.0160,.0040],[.0163,.0052],[.0152,.0066],[.0128,.0074],[.0112,.0088],[.0104,.0120],[.0090,.0138],[.0080,.0170],[.0076,.0330],[.0084,.0350],[.0094,.0372],[.0094,.0400],[.0086,.0422]]).translate(0,.012,0)
  // thick where it leaves the neck, thin in the middle, broad again where the palm lies, and the end rolled back
  const arm=bar([[-.006,.012,.0490],[.004,.0125,.0495],[.024,.0125,.0490],[.052,.0095,.0470],[.080,.0085,.0452],[.100,.0100,.0440],[.1105,.0122,.0412],[.1140,.0133,.0365]].map(([x,y,z])=>[s*x,y,z]),t=>{const k=t<.12?Math.sqrt(Math.max(0,1-(1-t/.12)**2)):1,e=t>.94?Math.sqrt(Math.max(.02,1-((t-.94)/.06)**2)):1,b=.0062+.0032*Math.exp(-(((t-.10)/.13)**2))+.0024*Math.exp(-(((t-.72)/.2)**2));return [b*.82*k*e,b*k*e]},46,18)
  const hub=turned([[0,.0585],[.0042,.0580],[.0074,.0560],[.0094,.0522],[.0100,.0480],[.0094,.0438],[.0078,.0412],[0,.0410]].reverse(),26).translate(0,.012,0)
  return merged([plate,raised,boss,arm,hub,screw(0,.069,.0044,.4+s*.5),screw(0,-.069,.0044,1.9-s*.3)])
}
// A bar to pull at, held off the door by two arms; long: from arm to arm
export function pull(long=.41,r=.0105,off=.052){
  const h=long/2,over=.030,arm=y=>[turned([[0,0],[r*1.75,0],[r*1.82,.0012],[r*1.74,.0040],[r*1.1,.0052],[r*.82,.0070],[r*.80,off-r*.5]],24).translate(0,y,0)]
  const cap=y=>{const s=Math.sign(y);return new T.LatheGeometry([[0,s>0?.0032:0],[r*.72,s>0?.0032:0],[r*.94,s>0?.0022:.0010],[r,s>0?0:.0032]].map(([a,b])=>new T.Vector2(a,b)),24).translate(0,s>0?y:y-.0032,off)}
  return merged([...arm(h),...arm(-h),new T.CylinderGeometry(r,r,long+2*over,24,1,true).translate(0,0,off),cap(h+over),cap(-h-over)])
}
const hang=(door,g,m,name,[x,y,z])=>{const o=new T.Mesh(g.translate(x,y,z),m);o.name=name;o.castShadow=o.receiveShadow=true;door.add(o);return o}
// 01 and 03: in place of the baked grips
export function levers(doors,{color=0xa67c36,rough=.30,much=.7}={}){
  const m=aged(new T.MeshStandardMaterial({name:'door handle',color,roughness:rough,metalness:.94,shadowSide:T.DoubleSide}),'brass',{much,dust:.15})
  doors.forEach((d,i)=>{const was=d.getObjectByName(i?'gripR':'gripL');if(!was)return;was.geometry.computeBoundingBox();was.visible=false;const s=i?1:-1;hang(d,lever(s),m,'handle',[s*.052,1.064,was.geometry.boundingBox.min.z])})
}
// 05: there was nothing at all to take hold of
export function brass(doors,{x,y,z}){
  const m=aged(new T.MeshStandardMaterial({name:'door handle',color:0xb08a48,roughness:.30,metalness:.94,shadowSide:T.DoubleSide}),'brass',{much:.8,dust:.2})
  doors.forEach((d,i)=>{const s=i?1:-1;hang(d,lever(s),m,'handle',[s*x,y,z])})
}
// Two pulls, one to a leaf; bare: the name of what was baked in their place
export function pulls(doors,{x,y,z,long,r,off,bare,color=0x9ea4a5,rough=.30,metal=.92}){
  const m=aged(new T.MeshStandardMaterial({name:'door pull',color,roughness:rough,metalness:metal,shadowSide:T.DoubleSide}),'chrome',{much:.5,dust:.15})
  doors.forEach((d,i)=>{const s=i?1:-1;const was=bare&&d.getObjectByName(bare);if(was)was.visible=false;hang(d,pull(long,r,off),m,'pull',[s*x,y,z])})
}
