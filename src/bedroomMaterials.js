import * as T from 'three'
import {random} from './plan.js'
import {windows} from './bedroomPlan.js'

// One filtering pyramid contains the short-wavelength relief and the
// handling marks on small objects. RG tangent slope, B roughness variation,
// A smudges and scratches. A closed periodic field avoids a seam in macro.
function wearField(){
  const size=512,n=size*size,mask=size-1,r=random(43056)
  const grain=new Float32Array(n),wear=new Float32Array(n),out=new Uint8Array(n*4)
  const idx=(x,y)=>(x&mask)+size*(y&mask)
  for(let i=0;i<n;i++)grain[i]=(r()+r()+r()-1.5)*.454
  for(let j=0;j<113;j++){
    const x0=r()*size,y0=r()*size,angle=r()*6.283
    const short=j<74,l=short?5+r()*42:12+r()*94
    const yscale=short?.87:1.13
    for(let i=0;i<l;i+=.62){
      const u=i/l,x=x0+i*Math.cos(angle),y=y0+i*Math.sin(angle)+.9*Math.sin(3.*u)
      const c=(short?.65:.28)*Math.sin(u*Math.PI)*(.4+.6*r())*yscale
      wear[idx(Math.floor(x),Math.floor(y))]+=c
    }
  }
  const buf=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=idx(x,y),u=x*Math.PI*2/size,v=y*Math.PI*2/size
    const prints=Math.sin(4*u+3*v+2.1*Math.sin(u)-.94*Math.sin(3*v))*
      Math.cos(4*v-3*u+Math.cos(9*v+u))
    buf[i]=prints
    grain[i]-=wear[i]*.79
  }
  const channel=f=>Math.max(0,Math.min(255,Math.round(f*255)))
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=idx(x,y)
    out[i*4]=channel(.5+.5*(grain[idx(x-1,y)]-grain[idx(x+1,y)]))
    out[i*4+1]=channel(.5+.5*(grain[idx(x,y-1)]-grain[idx(x,y+1)]))
    out[i*4+2]=channel(.5+.32*buf[i]+.434*grain[i]+.58*wear[i])
    out[i*4+3]=channel(wear[i])
  }
  const t=new T.DataTexture(out,size,size,T.RGBAFormat)
  t.name='Handling marks · 192 mm'
  t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter
  t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=t.needsUpdate=true
  return t
}

// Finish family, GGX perceptual roughness, metal fraction, micro relief,
// change in roughness over handling marks. Finish values are estimates at
// the assembled scale, not measurements of these particular antiques.
const settings={
  paint:['Satin painted ABS',.423,0,.041,.148],
  abs:['Injection moulded ABS',.419,0,.071,.198],
  polish:['Gloss moulded plastic',.239,0,.027,.157],
  bakelite:['Phenolic resin',.213,0,.037,.184],
  enamel:['Stove enamel',.249,0,.034,.146],
  ebonite:['Hard rubber',.389,0,.035,.179],
  paper:['Printed pulp stock',.782,0,.051,.118],
  books:['Offset ink and linen covers',.621,0,.062,.135],
  rubber:['Vulcanised rubber',.737,0,.068,.163],
  vinyl:['PVC',.406,0,.041,.194],
  steel:['Aged steel',.316,.961,.029,.148],
  aluminium:['Brushed aluminium',.286,.976,.023,.185],
  brass:['Aged brass',.264,.967,.03,.216],
  chrome:['Polished chrome',.122,.991,.009,.109],
  tin:['Tin plate',.278,.968,.023,.185],
  nickel:['Nickel plate',.136,.988,.012,.115],
  wood:['Satin walnut',.377,0,.49,.146],
  cotton:['Washed cotton',.813,0,.705,.112],
  canvas:['Herringbone canvas',.868,0,.82,.086],
  leather:['Leather',.58,0,.72,.12],
  print:['Varnished paper',.491,0,.027,.134],
  grille:['Painted grille',.41,0,.028,.143],
  glass:['Glass',.099,0,.005,.044]
}

const planeUV=`
  varying vec3 finishPt,finishN;
  uniform sampler2D wearTexture;
  uniform vec4 wearScale;
  // Convert the object's gradient to the screen tangents, respecting
  // orientation and mirroring of each physical surface.
  vec3 engraved(vec3 n,vec3 slope,vec3 localView){
    vec3 ex=dFdx(localView),ey=dFdy(localView);
    vec3 rx=cross(ey,n),ry=cross(n,ex);
    float determinant=dot(ex,rx);
    vec2 deriv=vec2(dot(slope,dFdx(finishPt)),dot(slope,dFdy(finishPt)));
    vec3 bend=sign(determinant)*(deriv.x*rx+deriv.y*ry)/max(1.e-12,abs(determinant));
    return normalize(n+bend);
  }
`
const rubbed=`
  vec3 key=normalize(finishN);
  vec3 blend=pow(abs(key),vec3(6.));
  blend/=max(dot(blend,vec3(1.)),.0001);
  vec2 runA=finishPt.zy,runB=finishPt.xz,runC=finishPt.xy;
  vec4 ax=texture2D(wearTexture,runA*5.20833);
  vec4 ay=texture2D(wearTexture,runB*5.20833);
  vec4 az=texture2D(wearTexture,runC*5.20833);
  vec4 coatSample=ax*blend.x+ay*blend.y+az*blend.z;
  vec3 slope=(vec3(0.,ax.g-.5,ax.r-.5)*blend.x+
              vec3(ay.r-.5,0.,ay.g-.5)*blend.y+
              vec3(az.r-.5,az.g-.5,0.)*blend.z)*wearScale.x;
  float marks=coatSample.b-.5;
  roughnessFactor=clamp(roughnessFactor+marks*wearScale.y+.13*coatSample.a,.08,.97);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.31,.23),coatSample.a*.173);
  diffuseColor.rgb*=1.+marks*.045;
`

function weave(key){
  // All three projections are in local metres. Merged bookshelf parts,
  // turned bed posts and moving toys do not inherit the bake's UV packing.
  const wood=key==='wood'
  return `
    vec2 density=wearScale.zw;
    vec2 sx=runA*density,sy=runB*density,sz=runC*density;
    vec2 nx=texture2D(swatchNormal,sx).rg-.5;
    vec2 ny=texture2D(swatchNormal,sy).rg-.5;
    vec2 nz=texture2D(swatchNormal,sz).rg-.5;
    vec3 fibre=vec3(0.,nx.y,nx.x)*blend.x+vec3(ny.x,0.,ny.y)*blend.y+vec3(nz.x,nz.y,0.)*blend.z;
    float nap=dot(blend,vec3(texture2D(swatchRough,sx).g,texture2D(swatchRough,sy).g,texture2D(swatchRough,sz).g));
    ${wood?`
      vec3 stain=texture2D(veneer,sx).rgb*blend.x+texture2D(veneer,sy).rgb*blend.y+texture2D(veneer,sz).rgb*blend.z;
      diffuseColor.rgb*=mix(vec3(1.),stain*vec3(3.91,7.02,12.06),.873);
      roughnessFactor=clamp(.681*nap+marks*.104,.21,.61);
    `:`
      roughnessFactor=clamp(mix(roughnessFactor,nap,.83),.27,.985);
      diffuseColor.rgb*=clamp(1.203-.249*nap,.84,1.17);
    `}
    slope=.056*slope+fibre*wearScale.x*2.;
  `
}

// Analytic highlight sources share the openings and spacing of the physical
// window assembly. PMREM still supplies low frequencies and the rest of
// the room. The ray starts at the fragment so the reflected window tracks
// viewer movement on the silver bowl, curved CRT tube and little fittings.
const projection=T.ShaderChunk.envmap_physical_pars_fragment
  .replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',`
    reflectVec=transformDirectionByInverseViewMatrix(reflectVec,viewMatrix);
    vec3 roomMin=vec3(-2.74,.022,-15.),roomMax=vec3(2.74,3.08,4.287);
    vec3 origin=clamp(dWorld,roomMin+.003,roomMax-.003);
    vec3 toWall=(mix(roomMin,roomMax,step(vec3(0.),reflectVec))-origin)
              /(mix(vec3(-1.),vec3(1.),step(vec3(0.),reflectVec))*max(abs(reflectVec),vec3(.0001)));
    float travel=min(toWall.x,min(toWall.y,toWall.z));
    vec3 hitAt=origin+reflectVec*travel;
    float windowLobe=0.;
    if(reflectVec.x>.025&&travel==toWall.x){
      float radius=.007+roughness*roughness*(travel*1.24+.16);
      ${windows.map(([a,b,y,z],i)=>`
        windowLobe+=sashGlint(hitAt.zy,vec4(${a},${b},${y},${z}),radius,${i===0?'.914':i===1?'.712':'.755'});`).join('')}
    }
    vec3 parallax=normalize(hitAt-vec3(0.,1.42,-.67));
    float blendIbl=clamp(1.-roughness*1.55,.23,.944);
    reflectVec=normalize(mix(reflectVec,parallax,blendIbl));
  `)
  .replace('return envMapColor.rgb * envMapIntensity;',`
    vec3 env=envMapColor.rgb;
    float brightness=dot(env,vec3(.28,.58,.14));
    env=mix(env,vec3(brightness),neutralMetal);
    env+=windowLobe*vec3(1.78,1.657,1.468)*pow(1.-roughness,3.);
    return env*envMapIntensity;`)

const highlights=`
  uniform float neutralMetal;
  float sashGlint(vec2 pt,vec4 opening,float radius,float blind){
    vec2 wh=vec2(opening.y-opening.x,opening.w-opening.z);
    vec2 q=pt-opening.xz;
    vec2 rim=min(q,wh-q);
    float area=smoothstep(-radius,radius,min(rim.x,rim.y));
    vec2 section=wh/vec2(4.,3.);
    vec2 bar=abs(fract(q/section+.5)-.5)*section;
    float grid=smoothstep(.016-radius,.016+radius,min(bar.x,bar.y));
    float within=smoothstep(wh.y-blind-radius,wh.y-blind+radius,q.y);
    float barPos=abs(fract((q.y-wh.y)*19.23+.5)-.5)*.052;
    float gap=smoothstep(.009-radius,.009+radius,barPos);
    return area*mix(.155,1.,grid)*mix(1.,.27+.62*gap,within)/(1.+radius*1.98);
  }
`
function classification(o,m){
  const name=o.name||''
  if(name==='Canning jar'||name.startsWith('Phosphor '))return 'glass'
  if(name==='Fan badge'||name.startsWith('Print · '))return /grille|speaker/.test(name)?'grille':'print'
  if(name.startsWith('Clippings')||name.includes('comic'))return 'paper'
  if(name.startsWith('Covers ·'))return 'books'
  if(name.startsWith('Terrestrial globe'))return 'print'
  if(m.name==='Enamel')return 'enamel'
  if(!m.vertexColors||m.normalMap||m.map||m.isMeshBasicMaterial)return
  const last=name.split(' ').at(-1)
  if(last==='steel'&&/Venetian blinds|Ceiling fixtures|Pins, tabs|Summer reading/.test(name))return 'brass'
  if(last==='fabric')return /School desk|Summer reading|Pins, tabs/.test(name)?'paper':'cotton'
  const family=(m.name||last).toLowerCase()
  return settings[family]?family:settings[last]?last:null
}

export function calibrateMaterials(scene,tex){
  const marks=wearField(),done=new Set()
  scene.traverse(o=>{
    if(!o.isMesh)return
    for(const m of [o.material].flat()){
      if(!m.isMeshStandardMaterial||done.has(m))continue
      done.add(m)
      const key=classification(o,m)
      if(!key)continue
      const [name,rough,metal,slope,wear]=settings[key]
      if(key!=='glass'){
        m.roughness=rough;m.metalness=metal
        m.name=name
      }
      const swatch={wood:{n:tex.normal,rough:tex.rough,w:.553,h:1.31},
        cotton:tex.fabric.cotton,canvas:tex.fabric.tweed,leather:tex.fabric.leather}[key]
      const reflection=metal>.91||key==='glass'||key==='bakelite'
      if(key==='nickel'||key==='chrome')m.envMapIntensity=1.68
      if(key==='canvas'||key==='cotton'){
        if(m.isMeshPhysicalMaterial){
          m.clearcoat=0;m.sheen=.35;m.sheenRoughness=.864;m.sheenColor.setHex(0xa89987)
        }
      }
      const old=m.onBeforeCompile,oldKey=m.customProgramCacheKey()
      m.userData.stock={key,normal:swatch?.n||marks,rough:swatch?.rough||marks}
      m.onBeforeCompile=function(shader,renderer){
        old.call(this,shader,renderer)
        const uniforms=shader.uniforms
        uniforms.wearTexture={value:marks}
        uniforms.wearScale={value:new T.Vector4(slope,wear,swatch?1/swatch.w:1,swatch?1/swatch.h:1)}
        if(swatch){
          uniforms.swatchNormal={value:swatch.n}
          uniforms.swatchRough={value:swatch.rough}
          if(key==='wood')uniforms.veneer={value:tex.wood}
        }
        // Local coordinates avoid a drifting grain on articulated models.
        shader.vertexShader='varying vec3 finishPt,finishN;\n'+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\nfinishPt=position;finishN=normal;')
        shader.fragmentShader=planeUV+(swatch?'uniform sampler2D swatchNormal,swatchRough,veneer;\n':'')+
          shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
            ${rubbed}
            ${swatch?weave(key):''}
            normal=engraved(normal,slope,-vViewPosition);
          `)
        if(reflection){
          uniforms.neutralMetal={value:key==='nickel'||key==='chrome'?.61:metal>.91?.2:.03}
          shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>',highlights+projection)
        }
      }
      m.customProgramCacheKey=()=>oldKey+'-home-v1-'+(swatch?key:'surface')+(reflection?'-reflection':'')
    }
  })
  return ()=>{
    marks.dispose()
    for(const t of Object.values(tex.fabric)){
      t.n.dispose();t.rough?.dispose();t.ao?.dispose()
    }
  }
}
