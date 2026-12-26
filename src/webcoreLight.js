import * as T from 'three'
import {ORIGIN,SIZE,V} from './webcoreVoxel.js'

// Light for things made of pixels. Nothing here smooths a pixel; it only makes the light on it true.
//  1. the bake: every page and every object gives off its own colours (tools/webcore-bake.mjs)
//  2. two lights that move, walked block by block to what they fall on, so they throw block shadows
//  3. the same blocks say how closed in a corner is
//  4. each pixel of a virtual thing is its own small tile: a little lighter, a little rougher, bevelled
export const MOVING=2
// q: how much of this a pass gets. Reflections of the room do without the moving lights and corners
export const light={q:{value:1},seen:{value:null},occ:{value:null},lamp:{value:Array.from({length:MOVING},()=>new T.Vector4(0,-9,0,1))},hue:{value:Array.from({length:MOVING},()=>new T.Vector3())}}
export function blocks(occ){
  const t=new T.Data3DTexture(occ||new Uint8Array(1),...(occ?SIZE:[1,1,1]));t.format=T.RedFormat;t.unpackAlignment=1;t.minFilter=occ?T.LinearMipmapLinearFilter:T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=!!occ;t.needsUpdate=true;light.occ.value?.dispose();light.occ.value=t;return t
}
const C=.1,GRID=[54,36,240],ACROSS=20,DOWN=12
const f=v=>v.toFixed(4),OR=`vec3(${ORIGIN.map(f)})`,SZ=`vec3(${SIZE.map(v=>f(v*V))})`
// Twelve times a second, like everything that came over the wire, every block of the room looks towards
// each lamp and walks there block by block. Materials only read the answer: walking inside each of them
// cost 10 ms a frame, once for the whole room costs next to nothing.
export function walker(){
  const out=new T.WebGLRenderTarget(ACROSS*GRID[0],DOWN*GRID[1],{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false}),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const m=new T.ShaderMaterial({uniforms:{occ:light.occ,lamp:light.lamp},depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp sampler3D;uniform sampler3D occ;uniform vec4 lamp[${MOVING}];
    void main(){vec2 px=floor(gl_FragCoord.xy),t=floor(px/vec2(${f(GRID[0])},${f(GRID[1])}));vec3 c=vec3(px-t*vec2(${f(GRID[0])},${f(GRID[1])}),t.y*${f(ACROSS)}+t.x),p=(c+.5)*${f(C)}+${OR};vec4 r=vec4(0.);
      for(int i=0;i<${MOVING};i++){vec3 d=lamp[i].xyz-p;float l=length(d);if(l>lamp[i].w)continue;float n=floor((l-.17)/.07),ok=1.;for(float k=1.6;k<n;k++){vec3 q=((p+d*(k*.07/l))-${OR})/${SZ};if(textureLod(occ,q,0.).r>.5){ok=0.;break;}}r[i]=ok;}
      gl_FragColor=r;}`})
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),m));light.seen.value=out.texture;
  return {run(r){const old=r.getRenderTarget();r.setRenderTarget(out);r.render(scene,cam);r.setRenderTarget(old)},dispose(){out.dispose();m.dispose()}}
}
export function relight(m,{pixel=0,open=true,meets=false}={}){
  if(m.userData.relit||!m.isMeshStandardMaterial)return;m.userData.relit=true
  const old=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(s,r){
    old.call(this,s,r);s.uniforms.occ=light.occ;s.uniforms.seen=light.seen;s.uniforms.lamp=light.lamp;s.uniforms.hue=light.hue;s.uniforms.q7=light.q
    if(pixel)s.vertexShader='varying vec3 vLocal,vLocalN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;vLocalN=normal;')
    s.fragmentShader=`uniform float q7;uniform mediump sampler3D occ;uniform sampler2D seen;uniform vec4 lamp[${MOVING}];uniform vec3 hue[${MOVING}];${pixel?'varying vec3 vLocal,vLocalN;':''}
      float solid(vec3 p,float l){return textureLod(occ,(p-${OR})/${SZ},l).r;}
      float bit(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      // which of the lamps this block can see: worked out for the whole room in one go, see walk()
      vec4 sees(vec3 p){vec3 c=clamp(floor((p-${OR})/${f(C)}),vec3(0.),vec3(${GRID.map(v=>f(v-1))}));vec2 t=vec2(mod(c.z,${f(ACROSS)}),floor(c.z/${f(ACROSS)}));return textureLod(seen,(t*vec2(${f(GRID[0])},${f(GRID[1])})+c.xy+.5)/vec2(${f(ACROSS*GRID[0])},${f(DOWN*GRID[1])}),0.);}
      `+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        ${pixel?`{vec3 c=floor(vLocal/${f(pixel)}+vLocalN*.35);float a=bit(c+7.),fade=1.-smoothstep(3.,8.,length(vViewPosition));diffuseColor.rgb*=1.+(a-.5)*.34*fade;roughnessFactor=clamp(roughnessFactor+(bit(c+31.)-.5)*.5*fade,.08,1.);}`:''}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${pixel?`{vec3 q=fract(vLocal/${f(pixel)}+vLocalN*.35)-.5,b=sign(q)*smoothstep(.36,.5,abs(q))*(1.-abs(normalize(vLocalN)));float fade=1.-smoothstep(1.2,3.2,length(vViewPosition));vec3 px=dFdx(vLocal),py=dFdy(vLocal),vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
          float A=dot(px,px),B2=dot(px,py),C2=dot(py,py),D=max(1e-12,A*C2-B2*B2),e=dot(b,px),g=dot(b,py);vec3 w=vx*((C2*e-B2*g)/D)+vy*((A*g-B2*e)/D);normal=normalize(normal+w*.5*fade);}`:''}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {vec3 wN=normalize(inverseTransformDirection(normal,viewMatrix)),P=dWorld+wN*.09;vec4 eyes=sees(P);
        if(q7>.5)for(int i=0;i<${MOVING};i++){vec3 L=lamp[i].xyz-dWorld;float d2=dot(L,L),R=lamp[i].w;if(d2>R*R)continue;float d=sqrt(d2);L/=d;float nl=dot(wN,L);if(nl<=.0)continue;
          float at=1.-d2*d2/(R*R*R*R);at=at*at/(d2+.03);if(at*nl*max(hue[i].x,max(hue[i].y,hue[i].z))<.004)continue;at*=eyes[i];if(at<=0.)continue;
          vec3 H=normalize(L+normalize(cameraPosition-dWorld));float g=1.-material.roughness;reflectedLight.directDiffuse+=hue[i]*at*nl*material.diffuseColor;reflectedLight.directSpecular+=min(hue[i]*at*nl*g*g*pow(max(0.,dot(wN,H)),4.+260.*g*g)*(.10+3.*material.specularColor),hue[i]*.45);}}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${meets?'{float a=smoothstep(.05,.5,solid(dWorld,.8));vec3 c=floor(dWorld/.02);totalEmissiveRadiance+=mix(vec3(.03,.14,1.),vec3(.4,.7,1.),bit(c))*a*step(bit(c+9.),a)*2.2;}':''}`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        ${open?`if(q7>.5){vec3 wN=normalize(inverseTransformDirection(normal,viewMatrix));float k=.55*max(0.,solid(dWorld+wN*.12,.6)-.3)+.5*max(0.,solid(dWorld+wN*.26,1.6)-.16)+.55*max(0.,solid(dWorld+wN*.5,2.5)-.08);float a=max(.22,1.-k*1.5)*mix(.62,1.,smoothstep(0.,.3,dWorld.y+wN.y*.3+.12));reflectedLight.indirectDiffuse*=a;reflectedLight.indirectSpecular*=mix(.35,1.,a);}`:''}`)
  }
  m.customProgramCacheKey=()=>key+' relit '+[pixel,open,meets]
}
