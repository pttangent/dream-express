// the pop-ups on their own clock: an hour of wandering in seconds
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto('http://localhost:5177/preview.html');
console.log(await p.evaluate(async()=>{
 const T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('three')),{popups}=await import('/src/webcorePopups.js'),{webcorePlan}=await import('/src/webcorePlan.js'),pl=webcorePlan()
 const run=(sec,path)=>{const s=new T.Scene(),c=new T.PerspectiveCamera(),pp=popups(s,pl,false);let opens=0,closes=0,changes=0,clear=9,max=0,was=new Set(),shown=0,last=0
  const box=new T.Object3D(),M=new T.Matrix4(),P=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion()
  for(let t=0;t<sec;t+=1/60){const [x,z,yaw]=path(t);c.position.set(x,1.5,z);c.rotation.set(0,yaw,0);c.updateMatrixWorld();pp.tick(t,c,false)
   const now=new Set(pp.open.map(q=>q.slot));for(const q of now)if(!was.has(q))opens++;for(const q of was)if(!now.has(q))closes++;was=now;max=Math.max(max,now.size)
   const n=pp.open.reduce((a,q)=>a+q.shown,0);if(n!==shown){changes++;last=t}shown=n
   for(let i=0;i<pp.mesh.count;i++){pp.mesh.getMatrixAt(i,M);M.decompose(P,Q,S);if(P.y<0)continue;const dz=Math.max(0,Math.abs(P.z-z)-S.x/2),dx=Math.abs(P.x-x);clear=Math.min(clear,Math.hypot(dx,dz))}}
  return {opens,closes,changes,max,clearance:+clear.toFixed(2),lastChange:+last.toFixed(1),shown}}
 const pop=popups(new T.Scene(),pl,false)
 let seed=5;const R=()=>(seed=(seed*16807)%2147483647)/2147483647
 let px=0,pz=2,py=0,tx=0,tz=0,w=0
 const wander=t=>{if(t>w){w=t+2+R()*4;tx=(R()-.5)*4.6;tz=3-R()*17}const dx=tx-px,dz=tz-pz,d=Math.hypot(dx,dz);if(d>.05){px+=dx/d*2.2/60;pz+=dz/d*2.2/60;py=Math.atan2(-dx,-dz)}return[px,pz,py]}
 return JSON.stringify({slots:pop.slots.length,ways:pop.slots.map(s=>s.ways.length).join(''),
  standStill:run(60,()=>[-1,-3,Math.PI/2]),middle:run(60,()=>[0,-3,0]),stroll:run(10,t=>[-.4,3.3-t*1.8,0]),
  paceOnEdge:run(60,t=>[-.6,-3+.9*Math.sin(t*1.2),Math.cos(t*1.2)>0?Math.PI:0]),
  intoWall:run(20,t=>[Math.max(-2.4,-t*.4),-3,Math.PI/2]),wander:run(1200,wander)},null,1)}))
await b.close()
