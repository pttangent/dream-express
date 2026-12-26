import {sneaker,schoolBag,detail} from './toys.js'
import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {random} from './plan.js'
import {craft,place,wobbly,crayon,waxy,decal,CARD} from './craft.js'
import {PORT} from './ship.js'
import {firstChart} from './starChart.js'
import {checklist} from './checklist.js'
const Q=Math.PI/2
// By the far door it is already tomorrow: everything is clean, sharpened, and in line.
export const BOX={at:[-1.58,.0225,-13.62],yaw:1.0,w:.70,d:.50,h:.45}
export function toyBox(own,mats,p){
  const {w,d,h}=BOX,g=new T.Group();g.name='Toy box';g.position.set(...BOX.at);g.rotation.y=BOX.yaw;own.add(g)
  const c=craft(g,'Toy box',mats),b=objects(g,'Old toys'),R=(x,y=0,z=0)=>place([x,y,z],[0,Q,0]),L=(x,y=0,z=0)=>place([x,y,z],[0,-Q,0]),r=random(81),tint=0xf0dfc4
  const rect=(a,b,y0,y1)=>[[a,y0],[b,y0],[b,y1],[a,y1]]
  c.panel(rect(-w/2,w/2,0,h),place([0,0,d/2]),{tint});c.panel(rect(-w/2,w/2,0,h),place([0,0,-d/2],[0,Math.PI,0]),{tint});c.panel(rect(-d/2,d/2,0,h),L(-w/2),{tint});c.panel(rect(-w/2,w/2,-d/2,d/2),place([0,.005,0],[-Q,0,0]),{tint:0xdcc7a6})
  c.tape([0,.12,d/2+.004],[0,0,d/2+.004],[0,0,1],.05);c.tape([w/2-.11,h*.55,d/2+.0035],[w/2+.003,h*.56,d/2+.0035],[0,0,1],.05)
  // one side, twice: as it is, and as it turns out to have been
  const whole=new T.Group(),holed=new T.Group();g.add(whole,holed);holed.visible=false
  const a=craft(whole,'Toy box side',mats);a.panel(rect(-d/2,d/2,0,h),R(w/2),{tint});a.finish()
  const e=craft(holed,'Toy box side',mats);e.panel(rect(-d/2,d/2,0,h),R(w/2),{tint:0xffffff,holes:[wobbly(PORT.r*.92,PORT.seed).map(([x,y])=>[x+.012,y+.235])]});e.tape([w/2+.004,.10,.245],[w/2+.004,.103,.09],[1,0,0],.046);e.tape([w/2+.004,.36,-.245],[w/2+.004,.35,-.13],[1,0,0],.046);e.finish()
  decal(holed,canvasMap(512,512,(g,w,h)=>{crayon(g,Array.from({length:40},(_,i)=>{const a=i/39*6.4;return [256+196*Math.cos(a)*(1+.03*Math.sin(3*a)),256+196*Math.sin(a)]}),'#2458a6',17,4,3);for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;crayon(g,[[256+186*Math.cos(a)-5,256+186*Math.sin(a)],[256+186*Math.cos(a)+5,256+186*Math.sin(a)]],'#b5281f',15,4,i)}waxy(g,w,h,5,1)}),.355,.355,R(w/2+CARD/2+.0008,.235,-.012),'Box crayon')
  decal(g,canvasMap(768,384,(g,w,h)=>{g.globalAlpha=.78;g.fillStyle='#4c3524';g.font='bold 58px Arial, sans-serif';g.fillText('22 CU FT',36,80);g.fillRect(36,104,500,6);g.font='28px Arial, sans-serif';g.fillText('KEEP DRY     DO NOT DROP',36,152);g.globalAlpha=1;waxy(g,w,h,7,.7)}),.44,.22,place([-.06,.29,d/2+CARD/2+.0008]),'Box print')
  // what is in it already: from when he was four, and five, and seven
  const old=[0xc4281c,0xe9b52a,0x2f6fae,0x3d8a52]
  for(const [c,x,z] of [[0xc8261c,-.265,-.185],[0x2458b0,-.205,-.085]])b.bulb(c,[x,.063,z],.055,'vinyl')     // a red ball and a blue one, out of a ball pit once
  for(const [x,z,y,k,a] of [[.215,-.165,.032,0,.2],[.275,-.135,.032,1,.7],[.245,-.150,.082,2,.4],[-.285,.055,.032,3,.1],[-.255,.165,.032,0,.8],[-.29,.115,.082,1,.35]])b.box(old[k],x,y,z,.046,.046,.046,.004,'wood',[0,a,0])
  b.at([-.03,.008,-.19],.12,1,()=>{b.box(0x2f6fae,0,.040,0,.125,.035,.052,.006,'polish');b.cyl(0xc4281c,.028,.072,0,.022,.022,.070,'polish',[0,0,Q]);b.box(0xc4281c,-.040,.080,0,.036,.052,.050,.005,'polish');b.cyl(0xe9b52a,.052,.104,0,.009,.012,.026,'polish');for(const x of [-.042,0,.042])for(const s of [-1,1])b.cyl(0x26221f,x,.018,s*.029,.017,.017,.010,'vinyl',[Q,0,0])})
  for(let i=0;i<7;i++)b.cyl(old[i%4],.08+.006*Math.sin(i*3),.014+.0105*i,-.20,.030-.0026*i,.030-.0026*i,.010,'polish')
  b.finish();c.finish()
  const chart=new T.Mesh(new T.PlaneGeometry(.205,.262),new T.MeshStandardMaterial({name:'First chart',map:firstChart(),roughness:.85}));chart.rotation.set(-Q,0,.16);chart.position.set(.05,.0115,.045);chart.name='First chart';chart.receiveShadow=true;g.add(chart)
  // brown tape over the join, once it is shut for good
  const seal=new T.Group();g.add(seal);seal.visible=false;{const q=craft(seal,'Box seal',mats);q.tape([-w/2-.004,h+.0235,0],[w/2+.004,h+.0238,.004],[0,1,0],.052);q.finish()}
  // four flaps; the short ones go in first
  const flaps=[[w,d/2+.004,[0,h,d/2],0,.5],[w,d/2+.004,[0,h,-d/2],Math.PI,.62],[d,.215,[w/2,h,0],Q,0],[d,.215,[-w/2,h,0],-Q,.12]].map(([l,k,at,yaw,late],i)=>{
    const o=new T.Group(),f=new T.Group();f.name='Toy box flap';o.position.set(...at);o.position.y+=i<2?.007:0;o.rotation.y=yaw;g.add(o);o.add(f);const q=craft(f,'Toy box flap',mats);q.panel([[-l/2+.004,0],[l/2-.004,0],[l/2-.010-.006*r(),k-.004],[-l/2+.010,k]],place([0,0,0],[-Q,0,0]),{tint:0xf6e8cf});q.finish();return {f,late,droop:[3.98,3.80,4.05,3.88][i]}})
  // on the flap that hangs open towards the room: what is to be kept. All of it is in, but for one
  const list=checklist(flaps[0].f,{matrix:new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)).setPosition(-.01,-CARD/2-.0010,-.128),w:.46,h:.186,across:5,rows:['ball','bricks','truck','rings','bear'],done:['ball','bricks','truck','rings'],title:'KEEP',tape:[[-.40,.46,.1],[.39,.47,-.12]]})
  {const q=objects(g,'List crayon');q.at([.10,.0054,.47],.7,1,()=>{q.cyl(0xc4281c,0,0,0,.0052,.0052,.066,'paint',[0,0,Q],18);q.cyl(0x231a18,.004,0,0,.0054,.0054,.044,'paper',[0,0,Q],18);q.solid(new T.ConeGeometry(.0048,.011,18),0xc4281c,[-.0385,0,0],[0,0,Q],'paint')});q.finish()}
  let shut=0,goal=0,stir=9
  const pose=()=>{for(const [i,q] of flaps.entries()){const t=T.MathUtils.clamp((shut-q.late*.62)/.50,0,1),e=t*t*(3-2*t);q.f.rotation.x=(1-e)*(q.droop+(i===0?.20:.09)*Math.sin(stir*7+i)*Math.exp(-stir*1.5)*Math.min(1,stir*6))+.012*e}}
  // flat, at angle 0, a flap points into the box (-z of its own frame)
  pose();p.obstacles.push([-1.96,-14.02,-1.20,-13.22])
  g.updateMatrixWorld(true)
  return {root:g,whole,holed,chart,list,seal,stir(){stir=0},get open(){return goal===0},get closed(){return shut>=1},toggle(){goal=1-goal;if(!goal)seal.visible=false;return goal},tick(dt){if(stir<4){stir+=dt;pose();if(shut===goal)return true}if(shut===goal)return false;shut=T.MathUtils.clamp(shut+(goal?1:-1)*dt/1.9,0,1);pose();return true},
    slot(m){return new T.Matrix4().multiplyMatrices(g.matrixWorld,m)}}
}
export function tomorrow(own,mats,p,gear){
  const b=objects(own,'Ready for the morning'),r=random(33),top=.8265,f=.0225
  // a school bag that has never been anywhere
  b.at([1.66,f,-14.62],-.10,1,()=>{
    detail(.7,()=>schoolBag(b))
  })
  // shoes, side by side, toes to the door, laces tied
  for(const s of [-1,1])b.at([1.11+s*.058,f,-14.50],Math.PI+.02*s,1,()=>{
    detail(.7,()=>sneaker(b,{side:s}))
  })
  p.obstacles.push([1.44,-14.75,1.90,-14.45])
  // holiday work, done, with an elastic band round it
  b.at([2.24,top,-14.215],-1.50,1,()=>{let y=0;for(const [w,h,d,c,a] of [[.212,.012,.278,0x2f6fae,.01],[.212,.010,.278,0xe9b52a,-.015],[.206,.016,.270,0xb5281f,.012],[.200,.007,.258,0xf1ede2,0]]){b.box(0xf3ecd9,0,y+h/2,0,w-.006,h-.002,d-.006,0,'fabric',[0,a,0]);b.box(c,0,y+h-.001,0,w,.0016,d,.0006,'polish',[0,a,0]);b.box(c,0,y+.001,0,w,.0016,d,.0006,'polish',[0,a,0]);y+=h}
    for(const x of [-.105,.105])b.box(0xc58a5a,x*1.012,y/2,.02,.0012,y+.002,.006,0,'vinyl');b.box(0xc58a5a,0,y+.0008,.02,.2125,.001,.006,0,'vinyl')})
  // eight pencils, points all one way
  for(let i=0;i<8;i++)b.at([2.055,top,-14.36+.0135*i],0,1,()=>{const c=[0xe3a637,0xb5281f,0x2f6fae,0x3d8a52,0xe2742a,0x6d4a9a,0x2b2b30,0xe3a637][i];b.cyl(c,0,.0041,0,.0041,.0041,.162,'paint',[0,0,Q],6);b.solid(new T.ConeGeometry(.0041,.017,6),0xe6c49c,[-.0895,.0041,0],[0,0,Q]);b.solid(new T.ConeGeometry(.0013,.005,6),[0x2a2624,0xb5281f,0x2f6fae,0x3d8a52,0xe2742a,0x6d4a9a,0x2b2b30,0x2a2624][i],[-.0965,.0041,0],[0,0,Q])})
  b.box(0xd9b27a,2.055,top+.0015,-14.215,.205,.003,.026,.0006,'wood');b.box(0xe59a95,2.02,top+.007,-14.175,.046,.013,.019,.003,'vinyl')
  // the stars that have come down, on the sheet they were sold on
  b.box(0x232a4a,2.03,top+.0012,-13.225,.150,.0016,.200,.0006,'fabric',[0,.24,0])
  const five=(R,x,z,a)=>{const s=new T.Shape();for(let i=0;i<10;i++){const t=i*Math.PI/5,k=i%2?R*.45:R;i?s.lineTo(k*Math.cos(t),k*Math.sin(t)):s.moveTo(k*Math.cos(t),k*Math.sin(t))}s.closePath();b.solid(new T.ExtrudeGeometry(s,{depth:.0012,bevelEnabled:false}),0xdfe6b4,[x,top+.002,z],[-Q,0,a],'vinyl')}
  for(let i=0;i<9;i++)five(.010+.009*r(),2.03-.046+.046*(i%3)+.006*r(),-13.225-.058+.056*Math.floor(i/3)+.006*r(),r()*6)
  b.finish()
}
// Take away what stood here before: only whole pieces, only inside the space given
export function clearSpace(scene,[x0,x1,y0,y1,z0,z1]){
  const v=new T.Vector3(),inside=()=>v.x>x0&&v.x<x1&&v.y>y0&&v.y<y1&&v.z>z0&&v.z<z1,m=new T.Matrix4();let n=0
  scene.traverse(o=>{
    if(!o.isMesh||o.userData.loose)return;const g=o.geometry,pos=g.attributes.position
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);if(inside()){m.makeScale(0,0,0);o.setMatrixAt(i,m);n++}}o.instanceMatrix.needsUpdate=true;return}
    if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox.clone().applyMatrix4(o.matrixWorld);if(bb.max.x<x0||bb.min.x>x1||bb.max.y<y0||bb.min.y>y1||bb.max.z<z0||bb.min.z>z1)return
    if(['walnut','cherry','stain','oak','skyPaper','carpet','plaster','sill','frame','blind','cornice'].includes(o.name)||/^(Voile|Glazing|Cloud|Drifting|Joinery|Board)/.test(o.name)||/walnut|veneer|board/i.test(o.name))return
    const flags=new Uint8Array(pos.count);for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);flags[i]=inside()?1:0}
    const idx=g.index?.array;if(!idx)return;const keep=[];for(let i=0;i<idx.length;i+=3)if(!(flags[idx[i]]&&flags[idx[i+1]]&&flags[idx[i+2]]))keep.push(idx[i],idx[i+1],idx[i+2]);if(keep.length<idx.length){n+=(idx.length-keep.length)/3;g.setIndex(keep)}
  });return n
}
