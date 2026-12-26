import * as T from 'three'
import {watched,VERT,FRAG} from './nudge.js'
// Asked for: the same light that now and then goes over one thing (nudge.js) goes over everything within reach that can
// be touched, all at once, and once more. The view is felt over point by point, a few points a frame, roughly first and
// then finely, with the same question a finger asks; what lies together is one thing.
const COLS=[22,48],PASS=1.35,TIMES=2,REACH=6.5
export function revealer(cam){
  const ray=new T.Raycaster(),eye=new T.PerspectiveCamera(),p=new T.Vector3(),b=new T.Box3(),size=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),look=new T.Vector3()
  const plain=new T.ShaderMaterial({name:'Glint',vertexShader:VERT,fragmentShader:FRAG,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,uniforms:{uMid:{value:new T.Vector3()},uWay:{value:new T.Vector3(1,0,0)},uTint:{value:new T.Vector3(1,.94,.80)},uAt:{value:-9},uReach:{value:1},uAmp:{value:.85},uOnly:{value:0}}})
  let job=null,lit=[]
  const out=q=>{for(const f of q.skins)f.removeFromParent();q.m.dispose()},clear=()=>{lit.forEach(out);lit=[]}
  function add(meshes,mid,reach,only=0){
    if(lit.length>23||lit.some(q=>q.mid.distanceTo(mid)<Math.max(.05,.5*Math.min(q.reach,reach))))return
    const m=plain.clone(),u=m.uniforms;u.uMid.value.copy(mid);u.uReach.value=Math.max(.03,reach);u.uOnly.value=only
    cam.matrixWorld.extractBasis(side,up,look);u.uWay.value.copy(side).multiplyScalar(.82).addScaledVector(up,.57).normalize()
    const skins=meshes.map(o=>{const f=new T.Mesh(o.geometry,m);f.name='glint';f.castShadow=f.receiveShadow=false;f.renderOrder=965;f.raycast=()=>{};f.userData.film=f.userData.excludeProbe=true;o.add(f);return f})
    lit.push({m,skins,mid:mid.clone(),reach,t:0})
  }
  // points stand as far apart one way as the other, whatever the shape of the screen
  function sweep(world,pass){const n=COLS[pass],a=cam.aspect,cols=Math.round(n*Math.sqrt(a/1.6)),rows=Math.round(cols/a);job={world,pass,i:0,cols,rows,found:[]}}
  function start(world){
    clear();eye.copy(cam);eye.updateMatrixWorld();sweep(world,0)
    // what the room itself draws attention to is known already
    for(const t of watched.get(world.scene)||[])for(const q of t.items){if(q.over||!q.when())continue;b.setFromObject(q.what);if(b.isEmpty())continue;b.getCenter(p);if(p.distanceTo(cam.position)>REACH)continue;const l=[];q.what.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.film)l.push(o)});add(l,p,b.getSize(size).length()*.5)}
  }
  function tick(dt,world){
    for(const q of lit){q.t+=dt;const k=q.t%PASS;q.m.uniforms.uAt.value=q.t>PASS*TIMES?-9:-1.6+3.2*k/PASS}
    if(!job&&lit.length&&lit.every(q=>q.t>PASS*TIMES))clear()
    if(!job)return;if(job.world!==world||!world.gear?.hit){job=null;clear();return}
    const {cols,rows,found}=job,end=performance.now()+9
    while(job.i<cols*rows&&performance.now()<end){const i=job.i++,x=i%cols,y=i/cols|0;ray.setFromCamera({x:(x+.5)/cols*2-1,y:1-(y+.5)/rows*2},eye);const h=world.gear.hit(ray,true);if(h)found.push([x,y,h])}
    if(job.i<cols*rows)return
    // neighbours that answer alike are one thing
    const at=new Map(found.map(f=>[f[0]+','+f[1],f])),same=(a,b)=>a===b||typeof a!=='object'||typeof b!=='object'||a?.tone!==undefined&&a.tone===b?.tone
    const heaps=[];for(const f of found){if(f.done)continue;f.done=true;const heap=[f];for(let k=0;k<heap.length;k++){const [x,y,h]=heap[k];for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1]]){const n=at.get(x+a+','+(y+c));if(n&&!n.done&&same(n[2],h)){n.done=true;heap.push(n)}}}heaps.push(heap)}
    const wide=2*Math.tan(eye.fov*Math.PI/360)/rows
    for(const heap of heaps.sort((a,b)=>b.length-a.length).slice(0,16)){const mx=heap.reduce((s,f)=>s+f[0],0)/heap.length,my=heap.reduce((s,f)=>s+f[1],0)/heap.length,f=heap.reduce((m,q)=>Math.hypot(q[0]-mx,q[1]-my)<Math.hypot(m[0]-mx,m[1]-my)?q:m)
      ray.setFromCamera({x:(f[0]+.5)/cols*2-1,y:1-(f[1]+.5)/rows*2},eye);let o=null;try{o=ray.intersectObjects(world.scene.children.filter(o=>o.visible&&!o.isPoints),true).find(q=>q.object.visible&&q.object.isMesh&&!q.object.isInstancedMesh&&!q.object.userData.film&&q.distance>.15&&[q.object.material].flat().every(m=>!m||m.visible))}catch{}
      if(!o||o.distance>REACH*1.6)continue;const r=Math.max(.05,(Math.max(...heap.map(q=>Math.hypot(q[0]-f[0],q[1]-f[1])))+.8)*wide*o.distance);add([o.object],o.point,r,r*1.35)}
    if(job.pass+1<COLS.length)sweep(world,job.pass+1);else job=null
  }
  return {start,tick,clear(){job=null;clear()},get count(){return lit.length}}
}
