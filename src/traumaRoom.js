import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {HALF,FRONT,BACK,STALL} from './traumaPlan.js'
import {model,picture} from './download.js'

// The modelled room: blender/trauma_room.py, path-traced by blender/trauma_bake.py.
// Large flats read their light from one chart, everything else from its vertices.
async function texture(name,colour=true,repeat=0){
  const t=new T.Texture(await picture('trauma/'+name));t.needsUpdate=true;t.flipY=false;t.anisotropy=8
  if(colour)t.colorSpace=T.SRGBColorSpace
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat)}
  return t
}
// name: [tile, repeats per metre, roughness, metalness, bump, fuzz, light let through]
// Figures: physicallybased.info where it lists the material; finish (lacquer, powder
// coat, wear) decides the roughness of the rest. tools/trauma-measure.py compares.
const FINISH={
  floor:['floor',1/1.2,.5,0,1],wall:['wall',1/1.5,.56,0,1],wood:['wood',1/.9,.34,0,1],paint:['paint',4,.30,0,1],
  metal:['metal',4,.27,1,1],chrome:['metal',4,.10,1,.6],alu:['metal',4,.34,1,1.4],
  cloth:['cloth',1/.075,.88,0,1,.30],plain:['paint',5,.36,0,1.3],ball:['paint',7,.52,0,5],rubber:['paint',4,.68,0,1.6],
  paper:['paper',10,.80,0,1,0,.10],crease:['crease',9,.78,0,.55,0,.16],ceramic:['paint',2,.055,0,.30],polish:['paint',2,.09,0,.25],
  satin:['cloth',1/.02,.36,0,.25,.35,.18],bone:['wall',5,.46,0,.7],leaf:['wall',6,.44,0,.6,0,.34],chalk:['wall',6,.95,0,1],
  nylon:['cloth',1/.042,.62,0,.75,.14],leather:['leather',12,.46,0,.8],
  wax:['paper',14,.24,0,.8,.10,.30]
}
const PRINT={'board.jpg':.90,'katy.jpg':.40,'alice.jpg':.40,'duckling.jpg':.40,'tin.jpg':.24,'stickers.png':.30,'heights.png':.40,'spines.png':.62}
// where water falls: x, z, seconds between drops, height
const BOWL=[(STALL.x0+STALL.x1)/2+.03,STALL.z0-.47]
export const DROPS=[[BOWL[0]-.215,BOWL[1]+.10,1.3,.385],[STALL.x1+.24,STALL.z0+.05,2.1,.44],[BOWL[0]+.10,BOWL[1]+.29,1.9,.385]]
const pars=`
varying vec3 rWorld;
#ifdef CHART
 // centroid: at the rim of a thin part the sample must not fall outside the triangle
 centroid varying vec2 rChart;uniform sampler2D uChart;
#else
 centroid varying vec3 rLight;
#endif
uniform float uBounce;
vec3 rField(){
 #ifdef CHART
  vec3 e=texture2D(uChart,rChart).rgb;
 #else
  vec3 e=rLight;
 #endif
 e*=e;e*=e*4.;return mix(e,vec3(dot(e,vec3(.3,.55,.15))),.42)*mix(.42,1.,uBounce);
}
#ifdef WET
 uniform sampler2D uWet;uniform float uSec;uniform vec4 uDrops[3];
 vec2 wetAt(vec3 p){return vec2((p.x+${HALF.toFixed(3)})/${(2*HALF).toFixed(3)},(${BACK.toFixed(3)}-p.z)/${(BACK-FRONT).toFixed(3)});}
 // rings from each falling drop, then nothing
 vec2 rings(vec2 p){
  vec2 g=vec2(0.);
  for(int i=0;i<3;i++){
   vec2 d=p-uDrops[i].xy;float r=length(d)+.0001,t=mod(uSec,uDrops[i].z),w=r-t*.23;
   g+=d/r*sin(w*210.)*exp(-w*w*900.)*exp(-t*1.7)*smoothstep(0.,.03,t)*.5;
  }
  return g;
 }
#endif
`
// The floor pattern is sixteen tiles. Each place on the floor gets one of the eight of
// its colour, in one of four turns, so nothing repeats.
const TILES=`vec2 tUv,tDx,tDy;mat2 tTurn;
void tileAt(vec2 w){
  vec2 p=w/.3,c=floor(p),f=p-c-.5;vec3 h=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));h+=dot(h,h.yzx+33.33);vec3 r=fract((h.xxy+h.yzz)*h.zyx);
  float k=floor(r.x*4.),a=mod(k,2.);float s=k<2.?1.:-1.;tTurn=a<.5?mat2(s,0.,0.,s):mat2(0.,s,-s,0.);
  vec2 t=floor(r.yz*4.);t.x+=mod(t.x+t.y+c.x+c.y,2.);t=mod(t,4.);
  tUv=(t+tTurn*f+.5)/4.;tDx=tTurn*dFdx(p)/4.;tDy=tTurn*dFdy(p)/4.;
}
`
// The reflection probe is a picture taken from one spot. Bend each ray to the wall it hits.
const swap=(text,a,b)=>{if(!text.includes(a))throw Error('shader text has changed: '+a);return text.replace(a,b)}
const BOXED=swap(T.ShaderChunk.envmap_physical_pars_fragment,'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',`reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
  {vec3 e=vec3(0.,1.42,-.67),r=reflectVec+vec3(1e-5),hi=(vec3(${HALF.toFixed(2)},2.9,${BACK.toFixed(1)})-rWorld)/r,lo=(vec3(-${HALF.toFixed(2)},0.,${FRONT.toFixed(1)})-rWorld)/r,q=max(hi,lo);
   float d=max(.05,min(min(q.x,q.y),q.z));reflectVec=normalize(mix(normalize(rWorld+r*d-e),reflectVec,roughness*roughness));}`)
const THIN=swap(T.ShaderChunk.lights_physical_pars_fragment,'vec3 irradiance = dotNL * directLight.color;',`vec3 irradiance = dotNL * directLight.color;
  reflectedLight.directDiffuse += THROUGH * saturate( - dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );`)
function lit(m,shared,{chart=false,wet=false,wallGloss=false,fuzz=0,through=0}={}){
  m.userData.hasGI=true
  m.defines={...m.defines,...(chart?{CHART:1}:{}),...(wet?{WET:1}:{}),...(fuzz?{FUZZ:fuzz.toFixed(3)}:{}),...(through?{THROUGH:through.toFixed(3)}:{})}
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared)
    s.vertexShader=(chart?'attribute vec2 uv1;centroid varying vec2 rChart;':'attribute vec3 _light;centroid varying vec3 rLight;')+'varying vec3 rWorld;\n'+s.vertexShader
      .replace('#include <project_vertex>',`rWorld=(modelMatrix*vec4(transformed,1.)).xyz;${chart?'rChart=uv1;':'rLight=_light;'}\n#include <project_vertex>`)
    s.fragmentShader=(wet?TILES:'')+pars+s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>',BOXED)
      .replace('#include <lights_physical_pars_fragment>',through?THIN:'#include <lights_physical_pars_fragment>')
      .replace('#include <map_fragment>',wet?'tileAt(vec2(rWorld.x,-rWorld.z));diffuseColor*=textureGrad(map,tUv,tDx,tDy);':'#include <map_fragment>')
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
        #ifdef USE_NORMALMAP
         ${wet?'roughnessFactor*=textureGrad(normalMap,tUv,tDx,tDy).b*2.;':'roughnessFactor*=texture2D(normalMap,vNormalMapUv).b*2.;'}
        #endif
        ${wallGloss?'roughnessFactor*=mix(.62,1.65,smoothstep(1.598,1.602,rWorld.y));':''}
        #ifdef WET
         vec3 wet=texture2D(uWet,wetAt(rWorld)).rgb;
         float film=smoothstep(.487,.525,wet.r),damp=max(wet.g,film*.9);
         diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.40,.46),damp);
         // light gathers just inside the shore
         diffuseColor.rgb*=1.+.45*smoothstep(.500,.512,wet.r)*(1.-smoothstep(.512,.538,wet.r));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.86,.86),wet.b*.42);
         roughnessFactor=mix(mix(roughnessFactor*mix(1.,.72,damp),.62,wet.b*.7),.05,film);
        #endif
        roughnessFactor=clamp(roughnessFactor,.04,1.);`)
      .replace('#include <normal_fragment_maps>',(wet?swap(T.ShaderChunk.normal_fragment_maps,'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN=textureGrad(normalMap,tUv,tDx,tDy).xyz*2.-1.;'):T.ShaderChunk.normal_fragment_maps).replace('mapN.xy *= normalScale;',`${wet?'mapN.y=-mapN.y;mapN.xy=mapN.xy*tTurn;':''}mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;
        #ifdef WET
         mapN.xy*=1.-film*.94;
        #endif`)+`
        #ifdef WET
         // the meniscus: water climbs a little where it stops
         vec2 px=vec2(1./768.,1./2880.),q=wetAt(rWorld);
         vec2 g=vec2(texture2D(uWet,q+vec2(px.x,0.)).r-texture2D(uWet,q-vec2(px.x,0.)).r,texture2D(uWet,q-vec2(0.,px.y)).r-texture2D(uWet,q+vec2(0.,px.y)).r);
         float lip=smoothstep(.480,.505,wet.r)*(1.-smoothstep(.505,.565,wet.r));
         vec2 tilt=-g*lip*2.4+rings(rWorld.xz)*film*.10;
         normal=normalize(normal+(viewMatrix*vec4(tilt.x,0.,tilt.y,0.)).xyz);
        #endif`)
      .replace('#include <lights_fragment_maps>',`
        vec3 field=rField();
        #ifdef USE_NORMALMAP
         // most of the bounced light comes from the windows and above: relief shows in the shade too
         field*=clamp(1.+1.15*dot(normal-nonPerturbedNormal,(viewMatrix*vec4(.74,.62,.26,0.)).xyz),.45,1.55);
        #endif
        irradiance+=PI*field;
        #include <lights_fragment_maps>
        #if defined(USE_ENVMAP) && defined(STANDARD)
         iblIrradiance=vec3(0.);
         // the probe hangs in the middle of the room: what it saw is scaled by the light that arrives here, against the light that arrived there
         radiance*=clamp(dot(field,vec3(.3,.5,.2))/max(.02,dot(getIBLIrradiance(normal),vec3(.3,.5,.2))/PI),.06,1.7);
        #endif
        #ifdef FUZZ
         // fibres stand up from cloth and catch the light at the edge
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*field*FUZZ*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*2.2;
        #endif`)
      .replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(3.2));\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=>'trauma-'+[chart,wet,wallGloss,fuzz,through].map(Number).join('-')
  return m
}

export async function classroom(scene,p,mobile,bounce){
  const tiles=[...new Set(Object.values(FINISH).map(f=>f[0]))]
  const [room,chart,wet,...maps]=await Promise.all([model('trauma/room.glb',{draco:true}),texture(mobile?'light-2k.webp':'light.webp',false),texture('tex/wet.webp',false),...tiles.flatMap(t=>[texture(`tex/${t}.avif`,true),texture(`tex/${t}_nr.avif`,false)])])
  chart.generateMipmaps=false;chart.minFilter=T.LinearFilter;chart.anisotropy=1
  const shared={uChart:{value:chart},uBounce:bounce??{value:1},uWet:{value:wet},uSec:{value:0},uDrops:{value:DROPS.map(d=>new T.Vector4(...d))}}
  const tile=(name,repeat)=>tiles.indexOf(name)<0?[]:[0,1].map(k=>{const t=maps[tiles.indexOf(name)*2+k].clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);return t})
  const cache={}
  async function material(full){
    const chart=full.endsWith('~'),name=full.replace('~',''),o={vertexColors:true,shadowSide:T.DoubleSide}
    if(name.startsWith('soft:')){
      const n=name.slice(5),[map,normalMap]=await Promise.all([texture(`soft/${n}_basecolor.jpg`),texture(`soft/${n}_normal.jpg`,false)])
      const m=new T.MeshStandardMaterial({...o,map,roughness:n==='bunny'?.94:.72});m.normalMap=normalMap;m.normalScale.set(.8,-.8)
      lit(m,shared);const old=m.onBeforeCompile
      // these come with ordinary normal maps; roughness stays constant
      m.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('roughnessFactor*=texture2D(normalMap,vNormalMapUv).b*2.;','')}
      m.customProgramCacheKey=()=>'trauma-soft';return m
    }
    if(name.startsWith('print:')){
      const f=name.slice(6),map=await texture(f),alpha=f.endsWith('.png')
      return lit(new T.MeshStandardMaterial({...o,map,roughness:PRINT[f]??.82,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),shared,{chart})
    }
    if(name==='lace'){const map=await texture('lace.png',true);map.wrapS=T.RepeatWrapping;return lit(new T.MeshStandardMaterial({...o,map,roughness:.9,alphaTest:.42,side:T.DoubleSide}),shared)}
    if(name==='glass')return lit(new T.MeshStandardMaterial({...o,color:0xffffff,roughness:.05,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide}),shared)
    if(name==='water'||name==='gel')return lit(new T.MeshStandardMaterial({...o,roughness:name==='water'?.03:.16,transparent:true,opacity:name==='water'?.34:.84,depthWrite:false,side:T.DoubleSide}),shared)
    if(name==='mirror')return lit(new T.MeshStandardMaterial({...o,roughness:.03,metalness:1}),shared)
    if(name==='frost'||name==='neon'||name==='lit'){
      const k=p.materials[name],m=new T.MeshStandardMaterial({color:0x000000,roughness:.5,emissive:name==='lit'?new T.Color(1.6,.15,.2):new T.Color(...k.emission),emissiveIntensity:k?.visibleEmission??1})
      m.userData.hasGI=true
      if(name==='frost')m.onBeforeCompile=s=>{   // the cloud outside, felt through ground glass
        s.vertexShader='varying vec3 rWorld;\n'+s.vertexShader.replace('#include <project_vertex>','rWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
        s.fragmentShader='varying vec3 rWorld;float h21(vec2 p){vec3 s=fract(p.xyx*.1031);s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          float grain=h21(floor(rWorld.zy*900.))-.5,near=1.-smoothstep(1.,4.,distance(cameraPosition,rWorld));
          vec3 v=normalize(rWorld-cameraPosition);
          totalEmissiveRadiance*=(.86+.16*smoothstep(1.,1.6,rWorld.y)+.05*sin(rWorld.z*2.3+1.)+.05*sin(rWorld.z*.9))*(1.+grain*.10*near)*(.90+.14*abs(v.x));`)}
      return m
    }
    const [t,repeat,roughness,metalness,bump,fuzz=0,through=0]=FINISH[name]??FINISH.plain,[map,normalMap]=tile(t,repeat)
    const m=new T.MeshStandardMaterial({...o,map,roughness,metalness})
    m.normalMap=normalMap;m.normalScale.set(bump,-bump)
    if(name==='floor'){m.roughness=.5;m.envMapIntensity=mobile?.8:0}
    if(['paper','crease','leaf','satin','cloth','nylon','leather','wax','wood'].includes(name)&&!chart)m.side=T.DoubleSide
    return lit(m,shared,{chart,wet:name==='floor',wallGloss:name==='wall'&&chart,fuzz,through})
  }
  const meshes=[];room.scene.updateMatrixWorld(true);room.scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
  await Promise.all(meshes.map(async o=>{
    const full=o.material.name;o.material=await(cache[full]??=material(full));o.name=full
    // the printed side of a can is the can: without it only the two lids throw a shadow
    const flat=full.startsWith('print:')&&full!=='print:tin.jpg'||full==='lace'||full==='glass'||full==='water'||full==='gel'
    o.castShadow=!flat&&full!=='floor~'&&full!=='neon';o.receiveShadow=true;o.renderOrder=full==='glass'?3:o.material.transparent?2:0
    if(!flat)o.userData.barrier=true
    o.matrixAutoUpdate=false
  }))
  scene.add(room.scene)
  const water=mobile?null:mirror(scene,shared,tile('floor',1)[1])
  const drops=falling(scene)
  return {tick(t){shared.uSec.value=t;drops(t)},water,dispose(){chart.dispose();wet.dispose()}}
}

// What the tiles give back. Polished terrazzo blurs with its own roughness; the
// film of water is a true mirror. Same height field as the floor's shader.
function mirror(scene,shared,nr){
  const w=1280,plane=new Reflector(new T.PlaneGeometry(2*HALF,BACK-FRONT),{clipBias:.0002,textureWidth:w,textureHeight:720,multisample:0,shader:{
    uniforms:{tDiffuse:{value:null},color:{value:new T.Color(0xffffff)},textureMatrix:{value:new T.Matrix4()},uNR:{value:nr}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 proj;varying vec3 rWorld;void main(){proj=textureMatrix*vec4(position,1.);vec4 q=modelMatrix*vec4(position,1.);rWorld=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`uniform sampler2D tDiffuse,uNR;varying vec4 proj;
      #define WET
      ${pars.replace(/#ifdef CHART[\s\S]*?#ifdef WET/,'#ifdef WET')}
      void main(){
        vec3 v=cameraPosition-rWorld;float d=length(v);v/=d;
        vec3 wet=texture2D(uWet,wetAt(rWorld)).rgb,nr=texture2D(uNR,vec2(rWorld.x,-rWorld.z)/1.2).rgb;
        float film=smoothstep(.487,.525,wet.r),damp=max(wet.g,film);
        float rough=mix(mix(nr.b*mix(1.,.72,damp),.6,wet.b*.7),.02,film);
        vec2 n=(nr.xy-.5)*(1.-film)*.10+rings(rWorld.xz)*film*.05;
        n+=film*.0016*vec2(sin(rWorld.z*21.+uSec*.7),sin(rWorld.x*17.-uSec*.6));
        float F=mix(.060,.150,film)+.86*pow(1.-max(v.y,0.),mix(5.,3.6,film));
        F*=mix(pow(1.-rough,1.15),1.,film);
        // rough reflections sharpen where the object touches the ground; approximate by distance
        float lod=film>.5?0.:clamp(rough*9.5+log2(1.+1.6/d),0.,6.);
        vec2 uv=clamp(proj.xy/proj.w+n,.002,.998);
        vec3 c=textureLod(tDiffuse,uv,lod).rgb;
        gl_FragColor=vec4(min(c,vec3(3.)),clamp(F,0.,.96));
      }`}})
  plane.name='planar-reflection';plane.rotation.x=-Math.PI/2;plane.position.set(0,.0016,(BACK+FRONT)/2);plane.renderOrder=1
  plane.material.transparent=true;plane.material.depthWrite=false
  Object.assign(plane.material.uniforms,{uWet:shared.uWet,uSec:shared.uSec,uDrops:shared.uDrops})
  const rt=plane.getRenderTarget();rt.texture.generateMipmaps=true;rt.texture.minFilter=T.LinearMipmapLinearFilter
  scene.add(plane);return plane
}
function falling(scene){
  const g=new T.SphereGeometry(.0042,8,8),m=new T.MeshStandardMaterial({color:0xffffff,roughness:.05,transparent:true,opacity:.62})
  const beads=DROPS.map(([x,z,,h])=>{const b=new T.Mesh(g,m);b.position.set(x,h,z);scene.add(b);return b})
  return t=>beads.forEach((b,i)=>{
    const [,,period,h]=DROPS[i],fall=Math.sqrt(2*h/9.81),u=t%period,left=period-u   // lands when the ring starts
    b.visible=h>.2;if(left<fall){const s=fall-left;b.position.y=h-4.905*s*s;b.scale.set(1,1.5,1)}else{b.position.y=h;const k=Math.min(1,u/(period-fall));b.scale.setScalar(.25+.75*k)}
  })
}
