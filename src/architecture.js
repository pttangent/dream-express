import * as T from 'three'
import {surfaceNormal} from './plan.js'
import {upholstered} from './paddedWalls.js'
import {decorate} from './surface.js'
export function construct(scene,p,gi){
  const materials={},sections={}
  const doors=[new T.Group(),new T.Group()]
  scene.add(...doors)
  for(const [key,m] of Object.entries(p.materials)){
    const mat=new T.MeshStandardMaterial({
      color:new T.Color(...m.albedo),roughness:m.rough,metalness:m.metal,
      emissive:new T.Color(...m.emission),emissiveIntensity:m.visibleEmission??1,shadowSide:T.DoubleSide
    })
    mat.name=key
    decorate(mat,gi,m,p);materials[key]=mat
  }
  for(const f of p.faces){
    if(f.proxy)continue
    const id=f.mat+':'+f.door
    const part=sections[id]??={vertices:[],normals:[],uv:[],indices:[],mat:f.mat,door:f.door}
    const k=part.vertices.length/3,n=surfaceNormal(f.p)
    if(f.pad!==undefined){upholstered(part,f,p,n);continue}
    for(let j=0;j<4;j++){
      part.vertices.push(...f.p[j]);part.normals.push(...(f.normals?.[j]||n))
      if(f.chart){
        const [x,y,w,h]=f.chart
        part.uv.push((x+(j===1||j===2?w:0))/p.atlasWidth,(y+(j>1?h:0))/p.atlasHeight)
      }else part.uv.push(-1,-1)
    }
    part.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(const b of Object.values(sections)){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(b.vertices,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    g.setIndex(b.indices)
    const obj=new T.Mesh(g,materials[b.mat])
    obj.name=b.mat;obj.userData.barrier=true;obj.castShadow=obj.receiveShadow=true
    const parent=b.door?(b.door<0?doors[0]:doors[1]):scene
    parent.add(obj)
  }
  doors.materials=materials
  return doors
}
