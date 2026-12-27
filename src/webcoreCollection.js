import * as T from 'three'
import {SPREAD,COMPUTER} from './webcoreY2K.js'
import {telephone} from './webcorePhone.js'
import {gamepad} from './webcorePad.js'
import {handheld} from './webcoreHandheld.js'
import {stereo} from './webcoreStereo.js'

export function collection(scene,goods,still,say=()=>{}){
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
  const mobile=items.find(i=>i.name==='mobile'),phone=telephone(mobile,say)
  phone.lay=()=>{if(held===mobile){drop();say('key')}}
  const joy=gamepad(pad,say,still);joy.lay=()=>{if(held===pad){drop();say('key')}};const boy=items.find(i=>i.name==='handheld'),pocket=handheld(boy,say,still);pocket.lay=()=>{if(held===boy){drop();say('key')}}
  const deck=items.find(i=>i.name==='player'),tapes=stereo(deck,s=>say(s,1,deck.root.position));tapes.lay=()=>{if(held===deck){drop();say('key')}}
  const plays=()=>held===deck?tapes:held===mobile?phone:held===pad?joy:held===boy?pocket:null
  let held=null,turn=new T.Euler(0,0,0,'YXZ'),last=0
  const aim=new T.Vector3(),face=new T.Quaternion(),local=new T.Ray(),inverse=new T.Matrix4(),box=new T.Box3()
  function drop(){
    const {root,home,rest,shade}=held
    root.position.copy(home);root.quaternion.copy(rest);if(shade)shade.visible=true
    if(held===pad)wire()
    plays()?.put()
    held=null;return {tone:'key'}
  }
  return {
    get held(){return !!held},drop,phone,pad:joy,pocket,tapes,items,get play(){return plays()},
    // while one plays on it, it only leans a little in the hand
    turn(x,y){turn.y-=x*2;turn.x+=y*2;if(plays()&&held!==deck){turn.y=Math.max(-.30,Math.min(.30,turn.y));turn.x=Math.max(.95,Math.min(1.5,turn.x))}},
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
      if(pick===pad){joy.take();turn.x=1.05;return {tone:'key',message:joy.tip}}
      if(pick===boy){pocket.take();turn.x=1.30;return {tone:'handheld',message:pocket.tip}}
      if(pick===deck){tapes.take();return {tone:null,message:tapes.tip}}
      if(pick===mobile){phone.take();turn.x=1.32;return {tone:'key',message:phone.tip}}
      return {tone:n.startsWith('floppy')?'disk':n==='camera'?n:'key'}
    },
    tick(time,cam,transit){
      const dt=time-last;last=time;if(cam&&(held===mobile||mobile.home.distanceTo(cam.position)<4))phone.tick(time);if(cam&&held===pad)joy.tick(time);if(cam&&(held===boy||boy.home.distanceTo(cam.position)<3))pocket.tick(time,cam)
      if(cam&&deck.home.distanceTo(cam.position)<9)tapes.tick(time)
      if(!held)return
      if(transit){drop();return}
      const {root,half}=held,k=still?1:1-Math.exp(-16*dt)
      const distance=Math.max(.145,half.length()*(held===mobile?2.3:held===pad?1.9:held===boy?1.42:2.95)/Math.min(1,cam.aspect*(held===boy?1.7:1)))
      aim.set(0,held===mobile?distance*.055:held===pad?distance*.06:held===boy?distance*.02:0,-distance).applyQuaternion(cam.quaternion).add(cam.position)
      root.position.lerp(aim,k);root.quaternion.slerp(face.setFromEuler(turn).premultiply(cam.quaternion),k)
      if(plays()&&!still){const g=plays().give;aim.set(0,0,-.0022*g.y).applyQuaternion(cam.quaternion);root.position.addScaledVector(aim,k*3);root.rotateZ(-g.x*.030*k*2);root.rotateX(g.z*.034*k*2)}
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
