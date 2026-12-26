import * as T from 'three'
import {Plan} from './plan.js'
import {THINGS,model,returned,bringBack} from './leftBehind.js'
import {nudges} from './nudge.js'
import {arrangement} from './furniture.js'
import {picture} from './download.js'
import {drawing,blank,carriageFile} from './drawings.js'
// Where things are kept that were left on the train. A plain room, and hardly furnished; nobody was meant to come here.
// There is a door for every carriage, no bigger than what one wants to put through it.
const ORDER=[0,1,3,2,4,5,6,7,9,8,10],SIZE=.48,Z0=-.92,FACE=-2.02,DEEP=.40,ROWS=[1.14,.60]      // as the train runs
const cell=i=>[ROWS[i/6|0],Z0-(i%6)*(SIZE+.05)-SIZE/2]

export function lostPropertyPlan(id){
  const p=new Plan(id,{width:5,height:2.75,front:-8,back:4,doorHeight:2.12,doorWidth:1.2,
    camera:{eye:[.9,1.55,3.3],target:[-.6,1.05,-1.6],fov:60},eyeHeight:1.55,
    sun:[1,.40,.22],sunRGB:[5.6,3.1,1.5],sky:[.9,.95,1.2],fog:.006,scatter:.008,exposure:1.12,baseline:.05,unbaked:true})
  p.material('wall',0xb8b096,'plaster',.86);p.material('dado',0x6f7f6b,'paint',.6);p.material('white',0xd8d2c0,'paint',.6);p.material('floor',0x7d7363,'vinyl',.55)
  p.material('door',0x76866f,'paint',.5);p.material('counter',0x7a5a38,'wood',.5);p.material('locker',0x5d7462,'paint',.42,.2);p.material('dark',0x23251f,'plain',.8)
  p.material('light',0xffffff,'plain',.5,0,[4.2,4.1,3.3])
  p.floor('floor');p.ceiling('wall');p.block('wall',-3.1,3.1,2.76,3.1,-8.5,4.5,{detail:true,trace:false});p.rear('wall');p.end('wall','door','white')
  p.side('wall',-1,-2,12,0,2.95);const holes=[[-7.1,-5.7],[.7,2.9]],lo=.95,hi=2.1;p.side('wall',1,-2,12,0,lo);p.side('wall',1,-2,12,hi,2.95)
  let z=-8;for(const [a,b] of [...holes,[4,4]]){if(a>z)p.side('wall',1,(z+a)/2,a-z,lo,hi);z=b}
  for(const [a,b] of holes){p.trim('white',[2.47,lo-.02,(a+b)/2],[.16,.04,b-a+.1]);p.trim('white',[2.6,(lo+hi)/2,(a+b)/2],[.04,hi-lo,.05])}
  p.trim('dado',[-2.49,.5,-2],[.02,1,12]);for(const z of [2.2,-1.6,-6.2]){p.trim('white',[0,2.70,z],[1.32,.07,.16]);p.trim('light',[0,2.655,z],[1.2,.03,.05])}
  // the counter, open at the right; the wall behind it, and the way into the office
  p.box('counter',[-.62,.98,.35],[3.76,.05,.62]);p.box('dado',[-.62,.48,.35],[3.70,.95,.52],{solid:true})
  for(const [a,b] of [[-2.5,.95],[2.05,2.5]])p.box('wall',[(a+b)/2,1.375,-4.62],[b-a,2.75,.12],{solid:true});p.box('wall',[1.5,2.42,-4.62],[1.1,.66,.12]);for(const x of [.95,2.05])p.trim('white',[x,1.05,-4.62],[.07,2.1,.17])
  // the doors: everything of them that does not move
  const x=(FACE-2.5)/2,w=-FACE<2.5?2.5+FACE:.4,end=Z0-6*(SIZE+.05)+.05;p.obstacles.push([-2.5,end-.05,FACE+.06,Z0+.05])
  const slab=(y0,y1,a,b,x0=-2.5)=>p.trim('locker',[(x0+FACE)/2,(y0+y1)/2,(a+b)/2],[FACE-x0,y1-y0,b-a])
  slab(.06,.60,end-.03,Z0+.03);slab(1.08,1.14,end-.03,Z0+.03);slab(1.62,1.70,end-.03,Z0+.03);for(let i=0;i<=6;i++){const c=Z0-i*(SIZE+.05)+.025;slab(.60,1.62,c-.027,c+.027)}
  for(let i=0;i<12;i++){const [y,c]=cell(i);p.trim('dark',[-2.485,y+SIZE/2,c],[.02,SIZE,SIZE])}
  p.trim('locker',[FACE-.012,ROWS[1]+SIZE/2,cell(11)[1]],[.02,SIZE-.01,SIZE-.01])
  // the office
  p.box('counter',[-1.6,.72,-6.65],[.75,.04,2.3]);for(const z of [-5.6,-7.7])p.box('dado',[-1.6,.35,z],[.7,.7,.05]);p.obstacles.push([-2.5,-7.85,-1.2,-5.45]);p.obstacles.push([.95,-7.5,1.75,-5.5])
  p.next=14                                      // there is one more room
  return p.finish()
}

export function lostProperty(scene,p){
  const paint=(color,roughness=.6,more={})=>new T.MeshStandardMaterial({color,roughness,...more}),glow=(color,k)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(k)})
  const add=(g,m,x,y,z,parent=scene)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o},box=(w,h,d)=>new T.BoxGeometry(w,h,d),tube=(r,h,n=20)=>new T.CylinderGeometry(r,r,h,n)
  let sound=()=>{},was=0,held=null,turned=0,yaw=null,bounces=0
  const steel=paint(0x64795f,.42,{metalness:.2}),v=new T.Vector3(),say=(name,k,at)=>sound(name,k,{x:at.x,y:at.y,z:at.z})

  // ---- the doors ----
  const label=n=>{const c=document.createElement('canvas');c.width=64;c.height=36;const g=c.getContext('2d');g.fillStyle='#e6dfc8';g.fillRect(0,0,64,36);g.fillStyle='#3a382f';g.font='600 25px monospace';g.textAlign='center';g.fillText(n,32,27);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
  const doors=ORDER.map((room,i)=>{
    const [y,z]=cell(i),hinge=new T.Group();hinge.position.set(FACE,y,z+SIZE/2-.006);scene.add(hinge)
    const leaf=add(box(.018,SIZE-.012,SIZE-.012),steel,0,SIZE/2,-SIZE/2+.006,hinge);add(box(.004,.036,.064),paint(0xffffff,.8,{map:label(String(i).padStart(2,'0'))}),.011,SIZE-.09,-SIZE/2,hinge);add(box(.022,.07,.014),paint(0xb9bab4,.3,{metalness:.8}),.018,SIZE/2,-SIZE+.06,hinge)
    for(let k=0;k<4;k++)add(box(.0194,.006,.16),paint(0x2c352c,.8),0,.07+k*.018,-SIZE/2,hinge)
    // what one sees of the carriage from in here
    const view=new T.Mesh(new T.PlaneGeometry(SIZE,SIZE).rotateY(Math.PI/2),glow(0xffffff,.0));view.position.set(-2.47,y+SIZE/2,z);scene.add(view)
    return {room,i,y,z,hinge,leaf,view,open:0,want:0,item:null,shut:0,seen:false}
  })
  async function look(q){if(q.seen)return;q.seen=true
    try{const i=await picture(q.room?'waiting-car/'+q.room+'.jpg':'waiting-car/train.jpg'),c=document.createElement('canvas');c.width=c.height=360;const s=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,360,360);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;q.view.material.map=t;q.view.material.color.setScalar(.9);q.view.material.needsUpdate=true}catch{q.seen=false}}

  // ---- what lies on the counter ----
  const back=returned(),things=THINGS.filter(q=>!back.has(q.room)).map(q=>{const o=model(q),i=THINGS.indexOf(q),at=new T.Vector3(-2.25+i*.325,1.007,.35+(i%2?.09:-.08));o.position.copy(at);o.rotation.y=q.ball?0:Math.sin(i*5.3)*.7;scene.add(o);return {...q,o,at,turn:o.rotation.y,where:'counter'}}),ball=things.find(q=>q.ball)
  // under every small thing something larger to touch
  for(const q of things){const b=new T.Box3().setFromObject(q.o).getSize(v.clone()),h=new T.Mesh(box(Math.max(.15,b.x),Math.max(.09,b.y),Math.max(.16,b.z)).translate(0,.045,0),new T.MeshBasicMaterial());h.visible=false;h.userData.reach=true;q.o.add(h);q.reach=h}

  // ---- the rest of it ----
  const cream=paint(0xcfc7ad,.6),black=paint(0x1d1d1c,.45),wood=paint(0x6d4c2f,.6)
  const fan=new T.Group();fan.position.set(.92,1.005,.42);scene.add(fan);add(tube(.075,.02),cream,0,.01,0,fan);add(tube(.011,.20),cream,0,.11,0,fan);const blades=new T.Group();blades.position.set(0,.24,.05);fan.add(blades);for(let k=0;k<3;k++){const o=add(box(.045,.09,.004),paint(0x7f9a92,.4),0,0,0,blades);o.geometry.translate(0,.055,0);o.rotation.set(0,.3,k*2.094)}add(new T.TorusGeometry(.12,.003,6,36),cream,0,.24,.05,fan);add(new T.SphereGeometry(.034,16,12),cream,0,.24,.0,fan)
  const cup=new T.LatheGeometry([[.022,0],[.03,.01],[.034,.06],[.031,.06],[.028,.012],[0,.012]].map(q=>new T.Vector2(...q)),24);add(cup,paint(0xe4e0d4,.3,{side:T.DoubleSide}),1.12,1.007,.18);add(tube(.0305,.002),paint(0x5b3b1c,.15),1.12,1.050,.18)
  for(const [x,y,z,s,r] of [[-1.7,0,1.2,.42,.2],[-2.1,0,1.75,.36,-.1],[-1.72,.42,1.22,.33,.5],[2.1,0,-3.7,.4,.1]]){const o=add(box(s,s,s),paint(0xa98459,.95),x,y+s/2,z,scene);o.rotation.y=r;add(box(s*.4,s*.22,.002),paint(0xe9e2cf,.9),0,0,s/2+.002,o);if(!y)p.obstacles.push([x-s/2,z-s/2,x+s/2,z+s/2])}
  // a telephone with a dial, and nobody to ring
  const phone=new T.Group();phone.position.set(.42,1.005,.5);phone.rotation.y=-.35;scene.add(phone);const foot=add(new T.CylinderGeometry(.075,.115,.085,4,1).rotateY(Math.PI/4),black,0,.043,0,phone);foot.scale.set(1.15,1,.95);const dial=new T.Group();dial.position.set(0,.052,.078);dial.rotation.x=-.42;phone.add(dial);add(tube(.05,.008,32).rotateX(Math.PI/2),cream,0,0,0,dial);for(let k=0;k<10;k++){const a=.5+k*.5;add(tube(.0072,.003,12).rotateX(Math.PI/2),black,Math.cos(a)*.036,Math.sin(a)*.036,.0045,dial)}
  for(const x of [-1,1])add(box(.022,.03,.05),black,x*.052,.098,-.01,phone);add(new T.CapsuleGeometry(.014,.14,6,14).rotateZ(Math.PI/2),black,0,.126,-.01,phone);for(const x of [-1,1])add(tube(.027,.03),black,x*.092,.112,-.01,phone)
  // the yard outside, towards evening: rails, a train that is done for the day, poles
  const far=(g,c,x,y,z)=>{const o=add(g,new T.MeshStandardMaterial({color:c,roughness:.95}),x,y,z);o.castShadow=false;return o};far(box(60,.1,90),0x5b5348,33,-1.2,-3)
  for(const x of [6,7.1,11,12.1,16,17.1])far(box(.08,.12,90),0x8a7a6c,x,-1.08,-3);for(const [x,z,c] of [[11.55,-12,0x35584a],[11.55,8.6,0x35584a],[16.6,-4,0x7d5a45]]){far(box(2.8,1.5,19.6),c,x,.35,z);far(box(2.82,.75,19.6),0xc9b78e,x,1.45,z);far(box(2.6,.5,19.4),0x54564f,x,2.05,z);for(let k=0;k<11;k++)far(box(.06,.62,1.15),0x20262b,x-1.42,1.45,z-8.6+k*1.72)}
  for(const z of [-16,-4,8]){far(tube(.09,7),0x4c4a45,8.9,2.2,z);far(box(5,.08,.08),0x4c4a45,8.9,5.2,z)}
  // the office: a lamp, a mug, a bed one can fold, and something that is not finished
  const L=add(tube(.06,.02),black,-1.75,.75,-5.72);add(tube(.008,.34),black,0,.17,0,L);const shade=add(new T.CylinderGeometry(.035,.085,.09,24,1,true),paint(0x44584a,.4,{side:T.DoubleSide}),.09,.33,0,L);shade.rotation.z=.35;add(new T.SphereGeometry(.026,14,10),glow(0xffd9a0,5),.105,.30,0,L);const warm=new T.PointLight(0xffc98a,.9,1.62,1.6);warm.position.set(-1.6,1.0,-5.72);scene.add(warm)
  add(cup,paint(0x9d5a43,.4,{side:T.DoubleSide}),-1.42,.742,-5.95).scale.setScalar(1.3);add(tube(.039,.002),paint(0x2a1a10,.15),-1.42,.785,-5.95)
  const set=new T.Group();set.position.set(-1.78,.74,-6.5);set.rotation.y=Math.PI/2-.12;scene.add(set);add(box(.40,.36,.10),cream,0,.21,.12,set);add(box(.34,.30,.26),cream,0,.20,-.05,set);add(box(.22,.03,.2),cream,0,.015,.05,set);add(box(.44,.022,.15),cream,0,.012,.36,set);add(box(.41,.008,.12),paint(0xb9b196,.8),0,.026,.36,set);const mouse=add(box(.055,.022,.09),cream,.32,.012,.36,set)
  // ten drawings on the wall, and one on the desk with a pencil beside it
  ORDER.slice(1).forEach((id,i)=>{const o=add(new T.PlaneGeometry(.34,.24).rotateY(Math.PI/2),paint(0xffffff,.95,{map:drawing(id)}),-2.484,1.90-(i/5|0)*.33+(i%2)*.02,-5.35-(i%5)*.42-(i*7%3)*.02);o.rotation.x=(i*13%7-3)*.012;add(box(.004,.012,.012),paint(0xb23a2c),0,.11,0,o)})
  const sheet=add(new T.PlaneGeometry(.44,.31).rotateX(-Math.PI/2),paint(0xffffff,.95,{map:blank()}),-1.55,.7425,-7.35);sheet.rotation.y=Math.PI/2+.07;const pencil=add(new T.CylinderGeometry(.0038,.0038,.15,6).rotateZ(Math.PI/2),paint(0xd9a02c,.5),-1.36,.746,-7.22);pencil.rotation.y=1.1;add(new T.ConeGeometry(.0038,.016,6).rotateZ(-Math.PI/2),paint(0xd9b98a,.8),.083,0,0,pencil)
  const bed=new T.Group();bed.position.set(1.35,0,-6.5);scene.add(bed);add(box(.72,.05,1.85),paint(0x6a7a70,.95),0,.40,0,bed);add(box(.5,.09,.3),paint(0xd9d3c4,.95),0,.47,-.72,bed);add(box(.70,.07,.62),paint(0x7d4a3a,.98),0,.455,.55,bed);for(const x of [-.33,.33])for(const z of [-.85,0,.85])add(tube(.012,.4),paint(0x8a8d8b,.35,{metalness:.8}),x,.2,z,bed)
  // on the screen: a pool, as far as anybody got with it. No glass in the windows, no light to speak of, and the duck is still new
  const pool=new T.Scene(),eye=new T.PerspectiveCamera(58,4/3,.1,40),lens=new T.WebGLRenderTarget(320,240);pool.background=new T.Color(0x8e9296);pool.add(new T.HemisphereLight(0xffffff,0x8d9499,2.6))
  {const w=new T.MeshLambertMaterial({color:0xe8ebea}),a=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);pool.add(o);return o};for(const z of [-3,-6,-9]){a(box(.3,3,1.4),w,-2.6,1.5,z);a(box(.3,.8,3),w,-2.6,2.6,z+1);a(box(.3,.6,3),w,-2.6,.3,z+1)}a(box(.2,3,14),w,2.6,1.5,-5);a(box(5,3,.2),w,0,1.5,-12);a(box(5,.1,14),new T.MeshLambertMaterial({color:0x8fcfcb}),0,-.05,-5);const tiles=new T.GridHelper(14,56,0x9ab3b0,0xb6c6c3);tiles.position.set(0,.012,-5);pool.add(tiles)}
  const duck=new T.Group(),yellow=new T.MeshLambertMaterial({color:0xffcf1c});{const a=(r,x,y,z,m=yellow)=>{const o=new T.Mesh(new T.SphereGeometry(r,14,10),m);o.position.set(x,y,z);duck.add(o);return o};a(.30,0,.18,0).scale.set(1,.72,1.25);a(.18,0,.50,.20);a(.07,0,.47,.38,new T.MeshLambertMaterial({color:0xf0702a})).scale.set(1,.45,1.2)}duck.position.set(.35,0,-3.4);pool.add(duck)
  const screen=new T.Mesh(new T.PlaneGeometry(.31,.232),new T.MeshBasicMaterial({map:lens.texture,color:0xd8dcd8}));screen.position.set(0,.215,.172);set.add(screen)

  const nudge=nudges(scene,{amp:.6});if(things[0])nudge.add(things[0].o,{near:2.6,soft:.8,when:()=>!held&&things[0].where==='counter'})
  const near=(ray,list,far=2.7)=>{const h=ray.intersectObjects(list,true)[0];return h&&h.distance<far?h:null}
  const doorAt=ray=>{let best=null,least=2.7;for(const q of doors){const h=near(ray,[q.leaf]);if(h&&h.distance<least){best={q};least=h.distance}if(q.open>.5){const d=(FACE-.05-ray.ray.origin.x)/ray.ray.direction.x;ray.ray.at(d,v);if(d>0&&d<least&&Math.abs(v.z-q.z)<SIZE/2&&v.y>q.y&&v.y<q.y+SIZE){best={q,inside:true};least=d}}}return best}
  function move(q,open){q.want=open;if(open)look(q);say(open?'lid':'shut',.5,q.hinge.position)}
  function lay(q,at){q.o.position.copy(at);q.o.rotation.set(0,q.turn,0);q.o.visible=true}
  function put(it,q){it.where='door';q.item=it;held=null;lay(it,v.set(-2.24,q.y+.004,q.z));if(it.ball){it.fly=0;it.door=q;say('drop',.4,v)}else say('laid',.5,v)}
  function take(q){for(const k of doors)if(k.item===q)k.item=null;q.where='hand';q.fly=null;held=q;turned=0;yaw=null;return {tone:'take'}}
  function hit(ray,only){
    if(held){const d=doorAt(ray);if(!d||d.inside&&d.q.item)return null;if(only)return {};if(d.inside)put(held,d.q);else move(d.q,d.q.want?0:1);return {tone:'none'}}
    const free_=things.filter(q=>q.where==='counter'||q.where==='floor'||q.where==='door'&&doors.some(d=>d.item===q&&d.open>.5)&&q.o.visible&&q.fly==null)
    for(const q of free_)q.reach.visible=true;const h=near(ray,free_.map(q=>q.reach)),d=doorAt(ray);for(const q of free_)q.reach.visible=false
    if(h&&!(d&&!d.inside&&ray.ray.origin.distanceTo(d.q.hinge.position)<h.distance-.3)){if(only)return {};return take(free_.find(q=>q.reach===h.object))}
    if(!d&&near(ray,[sheet],1.9)&&arrangement().length)return only?{}:carriageFile()?{tone:'paper'}:null
    if(d){if(only)return {};if(d.inside&&free_.includes(d.q.item))return take(d.q.item);move(d.q,d.q.want?0:1);return {tone:'none'}}
    return null}
  function drop(ray){
    const it=held;if(!it)return null;const d=ray&&doorAt(ray);if(d?.inside&&!d.q.item){put(it,d.q);return {tone:'none'}}
    held=null;it.where='counter';lay(it,it.at);return {tone:'laid'}}

  // It has been brought back when the door is shut on it and nobody looks. What does not belong there stays where it is.
  function gone(q){const it=q.item;if(!it||it.room!==q.room)return;if(!it.ball){q.item=null;it.where='home';it.o.visible=false;bringBack(it.room);return}it.o.visible=false;bounces++;q.wait=1.5+Math.random()*1.4}
  function comes(q){const it=q.item,hard=bounces>=3;say('knock',hard?1:.45,v.set(FACE,q.y+.2,q.z));it.fly=null
    if(!hard){lay(it,v.set(-2.10,q.y+.004,q.z+.05));return}
    q.item=null;q.want=1;look(q);it.where='flying';it.o.visible=true;it.o.position.set(FACE,q.y+.10,q.z);it.vel=new T.Vector3(1.5+.2*Math.random(),1.1,.12)}
  const tick=(t,cam,moving)=>{const dt=Math.min(.05,Math.max(0,t-was));was=t
    for(const q of doors){const a=q.open;q.open+=T.MathUtils.clamp(q.want-q.open,-dt*2.6,dt*2.6);const k=q.open*q.open*(3-2*q.open);q.hinge.rotation.y=-k*1.95
      if(a>0&&q.open===0)q.shut=.5;if(q.shut>0&&!q.open&&(q.shut-=dt)<=0)gone(q);if(q.wait>0&&(q.wait-=dt)<=0)comes(q)}
    // thrown in, it hops away towards the back
    if(ball?.fly!=null){ball.fly=Math.min(1,ball.fly+dt/.9);const f=ball.fly;ball.o.position.set(-2.12-.28*f,ball.door.y+.004+.10*Math.abs(Math.sin(f*Math.PI*2.5))*(1-f),ball.door.z);ball.o.rotation.z=f*9;ball.o.scale.setScalar(1-.45*f);if(f===1){ball.o.visible=false;ball.fly=null;ball.o.scale.setScalar(1)}}
    if(ball?.where==='flying'){const o=ball.o.position,s=ball.vel;s.y-=9.8*dt;o.addScaledVector(s,dt);ball.o.rotation.z-=s.x*dt/.036
      if(o.y<0){o.y=0;if(s.y<-.5){say('ball',Math.min(1,-s.y/4),o);s.y*=-.52}else s.y=0;s.x*=.86;s.z*=.86}
      if(cam&&o.y<.02){const dx=cam.position.x-o.x,dz=cam.position.z-o.z,d=Math.hypot(dx,dz);if(d>.55){s.x+=dx/d*dt*1.5;s.z+=dz/d*dt*1.5}s.multiplyScalar(Math.exp(-dt*1.1));if(d<.6||s.length()<.05){ball.where='floor';ball.turn=0}}
      o.x=T.MathUtils.clamp(o.x,-1.95,2.3)}
    if(held&&cam){const w=cam.rotation.y;yaw??=w;turned+=(w-yaw)*2.2+dt*.25;yaw=w;held.o.visible=!moving;held.o.position.set(.13,-.15,-.42).applyQuaternion(cam.quaternion).add(cam.position);held.o.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(.75,turned,0)))}
    blades.rotation.z=t*9;fan.rotation.y=Math.sin(t*.35)*.5;duck.position.y=.015*Math.sin(t*1.3);duck.rotation.y=.5+.25*Math.sin(t*.31);eye.position.set(.25*Math.sin(t*.12),1.35,1.2);eye.lookAt(0,.8,-5)
    if(cam)nudge(t,cam,moving)}
  tick.moving=true
  tick.before=r=>{const old=r.getRenderTarget(),auto=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(lens);r.render(pool,eye);r.setRenderTarget(old);r.shadowMap.autoUpdate=auto}
  tick.dispose=()=>lens.dispose()
  tick.gear={speaks:true,listen:true,set sound(f){sound=f},get held(){return held},hit,drop,lock:{open:true,skip(){}}}
  tick.state={doors,things,get bounces(){return bounces}}
  return tick
}
