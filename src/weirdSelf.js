import * as T from 'three'
import {TOP,HALF,FRONT,BACK} from './weird.js'
// What the great eye has in its pupil: the place one is standing in, and nobody in it.
export function likeness(renderer,scene,mobile,{hide,mirror,lit}){
  const N=mobile?256:512,rt=new T.WebGLRenderTarget(N,N,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:0})
  const cam=new T.PerspectiveCamera(50,1,.1,60)
  const lawn=new T.Mesh(new T.PlaneGeometry(2*HALF,BACK-FRONT).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x3f5424,roughness:1}));lit(lawn.material);lawn.position.set(0,.10,(BACK+FRONT)/2);lawn.visible=false;lawn.userData.excludeProbe=true;lawn.name='lawn from afar';scene.add(lawn)
  const uniforms={uOwn:{value:rt.texture},uOwnX:{value:new T.Vector3(1,0,0)},uOwnY:{value:new T.Vector3(0,1,0)},uOwnOn:{value:0},uOwnAt:{value:new T.Vector3()}}
  const at=new T.Vector3(),back=new T.Vector3(),slow=new T.Vector3(),want=new T.Vector3(),mid=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();let was=null,turn=0,ready=false
  function tick(t,eye,over,pitch,yaw,shown,big){
    const dt=was===null?0:Math.min(.07,Math.max(0,t-was));was=t;const c=eye.position,s=over?-1:1
    uniforms.uOwnOn.value=T.MathUtils.damp(uniforms.uOwnOn.value,shown?1:0,3,dt||.016)
    if(!shown||!dt)return
    // from some way behind where one stands, and a little late
    back.set(Math.sin(yaw),0,Math.cos(yaw));want.copy(c).setY(over?TOP:0);if(slow.distanceTo(want)>2.5)slow.copy(want);slow.lerp(want,1-Math.exp(-dt*3.2));at.lerp(back,at.lengthSq()?1-Math.exp(-dt*2.6):1).normalize()
    cam.up.set(0,s,0);cam.position.copy(slow).addScaledVector(at,3.1);cam.position.y+=s*1.72;mid.copy(slow);mid.y+=s*.98;cam.lookAt(mid);cam.near=2.35;cam.updateProjectionMatrix();cam.updateMatrixWorld();ready=true
    // which way is up in it: as one holds one's own head
    z.copy(c).sub(big.position).normalize();uniforms.uOwnAt.value.copy(big.position);x.set(1,0,0).applyQuaternion(eye.quaternion);x.addScaledVector(z,-x.dot(z)).normalize();y.crossVectors(z,x);uniforms.uOwnX.value.copy(x);uniforms.uOwnY.value.copy(y)
  }
  function draw(above){
    if(turn++%(mobile?3:2)||!ready)return
    const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,gone=[],d=above?.direct.value,on=mirror.uMirrorOn.value;for(const o of hide(cam))if(o.visible){gone.push(o);o.visible=false}
    lawn.visible=true;renderer.shadowMap.autoUpdate=false;if(above)above.direct.value=1;mirror.uMirrorOn.value=0
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(old)
    renderer.shadowMap.autoUpdate=auto;if(above)above.direct.value=d;mirror.uMirrorOn.value=on;lawn.visible=false;for(const o of gone)o.visible=true
  }
  return {uniforms,tick,draw,dispose:()=>rt.dispose()}
}
