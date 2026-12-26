import * as T from 'three'
import {picture} from './download.js'
import {HALF,TOP,BACK,FRONT,DEEP,LEFT,RIGHT,LIGHTS,lightAt} from './weird.js'
// An eye the size of a melon. It is wet, so it mirrors the windows; its front is a clear dome with the iris
// lying some way behind it, so the iris shifts as one walks by; and what light falls on it was counted beforehand
// for every way a part of it can face, so it may turn as it likes.
const image=(name,srgb=true)=>{const t=new T.Texture();t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.ready=picture('weird/'+name+'.webp').then(i=>{t.image=i;t.needsUpdate=true});return t}
const f=n=>{const s=n.toFixed(4);return n<0?'('+s+')':s}
// which window, if any, a ray from inside the room leaves by
export const outlook=`
vec3 outside(vec3 d){
  vec3 c=mix(vec3(1.55,1.72,1.95),vec3(.30,.55,1.15),smoothstep(-.02,.62,d.y));
  return mix(c,vec3(2.05,2.0,1.95),smoothstep(.02,-.16,d.y));
}
float pane(vec2 q,vec4 r,float n){ // z,y in a hole; its bars stand dark in it
  vec2 a=smoothstep(r.xz-.012,r.xz+.05,q)*smoothstep(r.yw+.012,r.yw-.05,q);
  float u=(q.x-r.x)/(r.y-r.x)*n;float bar=smoothstep(.018,.034,abs(fract(u+.5)-.5)/n*(r.y-r.x))+step(u,.5)+step(n-.5,u);
  return a.x*a.y*min(1.,bar);
}
// what the one outside has in front of it: the roof, the glass let into it, and the sky all round
vec3 yard(vec3 p,vec3 d){
  if(d.y>-.02)return outside(d);
  vec2 q=p.xz+d.xz*(${f(TOP+.3)}-p.y)/d.y;vec2 in_=smoothstep(vec2(1.6),vec2(-1.9),abs(q-vec2(0.,${f((FRONT+BACK)/2)}))-vec2(${f(HALF+DEEP)},${f((BACK-FRONT)/2+DEEP)}));
  vec3 roof=vec3(.30,.27,.22);${LIGHTS.map(l=>{const [a,b,c,e]=lightAt(l);return `roof=mix(roof,vec3(.40,.44,.50),pane(q.yx,vec4(${[c,e,a,b].map(f)}),3.));`}).join('')}
  return mix(outside(d),roof,in_.x*in_.y);
}
vec4 throughWindow(vec3 p,vec3 d){
  float t=((d.x>0.?${f(HALF)}:${f(-HALF)})-p.x)/(abs(d.x)<1e-4?1e-4:d.x),up=d.y>1e-4?(${f(TOP)}-p.y)/d.y:1e4;float hit=0.;
  if(up<t){vec2 q=p.xz+d.xz*up;${LIGHTS.map(l=>{const [a,b,c,e]=lightAt(l);return `hit+=pane(q,vec4(${[a,b,c,e].map(f)}),1.);`}).join('')}}
  else{vec2 q=p.zy+d.zy*t;if(d.x<0.){${LEFT.map(([b,a,c,e])=>`hit+=pane(q,vec4(${[a,b,c,e].map(f)}),${Math.max(2,Math.round(b-a)).toFixed(1)});`).join('')}}else{${RIGHT.map(([b,a,c,e])=>`hit+=pane(q,vec4(${[a,b,c,e].map(f)}),${Math.max(2,Math.round(b-a)).toFixed(1)});`).join('')}}}
  return vec4(outside(d),min(1.,hit));
}`
const LIMB=.60
// a ball with a clear dome on the front of it (+z)
function globe(r,fine){
  const g=new T.SphereGeometry(1,fine*2,fine).rotateX(Math.PI/2),q=g.attributes.position,n=g.attributes.normal,v=new T.Vector3()
  const rise=a=>{const k=Math.min(1,a/LIMB);return .058*(1-k*k)**2},slope=a=>a<LIMB?.058*2*(1-(a/LIMB)**2)*(-2*a/LIMB/LIMB):0
  for(let i=0;i<q.count;i++){
    v.fromBufferAttribute(q,i).normalize();const a=Math.acos(T.MathUtils.clamp(v.z,-1,1)),h=1+rise(a),s=Math.hypot(v.x,v.y)||1
    // the normal of r(a): lean it back by the slope
    const e=new T.Vector3(v.x/s*v.z,v.y/s*v.z,-s),m=v.clone().multiplyScalar(h).addScaledVector(e,-slope(a)).normalize()
    q.setXYZ(i,v.x*h*r,v.y*h*r,v.z*h*r);n.setXYZ(i,m.x,m.y,m.z)
  }
  return g
}
export async function eyeKit(scene,p,mobile,own={}){
  const iris=image('iris'),sclera=image('sclera');sclera.wrapS=T.RepeatWrapping;await Promise.all([iris.ready,sclera.ready])
  return (i,[x,y,z,r],lit,far=false)=>{
    // the ball that was baked: 49 meridians of 25 places each
    const a=lit.geometry.attributes,W=25,H=49,d=new Uint16Array(W*H*4),open=v=>4*v**4
    for(let k=0;k<W*H;k++){for(let c=0;c<3;c++)d[4*k+c]=T.DataUtils.toHalfFloat(open(a.aSky.getComponent(k,c))+open(a.aBounce.getComponent(k,c)));d[4*k+3]=T.DataUtils.toHalfFloat(1)}
    const light=new T.DataTexture(d,W,H,T.RGBAFormat,T.HalfFloatType);Object.assign(light,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,needsUpdate:true})
    lit.visible=false;lit.userData.barrier=false
    const u={uIris:{value:iris},uSclera:{value:sclera},uField:{value:light},uPupil:{value:.32},uTurn:{value:new T.Matrix3()},uR:{value:r},uFar:{value:far?1:0},...(far?own:{})}
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.045,metalness:0});m.userData.hasGI=true
    const mine=far&&own.uOwn
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,u)
      s.vertexShader='varying vec3 vBall,vBallN,vPlace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBall=position;vBallN=normal;vPlace=(modelMatrix*vec4(position,1.)).xyz;')
      let c=`varying vec3 vBall,vBallN,vPlace;uniform sampler2D uIris,uSclera,uField;uniform float uPupil,uR,uFar;${mine?'uniform sampler2D uOwn;uniform vec3 uOwnX,uOwnY,uOwnAt;uniform float uOwnOn;':''}float grit(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float thread(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);i.x=mod(i.x,512.);float j=mod(i.x+1.,512.);return mix(mix(grit(i),grit(vec2(j,i.y)),f.x),mix(grit(i+vec2(0.,1.)),grit(vec2(j,i.y+1.)),f.x),f.y);}uniform mat3 uTurn;
      ${outlook}
      vec3 fieldAt(vec3 n){return texture2D(uField,vec2((acos(clamp(n.y,-1.,1.))/3.14159*24.+.5)/25.,(fract(atan(n.z,n.x)/6.28318)*48.+.5)/49.)).rgb;}
      float irisy;vec2 onIris;\n`+s.fragmentShader
      const swap=(a,b)=>{if(!c.includes(a))throw new Error('眼睛：找不到著色段落 '+a);c=c.replace(a,()=>b)}
      swap('#include <map_fragment>',`
        vec3 q=vBall/uR,qn=normalize(vBallN),away=normalize(q);float ang=acos(clamp(away.z,-1.,1.));
        vec2 at=vec2(atan(away.y,away.x)/6.28318+.5,1.-ang/3.14159);
        vec3 white_=textureGrad(uSclera,at,vec2(dFdx(ang),0.)/6.3,vec2(0.,dFdy(ang))/3.15).rgb;
        // down through the clear dome to where the iris lies
        vec3 look=normalize(transpose(uTurn)*(vPlace-cameraPosition)),bent=refract(look,qn,1./1.36);
        float reach=(.775-q.z)/min(-.02,bent.z);onIris=(q.xy+bent.xy*reach)/.505;float rad=length(onIris);
        irisy=smoothstep(.600,.548,ang);
        // it opens and closes: the threads are drawn out between the pupil and the rim
        float pr=max(0.,(rad-uPupil)/(1.-uPupil)),told=mix(.235,.275,uFar)+mix(.765,.725,uFar)*pr;
        vec2 iq=onIris/max(rad,1e-4)*min(told,.90)*.5+.5;float w=length(fwidth(onIris))*.36,wide=mix(w,max(w,.0085),uFar);
        vec3 threads=textureGrad(uIris,iq,vec2(wide,0.),vec2(0.,wide)).rgb;
        // so large that one sees between the threads
        if(uFar>.5){float turn_=atan(onIris.y,onIris.x)/6.28318+.5,sway=.010*sin(rad*9.+turn_*40.),fine=thread(vec2((turn_+sway*.4)*512.,rad*1.7+7.)),finer=thread(vec2(fract((turn_-sway*.25)*3.)*512.,rad*3.1));
          threads*=mix(1.,.30+.95*fine*fine+.70*finer*finer,smoothstep(.02,.004,w)*smoothstep(1.02,.8,rad));threads=threads*threads*1.9+threads*.18;}
        float hole=smoothstep(uPupil+.014+w,uPupil-.010,rad+(uFar>.5?.007*thread(vec2((atan(onIris.y,onIris.x)/6.28318+.5)*512.,3.)):.0035*sin(atan(onIris.y,onIris.x)*17.)+.003*sin(atan(onIris.y,onIris.x)*41.+1.)));
        vec3 deep=mix(threads*1.12,vec3(.0025),hole);deep*=1.-.75*smoothstep(.90,1.04,rad);
        if(uFar>.5)white_=white_*white_*vec3(.74,.68,.66)*(1.-.35*smoothstep(1.0,.6,ang));
        diffuseColor.rgb=mix(white_*(1.-.45*smoothstep(.72,.58,ang)),deep,irisy);`)
      swap('#include <lights_fragment_maps>',`
        vec3 wn=normalize(uTurn*qn);
        // it is not a painted ball: light gets a little way in, and comes out again redder and farther on
        vec3 field=(uFar>.5?mix(.80,1.25,irisy):1.)*fieldAt(wn)*mix(.86,1.,1.-irisy)+.12*(fieldAt(-wn)+fieldAt(vec3(0.,1.,0.)))*vec3(.9,.34,.22)*(1.-irisy);
        // the iris is lit through the dome, most on the side away from the light
        vec3 fw=normalize(uTurn[2]),ex=uTurn[0],ey=uTurn[1];
        vec3 across=fieldAt(normalize(fw*.55-ex*onIris.x-ey*onIris.y));field=mix(field,mix(fieldAt(fw),across,.55)*1.15,irisy);
        irradiance+=PI*field;
        #include <lights_fragment_maps>
        #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
          iblIrradiance=vec3(0.);
          vec3 away_=reflect(normalize(vPlace-cameraPosition),normalize(wn+mix(.004*sin(vPlace*61.),.0012*sin(vPlace*4.),uFar)));
          vec4 seen=uFar>.5?vec4(yard(vPlace,away_)*.5${mine?'*(1.-.85*hole*irisy*uOwnOn)':''},1.):throughWindow(vPlace,away_);
          radiance=mix(radiance*clamp(dot(fieldAt(away_),vec3(.5)),.1,1.2),seen.rgb,seen.a);
        #endif`)
      // under water the threads are not chalk: the sun reaches them through the dome
      swap('#include <opaque_fragment>',`outgoingLight+=irisy*reflectedLight.directDiffuse*.35;
        ${mine?`{ // the dark in the middle is a mirror, bent as the dome is bent
          vec3 rr=reflect(normalize(vPlace-cameraPosition),wn);vec2 st=vec2(dot(rr,uOwnX),dot(rr,uOwnY))/.86;float r2=dot(st,st);
          vec3 me=texture2D(uOwn,st*(.5-.06*r2)+.5).rgb;me=mix(vec3(dot(me,vec3(.3,.55,.15))),me,.62)*vec3(.86,.97,1.10);
          outgoingLight+=min(me,vec3(2.2))*OWN*hole*irisy*uOwnOn*smoothstep(1.12,.55,sqrt(r2));}`.replace('OWN','.17'):''}
        #include <opaque_fragment>`)
      s.fragmentShader=c
    }
    m.customProgramCacheKey=()=>mine?'eye with the room in it':'eye'
    const o=new T.Mesh(globe(r,Math.round((mobile?48:r<.3?60:88)*(far?1.5:1))),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.name='eye '+i;scene.add(o)
    if(far)o.userData.excludeProbe=true;Object.assign(o.userData,{r,u,far,set(){u.uTurn.value.setFromMatrix4(o.matrixWorld)},field:light});return o
  }
}
