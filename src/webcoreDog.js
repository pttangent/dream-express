import * as T from 'three'
import {FRONT,BACK} from './webcorePlan.js'
import {touch} from './webcorePage.js'

// It follows whoever walks here. A machine that was taught to be a dog: every joint a motor that goes to a
// place, stops, and goes to the next. Legs in pairs, as a dog trots, and the feet stay where they are put down.
const L1=.0646,L2=.0697   // hip to knee, knee to ground, metres
export function dog(scene,p,body,still){
  const g=new T.Group(),J={};body.traverse(o=>{if(o.isBone)J[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.userData.loose=true;o.castShadow=true}});g.add(body);g.name='機械狗';scene.add(g)
  const rest=Object.fromEntries(Object.entries(J).map(([k,b])=>[k,b.quaternion.clone()])),E=new T.Euler(),Q=new T.Quaternion(),set=(k,x,y=0,z=0)=>{J[k].quaternion.copy(rest[k]).multiply(Q.setFromEuler(E.set(x,y,z)))}
  // motors: they run at one speed and stop dead
  const m={},motor=(k,want,rate,dt)=>{const v=m[k]??=want;const d=want-v,s=rate*dt;return m[k]=Math.abs(d)<=s?want:v+Math.sign(d)*s}
  const q={x:.35,z:5.2,h:.32,r:.22,y:.17,kick:-9};let yaw=0,face=0,idle=0,last=null,speed=0,phase=0,put=0,nod=0,nodAt=0
  const clear=(x,zz)=>!p.obstacles.some(([a,b,c,d])=>x>a-.17&&x<c+.17&&zz>b-.17&&zz<d+.17)
  q.walk=(time,cam)=>{
    const dt=last===null?0:Math.min(.06,time-last);last=time;const dx=cam.position.x-q.x,dz=cam.position.z-q.z,d=Math.hypot(dx,dz),far=d>1.75||d>1.2&&idle===0;let want=0
    if(far){idle=0;want=Math.min(2.3,.30+d*.38);let ok=false
      for(const a of [0,.6,-.6,1.2,-1.2,1.9,-1.9]){const w=Math.atan2(dx,dz)+a,sp=Math.max(speed,.2)*dt,nx=q.x+Math.sin(w)*sp,nz=q.z+Math.cos(w)*sp;if(Math.abs(nx)<1.45&&nz>FRONT+.5&&nz<BACK-.3&&clear(nx+Math.sin(w)*.1,nz+Math.cos(w)*.1)){q.x=nx;q.z=nz;yaw=w;ok=true;break}}
      if(!ok)want=0}
    else idle+=dt
    speed+=(want-speed)*Math.min(1,dt*6);const turn=Math.atan2(Math.sin(yaw-face),Math.cos(yaw-face));face+=Math.max(-3.4*dt,Math.min(3.4*dt,turn))
    const going=!still&&(speed>.05||Math.abs(turn)>.12),stride=Math.min(.11,.045+speed*.034),rate=going?Math.max(1.4,speed/(stride*2)):0;phase+=dt*rate
    const tap=time-q.kick,glad=tap<2.4&&!still
    for(const [k,o,s] of [['FL',0,1],['BR',0,-1],['FR',.5,-1],['BL',.5,1]]){
      const u=(phase+o)%1,air=u>.62,a=air?(u-.62)/.38:u/.62;let fz=going?(air?-stride+2*stride*a:stride-2*stride*a)*(speed>.05?1:.3):0,up=going&&air?.030*Math.sin(a*Math.PI):0
      if(k[0]==='F'&&glad&&k==='FR'){up=.055+.018*Math.sin(tap*22);fz=.05}      // gives a paw
      if(going&&air&&a>.9&&put!==k){put=k;if(speed>.3)touch(q.x+Math.sin(face)*.1*(k[0]==='F'?1:-1),0,q.z+Math.cos(face)*.1*(k[0]==='F'?1:-1))}
      // two bones reach for a point: the usual triangle
      const h=L1+L2-.0045-up,r=Math.min(L1+L2-.0002,Math.hypot(h,fz)),kn=Math.PI-Math.acos((L1*L1+L2*L2-r*r)/(2*L1*L2)),hip=Math.atan2(fz,h)+Math.acos(Math.max(-1,Math.min(1,(L1*L1+r*r-L2*L2)/(2*L1*r))))*(k[0]==='F'?1:-1),bend=k[0]==='F'?-kn:kn
      set(k,-motor(k+'1',hip,16,dt));set(k+'2',-motor(k+'2',bend,20,dt))}
    if(time>nodAt){nodAt=time+1.6+Math.random()*3;nod=(Math.random()-.5)*.5}
    const to=Math.max(-1,Math.min(1,Math.atan2(Math.sin(Math.atan2(dx,dz)-face),Math.cos(Math.atan2(dx,dz)-face)))),tall=Math.min(.55,Math.atan2(cam.position.y-.25,Math.max(.7,d))*.62)
    set('head',still?0:motor('hx',going?-.05:-tall,2.2,dt),still?0:motor('hy',going?to*.3:to,2.8,dt),still?0:motor('hz',glad?.32:idle>1?nod:0,2.4,dt))
    set('tail',0,0,still?0:(glad?.75*Math.sign(Math.sin(tap*26)):going?.18*Math.sin(phase*6.28):idle<4?.5*Math.sign(Math.sin(time*9)):0)*.7)
    g.position.set(q.x,going?.004*Math.abs(Math.sin(phase*6.283)):0,q.z);g.rotation.y=face}
  return q
}
