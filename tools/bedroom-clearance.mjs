import * as T from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {bedroomPlan,bookcases,local,jambs} from '../src/bedroomPlan.js'
import {arrangeBooks} from '../src/bedroomLibrary.js'

const p=bedroomPlan()
const failures=[],tol=.00025
function box(label,center,size,rx=0,lean=0){
  const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,rx,lean,'YXZ'))
  const obb=new OBB(new T.Vector3(...center),new T.Vector3(...size).multiplyScalar(.5).subScalar(tol),new T.Matrix3().setFromMatrix4(pose))
  return {label,obb}
}
function check(a,b){
  if(a.obb.intersectsOBB(b.obb))failures.push([a,b].map(o=>o.label+' '+o.obb.center.toArray().map(n=>n.toFixed(3)).join(',')).join(' vs '))
}
const boards=p.boards.map(({pos,size,a},i)=>box('board '+i,pos,size,a))
const obstacles=[]
for(const s of [-1,1]){
  for(const z of jambs){
    obstacles.push(box('jamb',[s*2.3,1.543,z],[.902,3.086,.433]))
    obstacles.push(box('jamb foot',[s*2.28,.144,z],[.966,.236,.527]))
    obstacles.push(box('cap',[s*2.28,2.71,z],[1.034,.124,.527]))
  }
  obstacles.push(box('skirt',[s*(p.width/2-.0365),.12,-5],[.073,.202,23]))
  obstacles.push(box('wall',[s*(p.width/2+.1),1.5,-5],[.2,3,23]))
}
obstacles.push(box('entry wall',[0,1.5,p.back+.1],[5.6,3,.2]))
for(const o of boards)for(const wall of obstacles)check(o,wall)
const books=[]
arrangeBooks((base,x,y,z,w,h,d,idx,yaw=0,lean=0)=>{
  const size=[w,h,d+.001]
  const item=box('book '+books.length+' case '+bookcases.indexOf(base),local(base,x,y,z),size,base[3]+yaw,lean)
  for(const old of books)if(old.obb.center.distanceToSquared(item.obb.center)<.5)check(old,item)
  for(const o of [...obstacles,...boards])check(item,o)
  books.push(item)
})
console.log({cases:bookcases.length,books:books.length,boards:boards.length,failures:failures.length})
if(failures.length){
  console.error(failures.slice(0,32).join('\n'))
  process.exitCode=1
}

// Exercise each panel through the full envelope of its damped rows. Bounding
// boxes include the glazing, mouldings, jambs, furniture tops and equipment.
const {hems,panelShape}=await import('../src/bedroomDrapes.js')
const {windows,pcPos,tvPos}=await import('../src/bedroomPlan.js')
const {airFlow}=await import('../src/bedroomAir.js')
const root=new T.Vector3()
const solid=[...obstacles,...boards]
solid.push(box('TV',local(tvPos,0,.381,0),[1.028,.766,.694],tvPos[3]))
solid.push(box('PC',local(pcPos,0,.2655,0),[.374,.531,.389],pcPos[3]))
solid.push(box('Shuttle',[2.19,1.056,-5.322],[.26,.464,.212]))
solid.push(box('booklets',[2.29,.927,-5.865],[.356,.296,.646]))
solid.push(box('drawings',[2.35,1.99,-3.732],[.865,1.434,.073]))
solid.push(box('books by lamp',[2.226,.91,-3.09],[.356,.269,.443]))
solid.push(box('books by mug',[2.343,.84,-1.597],[.313,.145,.424]))
for(const [a,b,l,h] of windows){
  solid.push(box('shutter',[2.626,h-.49,(a+b)/2],[.07,1,b-a]))
  solid.push(box('sill',[2.718,l,(a+b)/2],[.292,.076,b-a+.204]))
  solid.push(box('frame',[2.71,(l+h)/2,(a+b)/2],[.185,h-l,b-a+.173]))
}
const air=airFlow()
air.state.setting=3
const cloth=[]
for(const [i] of windows.entries())for(const side of [-1,1]){
  const spec=hems(i,side),p=panelShape(spec)
  cloth.push({spec,p,box:new T.Box3(),motion:[Infinity,-Infinity]})
}
for(let step=-4;step<480;step++){
  air.tick(Math.max(step,0)/24)
  for(const {spec,p,box:zone,motion} of cloth){
    p.strip.tick(air.state.t,air)
    if(step%12!==0&&step>=0)continue
    if(step<0)p.deform(p.strip.stops[-step%2],p.strip.limits[Math.floor((-step-1)/2)])
    else p.deform()
    const attr=p.mesh.attributes.position
    const n=p.mesh.parameters.widthSegments+1
    for(let k=0;k<attr.count;k++){
      root.fromBufferAttribute(attr,k)
      zone.expandByPoint(root)
      if(k%n&&spec.s*(root.z-attr.getZ(k-1))>=0)throw new Error('Reverse hem')
      if(k>=n&&root.y>attr.getY(k-n)+.0001)throw new Error('Fold inversion')
      if(!Number.isFinite(root.x+root.y+root.z))throw new Error('Drape NaN')
    }
    if(step>2){
      const x=attr.getX(attr.count-1)
      motion[0]=Math.min(motion[0],x);motion[1]=Math.max(motion[1],x)
    }
  }
}
const before=failures.length
for(const {spec,box:zone} of cloth){
  const b=box('panel '+spec.i+' '+spec.s,zone.getCenter(root).toArray(),zone.getSize(root).toArray())
  for(const other of solid)check(b,other)
}
console.log({panels:cloth.length,checks:cloth.length*solid.length,failures:failures.length-before,
  peakSwingMM:cloth.map(o=>Math.round((o.motion[1]-o.motion[0])*1000))})
if(failures.length>before){console.error(failures.slice(before,40).join('\n'));process.exitCode=1}
