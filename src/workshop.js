import * as T from 'three'
import {Plan} from './plan.js'
import {FURNITURE,piece,hands,carry} from './furniture.js'
import {carriages} from './carriages.js'
import shifts from '../maintenance/shifts.json'
// Where the carriages are made. Nothing in here is finished, and nothing has been lit.
const STOCK=[['chair',1.9,-1.0],['table',1.85,-2.0],['shelf',1.95,-3.05],['lamp',1.70,-2.0,.44],['plant',2.0,-3.95],['radio',1.95,-3.05,.72],['box',1.95,-4.75],['bed',1.85,-6.2],['rug',.45,-6.3],['duck',2.15,-2.02,.44]]
export function workshopPlan(id){
  const p=new Plan(id,{width:6,height:3.4,front:-8.5,back:4,doorHeight:2.2,doorWidth:1.3,camera:{eye:[.2,1.55,3.3],target:[-.3,1.1,-3],fov:62},eyeHeight:1.55,
    sun:[-1,.75,.25],sunRGB:[4.6,4.2,3.5],sky:[1.05,1.15,1.35],fog:.004,scatter:.006,exposure:1.1,baseline:.05,unbaked:true,prev:13,next:15})
  p.material('wall',0xa9a294,'plaster',.86);p.material('white',0xb9b4a6,'paint',.6);p.material('floor',0x8a8780,'concrete',.8);p.material('door',0xa88452,'wood',.6);p.material('bench',0x9a7446,'wood',.6);p.material('light',0xffffff,'plain',.5,0,[4,4.1,3.9])
  p.floor('floor');p.ceiling('wall');p.block('wall',-3.6,3.6,3.41,3.75,-9,4.5,{detail:true,trace:false});p.rear('wall');p.end('wall','door','white')
  p.side('wall',1,-2,13,0,3.6);const holes=[[-6.6,-4.9],[-3.9,-2.2],[-1.2,.5]],lo=1.35,hi=2.75;p.side('wall',-1,-2,13,0,lo);p.side('wall',-1,-2,13,hi,3.6)
  let z=-8.5;for(const [a,b] of [...holes,[4.2,4.2]]){if(a>z)p.side('wall',-1,(z+a)/2,a-z,lo,hi);z=b}
  for(const [a,b] of holes){p.trim('white',[-2.97,lo-.02,(a+b)/2],[.14,.04,b-a+.1]);for(const q of [a+.02,(a+b)/2,b-.02])p.trim('white',[-3.08,(lo+hi)/2,q],[.04,hi-lo,.04]);p.trim('white',[-3.08,(lo+hi)/2,(a+b)/2],[.04,.04,b-a])}
  for(const q of [1.8,-3,-7])p.trim('light',[.2,3.3,q],[.1,.05,1.3])
  // the long bench under the windows
  p.box('bench',[-2.45,.84,-2.6],[.9,.07,5.2]);for(const q of [-.2,-2.6,-5.0])p.box('bench',[-2.45,.40,q],[.8,.80,.09]);p.obstacles.push([-3,-5.25,-2.0,.05]);p.obstacles.push([1.5,-7.2,3,-.7]);p.obstacles.push([-3,1.0,-1.35,3.2])
  return p.finish()
}
const white=0xf3f2ee
function book(){
  const c=Object.assign(document.createElement('canvas'),{width:1024,height:704}),g=c.getContext('2d');g.fillStyle='#efe7d2';g.fillRect(0,0,1024,704);g.fillStyle='rgba(70,50,30,.16)';for(let i=0;i<26;i++)g.fillRect(512-26+i*2,0,2*(1-Math.abs(i-13)/13),704)
  g.strokeStyle='#9fb0b8';g.lineWidth=1.5;for(const x of [40,552])for(let y=112;y<670;y+=70){g.beginPath();g.moveTo(x,y);g.lineTo(x+432,y);g.stroke()}
  // whoever has coupled a carriage on to a line is in it, under the name they gave, or none
  const l=[...shifts,...carriages.filter(q=>!q.example&&q.line&&q.made).sort((a,b)=>a.made<b.made?-1:1).map(q=>[q.made,q.author||'一位乘客',q.did||'接上一節新的車廂'])].slice(-8)
  g.fillStyle='#26334d';l.forEach(([when,who,what],i)=>{const y=100+i*70;g.font='bold 27px "Courier New",monospace';g.fillText(when,44,y);g.font='bold 32px "KaiTi","DFKai-SB",serif';g.fillText(who,166,y,100);g.fillText(what,272,y,206)})
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function furnish(scene,p){
  const mat=(color,roughness=.7,more={})=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,...more}),bare=mat(white,.9),add=(g,m,x=0,y=0,z=0,to=scene)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o},box=(w,h,d)=>new T.BoxGeometry(w,h,d),wood=mat(0x9a7446),steel=mat(0x8d8f90,.4,{metalness:.6})
  // on the bench: the book, a tile, a duck nobody has painted, a ball to try the ground with
  const b=new T.Group();b.position.set(-2.42,.882,-1.15);b.rotation.y=Math.PI/2+.06;scene.add(b);add(box(.62,.018,.43),mat(0x3b4a42,.8),0,0,0,b);const pages=new T.PlaneGeometry(.58,.40,24,1).rotateX(-Math.PI/2),q=pages.attributes.position;for(let i=0;i<q.count;i++){const x=Math.abs(q.getX(i))/.29;q.setY(i,.012+.020*Math.sin(Math.PI*Math.min(1,x*1.05))*(1-x*.45))}pages.computeVertexNormals();add(pages,mat(0xffffff,.92,{map:book()}),0,0,0,b)
  const pen=add(new T.CapsuleGeometry(.0045,.13,4,10).rotateZ(Math.PI/2),mat(0x20232b,.35),.42,.004,.05,b);pen.rotation.y=.7
  for(let i=0;i<9;i++)add(box(.148,.012,.148),mat(0xe9efec,.18),-2.55+(i%3)*.166,.885,-2.18+(i/3|0)*.166);add(box(.148,.012,.148),mat(0xe9efec,.18),-2.12,.95,-2.72).rotation.set(1.25,.3,0)
  const duck=piece('duck',{dress:false,color:white});duck.position.set(-2.3,.876,-3.15);duck.scale.setScalar(1.5);duck.rotation.y=1.2;scene.add(duck);for(const o of [...duck.children]){const w=new T.LineSegments(new T.WireframeGeometry(o.geometry),new T.LineBasicMaterial({color:0x6d8fb0,transparent:true,opacity:.35}));o.add(w)}
  // half of an arcade: two columns and one and a half arches, white
  const arch=(x,to)=>{const s=new T.Shape();s.moveTo(-.95,2.0);s.lineTo(-.95,2.75);s.lineTo(to,2.75);s.lineTo(to,to<.5?1.98+Math.sqrt(.7*.7-to*to):2.0);if(to>=.5)s.lineTo(.7,2.0);const from=to<.5?Math.acos(to/.7):0;s.absarc(0,2.0,.7,from,Math.PI,false);s.lineTo(-.95,2.0);return new T.ExtrudeGeometry(s,{depth:.34,bevelEnabled:false,curveSegments:24})}
  const half=new T.Group();half.position.set(-2.88,0,2.95);half.rotation.y=Math.PI/2;half.scale.setScalar(.98);scene.add(half);add(arch(0,.18),bare,.95,0,0,half);add(box(.25,2.0,.34),bare,.125,1.0,.17,half);add(box(.42,.09,.46),bare,.125,.045,.17,half)
  // a slide that does not lead anywhere, on two trestles
  const way=new T.CatmullRomCurve3([[-1.5,2.35,-7.9],[-1.55,2.0,-7.2],[-1.0,1.45,-6.7],[-1.0,1.0,-6.0],[-1.7,.72,-5.75]].map(q=>new T.Vector3(...q)));add(new T.TubeGeometry(way,48,.30,28,false),mat(0xf0b91d,.35));for(const [x,y,z] of [[-1.5,1.98,-7.45],[-1.05,.86,-6.2]]){add(box(.9,.06,.08),wood,x,y-.30,z);for(const s of [-1,1])add(box(.05,y-.3,.05),wood,x+s*.38,(y-.3)/2,z)}p.obstacles.push([-2.1,-8.1,-.5,-5.5])
  // how high one's eyes are
  const post=new T.Group();post.position.set(1.12,0,-7.95);scene.add(post);add(box(.42,.04,.42),steel,0,.02,0,post);add(tube(.014,1.9),steel,0,.95,0,post);for(let i=1;i<=18;i++)add(box(i%5?.05:.10,.004,.004),mat(0x222222),0,i*.1,.016,post);add(box(.26,.012,.05),mat(0xc2402f),0,1.55,.02,post);p.obstacles.push([.92,-8.2,1.34,-7.7])
  // a row of things as they come, before anybody has given them a colour
  ;['chair','shelf','lamp','bed'].forEach((k,i)=>{const o=piece(k,{dress:false});o.position.set(2.55-(i===3?.0:0),0,[.4,1.15,1.9,3.0][i]);o.rotation.y=-Math.PI/2;scene.add(o)});p.obstacles.push([1.6,.1,3,3.5])
  const ball=add(new T.SphereGeometry(.12,28,20),mat(0xd8472f,.4),-.35,.12,-1.2),roll=new T.Vector3()
  // the stock: whatever one takes, there is another
  const stock=STOCK.map(([kind,x,z,y=0])=>{const o=piece(kind);o.position.set(x,y,z);o.rotation.y=kind==='rug'?Math.PI/2:-Math.PI/2;{const [w,h,d]=FURNITURE[kind].size;o.add(Object.assign(new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,h/2,0),new T.MeshBasicMaterial({visible:false}))))}scene.add(o);return {kind,o}})
  let held=null;const take=kind=>{hands.kind=kind;held=piece(kind);scene.add(held)};if(hands.kind)take(hands.kind)
  const v=new T.Vector3(),near=(ray,list,far=2.9)=>{const h=ray.intersectObjects(list,true)[0];return h&&h.distance<far?h:null}
  function drop(){if(!held)return null;scene.remove(held);held=null;hands.kind=null;return {tone:'laid'}}
  function hit(ray,only){
    const h=near(ray,[...stock.map(s=>s.o),ball]);if(!h)return null
    if(h.object===ball){if(only)return {};v.copy(ray.ray.direction).setY(0).normalize();roll.copy(v).multiplyScalar(2.4);return {tone:'ball'}}
    if(only)return {};const s=stock.find(s=>{let o=h.object;while(o&&o!==s.o)o=o.parent;return !!o});const same=held&&hands.kind===s.kind;drop();if(same)return {tone:'laid'};take(s.kind);return {tone:'take'}
  }
  let was=0;const tick=(t,cam,moving)=>{const dt=Math.min(.05,Math.max(0,t-was));was=t
    if(held&&cam)carry(held,cam,moving,FURNITURE[hands.kind].size)
    if(roll.lengthSq()>1e-4){const x=ball.position.x+roll.x*dt,z=ball.position.z+roll.z*dt,in_=p.obstacles.find(o=>x>o[0]-.12&&x<o[2]+.12&&z>o[1]-.12&&z<o[3]+.12);if(in_||Math.abs(x)>2.86)roll.x*=-.5;if(in_||z<p.front+.15||z>p.back-.15)roll.z*=-.5;if(!in_&&Math.abs(x)<=2.86&&z>=p.front+.15&&z<=p.back-.15){ball.position.x=x;ball.position.z=z}ball.rotation.z-=roll.x*dt/.12;ball.rotation.x+=roll.z*dt/.12;roll.multiplyScalar(Math.exp(-dt*.7))}}
  function tube(r,h){return new T.CylinderGeometry(r,r,h,16)}
  tick.moving=true
  tick.gear={get held(){return held},hit,drop,lock:{open:true,skip(){}}}
  tick.state={stock,ball}
  return tick
}
