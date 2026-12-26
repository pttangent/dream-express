import * as T from 'three'
import {Plan} from './plan.js'
import {FURNITURE,piece,hands,arrangement,keep,carry} from './furniture.js'
// Two doors, some windows, a floor, a ceiling, and the sun. A carriage whose folder holds nothing but a carriage.json is this one,
// with the furniture it lists; without a carriage it is the one that remembers how it has been furnished.
export const LIGHTS={
  morning:{sun:[1,.42,.35],sunRGB:[5.2,3.9,2.7],sky:[.95,1.05,1.3]},
  noon:{sun:[.55,1,.1],sunRGB:[5.2,4.9,4.3],sky:[1.0,1.2,1.5]},
  'late-afternoon':{sun:[1,.50,-.30],sunRGB:[6.6,4.4,2.5],sky:[1.0,1.02,1.18]},
  overcast:{sun:[.4,1,.2],sunRGB:[1.1,1.15,1.2],sky:[1.25,1.35,1.5]}
}
export function plan(id,car={}){
  const {length=13,width=4.6,height=2.9,light='late-afternoon'}=car,w=width/2,front=4-length
  const p=new Plan(id,{width,height,front,back:4,doorHeight:2.2,doorWidth:1.3,camera:{eye:[0,1.55,3.2],target:[.1,1.25,-5],fov:62},eyeHeight:1.55,
    ...(LIGHTS[light]??LIGHTS['late-afternoon']),fog:.006,scatter:.012,exposure:1.5,baseline:.05,unbaked:true,...(car.number?{}:{prev:14})})
  p.material('wall',0xd6bd9c,'wood',.7);p.material('white',0xb48f5c,'wood',.6);p.material('floor',0xa8834f,'wood',.62);p.material('door',0xa88452,'wood',.6);p.material('ceiling',0xe4d8c0,'wood',.75)
  p.floor('floor');p.ceiling('ceiling');p.block('ceiling',-w-.6,w+.6,height+.01,height+.35,front-.5,4.5,{detail:true,trace:false});p.rear('wall');p.end('wall','door','white')
  // as many windows as go in, on both sides
  const n=Math.max(1,Math.floor((length-2.2)/2.4)),gap=(length-1.6)/n,holes=Array.from({length:n},(_,i)=>{const c=front+.8+gap*(i+.5);return [c-.72,c+.72]}),lo=.92,hi=2.02
  for(const s of [-1,1]){p.side('wall',s,(front+4)/2,length,0,lo);p.side('wall',s,(front+4)/2,length,hi,height+.2);let z=front;for(const [a,b] of [...holes,[4,4]]){if(a>z)p.side('wall',s,(z+a)/2,a-z,lo,hi);z=b}
    for(const [a,b] of holes){p.trim('white',[s*(w-.03),lo-.015,(a+b)/2],[.13,.035,b-a+.12]);p.trim('white',[s*(w+.08),(lo+hi)/2,(a+b)/2],[.035,hi-lo,.04]);p.trim('white',[s*(w+.08),lo+(hi-lo)*.62,(a+b)/2],[.03,.035,b-a])}}
  return p.finish()
}
const v=new T.Vector3(),n=new T.Vector3()
export function furnish(scene,p,car){
  const own=!car,items=[],bulb=new T.PointLight(0xffcb8a,0,5,1.7);scene.add(bulb)
  const add=([kind,x,y,z,r])=>{const o=piece(kind);o.position.set(x,y,z);o.rotation.y=r;scene.add(o);const q={kind,o,...FURNITURE[kind]};items.push(q);return q}
  for(const q of own?arrangement():car.furniture??[])if(FURNITURE[q?.[0]])add(q)
  // the ground a thing covers, turned as it is
  const cover=(size,x,z,r)=>{const c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r)),a=(size[0]*c+size[2]*s)/2,b=(size[0]*s+size[2]*c)/2;return [x-a,z-b,x+a,z+b]},of=q=>cover(q.size,q.o.position.x,q.o.position.z,q.o.rotation.y)
  const meets=(a,b)=>a[0]<b[2]-.005&&a[2]>b[0]+.005&&a[1]<b[3]-.005&&a[3]>b[1]+.005
  const shell=[...p.obstacles];function walls(){p.obstacles.splice(0,p.obstacles.length,...shell,...items.filter(q=>!q.flat&&q.o.position.y<1.2&&q!==ghost).map(of));const l=items.find(q=>q.light&&q!==ghost);bulb.intensity=l?1.5:0;if(l)bulb.position.copy(l.o.position).add(v.set(0,l.light,0))}
  const save=()=>own&&keep(items.filter(q=>q!==ghost).map(q=>[q.kind,...[q.o.position.x,q.o.position.y,q.o.position.z,q.o.rotation.y].map(a=>Math.round(a*1000)/1000)]))
  // what stood on something that has been taken away stands on what is under it now
  function settle(){for(const q of [...items].sort((a,b)=>a.o.position.y-b.o.position.y)){const c=of(q);let y=0;for(const u of items)if(u!==q&&u!==ghost&&u.o.position.y+u.size[1]<=q.o.position.y+.01&&meets(c,of(u)))y=Math.max(y,u.o.position.y+u.size[1]);q.o.position.y=y}}
  let ghost=null,spot=null
  if(own&&hands.kind)ghost=add([hands.kind,0,0,0,0])
  walls()
  // where it would go: on the floor, or on something flat enough; not into anything, and not onto one's own feet
  function place(ray,cam){
    const l=items.filter(q=>q!==ghost).map(q=>q.o),h=ray.intersectObjects(l,true)[0];let y=0,on=null
    if(h){on=items.find(q=>{let o=h.object;while(o&&o!==q.o)o=o.parent;return !!o});n.copy(h.face.normal).transformDirection(h.object.matrixWorld);if(n.y<.8&&!on.flat)return null;y=on.o.position.y+on.size[1];v.copy(h.point)}
    else{if(ray.ray.direction.y>-.05)return null;v.copy(ray.ray.origin).addScaledVector(ray.ray.direction,-ray.ray.origin.y/ray.ray.direction.y)}
    const d=Math.hypot(v.x-cam.x,v.z-cam.z);if(d>4.2)return null
    const r=Math.round(Math.atan2(cam.x-v.x,cam.z-v.z)/(Math.PI/12))*Math.PI/12,s=ghost.size;let c=cover(s,0,0,r);const w=p.width/2-.02
    if(on&&!on.flat&&y>.05){const a=of(on);if(c[2]*2>a[2]-a[0]+.02||c[3]*2>a[3]-a[1]+.02)return null;v.x=T.MathUtils.clamp(v.x,a[0]+c[2],a[2]-c[2]);v.z=T.MathUtils.clamp(v.z,a[1]+c[3],a[3]-c[3])}
    const x=T.MathUtils.clamp(v.x,-w+c[2],w-c[2]),z=T.MathUtils.clamp(v.z,p.front+.95+c[3],p.back-.95-c[3]);c=cover(s,x,z,r)
    if(!ghost.flat&&y<.05&&c[0]<cam.x+.34&&c[2]>cam.x-.34&&c[1]<cam.z+.34&&c[3]>cam.z-.34)return null
    for(const q of items)if(q!==ghost&&meets(c,of(q))){const a=q.o.position.y,b=a+q.size[1];if(q.flat?ghost.flat&&Math.abs(a-y)<.02:y<b-.005&&y+s[1]>a+.005)return null}
    return {x,y,z,r}
  }
  const eye=new T.Vector3(),mine=o=>items.find(q=>{while(o&&o!==q.o)o=o.parent;return !!o})
  function hit(ray,only){
    eye.copy(ray.ray.origin)
    if(ghost){const s=place(ray,eye);if(!s)return null;if(only)return {};const g=ghost;g.o.scale.setScalar(1);g.o.position.set(s.x,s.y,s.z);g.o.rotation.set(0,s.r,0);g.o.visible=true;ghost=null;hands.kind=null;walls();save();return {tone:'laid'}}
    const h=ray.intersectObjects(items.map(q=>q.o),true)[0]
    // between the legs of a thing is still the thing
    const q=h?mine(h.object):items.map(q=>[q,ray.ray.intersectBox(new T.Box3().setFromObject(q.o),v)?.distanceTo(eye)??9]).sort((a,b)=>a[1]-b[1])[0]?.filter((a,i,l)=>l[1]<3)[0]
    if(!q||h?.distance>3)return null;if(h)n.copy(h.face.normal).transformDirection(h.object.matrixWorld)
    if(h&&q.seat&&n.y>.8&&h.point.y<q.o.position.y+q.seat+.03){if(only)return {};const {x,y,z}=q.o.position,a=q.o.rotation.y,s=Math.sin(a),c=Math.cos(a);return {tone:'sit',sit:{at:[x,y+1.16,z],to:[x+s*3,y+1.10,z+c*3],up:[x+s*.62,p.eyeHeight,z+c*.62]}}}
    if(!own)return null;if(only)return {}
    ghost=q;hands.kind=q.kind;settle();walls();save();return {tone:'take'}
  }
  // put down where one is looking, or else kept
  const drop=ray=>ray?hit(ray):null
  const ray=new T.Raycaster(),tick=(t,cam,moving)=>{if(!ghost||!cam)return
    // it is shown where it would stand; where it cannot, it stays in one's hands
    ray.set(cam.position,cam.getWorldDirection(v));spot=moving?null:place(ray,cam.position)
    if(spot){ghost.o.visible=true;ghost.o.scale.setScalar(1);ghost.o.position.set(spot.x,spot.y,spot.z);ghost.o.rotation.set(0,spot.r,0)}else carry(ghost.o,cam,moving,ghost.size)}
  tick.moving=true
  tick.gear={get held(){return ghost},hit,drop,lock:{open:true,skip(){}}}
  tick.state={items,get spot(){return spot}}
  return tick
}
