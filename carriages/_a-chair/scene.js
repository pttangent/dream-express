import * as T from 'three'
import {Plan} from '../../src/plan.js'
import {nudges} from '../../src/nudge.js'
// The smallest carriage there can be, to copy from. It is not coupled on: ?study&carriage=a-chair leads into it.
// How to make one of your own out of it is told step by step in docs/new-carriage.md.
//
// What happened here: a chair stood by the window for years. Somebody has pulled it out and not put it back.
// Everything else follows from that. The floor has gone pale in the sun, but not where the chair stood.
const PLACE=[1.55,-5.5],NOW=[-.55,-3.9],SEAT=.42

// 1. The room, in metres. x to the right, y up, and the way out towards -z. The same numbers are drawn, walked into and baked.
// car: what carriage.json says
export function plan(id,car){
  const p=new Plan(id,{
    width:car.width,height:car.height,front:4-car.length,back:4,doorHeight:2.4,doorWidth:1.38,
    camera:{eye:[-.2,1.55,3.2],target:[.1,1.2,-6],fov:58},eyeHeight:1.55,
    sun:[1,.86,-.18],sunRGB:[5.4,4.6,3.6],sky:[.95,1.15,1.5],fog:.010,scatter:.010,exposure:1.1,baseline:.02,
    unbaked:true          // there is no light of its own yet. After `npm run bake a-chair` this line goes
  })
  p.material('wall',0xb9b7a6,'plaster',.82);p.material('white',0xdedbd0,'paint',.5)
  p.material('floor',0x9a7f5e,'wood',.62);p.material('door',0x8f9688,'paint',.48);p.material('light',0xffffff,'plain',.5,0,[5,5.4,6])
  p.floor('floor');p.ceiling('wall');p.block('wall',-2.9,2.9,3.11,3.45,-9.5,4.5,{detail:true,trace:false});p.rear('wall');p.end('wall','door','white',{light:'light'})
  p.side('wall',-1,-2.5,13,0,3.3)
  // the wall with the windows: under them, over them, and what is left between
  const holes=[[-6.4,-4.6],[-1.4,.4]],lo=.95,hi=2.35;p.side('wall',1,-2.5,13,0,lo);p.side('wall',1,-2.5,13,hi,3.3)
  let z=-9;for(const [a,b] of [...holes,[4,4]]){if(a>z)p.side('wall',1,(z+a)/2,a-z,lo,hi);z=b}
  for(const [a,b] of holes){p.trim('white',[2.27,lo-.02,(a+b)/2],[.16,.04,b-a+.12]);p.trim('white',[2.40,(lo+hi)/2,(a+b)/2],[.04,hi-lo,.05])}
  p.obstacles.push([NOW[0]-SEAT/2,NOW[1]-SEAT/2,NOW[0]+SEAT/2,NOW[1]+SEAT/2])
  return p.finish()
}

// 2. What stands in it, and what it answers to.
export function furnish(scene,p){
  const wood=new T.MeshStandardMaterial({color:0x5d4128,roughness:.55}),chair=new T.Group(),bar=(w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d).translate(x,y,z),wood);o.castShadow=o.receiveShadow=true;chair.add(o)}
  const h=SEAT/2-.02;bar(SEAT,.035,SEAT,0,.45,0);for(const x of [-h,h])for(const z of [-h,h])bar(.036,z>0?.94:.45,.036,x,z>0?.47:.225,z)
  for(const y of [.62,.78,.90])bar(SEAT-.04,.055,.018,0,y,h);chair.name='chair'
  // the cause first: where it stood the floor kept its colour, and four feet have pressed into it
  const kept=(w,d,x,z,dark)=>{const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x3a2412,transparent:true,opacity:dark,roughness:.6,depthWrite:false}));o.position.set(PLACE[0]+x,.003,PLACE[1]+z);o.receiveShadow=true;scene.add(o)}
  kept(SEAT+.02,SEAT+.02,0,0,.42);for(const x of [-h,h])for(const z of [-h,h])kept(.05,.05,x,z,.55)
  chair.position.set(NOW[0],0,NOW[1]);chair.rotation.y=.62;scene.add(chair)

  // 3. The door. It opens when things are as they were. No word says so: now and then a light goes over the chair (nudge.js)
  const lock={open:false,sound:null,skip(){at=1;put();lock.open=true},tried(){nudge.urge()}},nudge=nudges(scene,{amp:.6});nudge.add(chair,{near:3.4,door:true,when:()=>!lock.open})
  let at=0,going=false,was=0;const stood=p.obstacles.at(-1)
  function put(){const k=at*at*(3-2*at),x=NOW[0]+(PLACE[0]-NOW[0])*k,z=NOW[1]+(PLACE[1]-NOW[1])*k;chair.position.set(x,0,z);chair.rotation.y=.62*(1-k)
    stood.splice(0,4,x-SEAT/2,z-SEAT/2,x+SEAT/2,z+SEAT/2)}
  // called for every picture
  const tick=(t,cam,moving)=>{const dt=Math.min(.05,Math.max(0,t-was));was=t;if(going&&at<1){at=Math.min(1,at+dt/1.6);put();if(at===1)lock.open=true}if(cam)nudge(t,cam,moving)}
  tick.moving=true
  tick.gear={lock,
    // a finger, a mouse or the middle of the screen: what does this ray meet? With only, nothing may happen yet
    hit(ray,only){const q=ray.intersectObject(chair,true)[0];if(!q||q.distance>3.2||at>0)return null;if(only)return {};going=true;return {tone:'knock'}}}
  return tick
}
