import {ROOM,NET_END} from './webcorePlan.js'
import {tint} from './webcoreTint.js'

const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches
export function entry(p){
  const air=[...p.air],purple=[.16,.055,.24]
  let inside=null,k=0,last=0,sound=()=>{},heard=-Infinity
  tint.front.value=99
  tint.edge.value=calm?0:1
  return {get blue(){return k>=.5},set sound(f){sound=f},
    skip(){inside=true;k=1;tint.front.value=99;p.air.splice(0,3,...air)},
    tick(time,cam,transit){
      const {x,y,z}=cam.position,next=z<ROOM.z0&&z>NET_END
      const dt=Math.max(0,time-last);last=time
      if(inside===null||transit||calm)k=Number(next)
      if(next!==inside){
        if(inside!==null&&!transit&&next&&time-heard>1.75){sound('doorfly');heard=time}
        // Keep the same centre if the visitor reverses mid-wave.
        if(k===0||k===1)tint.from.value.set(x,y-.3,z)
        inside=next
      }
      k=Math.max(0,Math.min(1,k+(inside?1:-1)*dt/.58))
      tint.front.value=k===1?99:Math.floor(18*k*k*2.5)/2.5
      for(let i=0;i<3;i++)p.air[i]=purple[i]+(air[i]-purple[i])*k
    },
    dispose(){tint.front.value=99;p.air.splice(0,3,...air)}}
}
