import * as T from 'three'

// A small second projection for moving occluders. Red accumulates optical
// thickness through layers of voile. Green is the blade and grille silhouette.
// Project every point along the real sunlight vector onto the sash plane.
// Nothing from this pass is attached to the camera or baked into the lightmap.
const project=`
  vec2 sashUV(vec3 world,vec3 light){
    vec2 point=world.zy+(2.74-world.x)*light.zy/light.x;
    return (point+vec2(15.,0.))/vec2(19.287,3.08);
  }
`
function contribution(light,cloth){
  return new T.ShaderMaterial({
    uniforms:{source:{value:light},density:{value:1}},
    vertexShader:project+`
      uniform vec3 source;
      varying float incidence;
      varying vec2 hemUV;
      void main(){
        vec3 world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=vec4(sashUV(world,source)*2.-1.,0.,1.);
        incidence=abs(dot(normalize(source),mat3(modelMatrix)*normal));
        hemUV=uv;
      }
    `,
    fragmentShader:`
      uniform float density;
      varying float incidence;
      varying vec2 hemUV;
      void main(){
        vec2 margin=min(hemUV,1.-hemUV);
        float facing=1.-smoothstep(.007,.023,min(margin.x,margin.y));
        float od=(.112+.164*facing)/max(.4,incidence);
        gl_FragColor=${cloth?'vec4(od,0.,0.,1.)':'vec4(0.,density,0.,1.)'};
      }
    `,
    depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,
    blendSrc:T.OneFactor,blendDst:T.OneFactor
  })
}

// Collapse the 5x5 separable [1 3 4 3 1] reconstruction into nine bilinear
// comparisons. Fixed texel phase prevents random stippling in the sun stripes
// as the player walks. Keep the stock filtering on all the other rooms.
const soft=`
  float penumbra(sampler2DShadow tex,vec2 size,float strength,float bias,float radius,vec4 coord){
    vec3 p=coord.xyz/coord.w;
    if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
    p.z+=bias;
    vec2 t=p.xy*size+.5,f=fract(t);
    vec2 base=floor(t)-.5;
    vec2 a=4.-3.*f,b=vec2(7.),c=1.+3.*f;
    vec2 l=(base-2.+(3.-2.*f)/a)/size;
    vec2 m=(base+(3.+f)/b)/size;
    vec2 h=(base+2.+f/c)/size;
    float x0=dot(vec3(a.x,b.x,c.x),vec3(
      texture(tex,vec3(l.x,l.y,p.z)),texture(tex,vec3(m.x,l.y,p.z)),texture(tex,vec3(h.x,l.y,p.z))));
    float x1=dot(vec3(a.x,b.x,c.x),vec3(
      texture(tex,vec3(l.x,m.y,p.z)),texture(tex,vec3(m.x,m.y,p.z)),texture(tex,vec3(h.x,m.y,p.z))));
    float x2=dot(vec3(a.x,b.x,c.x),vec3(
      texture(tex,vec3(l.x,h.y,p.z)),texture(tex,vec3(m.x,h.y,p.z)),texture(tex,vec3(h.x,h.y,p.z))));
    return mix(1.,dot(vec3(a.y,b.y,c.y),vec3(x0,x1,x2))/144.,strength);
  }
`
const filter=project+soft+`
  uniform sampler2D windowTransmission;
  vec3 filteredDaylight(vec3 pos,vec3 light){
    vec2 p=sashUV(pos,light);
    float flight=2.74-pos.x;
    if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||flight<.14)return vec3(1.);
    float lod=clamp(log2(flight*.81),.0,2.55);
    vec2 sheet=textureLod(windowTransmission,p,lod).rg;
    float guard=smoothstep(1.19,1.35,flight);
    float layers=sheet.r*smoothstep(.17,.47,flight);
    return exp(-layers*vec3(2.35,2.93,3.91))*(1.-.936*sheet.g*guard);
  }
`

export function movingSun(scene,p,renderer,mobile){
  const size=mobile?1280:2560
  const target=new T.WebGLRenderTarget(size,Math.round(size*3.08/19.287),{
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter
  })
  target.texture.name='Sash · optical depth'
  const cast=new T.Scene(),camera=new T.Camera(),saved=new T.Color()
  const uniform={value:target.texture},axis=new T.Vector3(...p.sun)
  const linen=contribution(axis,true),metal=contribution(axis,false)
  const all=new Set([linen,metal]),heads=[]
  function submit(o,m){
    const copy=new T.Mesh(o.geometry,m)
    copy.frustumCulled=false
    copy.matrixAutoUpdate=false
    copy.matrix.copy(o.matrixWorld)
    cast.add(copy)
    return copy
  }
  scene.updateMatrixWorld(true)
  for(const o of scene.children)if(o.name.startsWith('Voile '))submit(o,linen)
  const fan=scene.getObjectByName('Fan · oscillating yoke')
  fan.traverse(o=>{
    if(!o.isMesh)return
    const material=o.material.transparent?metal.clone():metal
    all.add(material)
    heads.push({o,copy:submit(o,material)})
  })
  const seen=new Set()
  const chunk=T.ShaderChunk.lights_fragment_begin
    .replace('getShadow( directionalShadowMap','penumbra( directionalShadowMap')
    .replace('getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color*=filteredDaylight(dWorld,uSun)*hourTint(dWorld.z);')
  scene.traverse(o=>{
    if(!o.isMesh)return
    for(const m of [o.material].flat()){
      if(!m.userData.hasGI||seen.has(m))continue
      seen.add(m)
      const old=m.onBeforeCompile,key=m.customProgramCacheKey()
      m.onBeforeCompile=function(program,r){
        old.call(this,program,r)
        program.uniforms.windowTransmission=uniform
        program.fragmentShader=filter+program.fragmentShader.replace('#include <lights_fragment_begin>',chunk)
      }
      m.customProgramCacheKey=()=>key+'-sash'
    }
  })
  let last=-1
  function update(t,force=false){
    if(!force&&t>=last&&t-last<(mobile?.04:.016))return
    last=t
    fan.updateWorldMatrix(true,true)
    for(const {o,copy} of heads){
      copy.visible=o.visible
      copy.matrix.copy(o.matrixWorld);copy.matrixWorldNeedsUpdate=true
      if(copy.material!==metal)copy.material.uniforms.density.value=o.material.opacity
    }
    const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.autoClear
    renderer.getClearColor(saved)
    const auto=renderer.shadowMap.autoUpdate,needs=renderer.shadowMap.needsUpdate
    try{
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target);renderer.setClearColor(0,0)
      renderer.autoClear=true
      renderer.render(cast,camera)
    }finally{
      renderer.setRenderTarget(old)
      renderer.setClearColor(saved,alpha);renderer.autoClear=clear
      renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=needs
    }
  }
  update(0,true)
  return {update,axis,dispose(){
    target.dispose()
    for(const m of all)m.dispose()
    cast.clear()
  }}
}
