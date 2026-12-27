import * as T from 'three'
import {TOYS} from './webcorePlan.js'
// The machine that gives an egg for a turn. What one sees behind the glass is what is in it: every turn takes one out, the others sink
// after it, and all that have come out stay in the room, until there are none left.
const FULL=70,R=.0275,YAW=1.2,HUES=[0xe86ab0,0x6ab4e8,0xf0cc4a,0x9a6ae0,0x6ad0a0,0xf09a6a]
export function eggs(scene,model,bodies,rnd){
  const [x0,z0]=TOYS.egg,c=Math.cos(YAW),s=Math.sin(YAW),at=(p,o)=>o.set(x0+c*p[0]+s*p[2],p[1],z0-s*p[0]+c*p[2])
  // those in the model stand still for ever: they go
  scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!/^static/.test(o.name)||!o.geometry.index||!/ (abs|candy)$/.test(o.name))return
    const P=o.geometry.attributes.position,ix=o.geometry.index,keep=[],inn=k=>{const X=P.getX(k)-x0,Z=P.getZ(k)-z0,y=P.getY(k);return y>.434&&y<.86&&Math.abs(c*X-s*Z)<.166&&Math.abs(s*X+c*Z)<.159}
    for(let i=0;i<ix.count;i+=3){const f=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(!f.every(inn))keep.push(...f)}if(keep.length<ix.count)o.geometry.setIndex(keep)})
  const u=(a,b)=>a+(b-a)*rnd(),heap=[];for(let i=0;i<5000&&heap.length<FULL;i++){const p=[u(-.133,.133),u(.468,.80),u(-.128,.128)];if(heap.every(q=>Math.hypot(p[0]-q.p[0],p[1]-q.p[1],p[2]-q.p[2])>.054))heap.push({p})}
  // each sinks as far as the others and the walls let it
  const sink=()=>{let most=0;for(const a of heap){const y=a.p[1];a.p[1]-=.004;for(const b of heap){if(a===b)continue;const d=[0,1,2].map(k=>a.p[k]-b.p[k]),l=Math.hypot(...d);if(l<.0558){const k=(.0558-l)/Math.max(l,1e-5);for(let j=0;j<3;j++){a.p[j]+=d[j]*k*.55;b.p[j]-=d[j]*k*.45}}}
    a.p[0]=Math.max(-.137,Math.min(.137,a.p[0]));a.p[2]=Math.max(-.130,Math.min(.130,a.p[2]));a.p[1]=Math.max(.464,a.p[1]);most=Math.max(most,Math.abs(a.p[1]-y))}return most}
  for(let i=0;i<70;i++)sink()
  const FREE=3,N=heap.length+FREE,parts=[],o=new T.Object3D(),v=new T.Vector3(),hue=new T.Color()
  model.updateMatrixWorld(true);model.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone(),clear=m.material.transparent;if(clear&&g.attributes.color){const a=g.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,1,1,1)}
    const q=new T.InstancedMesh(g,m.material,N);q.name='扭蛋';q.userData.loose=true;q.frustumCulled=false;q.castShadow=q.receiveShadow=true;q.renderOrder=m.renderOrder;if(clear)for(let i=0;i<N;i++)q.setColorAt(i,hue.set(HUES[i%HUES.length]).multiplyScalar(.95));parts.push(q);scene.add(q)})
  const set=(i,p,q)=>{o.position.copy(p);o.quaternion.copy(q);o.updateMatrix();for(const m of parts){m.setMatrixAt(i,o.matrix);m.instanceMatrix.needsUpdate=true}}
  const all=Array.from({length:N},(_,i)=>{const mesh=new T.Object3D(),free=i<FREE,b=bodies.add(mesh,{ball:.0285},'candy',{at:free?[x0+.30+.09*i,.03,z0-.12-.07*i]:[0,-5,0],turn:[u(0,6),u(0,6),u(0,6)],kg:.02});b.spring=.5;b.egg=i;b.off=!free;return b})
  heap.forEach((a,k)=>{a.i=k+FREE});let calm=0
  const lay=()=>{for(const a of heap)set(a.i,at(a.p,v),all[a.i].q)}
  lay();for(const b of all)if(!b.off)set(b.egg,b.p,b.q)
  return {all,get left(){return heap.length},
    // the lowest in the middle falls through; false when there is none
    turn(){if(!heap.length)return false;let k=0,least=9;heap.forEach((a,j)=>{const w=a.p[1]+.6*Math.hypot(a.p[0],a.p[2]);if(w<least){least=w;k=j}});const [a]=heap.splice(k,1),b=all[a.i],t=YAW+u(-.16,.16),f=u(.55,.95);calm=40
      b.off=false;b.p.set(x0+.205*s,.105,z0+.205*c);b.v.set(f*Math.sin(t),.1,f*Math.cos(t));b.w.set(6,0,-5);bodies.wake(b);return true},
    tick(){if(calm>0){calm--;sink();sink();lay()}for(const b of all)if(!b.off&&!b.asleep)set(b.egg,b.p,b.q)},
    show(){for(const b of all)if(!b.off)set(b.egg,b.p,b.q)}}
}
