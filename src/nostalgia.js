import {breath} from './turns.js'
import * as T from 'three'
import {stock,place,V,developed,craft} from './craft.js'
import {buildShip,shipObstacles,SHIP} from './ship.js'
import {voyage,SCOPE} from './voyage.js'
import {weightless} from './weightless.js'
import {apollo} from './apollo.js'
import {refractingScope,PIVOT} from './bedroomOptics.js'
import * as places from './kitPlaces.js'
import {hands} from './hands.js'
import {workshop,control,string,track,small} from './boyThings.js'
import {wing,helmet,torch,button,badge} from './carried.js'
import {toyBox,tomorrow,clearSpace,BOX} from './packing.js'
import {tapes} from './tapes.js'
import {glowStars} from './glowStars.js'
import {nudges} from './nudge.js'
import {checklist} from './checklist.js'
import {visor} from './visor.js'
import {program} from './moonShip.js'
import {setDisplay} from './afterSchool.js'
import {objects,canvasMap} from './objects.js'
import {windows,lowUnits,tvUnit,local} from './bedroomPlan.js'
import {hems} from './bedroomDrapes.js'
const Q=Math.PI/2,{clamp,lerp,smoothstep}=T.MathUtils

export async function nostalgia(scene,p,{gear,air,gi,lamp}){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const thumb=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
  const mats=stock(),own=new T.Group(),litter=new T.Group();own.name='The last week of summer';litter.name='What has to be tidied';scene.add(own);own.add(litter)
  const flight=await voyage(scene,p,air),s=flight.s
  const drift=weightless(still,(e,level)=>{
    const soft=['plush','card'].includes(e.obj.userData.item?.tone)
    gear.sound?.('impact',level*(1-.84*s.hush),{at:e.p,radius:e.r,soft})
  })
  await drift.load();flight.attach(gi)
  const ship=buildShip(litter,mats,gear.part),hull=shipObstacles(),solid=p.obstacles
  solid.push(...hull);const before=solid.length;await breath();const shop=workshop(litter,mats,drift,p),work=solid.slice(before)
  await breath();const desk=control(litter);string(litter,desk.from,ship.world(.60,.80,-.60).toArray());track(own,mats);const kits=await apollo(own,drift,air);{const {marsCart,moonRocket,roverBoard}=places;for(const [[x,,z,a],w,d] of [[moonRocket,.955,.636],[marsCart,.822,.532],[roverBoard,.70,.74]]){const c=Math.abs(Math.cos(a)),q=Math.abs(Math.sin(a)),X=(w*c+d*q)/2,Z=(w*q+d*c)/2;solid.push([x-X,z-Z,x+X,z+Z])}}
  for(const [i,o] of ship.cushions.entries()){const e=drift.add(o,{mass:.35,fast:true,rise:.022});e.seat=i*2}const stars=glowStars(own),box=toyBox(own,mats,p);await breath();tomorrow(own,mats,p,gear);await breath()
  // a lamp off a workbench, clipped to the frame of the window
  const clip=new T.Group();clip.position.set(.05,1.235,-.79);ship.root.add(clip);{const b=objects(clip,'Clip lamp');b.box(0x23211f,0,.012,.004,.026,.05,.040,.004,'vinyl');b.wire(0xc9c4b6,[[0,.034,.0],[0,.085,.03],[-.005,.10,.085],[-.01,.070,.128]],.0052,'steel',30,8);b.at([-.012,.052,.142],[.62,0,0],1,()=>{b.solid(new T.LatheGeometry([[.012,.036],[.020,.030],[.046,-.020],[.0475,-.024],[.044,-.020],[.018,.027]].map(q=>new T.Vector2(...q)),40),0xc23a2c,[0,0,0],[0,0,0],'polish')});b.finish()}
  const bulb=new T.Mesh(new T.SphereGeometry(.019,20,14),new T.MeshStandardMaterial({name:'Clip bulb',color:0xe9e0cf,emissive:new T.Color(5,3.6,1.9),emissiveIntensity:0,roughness:.4}));bulb.position.set(-.014,.042,.150);bulb.userData.own=true;clip.add(bulb);clip.scale.setScalar(1.05)

  // ---- loose things. Those near the ship are the ones one sees
  small(litter,drift,mats,[
    ['disc',-1.32,.0298,-6.10,.5,[.142,4]],['disc',.10,.0230,-7.02,2,[.118,9]],['disc',.26,.0230,-8.30,1,[.044,2],{rise:.72}],['shard',-.05,.0230,-8.05,.7,0,{rise:1.1}],['shard',.42,.0230,-8.75,2.4,1,{rise:.75}],['shard',-1.05,.0230,-7.05,4,2],['shard',.05,.0230,-6.1,1.2,1],['shard',.62,.0230,-10.42,5,0,{rise:1.25}],
    ['roll',.34,.0230,-7.62,0,undefined,{rise:.95}],['pencil',-.20,.0225,-5.22,.9],['pencil',.52,.0225,-9.02,2.7,0xb5281f,{rise:1.02}],['pencil',.95,.0225,-10.15,.4,0xe3a637,{rise:1.32}],['pencil',-1.975,.7385,-9.55,1.5,0x2f6fae,{rise:.55}],
    ['crayon',.18,.0225,-8.58,1.9,0x2458a6,{rise:.88}],['crayon',-.12,.0225,-7.88,.3,0xb5281f,{rise:1.18}],['crayon',.60,.0225,-9.95,4.2,0xe0a013,{rise:1.12}],['crayon',.10,.0225,-10.70,2.2,0x3d8a52,{rise:1.4}],['crayon',-.80,.0225,-5.35,2.2,0x3d8a52],
    ['eraser',.70,.0225,-9.35,.7,undefined,{rise:.98}],['dart',.95,.0225,-8.42,.8,undefined,{rise:1.28,spin:.5,wander:.8}],['dart',-2.33,.738,-10.87,2.0,undefined,{rise:.8,spin:.5}],['marble',.82,.0225,-10.78,0,0x2f6fae,{rise:1.05}],['marble',.42,.0225,-10.02,0,0xb5281f,{rise:.85}],['cap',.86,.0225,-9.86,0,0x3d8a52,{rise:1.16}],['cap',.30,.0225,-8.92,0,0xf1ede2,{rise:.92}],
    ['brick',.05,.0225,-10.42,.8,0xc4281c,{rise:1.12}],['brick',.55,.0225,-8.18,2.8,0x2f6fae,{rise:1.33}],['cassette',2.06,.8265,-6.44,.4],['car',-2.02,.738,-10.86,1.9,0xc23a2c,{rise:.7}],
    // and by the bed, for whoever goes back to look
    ['crayon',.62,.0225,1.98,.6,0xb5281f],['pencil',.05,.0225,.62,1.4],['dart',.38,.0225,-.42,2.5,undefined,{rise:1.1,spin:.5}],['marble',-.35,.0225,1.28,0,0x3d8a52],['brick',.35,.0225,.78,1,0xe9b52a],['brick',.12,.0225,1.92,2.2,0x2f6fae],['car',.42,.0225,-1.52,1.2,0x2f6fae],['shard',.70,.0230,-3.05,.8,0],['shard',1.10,.0230,-3.25,3,1],['eraser',1.83,.7655,-1.80,.4],['cap',.75,.0225,-2.05,0,0xe2742a]
  ])
  // kitchen scissors and what is left of the foil, on the desk
  {const b=objects(litter,'Scissors');b.at([1.90,.7665,-2.98],2.35,1,()=>{for(const k of [-1,1]){b.solid(new T.ExtrudeGeometry(new T.Shape([[0,-.004],[.088,-.0012],[.090,.0010],[.004,.0062],[0,.006]].map(q=>new T.Vector2(...q))),{depth:.0016,bevelEnabled:false}),0xb9bbb8,[0,.003+.0012*k,0],[-Q,0,k*.14],'steel');b.solid(new T.TorusGeometry(.0155,.0036,8,30),0xe2742a,[-.040,.0055,-k*.0175],[Q,0,0],'vinyl');b.wire(0xe2742a,[[-.026,.0055,-k*.013],[-.012,.005,-k*.004],[.004,.004,0]],.0036,'vinyl',10,7)}b.cyl(0x8d8f8c,.004,.006,0,.0042,.0042,.003,'steel')});b.finish()}
  {const r=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(77),v=[];for(let i=0;i<26;i++){const a=r()*6.28,R=.02+.16*Math.sqrt(r()),x=1.94+R*Math.cos(a),z=-2.95+R*Math.sin(a)*.9,q=.003+.009*r(),t=r()*6,m=[0,2.1+r(),4.2+r()].map(o=>[x+q*Math.cos(t+o),.7668+.003*r(),z+q*Math.sin(t+o)]);v.push(...m[0],...m[2],...m[1])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(v.length/3*2).fill(0).map((_,i)=>i*.37%1),2));g.setAttribute('color',new T.Float32BufferAttribute(new Array(v.length).fill(1),3));g.computeVertexNormals();const o=new T.Mesh(g,mats('foil'));o.name='Foil snippets';o.receiveShadow=true;litter.add(o)}

  // Before one goes: what a pilot checks, as he has drawn it, on a flap of the same carton, by the ramp where one comes up
  const board=new T.Group();{const at=ship.world(1.02,0,.98);board.position.set(at.x,.0225,at.z);board.rotation.y=Math.atan2(.02-at.x,-5.3-at.z);board.name='Before liftoff';litter.add(board)
    const lean=-.20,c=craft(board,'Before liftoff',mats),w=.215,h=.60;c.panel([[-w,0],[w,.004],[w-.012,h],[-w+.018,h-.014]],place([0,0,0],[lean,0,0]),{tint:0xf2dfc0});c.panel([[-w+.05,0],[w-.06,0],[w-.08,h-.03],[-w+.07,h-.03]],place([0,0,-.245],[.215,Math.PI,0]),{tint:0xdcc3a0})
    const top=new T.Vector3(0,h-.012,0).applyAxisAngle(new T.Vector3(1,0,0),lean);c.tape([-.13,top.y,top.z+.006],[-.06,top.y+.004,top.z+.006],[0,1,0],.055);c.tape([.05,top.y+.002,top.z+.006],[.13,top.y+.002,top.z+.006],[0,1,0],.055);c.finish()}
  const rules=checklist(board,{matrix:place([0,.302,0],[-.20,0,.018]).multiply(place([0,0,.0052])),w:.355,h:.515,across:1,rows:['wing','bear','helmet','go'],words:{wing:'wing on',bear:'bear in',helmet:'helmet on',go:'GO!'},title:'BEFORE LIFTOFF',tape:[[-.46,.47,.6],[.46,.47,-.6],[-.45,-.48,-.7],[.46,-.47,.7]]})
  work.push([board.position.x-.20,board.position.z-.24,board.position.x+.20,board.position.z+.12]);solid.push(work.at(-1))
  const NEEDS=['wing','bear','helmet'],aboard=k=>items[k].where==='ship'&&items[k].move>=1,fit=()=>NEEDS.every(aboard)

  // ---- what can be carried
  const h=hands(scene,p,drift,flight),bearRoot=scene.getObjectByName('First birthday · threadbare pilot')
  const eye=ship.world(...ship.eye),out=ship.world(1.12,0,.24),shipM=ship.root.matrixWorld,inShip=(at,yaw,size=1)=>new T.Matrix4().multiplyMatrices(shipM,place(at,[0,yaw,0])).multiply(new T.Matrix4().makeScale(size/SHIP.s,size/SHIP.s,size/SHIP.s))
  const items={
    bear:h.item('bear',bearRoot,{hold:{at:[.27,-.47,-.62],rot:[.16,Math.PI-.75,.08],s:.84},lie:{y:0},tone:'plush',drop:'plush',float:{rise:.40},ship:inShip(ship.slots.bear.at,ship.slots.bear.yaw),shipRise:.05,box:box.slot(place([.12,.018,-.01],[0,Q,0],.93))}),
    helmet:h.item('helmet',helmet(litter,mats),{hold:{at:[.24,-.27,-.52],rot:[.12,.5,.05]},lie:{y:.001},tone:'foil',drop:'foil',float:{rise:.7},ship:inShip(ship.slots.helmet.at,0),shipRise:.10,box:box.slot(place([-.10,.045,.115],[0,.6,0]))}),
    wing:h.item('wing',wing(litter,mats),{hold:{at:[.12,-.26,-.62],rot:[.62,.35,-.12],s:.80},lie:{y:.004},tone:'card',drop:'card',float:{rise:.8},ship:inShip(ship.slots.wing.at,0,SHIP.s),shipRise:0,box:box.slot(place([-.335,.02,-.20],[0,0,Q]))}),
    torch:h.item('torch',torch(litter),{hold:{at:[.17,-.20,-.36],rot:[.05,.12,0]},lie:{y:0},tone:'plastic',drop:'plastic',float:{rise:.9},ship:inShip([-.49,.655-.034/SHIP.s,-.735],0),shipRise:0,box:box.slot(place([.02,.012,.205],[0,Q+.1,0]))})
  }
  ship.slots.caps.forEach(([x,z],i)=>{const m=new T.Matrix4().multiplyMatrices(shipM,ship.con).multiply(place([x,-z,.0035],[Q,0,0]))
    const [pos,c]=[[[-1.16,.0355,-5.71],0xf1ede2],[[-1.20,.0355,-5.745],0xe9b52a]][i];items['cap'+i]=h.item('cap'+i,button(litter,pos,c,i),{small:true,hold:{at:[.085,-.085,-.24],rot:[.7,.3,0]},tone:'plastic',drop:'plastic',float:{rise:1.0},ship:m,shipRise:0,box:box.slot(place([.05+.05*i,.013,-.09],[0,0,0]))})})
  // what has been fitted to the ship stays on it. Only the bear may be lifted out again
  for(const [k,e] of Object.entries(items))if(k!=='bear')e.fixed=()=>e.where==='ship'
  for(const e of Object.values(items))e.ship.decompose(new T.Vector3(),new T.Quaternion(),new T.Vector3())
  // a wing will not go into a carton unless it is folded
  {const w=items.wing.obj,flat=w.children.slice();const half=new T.Group();half.name='Folded wing';w.add(half);import('./craft.js').then(({craft,CARD})=>{const c=craft(half,'Folded wing',mats);c.panel([[0,0],[.42,.01],[.40,.42],[.02,.40]],place([0,CARD/2,.40],[-Q,0,0]));c.panel([[0,0],[.42,.01],[.36,.36],[.03,.38]],place([0,CARD*1.8,.40],[-Q,0,0]));c.finish();half.traverse(o=>o.userData.loose=true)});half.visible=false
    items.wing.onPut=k=>{const f=k==='box';half.visible=f;flat.forEach(o=>o.visible=!f)};items.wing.onTake=()=>{half.visible=false;flat.forEach(o=>o.visible=true)}}
  const bounds=new T.Box3(),near=(root,ray)=>{bounds.setFromObject(root);if(!ray.ray.intersectsBox(bounds))return null;return ray.intersectObject(root,true).find(q=>!/beam|visor/.test(q.object.name))||null}
  h.places.push(
    {hit(ray){if(!litter.visible)return null;const q=near(ship.root,ray);return q&&q.distance<4.2&&{d:q.distance+.05,to:e=>({key:'ship',m:e.ship,rise:e.shipRise})}}},
    {hit(ray){if(!box.open)return null;const q=near(box.root,ray);return q&&q.distance<3.2&&{d:q.distance,to:e=>({key:'box',m:e.box,rise:0})}}},
    {hit(ray,e){if(e!==items.bear)return null;const o=bedAt.intersect(ray.ray);return o&&{d:o,to:()=>({key:'home',m:items.bear.first})}}})
  items.bear.first=bearRoot.matrix.clone()
  const bedBox=new T.Box3(new T.Vector3(-2.7,.2,-1.9),new T.Vector3(-1.15,.95,.0)),tmp=new T.Vector3(),bedAt={intersect(r){const q=r.intersectBox(bedBox,tmp);return q&&r.origin.distanceTo(q)<3.4?r.origin.distanceTo(q):0}}
  for(const [x,,z,a,w,y,d] of lowUnits)h.tops.push({y:y+.0015,x0:x-d/2,x1:x+d/2,z0:z-w/2,z1:z+w/2})
  h.tops.push({y:.7655,x0:1.72,x1:2.55,z0:-3.3,z1:-1.4})

  // ---- the telescope
  const refractor=refractingScope(own),eyeAt=PIVOT.map((v,i)=>v-SCOPE.getComponent(i)*.506)
  const lens={f:.06,on:false,turn:0},mask=typeof document!=='undefined'&&document.createElement('div')
  if(mask){mask.id='scope';mask.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,#0000 0,#0000 38vmin,#0008 40.5vmin,#020202 42.5vmin)';const c=document.querySelector('canvas');c?c.after(mask):document.body.append(mask)}
  const tube=new T.Box3(new T.Vector3(1.50,1.02,-10.50),new T.Vector3(2.44,1.60,-10.33)),pivot=new T.PerspectiveCamera();pivot.position.set(3.05,1.62,-10.414);pivot.lookAt(3.05+SCOPE.x,1.62+SCOPE.y,-10.414);pivot.rotation.reorder('YXZ')
  const scope=()=>({tone:'focus',message:thumb?'左右推，對焦':'左右鍵對焦',sit:{at:eyeAt,to:eyeAt.map((v,i)=>v+SCOPE.getComponent(i)*3),up:[1.18,p.eyeHeight,-10.36],
    ride(dt,side){lens.turn=side;return 0},
    view(e,cam,dt){lens.on=e>.985;if(!lens.on){lens.turn=0;return 0}
      const was=lens.f;lens.f=clamp(lens.f+lens.turn*dt*.17,0,1);if(Math.floor(was*26)!==Math.floor(lens.f*26))gear.sound?.('focus')
      cam.position.copy(pivot.position);cam.rotation.set(pivot.rotation.x+.0016*Math.sin(now*1.1),pivot.rotation.y+.0019*Math.sin(now*.83+1),0,'YXZ');return 5.9}}})
  // ---- the machine on the desk
  const sky=program(flight.u.earthTex.value.image),pc=gear.displays.Desktop
  gear.onDesk=()=>{const first=!pc.state.draw;pc.state.draw=sky.draw;sky.on=true;sky.t=now;return {tone:'key',message:first?(thumb?'左右推，轉向':'左右鍵轉向'):'',sit:{at:[1.42,1.06,-2.47],to:[2.12,1.125,-2.505],up:[.92,p.eyeHeight,-2.62],ride(dt,side){sky.turn=side;return 0},view(e){if(e<.02)sky.turn=0;return 0}}}}

  // ---- two recordings
  let film=null,inDeck='launch',loose=null,last=null,spare=null
  const corner=gear.displays.Loft
  const label=text=>canvasMap(512,96,(g,w,h)=>{g.fillStyle='#f1ead6';g.fillRect(0,0,w,h);g.fillStyle='#b5281f';g.fillRect(0,0,w,9);g.fillStyle='#26304f';g.font='bold 50px "Bradley Hand","Comic Sans MS",cursive';g.fillText(text,20,66)})
  const titles={launch:label('LIFTOFF   6/20'),landing:label('LANDING   7/7')}
  {loose=new T.Group();loose.name='Spare tape';loose.position.set(2.05,.8265,-14.006);loose.rotation.y=-1.42;own.add(loose);const b=objects(loose,'Tape');b.box(0x1b1a1b,0,.0125,0,.188,.025,.104,.002,'vinyl');b.box(0x2c2a2b,0,.0252,.004,.150,.0006,.070,0,'polish');for(const x of [-.046,.046])b.cyl(0xe9e6de,x,.0256,.004,.013,.013,.0006,'vinyl',undefined,24);b.finish()
    spare=new T.Mesh(new T.PlaneGeometry(.150,.020),new T.MeshStandardMaterial({name:'Tape label',map:titles.landing,roughness:.7}));spare.position.set(0,.0125,.0523);spare.name='Tape label';loose.add(spare)}
  const swap=()=>{const was=inDeck;inDeck=was==='launch'?'landing':'launch';spare.material.map=titles[was];film.reels[inDeck].at=0;film.reels[inDeck].wind=.7;last.feed(film[inDeck])}

  // ---- one hand for all of it
  gear.extra.push(ray=>{   // the button first: it is small, and in front of everything else
    if(!litter.visible)return null;const q=near(ship.red,ray);if(!q||q.distance>1.5)return null
    return {d:q.distance-.06,action:{press(){press.t=0;if(s.phase==='home'&&!(fit()&&seated)){press.no=0;nudge.urge();return {tone:'locked5',message:''}}flight.start();return {tone:'lid',message:''}}}}
  },ray=>{   // and the bell, which is smaller still
    if(!litter.visible||h.held)return null;ship.bell.getWorldPosition(tmp);const d=tmp.distanceTo(ray.ray.origin);if(d>1.6||ray.ray.distanceToPoint(tmp)>.036)return null
    return {d:d-.07,action:{press(){press.b=0;flight.home();return {tone:'bell',message:''}}}}
  },ray=>h.hit(ray),ray=>{
    if(!litter.visible||h.held)return null;const q=near(ship.root,ray);if(!q||q.distance>3.4||q.distance<.9&&seated)return null
    return {d:q.distance,action:{press:()=>({tone:'sit',message:'',sit:{at:eye.toArray(),to:[2.74,1.20,-10.12],up:[out.x,p.eyeHeight,out.z],view(e){seated=e>.5;wearing=e;return 0}}})}}
  },ray=>{const q=near(box.root,ray);if(!q||q.distance>2.9||h.held)return null;return {d:q.distance+.01,action:{press(){box.toggle();return {tone:'flaps',message:''}}}}},
  ray=>{const q=ray.ray.intersectBox(tube,tmp);if(!q||h.held)return null;const d=ray.ray.origin.distanceTo(q);return d<2.6?{d,action:{press:scope}}:null},
  ray=>{if(!loose.visible)return null;const q=near(loose,ray);return q&&q.distance<2.8?{d:q.distance-.01,action:{press(){swap();return {tone:'insert',message:''}}}}:null})
  // what is in front of a door is not the door
  gear.before=(ray,far)=>gear.extra.some(f=>{const q=f(ray);return q&&q.d<far-.03})
  gear.extra.push(ray=>{if(h.held)return null;let best=null;for(const k of [kits.rover,kits.planets]){if(k===kits.rover&&kits.free.awake)continue;const q=near(k.root,ray);if(q&&q.distance<k.maxRange&&(!best||q.distance<best.d))best={d:q.distance,action:{press(){return {...k.press(q.object.userData.controlIndex),message:''}}}}}return best})
  // up there a finger is enough
  gear.extra.push(ray=>{if(h.held||s.weight>.3)return null;const q=drift.pick(ray.ray);return q&&!q.e.obj.userData.item?{d:q.d-.05,action:{press(){drift.push(q.e,ray.ray.direction.clone(),.9,ray.ray.at(q.d,new T.Vector3()));return {tone:'none',message:''}}}}:null})
  gear.speaks=true;Object.defineProperty(gear,'pace',{get:()=>s});gear.eyes=e=>{if(!lens.on&&lens.was)e.daze=0;lens.was=lens.on;if(lens.on){const f=lens.f;e.daze=clamp(smoothstep(f,.13,.40)*(1-smoothstep(f,.48,.70))+smoothstep(f,.80,1),0,1)*.95}}
  flight.on((what,n)=>{if(what==='pip'){gear.sound?.('pip');desk.lamp.material.emissiveIntensity=5}if(what==='ignite'){gear.sound?.('pips');if(film){film.reels.launch.at=14+3.0;film.reels.launch.wind=0}}
    if(what==='count'&&film){film.reels.launch.at=9.2;if(inDeck!=='launch')swap();film.reels.launch.at=9.2;film.reels.launch.wind=0;corner.feed(film.launch)}
    if(what==='return'&&film&&last){if(inDeck==='launch')swap();film.reels.landing.at=0;film.reels.landing.wind=0;corner.feed(null)}})

  // the helmet, from inside it
  const head=visor(own,mats('foil'));ship.list.x0=ship.list.root.position.x
  // strips of paper tied to the guard of the fan
  const strips=[]
  function ribbons(){
    const head=scene.getObjectByName('Fan · head'),cols=[0xe9574a,0xf1ede2,0x5aa0d8,0xf0c22b,0xf1ede2,0xe9574a,0x7cc08a]
    cols.forEach((c,i)=>{const g=new T.PlaneGeometry(1,1,1,14),m=new T.Mesh(g,new T.MeshStandardMaterial({name:'Paper strip',color:c,side:T.DoubleSide,roughness:.8}));m.name='Paper strip';m.receiveShadow=true;m.frustumCulled=false;m.userData.loose=true;head.add(m);const a=-.95+i*.32+Math.PI*.5;strips.push({g,x:.19*Math.cos(a),y:.19*Math.sin(a),l:.21+.05*((i*7)%3),i})})
  }
  function flutter(t){
    const pw=air.state.power;for(const q of strips){const P=q.g.attributes.position;let y=q.y,z=.196,x=q.x;const w=.006;for(let j=0;j<=14;j++){const v=j/14,wave=Math.sin(t*17+q.i*1.9-v*7)*pw,up=clamp(pw*1.25,0,1);P.setXYZ(2*j,x-w,y,z);P.setXYZ(2*j+1,x+w,y,z);const a=lerp(-Q*.98,.16*wave-.22*(1-up)*(1+v),up)*(1-s.weight*0),d=q.l/14;y+=Math.sin(a)*d;z+=Math.cos(a)*d+.0002;x+=.10*d*Math.sin(t*11+q.i*2.3-v*5)*pw}P.needsUpdate=true;q.g.computeVertexNormals()}
  }
  function attach(renderer){
    gl=renderer;growth()
    // he has pulled up the blind to see out, and pushed the curtains out of the way
    const [z0,z1,,top]=windows[3],lift=(o,test,k)=>{const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(test(x,y,z))P.setY(i,k(y,z))}P.needsUpdate=true;o.geometry.computeBoundingSphere()}
    const y0=top-.055;scene.traverse(o=>{if(o.name==='blind')lift(o,(x,y,z)=>z>z0-.02&&z<z1+.02&&y<y0,y=>y0-(y0-y)*.17);if(/^Venetian blinds/.test(o.name)){lift(o,(x,y,z)=>x>2.585&&x<2.675&&z>z0&&z<z1&&y<y0&&y>top-1.2,(y,z)=>z>z1-.13?y-.10:y0-(y0-y)*.17)
      const P=o.geometry.attributes.position;for(const e of [-1,1]){const q=hems(3,e);for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(Math.abs(x-2.46)<.03&&Math.abs(y-q.head)<.06&&(z-q.end)*-e>.045&&(z-q.end)*-e<q.width+.12)P.setZ(i,q.end+(z-q.end)*.50)}}P.needsUpdate=true}
      if(/^Voile 3 /.test(o.name))o.userData.squeeze?.(.50)})
    clearSpace(scene,[1.86,2.72,.835,1.36,-14.50,-13.24]);ribbons()
    // the last set: it stands on its recorder
    const deck=gear.part('RecordDeck'),set=gear.part('Loft');for(const o of [deck,set]){o.rotation.y=-1.30;own.add(o)}deck.position.set(2.27,.8215,-13.70);deck.updateMatrixWorld(true);const hgt=new T.Box3().setFromObject(deck).max.y;set.position.set(2.275,hgt+.001,-13.70);last=setDisplay(set,gear.spec.Loft.glass,'Loft');deck.userData.audit='@deck';set.userData.audit='@set';for(const o of [deck,set])o.traverse(m=>m.userData.loose=true)
    if(renderer){film=tapes(renderer);last.feed(film.launch);last.state.channel=0}
    const tag=new T.Group();bearRoot.add(tag);badge(tag);{const cloth=scene.getObjectByName('Ship fittings fabric')?.material;bearRoot.traverse(o=>{if(cloth&&/^(Badge|Mended) fabric$/.test(o.name))o.material=cloth})}tag.traverse(o=>o.userData.loose=true)
    scene.updateMatrixWorld(true);if(renderer)drift.survey(renderer,scene,above)
  }

  // how tall he was. There is a mark for every summer, further along each time
  function growth(){
    const ray=new T.Raycaster();ray.layers.enableAll();[[-3.98,-1,[['88',.80],['89',.87],['90',.935]]],[-7.53,1,[['91',.99],['92',1.04],['93',1.085]]],[-11.31,-1,[['94',1.125],['95',1.165],['96',1.21]]]].forEach(([z,k,marks],n)=>{
      const lo=marks[0][1]-.05,hi=marks.at(-1)[1]+.06,H=hi-lo,map=canvasMap(384,Math.round(384*H/.22),(g,w,h)=>{const r=(q=>()=>(q=(q*16807)%2147483647)/2147483647)(n*77+5);for(const [t,y] of marks){const Y=h-(y-lo)/H*h;for(let i=0;i<4;i++){g.strokeStyle=['#2b2622','#3a3f58'][n%2];g.globalAlpha=.60;g.lineWidth=3+r()*3;g.beginPath();g.moveTo(40+r()*14,Y+(r()-.5)*5);g.lineTo(w-150+r()*20,Y+(r()-.5)*5);g.stroke()}g.globalAlpha=.92;g.fillStyle='#211d1b';g.font='italic bold 52px "Bradley Hand","Segoe Script","Comic Sans MS",cursive';g.fillText('’'+t,w-128,Y+15+(r()-.5)*6)}})
      const o=new T.Mesh(new T.PlaneGeometry(.22,H),new T.MeshStandardMaterial({name:'Pencil on paper',map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));o.position.set(k*1.8478,lo+H/2+.0225,z+.03);o.rotation.y=-k*Q;o.name='Loose pencil marks';o.receiveShadow=true;o.userData.loose=true;own.add(o)})
  }
  const hint={t:0,n:0,had:false},done={t:0,n:0,s:0,seen:0,unseen:0}
  // The way out waits until he has been put away for the winter: in the box, shut, taped. Flying is not asked for.
  const carton={x:BOX.at[0],y:.45,z:BOX.at[2]}
  const stir=()=>{box.stir();gear.sound?.('stir',1,carton)}
  const lock={sound:null,open:false,skip(){lock.open=true},tried(){nudge.urge();if(box.open&&!box.list.done('bear'))stir()}},nudge=nudges(scene,{amp:.6})
  // before the flight they ask one after the other, as the list has it
  const next=k=>NEEDS.find(q=>!aboard(q))===k&&s.phase==='home'&&!lock.open&&h.held!==items[k]
  nudge.add(rules.sheet,{near:4.2,soft:.6,when:()=>s.phase==='home'&&!fit()&&!lock.open});for(const k of ['wing','helmet'])nudge.add(items[k].obj,{near:3.6,soft:.8,when:()=>next(k)})
  nudge.add(bearRoot,{near:3,door:true,soft:.7,when:()=>!lock.open&&s.weight>=1&&h.held!==items.bear&&items.bear.where!=='box'})
  nudge.add(box.root,{near:3.4,door:true,soft:.5,when:()=>!lock.open&&s.weight>=1&&!box.list.done('bear')})
  // where one looks if it can lie there, and if not, down in front of one
  const down=new T.Raycaster();Object.defineProperty(gear,'held',{get:()=>!!h.held});gear.drop=ray=>{if(!h.held)return null;let a=h.hit(ray);if(!a)for(const y of [-.9,-1.6,-3]){const d=ray.ray.direction;down.set(ray.ray.origin,new T.Vector3(d.x,y*Math.max(.3,Math.hypot(d.x,d.z)),d.z).normalize());if(a=h.hit(down))break}return a?a.action.press():null}
  gear.lock=lock
  let now=0,previous=null,seated=false,wearing=0,tidy=false;const press={t:9,b:9,no:9},fwd=new T.Vector3(),spot=lamp?.root.children.find(o=>o.isSpotLight),desk0=spot&&{p:spot.position.clone(),t:spot.target.position.clone(),parent:spot.parent};let clipped=false
  const seen=(cam,x,y,z,r=1.2)=>{tmp.set(x,y,z).project(cam);return tmp.z<1&&Math.abs(tmp.x)<r&&Math.abs(tmp.y)<r}
  function tick(t,cam){
    now=t;const dt=previous===null?0:clamp(t-previous,0,.08);previous=t
    flight.tick(t,cam);s.dark=s.glow>.02?(s.dark||0)+dt:0;stars.glow=s.glow*(.70+.30*Math.exp(-s.dark/16));if(drift.tick(t,dt,s.weight,s.shake,cam)&&(s.raw>.02||s.sunlight>.02&&s.phase==='return'))s.redraw=true
    shop.washed.tick(t,dt,s.weight);if(s.weight<.3&&shop.block){const i=solid.indexOf(shop.block);if(i>=0)solid.splice(i,1);shop.block=null}
    p.adrift=1-s.weight;air.state.weight=s.weight;kits.tick(t);kits.light.level=s.mains
    h.tick(t,dt,cam);if(box.tick(dt))s.moved=true;flutter(t)
    // the bell gives a little light of its own; when it is time it asks for a finger
    press.b+=dt;ship.pearl.position.z=-.0016*Math.exp(-(((press.b-.06)/.07)**2));{const up=s.phase==='space'&&!s.called,ask=up?smoothstep(s.t,20,22):0,on=Math.sin(t*4.4)>0?1:0;if(ask&&on&&!s.wink&&(s.winks=(s.winks||0)+1)%5===1)gear.sound?.('wink');s.wink=ask?on:0;const want=up?lerp(1.2,.25+8.5*on,ask):s.called&&s.phase!=='evening'?3.2*Math.exp(-press.b*.5):.42;s.lamp=T.MathUtils.damp(s.lamp??.42,want,ask?16:5,dt);ship.glow.material.emissiveIntensity=s.lamp;ship.halo.material.color.setRGB(1,.50,.17).multiplyScalar(.095*s.lamp*(s.phase==='space'||s.phase==='lift'?1:.35));ship.halo.scale.setScalar(.42+.30*ask)
      // and the red one, once all is aboard: so does it
      s.go=T.MathUtils.damp(s.go||0,s.phase==='home'&&fit()?(Math.sin(t*4.4)>0?1:.12):0,14,dt);ship.ready.material.color.setRGB(1,.16,.06).multiplyScalar(.62*s.go)}
    // pressed too soon: it goes down, and the list gives a shake
    press.no+=dt;ship.list.root.position.x=ship.list.x0+(press.no<.6?.006*Math.sin(press.no*46)*Math.exp(-press.no*6):0)
    // the lists
    {const in_=(k,w)=>items[k].where===w&&items[k].move>=1;for(const k of NEEDS){ship.list.mark(k,in_(k,'ship'));if(s.phase==='home')rules.mark(k,in_(k,'ship'))}if(s.flown)rules.mark('go',true);if(litter.visible&&rules.tick(dt)&&!ship.list.busy)gear.sound?.('mark');box.list.mark('bear',in_('bear','box'));if(litter.visible&&ship.list.tick(dt))gear.sound?.('mark');if(box.list.tick(dt))gear.sound?.('mark')}
    // back again: something by the door moves, once, and once more for whoever has him in hand
    if(s.phase==='evening'&&!tidy&&!box.list.done('bear')){hint.t+=dt;const has=h.held===items.bear;if(hint.n===0&&hint.t>1.2||has&&!hint.had||hint.n<4&&hint.t>16){hint.n++;hint.t=0;hint.had||=has;stir()}}
    // he is in: it is shut, and taped, and behind one's back there is somebody at work
    if((s.phase==='evening'||s.phase==='home')&&!tidy&&box.list.done('bear')){done.t+=dt;if(!done.n&&done.t>.9){done.n=1;if(box.open&&!h.held){box.toggle();gear.sound?.('flaps',1,carton)}}}
    press.t+=dt;ship.lid.position.y=-.0085*Math.exp(-(((press.t-.07)/.06)**2));ship.hand.rotation.z=lerp(-2.35,2.25,s.dash)+.03*Math.sin(t*31)*s.shake
    desk.lamp.material.emissiveIntensity*=Math.exp(-dt*7)
    const cabin=s.phase==='count'?smoothstep(s.t,.3,1):s.phase==='lift'||s.phase==='space'?1:s.phase==='return'?1-smoothstep(s.t,7,9):0
    bulb.material.emissiveIntensity=cabin;items.torch.obj.userData.light(items.torch.where==='ship'?cabin:items.torch.where==='hand'?.8*(1-.6*s.sunlight):0)
    if(spot&&cam){const want=cabin>.02&&cam.position.z<-6.5;if(want!==clipped){clipped=want;if(want){own.add(spot,spot.target);ship.root.updateMatrixWorld();clip.localToWorld(spot.position.set(-.014,.030,.156));ship.root.localToWorld(spot.target.position.set(.02,.50,-.05));spot.target.updateMatrixWorld()}else{desk0.parent.add(spot,spot.target);spot.position.copy(desk0.p);spot.target.position.copy(desk0.t);spot.target.updateMatrixWorld()}spot.shadow.needsUpdate=true}if(clipped)spot.intensity=1.7*cabin}
    if(!lock.open&&!box.list.done('bear'))done.n=done.t=0
    if(cam){
      nudge(t,cam)
      // the whole house shakes, and one with it
      if(s.shake>.001){const k=s.shake*(seated?.0042:.0030);cam.position.x+=k*Math.sin(t*53)*Math.sin(t*7.1);cam.position.y+=k*Math.sin(t*61+1)*(.6+.4*Math.sin(t*9.7));cam.rotation.z=k*.9*Math.sin(t*47)}else if(!lens.on&&Math.abs(cam.rotation.z)<.03)cam.rotation.z=still?0:.016*(1-s.weight)*Math.sin(t*.37)
      const hat=items.helmet,wear=seated&&hat.where==='ship';hat.obj.visible=!wear&&hat.gone!==true;if(!seated)wearing=0;head.tick(cam,wear?smoothstep(wearing,.5,1):0,dt,.25+.75*Math.max(s.sunlight,.5*s.mains,.35*s.earthlight))
      if(film){const zz=cam.position.z,look=cam.getWorldDirection(fwd),r=s.phase==='lift'||s.phase==='space'
        const b=(r&&zz>-10&&zz<3),near=zz<-7.2&&zz>-15;if(near||b)film.show(near?inDeck:'launch',dt);if(near&&b&&inDeck!=='launch')film.show('launch',dt)
        const dead=r&&s.t>7||s.phase==='return'&&s.t<2.6;last.screen.emissiveIntensity=T.MathUtils.damp(last.screen.emissiveIntensity,dead&&s.phase!=='space'?0:1.2,3,dt)}
      if(mask)mask.style.opacity=lens.on?1:0;s.moonlit=lens.on?smoothstep(lens.f,.30,.66):0;flight.u.wisp.value=lens.on?1-smoothstep(lens.f,.25,.6):0
      // Somebody will put everything away, but not at once. Whoever turns round now sees the ship as it always stood
      // there. Nothing says that this was the last time. It is when one looks away and then looks again that it is gone.
      if(!lock.open&&box.closed&&box.list.done('bear'))lock.open=true
      if(!tidy&&s.weight>=1&&box.closed&&box.list.done('bear')){
        if(!box.seal.visible){box.seal.visible=true;gear.sound?.('seal',1,carton);done.s=0}
        done.s+=dt
        if(s.phase==='evening'&&done.s>.4&&beheld(cam))done.seen+=dt
        const away=done.seen>.35&&!inSight(cam)&&Math.hypot(cam.position.x-SHIP.at[0],cam.position.z-SHIP.at[2])>1.9
        done.unseen=away?done.unseen+dt:0
        if(done.unseen>.12){clean(cam);gear.sound?.('packed',1,{x:-.95,y:.4,z:-9.2})}
      }else done.unseen=0
    }
    // what the carton was made of shows only to whoever comes back to it
    if(tidy&&cam&&!box.holed.visible&&(inSight(cam),!view.intersectsBox(boxBounds))){box.whole.visible=false;box.holed.visible=true;s.moved=true}
    if(s.moved){s.moved=false;if(sunLight&&s.sunlight>.01)sunLight.shadow.needsUpdate=true}
    if(s.redraw&&(s.k=(s.k||0)+1)%3===0){s.redraw=false;if(sunLight)sunLight.shadow.needsUpdate=true}
  }
  let sunLight,gl=null
  function above(o){for(;o;o=o.parent)if(o===head.root||o===kits.planets.root)return true;return false}
  // is any of the ship in the picture?
  // Include the whole model, even when the near plane cuts through its bounds.
  const shipBounds=new T.Box3().setFromObject(ship.root).expandByScalar(.12)
  const view=new T.Frustum(),clipMatrix=new T.Matrix4()
  const shipProps=Object.values(items),propBounds=new T.Box3()
  function inSight(cam){
    cam.updateMatrixWorld()
    view.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    if(view.intersectsBox(shipBounds))return true
    // Separate props such as the wing can extend beyond the cardboard hull.
    for(const item of shipProps){
      if(item.where==='ship'&&view.intersectsBox(propBounds.setFromObject(item.obj)))return true
    }
    return false
  }
  // looked at, not only at the edge of the eye
  function beheld(cam){
    tmp.set(SHIP.at[0],.62,SHIP.at[2]).project(cam)
    return tmp.z<1&&Math.abs(tmp.x)<.82&&Math.abs(tmp.y)<.9&&litter.visible
  }
  const boxBounds=new T.Box3().setFromObject(box.root).expandByScalar(.05)
  function clean(cam){
    tidy=true;try{localStorage.dreamLast='1'}catch{}
    const side=new T.Vector3(Math.cos(BOX.yaw),0,-Math.sin(BOX.yaw))
    for(const [k,e] of Object.entries(items)){if(e===h.held||e.where==='box')continue;if(k==='bear'){if(e.where==='ship'||e.where==='air'){e.goal=e.first;drift.settle(e.drift,e.first);e.obj.matrix.copy(e.first);e.first.decompose(e.obj.position,e.obj.quaternion,e.obj.scale);e.where='home'}}else if(e.where!=='down'||e.obj.position.z>-11.3){e.obj.visible=false;e.gone=true;e.fixed=()=>true}}
    if(h.held&&h.held!==items.bear){/* keep it */const o=h.held.obj;own.attach(o)}for(const e of Object.values(items))if(!e.gone&&e.obj.parent===litter)own.attach(e.obj)
    litter.visible=false;for(const o of [...hull,...work]){const i=solid.indexOf(o);if(i>=0)solid.splice(i,1)}
    s.moved=true;for(const e of drift.list){let o=e.obj;while(o&&o!==litter)o=o.parent;if(o)e.held=true}if(gl)drift.survey(gl,scene,above)
  }
  // one is small here, and looks up under the lintel: the head of the opening was papered, and lit. It is dark wood, as a door's is
  {const m=new T.Mesh(new T.PlaneGeometry(p.doorWidth+.004,.246),new T.MeshBasicMaterial({name:'Dark of the door head',color:0x0b0503,fog:false}));m.name='Over the way out';m.rotation.x=Q;m.position.set(0,p.threshold+p.doorHeight-.0012,p.front-.126);m.raycast=()=>{};own.add(m)}
  own.traverse(o=>o.userData.loose=true);await developed()
  return {tick,attach,ready:()=>film?.ready(),sky(above,sun){sunLight=sun;flight.lights(sun)},flight,dispose(){head.dispose();mask?.remove();film?.dispose();flight.dispose()},live:{hint,rules,board,head,fit,ship,flight,ray:new T.Raycaster(),items,hands:h,box,drift,lens,sky,gear,get film(){return film},get tidy(){return tidy},get last(){return last},get inDeck(){return inDeck},kits,shop,poke:e=>drift.push(e,new T.Vector3(0,0,-1),.6),litter}}
}
