import * as T from 'three'
// One thing at a time. A click takes it; the next click puts it down wherever one looked,
// and if that is a place where the thing belongs it goes in properly.
export function hands(scene,plan,drift,flight,sound){
  const items=[],tops=[],places=[],M=new T.Matrix4(),O=new T.Vector3(1,1,1),P=new T.Vector3(),Q4=new T.Quaternion(),E=new T.Euler(),A=new T.Vector3(),B=new T.Quaternion(),box=new T.Box3()
  let held=null,cam=null
  // o: hold {at,rot,s}; lie {y,rot}: how it rests on a flat place; tone
  function item(name,obj,o){const e={name,obj,where:'home',move:1,from:new T.Matrix4(),...o};obj.name='Carried · '+name;e.drift=drift.add(obj,{mass:.25,lie:new T.Quaternion().setFromEuler(new T.Euler(o.lie?.rot?.[0]||0,o.lie?.rot?.[1]||0,o.lie?.rot?.[2]||0,'YXZ')),...o.float});e.size=obj.scale.x;obj.userData.item=e;items.push(e);return e}
  function take(e){held=e;e.where='hand';e.move=0;e.from.copy(e.obj.matrixWorld);e.drift.held=true;e.drift.awake=false;e.obj.visible=true;e.onTake?.();return {tone:e.tone||'take',message:''}}
  // to: {m: matrix, key}
  function put(to){
    const e=held;held=null;
    if(to.key==='air'){e.where='air';e.move=1;e.obj.scale.setScalar(e.size);drift.settle(e.drift,e.obj.matrix,false);drift.loose(e.drift,to.v);e.onPut?.('air');return {tone:'none',message:''}}
   e.where=to.key;e.move=0;e.from.copy(e.obj.matrixWorld);e.goal=to.m;drift.settle(e.drift,to.m,['ship','box'].includes(to.key));if(to.rise!=null)e.drift.rise=to.rise;else e.drift.rise=e.float?.rise??.5
    e.onPut?.(to.key);return {tone:to.tone||e.drop||'drop',message:''}
  }
  const flat=(e,x,y,z,yaw)=>{const l=e.lie||{};return M.clone().compose(P.set(x,y+(l.y||0),z),Q4.setFromEuler(E.set(l.rot?.[0]||0,yaw+(l.rot?.[1]||0),l.rot?.[2]||0,'YXZ')),A.setScalar(e.size))}
  const blocked=(x,z,r=.05)=>plan.obstacles.some(([a,b,c,d])=>x>a-r&&x<c+r&&z>b-r&&z<d+r)
  function hit(ray){
    const o=ray.ray.origin,d=ray.ray.direction
    if(!held){
      let best=null
      for(const e of items){if(!e.obj.visible||e.fixed?.())continue;box.setFromObject(e.obj).expandByScalar(.03);if(!ray.ray.intersectsBox(box))continue;const h=ray.intersectObject(e.obj,true)[0]||(e.small?{distance:box.distanceToPoint(o)+.02+o.distanceTo(box.getCenter(P))*.98}:null);if(h&&h.distance<2.7&&(!best||h.distance<best.d))best={d:h.distance-.02,e}}
      return best&&{d:best.d,action:{press:()=>take(best.e)}}
    }
    // belongs somewhere?
    for(const p of places){const h=p.hit(ray,held);if(h)return {d:h.d,action:{press:()=>put(h.to(held))}}}
    const yaw=Math.atan2(-d.x,-d.z)
    if(flight.s.weight<.3){   // let go of it, then
      return {d:1.5,action:{press:()=>put({key:'air',v:d.clone().multiplyScalar(.34)})}}
    }
    let top=null
    if(d.y<-.02)for(const s of [...tops,{y:.0225,x0:-2.6,x1:2.6,z0:plan.front+.3,z1:4.1,floor:true}]){const k=(s.y-o.y)/d.y,x=o.x+d.x*k,z=o.z+d.z*k;if(k<.2||k>3||x<s.x0||x>s.x1||z<s.z0||z>s.z1||(s.floor&&blocked(x,z)))continue;if(!top||k<top.d)top={d:k,x,y:s.y,z}}
    return top&&{d:top.d,action:{press:()=>{const m=drift.lay(held.drift,flat(held,top.x,top.y,top.z,yaw+Math.PI),top.y);return m?put({key:'down',m}):{tone:'none',message:''}}}}
  }
  const now=new T.Matrix4(),a=[new T.Vector3(),new T.Quaternion(),new T.Vector3()],b=[new T.Vector3(),new T.Quaternion(),new T.Vector3()],lag=new T.Quaternion()
  let first=true
  function tick(t,dt,camera){
    cam=camera;if(!cam)return;if(first){lag.copy(cam.quaternion);first=false}lag.slerp(cam.quaternion,1-Math.exp(-dt*14))
    for(const e of items){
      if(e.where==='air'&&!e.drift.awake&&flight.s.weight>=1)e.where='down'
      if(e.where==='hand'||e.move<1){
        e.move=Math.min(1,e.move+dt/(e.where==='hand'?.30:.42));const k=e.move*e.move*(3-2*e.move)
        if(e.where==='hand'){const h=e.hold;now.compose(A.set(...h.at).applyQuaternion(lag).add(cam.position),B.copy(lag).multiply(Q4.setFromEuler(E.set(...h.rot,'YXZ'))),O.clone().setScalar(h.s||e.size))}
        else{e.obj.updateMatrix();if(e.drift.fast&&e.drift.k>0){now.compose(P.copy(e.drift.at).setY(e.drift.at.y+e.drift.rise*e.drift.k),e.drift.turn,O.clone().setScalar(e.size))}else now.copy(e.goal)}
        e.from.decompose(...a);now.decompose(...b);e.obj.position.lerpVectors(a[0],b[0],k);if(e.where!=='hand')e.obj.position.y+=.10*Math.sin(Math.PI*k);e.obj.quaternion.slerpQuaternions(a[1],b[1],k);e.obj.scale.lerpVectors(a[2],b[2],k)
        if(e.move>=1&&e.where!=='hand'){e.drift.held=false;e.obj.position.copy(b[0]);e.obj.quaternion.copy(b[1]);e.obj.scale.setScalar(e.size);flight.s.moved=true}
      }
    }
  }
  return {item,items,tops,places,hit,tick,get held(){return held},drop(){held=null}}
}
