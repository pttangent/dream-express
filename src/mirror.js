import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
const vertexShader=`
uniform mat4 textureMatrix;
varying vec4 proj;
varying vec3 point;
void main(){
  proj=textureMatrix*vec4(position,1.);
  vec4 wp=modelMatrix*vec4(position,1.);
  point=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`
const fragmentShader=`
uniform sampler2D tDiffuse,uGrain;
uniform vec3 color;
uniform float uTime;
varying vec4 proj;
varying vec3 point;
void main(){
 vec3 viewDir=normalize(cameraPosition-point);
 vec2 p=point.xz;
 vec3 micro=texture2D(uGrain,p*.26).rgb-.5;
 vec2 uv=proj.xy/proj.w;
 float fresnel=pow(1.-max(viewDir.y,0.),5.);
 float d=length(cameraPosition-point);
 vec3 result;
 #ifdef POOL
   vec2 r=texture2D(uGrain,p*.14+vec2(uTime*.017,.004*uTime)).gb-.5;
   vec2 s=texture2D(uGrain,p.yx*.126-vec2(.005,.009)*uTime).rg-.5;
   vec2 wave=vec2(sin(p.x*7.+uTime*.76+p.y*3.3),sin(p.y*13.-uTime*1.2+p.x*4.))*.002;
   vec2 ripple=(r+s)*.046+wave;
   vec2 sampleUV=clamp(uv+ripple/(.6+d*.06),.002,.998);
   result=textureLod(tDiffuse,sampleUV,.4).rgb;
   float amount=clamp(.107+.87*fresnel+3.*ripple.y,.06,.96);
   gl_FragColor=vec4(result*vec3(.84,.96,1.)+.025*vec3(.15,.74,.91),amount);
 #else
   vec2 off=(micro.rg+texture2D(uGrain,p*.055).gb-.5)*.031;
   float gloss=clamp(.31+micro.b+texture2D(uGrain,p*.07).r-.5,.04,.76);
   float lod=clamp(2.1+log2(1.+.55*d)-gloss*2.4,1.,6.);
   result=textureLod(tDiffuse,uv+off,lod).rgb;
   gl_FragColor=vec4(result,min(.48,(.05+.55*fresnel)*gloss));
 #endif
}`
export function mirror(scene,p,texture,mobile=false){
  const wet=p.id===3
  const uniforms={
    tDiffuse:{value:null},color:{value:new T.Color(0xffffff)},
    textureMatrix:{value:new T.Matrix4()},uTime:{value:0},uGrain:{value:null}
  }
  const w=mobile?512:wet?1280:800
  const plane=new Reflector(new T.PlaneGeometry(p.width,p.back-p.front),{
    clipBias:.0002,textureWidth:w,textureHeight:Math.round(w*.625),multisample:0,
    shader:{uniforms,vertexShader,fragmentShader:(wet?'#define POOL\n':'')+fragmentShader}
  })
  plane.name='planar-reflection'
  plane.position.set(0,wet?p.waterLevel:.003,(p.front+p.back)*.5)
  plane.rotation.x=-Math.PI/2
  plane.material.uniforms.uGrain.value=texture
  plane.material.transparent=true;plane.material.depthWrite=wet
  const rt=plane.getRenderTarget()
  rt.texture.generateMipmaps=true;rt.texture.minFilter=T.LinearMipmapLinearFilter
  scene.add(plane)
  return t=>plane.material.uniforms.uTime.value=t
}
