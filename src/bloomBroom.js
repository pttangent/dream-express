import * as T from 'three'
import {wetFloor} from './wet.js'
import {way,SPARED} from './bloomThings.js'
import {worn} from './bloomThings.js'

// The broom by the first door. It moves what lies about, and where it has been the boards stay a little cleaner
// for as long as one is here. Nobody has to. Bristles part round a thin stem: beside the small white flower they
// never quite reach the floor, however often one goes over it.
const {hypot,min,max,exp,sin,cos,random,PI}=Math,clamp=(x,a,b)=>min(b,max(a,x)),ease=t=>t*t*(3-2*t)
const LONG=1.22,R=.135,HOME=1.7

// Leaves of several kinds that have come down: a blade, curled along and across
function flake(long,wide,curl,cup){
  const g=new T.PlaneGeometry(1,1,4,7),P=g.attributes.position
  for(let i=0;i<P.count;i++){const u=P.getX(i)*2,v=P.getY(i)+.5,w=wide*Math.pow(sin(PI*min(1,.04+v*.95)),.62)*(1-.35*v);P.setXYZ(i,u*w*.5,curl*long*(v-.5)*(v-.5)*4+cup*wide*u*u*(.5+v),(v-.5)*long)}
  g.computeVertexNormals();return g
}
export function sweeping(scene,{renderer,draw,mobile,shared,broom,shade,say}){
  const map=wetFloor(renderer,draw,[-3.2,-20,6.4,24],mobile?.05:.028)
  // what one pull of the head takes with it: many stalks, some of them lighter than others
  const pull=map.stamp(`uniform vec2 ink;float h(float x){return fract(sin(x*91.7)*4375.85);}
    void main(){float a=q.x/${R.toFixed(3)},s=(a+ink.y)*19.,f=fract(s);f=f*f*(3.-2.*f);float stalks=mix(h(floor(s)),h(floor(s)+1.),f);gl_FragColor=vec4(0.,ink.x*smoothstep(1.,.62,abs(a))*(.35+.65*stalks),0.,0.);}`,{ink:{value:new T.Vector2(.2,0)}},{add:true})
  // ---- what lies about
  let s=4127;const r=()=>(s=(s*16807)%2147483647)/2147483647
  const kinds=[
    {n:mobile?70:170,g:flake(.024,.017,.10,.22),light:1,tint:()=>{const k=r();return k<.45?[.95,.92,.86]:k<.75?[.93,.55,.62]:[.72,.07,.09]},m:worn('fallen petals',0xffffff,.74,0,{pic:'lime',size:.03,tone:.25,gloss:.1,side:T.DoubleSide})},
    {n:mobile?34:84,g:flake(.062,.031,.13,.30),light:.62,tint:()=>{const k=.75+.5*r();return r()<.6?[.42*k,.25*k,.10*k]:[.50*k,.36*k,.15*k]},m:worn('dry leaves',0xffffff,.90,0,{pic:'wood',size:.035,tone:.9,gloss:.1,side:T.DoubleSide})},
    {n:mobile?24:70,g:flake(.056,.0036,.10,.1),light:.5,tint:()=>{const k=.8+.4*r();return [.50*k,.42*k,.24*k]},m:worn('straw',0xffffff,.86,0,{pic:'wood',size:.02,tone:.5,gloss:.1,side:T.DoubleSide})}
  ]
  const bits=[],M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),C=new T.Vector3(),tone=new T.Color()
  for(const k of kinds){
    const o=new T.InstancedMesh(k.g,k.m,k.n);o.name=k.m.name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.userData.excludeProbe=true;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);k.o=o
    for(let i=0;i<k.n;i++){
      // most of it by the door and along the edges, where the draught leaves it
      let x,z;do{z=3.45-7.2*Math.pow(r(),1.25);x=r()<.42?(r()<.5?-1:1)*(1.7+1.2*r()):way(z)+(r()-.5)*2.6}while(hypot(x-SPARED[0],z-SPARED[1])<.45||Math.abs(x)>2.95)
      const size=.8+.5*r(),b={o,i,x,y:.0015,z,vx:0,vy:0,vz:0,turn:r()*6.3,roll:(r()-.5)*.35,spin:0,tip:(r()-.5)*.35,size,light:k.light,still:false};o.setColorAt(i,tone.setRGB(...k.tint(),T.LinearSRGBColorSpace));bits.push(b)
    }
  }
  const lay=b=>{M.compose(P.set(b.x,b.y,b.z),Q.setFromEuler(E.set(b.tip,b.turn,b.roll,'YXZ')),C.setScalar(b.size));b.o.setMatrixAt(b.i,M);b.o.instanceMatrix.needsUpdate=true};for(const b of bits){lay(b);b.still=true}
  // ---- the broom
  const home={p:broom.position.clone(),q:broom.quaternion.clone()},from={p:new T.Vector3(),q:new T.Quaternion()},aim=new T.Vector3(0,-.42,-.9).normalize(),a=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),e=new T.Euler()
  const head={x:0,z:0,y:0,vx:0,vz:0,on:0},me={held:false,sweep:false,down:0,mix:1,phase:0,idle:0,tried:false,back:null,bob:0,speed:0,strokes:0}
  let fresh=true
  // where the head goes and how the stick leans
  function pose(cam,dt,moved){
    e.setFromQuaternion(cam.quaternion,'YXZ');const yaw=e.y,rx=cos(yaw),rz=-sin(yaw),fx=-sin(yaw),fz=-cos(yaw)
    me.idle+=me.tried?0:dt;const one=!me.tried&&(me.idle>1.0&&me.idle<2.35||me.idle>13&&me.idle<14.35),on=me.sweep||one
    me.down+=((on?1:0)-me.down)*(1-exp(-dt*(on?9:6)));me.speed+=(moved-me.speed)*(1-exp(-dt*6));me.bob+=dt*moved*4.4
    // the hand rests a moment at either end of a stroke
    if(on||me.phase%PI>.12){const was=Math.floor(me.phase/PI);me.phase+=dt*(3.1+1.1*sin(me.phase)**2);if(Math.floor(me.phase/PI)!==was){me.strokes++;if(on)say('sweep',.75+.25*random(),head.z)}}
    a.copy(aim).applyQuaternion(cam.quaternion);const low=min(-.12,a.y),k=cam.position.y/-low,far=clamp(hypot(a.x,a.z)*k,.72,1.65),broad=clamp((cam.aspect-.45)/.9,.35,1),side=-cos(me.phase)*.36*broad*me.down,arc=.10*(side/.36)**2
    const X=clamp(cam.position.x+fx*(far-arc)*(1-.30*(1-me.down))+rx*(side+.30*(1-me.down)*broad),-3.12,3.12),Z=clamp(cam.position.z+fz*(far-arc)*(1-.30*(1-me.down))+rz*(side+.30*(1-me.down)*broad),-19.75,3.72)
    const Y=.10*(1-me.down)+.012*min(1,me.speed/2)*(1+sin(me.bob*2))*(1-me.down)
    a.set(cam.position.x+rx*.34*broad+fx*.24-X,cam.position.y-.30-Y,cam.position.z+rz*.34*broad+fz*.24-Z).normalize();q.setFromUnitVectors(up,a)
    P.set(X,Y,Z);if(me.mix<1){me.mix=min(1,me.mix+dt/.5);const m=ease(me.mix);broom.position.lerpVectors(from.p,P,m);broom.quaternion.slerpQuaternions(from.q,q,m);fresh=true}else{broom.position.copy(P);broom.quaternion.slerp(q,fresh?1:1-exp(-dt*22))}
    const hx=broom.position.x,hz=broom.position.z;if(fresh||!dt){head.vx=head.vz=0;fresh=me.mix<1}else{head.vx=(hx-head.x)/dt;head.vz=(hz-head.z)/dt}
    const pace=hypot(head.vx,head.vz);if(pace>3.2){head.vx*=3.2/pace;head.vz*=3.2/pace}
    head.on=me.mix===1&&broom.position.y<.03?min(1,pace/.25):0
    if(head.on>.2){const l=hypot(hx-head.x,hz-head.z);head.gone=(head.gone||0)+l;if(head.gone>.022){const n=hypot(head.vx,head.vz)||1;pull.u.ink.value.set(.085,Math.floor(me.phase/PI)*.37);pull.put(hx,hz,head.vx/n,head.vz/n,[-R,-.03-head.gone,R,.03]);head.gone=0}}
    head.x=hx;head.z=hz
  }
  function drift(dt){
    for(const b of bits){
      if(head.on>.2){
        const dx=b.x-head.x,dz=b.z-head.z,d=hypot(dx,dz)
        if(d<R+.03&&b.y<.12){const v=hypot(head.vx,head.vz),n=.80+.45*random();b.vx=head.vx*n+dx/(d||1)*.25*random();b.vz=head.vz*n+dz/(d||1)*.25*random();b.vy=max(b.vy,min(.9,v*.42)*b.light*random());b.spin=(random()-.5)*16*b.light;b.still=false}
      }
      if(b.still)continue
      const air=b.y>.004;b.vy-=(air?3.2+4*(1-b.light):0)*dt;const f=exp(-dt*(air?1.5:6.5));b.vx*=f;b.vz*=f;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.turn+=b.spin*dt;b.spin*=f
      if(air){b.tip+=b.spin*dt*.5;b.roll+=b.spin*dt*.35}else{b.tip*=1-min(1,dt*9);b.roll*=1-min(1,dt*9)}
      if(b.y<.0015){b.y=.0015;b.vy=0}
      const x=b.x-SPARED[0],z=b.z-SPARED[1],d=hypot(x,z);if(d<.05){b.x=SPARED[0]+x/(d||1)*.05;b.z=SPARED[1]+z/(d||1)*.05;b.vx*=.2;b.vz*=.2}
      b.x=clamp(b.x,-3.2,3.2);b.z=clamp(b.z,-19.85,3.82);lay(b)
      if(b.y<.002&&hypot(b.vx,b.vz)<.006&&Math.abs(b.tip)+Math.abs(b.roll)<.02)b.still=true
    }
  }
  // ---- the flower goes down before the broom, waits a moment, and stands up again
  const bow={v:0,k:0,wait:0,x:1,z:0}
  function bend(dt){
    const dx=SPARED[0]-head.x,dz=SPARED[1]-head.z,near=head.on>.05&&hypot(dx,dz)<R+.045
    if(near){if(bow.wait<=0){const n=hypot(head.vx,head.vz)||1;bow.x=head.vx/n;bow.z=head.vz/n}bow.wait=.55;bow.k+=(1.02-bow.k)*(1-exp(-dt*26));bow.v=0;bow.met=true}
    else if((bow.wait-=dt)<=0&&(bow.k||bow.v)){bow.v+=(-bow.k*9-bow.v*2.1)*dt;bow.k+=bow.v*dt;if(Math.abs(bow.k)<.002&&Math.abs(bow.v)<.01)bow.k=bow.v=0}
    const n=shared.uNear.value[2]
    if(bow.k)n.set(SPARED[0]-bow.x*.05,SPARED[1]-bow.z*.05,.17,bow.k)
    else if(me.held)n.set(head.x,head.z,.34,.42*me.down)
    else return false
    return true
  }
  return {me,head,home,bits,bow,map,uniforms:{uSwept:{value:map.map.texture}},
    take(){from.p.copy(broom.position);from.q.copy(broom.quaternion);me.held=true;me.sweep=false;me.mix=0;me.down=0;me.back=null;fresh=true;shade.visible=false},
    toggle(){me.tried=true;me.sweep=!me.sweep;return me.sweep},
    // back against the wall when that is near, and otherwise down on the floor
    put(cam){
      me.held=me.sweep=false;me.mix=0;me.down=0;head.on=0;from.p.copy(broom.position);from.q.copy(broom.quaternion);e.setFromQuaternion(cam.quaternion,'YXZ')
      if(hypot(cam.position.x-home.p.x,cam.position.z-home.p.z)<HOME)me.back={...home,wall:true}
      else{const x=clamp(cam.position.x-.85*sin(e.y),-2.4,2.4),z=clamp(cam.position.z-.85*cos(e.y),-19.2,3.3),t=e.y+.5,c=x>0?-1:1;a.set(c*cos(t),-.060,-c*sin(t)).normalize();me.back={p:new T.Vector3(x-a.x*LONG*.45,.092,z-a.z*LONG*.45),q:new T.Quaternion().setFromUnitVectors(up,a)}}
    },
    point(ray,cam){aim.copy(ray.ray.direction).applyQuaternion(q.copy(cam.quaternion).invert())},
    // true while it is the one that bends the plants
    tick(dt,cam,moved,transit){
      if(transit)me.sweep=false
      if(!dt)return false
      if(me.held&&!transit)pose(cam,dt,moved)
      else if(me.back){me.mix=min(1,me.mix+dt/.55);const k=ease(me.mix);broom.position.lerpVectors(from.p,me.back.p,k);broom.quaternion.slerpQuaternions(from.q,me.back.q,k);if(me.mix===1){shade.visible=!!me.back.wall;me.back=null}}
      drift(dt);return bend(dt)
    },
    dispose(){map.dispose();pull.dispose();for(const k of kinds){k.g.dispose();k.m.dispose();k.o.dispose()}}}
}
