// Short-range visibility is integrated with the full, assembled scene. The
// large carriers get a second, denser unwrap. On small objects a single byte
// per vertex avoids introducing thousands of tiny charts. All dimensions m.
import * as T from 'three'
import {surfaceNormal} from './plan.js'
import {bytes,picture} from './download.js'

const W=4096,pad=2
export function contactLayout(plan){
  const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  const rects=plan.faces.filter(f=>f.chart).map(f=>{
    const [p,a,,b]=f.p,s=surfaceNormal(f.p)
    const horizontal=s[1]>.85,interior=p[2]>-4.23
    const ppm=({carpet:164,plaster:68,skyPaper:86})[f.mat]||
      (horizontal?(interior?276:212):interior?161:118)
    const w=Math.max(4,Math.round(ppm*length(a,p)))
    const h=Math.max(4,Math.round(ppm*length(b,p)))
    return {p,a,b,s,w,h,old:f.chart}
  }).sort((a,b)=>b.h-a.h||b.w-a.w)
  const bins=[]
  let bottom=0
  for(const rect of rects){
    const w=rect.w+pad*2,h=rect.h+pad*2
    if(w>W)throw Error('Oversize contact tile')
    let bin=bins.find(q=>q.x+w<=W)
    if(!bin){bin={x:0,y:bottom};bins.push(bin);bottom+=h}
    rect.x=bin.x+pad;rect.y=bin.y+pad
    bin.x+=w
  }
  return {rects,w:W,h:bottom}
}
export function detailMeshes(scene,plan){
  const items=[],parents=new Set(scene.children.filter(o=>o.isGroup&&o.children.some(child=>child.name==='hush')))
  scene.updateMatrixWorld(true)
  // Objects with moving geometry or a translucent surface can neither
  // receive nor contribute a stationary contact print.
  const omit=/^(Voile |Glazing |Sash |Drifting lint|Cloud sea|Bear · nap|Quartz |Minute hand|Hour hand|Clippings|Propeller|Canning jar|Rotor |Phosphor )/
  scene.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry?.attributes.normal||!o.material.isMeshStandardMaterial)return
    if(o.isInstancedMesh||o.material.transparent||o.material.emissiveIntensity>0&&o.material.emissive?.getHex()!==0)return
    if(omit.test(o.name)||o.userData.loose)return
    for(let node=o.parent;node;node=node.parent){
      if(parents.has(node)||node.name==='Fan · oscillating yoke'||node.name?.includes('Suspended'))return
    }
    const atlas=!!(o.material.userData.useAtlas||plan.materials[o.name])
    const pos=o.geometry.attributes.position
    // A short deterministic geometric signature guards against stale data.
    let digest=2166136261
    const mix=x=>{digest=Math.imul(digest^x,16777619)}
    mix(pos.count);mix(o.geometry.index?.count||0)
    for(const c of o.name)mix(c.charCodeAt(0))
    for(let j=0;j<pos.count;j+=Math.max(1,pos.count>>4)){
      mix(Math.round(pos.getX(j)*1e4));mix(Math.round(pos.getY(j)*1e4));mix(Math.round(pos.getZ(j)*1e4))
    }
    for(const x of o.matrixWorld.elements)mix(Math.round(x*1e4))
    items.push({o,atlas,signature:digest>>>0,count:pos.count})
  })
  return items
}
const contactPatch=`
  #include <aomap_fragment>
  // Leave irradiance from the sun, luminous phosphors and lamp filaments
  // intact. The short-range term modulates the diffuse and rough IBL paths.
  float nearVis=hasTile>.5?texture2D(contactAtlas,lookupContact.xy).r:lookupContact.z;
  float lost=(1.-nearVis);
  lost*=hasTile>.5?.82:.712;
  reflectedLight.indirectDiffuse*=1.-vec3(.943,.985,1.)*lost;
  reflectedLight.indirectSpecular*=1.-lost*(.18+.75*roughnessFactor);
`
export async function detailLighting(scene,plan){
  if(new URLSearchParams(location.search).has('noContacts'))return
  const items=detailMeshes(scene,plan),{rects,w,h}=contactLayout(plan)
  const [body,sheet]=await Promise.all([bytes('bedroom/contact.bin'),picture('bedroom/contact.avif')])
  const header=new Uint32Array(body,0,4)
  const match=header[0]===0x43543542&&header[1]===w&&header[2]===h&&header[3]===items.length
  const sig=match?new Uint32Array(body,16,items.length):[]
  if(!match||items.some((q,i)=>q.signature!==sig[i])){
    console.info('Rebake room 5 contact map to include geometry changes')
    return
  }
  const tex=new T.Texture(sheet);tex.format=T.RedFormat;tex.flipY=tex.generateMipmaps=false
  tex.name='Bedroom · near visibility';tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  let next=16+4*sig.length
  const {atlasWidth}=plan,tiles=new Uint16Array(atlasWidth*plan.atlasHeight)
  for(const [k,rect] of rects.entries()){
    const [x,y,r,s]=rect.old
    for(let j=y;j<=y+s;j++)tiles.fill(k+1,j*atlasWidth+x,j*atlasWidth+x+r+1)
  }
  const visited=new Set(),patched=new Map()
  for(const {o,atlas,count} of items){
    if(visited.has(o.geometry))o.geometry=o.geometry.clone()
    visited.add(o.geometry)
    const uv=o.geometry.attributes.uv
    const attr=new T.BufferAttribute(new Uint16Array(count*3),3,true)
    if(atlas){
      for(let i=0;i<count;i++){
        const a=uv.getX(i)*atlasWidth,b=uv.getY(i)*plan.atlasHeight
        const rect=a<0?null:rects[tiles[Math.round(a)+atlasWidth*Math.round(b)]-1]
        if(!rect)continue
        const [x,y,r,s]=rect.old
        attr.setXYZ(i,(rect.x+(a-x)/r*rect.w)/w,(rect.y+(b-y)/s*rect.h)/h,1)
      }
    }else{
      const values=new Uint8Array(body,next,count);next+=count
      for(let i=0;i<count;i++)attr.setZ(i,values[i]/255)
    }
    o.geometry.setAttribute('bakedContact',attr)
    const m=o.material
    if(patched.has(m))continue
    patched.set(m,true)
    const old=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.userData.nearVisibility=atlas?'atlas':'vertex'
    m.onBeforeCompile=function(program,renderer){
      old.call(this,program,renderer)
      program.uniforms.contactAtlas={value:tex}
      program.uniforms.hasTile={value:atlas?1:0}
      program.vertexShader='attribute vec3 bakedContact; varying vec3 lookupContact;\n'+program.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nlookupContact=bakedContact;')
      program.fragmentShader='uniform sampler2D contactAtlas;uniform float hasTile;varying vec3 lookupContact;\n'+program.fragmentShader
        .replace('#include <aomap_fragment>',contactPatch)
    }
    m.customProgramCacheKey=()=>key+'-visibility'
  }
  if(next!==body.byteLength)throw new Error('Corrupt bedroom contact stream')
  scene.userData.visibility={width:w,height:h,count:items.length}
  return ()=>tex.dispose()
}
