import * as T from 'three'
import {bytes,picture} from './download.js'
// How carved stone looks: its grain, its joints, and the light that was counted for each
// corner of it beforehand. Sunlight itself stays live, from the shadow map.
const kept={}
export function texture(name,colour){
  if(!kept[name]){
    const t=new T.Texture();t.ready=picture(name).then(i=>{t.image=i;t.needsUpdate=true},e=>{delete kept[name];console.error(e)})
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.userData.permanent=true
    if(colour)t.colorSpace=T.NoColorSpace
    kept[name]=t
  }
  return kept[name]
}
// [picture, metres it covers, relief, dullness swing, joints: length, height, width, stagger]
export const STONES={
  stone:['lime',1.4,.95,.9,[0,0,0,0]],
  vault:['plaster',2,.9,.8,[0,0,0,0]],
  paving:['paving',1.8,1,1.1,[.9,.9,.0022,0]]
}
export async function raise(scene,p,gi,looks=STONES,{shade={},doors}={}){
  const light=new Uint8Array(await bytes('gi/'+p.id+'-stone.bin')),n=light.length/6,meshes={}
  if(n!==p.mason.count()[0])throw new Error('石面的光與形狀不符，請重新執行 npm run bake -- '+p.id)
  let at=0
  for(const [name,q] of Object.entries(p.mason.parts)){
    const k=q.p.length/3,g=new T.BufferGeometry(),m=p.materials[name]
    g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2))
    g.setAttribute('aSky',new T.BufferAttribute(light.slice(at*3,(at+k)*3),3,true));g.setAttribute('aBounce',new T.BufferAttribute(light.slice((n+at)*3,(n+at+k)*3),3,true))
    g.setIndex(q.i);at+=k
    const mat=stoneMaterial(m,looks[name]||looks.stone,gi,shade[name]);mat.name=name
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.barrier=true
    const parent=p.hang?.[name]!==undefined?doors[p.hang[name]]:scene;parent.add(mesh);meshes[name]=mesh
  }
  return meshes
}
export function stoneMaterial(m,[pic,size,relief,swing,joint,stain=.9],gi,extra){
  const as=pic==='parquet'?'.avif':'.webp'
  const mat=new T.MeshStandardMaterial({color:new T.Color(...m.albedo),roughness:m.rough,metalness:m.metal,shadowSide:T.DoubleSide})
  mat.userData.hasGI=true
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uBounce:gi.uBounce,uStone:{value:texture('stone/'+pic+as,true)},uStoneN:{value:texture('stone/'+pic+'-n'+as,true)},uSize:{value:size},uRelief:{value:relief},uSwing:{value:swing},uStain:{value:stain},uJoint:{value:new T.Vector4(...joint)}},extra?.uniforms)
    // a sliver seen edge-on must not ask the shadow map about a place outside itself
    const tight=c=>T.ShaderChunk[c].replaceAll('varying vec4 vDirectionalShadowCoord','centroid varying vec4 vDirectionalShadowCoord')
    s.vertexShader='attribute vec3 aSky,aBounce;centroid varying vec3 vSkyL,vBounceL;varying vec3 vAt,vFace;centroid varying vec2 vRun;\n'+s.vertexShader.replace('#include <shadowmap_pars_vertex>',tight('shadowmap_pars_vertex')).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 q=aSky*aSky;vSkyL=q*q*4.;q=aBounce*aBounce;vBounceL=q*q*4.;vRun=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;vFace=normalize(mat3(modelMatrix)*normal);`)
    let f=`centroid varying vec3 vSkyL,vBounceL;varying vec3 vAt,vFace;centroid varying vec2 vRun;
      uniform sampler2D uStone,uStoneN;uniform float uSize,uRelief,uSwing,uBounce,uStain;uniform vec4 uJoint;
      float hash1(vec2 p){vec3 s=fract(p.xyx*vec3(.1013,.1031,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
      ${extra?.head||''}
      `+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',tight('shadowmap_pars_fragment'))
    const swap=(a,b)=>{if(!f.includes(a))throw new Error('石材：找不到著色段落 '+a);f=f.replace(a,b)}
    swap('#include <map_fragment>',`
      vec2 run=vRun,cellId=vec2(0.);float seam=0.,seamN=0.;vec2 lean=vec2(0.);
      if(uJoint.x>0.){
        vec2 g=run/uJoint.xy;g.x+=uJoint.w*mod(floor(g.y),2.);cellId=floor(g);
        vec2 d=(.5-abs(fract(g)-.5))*uJoint.xy,w=fwidth(run)*.75+1e-5;
        vec2 l=min(vec2(1.),uJoint.z/w)*(1.-smoothstep(vec2(uJoint.z)-w,vec2(uJoint.z)+w,d));seam=max(l.x,l.y);
        // every slab was cut from another part of the quarry
        run+=vec2(hash1(cellId),hash1(cellId+9.7))*7.;if(hash1(cellId+3.1)>.5)run=run.yx;
        lean=(vec2(hash1(cellId+5.),hash1(cellId+6.))-.5)*.006;
      }
      vec3 stoneA=texture2D(uStone,run/uSize).rgb*2.,stoneB=texture2D(uStone,mat2(.8,.6,-.6,.8)*run/(uSize*5.7)+.37).rgb*2.;
      vec3 nm=texture2D(uStoneN,run/uSize).rgb;
      diffuseColor.rgb*=stoneA*mix(vec3(1.),stoneB,uStain);
      if(uJoint.x>0.)diffuseColor.rgb*=(1.+.10*(hash1(cellId+1.)-.5))*vec3(1.+.03*(hash1(cellId+2.)-.5),1.,1.-.05*(hash1(cellId+2.)-.5));
      diffuseColor.rgb*=1.-.55*seam;
      ${extra?.colour||''}`)
    swap('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(roughness+(nm.b-.5)*uSwing+.35*seam,.06,1.);${extra?.rough||''}`)
    swap('#include <normal_fragment_maps>',`
      { vec2 t=(nm.rg*2.-1.)*uRelief+lean;
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ux=dFdx(vRun),uy=dFdy(vRun);
        vec3 a=cross(py,normal)*ux.x+cross(normal,px)*uy.x,b=cross(py,normal)*ux.y+cross(normal,px)*uy.y;
        float k=inversesqrt(max(1e-20,max(dot(a,a),dot(b,b))));
        normal=normalize(normal+(a*t.x+b*t.y)*k); }
      ${extra?.normal||''}`)
    swap('#include <lights_fragment_maps>',`
      vec3 field=max(vec3(0.),vSkyL+uBounce*vBounceL);
      ${extra?.light||''}
      irradiance+=PI*field;
      #include <lights_fragment_maps>
      #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
        iblIrradiance=vec3(0.);
        // what is reflected is dimmed as the corner it is in is dimmed
        radiance*=mix(1.,clamp(dot(field,vec3(.4)),.0,1.25),.85);
      #endif`)
    if(extra?.last)swap('#include <opaque_fragment>',extra.last+'\n#include <opaque_fragment>')
    s.fragmentShader=f
  }
  mat.customProgramCacheKey=()=>'stone-'+pic+(extra?.key||'')
  return mat
}
