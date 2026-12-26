import * as T from 'three'
import {Plan} from './plan.js'

// The door one came in by. Every carriage has two: the exit at the far end, and
// behind you the one that leads back. Its leaves are the exit's own, hung on the
// rear wall and turned to face the room; the frame is trim, which reads its light
// from the probes, so no chart changes and nothing has to be baked again.
export function gate(scene,p,doors){
  if(!p.exit||!doors.materials)return null
  const {x=0,height=p.doorHeight,clear=[]}=p.gate||{},{trim,frame,light}=p.exit
  const root=new T.Group(),k=height/p.doorHeight,b=p.threshold,t=b+height,w=p.doorWidth/2,z=p.back
  root.name='入口門'
  const q=new Plan(p.id,{width:p.width,front:p.front,back:p.back})
  q.materials=p.materials
  for(const s of [-1,1])q.trim(trim,[x+s*(w+.5*frame),.5*(t+b),z-.016],[frame,t-b,.11])
  q.trim(trim,[x,t+frame*.5,z-.015],[w*2+2*frame,frame,.112])
  q.trim(trim,[x,b+.012,z-.04],[w*2,.024,.22])
  if(light&&p.gate?.light!==false)q.trim(light,[x,t-.012,z-.045],[2*w,.022,.025])
  const by={}
  for(const f of q.faces)(by[f.mat]??=[]).push(f.p)
  for(const [name,faces] of Object.entries(by)){
    const v=[],i=[]
    faces.forEach((f,j)=>{for(const c of f)v.push(...c);i.push(4*j,4*j+1,4*j+2,4*j,4*j+2,4*j+3)})
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(new Array(v.length/3*2).fill(-1),2));g.setIndex(i)
    // each quad has its own corners, so these are flat
    g.computeVertexNormals()
    const m=new T.Mesh(g,doors.materials[name]);m.name=name;m.castShadow=m.receiveShadow=true;scene.add(m)
  }
  const leaves=doors.map(d=>{const c=d.clone(true);root.add(c);return c})
  root.rotation.y=Math.PI;root.position.set(x,b*(1-k),p.front+p.back);root.scale.y=k
  scene.add(root);root.updateMatrixWorld(true)
  for(const name of clear)makeRoom(scene.getObjectByName(name),[x-w-frame-.02,x+w+frame+.02],[b-.1,t+frame+.02],z)
  p.gate={x,height,threshold:b}
  return leaves
}
// Pictures already pinned where the door goes come down whole, not cut in half.
function makeRoom(mesh,[x0,x1],[y0,y1],z){
  if(!mesh?.geometry.index)return
  const g=mesh.geometry,pos=g.attributes.position,index=g.index.array,parent=new Map(),at=new Map(),v=new T.Vector3(),pts=[]
  const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a)}return a}
  const near=i=>{
    if(pts[i]===undefined){
      v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      if(v.z<z-.09)pts[i]=null
      else{const key=[v.x,v.y].map(n=>Math.round(n*400)).join();if(!at.has(key)){at.set(key,i);parent.set(i,i)}pts[i]={x:v.x,y:v.y,id:at.get(key)}}
    }
    return pts[i]
  }
  for(let i=0;i<index.length;i+=3){
    const t=[0,1,2].map(j=>near(index[i+j]));if(t.some(q=>!q))continue
    const r=find(t[0].id);parent.set(find(t[1].id),r);parent.set(find(t[2].id),r)
  }
  const box=new Map()
  for(const q of pts)if(q){const r=find(q.id),b=box.get(r)??box.set(r,[9,-9,9,-9]).get(r);b[0]=Math.min(b[0],q.x);b[1]=Math.max(b[1],q.x);b[2]=Math.min(b[2],q.y);b[3]=Math.max(b[3],q.y)}
  const keep=[]
  for(let i=0;i<index.length;i+=3){
    const q=pts[index[i]],b=q&&pts[index[i+1]]&&pts[index[i+2]]?box.get(find(q.id)):null
    if(!b||b[1]<x0||b[0]>x1||b[3]<y0||b[2]>y1)keep.push(index[i],index[i+1],index[i+2])
  }
  if(keep.length<index.length)g.setIndex(keep)
}
