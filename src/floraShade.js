import * as T from 'three'
import {LAYER} from './floraShapes.js'
import {blob,kept} from './download.js'

// Petals and leaves are thin. Most of what makes them look alive is the light that has
// gone through them, and it only gets there where the sun really reaches.
const COUNT=34,ROWS=5
export const loadSkins=kept(async mobile=>{
    const S=mobile?256:512
    const pixels=async(name,s)=>{
      const image=await createImageBitmap(await blob('flora/'+name),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
      const c=new OffscreenCanvas(8*s,ROWS*s),x=c.getContext('2d',{willReadFrequently:true})
      x.drawImage(image,0,0,8*s,ROWS*s);image.close();return x.getImageData(0,0,8*s,ROWS*s).data
    }
    const [skin,form,thin]=await Promise.all([pixels('skin.avif',S),pixels('form.avif',S),pixels('thin.webp',S)])
    const stack=(get,srgb)=>{
      const d=new Uint8Array(S*S*4*COUNT)
      for(let k=0;k<COUNT;k++){const X=k%8*S,Y=(k>>3)*S;for(let y=0;y<S;y++){let i=((Y+y)*8*S+X)*4,o=(k*S+y)*S*4;for(let x=0;x<S;x++,i+=4,o+=4)get(d,o,i)}}
      const t=new T.DataArrayTexture(d,S,S,COUNT)
      t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
      t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
      t.generateMipmaps=true;t.anisotropy=mobile?2:4;t.userData.permanent=true;t.needsUpdate=true
      return t
    }
    return {
      skin:{value:stack((d,o,i)=>{d[o]=skin[i];d[o+1]=skin[i+1];d[o+2]=skin[i+2];d[o+3]=thin[i]},true)},
      form:{value:stack((d,o,i)=>{d[o]=form[i];d[o+1]=form[i+1];d[o+2]=form[i+2];d[o+3]=255},false)}
    }
})
// roughness, how much light goes through, down on the surface, how far thin parts may thin out
const kinds=Array.from({length:COUNT},()=>new T.Vector4(.62,.55,.2,0))
const say=(names,...v)=>{for(const n of names.split(' '))kinds[LAYER[n]].set(...v)}
say('daisyA daisyB',.58,.62,.25,.0)
say('cosmosA cosmosB',.60,.80,.45,.0)
say('poppyA poppyB',.50,.98,.35,.0)
say('cornflower',.62,.70,.40,.03)
say('rose',.54,.86,.40,.0)
say('leafRose',.40,.60,.06,.0)
say('buttercup',.20,.42,.0,.0)
say('delphinium',.56,.72,.45,.0)
say('laceFloret',.66,.62,.1,.03)
say('umbellet umbel',.72,.72,.1,.0)
say('leafDaisy leafButtercup',.50,.62,.10,.0)
say('leafCosmos leafLace',.58,.55,.05,.10)
say('leafPoppy',.62,.55,.30,.02)
say('leafBroad leafClimb',.40,.60,.06,.0)
say('leafClover',.56,.62,.20,.0)
say('grass',.46,.70,.05,.02)
say('grassDry panicle',.62,.70,.1,.10)
say('stem',.50,.10,.0,0)
say('stemHairy',.60,.08,.5,0)
say('hairs',.5,.9,.6,.02)
say('scales',.55,.05,.1,0)
say('discDaisy discCosmos discPoppy discCorn',.66,.10,.3,0)
say('solid',.58,.30,.15,0)

const wind=`
attribute vec4 aPart,aTint,aPlant;attribute vec3 aGrow,aWide,aWideN;
uniform float uWindTime,uWind;uniform vec4 uNear[3];
#define grownTo(a,b) mix(a,b,aGrow.z)
vec2 breeze(vec2 p,float t,float phase,out float gust){
  vec2 dir=vec2(.93,.37);float s=dot(p,dir),c=dot(p,vec2(-.37,.93));
  gust=.5+.5*sin(s*.62-t*.72+1.7*sin(c*.41+t*.13));gust*=gust;
  float fast=.5+.5*sin(s*1.9-t*1.9+1.2*sin(c*1.3-t*.31));
  vec2 d=dir*(.012+.085*gust*(.55+.45*fast));
  d+=vec2(sin(t*(1.55+.7*phase)+phase*40.),cos(t*(1.31+.6*phase)+phase*71.))*(.007+.016*gust);
  return d*uWind;
}
// The stem gives as a whole; its top follows a moment later.
void sway(vec3 local,vec3 n,out vec3 moved,out vec3 turned){
  mat3 M=mat3(instanceMatrix);float k2=dot(M[0],M[0]);
  vec2 root=(modelMatrix*instanceMatrix[3]).xz;float H=max(.05,aGrow.y),s=clamp(local.y*sqrt(k2)/H,0.,1.15),gust;
  vec2 D=breeze(root,uWindTime-.30*s,aPlant.w,gust)*H/.65;
  for(int i=0;i<3;i++){
    vec2 a=root-uNear[i].xy;float d=length(a);
    D+=a/max(d,.02)*(1.-smoothstep(.06,uNear[i].z,d))*uNear[i].w*H;
  }
  vec2 slope=2.*D*s/H;float drop=dot(D,D)/H*.62*s*s*s;
  vec3 push=vec3(D.x*s*s,-drop,D.y*s*s);
  vec3 p=M*local;push.y-=dot(slope,p.xz)*.75;
  vec3 w=M*n;float fl=aPart.y/255.;
  push+=normalize(w)*fl*.0042*(.3+1.5*gust)*uWind*sin(uWindTime*(5.+4.*aPlant.w)+aPart.z*.0246*3.+aPlant.w*50.);
  moved=local+transpose(M)*push/k2;
  w+=vec3(slope.x*w.y,-dot(slope,w.xz),slope.y*w.y);
  turned=normalize(transpose(M)*w);
}`
// The room's light changes slowly from place to place, so it is looked up at the corners of
// a petal, for both of its sides, and not again in every pixel. surface.js declares these
// uniforms for the fragment; its own lightField() is what the name below stands in for.
const roomLight=`
uniform highp sampler3D uSkyVol,uBounceVol;uniform vec3 uOrigin,uRoom,uGrid;uniform float uBounce;
centroid varying vec3 vFront,vBack,vFace;
vec3 opened(vec3 e){e*=e;return e*e*4.;}
vec3 lobe(vec3 q,float axis){vec3 p=vec3(q.xy,(q.z+axis)/6.);return opened(textureLod(uSkyVol,p,0.).rgb)+uBounce*opened(textureLod(uBounceVol,p,0.).rgb);}
void receive(vec3 p,vec3 n){
  vec3 e=.5001/uGrid,q=clamp((p-uOrigin)/uRoom,e,1.-e),w=n*n;
  #ifdef FAR_PLANT
  vFront=lobe(q,n.x>=0.?0.:1.)*w.x+lobe(q,n.y>=0.?2.:3.)*w.y+lobe(q,n.z>=0.?4.:5.)*w.z;vBack=vFront*.8;vFace=n;return;
  #endif
  vec3 a=lobe(q,0.),b=lobe(q,1.),c=lobe(q,2.),d=lobe(q,3.),f=lobe(q,4.),g=lobe(q,5.);
  vFront=(n.x>=0.?a:b)*w.x+(n.y>=0.?c:d)*w.y+(n.z>=0.?f:g)*w.z;
  vBack=(n.x>=0.?b:a)*w.x+(n.y>=0.?d:c)*w.y+(n.z>=0.?g:f)*w.z;vFace=n;
}`
export function plantMaterial(skins,shared,{samples=4,mobile=false}={}){
  // Two of them: one for what is within reach, one for the many that are a few pixels each.
  const make=far=>{
  const m=new T.MeshStandardMaterial({name:'flora',color:0xffffff,roughness:.6,metalness:0,side:T.DoubleSide,shadowSide:T.DoubleSide})
  m.alphaToCoverage=samples>1
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared,{uSkin:skins.skin,uForm:skins.form,uKind:{value:kinds}})
    const swap=(from,a,b)=>{if(!from.includes(a))throw new Error('花：找不到要接上的著色段落 '+a);return from.replace(a,()=>b)}
    let v=wind+(far?'\n#define FAR_PLANT\n':'')+roomLight+`centroid varying vec4 vPart,vTint;centroid varying vec4 vPlant;centroid varying vec3 vGrow;centroid varying vec2 vAt;uniform vec3 uToSun;varying float vDew;uniform sampler2D uDew;uniform vec4 uDewBox;\n`+shader.vertexShader
    v=swap(v,'#include <beginnormal_vertex>',`vec3 swayed,objectNormal;sway(grownTo(position,aWide),normalize(grownTo(normal,aWideN)+vec3(0.,1e-5,0.)),swayed,objectNormal);
      #ifdef USE_TANGENT
        vec3 objectTangent=vec3(1.,0.,0.);
      #endif`)
    v=swap(v,'#include <begin_vertex>',`vec3 transformed=swayed;
      vPart=vec4(aPart.x,aPart.y/255.,aPart.z/255.,aPart.w/255.);vTint=vec4(aTint.rgb*2.,aTint.a);vPlant=aPlant;vAt=uv;
      {vec2 q=((modelMatrix*instanceMatrix[3]).xz-uDewBox.xy)/uDewBox.zw;vDew=all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))?textureLod(uDew,q,2.).r:0.;}
      vGrow=vec3(aGrow.x>0.?clamp((modelMatrix*instanceMatrix*vec4(position,1.)).y/aGrow.x,0.,1.2):1.2,aGrow.z,aGrow.x>0.?(modelMatrix*instanceMatrix*vec4(position,1.)).y:9.);
      receive((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal));`)
    // Looked up a finger's width nearer to the sun: a petal does not put itself in the dark.
    v=swap(v,'#include <shadowmap_vertex>','worldPosition.xyz+=uToSun*(aPart.x>8.5&&aPart.x<11.5?.085:.028);\n#include <shadowmap_vertex>')
    // Slivers: what is interpolated must not be read outside of them.
    const inside=(s,chunk)=>swap(s,'#include <'+chunk+'>',T.ShaderChunk[chunk].replace('varying vec4 vDirectionalShadowCoord','centroid varying vec4 vDirectionalShadowCoord'))
    v=inside(v,'shadowmap_pars_vertex')
    shader.vertexShader=v
    let f=`precision highp sampler2DArray;uniform sampler2DArray uSkin,uForm;uniform vec4 uKind[${COUNT}];
      centroid varying vec4 vPart,vTint;centroid varying vec4 vPlant;centroid varying vec3 vGrow;centroid varying vec2 vAt;varying float vDew;float far_;float bead(vec2 p,out vec2 lean){vec2 c=floor(p),f=p-c;vec3 s=fract(c.xyx*vec3(.1031,.1030,.0973));s+=dot(s,s.yxz+33.33);vec2 o=.3+.4*fract((s.xx+s.yz)*s.zy);float r=.10+.24*fract(s.x*7.3+s.y);vec2 d=f-o;float h=1.-dot(d,d)/(r*r);lean=d/r;return step(.42,fract(s.z*5.1+s.x))*max(0.,h);}
      centroid varying vec3 vFront,vBack,vFace;
      vec3 received(vec3 n){return max(vec3(0.),mix(vBack,vFront,.5+.5*dot(n,vFace)));}
      #define lightField(p,n) received(n)
\n`+shader.fragmentShader
    f=swap(f,'#include <map_fragment>',`
      float page=floor(vPart.x+.5);vec4 kind=uKind[int(page)];
      vec4 skin=texture(uSkin,vec3(vAt,page)),form=texture(uForm,vec3(vAt,page));
      vec2 grain=fwidth(vAt);float away=smoothstep(.004,.05,max(grain.x,grain.y));
      far_=away;
      float edge=form.b+kind.w*away-.5,cover=clamp(edge/max(fwidth(edge),.0001)+.5,0.,1.);
      if(cover<${samples>1?'.04':'.5'})discard;
      diffuseColor.a=cover;
      vec3 own=vTint.rgb*mix(vec3(1.),vPlant.rgb,vTint.a);
      // no two alike, and no petal quite like its neighbour
      vec2 turn=vec2(fract(vPlant.w*17.3),fract(vPlant.w*5.9+vPart.z*.7))-.5;
      own*=1.+vec3(.16,.05,-.18)*turn.x*(1.-.65*vTint.a)+(vPart.z-.5)*vec3(.10,.09,.10);
      // green is many greens: some plants bluer, some already straw-coloured, some in full sap
      float sap=smoothstep(.0,.05,skin.g-max(skin.r,skin.b));
      own*=mix(vec3(1.),mix(vec3(.80,.94,1.22),vec3(1.26,1.04,.74),fract(vPlant.w*7.7))*(.80+.42*fract(vPlant.w*23.1)),sap*.75);
      diffuseColor.rgb*=skin.rgb*own*.84;
      float thin=skin.a;`)
    f=swap(f,'#include <roughnessmap_fragment>',`float roughnessFactor=clamp(kind.x+.10*(vPart.z-.5)+.3*away,.12,1.);`)
    f=swap(f,'#include <normal_fragment_maps>',`
      ${far?'':`{
        vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vAt),s1=dFdy(vAt);
        vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);
        vec3 tt=q1p*s0.x+q0p*s1.x,bb=q1p*s0.y+q0p*s1.y;
        float det=max(dot(tt,tt),dot(bb,bb));
        vec2 b=(form.rg*2.-1.)*faceDirection*(1.-.7*away);
        if(det>1.e-16)normal=normalize((tt*b.x+bb*b.y)*inversesqrt(det)+normal*sqrt(max(.05,1.-dot(b,b))));
      }`}
      // An umbel is a cushion of tiny flowers, not a plate: it takes its light from above all round.
      ${far?'':`// Water stands on a leaf in beads, large and small, and each of them is a lens.
      if(vDew>.03&&page>10.5+1.){vec2 l1,l2;float a=bead(vAt*vec2(7.,11.)+vPlant.w*31.,l1),b=bead(vAt*vec2(17.,25.)+vPlant.w*17.+vPart.z*5.,l2);vec2 l=a>b?l1:l2;float wetly=smoothstep(.03,.30,vDew)*(1.-.8*away),on=wetly*smoothstep(0.,.12,max(a,b));
        normal=normalize(normal+on*(normalize(dFdx(-vViewPosition)+1e-9)*l.x+normalize(dFdy(-vViewPosition)+1e-9)*l.y)*.85);roughnessFactor=mix(roughnessFactor,.045,on);diffuseColor.rgb*=mix(1.,.74+.5*max(a,b),on)*(1.-.12*wetly);}`}
      if(page>9.5&&page<11.5)normal=normalize(normal*.55+(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      #include <normal_fragment_maps>`)
    const direct=T.ShaderChunk.lights_fragment_begin,call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
    const from=direct.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),at=direct.indexOf(call,from)
    if(from<0||at<0)throw new Error('花：three 的光照段落變了')
    const through=direct.slice(0,at+call.length)+`
      sunThrough+=directLight.color*(.25+.75*saturate(-dot(geometryNormal,directLight.direction)))*step(dot(geometryNormal,directLight.direction),.12)
        *(1.+1.4*pow(saturate(-dot(geometryViewDir,directLight.direction)),5.));
      if(lacquer){vec3 hv=normalize(directLight.direction+geometryViewDir);float nh=saturate(dot(geometryNormal,hv)),q=nh*nh*(.0144-1.)+1.;
        sunGloss+=directLight.color*saturate(dot(geometryNormal,directLight.direction))*min(3.,.0144/(3.1416*q*q))*.25;}`+direct.slice(at+call.length)
    // the light's own softness is meant for walls; over a petal it would only be grain
    f=swap(f,'#include <lights_fragment_begin>',`
      // what the tissue does to light on its way through: petals keep their colour and
      // deepen it, green lets out yellow
      float leafy=smoothstep(.0,.10,diffuseColor.g-max(diffuseColor.r*.98,diffuseColor.b*1.15));
      vec3 deep=diffuseColor.rgb*mix(vec3(1.),pow(max(diffuseColor.rgb,vec3(.001)),vec3(.35)),.8);
      deep=mix(deep,vec3(diffuseColor.r*1.42+.014,diffuseColor.g*1.32+.018,diffuseColor.b*.62),leafy);
      vec3 letThrough=deep*kind.y*thin*mix(thin,1.25,leafy);
      vec3 sunThrough=vec3(0.),sunGloss=vec3(0.);bool lace=page>8.5&&page<11.5,lacquer=page>6.5&&page<7.5&&faceDirection<0.;
      `+through.replace('directionalLightShadow.shadowRadius','min(1.,directionalLightShadow.shadowRadius)')
      .replace(far?/getShadow\( directionalShadowMap\[ i \][^;]*vDirectionalShadowCoord\[ i \] \)/:'none','texture(directionalShadowMap[ i ],vDirectionalShadowCoord[ i ].xyz+vec3(0.,0.,directionalLightShadow.shadowBias))'))
    f=swap(f,'#include <lights_fragment_end>',`#include <lights_fragment_end>
      {
        // down among the stems it is dim, and dark only over the soil
        float deepIn=vGrow.x>=1.2?1.:mix(.42,1.,smoothstep(.15,1.,vGrow.x))*mix(.26,1.,smoothstep(-.01,.15,vGrow.z));
        float inside=vPart.w;
        reflectedLight.directDiffuse+=sunThrough*letThrough*RECIPROCAL_PI*mix(.55,1.,inside);
        reflectedLight.directDiffuse*=mix(.62,1.,inside);
        vec3 behind=received(-worldN);
        reflectedLight.indirectDiffuse+=letThrough*(behind*.9+.25*diffuseField);
        float grazing=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
        reflectedLight.indirectDiffuse+=kind.z*grazing*(.35*diffuseField+.1*sunThrough)*(diffuseColor.rgb*.7+.3*dot(diffuseColor.rgb,vec3(.33)));
        float o=deepIn*inside;
        reflectedLight.indirectDiffuse*=pow(vec3(o),vec3(1.12,.88,1.25));
        // White on white: in an umbel light is handed from flower to flower until it has lost
        // the colour of the room. Without this it goes grey as soon as the sun has left it.
        if(lace){vec3 e=reflectedLight.indirectDiffuse;float l=dot(e,vec3(.3,.5,.2));reflectedLight.indirectDiffuse=mix(e,vec3(l)*vec3(1.,1.,.97),.55)*1.42;}
        reflectedLight.indirectSpecular*=mix(o*o,1.,step(kind.x,.21)*.7)*(1.-.7*away);
        // a glint smaller than a pixel is noise, not light
        reflectedLight.directSpecular=min(reflectedLight.directSpecular*inside*(1.-.85*away),vec3(.9));
        // A buttercup has a layer of air under its skin and mirrors like lacquer, on the inside only.
        if(lacquer){
          float f=.10+.75*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
          vec3 r=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
          reflectedLight.indirectSpecular=received(r)*RECIPROCAL_PI*f*1.5*inside;
          reflectedLight.directSpecular=min(sunGloss*f*1.6,vec3(1.6));
        }
      }`)
    f=inside(f,'shadowmap_pars_fragment')
    // Nothing far off is large enough to mirror the room.
    f=swap(f,'#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace(/(vec3 getIBLRadiance\([^{]*\{)/,'$1 '+(far?'return vec3(0.);':'if(far_>.35)return vec3(0.);')+''))
    f=swap(f,'#include <opaque_fragment>',`if(!(dot(outgoingLight,vec3(1.))<40.))outgoingLight=diffuseColor.rgb*.4;
      #include <opaque_fragment>`)
    shader.fragmentShader=f
  }
  m.customProgramCacheKey=()=>'flora-'+samples+(far?'-far':'')
  return m
  }
  const material=make(false),distant=make(true)
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  depth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared,{uForm:skins.form})
    shader.vertexShader=wind+'varying vec3 vCut;\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed,turned_;sway(grownTo(position,aWide),normal,transformed,turned_);vCut=vec3(uv,aPart.x);')
    shader.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray uForm;varying vec3 vCut;\n'+shader.fragmentShader.replace('#include <map_fragment>','if(texture(uForm,vec3(vCut.xy,floor(vCut.z+.5))).b<.5)discard;')
  }
  depth.customProgramCacheKey=()=>'flora-depth'
  return {material,distant,depth,shared}
}
