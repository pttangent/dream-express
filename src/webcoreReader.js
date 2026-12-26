import * as T from 'three'
import {windows,frame} from './webcorePage.js'

// A page one taps grows out of the wall where it hangs, like a drawer. Tap it again,
// or walk on, and it goes back. It never leaves its place.
const SLOTS=6,STEP=1/15,N=4,OUT=.22
export const turn={L:Math.PI/2,R:-Math.PI/2,F:0,B:Math.PI}
export function reader(scene,p,pop,monitors,still){
  const m=windows(Array.from({length:SLOTS},()=>({at:[0,-9,0],size:[.001,.001,.001],page:'hands'})),'#dfe3ff')
  m.name='凸出來的頁面';m.castShadow=true;scene.add(m)
  const flat=[...p.windows.filter(w=>w.page&&!w.dead).map(w=>({page:w.page,at:w.center,yaw:turn[w.wall],w:w.w-.02,h:w.h-.02,out:OUT})),...monitors.filter(q=>!q.page.startsWith('game-')).map(q=>({...q,out:.13}))]
  const free=Array.from({length:SLOTS},(_,i)=>i),open=[],o=new T.Object3D(),plane=new T.Plane(),normal=new T.Vector3(),right=new T.Vector3(),q=new T.Vector3(),v=new T.Vector3(),rect=m.geometry.attributes.rect;let cam=null
  function put(s){
    const d=.02+s.f.out*s.room*(1-(1-s.k/N)**2),n=[Math.sin(s.f.yaw),Math.cos(s.f.yaw)]
    if(s.k)o.position.set(s.f.at[0]+n[0]*(d/2+.002),s.f.at[1],s.f.at[2]+n[1]*(d/2+.002));else o.position.set(0,-9,0)
    o.rotation.set(0,s.f.yaw,0);o.scale.set(s.f.w,s.f.h,d);o.updateMatrix();m.setMatrixAt(s.i,o.matrix);m.instanceMatrix.needsUpdate=true
  }
  function pick(ray){
    let best=null,dist=4.6;const list=[...flat,...open.map(s=>({of:s,...s.f,at:[s.f.at[0]+Math.sin(s.f.yaw)*s.f.out*s.room,s.f.at[1],s.f.at[2]+Math.cos(s.f.yaw)*s.f.out*s.room]}))]
    for(const s of pop.open)for(let i=0;i<s.shown;i++)list.push({page:s.pages[i],at:[s.slot.x-s.slot.s*(i+1)*pop.GAP,s.slot.y+s.up*(i+1)*pop.UP,s.slot.z+s.along*(i+1)*pop.ALONG],yaw:-s.slot.s*Math.PI/2,w:pop.W,h:pop.H,out:.16,from:s})
    for(const f of list){
      normal.set(Math.sin(f.yaw),0,Math.cos(f.yaw));if(ray.ray.direction.dot(normal)>-.05)continue
      plane.setFromNormalAndCoplanarPoint(normal,q.set(...f.at));if(!ray.ray.intersectPlane(plane,v))continue
      const d=v.distanceTo(ray.ray.origin);if(d>dist)continue
      right.set(Math.cos(f.yaw),0,-Math.sin(f.yaw));v.sub(q)
      if(Math.abs(v.dot(right))<f.w/2&&Math.abs(v.y)<f.h/2){best=f;dist=d}
    }
    return best
  }
  return {
    open,
    hit(ray,hover){
      const f=pick(ray);if(!f)return null;if(hover)return {tone:'key'};if(!cam)return null
      const was=f.of||open.find(s=>s.f.page===f.page);if(was){was.dir=was.dir<0?1:-1;return {tone:was.dir>0?'folderOpen':'folderClose'}}
      if(!free.length){open[0].dir=-1;return {tone:'key'}}
      // no further than leaves room to stand in front of it
      const gap=Math.abs((cam.position.x-f.at[0])*Math.sin(f.yaw)+(cam.position.z-f.at[2])*Math.cos(f.yaw)),s={f,i:free.shift(),k:0,dir:1,next:0,room:Math.max(.25,Math.min(1,(gap-.6)/f.out))}
      rect.setXYZW(s.i,...frame(f.page));rect.needsUpdate=true;open.push(s);return {tone:'folderOpen'}
    },
    tick(time,c){cam=c;for(const s of [...open]){
      if(Math.hypot(c.position.x-s.f.at[0],c.position.z-s.f.at[2])>4.2||s.f.from&&!pop.open.includes(s.f.from))s.dir=-1
      if(!s.dir||time<s.next)continue
      s.next=time+STEP;s.k=still?(s.dir>0?N:0):s.k+s.dir;if(s.k>=N){s.k=N;s.dir=0}if(s.k<=0){s.k=0;open.splice(open.indexOf(s),1);free.push(s.i)}put(s)
    }}
  }
}
