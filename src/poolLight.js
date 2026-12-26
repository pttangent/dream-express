import * as T from 'three'
import {HALF,REVEAL,COVE,DEPTH,ENTRY,EXIT,bays} from './pool.js'
import {FIELD,swellGLSL,rippleGLSL} from './poolWaves.js'

// Sunlight in this room is followed, not painted. A net of rays comes in through the
// six openings and meets the moving surface. What goes through is bent and lands on
// the pool floor; the little that is thrown back lands on the empty wall. How bright
// a spot is, is only ever how much the net has been squeezed there.
const n=x=>x<0?'('+Number(x).toFixed(5)+')':Number(x).toFixed(5)
const wall=4.6-COVE,length=wall+COVE*Math.PI/2
export const FLOOR={x0:-HALF-REVEAL,x1:HALF+1.35,z0:EXIT-1,z1:ENTRY+1.1}
export const WALL={s1:length,z0:-26,z1:6}

const openGLSL=`
float arch(vec2 q,float z,float h,float sill,float spring,float s){
  vec2 d=vec2(abs(q.x-z),q.y-spring);
  float e=d.y>0.?length(d)-h:max(d.x-h,sill-q.y);
  return 1.-smoothstep(-s,s,e);
}
float openings(vec2 q,float s){
  return min(1.,${bays.map(b=>`arch(q,${n(b.z)},${n(b.h)},${n(b.sill)},${n(b.spring)},s)`).join('+')});
}
`
export const sunGLSL='uniform vec3 uSun;'+openGLSL+`
// Both faces of a thick wall have to let the ray by.
float sunAt(vec3 p){
  float a=(${n(-HALF)}-p.x)/uSun.x,b=(${n(-HALF-REVEAL)}-p.x)/uSun.x;
  vec3 i=p+uSun*a,o=p+uSun*b;
  float r=b>0.?openings(o.zy,.004+.0047*b):1.;
  return a>0.?r*openings(i.zy,.004+.0047*a):r;
}`
// What floats takes its share of the light first, and one of them only colours it.
const floating=`
uniform vec4 uRing,uDuck,uHead,uBoard;uniform vec3 uRingTint;
float past(vec3 o,vec4 ball){return smoothstep(ball.w-.02,ball.w+.02,length(cross(ball.xyz-o,uSun)));}
vec3 floated(vec2 p){
  float d=length(p-uRing.xy);
  vec3 c=mix(vec3(1.),uRingTint,smoothstep(uRing.w+.012,uRing.w-.012,abs(d-uRing.z)));
  vec3 o=vec3(p.x,0.,p.y);
  c*=past(o,uDuck)*past(o,uHead);
  vec2 b=p-uBoard.xy;b=vec2(uBoard.z*b.x-uBoard.w*b.y,uBoard.w*b.x+uBoard.z*b.y);
  vec2 e=abs(b)-vec2(.26,.80);
  return c*smoothstep(-.014,.014,length(max(e,0.))+min(0.,max(e.x,e.y))-.08);
}`
export const fresnelGLSL=`
float fresnel(float c){
  float g=sqrt(max(0.,.7769+c*c)),a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);
  return clamp(.5*a*a*(1.+b*b),0.,1.);
}`
export function sunNet(renderer,p,shared,mobile){
  const options={type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}
  const bed=new T.WebGLRenderTarget(mobile?320:576,mobile?1024:2048,options)
  const shine=new T.WebGLRenderTarget(mobile?192:288,mobile?768:1280,{...options})
  bed.texture.anisotropy=8
  const g=new T.PlaneGeometry(1,1,mobile?88:152,mobile?352:640)
  const w=FIELD.x1-FIELD.x0,l=FIELD.z1-FIELD.z0
  g.translate(.5,.5,0);g.scale(w,l,1);g.translate(FIELD.x0,FIELD.z0,0)
  const common='precision highp float;varying vec2 vFrom;varying float vShare;\n'
  const head=common+swellGLSL+rippleGLSL+fresnelGLSL+`
    uniform vec3 uSun;
    vec3 surface(vec2 p){vec2 g=swellSlope(p,0.)+rippleSlope(p);return normalize(vec3(-g.x,1.,-g.y));}`
  const tail=code=>common+sunGLSL+floating+`uniform vec3 uSunRGB;
    void main(){
      vec2 a=dFdx(vFrom),b=dFdy(vFrom);
      float squeezed=abs(a.x*b.y-a.y*b.x)/TEXEL;
      float open=sunAt(vec3(vFrom.x,0.,vFrom.y));
      if(open<.002)discard;
      vec3 c=uSunRGB*uSun.y*vShare*squeezed*open*floated(vFrom);
      gl_FragColor=vec4(min(c,vec3(60.)),1.);
    }`.replace('TEXEL',code)
  const net=(vertex,target,box)=>new T.ShaderMaterial({
    uniforms:shared,vertexShader:head+vertex,
    fragmentShader:tail(n((box[1]-box[0])*(box[3]-box[2])/target.width/target.height)),
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,
    depthTest:false,depthWrite:false,side:T.DoubleSide,transparent:true
  })
  const through=net(`
    void main(){
      vec2 p=position.xy;vec3 N=surface(p),r=refract(-uSun,N,1./1.333);
      vec2 to=p+r.xz/-r.y*${n(DEPTH)};
      vFrom=p;vShare=1.-fresnel(dot(uSun,N));
      gl_Position=vec4((to-vec2(${n(FLOOR.x0)},${n(FLOOR.z0)}))/vec2(${n(FLOOR.x1-FLOOR.x0)},${n(FLOOR.z1-FLOOR.z0)})*2.-1.,0.,1.);
    }`,bed,[FLOOR.x0,FLOOR.x1,FLOOR.z0,FLOOR.z1])
  const back=net(`
    void main(){
      vec2 p=position.xy;vec3 N=surface(p),r=reflect(-uSun,N);
      vFrom=p;vShare=fresnel(dot(uSun,N));
      // up the wall, round the cove
      float t=(${n(HALF)}-p.x)/r.x,s=r.y*t;
      if(s>${n(wall)}){
        vec2 o=vec2(p.x-${n(HALF-COVE)},-${n(wall)}),d=r.xy;
        float A=dot(d,d),B=dot(o,d),C=dot(o,o)-${n(COVE*COVE)};
        t=(-B+sqrt(max(0.,B*B-A*C)))/A;
        vec2 q=o+d*t;s=${n(wall)}+${n(COVE)}*atan(q.y,q.x);
      }
      gl_Position=vec4(s/${n(length)}*2.-1.,(p.y+r.z*t-${n(WALL.z0)})/${n(WALL.z1-WALL.z0)}*2.-1.,0.,1.);
    }`,shine,[0,length,WALL.z0,WALL.z1])
  const mesh=new T.Mesh(g,through),scene=new T.Scene(),cam=new T.Camera()
  mesh.frustumCulled=false;scene.add(mesh)
  const black=new T.Color(0),before=new T.Color()
  let turn=0
  function draw(){
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),auto=renderer.shadowMap.autoUpdate
    renderer.getClearColor(before);renderer.setClearColor(black,0);renderer.shadowMap.autoUpdate=false
    // A phone draws them in turns; nobody can tell light that is one frame old.
    const jobs=mobile&&turn>1?[[[through,bed]],[[back,shine]]][turn%2]:[[through,bed],[back,shine]]
    for(const [m,rt] of jobs){mesh.material=m;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam)}
    turn++
    renderer.setRenderTarget(target);renderer.setClearColor(before,alpha);renderer.shadowMap.autoUpdate=auto
  }
  return {bed,shine,draw,dispose(){bed.dispose();shine.dispose();g.dispose();through.dispose();back.dispose()}}
}
// The glazed tile of the Azure Pool: its colours, its rounded shoulders, its joints, and
// above all the way it was laid. No two were pressed into the bed at the same angle, so
// each one shows another piece of the room, and a wall of one colour is never one colour.
export const TILE=.10
const JOINT=.0036,LIP=.0024
const laid=`
  float upright=1.-smoothstep(.3,.6,abs(wn.y));
  vec2 cell=floor(st/${n(TILE)}),at=fract(st/${n(TILE)})-.5;
  vec2 foot=fwidth(st);
  float seen=1.-smoothstep(.12,.8,max(foot.x,foot.y)/${n(TILE)});
  float a=speckle(cell),b=speckle(cell*1.7+31.),e=speckle(cell+71.3);
  float mortar=groove(st,vec2(${n(TILE)}),${n(JOINT/2)});
  vec3 glaze=vec3(1.+(a-.5)*.075*seen,1.+(a-.5)*.06*seen,1.+(b-.5)*.07*seen);
  float course=upright*step(0.,st.y)*step(st.y,${n(TILE)});
  glaze*=mix(vec3(1.),vec3(.47,.70,.70),course);
  surfaceTint=mix(glaze,glaze*(.60+.35*readout.r),mortar);
  // the angle it was set at, the slow wave of the glaze, the round of its edge
  vec2 side=(.5-abs(at))*${n(TILE)}-${n(JOINT/2)};
  vec2 lip=clamp(1.-side/${n(LIP)},0.,1.)*step(vec2(0.),side);
  lean=(vec2(a,b)-.5)*.092+vec2(sin(at.x*6.2832+a*6.),cos(at.y*6.2832+b*6.))*.013;
  lean+=sign(at)*lip*lip*.38*(1.-smoothstep(vec2(.0012),vec2(.007),foot));
  lean*=seen*(1.-mortar);
  relief=0.;reflectivity=.72*mortar+.05*(e-.5)+.34*(1.-seen);
  joint=mortar;blur=.012+.075*(1.-seen);apart=seen;
`
// What a tile sees. The room is a box with six holes and a strip of sky, so the ray that
// leaves the glaze can simply be followed to whatever it meets.
const seenGLSL=openGLSL+`
vec3 glimpse(vec3 P,vec3 R,float soft){
  vec3 white=vec3(.66,.74,.71);
  if(P.x<${n(-HALF-.02)})return white*lightField(P+R*.4,-R);
  vec3 r=R+vec3(1.e-5);
  float tx=((r.x>0.?${n(HALF)}:${n(-HALF)})-P.x)/r.x,ty=((r.y>0.?4.6:0.)-P.y)/r.y,tz=((r.z>0.?4.:-26.)-P.z)/r.z;
  if(tx<.002)tx=99.;if(ty<.002)ty=99.;if(tz<.002)tz=99.;
  float t=min(tx,min(ty,tz));vec3 h=P+R*t;
  float s=.01+soft*t;
  vec3 sky=mix(vec3(1.62,1.50,1.72),vec3(.86,1.16,1.72),smoothstep(-.05,.55,R.y));
  if(t==tx){
    vec3 c=white*lightField(h,vec3(-sign(R.x),0.,0.));
    return R.x<0.?mix(c,sky*1.25,openings(h.zy,s)):c;
  }
  if(t==ty){
    if(R.y>0.){
      vec3 c=white*lightField(h,vec3(0.,-1.,0.));
      return mix(c,vec3(2.5,2.62,2.7),1.-smoothstep(${n(-HALF+.72)}-s,${n(-HALF+.72)}+s,h.x));
    }
    vec3 up=lightField(h+vec3(0.,.1,0.),vec3(0.,1.,0.));
    // the water, and in it the same strip of sky once more
    float x=h.x-R.x/min(-.05,R.y)*4.6;
    float strip=(1.-smoothstep(${n(-HALF+.72)}-3.*s-.1,${n(-HALF+.72)}+3.*s+.1,x))*smoothstep(${n(-HALF)}-3.*s-.1,${n(-HALF)}+3.*s+.1,x);
    float f=.03+.97*pow(1.-min(1.,-R.y),5.);
    return up*vec3(.27,.50,.52)*(1.-f)+f*mix(white*up,vec3(2.5),strip);
  }
  return white*lightField(h,vec3(0.,0.,-sign(R.z)));
}
`
// The empty wall receives it. The same white tile everywhere, laid so that it
// follows the cove instead of jumping from one side of it to the other.
export function receive(material,shared,curved){
  const old=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer)
    Object.assign(shader.uniforms,{uShine:shared.uShine,uSun:shared.uSun,uLevel:shared.uLevel})
    let s=shader.fragmentShader
    const swap=(a,b)=>{if(!s.includes(a))throw new Error('池核：找不到要接上的著色段落 '+a.slice(0,30));s=s.replace(a,b)}
    s=`uniform sampler2D uShine;uniform float uLevel;
    float upWall(vec3 p){return p.y<${n(wall)}?p.y:${n(wall)}+${n(COVE)}*atan(p.y-${n(wall)},p.x-${n(HALF-COVE)});}\n`+s.replace('void main() {',seenGLSL+'\nvoid main() {')
    if(!s.includes('vec3 glimpse('))throw new Error('池核：找不到著色器的開頭')
    if(curved)swap('vec2 st=wallCoords(dWorld,wn);','vec2 st=vec2(dWorld.z,upWall(dWorld));')
    // The wall is laid tile by tile, in the shader instead of by hand.
    const from=s.indexOf('#ifdef TILE'),to=s.indexOf('#endif',from)
    if(from<0)throw new Error('池核：找不到瓷磚的著色段落')
    s=s.slice(0,from)+laid+s.slice(to+6)
    swap('vec3 surfaceTint=','vec2 lean=vec2(0.);float joint=0.,blur=.02,apart=1.;vec3 surfaceTint=')
    swap('normal=reliefNormal(normal,-vViewPosition,relief);',`
      vec3 T1=abs(wn.x)>abs(wn.z)||${curved?'true':'false'}?vec3(0.,0.,1.):vec3(1.,0.,0.),T2=vec3(0.,1.,0.);
      ${curved?'T2=normalize(vec3(wn.y,-wn.x,0.));':'if(abs(wn.y)>max(abs(wn.x),abs(wn.z))){T1=vec3(1.,0.,0.);T2=vec3(0.,0.,1.);}'}
      vec3 set=normalize(wn+T1*lean.x+T2*lean.y);
      normal=normalize((viewMatrix*vec4(set,0.)).xyz);`)
    swap('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
      {
        vec3 out_=normalize(cameraPosition-dWorld),gaze=reflect(-out_,worldN);
        // what the tilt sends behind the wall comes back off its neighbour
        gaze=normalize(gaze+wn*max(0.,.02-dot(gaze,wn)));
        // far off, one pixel holds many tiles and sees a little of everything
        radiance=mix(diffuseField*vec3(.66,.74,.71),glimpse(dWorld+wn*.004,gaze,blur),.3+.7*apart)*(1.-.9*joint)*1.3;
      }`)
    swap('diffuseColor.rgb*=surfaceTint;',`
      float wet=upright*(1.-smoothstep(.012,.05,dWorld.y-uLevel));
      diffuseColor.rgb*=surfaceTint*(1.-.1*wet);reflectivity-=.1*wet;`)
    swap('irradiance+=PI*diffuseField;',`irradiance+=PI*diffuseField;
      if(dWorld.x>${n(HALF-COVE-.02)}&&worldN.x<.2&&worldN.z*worldN.z<.5){
        vec2 to=vec2(upWall(dWorld)/${n(length)},(dWorld.z-${n(WALL.z0)})/${n(WALL.z1-WALL.z0)});
        // Drawn sharp just above the water. The farther the light has to go, the more
        // the width of the sun shows, until it is only brightness.
        float far=clamp(dWorld.y/3.2,0.,1.4);
        vec3 near=textureLod(uShine,to,.15+1.1*far).rgb,loose=textureLod(uShine,to,2.6+2.2*far).rgb;
        irradiance+=1.75*mix(near,loose,.12+.72*smoothstep(.15,1.15,far));
      }`)
    shader.fragmentShader=s
  }
  material.customProgramCacheKey=()=>key+'-pool'+curved
  material.needsUpdate=true
}

// Reeded glass, as in the changing rooms of the Azure Pool: narrow upright flutes. What
// shows through is only that it is lighter on the other side.
export function reeded(material){
  const old=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer)
    shader.vertexShader='varying vec3 vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=position;')
    let s='varying vec3 vPane;\n'+shader.fragmentShader
    const swap=(a,b)=>{if(!s.includes(a))throw new Error('池核：找不到玻璃的著色段落');s=s.replace(a,b)}
    swap('normal=reliefNormal(normal,-vViewPosition,relief);',`
      float sheet=smoothstep(.6,.9,abs(wn.z)),pitch=.016;
      float shown=1.-smoothstep(.08,.30,fwidth(vPane.x)/pitch),x=fract(vPane.x/pitch)-.5;
      vec3 flute=normalize(wn+vec3(x*.7*shown*sheet,0.,0.));
      normal=normalize((viewMatrix*vec4(flute,0.)).xyz);
      // each flute is a lens: it gathers what is behind into a line
      float line=mix(.5,exp(-x*x*26.),shown);
      diffuseColor.rgb*=mix(1.,.86+.22*line,sheet);
      roughnessFactor=mix(roughnessFactor,.14,sheet);`)
    swap('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=sheet*vec3(.10,.125,.13)*(.45+1.1*line)*smoothstep(-.4,2.6,vPane.y);`)
    shader.fragmentShader=s
  }
  material.customProgramCacheKey=()=>key+'-reeded'
  material.needsUpdate=true
}
