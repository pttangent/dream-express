import {clothUV,textile,quiltPrint,plaid} from './bedroomTextiles.js'
import {seatedBear} from './bedroomPlush.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {objects} from './objects.js'

const BED={
  cx:-1.835,head:-2.405,foot:-.405,
  x0:-2.47,x1:-1.20,z0:-2.43,z1:-.38,
  quiltX0:-2.445,quiltX1:-1.225,quiltZ0:-2.34,quiltZ1:-.46
}
function mesh(scene,name,geometry,material){
  const object=new T.Mesh(geometry,material)
  object.name=name;object.castShadow=true;object.receiveShadow=true
  scene.add(object);return object
}

function addWood(scene){
  const b=objects(scene,'Bed wood'),{box,cyl,bulb,solid}=b
  const walnut=0x5a2f1c,dark=0x3f2117,light=0x714229
  const posts=[[-2.46,BED.head,1.10],[-1.21,BED.head,1.10],
    [-2.46,BED.foot,.64],[-1.21,BED.foot,.64]]
  for(const [x,z,h] of posts){
    const base=.022+h/2
    const head=z===BED.head
    cyl(dark,x,base,z,.057,.073,h,'wood',undefined,32)
    cyl(walnut,x,.10,z,.098,.086,.10,'wood',undefined,32)
    cyl(light,x,base+h*.37,z,.071,.046,.045,'wood',undefined,32)
    bulb(light,[x,head?1.16:.71,z],[head ? .064 : .048,head ? .07 : .052,head ? .064 : .048],'wood')
  }
  box(walnut,BED.cx,1.055,BED.head,1.37,.08,.10,.028,'wood')
  box(dark,BED.cx,.47,BED.head,1.27,.08,.085,.018,'wood')
  for(const x of [-2.34,-2.14,-1.94,-1.735,-1.53,-1.33]){
    cyl(walnut,x,.755,BED.head,.016,.018,.55,'wood',undefined,20)
    bulb(light,[x,.56,BED.head],[.034,.04,.034],'wood')
    bulb(light,[x,.98,BED.head],[.032,.04,.032],'wood')
    solid(new T.TorusGeometry(.027,.006,6,10),dark,[x,.755,BED.head],[Math.PI/2,0,0],'wood')
  }
  box(dark,BED.x0+.055,.311,(BED.head+BED.foot)/2,.10,.186,BED.foot-BED.head,.018,'wood')
  box(dark,BED.x1-.055,.311,(BED.head+BED.foot)/2,.10,.186,BED.foot-BED.head,.018,'wood')
  box(walnut,BED.cx,.35,BED.foot-.021,1.27,.104,.069,.018,'wood')
  for(const z of [-2.12,-1.67,-1.22,-.77])box(light,BED.cx,.3874,z,1.095,.035,.06,.01,'wood')
  b.finish()
}

function addBedPlanMaterial(p,name,hex,kind,rough){
  if(!p.materials[name])p.material(name,hex,kind,rough)
  return name
}

export function bedPlan(p){
  const wood=addBedPlanMaterial(p,'bedWood',0x5a2f1c,'wood',.48)
  const mattress=addBedPlanMaterial(p,'bedMattress',0xcbbba7,'plain',.94)
  const quilt=addBedPlanMaterial(p,'bedQuilt',0x4a5273,'plain',.91)
  const proxy={proxy:true,charts:''}
  p.trim(wood,[BED.cx,.59,BED.head],[1.38,1.14,.11],proxy)
  p.trim(wood,[BED.cx,.34,(BED.head+BED.foot)/2],[1.31,.22,2.03],proxy)
  p.trim(mattress,[BED.cx,.515,(BED.head+BED.foot)/2],[1.28,.22,1.825],proxy)
  p.trim(quilt,[BED.cx,.66,(BED.quiltZ0+BED.quiltZ1)/2],[1.33,.08,1.92],proxy)
  p.trim(quilt,[BED.cx,.43,BED.foot-.005],[1.32,.46,.09],proxy)
  const obstacle=[BED.x0-.099,BED.head-.07,BED.x1+.126,BED.foot+.08]
  if(!p.obstacles.some(o=>o.every((v,i)=>Math.abs(v-obstacle[i])<.001)))p.obstacles.push(obstacle)
  p.trim(quilt,[BED.cx, .773,-2.077],[1.117,.172,.439],proxy)
  p.trim(mattress,[-1.798,.906,-1.71],[.325,.419,.287],proxy)
  return p
}

const {smoothstep}=T.MathUtils
const TAU=Math.PI*2
const W=2.187,L=2.238,head=-2.323
const fall=(s,r)=>r*(1-Math.cos(Math.min(Math.PI*.5,s/r)))+Math.max(0,s-r*Math.PI*.5)
const reach=(s,r)=>r*Math.sin(Math.min(Math.PI*.5,s/r))
// This is one continuous cloth domain with two rolled edges and a tucked
// corner beside each turned post. The printer UV follows distance on the
// cloth, including the thickness of the rolled edge, not the floor plane.
function top(x,z,u,v){
  const foot=smoothstep(z,-1.893,-.882)
  const p=foot*(.019*Math.sin(18*z+4*x+.9*Math.sin(11*x))+.012*Math.cos(27*z-7*x)+
    .006*Math.cos(32*x+8*z)+.004*Math.sin(53*z-10*x))
  const diagonal=.031*Math.exp(-(((x+.25+.4*(z+1.15))/.112)**2+((z+.934)/.62)**2))
  const puffs=Math.sin(u*TAU*5)**2*Math.sin(v*TAU*5)**2
  const seams=Math.exp(-40*Math.sin(u*TAU*5)**2)+Math.exp(-40*Math.sin(v*TAU*5)**2)
  const dip=.019*Math.exp(-((x-.05)**2/.029+(z+1.71)**2/.029))
  return .698+p+diagonal+.011*puffs-.0044*seams-dip+
    .0059*Math.sin(12.3*x-9.4*z)+.0041*Math.sin(9.54*x+4.3*z)
}
export function bedding(u,v){
  const d=(u-.5)*W,t=Math.abs(d),s=Math.sign(d),rx=.112
  const wrap=Math.max(0,t-.596),side=fall(wrap,rx)
  const edge=Math.min(t,.596)+reach(wrap,rx)
  const drape=1-smoothstep(edge,.327,.516)
  const len=1.817+(L-1.817)*drape
  const distance=v*len
  const around=Math.max(0,distance-1.78),rz=.196
  const drop=fall(around,rz),lip=Math.min(1.78,distance)+reach(around,rz)
  const w=side/.45
  const x=s*(edge+w*(.028+.027*Math.sin(18*distance+xNoise(v,u))+.012*Math.sin(42*distance)))
  const z=head+lip+.008*Math.sin(22*d+v)*smoothstep(v,.902,1)
  const y=top(d,z,u,v)-side-drop+w*(.032*Math.sin(6.6*distance)+.016*Math.sin(12*distance+1.4))
  return [BED.cx+x,y,z]
}
function xNoise(v,u){return Math.sin(v*8.+2.*u)}
export function bedCover(){
  const n=150,nz=150,g=new T.PlaneGeometry(1,1,n,nz),P=g.attributes.position
  for(let j=0;j<=nz;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i,u=i/n,v=j/nz
    P.setXYZ(k,...bedding(u,v))
    g.attributes.uv.setXY(k,u,1-v)
  }
  g.computeVertexNormals()
  return g
}
export function topAt(x,z){
  const d=x-BED.cx
  const len=1.817+(L-1.817)*(1-smoothstep(Math.abs(d),.327,.516))
  return top(d,z,.5+d/W,(z-head)/len)
}

function binding(scene,points,radius,color,loop=false){
  const shape=new T.CatmullRomCurve3(points,loop)
  const g=new T.TubeGeometry(shape,points.length*2,radius,7,loop)
  mesh(scene,'Cotton welt',g,new T.MeshStandardMaterial({name:'Bias-cut piping',roughness:.92,color}))
}
const pow=(x,a)=>Math.sign(x)*Math.abs(x)**a
// A closed, softly pinched pillow. The welt runs through the same equator
// vertices as both halves. The lower face conforms to the quilt below it.
function pillow(scene,tex,print,x,z,angle,s){
  const N=96,M=46,g=new T.PlaneGeometry(1,1,N,M),P=g.attributes.position
  const hem=[]
  for(let j=0,k=0;j<=M;j++)for(let i=0;i<=N;i++,k++){
    const a=i/N*TAU,q=(j/M-.5)*Math.PI
    const U=pow(Math.cos(a),.51)*Math.cos(q),V=pow(Math.sin(a),.58)*Math.cos(q)
    const dx=.273*U,dz=.202*V
    const y0=.785-.029*V+.005*Math.cos(7*a)*Math.cos(q)**5
    const seam=.002*Math.sin(29*a+q)*Math.cos(q)**14
    const weight=1-.224*(U*V)**2-.109*Math.exp(-((U-.21)**2+(V-.29)**2)*8)
    const y=y0+Math.sin(q)*(.124-.018*Math.cos(q)+.005*Math.cos(14*a)*Math.cos(q)**3)*weight+seam
    const X=x+dx*Math.cos(angle)+dz*Math.sin(angle)
    const Z=z+dz*Math.cos(angle)-dx*Math.sin(angle)
    const at=[X,Math.max(y,topAt(X,Z)+.0062),Z]
    P.setXYZ(k,...at);g.attributes.uv.setXY(k,(U+1)/2,(1-V)/2)
    if(j===M/2&&i<N)hem.push(new T.Vector3(...at))
  }
  g.computeVertexNormals()
  const cotton=tex.fabric.cotton
  clothUV(g,cotton,.546,.404)
  const img=print.clone()
  img.repeat.set(.25,.19);img.offset.set(s?.05:.356,s?.611:.025)
  img.needsUpdate=true
  const m=textile('Pillow sham · washed cotton',cotton,s?0xf7edd8:0xffffff,img,.795)
  mesh(scene,'Soft pillow '+Number(s),g,m)
  binding(scene,hem,.0038,0xb37539,true)
}

function flannel(scene,tex){
  // A shirt flung over the footboard, hanging down on the room side.
  const nx=63,ny=72,g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position
  for(let j=0,k=0;j<=ny;j++)for(let i=0;i<=nx;i++,k++){
    const u=i/nx,v=j/ny
    const q=(u-.5),f=.147+v*.24
    const t=v*.765
    const x=-1.21+q*f+.017*Math.sin(u*12+v*4)-.027-.041*v
    const ds=Math.max(0,t-.193),turn=Math.min(ds/.123,Math.PI*.5)
    const back=-.594+Math.min(t,.193)+.123*Math.sin(turn)
    const z=back+Math.sin(v*9.+u*3.)*.012+(.013+.027*v)*Math.cos(u*26-v*1.5)+.025*smoothstep(v,.16,.38)
    const y=.746+.017*Math.sin(6*u+v)*Math.exp(-v*6)+.007*Math.sin(24*u)-
      fall(ds,.123)-v*.023*Math.cos(u*11+1.3)-v*.061*(u-.56)
    const contact=.049*Math.exp(-((x+1.21)**2/.0063+(z+.405)**2/.0183))
    const gap=((x+1.21)**2+(z+.405)**2)
    const cap=.713+Math.sqrt(Math.max(0,.056**2-gap))
    const envelope=gap<.075**2&&v<=.386?cap:-5
    p.setXYZ(k,x,Math.max(y+contact,envelope),z);g.attributes.uv.setXY(k,u,1-v)
  }
  g.computeVertexNormals()
  const scan=tex.fabric.tweed,plaidMap=plaid()
  plaidMap.repeat.set(1.18,2.86)
  mesh(scene,'Plaid overshirt',clothUV(g,scan,.335,.769),textile('Brushed autumn flannel',scan,0xffffff,plaidMap,.73))
  const edge=[]
  for(let j=0;j<=ny;j++)edge.push(new T.Vector3().fromBufferAttribute(p,j*(nx+1)+nx))
  binding(scene,edge,.002,0xaa6c43)
}
export const TEDDY_QUILT_SEAT={x:-1.798,y:topAt(-1.798,-1.713),z:-1.713}
export function bedQuilt(scene,p,tex){
  addWood(scene)
  const fabric=tex.fabric.cotton
  const mattress=mesh(scene,'bed-thick-mattress',
    clothUV(new RoundedBoxGeometry(1.28,.22,1.825,5,.074),fabric,1.28,1.825),
    textile('Natural cotton ticking',fabric,0xb29774))
  mattress.position.set(BED.cx,.515,(BED.head+BED.foot)/2)
  const print=quiltPrint(),g=bedCover()
  const m=textile('Grandma’s star quilt · cotton squares',fabric,0xffffff,print,1.078)
  // Approximate sub-probe-scale contact on a soft surface. Coarse lighting
  // proxies alone miss the narrow shadow under paws, ears and hems.
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec2 pt=dWorld.xz;
      float shade=1.;
      vec2 head=(pt-vec2(-2.124,-2.069))/vec2(.234,.177);
      shade*=1.-.57*exp(-pow(length(head),3.));
      head=(pt-vec2(-1.542,-2.086))/vec2(.234,.177);
      shade*=1.-.61*exp(-pow(length(head),3.));
      vec2 paw=(pt-vec2(-1.798,-1.713))/.153;
      shade*=1.-.55*exp(-dot(paw,paw));
      paw=(pt-vec2(-1.61,-1.61))/.081;
      shade*=1.-.73*exp(-dot(paw,paw));
      paw=(pt-vec2(-1.84,-1.50))/.081;
      shade*=1.-.71*exp(-dot(paw,paw));
      reflectedLight.indirectDiffuse*=shade;
      reflectedLight.directDiffuse*=mix(1.,shade,.44);
    `)
  }
  m.customProgramCacheKey=()=>'patchwork-bedding'
  mesh(scene,'bed-rumpled-star-quilt',clothUV(g,fabric,W,L),m)
  const hem=[],P=g.attributes.position
  for(let i=0;i<=150;i++)hem.push(new T.Vector3().fromBufferAttribute(P,i*151+150))
  for(let i=149;i>=0;i--)hem.push(new T.Vector3().fromBufferAttribute(P,150*151+i))
  binding(scene,hem,.0049,0xba8951)
  pillow(scene,tex,print,-2.124,-2.069,.047,false)
  pillow(scene,tex,print,-1.542,-2.086,-.079,true)
  flannel(scene,tex)
  seatedBear(scene,tex,TEDDY_QUILT_SEAT,topAt)
}
