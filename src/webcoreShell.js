import * as T from 'three'

// Coloured plastic one can see through. Light that comes through a wall loses some of its colour, and more
// the longer its way in the wall: that is a multiplication, not a mixture with grey. So a shell is drawn twice:
//  tint   multiplies what is behind it, front wall and back wall alike (the order does not matter)
//  gloss  adds what the surface itself sends back: the shine, and a little cloudiness in its own colour
// and once more, flattened along the sun's rays, as the coloured shadow it throws on what it lies on.
export const through=new T.Vector3(-.8,1,-.3).normalize()
const VERT=`attribute vec4 mat;varying vec3 tone,vN,vV;varying float frost;uniform vec3 sun;uniform float floorY;
  void main(){tone=color.rgb;frost=mat.w;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);`
const tint=()=>new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,toneMapped:false,
  uniforms:{sun:{value:through},floorY:{value:0}},vertexShader:VERT+'vN=n;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  // inside the wall the ray is bent towards the straight way through (n = 1.5)
  fragmentShader:`varying vec3 tone,vN,vV;varying float frost;void main(){float c=abs(dot(normalize(vN),normalize(vV))),in_=sqrt(1.-(1.-c*c)/2.25);gl_FragColor=vec4(pow(tone,vec3(1.5/in_-.5)),1.);}`})
const cast=()=>new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,toneMapped:false,
  uniforms:{sun:{value:through},floorY:{value:0},k:{value:.6}},vertexShader:VERT+`float up=max(0.,w.y-floorY);w.xyz-=sun*(up/sun.y);w.y=floorY+.0016;vN=n;vV=vec3(up);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float k;varying vec3 tone,vN,vV;varying float frost;void main(){gl_FragColor=vec4(mix(vec3(1.),tone,k*smoothstep(.5,.0,vV.x)),1.);}`})
const gloss=()=>{
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
  m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 mat;varying vec4 vMat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=mat;')
    s.fragmentShader='varying vec4 vMat;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.045,vMat.x);')
      .replace('#include <opaque_fragment>',`{float e=1.-saturate(dot(normal,normalize(vViewPosition)));e*=e*e;float a=min(.85,vMat.w*(1.+3.*e));
        vec3 body=(reflectedLight.indirectDiffuse*1.25+reflectedLight.directDiffuse*.8)*a,shine=reflectedLight.directSpecular+reflectedLight.indirectSpecular;gl_FragColor=vec4(body+shine,a);}`)
      .replace('#include <premultiplied_alpha_fragment>','')}
  m.customProgramCacheKey=()=>'shell gloss 2';return m
}
export const solid=(map,lamp=0)=>{
  const m=new T.MeshStandardMaterial({vertexColors:true,map,roughness:1,metalness:1})
  m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 mat;varying vec4 vMat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=mat;')
    s.fragmentShader='varying vec4 vMat;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.05,vMat.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMat.y;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(vMat.z*4.+'+lamp.toFixed(3)+');')}
  m.customProgramCacheKey=()=>'shell solid '+lamp;return m
}
export function shells(map){
  const inner=solid(map),warm=solid(map,.42),t=tint(),g=gloss()
  // body: {solid,shell}: geometries. ground: the height of what it lies on, or nothing for no coloured shadow
  return function dress(name,{solid:a,shell:b},ground,lit){
    const o=new T.Group();o.name=name
    if(a){const m=new T.Mesh(a,lit?warm:inner);m.name=name;m.castShadow=m.receiveShadow=true;o.add(m)}
    if(b){const m=new T.Mesh(b,t),q=new T.Mesh(b,g);m.name=q.name=name+' 殼';m.renderOrder=6;q.renderOrder=7;q.receiveShadow=true;o.add(m,q)
      if(ground!==undefined){const c=cast();c.uniforms.floorY.value=ground;const w=new T.Mesh(b,c);w.name=name+' 染色的影子';w.renderOrder=2;w.frustumCulled=false;o.add(w);o.userData.cast=c.uniforms}}
    return o}
}
