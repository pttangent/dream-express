import * as T from 'three'
import {HALF,TOP,FRONT,GRASS,CEIL,LOW,HIGH,COPE,RIGHT,BIG,LIGHTS,lightAt,standing} from './weird.js'
// What the room does. On the grass there is a way in, and it stops. Whoever looks up for long enough finds that the
// ceiling was a floor all the time. On the marble there is a way on, and it stops as well; and the door is in the grass.
// All the while there are eyes. Under them one walks as through water; where none of them reaches, one is light.
const {clamp,lerp,smoothstep,damp}=T.MathUtils,PI=Math.PI
export const TALL=1.55
const STARE=.80,HOLD=.85,TURN=2.3,HEAVY=.57
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches
// where it stops: a rectangle, the way one was going in it, whether it is overhead
const ENDS=[[1.05,-7.1,HALF,-5.8,1,0,false],[-HALF,-1.75,-1.05,-.12,0,1,false],[-HALF,-12.2,-1.15,-10.64,-1,0,true]]
// the great one hangs over the glass; and for whoever has got as far as the grass by the door it comes round to the side window
const OVER=new T.Vector3(BIG[0],BIG[1],BIG[2]),PAST=new T.Vector3(8,11,-9),BESIDE=new T.Vector3(7.2,3.75,-14.05)
// The end of the last wall, for whoever has been through here before: from this x to the long wall it is open
export const GAP=.90+3*1.5/13
export function rules(p,{eyes,far,arrows,plants,doorway}){
  let trod=0,side=1,resilience=1,over=false,turn=null,held=0,last=null,tried=0,sound=()=>{},solved=false,opened=false,seen=0,blame=null,calm=0,round=0
  const cut=opened=>opened?GRASS.map((r,i)=>i===7?[r[0],r[1],GAP,r[3]]:r):GRASS
  const thick=(l,e)=>l.map(([a,b,c,d])=>[a-e,b-e,c+e,d+e]),rest=p.below.slice(GRASS.length)
  let solid=[]
  function build(){solid=[...cut(opened).map(([a,b,c,d])=>[a,0,b,c,LOW+COPE,d]),...CEIL.map(([a,b,c,d])=>[a,TOP-HIGH-COPE,b,c,TOP,d])]
    const was=p.below;p.below=[...thick(cut(opened),.03),...rest];if(p.obstacles===was)p.obstacles=p.below}
  build()
  // where one stood when it happened. They go on looking at that place
  const place=new T.Vector3(0,TALL,2),v=new T.Vector3(),ahead=new T.Vector3(),aim=new T.Object3D(),frustum=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere()
  function level(){over=false;turn=null;held=tried=seen=calm=round=0;blame=null;p.obstacles=p.below;for(const a of arrows)a.rotation.z=a.userData.roll}
  p.stand=(pos,dt,arriving)=>{if(arriving)level();const e=turn?reduced?Number(turn.k>=.5):smoothstep(turn.k,.04,.96):1;return lerp(TALL,TOP-TALL,turn?(over?1-e:e):over?1:0)}
  p.pace=()=>turn?0:lerp(1,HEAVY,seen)
  function tilt(cam,dt){
    const r=cam.rotation
    if(turn){
      turn.k=Math.min(1,turn.k+dt/(reduced?1.1:TURN))
      cam.position.x=lerp(turn.x,turn.to,reduced?Number(turn.k>=.5):smoothstep(turn.k,.1,.95))
      const s=over?-1:1,e=turn.k*turn.k*turn.k*(turn.k*(turn.k*6-15)+10),q=lerp(turn.from,s*PI,e)
      // the body comes round as it goes over, so that one lands facing the way one was going
      if(turn.k<1){
        if(reduced){if(turn.k<.5)r.set(turn.from,turn.yaw,over?PI:0);else r.set(0,turn.yaw,over?0:PI)}
        else r.set(q,turn.yaw+PI*smoothstep(turn.k,.15,.92),over?PI:0)
        return true}
      const yaw=turn.yaw;over=!over;turn=null;held=0;p.obstacles=over?p.above:p.below;r.set(0,yaw,over?PI:0);sound('land');return true
    }
    r.z=over?PI:0
    const {x,z}=cam.position,up=over?-r.x:r.x,to=over?p.below:p.above
    const free=!to.some(q=>x>q[0]-.3&&x<q[2]+.3&&z>q[1]-.3&&z<q[3]+.3)
    held=up>STARE&&free?held+dt:Math.max(0,held-dt*2)
    if(held>HOLD){turn={k:0,from:r.x,yaw:r.y,x,to:x};blame=null
      // whoever goes over at the edge of the glass is carried out onto it
      if(!over){const [a,b,c,d]=lightAt(LIGHTS[0]);if(z>c&&z<d)turn.to=clamp(x,a+.5,b-.5)}
      if(!over)place.set(x,TALL*.6,z);sound('turn')}
    return false
  }
  // does anything solid stand between two places
  function hidden(a,b){
    for(const q of solid){let t0=0,t1=1
      for(let k=0;k<3&&t0<=t1;k++){const o=a.getComponent(k),d=b.getComponent(k)-o,lo=q[k],hi=q[k+3];if(Math.abs(d)<1e-6){if(o<lo||o>hi)t0=2;continue}
        const u=(lo-o)/d,w=(hi-o)/d;t0=Math.max(t0,Math.min(u,w));t1=Math.min(t1,Math.max(u,w))}
      if(t0<=t1)return true}
    return false}
  // the one outside has to look in by the glass, or by the window beside the door
  function lookedIn(a,b){
    if(a.y>TOP+.3){const k=(TOP-a.y)/(b.y-a.y),x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k;if(LIGHTS.some(l=>{const [x0,x1,z0,z1]=lightAt(l);return x>x0&&x<x1&&z>z0&&z<z1}))return true}
    if(a.x>HALF){const k=(HALF-a.x)/(b.x-a.x),y=a.y+(b.y-a.y)*k,z=a.z+(b.z-a.z)*k;return RIGHT.some(([z1,z0,y0,y1])=>z>z0-.2&&z<z1+.2&&y>y0-.2&&y<y1+.2)}
    return false}
  const gaze=new T.Vector3(),line=new T.Vector3()
  function weight(o,c){
    if(!o.visible||!frustum.containsPoint(o.position))return 0
    const u=o.userData,d=line.copy(c).sub(o.position).length();line.divideScalar(d);o.getWorldDirection(gaze)
    const on=smoothstep(gaze.dot(line),.90,.98)*(u.far?1:1-smoothstep(d,2.4,4.4));if(on<.01)return 0
    if(u.far?!lookedIn(o.position,c):false)return 0
    return hidden(u.far?v.copy(o.position).addScaledVector(line,u.r):o.position,c)?0:on}
  function tick(t,cam,transit){
    if(!cam)return
    const dt=clamp(t-(last??t),0,.1);last=t
    cam.updateMatrixWorld();frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));cam.getWorldDirection(ahead)
    const c=cam.position,gone=over||turn&&turn.k>.15,flat=Math.hypot(ahead.x,ahead.z)||1
    // One has come to where it stops. They all know, and let go when one turns round
    if(!turn&&!transit){
      const end=ENDS.find(([a,b,q,d,,,up])=>up===over&&c.x>a&&c.x<q&&c.z>b&&c.z<d),toward=end?(ahead.x*end[4]+ahead.z*end[5])/flat:-1
      calm=end&&toward>-.2?calm:Math.max(0,calm-dt)
      if(end&&!blame&&calm<=0&&toward>.1&&!(opened&&!over)){blame={k:0,end,from:eyes.map(o=>o.quaternion.clone())};calm=1.2
        const nearest=eyes.reduce((a,b)=>a.position.distanceToSquared(c)<b.position.distanceToSquared(c)?a:b)
        sound('stare',1,nearest.position)}
      else if(blame&&(end!==blame.end||toward<-.35)){blame=null;calm=1.2;sound('release')}
    }
    if(blame)blame.k+=dt
    // --- where the great one is
    const near=solved&&!over&&!turn&&c.z<-9.6?1:0;if(round!==near)round=reduced?near:clamp(round+(near-round>0?1:-1)*dt/6.5,0,1)
    const big=eyes.at(-1),e=round*round*(3-2*round);if(big.userData.at!==e){big.userData.at=e
      big.position.copy(OVER).multiplyScalar((1-e)*(1-e)).addScaledVector(PAST,2*e*(1-e)).addScaledVector(BESIDE,e*e);for(const o of far)o.position.copy(o.userData.home).add(big.position).sub(OVER)}
    eyes.forEach((o,i)=>{
      const u=o.userData
      // the one outside is never fooled. It is heavy, and takes its time
      if(u.far){v.copy(c);if((u.next??0)<t){u.next=t+1.2+2.6*Math.random();u.jx=(Math.random()-.5)*.5;u.jy=(Math.random()-.5)*.5}v.x+=u.jx;v.z+=u.jy
        aim.position.copy(o.position);aim.lookAt(v);o.quaternion.slerp(aim.quaternion,dt?1-Math.exp(-dt*(transit?5:2.1)):1);o.updateMatrixWorld();u.set()
        u.u.uPupil.value=damp(u.u.uPupil.value,(over?.50:.36)-(blame?.05:0),1.1,dt);return}
      if(blame){
        aim.position.copy(o.position);aim.lookAt(c);const k=reduced?1:smoothstep(blame.k,0,.30)
        if(k<1)o.quaternion.slerpQuaternions(blame.from[i],aim.quaternion,k);else o.quaternion.slerp(aim.quaternion,1-Math.exp(-dt*16))
        o.updateMatrixWorld();u.set();u.u.uPupil.value=damp(u.u.uPupil.value,.17,9,dt);u.shy=u.met=null;return}
      v.copy(o.position).sub(c);const d=v.length(),off=v.normalize().angleTo(ahead)
      // met by a look it holds it for a while; then it looks up, and stays with that a moment
      if(!gone&&off<.13+Math.atan(u.r/d)*.8&&d<9){u.met??=t;if(t-u.met>2.1&&t>(u.shy??-9)+4){u.shy=t+1.5}}else if(u.met!=null&&t>u.met+3)u.met=null
      const shy=!gone&&t<(u.shy??-1);if(!shy&&u.shy!=null&&t>u.shy&&u.met!=null&&t-u.met>5)u.met=t
      if(gone)v.copy(place)
      else if(shy){const h=Math.hypot(c.x-o.position.x,c.z-o.position.z)||1;v.set(o.position.x+(c.x-o.position.x)/h*2.4,o.position.y+3.1,o.position.z+(c.z-o.position.z)/h*2.4)}
      else v.copy(c)
      // an eye is never quite still
      if((u.next??0)<t){u.next=t+.35+1.6*Math.random();u.jx=(Math.random()-.5)*.055;u.jy=(Math.random()-.5)*.04}
      v.x+=(u.jx||0)*d;v.y+=(u.jy||0)*d
      aim.position.copy(o.position);aim.lookAt(v);o.quaternion.slerp(aim.quaternion,dt?1-Math.exp(-dt*(shy?11:gone?2.2:8)):1);o.updateMatrixWorld();u.set()
      u.u.uPupil.value=damp(u.u.uPupil.value,gone?.27:shy?.24:clamp(.50-.035*d,.28,.46),3.2,dt)
    })
    // --- how much of that lies on one
    {let free=1;if(!transit)for(const o of eyes)free*=1-weight(o,c);if(free===1)seen=0;else seen+=(1-free-seen)*(dt?1-Math.exp(-dt*5.5):0);if(seen<.002)seen=0}
    // One has stood where it stops. After that no arrow points along the ground; but nobody ever sees one change its mind.
    if(!over&&!transit&&(c.z<-5.8&&c.z>-7.1&&c.x>.2||c.x<-1.05&&c.z<-.12&&c.z>-1.9))tried+=dt
    if(over)tried=9
    if(tried>1.2&&!opened)for(const a of arrows){ball.center.copy(a.position);ball.radius=.6;if(a.rotation.z!==PI/2&&!frustum.intersectsSphere(ball))a.rotation.z=PI/2}
    if(!over&&!turn&&!transit&&c.z<GRASS[7][1]-.15)solved=true
    const l=Math.hypot(c.x-step.x,c.z-step.y)
    step.set(c.x,c.z)
    if(!transit&&!turn&&dt&&l<1){
      trod+=l
      if(trod>.66-.08*seen){
        trod=0;side=-side
        const cover=standing(c.x,c.z)*resilience,pace=clamp(l/dt/2.5,0,1)
        sound(over?'marble':'grass',.87+.26*Math.random(),seen,{cover,pace,side})
      }
    }else trod=0
    // One's own steps stay in the grass
    if(plants){plants.push=gone?0:1;plants.stand.wide=gone;if(!over&&!turn&&!transit&&dt)tread(c)}
  }
  const was=new T.Vector2(1e9,0),step=new T.Vector2(1e9,0)
  function tread(c){
    if(Math.hypot(c.x-was.x,c.z-was.y)<.06)return
    const dx=c.x-was.x,dz=c.z-was.y,l=Math.hypot(dx,dz);was.set(c.x,c.z);if(l>1)return
    let blades=0,spring=0
    for(const q of plants.stand.list){
      const a=q.x-c.x,b=q.z-c.z;if(a>.3||a<-.3||b>.3||b<-.3)continue
      const d=a*a+b*b;if(d>.075)continue
      // The return trip is quieter where these same blades were crushed.
      spring+=q.low??1;blades++
      if((q.low??1)<.34)continue
      const k=d<.03?.72:.86;q.low=(q.low??1)*k
      // pressed down, and over in the way one was going
      const h=Math.hypot(q.m[4],q.m[5],q.m[6]);q.m[4]+=dx/l*h*.16;q.m[6]+=dz/l*h*.16;for(let i=4;i<7;i++)q.m[i]*=k;q.g[1]*=k;plants.stand.changed(q)
    }
    resilience=blades?spring/blades:0
  }
  const pass=()=>{if(!opened){opened=true;build();doorway()}}
  const gear={
    speaks:true,listen:true,set sound(f){sound=f},tilt,hit:()=>null,
    lock:{get open(){return solved},skip(){solved=true;pass()},known:pass,tried(){return over}},
    get over(){return over},get turning(){return !!turn},get tried(){return tried},get pace(){return seen},get seen(){return seen},get blame(){return !!blame},get round(){return round},
    get past(){return opened},looks:c=>eyes.map(o=>weight(o,c)),lookedIn,
    // whoever does not want to be turned over: it grows light, and one stands on the other side
    eyes(e){if(reduced&&turn)e.white=Math.max(e.white,smoothstep(1-Math.abs(turn.k*2-1),0,.8))}
  }
  return {tick,gear,level}
}
