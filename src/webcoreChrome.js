import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {WIDTH,HEIGHT,FRONT,BACK,CHROME,ROOM} from './webcorePlan.js'
import {PAGES} from './webcoreAtlas.js'
import {turns} from './webcoreTurns.js'

// The piece in the middle of the room: metaballs, the fluid of those years, half a room long, turning
// about its length. It swells, thins to a thread, tears and closes again, and is never twice the same.
// There are two of it. Where they press together they flatten and leave a gap: the field is the
// difference of the two, so they can lean on each other for ever and still not touch.
const HW=WIDTH/2
// what the metal sees, traced once from where it stands
function room(p){
  const W=512,H=256,d=new Float32Array(W*H*4),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),O=[CHROME.x,.75,CHROME.z]
  const rose=[.05,.12,.95],pale=[.08,.22,1.0],ink=[.003,.004,.02],sky=[1.5,1.9,2.6],leaf=[.42,.52,.62]
  // top to bottom: daylight, blue, the dark line, pink, the pale floor
  const K=[[1,[.80,.92,1.1]],[.62,[.48,.66,1.05]],[.30,[.07,.17,1.0]],[.075,[.01,.02,.42]],[.02,ink],[-.035,ink],[-.10,[.22,.50,1.05]],[-.30,[.05,.13,.80]],[-.62,[.015,.03,.30]],[-1,[.01,.015,.12]]],fade=y=>{let i=0;while(i<K.length-2&&K[i+1][0]>y)i++;const [a,p0]=K[i],[b,p1]=K[i+1];let t=(a-y)/(a-b);t=t*t*(3-2*t);return mix(p0,p1,t)}
  const art=p.windows.filter(w=>w.page&&'LR'.includes(w.wall)).map(w=>({s:w.wall==='L'?-1:1,z:w.center[2],y:w.center[1],a:w.w/2,b:w.h/2,c:PAGES[w.page].slice(4)}))
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const v=(j+.5)/H,t=(v-.5)*Math.PI,f=((i+.5)/W-.5)*Math.PI*2,x=Math.cos(t)*Math.cos(f),y=Math.sin(t),z=Math.cos(t)*Math.sin(f)
    const tx=((x>0?HW:-HW)-O[0])/x,ty=((y>0?HEIGHT:0)-O[1])/y,tz=((z>0?BACK:FRONT)-O[2])/z,k=Math.min(tx,ty,tz),q=[O[0]+x*k,O[1]+y*k,O[2]+z*k];let c
    c=fade(y)
    if(k===ty){if(y>0&&Math.abs(q[0]-CHROME.x)<.8&&Math.abs(q[2]-CHROME.z)<3.2)c=sky}
    else{const s=k===tx?Math.sign(x):0,m=.34*Math.min(1,Math.abs(y+.01)/.12);c=mix(c,s>0?rose:s<0?pale:q[2]<0?leaf:rose,m);for(const a of art)if(s===a.s&&Math.abs(q[2]-a.z)<a.a&&Math.abs(q[1]-a.y)<a.b)c=mix(c,a.c,.5)}
    const n=(j*W+i)*4;d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2];d[n+3]=1}
  const m=new T.DataTexture(d,W,H,T.RGBAFormat,T.FloatType);Object.assign(m,{mapping:T.EquirectangularReflectionMapping,colorSpace:T.LinearSRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearFilter,wrapS:T.RepeatWrapping,needsUpdate:true});return m
}
const AXIS=1.02,SPIN=.55,WEB=.17,GAP=.03,NODES=13,ARMS=5,SEGS=NODES-1+ARMS*2
// Two ropes of metal wound loosely round one axis, uneven as poured syrup. Lumps travel along them, so a
// place that is thick now is a thread a few seconds later; arms are flung out, thin, tear, and are drawn in.
const sn=Math.sin,rope=(g,i,t,o)=>{const u=i/(NODES-1),end=Math.min(1,Math.min(u,1-u)*4.5+.12),a=SPIN*t+g*Math.PI*.92+i*.60+.5*sn(i*1.3+g*4)+.38*sn(t*.33+i*.9+g*2),r=(.13+.15*(.5+.5*sn(i*1.7+g*2.2))+.10*sn(t*.41+i*1.1+g))*(.35+.65*end),w=.5+.5*sn(i*1.25-t*.62+g*2.4)
  o[0]=r*Math.cos(a);o[1]=r*sn(a);o[2]=-1.72+3.44*u+.13*sn(i*2.1+g)+.10*sn(t*.37+i*1.7+g);o[3]=(.040+.155*w*w+.02*sn(t*.9+i*3))*(.30+.70*end);return o}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
// surface nets over a grid that is filled again every frame; the card works out the true slope for every pixel
export function fluid(H){
  const nx=Math.ceil(1.4/H)+1,nz=Math.ceil(4.3/H)+1,lo=[-.7,-.7,-2.15],N=nx*nx*nz,D=[new Float32Array(N),new Float32Array(N)],W=new Float32Array(N),id=new Int32Array(N),V=24000,P=new Float32Array(V*3),Q=new Float32Array(V*3),I=new Uint16Array(V*6),g=new T.BufferGeometry(),pos=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),nor=new T.BufferAttribute(Q,3).setUsage(T.DynamicDrawUsage),ix=new T.BufferAttribute(I,1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos);g.setAttribute('normal',nor);g.setIndex(ix);const from=Array.from({length:SEGS*2},()=>new T.Vector4()),to=from.map(()=>new T.Vector4()),X=1,Y=nx,Z=nx*nx,FAR=H*2.2,C=[0,X,Y,X+Y,Z,X+Z,Y+Z,X+Y+Z],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],f=new Float32Array(8),o=[0,0,0,0],q=[0,0,0,0]
  const skeleton=t=>{for(let g=0;g<2;g++){const at=g*SEGS
    for(let i=0;i<NODES-1;i++){rope(g,i,t,o);rope(g,i+1,t,q);from[at+i].set(...o);to[at+i].set(...q)}
    // an arm is a whip in two parts, bent back against the turning, and runs out to nothing
    for(let i=0;i<ARMS;i++){const n=Math.floor(1.5+i*2.4),m=.5+.5*sn(t*.52+i*2.3+g*3.1),out=m*m*(3-2*m);rope(g,n,t,o);const a=Math.atan2(o[1],o[0])+.5*sn(i*3+g),r=Math.hypot(o[0],o[1]),r1=Math.min(.56,r+.03+.24*out),r2=Math.min(.64,r+.04+.36*out),a1=a-.45*out,a2=a-1.35*out,z=.30*sn(i*2.7+g*2),b=at+NODES-1+i*2,w=Math.min(o[3],.062)*(1-.35*out)
      from[b].set(o[0],o[1],o[2],w);to[b].set(r1*Math.cos(a1),r1*sn(a1),o[2]+z*out*.6,w*(1-.5*out));from[b+1].copy(to[b]);to[b+1].set(r2*Math.cos(a2),r2*sn(a2),o[2]+z*out*1.5,w*(1-.86*out))}}}
  return {g,from,to,run(t){skeleton(t);D[0].fill(9);D[1].fill(9)
    for(let n=0;n<SEGS*2;n++){const S=D[n<SEGS?0:1],a=from[n],b=to[n],bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,l=1/(bx*bx+by*by+bz*bz+1e-9),R=Math.max(a.w,b.w)+WEB*.5+H*1.8,i0=Math.max(0,Math.ceil((Math.min(a.x,b.x)-R-lo[0])/H)),i1=Math.min(nx-1,Math.floor((Math.max(a.x,b.x)+R-lo[0])/H)),j0=Math.max(0,Math.ceil((Math.min(a.y,b.y)-R-lo[1])/H)),j1=Math.min(nx-1,Math.floor((Math.max(a.y,b.y)+R-lo[1])/H)),k0=Math.max(0,Math.ceil((Math.min(a.z,b.z)-R-lo[2])/H)),k1=Math.min(nz-1,Math.floor((Math.max(a.z,b.z)+R-lo[2])/H)),dw=b.w-a.w
      for(let k=k0;k<=k1;k++){const pz=lo[2]+k*H-a.z;for(let j=j0;j<=j1;j++){const py=lo[1]+j*H-a.y;let at=(k*nx+j)*nx+i0;for(let i=i0;i<=i1;i++,at++){const px=lo[0]+i*H-a.x;let h=(px*bx+py*by+pz*bz)*l;h=h<0?0:h>1?1:h;const ex=px-bx*h,ey=py-by*h,ez=pz-bz*h,d=Math.sqrt(ex*ex+ey*ey+ez*ez)-a.w-dw*h,s=S[at];S[at]=s>8?d:smin(s,d,WEB)}}}}
    const [A,B]=D;for(let i=0;i<N;i++){const a=A[i],b=B[i];W[i]=a>FAR&&b>FAR?-1:b>a+.2?-a:a>b+.2?-b:-Math.min(-smin(-a,b-GAP,.07),-smin(-b,a-GAP,.07))}
    let v=0,m=0
    for(let k=0;k<nz-1;k++)for(let j=0;j<nx-1;j++){let at=(k*nx+j)*nx;for(let i=0;i<nx-1;i++,at++){id[at]=-1;const near=W[at];if(near>FAR||near<-FAR)continue;let mask=0;for(let c=0;c<8;c++){const w=W[at+C[c]];f[c]=w;if(w>0)mask|=1<<c}if(mask===0||mask===255||v>=V)continue
      let x=0,y=0,z=0,n=0;for(const [a,b] of E){const p=f[a],q=f[b];if(p>0===q>0)continue;const h=p/(p-q);x+=(a&1)+((b&1)-(a&1))*h;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*h;z+=(a>>2)+((b>>2)-(a>>2))*h;n++}
      P[v*3]=lo[0]+(i+x/n)*H;P[v*3+1]=lo[1]+(j+y/n)*H;P[v*3+2]=lo[2]+(k+z/n)*H
      const gx=f[1]+f[3]+f[5]+f[7]-f[0]-f[2]-f[4]-f[6],gy=f[2]+f[3]+f[6]+f[7]-f[0]-f[1]-f[4]-f[5],gz=f[4]+f[5]+f[6]+f[7]-f[0]-f[1]-f[2]-f[3],l=-1/(Math.hypot(gx,gy,gz)||1);Q[v*3]=gx*l;Q[v*3+1]=gy*l;Q[v*3+2]=gz*l;id[at]=v++}}
    const quad=(a,b,c,d,w)=>{if(a<0||b<0||c<0||d<0||m+6>I.length)return;if(w){I[m++]=a;I[m++]=b;I[m++]=c;I[m++]=a;I[m++]=c;I[m++]=d}else{I[m++]=a;I[m++]=c;I[m++]=b;I[m++]=a;I[m++]=d;I[m++]=c}}
    for(let k=1;k<nz-1;k++)for(let j=1;j<nx-1;j++){let at=(k*nx+j)*nx+1;for(let i=1;i<nx-1;i++,at++){if(id[at]<0&&id[at-X]<0&&id[at-Y]<0&&id[at-Z]<0)continue;const s=W[at]>0
      if(s!==W[at+X]>0)quad(id[at-Y-Z],id[at-Z],id[at],id[at-Y],s);if(s!==W[at+Y]>0)quad(id[at-X-Z],id[at-X],id[at],id[at-Z],s);if(s!==W[at+Z]>0)quad(id[at-X-Y],id[at-Y],id[at],id[at-X],s)}}
    for(const [a,n] of [[pos,v*3],[nor,v*3],[ix,m]]){a.clearUpdateRanges();a.addUpdateRange(0,n);a.needsUpdate=true}g.setDrawRange(0,m);return v}}
}
export async function chrome(scene,p,mobile,below){
  const body=fluid(mobile?.07:.05),g=body.g,look={color:'#fff',metalness:1,roughness:.02,envMap:room(p),envMapIntensity:1},metal=new T.MeshStandardMaterial(look),n=SEGS*2
  metal.onBeforeCompile=s=>{s.uniforms.from={value:body.from};s.uniforms.to={value:body.to};s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;')
    s.fragmentShader=`varying vec3 vP;uniform mat3 normalMatrix;uniform vec4 from[${n}],to[${n}];
      // distance and slope together
      vec4 melt(vec4 a,vec4 b,float k){float h=clamp(.5+.5*(b.w-a.w)/k,0.,1.);return vec4(mix(b.xyz,a.xyz,h),mix(b.w,a.w,h)-k*h*(1.-h));}
      `+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec4 A=vec4(0.,0.,0.,9.),B=A;for(int i=0;i<${n};i++){vec3 p=vP-from[i].xyz,b=to[i].xyz-from[i].xyz;float h=clamp(dot(p,b)/(dot(b,b)+1e-9),0.,1.);p-=b*h;float l=length(p);vec4 d=vec4(p/max(l,1e-5),l-mix(from[i].w,to[i].w,h));if(d.w>.3)continue;if(i<${n/2})A=A.w>8.?d:melt(A,d,${WEB.toFixed(2)});else B=B.w>8.?d:melt(B,d,${WEB.toFixed(2)});}
       vec4 a=-melt(-A,B-vec4(0.,0.,0.,${GAP.toFixed(3)}),.07),b=-melt(-B,A-vec4(0.,0.,0.,${GAP.toFixed(3)}),.07);vec3 w=a.w<b.w?a.xyz:b.xyz;if(dot(w,w)>1e-4)normal=normalize(normalMatrix*w);}`)}
  // It shows the room that is really there: six pictures taken from where it lies, one of them renewed
  // every few frames, so fires, windows and visitors' surroundings move in it. The painted room above
  // stays underneath, for the dark line. Close by it goes soft: at an arm's length a mirror this bent
  // strobes when one walks past.
  const size=mobile?96:256,seen=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),eye=new T.CubeCamera(.12,60,seen),view={value:seen.texture},ready={value:0};eye.position.set(CHROME.x,AXIS,CHROME.z);scene.add(eye)
  // what every piece of poured metal in the room has on its surface: the room, seen now
  const coat=s=>{s.uniforms.view=view;s.uniforms.ready=ready;s.fragmentShader='uniform samplerCube view;uniform float ready;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    {vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix)),I=normalize(dWorld-cameraPosition),R=reflect(I,wn),lo=vec3(${(-HW).toFixed(2)},0.,${FRONT.toFixed(2)}),hi=vec3(${HW.toFixed(2)},${HEIGHT.toFixed(2)},${BACK.toFixed(2)}),k3=max((hi-dWorld)/R,(lo-dWorld)/R);
     vec3 far=dWorld+R*max(.01,min(k3.x,min(k3.y,k3.z)))-vec3(${CHROME.x.toFixed(2)},${AXIS.toFixed(2)},${CHROME.z.toFixed(2)});float near=1.-smoothstep(1.,3.,length(vViewPosition));vec3 real=textureLod(view,far,(.4+2.8*near)).rgb;real*=mix(1.,.55+1.1*dot(real,vec3(.3,.5,.2)),near);
     float line=smoothstep(.015,.16,abs(R.y+.02));real=min(real,vec3(5.-2.6*near));real=mix(real,vec3(.03,.05,.22),.38*near);real*=mix(mix(.62,.86,near),mix(1.35,1.,near),smoothstep(.1,.9,dot(real,vec3(.3,.6,.1))));real*=(R.y>0.?mix(vec3(.70,.86,1.3),vec3(.98,1.,1.1),smoothstep(.25,.95,R.y)):mix(vec3(.75,.95,1.45),vec3(.8,.9,1.2),smoothstep(.1,.8,-R.y)))*mix(.05+.95*line,.6+.4*line,near);
     float rim=pow(1.-max(0.,dot(-I,wn)),4.);outgoingLight=mix(outgoingLight,real*1.15+outgoingLight*mix(.34,.06,near)+vec3(.06,.16,.62)*rim*.7,ready*(1.-.25*rim));}
    #include <opaque_fragment>`)}
  const show=metal.onBeforeCompile;metal.onBeforeCompile=s=>{show(s);coat(s)}
  metal.customProgramCacheKey=()=>'liquid chrome'
  let turn=0,busy=false
  const box=new T.Box3(),size3=new T.Vector3(),known=new Map(),small=o=>{let v=known.get(o);if(v===undefined){v=o.isReflector||/鉻|水珠|鏡|草|葉|藤|毛|紫羅蘭/.test(o.name);if(!v){box.setFromObject(o);if(!box.isEmpty())v=box.getSize(size3).length()<.95}known.set(o,v)}return v}
  const look2=(r,sc)=>{
    if(busy||r.getRenderTarget()?.isWebGLCubeRenderTarget)return;const first=ready.value===0
    if(!first&&!turns.mine('倒影'))return
    busy=true;const old=r.getRenderTarget(),auto=r.shadowMap.autoUpdate,tm=r.toneMapping,off=[];r.shadowMap.autoUpdate=false;r.toneMapping=T.NoToneMapping
    for(const o of sc.children)if(o.visible&&o.isObject3D&&!o.isLight&&small(o)){off.push(o);o.visible=false}
    if(eye.coordinateSystem!==r.coordinateSystem){eye.coordinateSystem=r.coordinateSystem;eye.updateCoordinateSystem()}eye.updateMatrixWorld(true)
    for(let i=first?0:turn;i<(first?6:turn+1);i++){seen.texture.generateMipmaps=first?i===5:turn===5;r.setRenderTarget(seen,i);r.clear();r.render(sc,eye.children[i])}
    turn=(turn+1)%6;for(const o of off)o.visible=true;r.setRenderTarget(old);r.shadowMap.autoUpdate=auto;r.toneMapping=tm;ready.value=1;busy=false}
  const m=new T.Mesh(g,metal);m.onBeforeRender=(r,sc)=>look2(r,sc);m.name='液態鉻';m.position.set(CHROME.x,AXIS,CHROME.z);m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;scene.add(m)
  // What falls stays where it fell: pools of the same metal, a finger-nail deep. They show the room upside
  // down, the metal above them with it, and every drop sends rings over them.
  const hits=Array.from({length:7},()=>new T.Vector3(0,0,99)),pools=[[.02,-1.42,.30,.44,.2],[-.13,-.62,.19,.25,1.3],[.10,.16,.34,.60,2.6],[-.06,1.20,.22,.30,4.1],[.09,1.80,.17,.21,5.2],[.36,-.52,.07,.09,.7],[-.37,.62,.09,.06,3.3],[-.30,-1.72,.06,.08,5.9]]
  {const A=88,R=12,P=[],N=[],I=[];pools.forEach(([x,z,a,b,q],n)=>{const o=P.length/3,shape=f=>{const k=1+.17*sn(2*f+q)+.11*sn(3*f+q*2.3)+.05*sn(5*f+q*4.1);return [x+a*k*Math.cos(f),z+b*k*sn(f)]}
      for(let i=0;i<=R;i++)for(let k=0;k<A;k++){const f=k/A*6.28319,u=sn(i/R*1.5708),[X,Z]=shape(f),[X1,Z1]=shape(f+.02),l=Math.hypot(X1-X,Z1-Z)||1,nx=(Z1-Z)/l,nz=-(X1-X)/l,rim=Math.max(0,1-(1-u)*Math.min(a,b)/.020),t=rim*rim*2.6;P.push(x+(X-x)*u,.0085*Math.sqrt(Math.max(0,1-rim**3))+.0075,z+(Z-z)*u);const m=Math.hypot(1,t);N.push(nx*t/m,1/m,nz*t/m)}
      for(let i=0;i<R;i++)for(let k=0;k<A;k++){const c=o+i*A+k,d=o+i*A+(k+1)%A;I.push(c,d,c+A,d,d+A,c+A)}})
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I)
    const w=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tex:below.tDiffuse,textureMatrix:below.textureMatrix,hits:{value:hits},view:{value:seen.texture},ready},
      vertexShader:'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w,n,l;void main(){l=position;n=normal;w=(modelMatrix*vec4(position,1.)).xyz;q=textureMatrix*vec4(w.x,-(w.z-(__MID__)),0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}'.replace('__MID__',((FRONT+BACK)/2).toFixed(3)),
      fragmentShader:`uniform sampler2D tex;uniform samplerCube view;uniform float ready;uniform vec3 hits[7];varying vec4 q;varying vec3 w,n,l;
        vec3 smoothly(vec2 u){vec2 s=vec2(textureSize(tex,0)),p=u*s-.5,i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec3 a=texture2D(tex,(i+.5)/s).rgb,b=texture2D(tex,(i+vec2(1.5,.5))/s).rgb,c=texture2D(tex,(i+vec2(.5,1.5))/s).rgb,d=texture2D(tex,(i+1.5)/s).rgb;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
        void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);
          for(int i=0;i<7;i++){vec2 d=l.xz-hits[i].xy;float r=length(d)+1e-4,age=hits[i].z,x=(r-age*.34)/.045;if(age<3.)N.xz+=d/r*sin(x*3.2)*exp(-x*x*.5)*.20*exp(-age*1.5)/(1.+r*5.);}
          N=normalize(N);vec2 u=q.xy/q.w+N.xz*vec2(.34,-.34);vec3 low=smoothly(clamp(u,.004,.996)),R=reflect(-V,N);vec3 side=textureLod(view,R,2.2).rgb;
          float edge=smoothstep(.12,.55,1.-N.y);vec3 c=mix(low,side,max(edge,.12)*ready);float up=dot(c,vec3(.3,.6,.1));c*=mix(.62,1.18,smoothstep(.05,.8,up));c=mix(c,c*vec3(.74,.86,1.16)+vec3(.004,.008,.035),.75);
          c*=mix(1.,.22,smoothstep(.45,.75,1.-N.y)*(1.-smoothstep(.75,.93,1.-N.y)));gl_FragColor=vec4(min(c,vec3(4.)),1.);}`}))
    w.name='鉻的水窪';w.position.set(CHROME.x,0,CHROME.z);w.frustumCulled=false;scene.add(w)}
  // Drops let go where it hangs lowest, fall, are taken in by a pool, and after a while think better
  // of it: they gather, rise, and are taken in again by whichever part comes by.
  const dot=document.createElement('canvas');dot.width=dot.height=32;{const q=dot.getContext('2d'),r=q.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#1a1840');r.addColorStop(1,'#1a184000');q.fillStyle=r;q.fillRect(0,0,32,32)}
  const N2=7,drops=new T.InstancedMesh(new T.SphereGeometry(1,28,18),new T.MeshStandardMaterial(look),N2),spots=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(dot),transparent:true,depthWrite:false,opacity:.6}),N2),o=new T.Object3D(),S=T.MathUtils.smoothstep
  for(const d of [drops,spots]){d.position.set(CHROME.x,CHROME.h,CHROME.z);d.frustumCulled=false;scene.add(d)}drops.name='回去的水珠';drops.castShadow=true;spots.name='水珠的影子'
  const low=AXIS-CHROME.h-.40,G=2.6,path=Array.from({length:N2},(_,i)=>({x:.12*Math.sin(i*2.7),z:-1.75+3.5*i/(N2-1)+.12*Math.sin(i*5.1),r:.034+.016*Math.abs(Math.sin(i*1.9)),every:8.2+i*.63,late:i*3.1}))
  body.run(3);let shaped=-9
  // The shape is worked out some twenty-five times a second, less often from afar; in between the whole of
  // it just goes on turning, so the eye never sees the steps.
  const step=(time,cam)=>{const far=cam?Math.hypot(cam.position.x-CHROME.x,cam.position.z-CHROME.z):0;turns.every('流體',(mobile?1/16:1/26)*(far>5.5?2:1));turns.every('倒影',mobile?1:far>6?.5:.09)
    if(time<shaped||time-shaped>1||turns.mine('流體')){shaped=time;body.run(time+40)}m.rotation.z=SPIN*(time-shaped)
    path.forEach((d,i)=>{const t=(time+d.late)%d.every,rest=d.r*.5,fall=Math.sqrt(2*(low-rest)/G),a=t-1.6,c=a-fall,up=d.every-2.2,s=S(t,0,1.4)*(1-S(t,d.every-.5,d.every))*(c<0?1:1-S(c,.02,.30)+S(t,up-.9,up+.1));let y=low,sx=1,sy=1
      if(a<0){sy=1+.5*S(t,.4,1.6);y=low-d.r*.6*S(t,.4,1.6)}
      else if(c<0){y=low-G*a*a/2;sy=1.35-.2*a/fall;sx=.92}
      else if(t<up){const w=Math.exp(-c*4.5)*Math.cos(c*15),k=S(t,up-.8,up);sy=(.56-.2*w)*(1-k)+1.25*k;sx=(1.28+.24*w)*(1-k)+.95*k;y=d.r*sy*.92}
      else{const k=S(t,up,d.every);y=d.r*1.15+(low-d.r)*k;sy=1.25+.35*Math.sin(k*3.14);sx=.95-.12*Math.sin(k*3.14)}
      hits[i].set(d.x,d.z,c>0?c:99);o.position.set(d.x,y,d.z);o.scale.set(sx*d.r*s,sy*d.r*s,sx*d.r*s).addScalar(1e-5);o.updateMatrix();drops.setMatrixAt(i,o.matrix)
      const far=Math.min(1,Math.max(0,y-rest)/.5);o.position.y=.004;o.scale.setScalar(d.r*s*(1.7+far*1.6)*(1-far*.45)+1e-5);o.updateMatrix();spots.setMatrixAt(i,o.matrix)})
    drops.instanceMatrix.needsUpdate=spots.instanceMatrix.needsUpdate=true}
  return Object.assign(step,{coat,look})
}
