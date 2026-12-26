import * as T from 'three'
import {SPREAD,COMPUTER} from './webcoreY2K.js'

export function collection(scene,goods,still){
  const items=SPREAD.map(([name,x,y,z,yaw])=>{
    const [half,centre]=goods.size(name),model=goods.make(name,y),root=new T.Group()
    root.name='看得穿的東西';root.userData.device=name
    model.position.copy(centre).negate();root.add(model);scene.add(root)
    root.position.set(x,y+half.y+.0005,z);root.rotation.y=yaw
    root.traverse(m=>{m.userData.loose=true})
    return {name,model,root,half,home:root.position.clone(),rest:root.quaternion.clone(),
      shade:model.children.find(m=>m.name.endsWith('染色的影子'))}
  })
  const pad=items.find(i=>i.name==='gamepad'),wire=lead(scene,pad.model)
  let held=null,turn=new T.Euler(0,0,0,'YXZ'),last=0
  const aim=new T.Vector3(),face=new T.Quaternion(),local=new T.Ray(),inverse=new T.Matrix4(),box=new T.Box3()
  function drop(){
    const {root,home,rest,shade}=held
    root.position.copy(home);root.quaternion.copy(rest);if(shade)shade.visible=true
    if(held===pad)wire()
    held=null;return {tone:'key'}
  }
  return {
    get held(){return !!held},drop,
    turn(x,y){turn.y-=x*2;turn.x+=y*2},
    hit(ray,hover){
      if(held)return null
      let pick,d=2.8
      for(const item of items){
        if(item.home.distanceToSquared(ray.ray.origin)>9)continue
        local.copy(ray.ray).applyMatrix4(inverse.copy(item.root.matrixWorld).invert())
        box.max.copy(item.half).addScalar(.012);box.min.copy(box.max).negate()
        if(local.intersectBox(box,aim)&&aim.distanceTo(local.origin)<d){pick=item;d=aim.distanceTo(local.origin)}
      }
      if(!pick)return null
      if(hover)return {}
      held=pick;if(pick.shade)pick.shade.visible=false
      turn.set(pick.name==='camera'?-.18:1.26,0,0)
      const n=pick.name
      return {tone:n.startsWith('floppy')?'disk':['camera','handheld','player'].includes(n)?n:'key',source:n==='player'?pick.root.position:undefined}
    },
    tick(time,cam,transit){
      const dt=time-last;last=time
      if(!held)return
      if(transit){drop();return}
      const {root,half}=held,k=still?1:1-Math.exp(-16*dt)
      const distance=Math.max(.145,half.length()*2.95/Math.min(1,cam.aspect))
      aim.set(0,0,-distance).applyQuaternion(cam.quaternion).add(cam.position)
      root.position.lerp(aim,k);root.quaternion.slerp(face.setFromEuler(turn).premultiply(cam.quaternion),k)
      if(held===pad)wire()
    }
  }
}

// Continue the moulded lead exactly where the last ring of its tube ends.
function lead(scene,pad){
  const point=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),COMPUTER.yaw).add(new T.Vector3(...COMPUTER.at))
  const socket=point(-.20,.096,.075),plug=new T.Mesh(new T.BoxGeometry(.036,.018,.018),new T.MeshStandardMaterial({color:0x53597b}))
  plug.position.copy(socket);plug.rotation.y=COMPUTER.yaw;scene.add(plug)
  const start=new T.Vector3(),bend=new T.Vector3(),path=new T.CatmullRomCurve3([start,bend,new T.Vector3(2.385,.745,2.81),point(-.245,.065,.075),socket])
  const cable=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0xb9c2d6,roughness:.5}))
  cable.userData.loose=true;scene.add(cable)
  function update(){
    pad.localToWorld(start.set(.114,.0032,.012))
    pad.localToWorld(bend.set(.12,.0032,.054))
    bend.y=Math.max(.744,bend.y-.10*start.distanceTo(socket))
    cable.geometry.dispose();cable.geometry=new T.TubeGeometry(path,36,.0026,8)
  }
  update();return update
}
