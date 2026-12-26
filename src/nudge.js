import * as T from 'three'
// How a thing asks to be looked at. It does not say anything: now and then light goes over it, as it does over
// anything that is turned a little in the hand. Whoever rests their eyes on it sees that at once; whoever does
// not will have seen nothing at all. Never two at a time, and never again for what has been found.
// Only when a door has been tried and would not open do the things that belong to that door ask more often.
export const VERT=`varying vec3 wAt,wN;void main(){wAt=(modelMatrix*vec4(position,1.)).xyz;wN=mat3(modelMatrix)*normal;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;}`
// uOnly: when a thing is part of something larger, how far from its middle the light may go
export const FRAG=`varying vec3 wAt,wN;uniform vec3 uMid,uWay,uTint;uniform float uAt,uReach,uAmp,uOnly;
  float sq(float x){return x*x;}void main(){float s=dot(wAt-uMid,uWay)/uReach,k=exp(-sq((s-uAt)/.24));vec3 n=normalize(wN),v=normalize(cameraPosition-wAt);
    float rim=.38+.62*pow(1.-abs(dot(n,v)),1.6);if(uOnly>0.)k*=smoothstep(uOnly*1.25,uOnly*.8,length(wAt-uMid));gl_FragColor=vec4(uTint*uAmp*k*rim,1.);}`
const LONG=1.25
// which rooms have such things, for whoever asks to be shown them (reveal.js)
export const watched=new WeakMap()
export function nudges(scene,{tint=[1,.94,.80],amp=1,pace=1}={}){
  const items=[],box=new T.Box3(),mid=new T.Vector3(),size=new T.Vector3(),look=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  let was=null,since=0,quiet=4,urge=-99,on=null
  const u={uMid:{value:new T.Vector3()},uWay:{value:new T.Vector3(1,0,0)},uTint:{value:new T.Vector3(...tint)},uAt:{value:-9},uReach:{value:1},uAmp:{value:0},uOnly:{value:0}}
  const material=new T.ShaderMaterial({name:'Glint',uniforms:u,vertexShader:VERT,fragmentShader:FRAG,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  // pace: how much sooner than elsewhere it comes round again
  // what: a mesh or a group. near: from how far. door: it belongs to the way out. soft: how strongly, next to the others
  function add(what,{near=3.4,door=false,soft=1,when=()=>true,repeat=0}={}){
    const films=[];what.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.film)films.push(o)})
    const skins=films.map(o=>{const f=new T.Mesh(o.geometry,material);f.name='glint';f.visible=f.castShadow=f.receiveShadow=false;f.renderOrder=965;f.raycast=()=>{};f.userData.film=f.userData.excludeProbe=true;o.add(f);return f})
    const q={what,near,door,soft,when,repeat,skins,next:0,seen:0,done(){q.over=true;if(on===q)stop()}};items.push(q);return q
  }
  function stop(){if(on)for(const f of on.skins)f.visible=false;on=null}
  function flash(q,cam,strong){
    stop();box.setFromObject(q.what);box.getCenter(u.uMid.value);u.uReach.value=Math.max(.02,box.getSize(size).length()*.5)
    cam.matrixWorld.extractBasis(side,up,look);u.uWay.value.copy(side).multiplyScalar(.82).addScaledVector(up,.57).normalize()
    u.uAmp.value=amp*q.soft*strong;u.uAt.value=-1.6;for(const f of q.skins)f.visible=true
    on=q;since=0;q.next=was+(q.repeat||5.5/pace)
  }
  function tick(t,cam,transit){
    const dt=was===null?0:Math.min(.1,Math.max(0,t-was));was=t;if(!dt||transit)return
    if(on?.repeat&&!on.when()){on.next=0;stop()}
    if(on){since+=dt;u.uAt.value=-1.6+3.2*since/LONG;if(since>LONG)stop();else return}
    cam.getWorldDirection(look);let best=null,least=9
    const asked=t-urge<25
    for(const q of items){
      if(q.over||!q.when())continue
      // A carried object can point to a destination even at the edge of the view.
      if(q.repeat){
        if(t<q.next)continue
        box.setFromObject(q.what).getCenter(mid)
        if(mid.distanceTo(cam.position)>q.near)continue
        mid.project(cam)
        if(Math.abs(mid.x)<1&&Math.abs(mid.y)<1&&Math.abs(mid.z)<1){flash(q,cam,1);return}
        continue
      }
      q.what.getWorldPosition(mid);if(q.what.geometry){q.what.geometry.boundingBox??q.what.geometry.computeBoundingBox();q.what.geometry.boundingBox.getCenter(mid).applyMatrix4(q.what.matrixWorld)}
      mid.sub(cam.position);const d=mid.length(),c=mid.dot(look)/Math.max(d,.01),more=asked&&q.door
      // eyes resting on it
      q.seen=d<q.near*(more?2:1.15)&&c>.985?q.seen+dt:0
      if(q.seen>.42&&t>q.next){flash(q,cam,1);return}
      if(d<q.near*(more?2.4:1.6)&&c>.58&&t>q.next){const w=d*(q.door?.7:1)*(1.6-c);if(w<least){least=w;best=q}}
    }
    if(best&&t>quiet){quiet=t+(asked&&best.door?3.6:8.5)/pace;flash(best,cam,asked&&best.door?1.15:.72)}
  }
  tick.add=add;tick.urge=()=>{urge=was??0;quiet=(was??0)+.9;for(const q of items)if(q.door)q.next=0}
  tick.items=items;tick.dispose=()=>material.dispose();watched.set(scene,[...watched.get(scene)||[],tick])
  Object.defineProperty(tick,'now',{get:()=>on})
  return tick
}
