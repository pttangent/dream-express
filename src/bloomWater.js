import * as T from 'three'
import {wetFloor} from './wet.js'
import {sprig} from './floraPlants.js'
import {way,trodden,kept,SPARED} from './bloomThings.js'

// Water. Where it falls it stays for a while, and what it falls on answers in its own way.
const {hypot,min,max,exp,sin,cos,sqrt,random,PI}=Math
const clamp=(x,a,b)=>min(b,max(a,x)),ease=t=>t*t*(3-2*t)
export const wetGLSL='uniform sampler2D uWet;uniform vec4 uWetBox;'

// What is waiting for it: buds beside the way, and between the boards by the door the seeds of what
// was pulled up there.
export function waiting(mobile){
  const list=[]
  return {list,
    plant(S,place){
      let s=9071;const r=()=>(s=(s*16807)%2147483647)/2147483647
      const kinds=[['daisy',[.13,.24],1],['daisy',[.15,.28],2],['cosmos',[.30,.46],1]].map(([kind,height,stems],i)=>[0,1].map(j=>S.opening(sprig(610+i*17+j*5,.045,{kind,stems,height}),sprig(610+i*17+j*5,.5,{kind,stems,height}))))
      const pinks=[[1.02,1,1],[.98,.52,.70],[1.02,.98,.98],[1,.72,.82]]
      const n=mobile?90:190
      for(let i=0,k=0;k<n&&i<4000;i++){
        const z=.6-19.2*r(),side=r()<.5?-1:1,x=way(z)+side*(.28+.55*r()*r());if(kept(x,z)||trodden(x,z)<.22||Math.abs(x)>3||z>.2&&r()<.6)continue
        const tall=z<-3&&r()<.42,kind=tall?2:r()<.5?0:1,size=.98+.42*r()
        const p=place(kinds[kind][Math.floor(r()*2)],x,0,z,size,{turn:r()*6.3,tip:[.12*(r()-.5),.12*(r()-.5)],paint:tall?pinks[Math.floor(r()*4)]:[1,1,1],canopy:.3});list.push({p,x,z,size,wet:0,open:0,age:1});k++
      }
      // these begin anew: where they wait must not depend on what stands at the other end of the room
      s=mobile?996963326:162690143
      // the joints of the boards run slantwise
      const m=mobile?80:170
      for(let i=0,k=0;k<m&&i<6000;i++){
        const u=Math.round((r()*9-4.5)/.105)*.105,v=r()*7-1.5,q=Math.SQRT1_2,x=(u+v-1.6)*q,z=(v-u+1.6)*q+.4
        if(z<-.2||z>3.62||Math.abs(x)>2.95||hypot(x-SPARED[0],z-SPARED[1])<.10||list.some(o=>o.age===0&&hypot(o.x-x,o.z-z)<.115))continue
        const size=.72+.42*r(),p=place(kinds[r()<.7?0:1][Math.floor(r()*2)],x,0,z,size,{turn:r()*6.3,tip:[.2*(r()-.5),.2*(r()-.5)],canopy:-1});p.hidden=true
        list.push({p,x,z,size,wet:0,open:0,age:0,m:p.m.slice(),h:p.g[1]});for(const j of [0,1,2,4,5,6,8,9,10])p.m[j]*=.001;k++
      }
    }}
}

export function watering(scene,p,{renderer,draw,mobile,beds,stand,shared,can,rose,level,say}){
  const wet=wetFloor(renderer,draw,[-3.2,-20,6.4,24],mobile?.04:.022,{quick:75,slow:900}),splat=wet.stamp(`uniform vec2 ink;
    float h(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.1030,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float d=length(q)/ink.x+.55*(n(q*70.+ink.y)-.5);gl_FragColor=vec4(.15*smoothstep(1.,.35,d),0.,0.,0.);}`,{ink:{value:new T.Vector2()}},{add:true})
  shared.uDew.value=wet.map.texture;shared.uDewBox.value=wet.box.value
  // ---- drops
  const N=mobile?170:380,P=new Float32Array(N*3),V=new Float32Array(N*3),L=new Float32Array(N),g=new T.InstancedBufferGeometry(),at=new T.InstancedBufferAttribute(P,3),go=new T.InstancedBufferAttribute(V,3),is=new T.InstancedBufferAttribute(L,1)
  for(const b of [at,go,is])b.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=N;g.setAttribute('at',at);g.setAttribute('go',go);g.setAttribute('is',is)
  const drops=new T.Mesh(g,new T.ShaderMaterial({name:'Drops',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{sun:{value:new T.Vector3(...p.sun).normalize()}},
    vertexShader:`attribute vec3 at,go;attribute float is;varying vec2 v;varying vec3 w;varying float far;
      void main(){vec3 f=normalize(cameraPosition-at),a=normalize(go+vec3(0.,1e-4,0.)),x=normalize(cross(a,f));float s=length(go);v=vec2(position.x,position.y*2.-1.);
        w=at-a*(position.y-.5)*(.004+.0105*s*is)+x*position.x*.0017*(.55+.45*is);far=length(cameraPosition-at);gl_Position=is>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(0.,0.,9.,1.);}`,
    fragmentShader:`uniform vec3 sun;varying vec2 v;varying vec3 w;void main(){vec3 d=normalize(w-cameraPosition);float r=v.x*v.x+pow(abs(v.y),5.);if(r>1.)discard;
        // each is a small lens: the sky upside down, and the sun when it stands behind
        float t=pow(max(0.,dot(d,sun)),6.),edge=smoothstep(.2,1.,abs(v.x));gl_FragColor=vec4(mix(vec3(1.05,1.12,1.2),vec3(.34,.40,.36),edge*.8)+vec3(5.,4.4,3.3)*t*(1.-edge)+vec3(1.2,1.05,.8)*smoothstep(.4,.0,length(v-vec2(-.3,.0))),.80*(1.-r*.6));}`}))
  drops.frustumCulled=false;drops.renderOrder=930;drops.userData.excludeProbe=true;drops.name='water';scene.add(drops)
  let next=0,owed=0,fallen=0,since=0
  const emit=(x,y,z,vx,vy,vz,size)=>{const i=next;next=(next+1)%N;P.set([x,y,z],i*3);V.set([vx,vy,vz],i*3);L[i]=size}
  function land(x,z,size){
    const k=.024+.030*random()*size;splat.u.ink.value.set(k,random()*40);splat.put(x,z,0,1,[-k*1.3,-k*1.3,k*1.3,k*1.3]);fallen++
    // some of it jumps up again
    for(let i=random()<.75?2:1;i--;){const a=random()*2*PI,s=.25+.45*random();emit(x,.006,z,cos(a)*s,.55+.7*random(),sin(a)*s,.30)}
    for(const o of beds.list){const d=hypot(o.x-x,o.z-z);if(d<.15)o.wet=min(1.2,o.wet+.048*(1-d/.19))}
  }
  // ---- what grows
  function grow(dt){
    for(const o of beds.list){
      if(o.wet<=0||o.open>=1)continue
      if(o.age<1){
        if(o.wet<.22)continue
        o.p.hidden=false;o.age=min(1,o.age+dt/(6.5+2.5*o.size)*min(1,o.wet+.35));const k=ease(o.age)*.97+.03;for(const j of [0,1,2,4,5,6,8,9,10])o.p.m[j]=o.m[j]*k;o.p.g[1]=o.h*k
        if(o.age>.55)o.open=min(1,o.open+dt*.16)
      }else if(o.wet>.16)o.open=min(1,o.open+dt*.24*clamp(o.wet*1.6,.3,1)*(o.open<.12||o.open>.86?.45:1))
      else continue
      o.p.g[2]=ease(o.open);stand.changed(o.p)
    }
  }
  // ---- the can
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler(),aim=new T.Vector3(0,-.42,-.9).normalize(),home={p:can.position.clone(),q:can.quaternion.clone()}
  const me={held:false,pour:false,tilt:0,mix:0,from:{p:new T.Vector3(),q:new T.Quaternion()},down:null,target:new T.Vector3(),falls:new T.Vector3(),arm:new T.Vector3(),bob:0,speed:0}
  const FACE=new T.Quaternion().setFromEuler(new T.Euler(0,-PI/2,0))
  function target(cam){
    // where one points, brought within reach
    a.copy(aim).applyQuaternion(cam.quaternion);const y=min(-.12,a.y),k=cam.position.y/-y;b.set(a.x*k,0,a.z*k);const l=hypot(b.x,b.z)||1,m=clamp(l,.62,2.25);me.target.set(clamp(cam.position.x+b.x*m/l,-3.05,3.05),0,clamp(cam.position.z+b.z*m/l,-19.8,3.8))
  }
  let first=true
  function carry(cam,dt,moved){
    if(!me.held){
      if(me.down){me.mix=min(1,me.mix+dt/.42);const k=ease(me.mix);can.position.lerpVectors(me.from.p,me.down.p,k);can.quaternion.slerpQuaternions(me.from.q,me.down.q,k);if(me.mix===1)me.down=null}
      return
    }
    target(cam);me.mix=min(1,me.mix+dt/.5);{me.tried||(me.idle=(me.idle||0)+dt)}const pour=me.pour||!me.tried&&(me.idle>1.1&&me.idle<1.95||me.idle>13&&me.idle<13.9);me.tilt+=((pour?1:0)-me.tilt)*(1-exp(-dt*(pour?5:7)));me.speed+=(moved-me.speed)*(1-exp(-dt*6));me.bob+=dt*moved*4.4
    // carried at the side, and swung a little by walking
    const yaw=Math.atan2(cam.position.x-me.target.x,cam.position.z-me.target.z),w=min(1,me.speed/2.2);e.setFromQuaternion(cam.quaternion,'YXZ')
    // tipped, it is held out to the right with the rose in front of one; on a narrow screen closer in
    const broad=clamp((cam.aspect-.45)/.9,0,1)
    const turn=e.y+clamp(Math.atan2(sin(yaw-e.y),cos(yaw-e.y)),-.5,.5)*me.tilt
    a.set(.105+.165*broad+(.095+.005*broad)*me.tilt,-.47+.10*me.tilt+.010*w*sin(me.bob*2),-.60+.08*broad-.10*me.tilt).applyQuaternion(q.setFromEuler(e.set(clamp(e.x*.55,-.55,.3),e.y,0,'YXZ'))).add(cam.position).addScaledVector(me.arm,me.tilt)
    q2.setFromEuler(e.set(-.06-.80*me.tilt+.035*w*sin(me.bob),turn+.14+.66*me.tilt,.05*w*cos(me.bob),'YXZ')).multiply(FACE)
    const k=1-exp(-14*dt);if(me.mix<1){const s=ease(me.mix);can.position.lerpVectors(me.from.p,a,s);can.quaternion.slerpQuaternions(me.from.q,q2,s)}else{can.position.lerp(a,first?1:k);can.quaternion.slerp(q2,first?1:k)}
    first=false;can.updateMatrixWorld()
    // where it comes down: under the rose, and a little on
    a.copy(rose.at).applyMatrix4(can.matrixWorld);c.copy(rose.w).applyQuaternion(can.quaternion);{const t=sqrt(2*max(.05,a.y)/9.8);me.falls.set(a.x+c.x*.49*t,0,a.z+c.z*.49*t)}
    // the water falls straight down, so it is the hand that goes where one points, as far as an arm is long
    c.set(me.target.x-me.falls.x,0,me.target.z-me.falls.z).multiplyScalar((1-exp(-dt*3.2))*me.tilt);me.arm.add(c).clampLength(0,.52);if(!pour)me.arm.multiplyScalar(exp(-dt*3));c.copy(rose.w).applyQuaternion(can.quaternion)
    if(me.tilt>.72&&pour){
      owed+=dt*(mobile?110:230)
      while(owed>1){
        owed--;const r=rose.r*sqrt(random()),f=random()*2*PI;b.copy(rose.u).multiplyScalar(cos(f)*r).addScaledVector(rose.v,sin(f)*r).applyQuaternion(can.quaternion).add(a)
        // so thrown that it comes down where one points, more or less
        const push=.42+.14*random(),out=r/rose.r*.13
        emit(b.x,b.y,b.z,c.x*push+(b.x-a.x)/max(1e-4,r)*out,min(.05,c.y*push*.5),c.z*push+(b.z-a.z)/max(1e-4,r)*out,.75+.5*random())
      }
    }else owed=0
  }
  const reach=new T.Vector3()
  return {wet,me,drops,home,get fallen(){return fallen},
    take(){me.from.p.copy(can.position);me.from.q.copy(can.quaternion);me.held=true;me.pour=false;me.mix=0;me.down=null;first=true},
    toggle(){me.tried=true;me.pour=!me.pour;return me.pour},
    put(cam){
      me.held=me.pour=false;me.mix=0;me.tilt=0;me.from.p.copy(can.position);me.from.q.copy(can.quaternion);e.setFromQuaternion(cam.quaternion,'YXZ')
      const x=clamp(cam.position.x-.72*sin(e.y),-2.95,2.95),z=clamp(cam.position.z-.72*cos(e.y),-19.6,3.7);me.down={p:new T.Vector3(x,.002,z),q:new T.Quaternion().setFromEuler(new T.Euler(0,e.y-PI/2-.5,0))}
    },
    point(ray,cam){aim.copy(ray.ray.direction).applyQuaternion(q.copy(cam.quaternion).invert())},
    reach:cam=>reach.copy(can.position).distanceTo(cam.position),
    tick(t,dt,cam,moved,transit){
      if(transit)me.pour=false
      if(!dt)return
      wet.tick(dt);if(!transit)carry(cam,dt,moved);if(me.held||me.down)level()
      let any=false
      for(let i=0;i<N;i++)if(L[i]>0){any=true;const k=i*3;V[k+1]-=9.8*dt;P[k]+=V[k]*dt;P[k+1]+=V[k+1]*dt;P[k+2]+=V[k+2]*dt;if(P[k+1]<=0&&V[k+1]<0){const s=L[i];L[i]=0;if(s>.5)land(P[k],P[k+2],s)}}
      drops.visible=any;if(any){at.needsUpdate=go.needsUpdate=is.needsUpdate=true}
      grow(dt)
      since-=dt;if(me.pour&&me.tilt>.7&&since<0){since=.13+.05*random();const d=hypot(me.falls.x-cam.position.x,me.falls.z-cam.position.z);say(me.falls.z>.6?'patter':'soak',.9/(.6+.35*d),me.falls)}
    },
    dispose(){wet.dispose();splat.dispose();g.dispose();drops.material.dispose()}}
}
