import * as T from 'three'
import {model} from './download.js'
import {objects,canvasMap} from './objects.js'
import {random} from './plan.js'
import {foilOf} from './craft.js'
import {missions} from './bedroomMissions.js'
import {pathfinder} from './bedroomSojourner.js'
import {mobile,maps} from './bedroomPlanets.js'
import {workshop as lamps} from './bedroomWorkshop.js'
import {BUS} from './childToys.js'
import {orbiterAlone} from './bedroomOrbiter.js'
// Two kits he had help with. The shapes are NASA's own (3D Resources, public); the paint is a boy's.
const Q=Math.PI/2
function boxUV(g,k){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),q=b>a&&b>c?[p.getX(i),p.getZ(i)]:a>c?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];u.set([q[0]*k,q[1]*k],2*i)}g.setAttribute('uv',new T.BufferAttribute(u,2))}
export async function apollo(own,drift,air){
  const kit=await model('bedroom/apollo.glb'),find=n=>kit.scene.getObjectByName(n),foil=foilOf()
  const paint={cecece:[0xd9d8d2,.42],ffffff:[0xefeee8,.38],'000000':[0x1b1b1d,.46],e7e7e7:[0xe6e4dc,.40],f1e6d5:[0xcfc3ac,.5],ece8e4:[0xe4e1d8,.42],bbbbbb:[0x9a9c9e,.36],e0e0e0:[0xbfc1c0,.40,.55],'8d8d8d':[0x77797b,.42,.6],'3d3d3d':[0x2b2c2f,.5],d7d7d7:[0xb9bab7,.36,.6],f8f8c5:[0xe9dfa6,.4]}
  const dress=(root,gold)=>root.traverse(o=>{if(!o.isMesh)return;const k=o.material.name.split('#')[1],map=o.material.map
    if(gold&&(k==='e3c045'||k==='d19926')){boxUV(o.geometry,k==='d19926'?5:3.4);o.material=new T.MeshStandardMaterial({name:'Kapton',color:k==='d19926'?0xb5652a:0xf0b552,metalness:1,roughness:.24,normalMap:foil,normalScale:new T.Vector2(1.1,1.1),envMapIntensity:1.3,side:T.DoubleSide})}
    else{const [c,r,m=0]=paint[k]||[0xffffff,.42];o.material=new T.MeshStandardMaterial({name:'Kit paint',color:c,map,roughness:r,metalness:m,side:T.DoubleSide})}
    o.castShadow=o.receiveShadow=true;o.material.shadowSide=T.DoubleSide})
  // the big one, on a turned stand by the window
  const v=new T.Group();v.name='Moon rocket';v.position.set(2.24,.8265,-6.165);own.add(v);const rocket=find('SaturnV');dress(rocket);rocket.scale.setScalar(.68);rocket.position.y=.036;rocket.rotation.y=.5;v.add(rocket)
  const b=objects(v,'Rocket stand');b.solid(new T.LatheGeometry([[0,0],[.088,0],[.092,.004],[.092,.012],[.084,.019],[.079,.021],[.076,.027],[0,.027]].map(q=>new T.Vector2(...q)),56),0x5a3826,[0,0,0],[0,0,0],'wood');b.cyl(0xb9b3a4,0,.031,0,.030,.034,.010,'steel');b.box(0xb98a45,-.0905,.010,0,.0016,.011,.046,.0005,'steel',[0,0,.12]);b.finish()
  const plate=new T.Mesh(new T.PlaneGeometry(.044,.0095),new T.MeshStandardMaterial({name:'Kit plate',roughness:.35,metalness:.7,map:canvasMap(256,56,(g,w,h)=>{g.fillStyle='#c79a52';g.fillRect(0,0,w,h);g.fillStyle='#2b1c0e';g.font='bold 30px Georgia, serif';g.textAlign='center';g.fillText('1  :  1 6 0',w/2,38)})}));plate.position.set(-.0917,.0101,0);plate.rotation.set(0,-Q,0);plate.name='Kit plate';v.add(plate)
  // the big ones took longer, and more than one pair of hands
  const big=await missions(own),tex=await maps(),planets=mobile(own,air,tex),rover=await pathfinder(own,air);planets.root.userData.own=true
  const light=lamps(own),bus=(await model('bedroom/toys/bus.glb')).scene;bus.name='Loose bus';bus.position.set(BUS.x,.0225,BUS.z);bus.rotation.y=BUS.yaw;bus.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});own.add(bus)
  {const g=new T.Group();g.name='Loose little orbiter';g.userData.audit='@little orbiter';g.position.set(1.181,.6305,.384);g.rotation.y=-.5;own.add(g);const b=objects(g,'Little stand');b.solid(new T.LatheGeometry([[0,0],[.030,0],[.031,.002],[.031,.006],[.028,.009],[.010,.0105],[0,.0106]].map(q=>new T.Vector2(...q)),44),0x2a211b,[0,0,0],[0,0,0],'polish');b.wire(0xb9bbb8,[[0,.010,0],[0,.030,.001],[0,.052,.006]],.0016,'chrome',14,8);b.finish();const o=orbiterAlone();o.scale.setScalar(.36);o.rotation.set(-1.18,0,0);o.position.set(0,.052,.082);o.updateMatrix();g.add(o)
    g.updateMatrixWorld(true);const box3=new T.Box3().setFromObject(o),c=box3.getCenter(new T.Vector3());g.worldToLocal(c);o.position.x-=c.x;o.position.z-=c.z;o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})}
  drift.add(bus,{mass:.2});drift.add(big.Viking,{mass:.25,kick:.8});const shade=rover.root.getObjectByName('Rolling contact'),free=drift.add(rover.root,{mass:.2})
  drift.others.push(planets.solids)
  return {rocket:v,...big,planets,rover,free,bus,light,tick(t){planets.tick(t);if(air.state.weight<.9)planets.meet(air.state.step,drift.dist);if(!free.awake)rover.tick();shade.visible=!free.awake},drift:drift.add(big.Eagle,{mass:.12,kick:1.1})}
}
