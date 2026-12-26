import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
import {fitting} from './download.js'

// What a ten-year-old builds with: corrugated card cut with kitchen scissors, foil,
// two kinds of tape and wax crayon. Everything is in metres.
export const CARD=.0065,SHEET=.6,CUT=.0316    // double board; metres to a picture of its face, and of its edge
export const hullOf={value:new T.Matrix4().makeTranslation(0,-99,0)}
const memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)}
const keep=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.userData.permanent=true;return t}

// Pictures of the real thing: a scan of a carton, a cut through double board, foil that has been used before
const waiting=[],shot=(f,srgb)=>once(f,()=>{const t=new T.Texture();t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;waiting.push(fitting('bedroom/'+f+'.webp').then(i=>{t.image=i;t.needsUpdate=true}));return keep(t)})
export const foilOf=()=>shot('foil-normal')
export const developed=()=>Promise.all(waiting)
const crepe=()=>once('crepe',()=>keep(canvasMap(256,64,(g,w,h)=>{
  const r=random(5);g.fillStyle='#e3d3a4';g.fillRect(0,0,w,h);for(let i=0;i<360;i++){g.fillStyle=r()>.5?'#fff3cf50':'#a98f5838';g.fillRect(r()*w,r()*h,1+r()*1.6,6+r()*30)}
})))

// Card in a carton gets less of the light of the room the deeper down it is, and by the floor
function shaded(m){
  m.onBeforeCompile=s=>{s.uniforms.hullInv=hullOf
    s.vertexShader='varying vec3 cardAt;\n'+s.vertexShader.replace('#include <project_vertex>','cardAt=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    s.fragmentShader='varying vec3 cardAt;uniform mat4 hullInv;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      {vec3 p=(hullInv*vec4(cardAt,1.)).xyz,wn=inverseTransformDirection(normal,viewMatrix),n=normalize(mat3(hullInv)*wn);float o=mix(.55,1.,smoothstep(.0,.15,cardAt.y-.0225+max(0.,wn.y)*.2));
        if(abs(p.x)<.607&&p.z>-.807&&p.z<.727&&p.y<1.05&&p.y>-.02){float out_=max(p.x*n.x/.6*step(.585,abs(p.x)),max(-n.z*step(p.z,-.785),n.z*step(.705,p.z)));vec3 w=vec3(.6-abs(p.x),p.z+.8,.72-p.z);float a=min(w.x,min(w.y,w.z)),b=max(min(w.x,w.y),min(max(w.x,w.y),w.z));
          o=min(o*1.4,mix(mix(.48,1.,smoothstep(-.05,.95,p.y))*mix(.66,1.,smoothstep(.0,.16,b))*mix(.8,1.,smoothstep(0.,.10,p.y)),1.,smoothstep(.1,.5,out_)));}
        reflectedLight.indirectDiffuse*=min(1.,o);}`)}
  m.customProgramCacheKey=()=>'card-in-a-carton';return m
}
const MAKE={
  card:()=>shaded(new T.MeshStandardMaterial({name:'Corrugated card',map:shot('card-colour',true),normalMap:shot('card-normal'),roughnessMap:shot('card-rough'),normalScale:new T.Vector2(1.15,1.15),roughness:1.06,color:new T.Color(1.16,1.14,1.12),vertexColors:true})),
  edge:()=>shaded(new T.MeshStandardMaterial({name:'Corrugated card · cut',map:shot('edge-colour',true),normalMap:shot('edge-normal'),roughness:.96,color:new T.Color(1.5,1.45,1.4),vertexColors:true})),
  foil:()=>new T.MeshStandardMaterial({name:'Kitchen foil',color:0xe4e6e8,normalMap:shot('foil-normal'),normalScale:new T.Vector2(.85,.85),roughness:.21,metalness:1,envMapIntensity:1.25,vertexColors:true,side:T.DoubleSide}),
  tape:()=>new T.MeshPhysicalMaterial({name:'Parcel tape',color:0xc08a4a,roughness:.20,transparent:true,opacity:.50,depthWrite:false,clearcoat:.6,clearcoatRoughness:.16,normalMap:shot('foil-normal'),normalScale:new T.Vector2(.10,.10),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
  masking:()=>shaded(new T.MeshStandardMaterial({name:'Masking tape',map:crepe(),bumpMap:crepe(),bumpScale:.5,roughness:.9,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
}
// Kitchen scissors: they go in short bites, and a corner is never quite one
function cut(pts,seed){
  const r=random(seed),n=pts.length,out=[];for(let i=0;i<n;i++){
    const a=pts[i],b=pts[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.03){out.push(a);continue}
    const e=Math.min(.0045,l*.2)/l,k=Math.max(2,Math.round(l/.034)),A=Math.min(.0011,l*.004);out.push([a[0]+dx*e,a[1]+dy*e]);let o=0;for(let j=1;j<k;j++){o=o*.55+(r()-.5)*A*2;const t=e+(1-2*e)*j/k;out.push([a[0]+dx*t-dy/l*o,a[1]+dy*t+dx/l*o])}out.push([b[0]-dx*e,b[1]-dy*e])}
  return out
}
let sheets=0
// One material each for the whole room: they are asked for by name
export function stock(){const own={};return k=>own[k]??=MAKE[k]()}

export const V=(x,y,z)=>new T.Vector3(x,y,z)
export const place=(pos=[0,0,0],rot=[0,0,0],s=1)=>new T.Matrix4().compose(V(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(s,s,s))

// A cut that was meant to be a circle
export function wobbly(R,seed=1,n=26,rough=.07){
  const r=random(seed*977+5),a=r()*6,b=r()*6,c=r()*6,out=[]
  for(let i=0;i<n;i++){const t=i/n*Math.PI*2,k=1+rough*(Math.sin(2*t+a)+.6*Math.sin(3*t+b)+.35*Math.sin(5*t+c)+(r()-.5)*.5);out.push([Math.cos(t)*R*k,Math.sin(t)*R*k])}
  return out
}
export function craft(parent,name,mats){
  const lists={}
  const put=(k,g,m,tint)=>{
    if(g.index)g=g.toNonIndexed()
    for(const a of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(a))g.deleteAttribute(a)
    if(!g.attributes.color){const n=g.attributes.position.count,c=new T.Color(tint??0xffffff),v=new Float32Array(n*3);for(let i=0;i<n;i++)v.set([c.r,c.g,c.b],3*i);g.setAttribute('color',new T.BufferAttribute(v,3))}
    if(m)g.applyMatrix4(m);(lists[k]??=[]).push(g);return g
  }
  // pts and holes: [x,y] in the plane of the sheet; its good side faces +z
  function panel(pts,m,{holes=[],tint=0xffffff,key='card',depth=CARD,bend}={}){
    const no=++sheets,q=random(no*37+5),ox=q(),oy=q(),s=new T.Shape(cut(pts,no).map(p=>new T.Vector2(...p)));s.holes=holes.map((h,i)=>new T.Path(cut(h,no+91*i+7).map(p=>new T.Vector2(...p))))
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1,UVGenerator:{generateTopUV:(g,v,a,b,c)=>[a,b,c].map(i=>new T.Vector2(v[3*i]/SHEET+ox,v[3*i+1]/SHEET+oy)),generateSideWallUV:(g,v,a,b,c,d)=>[a,b,c,d].map(i=>new T.Vector2((v[3*i]+v[3*i+1]*.02)/CUT+ox,v[3*i+2]/depth))}}).translate(0,0,-depth/2),uv=g.attributes.uv,flat=g.index?g.toNonIndexed():g
    if(bend){const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=bend(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,...v)}g.computeVertexNormals()}
        const [a,b]=g.groups,pos=g.attributes.position,part=(q,u)=>{const o=new T.BufferGeometry();for(const [k,at] of Object.entries(g.attributes))o.setAttribute(k,new T.BufferAttribute(at.array.slice(q.start*at.itemSize,(q.start+q.count)*at.itemSize),at.itemSize));for(let i=0;i<q.count;i++)u(o.attributes.uv,i);return o}
    put(key,part(a,()=>{}),m,tint)
    put(key==='foil'?'foil':'edge',part(b,()=>{}),m,tint)
  }
  // Tape laid along a line on a surface: p, q ends, n the way out
  function tape(p,q,n,w=.048,key='tape',tint=0xffffff,lift=.0012){
    const a=V(...p),b=V(...q),N=V(...n).normalize(),d=b.clone().sub(a),l=d.length();d.normalize();const s=N.clone().cross(d).multiplyScalar(w/2),c=[a.clone().add(s),b.clone().add(s),b.clone().sub(s),a.clone().sub(s)].map(v=>v.addScaledVector(N,lift))
    const g=new T.BufferGeometry(),o=[0,2,1,0,3,2],U=[[0,1],[l/.12,1],[l/.12,0],[0,0]]
    g.setAttribute('position',new T.Float32BufferAttribute(o.flatMap(i=>c[i].toArray()),3));g.setAttribute('normal',new T.Float32BufferAttribute(o.flatMap(()=>N.toArray()),3));g.setAttribute('uv',new T.Float32BufferAttribute(o.flatMap(i=>U[i]),2))
    put(key,g,null,tint)
  }
  const solid=(key,g,m,tint,scale=1)=>{const uv=g.attributes.uv;if(uv&&scale!==1)for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*scale,uv.getY(i)*scale);put(key,g,m,tint)}
  function finish(){
    const out=[]
    for(const [k,l] of Object.entries(lists)){const g=mergeGeometries(l);l.forEach(q=>q.dispose());const o=new T.Mesh(g,mats(k));o.name=name+' · '+k;o.castShadow=k!=='tape';o.receiveShadow=true;if(k==='tape')o.renderOrder=2;parent.add(o);out.push(o)}
    for(const k of Object.keys(lists))delete lists[k];return out
  }
  return {panel,tape,solid,put,finish}
}

// Wax crayon: several passes, never quite on top of each other, skipping over the ribs
export function crayon(g,pts,c,w=7,passes=3,seed=3){
  const r=random(seed*131+pts.length);g.save();g.strokeStyle=c;g.lineCap=g.lineJoin='round'
  for(let j=0;j<passes;j++){g.globalAlpha=.42;g.lineWidth=w*(.55+r()*.6);g.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];g.lineTo(x+(r()-.5)*w*.9,y+(r()-.5)*w*.9)}g.stroke()}
  g.restore()
}
export function waxy(g,w,h,seed=9,amount=.5){   // take the wax off where the paper is low
  const r=random(seed);g.save();g.globalCompositeOperation='destination-out'
  for(let i=0;i<w*h*.018*amount;i++){g.globalAlpha=.25+r()*.6;g.fillRect(r()*w,r()*h,1+r()*2.2,1+r()*1.6)}g.restore()
}
export function decal(parent,map,w,h,m,name='Crayon'){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({name,map,transparent:true,roughness:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}))
  o.applyMatrix4(m);o.name=name;o.receiveShadow=true;o.renderOrder=1;parent.add(o);return o
}
