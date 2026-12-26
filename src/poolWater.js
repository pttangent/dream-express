import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {HALF,REVEAL,DEPTH,DECK,ENTRY,EXIT,RISE,RUN} from './pool.js'
import {FIELD,swellGLSL,rippleGLSL} from './poolWaves.js'
import {FLOOR,sunGLSL,fresnelGLSL} from './poolLight.js'

const n=x=>x<0?'('+Number(x).toFixed(5)+')':Number(x).toFixed(5)
const vertexShader=`
varying vec3 point;
void main(){vec4 w=modelMatrix*vec4(position,1.);point=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
// The basin is simple enough to be followed exactly: every ray that enters the water
// is bent and taken down to the tile it really meets, at any angle, however low the eye.
const fragmentShader=`
precision highp float;precision highp sampler3D;
varying vec3 point;
uniform sampler2D tDiffuse,uBed;uniform mat4 textureMatrix;uniform vec3 color;
uniform sampler3D uSkyVol,uBounceVol;uniform vec3 uOrigin,uRoom,uGrid,uSunRGB;uniform float uBounce,uLevel;
uniform vec4 uRing,uDuck,uBoard;
${swellGLSL}${rippleGLSL}${sunGLSL}${fresnelGLSL}
vec3 unpackLight(vec3 e){e*=e;return e*e*4.;}
vec3 probe(vec3 uvw,float axis){
  vec3 p=vec3(uvw.xy,(uvw.z+axis)/6.);
  return unpackLight(texture(uSkyVol,p).rgb)+uBounce*unpackLight(texture(uBounceVol,p).rgb);
}
vec3 lightField(vec3 p,vec3 m){
  vec3 edge=.5001/uGrid,q=clamp((p-uOrigin+m*.138)/uRoom,edge,1.-edge);
  return probe(q,m.x>=0.?0.:1.)*m.x*m.x+probe(q,m.y>=0.?2.:3.)*m.y*m.y+probe(q,m.z>=0.?4.:5.)*m.z*m.z;
}
float hash(vec2 p){vec3 s=fract(p.xyx*vec3(.1013,.1031,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
void near(float t,vec3 m,inout float best,inout vec3 N){if(t>.0005&&t<best){best=t;N=m;}}
void main(){
  vec3 V=normalize(point-cameraPosition);
  float d=length(point-cameraPosition);
  vec2 p=point.xz;
  float fw=min(3.,max(length(dFdx(p)),length(dFdy(p))));
  vec2 g=swellSlope(p,fw)+rippleSlope(p)*exp(-.9*fw*fw);
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float c=max(.02,dot(-V,N)),F=fresnel(c);

  // Up: the room, looked up in the mirror where the bent ray really arrives.
  vec3 R=reflect(V,N);R.y=max(R.y,.004);R=normalize(R);
  vec3 lim=vec3(R.x>0.?${n(HALF)}:${n(-HALF)},4.6,R.z>0.?4.:-26.);
  vec3 tt=(lim-point)/(R+vec3(1.e-6));
  float reach=clamp(min(tt.x,min(tt.y,tt.z)),.05,34.);
  vec3 A=point+R*reach;
  vec4 m=textureMatrix*vec4(A.x-${n((FIELD.x0+FIELD.x1)/2)},-(A.z-${n((ENTRY+EXIT)/2)}),A.y-uLevel,1.);
  vec2 uv=clamp(m.xy/m.w,.0015,.9985);
  vec3 up=textureLod(tDiffuse,uv,clamp(log2(1.+fw*9.),0.,3.5)).rgb;
  // and the sun itself, broken up
  float spread=.00042+.02*fw*fw;
  float lobe=exp(-(1.-dot(R,uSun))/spread)/(6.2832*spread);
  up+=uSunRGB*min(lobe,44.)*sunAt(point);

  // Down.
  vec3 r=refract(V,N,1./1.333);
  vec3 o=vec3(p.x,0.,p.y);
  float t=1.e4;vec3 M=vec3(0.,1.,0.);
  if(p.x<${n(-HALF)})near(.05/-r.y,vec3(0.,1.,0.),t,M);
  else{
    near(${n(DEPTH)}/-r.y,vec3(0.,1.,0.),t,M);
    near((r.x>0.?${n(HALF)}-o.x:${n(-HALF)}-o.x)/r.x,vec3(-sign(r.x),0.,0.),t,M);
    for(int side=0;side<2;side++){
      float s=side==0?1.:-1.,edge=side==0?${n(ENTRY)}:${n(EXIT)};
      if(s*(o.z-edge)<-4.2)continue;
      for(int k=0;k<5;k++){
        float y=${n(DECK)}-float(k)*${n(RISE)},e=edge-s*float(k)*${n(RUN)};
        float a=y<0.?y/r.y:-1.;                      // a tread
        if(a>0.&&s*(o.z+r.z*a-e)>0.)near(a,vec3(0.,1.,0.),t,M);
        a=(e-o.z)/r.z;                               // the riser in front of it
        float h=r.y*a;
        if(a>0.&&s*r.z>0.&&h<y&&h>y-${n(RISE)}-.001)near(a,vec3(0.,0.,-s),t,M);
      }
    }
  }
  vec3 P=o+r*t;
  vec2 st=abs(M.y)>.5?P.xz:(abs(M.x)>.5?P.zy:P.xy);
  float px=max(.0006,fw*(1.+.15/c)*.7);
  const vec2 unit=vec2(.10);
  vec2 q=abs(fract(st/unit+.5)-.5)*unit;
  float grout=(1.-smoothstep(.0016,.0016+px,min(q.x,q.y)))*min(1.,.0032/px);
  float fade=1.-smoothstep(.04,.14,px);
  vec3 tile=vec3(.54,.72,.73)*(1.+(hash(floor(st/unit+.0001))-.5)*.13*fade)*(1.-.40*grout);
  // Where the net of rays came down. Steps and walls stand in its way sooner.
  vec3 bent=refract(-uSun,vec3(0.,1.,0.),1./1.333);
  vec2 q2=P.xz+bent.xz/-bent.y*(P.y+${n(DEPTH)});
  vec2 bedUV=(q2-vec2(${n(FLOOR.x0)},${n(FLOOR.z0)}))/vec2(${n(FLOOR.x1-FLOOR.x0)},${n(FLOOR.z1-FLOOR.z0)});
  vec3 sun=texture2D(uBed,bedUV).rgb*max(0.,dot(M,-bent))/-bent.y;
  vec3 drink=vec3(.215,.03,.028);
  float depth=-P.y;
  // read the light in the open water, not inside the masonry
  float ramp=max(P.z-${n(ENTRY-RUN*5)},${n(EXIT+RUN*5)}-P.z)/${n(RUN*5)};
  float free=mix(-.86,.22,clamp(ramp,0.,1.));
  vec3 sky=lightField(vec3(P.x,max(P.y,free),P.z),M)*exp(-drink*depth*1.35);
  vec3 down=tile*(sky+sun*exp(-drink*depth/-bent.y)/3.14159);
  vec3 body=lightField(vec3(p.x,.1,p.y),vec3(0.,1.,0.))*vec3(.22,.50,.52);
  vec3 keep=exp(-drink*t);
  down=down*keep+body*(1.-exp(-.16*t));
  gl_FragColor=vec4(mix(down,up,F),1.);
}`
export function water(scene,p,shared,gi,bed,mobile){
  const w=FIELD.x1-FIELD.x0,l=ENTRY-EXIT
  const size=mobile?640:1440
  const plane=new Reflector(new T.PlaneGeometry(w,l),{
    clipBias:.0015,textureWidth:size,textureHeight:Math.round(size*.625),multisample:mobile?0:4,
    shader:{uniforms:{tDiffuse:{value:null},color:{value:new T.Color(0xffffff)},textureMatrix:{value:null}},vertexShader,fragmentShader}
  })
  plane.name='水面'
  plane.rotation.x=-Math.PI/2
  plane.position.set((FIELD.x0+FIELD.x1)/2,0,(ENTRY+EXIT)/2)
  const m=plane.material
  Object.assign(m.uniforms,shared,{uBed:{value:bed.texture}})
  for(const key of ['uSkyVol','uBounceVol','uOrigin','uRoom','uGrid','uBounce'])m.uniforms[key]=gi[key]
  m.transparent=false;m.depthWrite=true
  const rt=plane.getRenderTarget()
  rt.texture.generateMipmaps=true;rt.texture.minFilter=T.LinearMipmapLinearFilter
  scene.add(plane)
  return plane
}
