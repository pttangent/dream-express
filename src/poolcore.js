import * as T from 'three'
import {HALF,DEPTH,ENTRY,EXIT,DECK,ground} from './pool.js'
import {ripples,swellAt,calm,FIELD} from './poolWaves.js'
import {sunNet,receive,reeded} from './poolLight.js'
import {water} from './poolWater.js'
import {duck,ring,lilo,furnish,DUCK} from './poolThings.js'
import {nudges} from './nudge.js'

const {hypot,min,max,sin,cos,exp,atan2,PI,abs,sign}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const turn=a=>atan2(sin(a),cos(a))
const LAST=-20.4
export async function poolcore(scene,p,gi,doors,renderer,mobile){
  const field=ripples(mobile)
  const shared={
    uClock:{value:0},uCalm:{value:1},uRipple:{value:field.map},uCell:{value:field.cell},
    uField:{value:new T.Vector4(FIELD.x0,FIELD.z0,FIELD.x1-FIELD.x0,FIELD.z1-FIELD.z0)},
    uSun:{value:new T.Vector3(...p.sun)},uSunRGB:{value:new T.Vector3(...p.sunRGB)},uLevel:{value:0},
    uRing:{value:new T.Vector4(0,0,.40,.14)},uDuck:{value:new T.Vector4(0,0,0,.18)},uHead:{value:new T.Vector4(0,0,0,.12)},uBoard:{value:new T.Vector4(0,0,1,0)},
    uRingTint:{value:new T.Vector3(.97,.36,.27)},uShine:{value:null}
  }
  // The light breathes a little, and the light that has bounced breathes with it.
  const bounced=gi.uBounce;gi.uBounce={value:bounced.value}
  const net=sunNet(renderer,p,shared,mobile)
  shared.uShine.value=net.shine.texture
  receive(doors.materials.white,shared,false);receive(doors.materials.deck,shared,false);receive(doors.materials.cove,shared,true);reeded(doors.materials.leaf)
  const plane=water(scene,p,shared,gi,net.bed,mobile)
  const {perch,yaw:turned}=furnish(scene,p,mobile)

  // Things that float. Each is pushed by the slope of the water under it. A long one
  // is a segment with a thickness; L is half that segment, along its own z.
  const float=(o,x,z,r,L,mass,sit,yaw=0)=>{scene.add(o);return {o,x,z,r,L,mass,sit,yaw,vx:0,vz:0,spin:0,y:0,vy:0,lx:x,lz:z,px:0,pz:0}}
  const age={value:0}
  let size=DUCK[0]
  // Seen from low down things are large. This one goes back to its own size so slowly
  // that it is the visitor who seems to have changed.
  function grown(k){size=DUCK[0]+(DUCK[1]-DUCK[0])*k;toy.o.scale.setScalar(size);toy.r=.069*size;toy.sit=-.0204*size}
  const toy=float(duck(age),.25,-1.9,.19,0,1.1,-.056),hoop=float(ring(),1.75,-5.3,.545,0,1.8,.035,.4),bed=float(lilo(),-1.7,-11.2,.36,.56,2.6,.012,.55)
  // The way out waits until it has been put down on the clothes that were folded. Afterwards it may be taken up again.
  const lock={sound:null,open:false,skip(){lock.open=true},tried(){nudge.urge()}},pile=scene.getObjectByName('疊好的衣服'),rests=()=>lead.mode==='stay'&&!toy.fall&&toy.rest!=null&&toy.home
  const nudge=nudges(scene,{amp:.5}),asks={toy:nudge.add(toy.o,{near:3,door:true,soft:.6,when:()=>!lock.open&&lead.mode==='stay'&&!toy.fall}),pile:nudge.add(pile,{
    near:9,door:true,soft:1.7,repeat:3.2,when:()=>lead.mode==='held'
  })}
  hoop.vx=-.03;hoop.spin=.05;bed.vx=.02;bed.spin=-.02
  const loose=[hoop,bed],all=[toy,...loose]
  // Who goes first. 'lead': it is always a little farther than the last time.
  // 'stay': it has stopped giving way. 'held': in one's arms. 'follow': the other way round.
  const lead={mode:'lead',to:toy.z,step:0,still:0,phase:0,foot:1,free:false}
  const strides=[.95,1.2,1.5,1.9,2.3,2.8,3.3,3.8]
  let time=0,left=0,previous=null,walked=0,foot=1,quiet=0,far=toy.z,first=true
  const me={x:0,z:9,wet:0},gear={speaks:true,sound:null,hit,lock,wetAt:z=>-ground(z)/DEPTH>.03,get wading(){return me.wet>.03}}
  const say=(name,level,pan)=>gear.sound?.(name,level,pan)
  // While one is still in the water, someone is folding clothes.
  const work={done:false,next:0,count:0}
  const surface=(x,z)=>swellAt(x,z,time)+field.at(x,z)

  function drift(b,dt){
    const e=b.r*.8+b.L*.5
    const xp=surface(b.x+e,b.z),xm=surface(b.x-e,b.z),zp=surface(b.x,b.z+e),zm=surface(b.x,b.z-e),sx=(xp-xm)/(2*e),sz=(zp-zm)/(2*e)
    b.vx+=(-9.81*sx*.5-b.vx*(.42/b.mass+1.1*abs(b.vx)))*dt
    b.vz+=(-9.81*sz*.5-b.vz*(.42/b.mass+1.1*abs(b.vz)))*dt
    b.spin*=exp(-.35*dt)
    ride(b,(xp+xm+zp+zm)/4,sx,sz,dt)
  }
  function ride(b,level,sx,sz,dt){
    b.vy+=((level-b.y)*120-b.vy*8)*dt;b.y+=b.vy*dt
    b.px+=(sx-b.px)*(1-exp(-7*dt));b.pz+=(sz-b.pz)*(1-exp(-7*dt))
  }
  // the point of a long body nearest to somewhere, and how far along it that is
  function nearest(b,x,z){
    if(!b.L)return [b.x,b.z,0]
    const ax=sin(b.yaw),az=cos(b.yaw),t=clamp((x-b.x)*ax+(z-b.z)*az,-b.L,b.L)
    return [b.x+ax*t,b.z+az*t,t]
  }
  const kick=(b,nx,nz,v,t)=>{b.vx+=nx*v;b.vz+=nz*v;if(b.L)b.spin+=t*(nx*cos(b.yaw)-nz*sin(b.yaw))*v*2.2}
  function meet(b,dt){
    // legs, walls, steps
    const [cx,cz,t]=nearest(b,me.x,me.z),dx=cx-me.x,dz=cz-me.z,d=hypot(dx,dz),reach=b.r+.2
    if(me.wet>.05&&d<reach&&d>1e-4){
      const push=reach-d,nx=dx/d,nz=dz/d,v=b.vx*nx+b.vz*nz
      b.x+=nx*push*.6;b.z+=nz*push*.6
      const want=max(.18,(me.vx*nx+me.vz*nz)*1.05)
      if(v<want)kick(b,nx,nz,want-v,t)
      if(!b.L)b.spin+=(nx*me.vz-nz*me.vx)*.5*dt*8
    }
    const ex=abs(sin(b.yaw))*b.L+b.r+.01,ez=abs(cos(b.yaw))*b.L+b.r
    const lx=HALF-ex,za=EXIT+.55+ez,zb=ENTRY-.85-ez
    if(abs(b.x)>lx){b.x=sign(b.x)*lx;if(b.vx*b.x>0)b.vx*=-.35;b.spin+=b.vz*.4*sign(b.x)*dt}
    if(b.z<za){b.z=za;b.vz=abs(b.vz)*.3}if(b.z>zb){b.z=zb;b.vz=-abs(b.vz)*.3}
  }
  function bump(a,b){ // a is always a round one
    const [cx,cz,t]=nearest(b,a.x,a.z),dx=cx-a.x,dz=cz-a.z,d=hypot(dx,dz),r=a.r+b.r
    if(d>=r||d<1e-5)return
    const nx=dx/d,nz=dz/d,k=r-d,v=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz,w=b.mass/(a.mass+b.mass)
    a.x-=nx*k*w;a.z-=nz*k*w;b.x+=nx*k*(1-w);b.z+=nz*k*(1-w)
    if(v<0){a.vx+=nx*v*1.2*w;a.vz+=nz*v*1.2*w;kick(b,nx,nz,-v*1.2*(1-w),t)}
  }
  function wake(b,depth,dt){
    const m=hypot(b.x-b.lx,b.z-b.lz)
    if(m>.003&&m<.5){field.add(b.lx,b.lz,b.r*.75,depth);field.add(b.x,b.z,b.r*.75,-depth);b.lx=b.x;b.lz=b.z}
    else if(m>=.5){b.lx=b.x;b.lz=b.z}
  }
  function face(dt,rate=1){
    toy.spin+=(turn(atan2(me.x-toy.x,me.z-toy.z)-toy.yaw)*2.2*rate-toy.spin)*(1-exp(-2*dt))
  }
  // It waits. It gives way only when one is nearly there, and never leaves one behind.
  function guide(dt){
    const d=hypot(toy.x-me.x,toy.z-me.z),ahead=me.z-toy.z
    if(ahead<-.6&&me.z<8){lead.mode='stay';return}
    const moving=abs(lead.to-toy.z)>.06
    lead.still=me.speed<.08?lead.still+dt:0
    if(toy.z<=LAST+.3){if(d<1.05&&me.wet>.1)lead.mode='stay'}
    else if(me.wet>.1){
      if(d<1.4+.45*me.speed&&!moving){
        lead.to=max(LAST,toy.z-strides[min(lead.step++,strides.length-1)])
      }else if(d<1.6&&me.vz<-.2)lead.to=max(LAST,min(lead.to,me.z-2.2))
      if(!moving&&d>6)lead.to=min(toy.z+d-3.8,-1.9)
      // one who hesitates is met half a step of the way
      else if(!moving&&lead.still>5&&d>2.15){lead.to=toy.z+min(.45,d-2);lead.still=1.2}
    }
    const go=lead.to-toy.z,near=max(0,1.4-d),want=clamp(go*1.15,-max(.55+.05*lead.step,me.speed+near*3),.24)
    toy.vz+=(want-toy.vz)*(1-exp(-(2.6+12*near)*dt))
    const side=clamp(me.x*.42+.4*sin(toy.z*.5),-1.4,1.4)
    toy.vx+=((side-toy.x)*.42*min(1,abs(toy.vz)*2.2+.08)-toy.vx)*(1-exp(-2*dt))
    face(dt);settle(dt)
    // Beyond the duck the water is being walked in too.
    const v=max(0,-toy.vz)
    if(v>.13){
      lead.phase+=v*dt
      if(lead.phase>.42){
        lead.phase=0;lead.foot=-lead.foot
        const x=toy.x+lead.foot*.14,z=toy.z-1.02
        if(z>EXIT+1.8){field.add(x,z,.16,-.0085);field.add(x,z-.22,.16,.0085);say('wade',.5/(1+.22*d),{x,y:0,z})}
      }
    }
  }
  function settle(dt){
    const e=.19
    ride(toy,surface(toy.x,toy.z),(surface(toy.x+e,toy.z)-surface(toy.x-e,toy.z))/(2*e),(surface(toy.x,toy.z+e)-surface(toy.x,toy.z-e))/(2*e),dt)
  }
  // Walked away from, it comes along. It is old by now, and slower than whoever it
  // follows; it can be waited for.
  function tag(dt){
    const dx=me.x-toy.x,dz=me.z-toy.z,d=hypot(dx,dz)
    if(d>1.7&&me.wet>.05){
      const v=.68*min(1,(d-1.7)*.7),k=1-exp(-.9*dt)
      toy.vx+=(dx/d*v-toy.vx)*k;toy.vz+=(dz/d*v-toy.vz)*k;face(dt,.6)
    }
  }

  // In one's arms. Drag it and it turns; touch it again and it goes back where it belongs.
  let shown=-1
  const hold={turn:new T.Quaternion(),spin:new T.Vector2(),at:new T.Vector3(),wet:0,drip:0,from:new T.Quaternion(),mix:1,grab:null}
  const q1=new T.Quaternion(),q2=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3(),view=new T.Quaternion()
  const SEAT=[-2.02,-25.12]
  function take(){
    asks.pile.next=0
    lead.mode='held';toy.fall=false;toy.rest=null;toy.home=false;shown=0
    hold.at.copy(toy.o.position)
    // it arrives the way it was, and then turns to look at one
    hold.turn.copy(view).invert().multiply(toy.o.quaternion);hold.home=1.1;hold.spin.set(0,0);hold.wet=3.4;hold.drip=0
    field.add(toy.x,toy.z,.26,.02);field.add(toy.x,toy.z,.5,-.005);say('lift',.9)
  }
  function put(there){
    lead.mode='stay';toy.fall=true;toy.vy=0;toy.y=hold.at.y-toy.sit-shared.uLevel.value
    hold.from.copy(toy.o.quaternion);hold.mix=0
    v1.set(0,0,1).applyQuaternion(toy.o.quaternion);toy.yaw=atan2(v1.x,v1.z);toy.spin=0;toy.px=toy.pz=0
    toy.x=clamp(hold.at.x,-HALF+.22,HALF-.22);toy.z=clamp(hold.at.z,-25.75,3.75)
    toy.lx=toy.x;toy.lz=toy.z;toy.vx=me.vx*.4;toy.vz=me.vz*.4
    const dry=toy.z>ENTRY-.1||toy.z<EXIT+.1
    if(dry){
      if(there||hypot(toy.x-SEAT[0],toy.z-SEAT[1])<.62){toy.home=true;toy.from=hold.at.clone();toy.glide=0;toy.x=perch[0];toy.rest=perch[1]+.0045*size;toy.z=perch[2];toy.yaw=turned}
      else{toy.rest=DECK+.0045*size;toy.z=toy.z>0?max(toy.z,ENTRY+.22):min(toy.z,EXIT-.22)}
      toy.vx=toy.vz=0
    }
  }
  // generous: the chair, and what is just above it. The duck in one's arms is often in front of it
  const near=new T.Mesh(new T.BoxGeometry(.78,.95,.78),new T.MeshBasicMaterial());near.visible=false;near.position.set(perch[0],perch[1]-.02,perch[2]);scene.add(near)
  const play={
    get on(){return lead.mode==='held'},
    down(ray,e){
      // a touch on the pile, and it is put there; a touch on itself, and it is put down where one is
      const a=ray.intersectObject(toy.o,true)[0];near.updateMatrixWorld();const c=ray.intersectObject(near,false)[0],there=!!c&&c.distance<3
      if(there){hold.grab={x:e.clientX,y:e.clientY,far:0,pile:true,turns:!!a};return true}
      if(!a)return false
      hold.grab={x:e.clientX,y:e.clientY,far:0};hold.spin.set(0,0);return true
    },
    move(e){
      const g=hold.grab;if(!g||g.pile&&!g.turns)return
      const dx=e.clientX-g.x,dy=e.clientY-g.y;g.x=e.clientX;g.y=e.clientY;g.far+=abs(dx)+abs(dy)
      hold.home=0;hold.spin.set(dx*.0105,dy*.0105)
      revolve(hold.spin.x,hold.spin.y)
    },
    up(e){const g=hold.grab;if(g&&e?.cancelled)g.far=99;hold.grab=null;if(g&&g.far<8)put(g.pile)},
    key(){return false}
  }
  gear.play=play
  // on the pile when one looks at it, otherwise where one stands
  Object.defineProperty(gear,'held',{get:()=>lead.mode==='held'});gear.drop=ray=>{if(lead.mode!=='held')return null;near.updateMatrixWorld();const c=ray.intersectObject(near,false)[0];hold.grab=null;put(!!c&&c.distance<3);return {tone:'tap'}}
  function revolve(x,y){hold.turn.premultiply(q1.setFromAxisAngle(v1.set(0,1,0),x)).premultiply(q2.setFromAxisAngle(v2.set(1,0,0),y))}
  const FRONT=new T.Quaternion()
  function carry(cam,dt){
    view.copy(cam.quaternion)
    if(lead.mode!=='held')return
    if(!hold.grab){revolve(hold.spin.x,hold.spin.y);hold.spin.multiplyScalar(exp(-2.6*dt))}
    // left alone for a while it turns over by itself, once: it can be turned
    if(shown>=0&&shown<9&&(shown+=dt)>4){shown=9;if(!hold.grab)hold.spin.set(.055,.03)}
    if(hold.home>0){hold.home-=dt;hold.turn.slerp(FRONT.setFromEuler(new T.Euler(.12,-.38,0)),1-exp(-4*dt))}
    v1.set(0,-.05-.044*size,-.52-.196*size).applyQuaternion(cam.quaternion).add(cam.position)
    // never through a wall, never under the floor
    v1.x=clamp(v1.x,-HALF+.24,HALF-.24);v1.z=clamp(v1.z,-25.78,3.78);v1.y=max(v1.y,max(0,ground(v1.z))+.16)
    hold.at.lerp(v1,1-exp(-9*dt))
    toy.x=hold.at.x;toy.z=hold.at.z;toy.lx=toy.x;toy.lz=toy.z
    // it is the middle of the thing that stays put, not its feet
    toy.o.quaternion.copy(view).multiply(hold.turn)
    v2.set(0,.08*size,0).applyQuaternion(toy.o.quaternion)
    toy.o.position.copy(hold.at).sub(v2)
    hold.wet-=dt;hold.drip-=dt
    if(hold.wet>0&&hold.drip<0&&ground(toy.z)<0){
      hold.drip=.10+.5*(1-hold.wet/3.4)*(.4+Math.random())
      field.add(toy.x+(Math.random()-.5)*.26,toy.z+(Math.random()-.5)*.26,.055,-.006);if(Math.random()<.5)say('drip',.35+.5*Math.random(),{x:toy.x,y:0,z:toy.z})
    }
  }
  function sink(dt){
    toy.vy-=9.81*dt;toy.y+=toy.vy*dt
    const floor=toy.rest===null?surface(toy.x,toy.z)-.05:toy.rest-toy.sit-shared.uLevel.value
    if(toy.y>floor)return
    toy.fall=false
    if(toy.rest===null){const v=min(2.4,-toy.vy);field.add(toy.x,toy.z,.2,-.016*v);field.add(toy.x,toy.z,.42,.0036*v);toy.vy*=.35;say('tap',.8,toy);say('wade',.35,toy)}
    else{toy.y=floor;toy.vy=0;say('squeak',.5,toy)}
  }
  function substep(dt){
    time+=dt
    lead.free=lead.mode!=='lead'
    if(lead.mode==='lead')guide(dt)
    else if(lead.mode==='stay'){
      if(toy.fall)sink(dt)
      else if(toy.rest!==null&&toy.rest!==undefined)toy.vx=toy.vz=toy.spin=0
      else{tag(dt);drift(toy,dt);meet(toy,dt)}
    }
    for(const b of loose){drift(b,dt);meet(b,dt)}
    bump(hoop,bed);if(lead.mode!=='held'&&!toy.fall&&toy.rest==null){bump(toy,hoop);bump(toy,bed)}
    for(const b of all)if(b!==toy||lead.mode!=='held'){b.x+=b.vx*dt;b.z+=b.vz*dt;b.yaw+=b.spin*dt}
    if(lead.mode!=='held'&&!toy.fall&&toy.rest==null)wake(toy,.021,dt)
    wake(hoop,.007,dt);wake(bed,.008,dt)
    // legs push water ahead of them and leave a hollow behind
    const m=hypot(me.x-me.lx,me.z-me.lz)
    if(m>.004){
      if(m<.6&&me.wet>.03){const a=.027*min(1,me.wet*1.3);field.add(me.lx,me.lz,.2,a);field.add(me.x,me.z,.2,-a)}
      me.lx=me.x;me.lz=me.z
    }
    field.step()
  }
  const axis=new T.Vector3(),tilt=new T.Quaternion(),yaw=new T.Quaternion(),UP=new T.Vector3(0,1,0)
  function place(b,dt){
    if(b===toy&&lead.mode==='held')return
    b.o.position.set(b.x,b.y+shared.uLevel.value+b.sit,b.z)
    axis.set(-b.px*.9,1,-b.pz*.9).normalize()
    b.o.quaternion.copy(tilt.setFromUnitVectors(UP,axis)).multiply(yaw.setFromAxisAngle(UP,b.yaw))
    // onto the pile it goes in a small arc, and not at once
    if(b===toy&&toy.glide<1){toy.glide=min(1,toy.glide+dt/.62);const k=toy.glide*toy.glide*(3-2*toy.glide);b.o.position.x=toy.from.x+(b.x-toy.from.x)*k;b.o.position.z=toy.from.z+(b.z-toy.from.z)*k;b.o.position.y=max(b.o.position.y,toy.rest+.02+(toy.from.y-toy.rest)*(1-k)+.12*sin(k*PI)*(1-k))}
    if(b===toy&&hold.mix<1){hold.mix=min(1,hold.mix+dt/.45);b.o.quaternion.slerpQuaternions(hold.from,q1.copy(b.o.quaternion),hold.mix)}
  }
  // Let the room settle before anyone comes in.
  me.lx=me.x;me.lz=me.z;me.vx=me.vz=me.speed=0
  field.add(1.2,-6,.4,.01);field.add(-1,-14,.5,.012)
  for(let i=0;i<150;i++)substep(1/60)

  let sun
  const ball=(u,y,z,r)=>{v1.set(0,y,z).multiplyScalar(size).applyQuaternion(toy.o.quaternion).add(toy.o.position);u.value.set(v1.x,v1.y,v1.z,r*size)}
  function tick(t,cam,inTransit){
    const dt=previous===null?0:clamp(t-previous,0,.1);previous=t
    const eye=cam.position,moved=dt>0
    if(first&&!inTransit&&moved){
      first=false
      // Back through the far door: one is grown already, and it is where it was left.
      if(eye.z<-20&&p.stand){lead.mode='stay';toy.x=.35;toy.z=toy.lz=LAST;toy.lx=toy.x;toy.yaw=PI;far=LAST;age.value=1;grown(1)}
    }
    if(!inTransit&&moved){
      const jumped=hypot(eye.x-me.x,eye.z-me.z)>1.2
      me.vx=jumped?0:(eye.x-me.x)/dt;me.vz=jumped?0:(eye.z-me.z)/dt
      if(jumped){me.lx=eye.x;me.lz=eye.z}
      me.x=eye.x;me.z=eye.z;me.speed=hypot(me.vx,me.vz)
      me.wet=clamp(-ground(me.z)/DEPTH,0,1)
      if(jumped||me.wet<=.03)walked=0
      else{
        const pace=clamp(me.speed/2.7,0,1),stride=.49+.22*pace
        walked+=me.speed*dt
        if(walked>=stride){
          walked%=stride;foot=-foot
          gear.sound?.('ford',.42+.58*pace,foot*.16,{depth:me.wet,pace})
        }
      }
    }
    left=min(left+dt,.067)
    while(left>=1/60){left-=1/60;substep(1/60)}
    // Years go by with the length of the room, and only one way.
    far=min(far,toy.z)
    const years=clamp((-2.6-far)/(-2.6-LAST),0,1)
    age.value+=(max(age.value,years**1.25)-age.value)*(1-exp(-1.2*dt))
    grown(max((DUCK[0]-size)/(DUCK[0]-DUCK[1]),age.value))
    const breath=sin(time*2*PI/11.5)
    shared.uClock.value=time;shared.uCalm.value=calm(time);shared.uLevel.value=.009*breath
    plane.position.y=shared.uLevel.value
    // thin cloud goes by: slow, never quite the same twice
    const veil=.89+.075*sin(time*2*PI/19)+.035*sin(time*2*PI/31+1.3)
    shared.uSunRGB.value.fromArray(p.sunRGB).multiplyScalar(veil)
    sun??=scene.children.find(o=>o.isDirectionalLight);if(sun)sun.intensity=veil
    gi.uBounce.value=bounced.value*(.42+.58*veil)
    if(!inTransit)carry(cam,dt)
    if(!lock.open&&rests())lock.open=true
    for(const b of all)place(b,dt)
    ball(shared.uDuck,.045,-.004,.066);ball(shared.uHead,.118,.044,.045)
    shared.uRing.value.set(hoop.x,hoop.z,.40,.142)
    shared.uBoard.value.set(bed.x,bed.z,cos(bed.yaw),sin(bed.yaw))
    net.draw()
    if(!inTransit)nudge(t,cam)
    // It has stopped by the time one climbs out, and there is nothing left to fold.
    if(!inTransit&&moved&&me.z<EXIT+1.9)work.done=true
    if(gear.sound&&!work.done&&me.z<-4&&time>work.next){
      const dx=SEAT[0]-eye.x,dz=SEAT[1]-eye.z,d=hypot(dx,dz)
      work.next=time+4.6+2.2*Math.random();work.count++
      say('fold',3.1*clamp(1.08-d/23,0,1)**1.6,{x:SEAT[0],y:.64,z:SEAT[1]})
    }
    if(gear.sound&&time>quiet){quiet=time+2.6+3*Math.random();say('lap',.55+.6*Math.random(),{x:Math.random()<.5?-HALF:HALF,y:0,z:clamp(eye.z+Math.random()*6-3,EXIT,ENTRY)})}
  }
  function hit(ray,hover){
    if(lead.mode==='held')return hover&&ray.intersectObject(toy.o,true)[0]?toy:null
    const near=ray.intersectObjects(all.map(b=>b.o),true)[0]
    if(!near||near.distance>4.5)return null
    const b=all.find(q=>{let o=near.object;while(o&&o!==q.o)o=o.parent;return !!o})
    if(hover)return b
    // Once it has stopped giving way, it can be picked up.
    if(b===toy&&lead.mode==='stay'&&!toy.fall&&near.distance<3.2){take();asks.toy.done();return {tone:'squeak'}}
    // It is touched where it is: it dips, and the water carries the rest.
    b.vy-=.4;field.add(b.x,b.z,.24,-.014);field.add(b.x,b.z,.5,.0033)
    if(b!==toy){const d=ray.ray.direction,k=hypot(d.x,d.z)||1;b.vx+=d.x/k*.35;b.vz+=d.z/k*.35;b.spin+=(near.point.x-b.x)*1.2}
    return {tone:b===toy?'squeak':'tap',source:near.point}
  }
  tick.gear=gear;tick.state={work,toy,hoop,bed,lead,me,field,shared,net,age,hold,put,take}
  tick.dispose=()=>{nudge.dispose();net.dispose();field.map.dispose()}
  return tick
}
