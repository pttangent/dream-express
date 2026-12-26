// Runs inside the page, for tools/catalogue.mjs: takes one thing out of a room, stands it on a plain ground in soft
// light and photographs it, or writes it as a .glb. The room is built by its own code; nothing is modelled here.
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'

let world,renderer,studio
const path=o=>{if(!o.isObject3D)return o.name;const l=[];for(;o&&o.type!=='Scene';o=o.parent)if(o.name)l.push(o.name);return l.reverse().join('/')}
const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
export async function open(room,closed,raw){
  renderer=study.renderer;renderer.setAnimationLoop(null);if(raw)return true
  world=closed?await (await import('/src/world.js')).buildWorld(room,{value:1},false,renderer,study.samples):study.current
  if(closed)for(let i=0;i<4;i++)world.tick?.(i*.05,study.player,false)
  world.scene.updateMatrixWorld(true);return true
}
const list=()=>{const l=[];world.scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.geometry?.attributes.position&&o.name!=='glint')l.push(o)});return l}

// which piece every corner of a mesh belongs to: corners at one place are one corner
const known=new WeakMap()
function pieces(g){
  if(known.has(g))return known.get(g)
  const P=g.attributes.position,n=P.count,I=g.index,up=new Int32Array(n),seen=new Map(),v=new T.Vector3()
  for(let i=0;i<n;i++)up[i]=i
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)up[a]=b}
  for(let i=0;i<n;i++){v.fromBufferAttribute(P,i);const k=Math.round(v.x*5e3)+','+Math.round(v.y*5e3)+','+Math.round(v.z*5e3),q=seen.get(k);if(q===undefined)seen.set(k,i);else join(i,q)}
  const m=I?I.count:n,at=i=>I?I.getX(i):i
  for(let i=0;i<m;i+=3){join(at(i),at(i+1));join(at(i),at(i+2))}
  const box=new Map();for(let i=0;i<n;i++){const r=root(i);up[i]=r;let b=box.get(r);if(!b)box.set(r,b=new T.Box3());b.expandByPoint(v.fromBufferAttribute(P,i))}
  const out={of:up,box};known.set(g,out);return out
}
const boxed=b=>b&&new T.Box3(new T.Vector3(...b.slice(0,3)),new T.Vector3(...b.slice(3)))
// the part of a mesh inside a box, cut clean: for what runs the whole length of a room
function clipped(g,matrix,box){
  const names=Object.keys(g.attributes),I=g.index,n=I?I.count:g.attributes.position.count,out=Object.fromEntries(names.map(k=>[k,[]])),v=new T.Vector3()
  const read=i=>{const o={};for(const k of names){const a=g.attributes[k];o[k]=Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))}v.fromArray(o.position).applyMatrix4(matrix);o.w=v.toArray();return o}
  const mix=(a,b,t)=>{const o={};for(const k in a)o[k]=a[k].map((x,j)=>x+(b[k][j]-x)*t);return o}
  for(let i=0;i<n;i+=3){
    let q=[0,1,2].map(k=>read(I?I.getX(i+k):i+k))
    for(let a=0;a<3&&q.length;a++)for(const [s,l] of [[1,box.min.getComponent(a)],[-1,box.max.getComponent(a)]]){const r=[];q.forEach((x,k)=>{const y=q[(k+1)%q.length],dx=s*(x.w[a]-l),dy=s*(y.w[a]-l);if(dx>=0)r.push(x);if(dx*dy<0)r.push(mix(x,y,dx/(dx-dy)))});q=r}
    for(let k=2;k<q.length;k++)for(const x of [q[0],q[k-1],q[k]])for(const m of names)out[m].push(...x[m])
  }
  if(!out.position.length)return null
  const h=new T.BufferGeometry();for(const k of names)h.setAttribute(k,new T.Float32BufferAttribute(out[k],g.attributes[k].itemSize));return h
}
// pick: [{of: what the path of the mesh must match, not, box: x0 y0 z0 x1 y1 z1 in the room, cut: triangles rather than whole pieces, clip: cut clean at the box, one: which instance}]
function gather(pick,dynamic){
  const out=[],c=new T.Vector3(),m=new T.Matrix4()
  for(let q of [pick].flat()){
    if(q.with){const b=new T.Box3();for(const p of out)b.union((p.g.boundingBox??(p.g.computeBoundingBox(),p.g.boundingBox)).clone().applyMatrix4(p.matrix));q={...q,box:[...b.min.toArray(),...b.max.toArray()],slack:.06}}
    let had=null
    const of=new RegExp(q.of??'.','i'),not=q.not&&new RegExp(q.not,'i'),box=boxed(q.box),slack=box&&box.clone().expandByScalar(q.slack??.03)
    for(const o of list()){
      const name=path(o)||'';if(!of.test(name)||not?.test(name)||!q.hidden&&!shown(o))continue
      const mats=[o.material].flat(),g=o.geometry
      if(q.no&&mats.some(x=>new RegExp(q.no,'i').test(x.name)))continue
      const take=(matrix,groups)=>{
        if(!box){out.push({g,matrix,o});return}
        const wide=g.boundingBox??(g.computeBoundingBox(),g.boundingBox)
        if(!wide.clone().applyMatrix4(matrix).intersectsBox(slack))return
        if(q.clip){const h=clipped(g,matrix,box);if(h)out.push({g:h,matrix,o,cut:true});return}
        const all=wide.clone().applyMatrix4(matrix);if(slack.containsBox(all)&&!q.min){out.push({g,matrix,o});return}
        const I=g.index,n=I?I.count:g.attributes.position.count,at=i=>I?I.getX(i):i,keep=[],P=g.attributes.position
        if(q.cut)for(let i=0;i<n;i+=3){c.set(0,0,0);for(let k=0;k<3;k++)c.add(m_.fromBufferAttribute(P,at(i+k)));if(box.containsPoint(c.divideScalar(3).applyMatrix4(matrix)))keep.push(at(i),at(i+1),at(i+2))}
        else{
          const {of:part,box:B}=pieces(g),good=new Map();for(const [k,b] of B){const w=b.clone().applyMatrix4(matrix),s=w.getSize(new T.Vector3());good.set(k,box.containsPoint(w.getCenter(c))&&slack.containsBox(w)&&(!q.min||Math.max(s.x,s.y,s.z)>=q.min)&&(!q.max||Math.max(s.x,s.y,s.z)<=q.max))}
          for(let i=0;i<n;i+=3)if(good.get(part[at(i)]))keep.push(at(i),at(i+1),at(i+2))
        }
        if(!keep.length)return
        const h=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))h.setAttribute(k,a);h.setIndex(keep);if(!mats[1])h.groups=[];else{h.clearGroups();h.addGroup(0,keep.length,0)}
        out.push({g:h,matrix,o,cut:true})
      }
      if(o.isInstancedMesh){let k=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const w=o.matrixWorld.clone().multiply(m);if(box&&!box.containsPoint((g.boundingBox??(g.computeBoundingBox(),g.boundingBox)).getCenter(c).applyMatrix4(w)))continue;if(q.one!==undefined&&(had??=new Map()).get(o.name)>=1)continue;if(q.one!==undefined&&k++!==q.one)continue;had?.set(o.name,1);const tint=o.instanceColor?new T.Color().fromArray(o.instanceColor.array,i*3):null;out.push({g,matrix:w,o,tint,i})}}
      else take(o.matrixWorld.clone())
    }
  }
  return out
}
const m_=new T.Vector3()
// The material the thing has in its room, but lit only by what is in here: the light that was worked out for its old place is left out
const bare=new Map()
function alone(m){
  if(bare.has(m))return bare.get(m)
  let c=m
  if(m.isMeshStandardMaterial){
    c=m.clone();c.envMap=null;c.envMapIntensity=Math.min(1,m.envMapIntensity||1)
    const was=m.onBeforeCompile,key=m.customProgramCacheKey()
    c.defines={...m.defines}
    c.onBeforeCompile=function(s,r){
      was.call(m,s,r)
      s.fragmentShader=s.fragmentShader.replace(/irradiance\+=PI\*(diffuseField|field)[^;]*;/g,'').replace(/iblIrradiance=vec3\(0\.\);/g,'').replace(/radiance\*=clamp\(dot\(field[^;]*;/g,'').replace(/reflectVec=normalize\(mix\(normalize\((aWorld|rWorld)[^;]*;/g,'')
        .replace(/vec3 field=(aField|rField)\(\);/g,'vec3 field=vec3(.3);')
      for(const k of ['uWarm','uFire','uGlow'])if(s.uniforms[k]&&typeof s.uniforms[k].value==='number')s.uniforms[k]={value:0}
    }
    c.customProgramCacheKey=()=>key+'-alone'
  }
  bare.set(m,c);return c
}
// one of many: what is kept for each of them, for this one
function single(p){
  if(p.i===undefined||!Object.values(p.g.attributes).some(a=>a.isInstancedBufferAttribute))return p.g
  const h=new T.BufferGeometry();h.setIndex(p.g.index);for(const g of p.g.groups)h.addGroup(g.start,g.count,g.materialIndex)
  for(const [k,a] of Object.entries(p.g.attributes)){if(!a.isInstancedBufferAttribute){h.setAttribute(k,a);continue}const v=new a.array.constructor(a.itemSize);for(let j=0;j<a.itemSize;j++)v[j]=a.array[p.i*a.itemSize+j];h.setAttribute(k,new T.InstancedBufferAttribute(v,a.itemSize,a.normalized))}
  return h
}
function meshes(parts,make,flat){
  const root=new T.Group()
  for(const p of parts){
    const mats=[p.o.material].flat().map(m=>{const c=make(m,p);if(p.tint&&c.color){const t=c===m?c:c.clone();if(t!==c){t.onBeforeCompile=c.onBeforeCompile;t.customProgramCacheKey=c.customProgramCacheKey}t.color.multiply(p.tint);return t}return c})
    const x=p.plant||p.i!==undefined?new T.InstancedMesh(single(p),p.o.material.length?mats:mats[0],1):p.o.isPoints?new T.Points(p.g,mats[0]):new T.Mesh(p.g,p.o.material.length?mats:mats[0])
    if(x.isInstancedMesh)x.setMatrixAt(0,p.matrix);else{x.matrixAutoUpdate=false;x.matrix.copy(p.matrix)}x.castShadow=p.o.castShadow||!mats[0].transparent;x.receiveShadow=!flat;x.customDepthMaterial=p.o.customDepthMaterial;x.renderOrder=p.o.renderOrder;x.name=p.o.name;x.frustumCulled=false
    root.add(x)
  }
  root.updateMatrixWorld(true);return root
}
const corners=parts=>{const l=[],v=new T.Vector3();for(const p of parts){const g=p.g,P=g.attributes.position,I=g.index,n=I?I.count:P.count,step=Math.max(1,Math.floor(n/60000));for(let i=0;i<n;i+=step)l.push(v.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(p.matrix).clone())}return l}
// how large it is, whichever way it has been turned about the upright
function measure(parts){
  const l=corners(parts),b=new T.Box3().setFromPoints(l);let best=null
  for(let d=0;d<90;d+=1.5){const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of l){const x=v.x*c-v.z*s,z=v.x*s+v.z*c;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    const area=(x1-x0+.002)*(z1-z0+.002);if(!best||area<best.area-1e-7)best={area,w:x1-x0,d:z1-z0}}
  const tri=parts.reduce((n,p)=>n+(p.o.isPoints?0:(p.g.index?p.g.index.count:p.g.attributes.position.count)/3),0)
  return {box:b,size:[Math.max(best.w,best.d),b.max.y-b.min.y,Math.min(best.w,best.d)].map(v=>+v.toFixed(3)),triangles:Math.round(tri),corners:l}
}
const nice=v=>{const p=10**Math.floor(Math.log10(v));return [1,2,5,10].map(k=>k*p).filter(k=>k<=v).at(-1)}
const word=v=>v<.01?+(v*1000).toFixed(0)+' mm':v<1?+(v*100).toFixed(1)+' cm':+v.toFixed(1)+' m'

function setup(){
  if(studio)return studio
  const scene=new T.Scene(),pm=new T.PMREMGenerator(renderer);scene.background=new T.Color(0xd8d7d2)
  scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.62
  const key=new T.DirectionalLight(0xfff4e6,2.5),rim=new T.DirectionalLight(0xdfe9ff,.7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0004
  const ground=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xd3d2cc,roughness:.95}));ground.receiveShadow=true
  ground.material.onBeforeCompile=s=>{s.vertexShader='varying vec2 vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position.xz;');s.fragmentShader='varying vec2 vG;\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-smoothstep(.45,1.,length(vG));')};ground.material.transparent=true
  scene.add(key,key.target,rim,rim.target,ground)
  return studio={scene,key,rim,ground,cam:new T.PerspectiveCamera(20,1,.01,500)}
}
function shoot(root,b,entry,size=320,ss=3){
  const {scene,key,rim,ground,cam}=setup(),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),R=Math.max(.004,s.length()/2)
  const side=Math.sign(c.x)||1,from=new T.Vector3(...(entry.from??[entry.free?.7:-side*.9,.55,.85])).normalize().applyAxisAngle(new T.Vector3(0,1,0),(entry.turn??0)*Math.PI/180),l=[]
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])l.push(new T.Vector3(x,y,z))
  const pts=entry.corners??l
  scene.add(root);const wall=!!entry.wall;ground.visible=!wall;ground.position.set(c.x,b.min.y-R*.002,c.z);ground.scale.setScalar(R*5.5)
  // as near as it will go, with room for the bar below it
  const fov=20,t=Math.tan(fov*Math.PI/360),q=new T.Vector3(),look=new T.PerspectiveCamera();let D=R/t*1.4,aim=c.clone()
  for(let i=0;i<6;i++){
    look.position.copy(aim).addScaledVector(from,D);look.up.set(0,Math.abs(from.y)>.98?0:1,Math.abs(from.y)>.98?-1:0);look.lookAt(aim);look.updateMatrixWorld();const inv=look.matrixWorldInverse.copy(look.matrixWorld).invert()
    let x0=9e9,x1=-9e9,y0=9e9,y1=-9e9;for(const p of pts){q.copy(p).applyMatrix4(inv);const k=1/(-q.z*t);x0=Math.min(x0,q.x*k);x1=Math.max(x1,q.x*k);y0=Math.min(y0,q.y*k);y1=Math.max(y1,q.y*k)}
    const X=new T.Vector3().setFromMatrixColumn(look.matrixWorld,0),Y=new T.Vector3().setFromMatrixColumn(look.matrixWorld,1);aim.addScaledVector(X,(x0+x1)/2*t*D).addScaledVector(Y,((y0+y1)/2-.06)*t*D);D*=Math.max(x1-x0,(y1-y0)*1.07)/2/.86}
  cam.fov=fov;cam.position.copy(aim).addScaledVector(from,D);cam.up.copy(look.up);cam.lookAt(aim);cam.near=Math.max(.001,D-R*8);cam.far=D+R*12;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const X=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),lit=from.clone().addScaledVector(X,-.75);lit.y=Math.max(lit.y,.2)+.85
  key.target.position.copy(c);key.position.copy(c).addScaledVector(lit.normalize(),R*6);rim.target.position.copy(c);rim.position.copy(c).addScaledVector(from,-R*4).addScaledVector(X,R*4);rim.position.y+=R*3
  Object.assign(key.shadow.camera,{left:-R*1.7,right:R*1.7,top:R*1.7,bottom:-R*1.7,near:R*.5,far:R*14});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=R*.006;key.shadow.needsUpdate=true
  const e0=renderer.toneMappingExposure,auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=true;renderer.toneMappingExposure=(entry.ev??1)*1.02
  const n=size*ss;renderer.setPixelRatio(1);renderer.setSize(n,n,false);renderer.setRenderTarget(null);renderer.render(scene,cam)
  const out=document.createElement('canvas');out.width=out.height=size;const g=out.getContext('2d');g.imageSmoothingQuality='high'
  // halved until it is nearly there, so that fine work does not break up
  let src=renderer.domElement,w=n;while(w>size*2){const h=document.createElement('canvas');h.width=h.height=w/2|0;const x=h.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,h.width,h.height);src=h;w=h.width}
  g.drawImage(src,0,0,size,size)
  // the bar: so long is that at the middle of the thing
  const perM=size/(2*t*D),L=nice(size*.36/perM),px=L*perM,k=size/320;g.fillStyle='rgba(35,35,33,.86)';const y=size-14*k,x=10*k;g.fillRect(x,y,px,3*k);g.fillRect(x,y-4*k,1.5*k,7*k);g.fillRect(x+px-1.5*k,y-4*k,1.5*k,7*k);g.font='600 '+12*k+'px "Segoe UI",sans-serif';g.fillText(word(L),x+px+6*k,y+5*k)
  scene.remove(root);renderer.toneMappingExposure=e0;renderer.shadowMap.autoUpdate=auto
  return out
}
// One plant, cut as fine as it goes, standing where the room is bright: its own material asks the room for the light of the sky
async function plant([name,stage]){
  const grow=await import('/src/floraPlants.js');let mat=null;world.scene.traverse(o=>{if(!mat&&o.isInstancedMesh&&o.material.name==='flora'&&o.geometry.attributes.aPart)mat=o.material})
  const g=grow[name](7,stage).cut(0),one=(v,k)=>new T.InstancedBufferAttribute(new Float32Array(v),k),tone={cosmos:[.98,.52,.70],poppy:[1.02,.44,.05],shoot:[1.02,.80,.82]}[name]??[1,1,1]
  g.setAttribute('aPlant',one([...tone,.4],4));g.setAttribute('aGrow',one([-1,.5,0],3))
  const matrix=new T.Matrix4().makeTranslation(0,0,-4);return [{g,matrix,plant:true,o:{material:mat,castShadow:true,name}}]
}
// The coat is kept as distances to its cloth; its surface is found again here, and painted from the four sides it was painted from
async function coat(){
  const [nx,ny,nz]=[97,245,56],h=.0075,at=[-.36,-.015,-.21],d=new Uint8Array(await (await fetch('/last/coat.bin')).arrayBuffer()),D=(x,y,z)=>d[x+nx*(y+ny*z)]/255*.12-.03
  const img=await createImageBitmap(await (await fetch('/last/coat.webp')).blob()),c=new OffscreenCanvas(img.width,img.height).getContext('2d');c.drawImage(img,0,0);const px=c.getImageData(0,0,img.width,img.height).data
  const paint=(u,v)=>{const x=Math.min(img.width-1,Math.max(0,u*img.width|0)),y=Math.min(img.height-1,Math.max(0,(1-v)*img.height|0)),i=(y*img.width+x)*4;return [0,1,2].map(k=>(px[i+k]/255)**2.2)}
  const P=[],N=[],C=[],I=[],id=new Int32Array(nx*ny*nz).fill(-1),K=(x,y,z)=>x+nx*(y+ny*z),step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const v=[];let s=0;for(let k=0;k<8;k++){v[k]=D(x+(k&1),y+(k>>1&1),z+(k>>2));s+=v[k]<0}
    if(!s||s===8)continue
    let q=[0,0,0],n=0;for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b)&&(v[a]<0)!==(v[a|b]<0)){const t=v[a]/(v[a]-v[a|b]);q[0]+=(a&1)+(b===1?t:0);q[1]+=(a>>1&1)+(b===2?t:0);q[2]+=(a>>2)+(b===4?t:0);n++}
    q=q.map(w=>w/n);const g=[v[1]+v[3]+v[5]+v[7]-v[0]-v[2]-v[4]-v[6],v[2]+v[3]+v[6]+v[7]-v[0]-v[1]-v[4]-v[5],v[4]+v[5]+v[6]+v[7]-v[0]-v[1]-v[2]-v[3]],l=Math.hypot(...g)||1,f=g.map(w=>w/l)
    const p=[at[0]+(x+q[0])*h,at[1]+(y+q[1])*h,at[2]+(z+q[2])*h];id[K(x,y,z)]=P.length/3;P.push(...p);N.push(...f)
    const w=step(.36,.60,Math.abs(f[2])/(Math.abs(f[0])+Math.abs(f[2])+1e-4)),V=(p[1]-.895)/1.85+.5,cl=t=>Math.min(.498,Math.max(-.498,t)),A=paint(((f[2]>0?0:1)+.5+cl(p[0]*(f[2]>0?1:-1)/.925))/4,V),B=paint(((f[0]>0?2:3)+.5+cl(p[2]*(f[0]>0?-1:1)/.925))/4,V);C.push(...A.map((a,k)=>(B[k]+(a-B[k])*w)*1.9))
  }
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const o=D(x,y,z)<0
    for(const [e,u,w] of [[[1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[0,0,1],[1,0,0]],[[0,0,1],[1,0,0],[0,1,0]]]){if(D(x+e[0],y+e[1],z+e[2])<0===o)continue
      const a=id[K(x,y,z)],b=id[K(x-u[0],y-u[1],z-u[2])],c=id[K(x-u[0]-w[0],y-u[1]-w[1],z-u[2]-w[2])],f=id[K(x-w[0],y-w[1],z-w[2])];if([a,b,c,f].includes(-1))continue;o?I.push(a,b,c,a,c,f):I.push(a,c,b,a,f,c)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I)
  return [{g,matrix:new T.Matrix4(),o:{material:new T.MeshStandardMaterial({name:'coat',vertexColors:true,roughness:.92,side:T.DoubleSide}),castShadow:true,name:'coat'}}]
}
// What is only made when it is worn: the frame of the helmet, cut for a page of ordinary shape
async function made(){
  const {visor}=await import('/src/visor.js');let foil;world.scene.traverse(o=>{if(!foil&&o.material?.name==='Kitchen foil')foil=o.material})
  const v=visor(world.scene,foil),cam=new T.PerspectiveCamera(62,1.5,.01,10);cam.updateMatrixWorld();v.tick(cam,1,.01,1);world.scene.updateMatrixWorld(true)
  return gather([{of:'Inside the helmet/Helmet'}])
}
const partsOf=async e=>e.made?made():e.plant?plant(e.plant):e.field?coat():gather(e.pick)
export async function photograph(entry,{size=320,quality=.8}={}){
  const parts=await partsOf(entry);if(!parts.length)return {error:'nothing found'}
  const m=measure(parts),root=meshes(parts,alone,entry.flat)
  // what works out its own dim light is shown as if more of it came in
  const dim=entry.gain?[...new Set(parts.map(p=>p.o.material.uniforms?.gain).filter(Boolean))]:[];for(const u of dim)u.value*=entry.gain
  const canvas=shoot(root,m.box,{...entry,corners:m.corners.length>4000?m.corners.filter((_,i)=>i%Math.ceil(m.corners.length/4000)===0):m.corners},size)
  for(const u of dim)u.value/=entry.gain
  const names=[...new Set(parts.flatMap(p=>[p.o.material].flat().map(x=>x.name).filter(Boolean)))],meshed=[...new Set(parts.map(p=>path(p.o)))]
  return {size:m.size,at:m.box.getCenter(new T.Vector3()).toArray().map(v=>+v.toFixed(2)),triangles:m.triangles,parts:parts.length,materials:names,meshes:meshed.slice(0,12),picture:canvas.toDataURL('image/webp',quality)}
}
// a ball and a slab of one material
export async function swatch(entry,{size=320,quality=.8}={}){
  const mat=await make(entry),root=new T.Group(),r=.16*(entry.scale??1)
  const ball=new T.SphereGeometry(r,96,64),slab=new T.BoxGeometry(r*2.6,r*2.6,r*.14,1,1,1);ball.translate(-r*.1,r,r*1.25);slab.rotateX(-.28).translate(r*.6,r*1.32,-r*.55)
  for(const g of [ball,slab]){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){const n=[N.getX(i),N.getY(i),N.getZ(i)].map(Math.abs);if(g===slab)U.setXY(i,P.getX(i),P.getY(i));else U.setXY(i,(U.getX(i)-.25)*2*Math.PI*r,(U.getY(i)-.5)*Math.PI*r)}g.setAttribute('uv1',U.clone());const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;root.add(o)}
  root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),canvas=shoot(root,b,{from:[-.25,.32,1],...entry},size)
  return {picture:canvas.toDataURL('image/webp',quality)}
}
const pictures=new Map()
const picture=(url,srgb)=>{if(!pictures.has(url+srgb))pictures.set(url+srgb,new T.TextureLoader().loadAsync(url).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}));return pictures.get(url+srgb)}
async function make(q){
  const m=new T.MeshPhysicalMaterial({color:q.color??0xffffff,roughness:q.rough??.6,metalness:q.metal??0,...q.extra})
  const get=async(k,url,srgb)=>{const t=(await picture(url,srgb)).clone();t.repeat.setScalar(q.repeat??1);t.needsUpdate=true;m[k]=t}
  if(q.map)await get('map',q.map,true);if(q.normal){await get('normalMap',q.normal,false);m.normalScale.set(q.bump??1,q.flip?-(q.bump??1):q.bump??1)}if(q.roughness)await get('roughnessMap',q.roughness,false)
  if(q.boost)m.color.multiplyScalar(q.boost)
  if(q.scan){
    const {scan}=await import('/src/surface.js'),pic=scan(q.scan);await new Promise(r=>{const t=setInterval(()=>{if(pic.image?.width){clearInterval(t);r()}},30)})
    m.onBeforeCompile=s=>{s.uniforms.uPic={value:pic};s.vertexShader='varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');s.fragmentShader='varying vec2 vS;uniform sampler2D uPic;\n'+s.fragmentShader.replace('#include <map_fragment>','vec3 pic_=texture2D(uPic,vS/'+(q.over??.6).toFixed(3)+').rgb;diffuseColor.rgb*=1.+.9*(pic_.r-.5);').replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness+.5*(pic_.g-.5),.05,1.);')};m.customProgramCacheKey=()=>'scan'+q.scan+q.over
  }
  if(q.aged){const {aged,fieldUniforms,FIELD}=await import('/src/patina.js'),x=new T.MeshStandardMaterial({color:q.color,roughness:q.rough,metalness:q.metal??0,...q.extra});if(q.emit)x.emissive.setHex(q.emit)
    aged(x,q.aged,{much:1,dust:.4,...q.look});const pat=x.userData.patina
    x.onBeforeCompile=s=>{Object.assign(s.uniforms,fieldUniforms({}),pat.uniforms)
      s.vertexShader='varying vec3 dWorld,vOwn;varying vec4 vRub;\n'+s.vertexShader.replace('#include <project_vertex>','dWorld=(modelMatrix*vec4(transformed,1.)).xyz;vOwn=position;vRub=vec4(uv*3.,.3,.3);\n#include <project_vertex>')
      s.fragmentShader='varying vec3 dWorld;varying vec4 vRub;\n'+pat.head+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+pat.body)};x.customProgramCacheKey=()=>'aged'+pat.key
    if(q.sheet){const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,8,8);x.map=new T.CanvasTexture(c)}
    return x}
  return m
}
export const release=()=>{for(const m of bare.values())if(!m.isShaderMaterial)m.dispose();bare.clear()}
// What there is in a room: every mesh, in heaps of pieces that lie near one another. To find the boxes in objects.mjs with
export function survey(of='.',gap=.02,box){
  const q=[],B=boxed(box);for(const o of list()){if(!new RegExp(of,'i').test(path(o))||!shown(o)||o.isInstancedMesh)continue;const {box:b}=pieces(o.geometry);for(const x of b.values()){const w=x.clone().applyMatrix4(o.matrixWorld);if(!B||B.containsBox(w))q.push({b:w,n:new Set([path(o)]),c:1})}}
  for(let done=false;!done;){done=true;for(let i=0;i<q.length;i++){for(let j=i+1;j<q.length;j++)if(q[i].b.clone().expandByScalar(gap).intersectsBox(q[j].b)){q[i].b.union(q[j].b);q[i].c+=q[j].c;for(const n of q[j].n)q[i].n.add(n);q.splice(j,1);j--;done=false}}}
  return q.sort((a,b)=>b.b.min.z-a.b.min.z).map(x=>[...x.b.min.toArray(),...x.b.max.toArray()].map(v=>v.toFixed(2)).join(' ')+'  '+x.c+'  '+[...x.n].join(' | ').slice(0,200))
}

// As a .glb: the same shapes with ordinary materials. What a shader draws (wear, weave, grout) stays behind; pictures come along
const plain=new Map()
// two rooms keep the roughness in the blue of the normal map: taken apart, the way a .glb wants it
const apart=new Map()
function split(t){
  if(apart.has(t.source))return apart.get(t.source)
  const w=t.image.width,h=t.image.height,read=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});read.drawImage(t.image,0,0)
  const a=read.getImageData(0,0,w,h),b=new ImageData(w,h);for(let i=0;i<a.data.length;i+=4){const x=a.data[i]/127.5-1,y=a.data[i+1]/127.5-1,r=a.data[i+2];b.data[i]=255;b.data[i+1]=Math.min(255,r*2);b.data[i+2]=255;b.data[i+3]=255;a.data[i+2]=127.5+127.5*Math.sqrt(Math.max(0,1-x*x-y*y))}
  const made=d=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(d,0,0);const q=t.clone();q.source=new T.Source(c);q.channel=0;q.needsUpdate=true;return q},out=[made(a),made(b)];apart.set(t.source,out);return out
}
const kin=m=>/^(analog|trauma)-/.exec(m.customProgramCacheKey?.()??'')?.[1]
// how often the picture repeats, where the shader says it and not the material
const often=m=>{if(kin(m)!=='analog')return 1;const s={vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>',uniforms:{}};m.onBeforeCompile(s);return +(/tU=aUv\*([\d.]+)/.exec(s.fragmentShader)?.[1]??1)}
function ordinary(m,p){
  if(plain.has(m))return plain.get(m)
  const c=new T.MeshStandardMaterial({name:m.name||p.o.name,color:m.color??0xb9b9b4,roughness:m.roughness??.4,metalness:m.metalness??0,transparent:!!m.transparent&&!m.isShaderMaterial,opacity:m.isShaderMaterial?1:m.opacity??1,side:m.side,alphaTest:m.alphaTest??0,vertexColors:!!m.vertexColors})
  for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[k]?.image){const t=m[k].clone();t.channel=0;c[k]=t}
  if(m.normalScale)c.normalScale.copy(m.normalScale);if(m.emissive){c.emissive.copy(m.emissive);c.emissiveIntensity=m.emissiveIntensity}
  if(kin(m)&&c.normalMap?.image){[c.normalMap,c.roughnessMap]=split(m.normalMap);c.metalnessMap=c.roughnessMap}
  if(kin(m)==='analog'){c.color.multiplyScalar(2);if(m.name==='veneer')c.color.multiply(new T.Color().setRGB(.205,.112,.062))}
  if(m.isMeshBasicMaterial){c.emissive.copy(m.color).multiplyScalar(.6);c.color.multiplyScalar(.4)}
  if(m.isShaderMaterial){c.color.set(/glass|pane/i.test(m.name)?0x9fb0b8:0x808080);c.roughness=.1}
  plain.set(m,c);return c
}
export async function glb(entry){
  const parts=(await partsOf(entry)).filter(p=>!p.o.isPoints&&!/contact|glint|shadow/i.test(p.o.name+[p.o.material].flat()[0].name));if(!parts.length)return {error:'nothing found'}
  const m=measure(parts),c=m.box.getCenter(new T.Vector3()),shift=new T.Matrix4().makeTranslation(-c.x,-m.box.min.y,-c.z),root=new T.Group();root.name=entry.id
  for(const p of parts){
    // only the corners that are used, in metres, standing on the ground at the origin
    const M=shift.clone().multiply(p.matrix),src=p.g,I=src.index,n=I?I.count:src.attributes.position.count,map=new Map(),idx=[];for(let i=0;i<n;i++){const v=I?I.getX(i):i;if(!map.has(v))map.set(v,map.size);idx.push(map.get(v))}
    const h=new T.BufferGeometry(),copy=(a,k)=>{const f=new Float32Array(map.size*k);for(const [v,t] of map)for(let j=0;j<k;j++)f[t*k+j]=a.getComponent(v,j);return new T.BufferAttribute(f,k)}
    h.setAttribute('position',copy(src.attributes.position,3));if(src.attributes.normal)h.setAttribute('normal',copy(src.attributes.normal,3))
    const mats=[p.o.material].flat(),mat=mats[0],uv=mat.map?.channel||mat.normalMap?.channel?src.attributes.uv1:src.attributes.uv;if(uv&&(mat.map||mat.normalMap)){h.setAttribute('uv',copy(uv,2));const k=often(mat);if(k!==1)for(let j=0;j<h.attributes.uv.array.length;j++)h.attributes.uv.array[j]*=k}if(src.attributes.color&&mat.vertexColors)h.setAttribute('color',copy(src.attributes.color,Math.min(4,src.attributes.color.itemSize)))
    h.setIndex(idx);if(mats.length>1&&!p.cut)for(const g of src.groups)h.addGroup(g.start,g.count,g.materialIndex);if(!h.attributes.normal)h.computeVertexNormals();h.applyMatrix4(M);h.normalizeNormals()
    if(M.determinant()<0){const a=h.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}
    const tone=p.i!==undefined&&src.attributes.aTone,tint=p.tint??(tone&&new T.Color(tone.getX(p.i),tone.getY(p.i),tone.getZ(p.i))),made=mats.map(x=>{const y=ordinary(x,p);if(!tint||tone&&!/skin|veneer/.test(x.name))return y;const z=y.clone();z.color.multiply(tint);return z}),o=new T.Mesh(h,mats.length>1&&h.groups.length?made:made[0]);o.name=p.o.name||entry.id;root.add(o)
  }
  const buf=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,maxTextureSize:2048}),u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768))
  return {data:btoa(s),size:m.size,triangles:m.triangles}
}
