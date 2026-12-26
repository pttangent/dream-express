import * as T from 'three'
import {FRONT} from './webcorePlan.js'
import {AT,WIDE,HIGH,doorTexture} from './webcorePixel.js'
import {jump} from './webcoreStacks.js'
import {nudges} from './nudge.js'

// Before the way out a handful of windows has come up, one over the other, right in front of the door leaves. A click on one,
// wherever it is, and it is gone; behind the last of them the door gives. Whoever walks against them or tries the door
// sees them blink, as a window does that wants an answer first.
const MM=4.5,COMES=5.4,BEAT=.12,HOLD=.80
// from the door outwards: name, x, height of the middle
const UP=[['leave',-.30,1.98],['copy',.26,1.86],['memory',-.36,1.52],['dial',.30,1.38],['error',-.02,1.12]]
export function cascade(scene,p,still){
  const map=doorTexture()
  const face=new T.MeshStandardMaterial({name:'window before the door',map,color:new T.Color(.30,.30,.30),emissiveMap:map,emissive:new T.Color(.52,.51,.62),roughness:.5}),side=new T.MeshStandardMaterial({color:'#9a9db8',roughness:.5})
  const nudge=nudges(scene,{amp:.5}),wall=[-1.05,FRONT,1.05,FRONT+HOLD]
  let now=0,called=-9,sound=()=>{},blink=-9,near=false,gone=false
  const all=UP.map(([n,x,y],i)=>{
    const [a,b,w,h]=AT[n],g=new T.BoxGeometry(w*MM/1000,h*MM/1000,.012),u=g.attributes.uv,mat=face.clone()
    for(let k=0;k<u.count;k++)u.setXY(k,(a+u.getX(k)*w)/WIDE,(b+(1-u.getY(k))*h)/HIGH)
    const m=new T.Mesh(g,[side,side,side,side,mat,side]);m.name='門前的視窗';m.position.set(x,y,FRONT+.17+.05*i);m.visible=false;m.castShadow=true;m.userData.loose=m.userData.excludeProbe=true;scene.add(m)
    return {m,mat,shut:false,up:false,since:0,ask:nudge.add(m,{near:4,door:true,when:()=>m.visible})}
  })
  const left=()=>all.filter(q=>!q.shut),free=()=>{if(gone)return;gone=true;const i=p.obstacles.indexOf(wall);if(i>=0)p.obstacles.splice(i,1)}
  const under=ray=>ray.intersectObjects(all.filter(q=>q.m.visible).map(q=>q.m),false)[0],ask=()=>{blink=now;sound('alert');nudge.urge()}
  p.obstacles.push(wall)
  const it={
    all,set sound(f){sound=f},
    lock:{get open(){return gone},skip(){for(const q of all){q.shut=true;q.m.visible=false;q.ask.done()}free()},tried(){if(called<0)called=now;ask();return true}},
    // something hangs in front of the door
    before:(ray,d)=>{const h=under(ray);return !!h&&h.distance<d},
    hit(ray,hover){const h=under(ray);if(!h||h.distance>6)return null;if(hover)return {tone:'key'};const q=all.find(q=>q.m===h.object);q.shut=true;q.m.visible=false;q.ask.done();sound('shut',1,q.m.position);if(!left().length)free();return {tone:null}},
    tick(time,cam,transit){now=time;if(transit||gone)return;const {x,z}=cam.position
      if(called<0&&z<FRONT+COMES)called=time
      if(called<0)return
      all.forEach((q,i)=>{if(q.shut)return;if(!q.up&&time-called>i*BEAT){q.up=q.m.visible=true;q.since=time;sound('pop',1,q.m.position)}if(q.up)q.m.scale.setScalar(still?1:jump(time-q.since))
        const s=time-blink;q.mat.emissiveIntensity=s<.62&&!still&&Math.floor(s*7)%2===0?.42:1})
      const at=z<FRONT+HOLD+.24&&Math.abs(x)<1.1;if(at&&!near&&time-called>1)it.lock.tried();near=at
      nudge(time,cam,transit)},
    dispose(){nudge.dispose();map.dispose()}
  }
  return it
}
