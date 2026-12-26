import * as T from 'three'
import {BUST} from './webcorePlan.js'
import {page,touch} from './webcorePage.js'

// A head of liquid metal. Brow to upper lip there is no face, only what a machine puts there when it has
// lost the file: slices of the head pushed aside, colour bars, snow, squares out of the wrong place. The
// slices jump and freeze, they never glide; for a few seconds it nearly holds, and then it goes again.
const N=16,LO=.735,HI=1.135   // slices between these heights, metres on the head
export function bust(scene,metal,set,still){
  const geo=set.geometry('head'),off=new Float32Array(N),kind=new Float32Array(N),tick={value:0},shake={value:0},u={off:{value:off},kind:{value:kind},tick,shake}
  const m=new T.MeshStandardMaterial({...metal.look,roughness:.03})
  const SLICE=`uniform float off[${N}],kind[${N}],tick,shake;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    // how much of the face this point is: the band of the eyes and the nose, from the front
    float facing(vec3 p){return smoothstep(-.02,.16,p.z)*step(${LO.toFixed(3)},p.y)*step(p.y,${HI.toFixed(3)});}
    int slice(float y){return int(clamp(floor((y-${LO.toFixed(3)})/${((HI-LO)/N).toFixed(5)}),0.,${(N-1).toFixed(1)}));}\n`
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);metal.coat(s)
    s.vertexShader='varying vec3 vH;\n'+SLICE+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vH=position;if(position.y>${LO.toFixed(3)}&&position.y<${HI.toFixed(3)}){float o=off[slice(position.y)];transformed.x+=o;transformed.z+=abs(o)*.25;}`)
    s.fragmentShader='varying vec3 vH;\n'+SLICE+s.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      {float f=facing(vH);int i=slice(vH.y);float k=kind[i];
       // the hole is wider in the middle, and its edge is made of squares
       vec2 c=floor(vH.xy/.0125);float e=f*step(h2(c*.37)*.10+abs(vH.x)*(1.+.8*step(vH.y,.90)),.235);
       if(e>.5&&k>.5){vec3 g;vec2 p=vH.xy+vec2(off[i]*3.1,0.);
         if(k<1.5){float b=floor(clamp((p.x+.24)/.48,0.,.999)*8.);g=b<1.?vec3(.75,.88,1.):b<2.?vec3(.85,.80,.10):b<3.?vec3(.05,.72,.95):b<4.?vec3(.06,.75,.25):b<5.?vec3(.80,.10,.75):b<6.?vec3(.90,.09,.08):b<7.?vec3(.03,.10,1.):vec3(.01,.012,.05);g=mix(g,vec3(dot(g,vec3(.3,.55,.15)))*vec3(.5,.75,1.5),.45)*.85;}
         else if(k<2.5){float n=h2(floor(p/.0065)+floor(tick)*3.7);g=mix(vec3(.004,.006,.03),vec3(.55,.75,1.05),n*n);}
         else if(k<3.5){vec2 q=floor(p/.030);float n=h2(q*.71+floor(tick/3.));g=n<.35?vec3(.004,.006,.03):n<.7?vec3(.02,.05,.75):n<.88?vec3(.10,.40,1.05):vec3(.75,.90,1.1);}   // big squares
         else{vec3 a=gl_FragColor.rgb;g=vec3(a.r*.25,a.g*.7,a.b*1.5)+vec3(.0,.015,.10);g*=.45+.55*step(.45,fract(vH.y/.0085));} // still metal, but on a bad line
         g*=.90+.10*step(.5,fract(vH.y/.0055));gl_FragColor.rgb=g;}
       // the edge of a slice that has moved: one bright line
       if(vH.y>${LO.toFixed(3)}&&vH.y<${HI.toFixed(3)}){float y=fract((vH.y-${LO.toFixed(3)})/${((HI-LO)/N).toFixed(5)});gl_FragColor.rgb+=vec3(.10,.38,1.)*step(y,.07)*step(.012,abs(off[i]))*.9;}}`)}
  m.customProgramCacheKey=()=>'webcore bust'
  const o=new T.Mesh(geo,m);o.name='鉻的人頭';o.position.set(BUST.x,-.045,BUST.z);o.rotation.y=BUST.yaw;o.castShadow=true;o.receiveShadow=false;scene.add(o)
  const r=()=>Math.random();let beat=-1,until=0,calm=true,next=0
  // one state after another. In between, nothing moves at all
  const broken=k=>{ // k: how badly
    const far=[-.17,-.11,-.07,.06,.10,.15];let i=0;while(i<N){const n=1+Math.floor(r()*4),hit=r()<k,d=hit?far[Math.floor(r()*6)]*(.5+r()*.8):0,what=r()<.18?1:r()<.4?2:r()<.72?3:4;for(let j=0;j<n&&i<N;j++,i++){off[i]=d*(i>N-4||i<2?.3:1);kind[i]=what}}}
  const rest=()=>{off.fill(0);kind.fill(4);for(const [a,b,d,w] of [[4,6,.05,3],[8,9,-.09,2],[11,12,.03,3]])for(let i=a;i<=b;i++){off[i]=d;kind[i]=w}}
  rest();const q={x:BUST.x,z:BUST.z,y:.95,h:1.4,r:.42,kick:-9}
  q.tick=(time,cam)=>{if(still)return;const b=Math.floor(time*12);if(b===beat)return;beat=b;const near=cam?Math.max(0,1-Math.hypot(cam.position.x-q.x,cam.position.z-q.z)/3.2):0,hit=time-q.kick<1.1
    if(time>until){calm=!calm;until=time+(calm?1.1+r()*2.6*(1-near*.6):.35+r()*.8+near*.5);if(calm)rest()}
    tick.value=b%2?tick.value:tick.value+1                                        // snow falls slower than the slices jump
    if((!calm||hit)&&time>=next){next=time+(r()<.45?.25:.10+r()*.12);broken(hit?.95:.42+near*.35)}}
  q.touched=()=>touch(BUST.x,.95,BUST.z)
  return q
}
