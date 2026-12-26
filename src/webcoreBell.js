import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {WIDTH,TOYS} from './webcorePlan.js'
import {page} from './webcorePage.js'
import {lit} from './webcoreBalcony.js'

// The bell in the messenger window: ring it and the other side's windows jump.
// Here every page within reach jumps, except those that have been let go of.
// What answers over there is a glass bell in the wind.
const HW=WIDTH/2,LONG=.72,JOLT=[[1,.3],[-1,-.2],[.8,.7],[-.9,.4],[.5,-.8],[-.7,.2],[.4,.5],[-.3,-.3],[.2,.1],[0,0]]
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=new Float32Array(g.attributes.position.count*3),q=new T.Color(c);for(let i=0;i<a.length;i+=3)q.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
export function bells(scene,still,set){
  const [x,z]=TOYS.bell,at=new T.Vector3(x,1.0,z)
  const cup=set.take('bell/cup'),tongue=set.take('bell/tongue');cup.name=tongue.name='鈴鐺';scene.add(cup,tongue)
  const at0=cup.position.clone()
  // glass, a clapper, a slip of paper
  const hang=new T.Vector3(-HW-.34,2.16,-10.55),chime=new T.Group();chime.name='風鈴';chime.position.copy(hang)
  const glass=new T.Mesh(new T.SphereGeometry(.075,40,26,0,6.3,0,2.05),new T.MeshStandardMaterial({color:'#bfe6ff',roughness:.06,metalness:.1,transparent:true,opacity:.55,side:T.DoubleSide,emissive:'#4a80c0',emissiveIntensity:.25}));glass.renderOrder=902
  const bits=new T.Mesh(mergeGeometries([paint(new T.CylinderGeometry(.0022,.0022,.42,4).translate(0,.02,0),'#c0483a'),paint(new T.SphereGeometry(.013,8,6).translate(0,-.055,0),'#c0483a')]),lit2(new T.MeshStandardMaterial({vertexColors:true,roughness:.7})))
  const slip=new T.Mesh(paint(new T.PlaneGeometry(.055,.2).translate(0,-.1,0),'#f7f0dd'),lit2(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})));slip.position.y=-.18
  const violet=[];for(const a of [0,2.1,4.2])violet.push(paint(new T.CircleGeometry(.013,6).rotateX(-1.2).translate(0,.0,.0765).rotateY(a),'#8a4cff'));const petals=new T.Mesh(mergeGeometries(violet),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  chime.add(glass,bits,slip,petals);scene.add(chime);for(const m of [bits,slip])m.castShadow=true
  let rung=-9,swing=0,chimed=-9,greeted=false,near=0,sound=()=>{},now=0;const S=new T.Sphere(),v=new T.Vector3()
  let from=at.z;function ring(z=at.z){from=z;rung=now;sound('nudge',1,at)
    if(near<-7.5)setTimeout(()=>touch(),650)} // too far gone for the windows here; something else moves
  function touch(){chimed=now;sound('chime',1,hang)}
  return {
    set sound(f){sound=f},ring,touch,
    // from the messenger: is anybody there? The knock first, then everything on that side rattles
    call(z){sound('anyone');from=z;rung=now+.52},
    hit(ray,hover){
      for(const [c,r,f] of [[at,.2,()=>ring()],[hang,.2,touch]]){S.set(c,r);const p=ray.ray.intersectSphere(S,v);if(p&&p.distanceTo(ray.ray.origin)<4){if(!hover)f();return {tone:null}}}
      return null
    },
    tick(time,cam,transit){now=time;if(!transit)near=cam.position.z
      // it calls once, by itself, the first time somebody passes
      if(!greeted&&!transit&&cam.position.distanceTo(at)<2.5){greeted=true;ring()}
      const a=time-rung,on=a>=0&&a<LONG,j=JOLT[Math.min(9,Math.floor(a*14))]||JOLT[9],k=on?(still?.25:1)*(1-a/LONG):0
      page.nudge.value.set(from,k,on?j[0]*.026:0,on?j[1]*.02:0)
      // cup and clapper are two pendulums; the long one lags behind the short one
      const e=a>=0&&a<5?Math.exp(-a*1.15)*(still?.3:1):0;cup.rotation.z=Math.sin(a*8.1)*.42*e;tongue.rotation.z=Math.sin(a*8.1-1.1)*.66*e;tongue.position.set(at0.x+.045*Math.sin(cup.rotation.z)*Math.cos(.4),at0.y-.045*Math.cos(cup.rotation.z),at0.z-.045*Math.sin(cup.rotation.z)*Math.sin(.4))
      const b=time-chimed,wind=still?.02:.07;swing=wind*Math.sin(time*1.3)+.03*Math.sin(time*2.9)+(b<4?.3*Math.sin(b*7)*Math.exp(-b*1.1):0)
      chime.rotation.set(swing,0,swing*.6);slip.rotation.set(.2+swing*2.2,time*.6+Math.sin(time*.9),0)}
  }
}
const lit2=m=>{lit(m);m.onBeforeCompile=(f=>s=>{f(s);s.fragmentShader=s.fragmentShader.replace('step(vX,-2.72)','1.')})(m.onBeforeCompile);m.customProgramCacheKey=()=>'webcore paper slip';return m}
