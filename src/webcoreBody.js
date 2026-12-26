import * as T from 'three'
import {WIDTH,FRONT,BACK} from './webcorePlan.js'
import {MATTER} from './webcoreMatter.js'

// Weight. Whatever is loose in the room obeys the same few rules: it falls at 9.81, it turns about
// its own centre, it slides as far as its material lets it and bounces as high. The figures come from
// webcoreMatter.js. Bodies touch the world with a handful of points on their surface; two bodies
// touch when a point of one is inside the shape of the other.
const G=9.81,H=1/120,HW=WIDTH/2,v=new T.Vector3(),r=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3(),rel=new T.Vector3(),tan=new T.Vector3(),cr=new T.Vector3(),tq=new T.Vector3(),J=new T.Vector3(),dq=new T.Quaternion(),iq=new T.Quaternion()
export class Bodies{
  constructor(solids){this.solids=solids;this.list=[];this.left=0;this.walker={p:new T.Vector3(),v:new T.Vector3(),on:false};this.noise=()=>{}}
  // shape: {ball:r} | {box:[hx,hy,hz]} | {drum:[r bottom, r top, half height]}; hollow: share of the volume that is really there
  add(mesh,shape,of,{hollow=1,at=[0,1,0],turn=[0,0,0],low=0,kg}={}){
    const m=MATTER[of],b={mesh,shape,of,grip:m.grip,spring:m.spring,p:new T.Vector3(...at),q:new T.Quaternion().setFromEuler(new T.Euler(...turn,'YXZ')),v:new T.Vector3(),w:new T.Vector3(),rest:0,asleep:false,pts:[],low,hit:0};let vol,I
    if(shape.ball){const R=shape.ball;vol=4.189*R**3;I=[.4,.4,.4].map(k=>k*R*R*(hollow<.5?1.67:1));b.r=R}
    else if(shape.box){const [a,c,d]=shape.box;vol=8*a*c*d;I=[(c*c+d*d)/3,(a*a+d*d)/3,(a*a+c*c)/3];b.r=Math.hypot(a,c,d);for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])b.pts.push(new T.Vector3(x*a,y*c,z*d));if(Math.max(a,c,d)>.08)for(const [x,y,z] of [[1,0,0],[0,1,0],[0,0,1]])for(const s of [-1,1])b.pts.push(new T.Vector3(s*x*a,s*y*c,s*z*d))}
    else{const [R0,R1,h]=shape.drum,R=(R0+R1)/2;vol=3.142*R*R*h*2;const k=(3*R*R+4*h*h)/12;I=[k,R*R/2,k];b.r=Math.hypot(Math.max(R0,R1),h);for(let i=0;i<10;i++){const a=i*.6283;b.pts.push(new T.Vector3(R0*Math.cos(a),-h,R0*Math.sin(a)),new T.Vector3(R1*Math.cos(a),h,R1*Math.sin(a)))}}
    b.m=kg??Math.max(.004,vol*1000*m.kg*hollow);b.im=1/b.m;b.ii=new T.Vector3(...I.map(k=>1/(b.m*Math.max(k,1e-5))));this.list.push(b);this.show(b);return b
  }
  wake(b){b.asleep=false;b.rest=0}
  show(b){b.mesh.position.copy(b.p);b.mesh.quaternion.copy(b.q);b.mesh.matrixWorldNeedsUpdate=true}
  // angular response of b to an impulse at lever r along n
  spin(b,lever,dir,out){out.copy(lever).cross(dir).applyQuaternion(iq.copy(b.q).invert()).multiply(b.ii).applyQuaternion(b.q);return out}
  // one contact: p in the world, n away from what is touched, depth, and what is touched
  touch(b,p,n,depth,o,grip,spring){
    r.subVectors(p,b.p);v.copy(b.w).cross(r).add(b.v);let ro;if(o){ro=J.subVectors(p,o.p).clone();v.sub(q.copy(o.w).cross(ro).add(o.v))}
    const vn=v.dot(n);let k=b.im+cr.copy(this.spin(b,r,n,tq)).cross(r).dot(n);if(o)k+=o.im+cr.copy(this.spin(o,ro,n,tq)).cross(ro).dot(n)
    const push=vn<-.35?-spring*vn:0,j=Math.max(0,(-vn+push+Math.min(1.2,Math.max(0,depth-.0008)*28))/k)
    if(j>0){this.kick(b,r,n,j);if(o)this.kick(o,ro,n,-j)}
    tan.copy(v).addScaledVector(n,-vn);const s=tan.length()
    if(s>1e-4&&j>0){tan.multiplyScalar(-1/s);let kt=b.im+cr.copy(this.spin(b,r,tan,tq)).cross(r).dot(tan);if(o)kt+=o.im+cr.copy(this.spin(o,ro,tan,tq)).cross(ro).dot(tan);const t=Math.min(s/kt,grip*j);const d=tan.clone();this.kick(b,r,d,t);if(o)this.kick(o,ro,d,-t)}
    if(vn<-.5&&!b.asleep)b.hit=Math.max(b.hit,-vn)
  }
  kick(b,lever,dir,j){b.v.addScaledVector(dir,j*b.im);b.w.addScaledVector(this.spin(b,lever,dir,tq),j)}
  // how deep a world point is in b's shape; n is the way out
  inside(b,p,out){
    q.subVectors(p,b.p);const R=b.shape
    if(R.ball){const l=q.length();if(l>=R.ball)return 0;out.copy(q).divideScalar(l||1);return R.ball-l}
    iq.copy(b.q).invert();q.applyQuaternion(iq)
    if(R.box){const [a,c,d]=R.box,x=a-Math.abs(q.x),y=c-Math.abs(q.y),z=d-Math.abs(q.z);if(x<=0||y<=0||z<=0)return 0;if(x<y&&x<z)out.set(Math.sign(q.x),0,0);else if(y<z)out.set(0,Math.sign(q.y),0);else out.set(0,0,Math.sign(q.z));out.applyQuaternion(b.q);return Math.min(x,y,z)}
    const [R0,R1,h]=R.drum,y=h-Math.abs(q.y);if(y<=0)return 0;const l=Math.hypot(q.x,q.z),e=(R0+(R1-R0)*(q.y+h)/(2*h))-l;if(e<=0)return 0
    if(R.open&&e>.03)return 0                              // a bin has room inside
    if(y<e&&!R.open)out.set(0,Math.sign(q.y),0);else out.set(q.x/(l||1),0,q.z/(l||1));out.applyQuaternion(b.q);return Math.min(e,R.open?e:y)
  }
  world(b,p){
    if(p.y<0)this.touch(b,p,n.set(0,1,0),-p.y,null,b.grip,b.spring)
    if(p.x>HW-.02)this.touch(b,p,n.set(-1,0,0),p.x-HW+.02,null,b.grip,b.spring);else if(p.x<-HW+.02&&!(p.z<-8.6&&p.z>-14))this.touch(b,p,n.set(1,0,0),-HW+.02-p.x,null,b.grip,b.spring)
    if(p.z>BACK-.03)this.touch(b,p,n.set(0,0,-1),p.z-BACK+.03,null,b.grip,b.spring);else if(p.z<FRONT+.06)this.touch(b,p,n.set(0,0,1),FRONT+.06-p.z,null,b.grip,b.spring)
    for(const s of this.solids){if(p.x<=s[0]||p.x>=s[3]||p.y>=s[4]||p.y<=s[1]||p.z<=s[2]||p.z>=s[5])continue
      const d=[p.x-s[0],s[3]-p.x,p.z-s[2],s[5]-p.z,s[4]-p.y,s[1]>.02?p.y-s[1]:9],i=d.indexOf(Math.min(...d));n.set(i===0?-1:i===1?1:0,i===4?1:i===5?-1:0,i===2?-1:i===3?1:0);this.touch(b,p,n,Math.min(d[i],.03),null,b.grip,b.spring)}
    const w=this.walker;if(w.on&&p.y<1.3){const dx=p.x-w.p.x,dz=p.z-w.p.z,l=Math.hypot(dx,dz);if(l<.24){n.set(dx/(l||1),0,dz/(l||1));const vn=(b.v.x-w.v.x)*n.x+(b.v.z-w.v.z)*n.z;const j=Math.max(0,-vn*.9+(.24-l)*5);this.wake(b);r.subVectors(p,b.p);r.y*=.4;this.kick(b,r,n,Math.min(j,2.2)*b.m*Math.min(1,9/b.m)*.5)}}
  }
  step(){
    const L=this.list,P=[];
    for(const b of L){if(b.off)continue
      if(this.walker.on&&b.asleep&&this.walker.v.lengthSq()>.01&&Math.hypot(b.p.x-this.walker.p.x,b.p.z-this.walker.p.z)<.26+b.r)this.wake(b);if(b.asleep)continue
      b.v.y-=G*H;const air=b.im*b.r*b.r*.9;b.v.multiplyScalar(1-Math.min(.2,H*(.02+air*b.v.length())));b.w.multiplyScalar(1-H*.5)}
    for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++){const a=L[i],b=L[k];if(a.off||b.off||a.asleep&&b.asleep)continue;const R=a.r+b.r;if(a.p.distanceToSquared(b.p)<R*R)P.push(a,b)}
    for(let it=0;it<3;it++){
      for(const b of L){if(b.asleep||b.off)continue;if(b.shape.ball){for(const d of BALL)this.world(b,cr2.copy(b.p).addScaledVector(d,b.shape.ball))}else for(const c of b.pts)this.world(b,cr2.copy(c).applyQuaternion(b.q).add(b.p))}
      for(let i=0;i<P.length;i+=2)this.pair(P[i],P[i+1])
    }
    for(const b of L){if(b.asleep||b.off)continue
      const top=b.w.length();if(top>40)b.w.multiplyScalar(40/top);const fast=b.v.length();if(fast>9)b.v.multiplyScalar(9/fast)
      b.p.addScaledVector(b.v,H);dq.set(b.w.x*H/2,b.w.y*H/2,b.w.z*H/2,0).multiply(b.q);b.q.set(b.q.x+dq.x,b.q.y+dq.y,b.q.z+dq.z,b.q.w+dq.w).normalize()
      const e=b.v.lengthSq()+b.w.lengthSq()*b.r*b.r;if(e<.0035){b.rest+=H;b.v.multiplyScalar(.96);b.w.multiplyScalar(.94);if(b.rest>.5){b.asleep=true;b.v.set(0,0,0);b.w.set(0,0,0)}}else b.rest=Math.max(0,b.rest-H*3)}
  }
  pair(a,b){
    const go=(x,y)=>{if(x.shape.ball){m1.subVectors(y.p,x.p).normalize();cr2.copy(x.p).addScaledVector(m1,x.shape.ball);const d=this.inside(y,cr2,n2);if(d>0)this.meet(x,y,d)}else for(const c of x.pts){cr2.copy(c).applyQuaternion(x.q).add(x.p);const d=this.inside(y,cr2,n2);if(d>0)this.meet(x,y,d)}}
    go(a,b);if(!(a.shape.ball&&b.shape.ball))go(b,a)
  }
  meet(x,y,d){if(x.asleep)this.nudge(x,y);if(y.asleep)this.nudge(y,x);const sx=x.im,sy=y.im,ix=x.ii,iy=y.ii;if(x.asleep){x.im=0;x.ii=ZERO}if(y.asleep){y.im=0;y.ii=ZERO}this.touch(x,cr2,n.copy(n2),Math.min(d,.02),y,Math.min(x.grip,y.grip),Math.min(x.spring,y.spring));x.im=sx;y.im=sy;x.ii=ix;y.ii=iy}
  nudge(b,by){if(by.v.lengthSq()>.02)this.wake(b)}
  // visitor: position and velocity of whoever walks here
  run(dt,cam,moving){
    const w=this.walker;if(dt>0){w.v.set((cam.position.x-w.p.x)/dt,0,(cam.position.z-w.p.z)/dt);if(w.v.length()>6)w.v.set(0,0,0)}w.p.copy(cam.position);w.on=moving
    this.left=Math.min(.05,this.left+dt);while(this.left>=H){this.step();this.left-=H}
    for(const b of this.list){if(b.off)continue;if(!b.asleep||!b.shown){this.show(b);b.shown=b.asleep}if(b.hit>0){this.noise(b,b.hit);b.hit=0}}
  }
  throwUp(b,cam){
    if(b.home){b.v.set((b.home.x-b.p.x)*2.6,1.55,(b.home.z-b.p.z)*2.6);b.w.set(0,(Math.random()-.5)*2.4,0);this.wake(b);return}
    // (things with a home are picked up for a look and put back)
    this.wake(b);const a=Math.atan2(b.p.x-cam.position.x,b.p.z-cam.position.z);b.v.add(v.set(Math.sin(a)*1.1,2.5+Math.min(1,.2/b.m),Math.cos(a)*1.1));b.w.add(v.set(4*Math.cos(a),1.5,-4*Math.sin(a)).multiplyScalar(Math.min(1.6,.12/b.r)))}
}
const BALL=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[.7,-.7,0],[-.7,-.7,0],[0,-.7,.7],[0,-.7,-.7],[0,1,0]].map(a=>new T.Vector3(...a)),cr2=new T.Vector3(),n2=new T.Vector3(),m1=new T.Vector3(),ZERO=new T.Vector3()
