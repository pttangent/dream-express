// Metres, Y-up. This rig is what pushes the balls aside; nobody sees it.
// Motion is parameterised by distance, not time, to keep the planted shoe
// still in world space for the support phase of each step.
import {pad} from './padLayout.js'
import {Vector3} from 'three'
const tau=Math.PI*2
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const ease=x=>x*x*(3-2*x)
const point=()=>new Vector3()
const segment=(a,b,r)=>({a,b,r,prevA:point(),prevB:point(),va:point(),vb:point()})
function leg(sign){
  const hip=point(),knee=point(),ankle=point(),toe=point()
  const shapes=[segment(hip,knee,.101),segment(knee,ankle,.079),segment(ankle,toe,.073)]
  return {sign,hip,knee,ankle,toe,shapes,phase:0,swing:0,heel:0}
}
export class Gait{
  constructor(){
    this.legs=[leg(-1),leg(1)]
    this.shapes=this.legs.flatMap(l=>l.shapes)
    this.hips=point();this.chest=point();this.neck=point();this.head=point()
    this.shapes.push(segment(this.hips,this.chest,.158),segment(this.neck,this.head,.102))
    this.phase=0;this.yaw=0;this.weight=0;this.speed=0;this.run=0
    this.ready=false;this.moving=false
    this.forward=point();this.right=point()
    this.delta=point();this.bend=point()
  }
  advance(x,z,ux,uz,dt){
    const speed=Math.sqrt(ux*ux+uz*uz),travel=Math.min(speed,4.1)
    const moving=travel>.015
    const old=this.weight
    const reset=!this.ready||Math.hypot(x-this.x,z-this.z)>.3
    if(moving){
      const angle=Math.atan2(-ux,-uz),diff=angle-this.yaw
      this.yaw+=reset?diff:clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-dt*10.4,dt*10.4)
    }
    this.weight+=(Number(moving)-this.weight)*(1-Math.exp(-dt*(moving?16:10)))
    if(!moving&&this.weight<.003)this.weight=0
    this.speed=travel;this.run+=(clamp((travel-2.3)/1.28,0,1)-this.run)*(1-Math.exp(-dt*11))
    this.moving=moving||!!old
    const cycle=1.268+.313*this.run
    this.phase=(this.phase+travel*dt/cycle)%1
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    this.forward.set(-s,0,-c);this.right.set(c,0,-s)
    const w=this.weight,shift=.018*Math.sin(tau*this.phase)*w
    this.hips.set(x,pad.height+.92-w*(.022+.012*Math.cos(2*tau*this.phase)+this.run*.024),z).addScaledVector(this.right,shift)
    const tilt=.029+.10*w+.074*this.run
    this.chest.copy(this.hips).addScaledVector(this.forward,tilt*.42);this.chest.y+=.418
    this.neck.copy(this.chest).addScaledVector(this.forward,.027+tilt*.14);this.neck.y+=.149
    this.head.copy(this.neck).addScaledVector(this.forward,tilt*.16);this.head.y+=.156
    this.x=x;this.z=z
    for(const l of this.legs){
      const {sign,hip,knee,ankle,toe}=l
      const phase=l.phase=(this.phase+(sign<0?.5:0))%1
      const contact=.52-this.run*.09,span=cycle*contact
      const swing=l.swing=clamp((phase-contact)/(1-contact),0,1)
      // Lift the heel first, recover the foot under the knee, then plant.
      const lift=Math.sin(Math.PI*swing)
      const travelZ=(phase<contact?(.5-phase/contact):ease(swing)-.5)*span
      const stanceOffset=(1-w)*.037*sign
      const taper=1-.37*w
      hip.copy(this.hips).addScaledVector(this.right,sign*.094)
      hip.y+=.009*Math.sin(tau*phase)*w
      ankle.set(x,pad.height+.080+w*lift*(.144+.095*this.run),z)
        .addScaledVector(this.right,sign*(.09*taper+.029))
        .addScaledVector(this.forward,travelZ*w+stanceOffset)
      l.heel=w*lift*(1-swing)*(.74+this.run*.36)
      toe.copy(ankle).addScaledVector(this.forward,.154*Math.cos(l.heel)).addScaledVector(this.right,.009*sign)
      toe.y-=.013+.122*Math.sin(l.heel)
      // Two-bone IK. Bend the knee in a vertical plane aligned to travel.
      const delta=this.delta.subVectors(ankle,hip)
      const d=delta.length(),a=.454,b=.432
      delta.multiplyScalar(1/Math.max(d,.001))
      const mid=clamp((a*a-b*b+d*d)/(2*d),0,a)
      const height=Math.sqrt(Math.max(0,a*a-mid*mid))
      const bend=this.bend.copy(this.forward).addScaledVector(delta,-delta.dot(this.forward)).normalize()
      knee.copy(hip).addScaledVector(delta,mid).addScaledVector(bend,height)
    }
    for(const k of this.shapes){
      if(reset){k.va.setScalar(0);k.vb.setScalar(0)}
      else{
        k.va.subVectors(k.a,k.prevA).multiplyScalar(1/dt).clampLength(0,6.1)
        k.vb.subVectors(k.b,k.prevB).multiplyScalar(1/dt).clampLength(0,6.1)
      }
      k.prevA.copy(k.a);k.prevB.copy(k.b)
      k.dx=k.b.x-k.a.x;k.dy=k.b.y-k.a.y;k.dz=k.b.z-k.a.z
      k.inv=1/Math.max(.00001,k.dx*k.dx+k.dy*k.dy+k.dz*k.dz)
      k.lo=Math.min(k.a.y,k.b.y)-k.r-.085;k.hi=Math.max(k.a.y,k.b.y)+k.r+.085
    }
    this.ready=true
  }
}
