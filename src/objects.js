import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Static, metre-scale detail models. Collect solids into a small number of
// draw calls while keeping their actual bevels, bent tubes and face normals.
export const V=(x,y,z)=>new T.Vector3(x,y,z)
export function objects(parent,name){
  const batches=new Map(),stack=[new T.Matrix4()]
  function move(pos,rot,scale=[1,1,1]){
    return new T.Matrix4().compose(V(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(...scale))
  }
  function at(pos,yaw,scale,fn){
    stack.push(stack.at(-1).clone().multiply(move(pos,Array.isArray(yaw)?yaw:[0,yaw,0],[scale,scale,scale])))
    fn()
    stack.pop()
  }
  function solid(g,color,pos=[0,0,0],rot=[0,0,0],finish='paint',scale=[1,1,1]){
    const b=batches.get(finish)??{pos:[],norm:[],col:[],idx:[]}
    batches.set(finish,b)
    g.applyMatrix4(stack.at(-1).clone().multiply(move(pos,rot,scale)))
    const p=g.attributes.position,n=g.attributes.normal,k=b.pos.length/3,c=new T.Color(color)
    for(let i=0;i<p.count;i++){
      b.pos.push(p.getX(i),p.getY(i),p.getZ(i))
      b.norm.push(n.getX(i),n.getY(i),n.getZ(i))
      b.col.push(c.r,c.g,c.b)
    }
    for(let i=0;i<(g.index?.count??p.count);i++)b.idx.push(k+(g.index?g.index.getX(i):i))
    g.dispose()
  }
  function box(c,x,y,z,w,h,d,r=0,finish='paint',rot=[0,0,0]){
    solid(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,[x,y,z],rot,finish)
  }
  function bulb(c,pos,size,finish='paint',rot=[0,0,0]){
    solid(new T.SphereGeometry(1,20,12),c,pos,rot,finish,typeof size==='number'?[size,size,size]:size)
  }
  function cyl(c,x,y,z,rt,rb,h,finish='paint',rot=[0,0,0],segments=24){
    solid(new T.CylinderGeometry(rt,rb,h,segments),c,[x,y,z],rot,finish)
  }
  function wire(c,points,r,finish='paint',seg=32,ring=8){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal')
    solid(new T.TubeGeometry(curve,seg,r,ring),c,[0,0,0],[0,0,0],finish)
  }
  function add(g,material){
    const obj=new T.Mesh(g,material)
    obj.applyMatrix4(stack.at(-1));parent.add(obj)
    return obj
  }
  function finish(){
    for(const [key,b] of batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3))
      g.setAttribute('color',new T.Float32BufferAttribute(b.col,3))
      g.setIndex(b.idx)
      const opt={paint:[.45,.015],polish:[.215,.065],steel:[.29,.61],chrome:[.131,.89],fabric:[.92,0],vinyl:[.32,.04]}
      const [roughness,metalness]=opt[key]||opt.paint
      const mat=key==='lit'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,shadowSide:T.DoubleSide})
      const mesh=new T.Mesh(g,mat)
      mesh.castShadow=mesh.receiveShadow=key!=='lit'
      mesh.name=name+' '+key
      parent.add(mesh)
    }
    batches.clear()
  }
  return {at,solid,box,cyl,bulb,wire,add,finish}
}

export function canvasMap(w,h,draw,srgb=true){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  draw(ctx,w,h)
  const texture=new T.CanvasTexture(canvas)
  if(srgb)texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}
export function print(parent,map,x,y,z,w,h,angle=0,emissive=false){
  const mat=emissive?new T.MeshBasicMaterial({map,transparent:true}):new T.MeshStandardMaterial({map,transparent:true,roughness:.76})
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  m.position.set(x,y,z)
  m.rotation.y=angle
  m.receiveShadow=true
  parent.add(m)
  return m
}
