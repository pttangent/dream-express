import * as T from 'three'
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const Q=new URLSearchParams(location.search),W=1280,H=720
let S=7;const R=()=>(S=(S*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(R()*a.length)]
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.shadowMap.enabled=true;r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.0;document.body.append(r.domElement)
const scene=new T.Scene();scene.background=new T.Color('#7f9dff');scene.fog=new T.Fog('#8fa6ff',12,34)
const cam=new T.PerspectiveCamera(66,W/H,.05,60),HW=2.5,HT=3.6,Z0=4,Z1=-20
const clock={t:0},U={t:{value:0},eye:{value:new T.Vector3()}}
// ---------- surfaces: every picture in the room is one function of (id, metres, time)
const PAT=`
uniform float t;uniform vec3 eye;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float bayer(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y;float a=mod(x,2.)*2.+mod(x+y,2.);float b=mod(floor(x/2.),2.)*2.+mod(floor(x/2.)+floor(y/2.),2.);return (a*4.+b)/16.;}
const vec3 COB=vec3(.05,.06,1.),NAV=vec3(.01,.01,.12),CYA=vec3(.08,.75,1.),PIN=vec3(1.,.09,.5),VIO=vec3(.35,.06,1.),WHI=vec3(.9,.92,1.);
vec3 pat(int id,vec2 u,float s,float res){
  vec2 q=floor(u*res)/res;float T1=floor(t*12.)/12.;
  if(id==0){vec2 g=floor(q/.4),c=fract(q/.4)-.5;c-=(vec2(h1(g+s),h1(g+7.+s))-.5)*.5;float z=.12+.3*h1(g+3.);z*=.75+.25*sin(floor(t*4.)*.8+h1(g)*20.);vec2 d=abs(c);float v=step(d.x*d.y,.0035*z*3.)*step(max(d.x,d.y),z)*step(.25,h1(g+11.));v=max(v,step(max(d.x,d.y),.045)*step(.25,h1(g+11.)));vec3 k=mix(vec3(.02,.03,.55),vec3(.16,.05,.62),vn(q*1.4));return mix(k,h1(g+5.)<.3?vec3(1.,.5,.85):WHI,v);}
  if(id==1){float a=length(u-vec2(.6+.3*sin(t*.4),.5)),b=length(u-vec2(.9,.6+.25*cos(t*.33)));return mix(COB,WHI,step(.5,fract(a*26.))*step(.5,fract(b*26.)));}
  if(id==2){float n=vn(q*3.4+vec2(t*.08,s*9.))*.6+vn(q*5.+s)*.3+vn(q*11.)*.12;float v=smoothstep(.36,.66,n);return mix(vec3(.10,.36,1.),WHI,step(bayer(q*res)+.09,v));}
  if(id==3){vec2 p=(u-.6)*2.4;for(int i=0;i<4;i++){p+=.35*sin(p.yx*2.1+t*vec2(.5,.37)+float(i)*1.7+s);}float l=abs(sin(p.x*5.+p.y*3.));vec2 g=fract(u*46.)-.5;float d=step(length(g),.44*pow(1.-l,1.1)+.03);return d*mix(CYA*1.3,mix(PIN,VIO,.5+.5*sin(p.y*2.+t)),.5+.5*sin(p.x*1.6))*1.7;}
  if(id==4){vec2 c=vec2(floor(u.x/.045),floor(u.y/.07+floor(t*4.+s*9.)));vec2 f=fract(vec2(u.x/.045,u.y/.07));vec2 g=floor(f*vec2(5,7));float on=step(.5,h1(g+c*7.3))*step(g.x,3.)*step(g.y,5.)*step(.22,h1(c));return mix(vec3(.0,.02,.95),WHI,on);}
  if(id==5){vec2 c=fract(q/.3)-.5,g=floor(q/.3);c.y=-c.y;vec2 p=c*2.7;p.y-=.25;float a=abs(p.x);float d=(p.x*p.x+pow(p.y*-1.15+sqrt(a)*-.62,2.));float k=step(d,.62);bool e=mod(g.x+g.y,2.)<.5;return mix(e?vec3(1.,.55,.82):vec3(.62,.42,1.),e?PIN:WHI,k);}
  if(id==6){float c=floor(u.x/.06);float hh=.12+.75*vn(vec2(c*.7+s*9.,T1*2.2));float v=step(fract(u.x/.06),.78)*step(fract(u.y/.035),.7)*step(u.y,hh);return mix(NAV*.6,mix(CYA,PIN,u.y/.9)*1.7,v);}
  if(id==7){vec2 g=floor(u/.08);return vec3(mod(g.x+g.y,2.)<.5?.96:.72);}
  if(id==8){vec2 p=(fract(u/1.2)-.5)*2.5;float rr=dot(p,p);if(rr>1.)return WHI;float z=sqrt(1.-rr);float la=asin(p.y),lo=atan(p.x,z)+t*.5;vec2 g=abs(fract(vec2(lo,la)*3.82)-.5);return mix(WHI,COB,step(.43,max(g.x,g.y)));}
  if(id==9){float c=floor(u.x*res);float n=vn(vec2(c*.21,s*7.+floor(t*3.)*.13));float y=u.y+n*.9-t*.12*(h1(vec2(c,s))+.3);float k=vn(vec2(c*.05,floor(y*18.)*.35));return mix(mix(COB,PIN,k),mix(CYA,vec3(.45,.1,1.),k),step(.55,n));}
  return COB;}
`
const SURF={vertexShader:{},screens:[3,4,6,9]}
function surface(opt={}){ // standard material whose +z face carries a picture; the rest is plastic
  const m=new T.MeshStandardMaterial({color:opt.color??'#c9c9d6',roughness:opt.rough??.42,metalness:opt.metal??.05,flatShading:true})
  m.onBeforeCompile=s=>{s.uniforms.t=U.t;s.uniforms.eye=U.eye
    s.vertexShader='attribute vec4 info;varying vec4 vI;varying vec3 vL,vN0,vW;varying vec3 vS;\n'+(opt.slice?'attribute float slice;varying float vC;uniform float t;float hh(float n){return fract(sin(n*91.7)*4375.5);}\n':'')+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vI=info;vL=position;vN0=normal;
      #ifdef USE_INSTANCING
        vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #else
        vS=vec3(${opt.sx??1.},${opt.sy??1.},1.);
      #endif
      ${opt.slice?`vC=position.y;float k=floor(t*3.);float on=step(.38,fract(t*.21));float a=hh(slice+k*3.1);transformed.x+=on*step(.45,a)*(hh(slice*2.+k)-.5)*.62;transformed.z+=on*step(.75,a)*(hh(slice*5.+k)-.5)*.4;`:''}`)
    s.fragmentShader='varying vec4 vI;varying vec3 vL,vN0,vS;'+(opt.slice?'varying float vC;':'')+PAT+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 glow=vec3(0.);
      if(vN0.z>.5&&vI.x>-.5){vec2 m=${opt.scr?'vec2(vL.x+.58,vL.y-.31)':'(vL.xy+.5)*vS.xy'};float bar=vI.z,b=.018;vec2 e=min(m,vS.xy-m);
        float far=clamp((distance(eye,vI.w>0.?vec3(0.,0.,vI.w-100.):eye)-3.)/7.,0.,1.);float res=mix(52.,5.,floor(far*5.)/5.);
        vec3 c=vec3(.78,.78,.84);
        if(min(e.x,e.y)<b)c=(m.x<b||m.y>vS.y-b)?vec3(1.):vec3(.32,.32,.42);
        else if(bar>.5&&m.y>vS.y-b-.075){vec2 k=vec2(vS.x-b-m.x,vS.y-b-m.y);c=mix(vec3(.0,.0,.55),vec3(.1,.35,1.),m.x/vS.x);if(k.x<.2&&k.y>.012&&k.y<.063&&mod(k.x,.063)>.012)c=vec3(.8,.8,.86);}
        else{vec3 q=pat(int(vI.x+.5),m,vI.y,res);c=q;int id=int(vI.x+.5);float g=(id==3||id==4||id==6||id==9)?.85:.34;glow=q*g*(.9+.1*step(.5,fract(m.y*90.)));c*=.55;}
        diffuseColor.rgb=c;}
      ${opt.slice?'':''}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow;')
    if(opt.slice)s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vK;void main(){ if(floor(vC*14.)!=vK)discard;'),s.vertexShader=s.vertexShader.replace('varying float vC;','varying float vC;varying float vK;').replace('vC=position.y;','vC=position.y;vK=slice;')
  };m.customProgramCacheKey=()=>'s'+JSON.stringify(opt);return m}
const unit=new T.BoxGeometry(1,1,1)
function panels(list){const g=unit.clone(),i=new T.InstancedMesh(g,surface(),list.length),a=new Float32Array(list.length*4),o=new T.Object3D()
  list.forEach((p,n)=>{o.position.set(...p.at);o.rotation.set(0,p.yaw||0,p.roll||0);o.scale.set(...p.size);o.updateMatrix();i.setMatrixAt(n,o.matrix);a.set([p.id,p.seed??R(),p.bar?1:0,p.world?100+p.at[2]:0],n*4)})
  g.setAttribute('info',new T.InstancedBufferAttribute(a,4));i.castShadow=i.receiveShadow=true;i.frustumCulled=false;scene.add(i);return i}
// ---------- walls: a page laid out on a 0.6 m grid, in relief
const wall=[],G=.6
function split(x,y,w,h,side,d=0){const big=Math.max(w,h);if(big>2.4||(big>.6&&R()<(d<2?.82:.55))){if(w>=h&&w>G){const k=Math.max(1,Math.round(w/G*(.35+.3*R())))*G;split(x,y,k,h,side,d+1);split(x+k,y,w-k,h,side,d+1)}else if(h>G){const k=Math.max(1,Math.round(h/G*(.35+.3*R())))*G;split(x,y,w,k,side,d+1);split(x,y+k,w,h-k,side,d+1)}else put(x,y,w,h,side);return}put(x,y,w,h,side)}
let last=-1;function put(x,y,w,h,side){let id;do id=side<0?pick([0,1,2,2,3,4,6,8,0]):pick([5,3,9,2,5,0,6,7,3]);while(id===last);last=id;const dp=pick([.04,.04,.1,.18,.3,.5])*(y>.9&&y<2.7?1:.5)
  wall.push({at:[side*(HW-dp/2),y+h/2,Z0-x-w/2],yaw:-side*Math.PI/2,size:[w-.02,h-.02,dp],id,bar:h>.5&&w>.5,world:true})}
for(const s of[-1,1])for(let x=0;x<24;x+=4.8)split(x,0,4.8,3.6,s)
panels(wall)
// ---------- ceiling, floor
{const g=new T.Mesh(new T.PlaneGeometry(5,24),new T.MeshStandardMaterial({color:'#dfe4ff',roughness:.7}));g.rotation.x=Math.PI/2;g.position.set(0,HT,-8);scene.add(g)
const c=[];for(let z=2.6;z>-20;z-=2.4)c.push({at:[0,HT-.1,z],size:[1.4,1.4,.1],id:pick([2,3,2]),bar:true,world:true});const i=panels(c),o=new T.Object3D();c.forEach((p,n)=>{o.position.set(...p.at);o.rotation.set(Math.PI/2,0,0);o.scale.set(...p.size);o.updateMatrix();i.setMatrixAt(n,o.matrix)})
const f=new Reflector(new T.PlaneGeometry(5,24),{textureWidth:480,textureHeight:270,clipBias:.002});f.getRenderTarget().texture.magFilter=T.NearestFilter
f.material.uniforms.t=U.t;f.material.vertexShader=f.material.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv;varying vec3 vP;').replace('vUv = textureMatrix','vP=(modelMatrix*vec4(position,1.)).xyz;vUv = textureMatrix')
f.material.fragmentShader=`uniform sampler2D tDiffuse;uniform float t;varying vec4 vUv;varying vec3 vP;
void main(){vec3 k=texture2DProj(tDiffuse,vUv).rgb;vec2 g=floor(vP.xz/.6+.0001);float c=mod(g.x+g.y,2.);vec2 e=abs(fract(vP.xz/.6)-.5);float l=step(.485,max(e.x,e.y));
 vec3 a=mix(vec3(.05,.07,.86),vec3(.95,.95,1.),c);vec3 o=a*mix(.62,.6,c)+k*mix(.4,.34,c);o=mix(o,vec3(.1,.55,1.),l*.8);
 float w=smoothstep(.5,.0,abs(vP.z-(4.-mod(t*3.,26.))));o+=w*l*vec3(1.,.2,.8);
 float d=length(vP-cameraPosition);o=mix(o,vec3(.42,.5,1.),smoothstep(10.,32.,d)*.7);gl_FragColor=vec4(o,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;f.rotation.x=-Math.PI/2;f.position.set(0,0,-8);scene.add(f)
const s=new T.Mesh(new T.PlaneGeometry(5,24),new T.ShadowMaterial({opacity:.55}));s.rotation.x=-Math.PI/2;s.position.set(0,.004,-8);s.receiveShadow=true;scene.add(s)}
// ---------- the far door
panels([{at:[0,1.8,Z1],size:[5,3.6,.1],id:0,world:true},{at:[-.36,1.25,Z1+.1],size:[.7,2.5,.08],id:7,bar:true},{at:[.36,1.25,Z1+.1],size:[.7,2.5,.08],id:7,bar:true}])
// ---------- crude machines
const plastic=(c,rough=.35,extra={})=>new T.MeshStandardMaterial({color:c,roughness:rough,flatShading:true,...extra})
const add=(g,m,x,y,z,yaw=0,k=1)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.rotation.y=yaw;q.scale.setScalar(k);q.castShadow=q.receiveShadow=true;scene.add(q);return q}
const crt=(()=>{const f=new T.BoxGeometry(.5,.44,.1).translate(0,.3,.2),b=new T.CylinderGeometry(.2,.34,.34,4,1).rotateY(Math.PI/4).rotateX(-Math.PI/2).translate(0,.3,-.02),s=new T.CylinderGeometry(.1,.18,.08,6).translate(0,.04,.1);return mergeGeometries([f,b,s].map(g=>g.toNonIndexed()))})()
const SC=[],sh=[]
for(const s of[-1,1])for(let z=2;z>-18;z-=4.8){const x=s*(HW-.62),y=.72
  sh.push({at:[x,y,z-.7],size:[.62,.06,2.6],id:-1});sh.push({at:[x+s*.1,.36,z+.45],size:[.42,.7,.08],id:-1});sh.push({at:[x+s*.1,.36,z-1.85],size:[.42,.7,.08],id:-1})
  for(const[k,c]of[[0,0],[1,1]]){const zz=z-k*1.15,yaw=-s*(1.05+.25*(R()-.5));add(crt,plastic(s<0?pick(['#d9d6ee','#3a4bff','#bfc6ff']):pick(['#ff7cc8','#b98aff','#e9d9ff'])),x,y+.03,zz,yaw,1.12)
    const n=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),p=new T.Vector3(x,y+.03+.3*1.12,zz).addScaledVector(n,.262*1.12);SC.push({at:[p.x,p.y,p.z],yaw,size:[.44,.35,.02],id:pick([3,4,6,9,2,8]),bar:R()<.5})}
  for(let i=0;i<9;i++)add(new T.CylinderGeometry(.07,.07,.012,8),plastic(i%3?'#dfe6ff':'#ff5cc0',.1,{metalness:.9}),x+.05,y+.04+i*.013,z-1.75,0)
  // bars that really stand up
}
panels(SC);panels(sh)
const EQ=new T.InstancedMesh(new T.BoxGeometry(.05,1,.05).translate(0,.5,0),new T.MeshBasicMaterial(),240);scene.add(EQ)
// ---------- light: from the screens, blue left, pink right
scene.add(new T.HemisphereLight('#ffffff','#b9b2e6',1.75))
const L=[];for(let i=0;i<5;i++){const l=new T.PointLight('#fff6ff',9,9,1.5);l.position.set(0,HT-.45,1.2-i*4.4);if(i<4){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.003;l.shadow.normalBias=.02}scene.add(l)
  for(const s of[-1,1]){const c=new T.PointLight(s<0?'#2a5cff':'#ff2fa0',2.6,3.4,1.8);c.position.set(s*1.25,1.2,.6-i*4.8);scene.add(c)}}
// ---------- a window dragged through the room: the picture never gets wiped
const NT=70,TR=panels(Array.from({length:NT},()=>({at:[0,-9,0],size:[.01,.01,.01],id:2,bar:true,seed:.3}))),TO=new T.Object3D()
const path=new T.CatmullRomCurve3([[-1.7,2.5,1.2],[-.4,2.75,.2],[1.3,2.3,-.9],[1.5,1.7,-2],[.2,2.6,-3],[-1.5,2.7,-3.8]].map(a=>new T.Vector3(...a)))
// ---------- a big machine cut into slices
const slicer=(()=>{const src=crt.clone().scale(2.6,2.6,2.6).toNonIndexed(),n=src.attributes.position.count,N=18,P=src.attributes.position.array,M=src.attributes.normal.array,p=[],m=[],s=[];for(let k=0;k<N;k++){p.push(...P);m.push(...M);for(let i=0;i<n;i++)s.push(k)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(m,3));g.setAttribute('slice',new T.Float32BufferAttribute(s,1));g.setAttribute('info',new T.Float32BufferAttribute(new Float32Array(n*N*4).fill(-1),4));g.computeBoundingSphere();return g})()
const big=add(slicer,surface({slice:true,color:'#c9cbff'}),1.2,.02,-7.6,-.42);big.frustumCulled=false
const scr=(()=>{const g=new T.PlaneGeometry(1.16,.94,1,1),N=18,p=[],nn=[],s=[],f=[];const q=g.toNonIndexed().attributes.position.array;for(let k=0;k<N;k++)for(let i=0;i<6;i++){p.push(q[i*3],q[i*3+1]+.78,.66);nn.push(0,0,1);s.push(k);f.push(4,.4,0,0)}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.setAttribute('normal',new T.Float32BufferAttribute(nn,3));o.setAttribute('slice',new T.Float32BufferAttribute(s,1));o.setAttribute('info',new T.Float32BufferAttribute(f,4));return o})()
const sm=add(scr,surface({slice:true,color:'#fff',scr:1,sx:1.16,sy:.94}),1.2,.02,-7.6,-.42);sm.frustumCulled=false;sm.castShadow=false
// ---------- pipes that grow
const PN=420,pg=new T.InstancedMesh(new T.CylinderGeometry(.045,.045,1,7),new T.MeshStandardMaterial({metalness:.25,roughness:.25,flatShading:true}),PN),jg=new T.InstancedMesh(new T.IcosahedronGeometry(.075,0),new T.MeshStandardMaterial({metalness:.25,roughness:.25,flatShading:true}),PN)
pg.castShadow=true;scene.add(pg,jg);{const o=new T.Object3D(),used=new Set(),D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],col=['#f4f5ff','#1c36ff','#ff4fb4','#9b4dff'];let n=0
  for(let k=0;n<PN;k++){let p=[Math.round((R()-.5)*8),7+Math.round(R()*3),-28-Math.round(R()*12)],d=pick(D);const c=new T.Color(col[k%4]);for(let i=0;i<70&&n<PN;i++){if(R()<.34)d=pick(D);const q=p.map((v,a)=>v+d[a]);if(Math.abs(q[0])>7||q[1]<1||q[1]>11||q[2]>-26||q[2]<-46||used.has(q+'')||(Math.abs(q[0])<5&&q[1]<9)){d=pick(D);if(i>60)break;continue}used.add(q+'')
    o.position.set(...p.map((v,a)=>(v+q[a])/2*.3));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...d));o.scale.set(1,.3,1);o.updateMatrix();pg.setMatrixAt(n,o.matrix);pg.setColorAt(n,c);o.scale.setScalar(1);o.position.set(...q.map(v=>v*.3));o.updateMatrix();jg.setMatrixAt(n,o.matrix);jg.setColorAt(n,c);n++;p=q}}}
// ---------- liquid chrome, faceted
const chromeMap=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,512);[[0,'#ffffff'],[.16,'#dfe8ff'],[.3,'#5f86ff'],[.43,'#1420c8'],[.485,'#02020c'],[.52,'#0a0628'],[.56,'#ff8fd0'],[.66,'#ffffff'],[.8,'#8f7bff'],[1,'#10104a']].forEach(q=>k.addColorStop(...q));g.fillStyle=k;g.fillRect(0,0,1024,512)
  g.fillStyle='#000';for(const[x,w]of[[90,46],[330,20],[560,70],[820,30]])g.fillRect(x,0,w,250);g.fillStyle='#fff';for(const[x,w]of[[150,60],[640,34],[880,80]])g.fillRect(x,40,w,170);g.fillStyle='#ff3fa8';g.fillRect(420,250,90,60);g.fillStyle='#1cc8ff';g.fillRect(240,60,40,140)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;return t})()
const mc=new MarchingCubes(56,new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:.0,envMap:chromeMap,envMapIntensity:1.15}),false,false,30000);mc.position.set(-.3,1.65,-12.6);mc.scale.set(1.5,1.7,1.5);mc.isolation=60;scene.add(mc)
// ---------- cursors
const ar=new T.Shape([[0,0],[0,-.3],[.07,-.235],[.115,-.335],[.16,-.315],[.115,-.215],[.21,-.215]].map(a=>new T.Vector2(...a))),CN=64
const cg=new T.InstancedMesh(new T.ExtrudeGeometry(ar,{depth:.03,bevelEnabled:false}),new T.MeshStandardMaterial({color:'#fff',emissive:'#8890ff',emissiveIntensity:.5,flatShading:true}),CN);cg.castShadow=true;cg.frustumCulled=false;scene.add(cg)
// ---------- wire globe
const gl=new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(.62,14,9)),new T.LineBasicMaterial({color:'#3df0ff'}));gl.position.set(1.05,2.45,-10.4);scene.add(gl)
const comp=new EffectComposer(r);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new T.Vector2(W/2,H/2),.1,.3,1.05));comp.addPass(new OutputPass())
const O=new T.Object3D(),C=new T.Color(),hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
export function draw(t){U.t.value=t;const st=Math.floor(t*12)/12
  const hold=Q.get('stay'),z=hold?+hold:3.6-Math.min(t,24)*.62,sway=hold?0:Math.sin(t*.45);cam.position.set(sway*.35,1.5+(hold?0:Math.sin(t*5.2)*.012),z);cam.lookAt(sway*-.5+(hold?0:Math.sin(t*.3)*.25),1.52,z-5);U.eye.value.copy(cam.position)
  const n=Math.floor(Math.max(0,(st-.8)*14))%(NT*2);for(let i=0;i<NT;i++){const on=n<NT?i<=n:i>n-NT;const p=path.getPoint(i/(NT-1));TO.position.copy(p);TO.rotation.set(0,Math.sin(i*.05)*.5,0);TO.scale.set(on?.95:.0001,on?.68:.0001,.035);TO.updateMatrix();TR.setMatrixAt(i,TO.matrix)}TR.instanceMatrix.needsUpdate=true
  let k=0;for(const s of[-1,1])for(let j=0;j<5;j++)for(let i=0;i<24;i++){const a=.05+.42*Math.pow(.5+.5*Math.sin(st*3.1+i*.55+j)*Math.cos(st*1.7+i*.23+s),1.6);O.position.set(s*(HW-.42),.76,2-j*4.8-1.98+.62-i*.052+.0);O.rotation.set(0,0,0);O.scale.set(.8,a,.7);O.updateMatrix();EQ.setMatrixAt(k,O.matrix);C.set(s<0?'#20c8ff':'#ff38ac').lerp(new T.Color('#ffffff'),a*.5);EQ.setColorAt(k++,C)}EQ.instanceMatrix.needsUpdate=true;EQ.instanceColor.needsUpdate=true
  pg.count=jg.count=Math.min(PN,Math.floor(Math.max(0,t-2)*24))
  if(pg.count<1)pg.count=jg.count=1
  mc.reset();for(let i=0;i<9;i++){const u=t*.5+i*1.7;mc.addBall(.5+.16*Math.sin(u*1.1+i),.14+.72*((i+.5)/9)+.05*Math.sin(u*1.3),.5+.16*Math.cos(u*1.1+i),.42,12)}mc.update()
  for(let i=0;i<CN;i++){const u=st*.5-i*.045,y=1.75+.6*Math.sin(u*2.3);O.position.set(1.5*Math.sin(u*1.7),y,-15.2+1.7*Math.cos(u*1.1));O.rotation.set(0,Math.sin(u)*.4,0);O.scale.setScalar(1.25);O.updateMatrix();cg.setMatrixAt(i,O.matrix)}cg.instanceMatrix.needsUpdate=true
  gl.rotation.y=t*.6
  mc.rotation.y=t*.12
  comp.render()}
draw.n=0
window.draw=draw;window.cam=cam
const fixed=Q.get('t');if(fixed!==null){draw(+fixed);draw(+fixed);document.body.dataset.ready=1}
else{let t0;const loop=n=>{t0??=n;draw((n-t0)/1000);requestAnimationFrame(loop)};requestAnimationFrame(loop);document.body.dataset.ready=1}
window.film=async sec=>{const s=r.domElement.captureStream(30),ty=['video/mp4;codecs=avc1.640028','video/mp4','video/webm;codecs=vp9'].find(x=>MediaRecorder.isTypeSupported(x)),m=new MediaRecorder(s,{mimeType:ty,videoBitsPerSecond:6e6}),b=[];m.ondataavailable=e=>b.push(e.data);m.start(500);const t0=performance.now();let n=0;await new Promise(z=>{const l=()=>{const t=(performance.now()-t0)/1000;draw(t);n++;t<sec?requestAnimationFrame(l):z()};l()});m.stop();await new Promise(z=>m.onstop=z);const a=new Uint8Array(await new Blob(b).arrayBuffer());let o='';for(let i=0;i<a.length;i+=32768)o+=String.fromCharCode(...a.subarray(i,i+32768));return{ty,fps:n/sec,data:btoa(o)}}
