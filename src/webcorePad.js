import * as T from 'three'
import {oval} from './webcorePhonePlan.js'
// The pad on the desk, in the hands of somebody who may have a real one in theirs: its stick, cross and buttons do what the real ones do,
// as far and as fast. The button on the right puts it down again. With keys there is only the stick.
const WAYS={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
const CAPS=[[0,.0115,'#f0c83a',0],[-.0115,0,'#f07fae',2],[0,-.0115,'#35c6b4',3],[.0115,0,'#4a7cf0',1]]
// what every device with keys needs: a plastic, a cap with a rounded rim (dish sinks its middle), a cross, and a spring under each
export const mat=(c,r=.34)=>new T.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.35,clearcoatRoughness:.3})
export const cap=(o,h,dish,at=[.90,.97,1])=>{const n=o.length,P=[],I=[],prof=[[1,0],[1,h*.62],[at[1],h*.88],[at[0],h],[.62,h+dish*.6],[.3,h+dish*.92]];for(const [r,y] of prof)for(const [x,z] of o)P.push(x*r,y,z*r);P.push(0,h+dish,0);for(let j=0;j<prof.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}const e=(prof.length-1)*n;for(let i=0;i<n;i++)I.push(e+i,prof.length*n,e+(i+1)%n)
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
export const plus=(arm,w,deep=.0038,edge=.0007)=>new T.ExtrudeGeometry(new T.Shape([[w,w],[w,arm],[-w,arm],[-w,w],[-arm,w],[-arm,-w],[-w,-w],[-w,-arm],[w,-arm],[w,-w],[arm,-w],[arm,w]].map(([x,z])=>new T.Vector2(x,z))),{depth:deep,bevelEnabled:true,bevelSize:edge,bevelThickness:edge,bevelSegments:3,curveSegments:4}).rotateX(-Math.PI/2)
// hard while the thumb is on it, softer on the way back, so that it comes home with a little swing
export const spring=()=>({v:0,s:0}),step=(q,want,dt,on)=>{for(let t=dt;t>1e-6;t-=.004){const d=Math.min(t,.004);q.s+=((want-q.v)*(on?4600:2300)-q.s*(on?105:22))*d;q.v+=q.s*d}return q.v}
export function gamepad(item,say,still){
  const inside=new T.Group();inside.position.copy(item.model.position);item.root.add(inside)
  const put=(g,m,x,y,z,to=inside)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;q.userData.loose=true;to.add(q);return q}
  // the stick turns about a point well inside the shell
  const stick=new T.Group();stick.position.set(-.052,.0290,-.030);inside.add(stick);put(new T.CylinderGeometry(.0048,.0062,.0160,24),mat('#14151b',.6),0,.0080,0,stick);put(new T.SphereGeometry(.0098,28,12,0,7,0,1.25),mat('#1c1e28',.5),0,-.0052,0,stick);put(cap(oval(.0226,.0226,2,44),.0050,-.0013),mat('#ece6d6',.55),0,.0150,0,stick)
  const cross=new T.Group();cross.position.set(-.052,.0342,.010);inside.add(cross);put(plus(.0122,.0043),mat('#f1f2f4'),0,.0007,0,cross)
  const caps=CAPS.map(([x,z,c,id])=>{const q=put(cap(oval(.0106,.0106,2,34),.0058,.0006),mat(c,.26),.053+x,.0334,-.020+z);q.userData.id=id;return q})
  const sx=spring(),sy=spring(),cx=spring(),cy=spring(),deep=CAPS.map(spring),tx=spring(),ty=spring(),held=new Set(),give={x:0,z:0,y:0};let on=false,now=0,was=[],real=[0,0]
  const read=()=>{try{return [...navigator.getGamepads?.()||[]].find(q=>q?.connected&&q.buttons.length>=10)}catch{return null}}
  const up=e=>held.delete(e.code)
  const it={hand:true,give,all:[],get on(){return on},get state(){return {stick:[sx.v,sy.v],cross:[cx.v,cy.v],caps:deep.map(q=>q.v)}},get tip(){return matchMedia('(pointer:coarse)').matches?'滑動搖桿，點螢幕放下':'WASD 搖桿，右鍵放下'},
    take(){on=true;held.clear();addEventListener('keyup',up)},put(){on=false;held.clear();real=[0,0];was=[];removeEventListener('keyup',up)},
    key(c){if(!WAYS[c])return false;if(!held.has(c)){held.add(c);say('key')}return true},
    pad(p){if(on&&p.b)it.lay?.()},
    // a finger pushes the stick; a mouse only looks at it
    down(ray,e){if(!on||e.pointerType!=='touch')return false;real=[0,0];it.from=[e.clientX,e.clientY];return true},
    move(e){if(!it.from)return;const a=(e.clientX-it.from[0])/46,b=(e.clientY-it.from[1])/46,l=Math.max(1,Math.hypot(a,b));it.moved||=l>1||Math.hypot(a,b)>.2;real=[a/l,b/l]},
    up(){if(it.from&&!it.moved)it.lay?.();it.from=null;it.moved=false;real=[0,0]},
    tick(time){const dt=Math.min(.05,Math.max(0,time-now));now=time;const g=on?read():null,b=i=>!!g?.buttons[i]?.pressed;let x=real[0],y=real[1]
      if(g){const a=g.axes[0]||0,c=g.axes[1]||0;if(Math.hypot(a,c)>.08){x=a;y=c}}
      for(const c of held){x+=WAYS[c][0];y+=WAYS[c][1]}const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l
      const wx=(b(15)?1:0)-(b(14)?1:0),wy=(b(13)?1:0)-(b(12)?1:0);for(const i of [0,2,3,12,13,14,15]){if(b(i)&&!was[i])say('key');was[i]=b(i)}
      step(sx,x,dt,x);step(sy,y,dt,y);step(cx,wx,dt,wx);step(cy,wy,dt,wy);if(still)[sx.v,sy.v]=[x,y]
      stick.rotation.set(sy.v*.50,0,-sx.v*.50);cross.rotation.set(cy.v*.15,0,-cx.v*.15);cross.position.y=.0342-.0009*Math.min(1,Math.hypot(cx.v,cy.v))
      let push=0;caps.forEach((q,i)=>{const w=i===3?0:b(q.userData.id)?1:0;push=Math.max(push,w);q.position.y=.0334-.0036*Math.min(1.1,step(deep[i],w,dt,w))})
      // the hands give way a little with every push
      give.x=step(tx,(x*.6+wx*.8+(push?.7:0)),dt,x||wx||push);give.z=step(ty,y*.6+wy*.8,dt,y||wy);give.y=push||(wx||wy?.7:0)}}
  return it
}
