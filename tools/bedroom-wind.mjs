import {airFlow} from '../src/bedroomAir.js'
import {hems,panelShape} from '../src/bedroomDrapes.js'
import assert from 'node:assert/strict'
// Counterfactual test: evaluate the same cloth with exactly the same
// sash draft at the same time. Only the fan's power and direction change.
function run(index,s,fps=60){
  const trials=[['off',0,0],['low',1,0],['high',3,0],['away',3,1],['sweep',3,2]].map(([name,power,mode])=>{
    const air=airFlow()
    air.adjust(power)
    air.state.swing=mode===1?Math.PI/2:-Math.PI/2
    air.state.sweeping=mode===2;air.state.power=power===0?0:power===1?.46:1
    const cloth=panelShape(hems(index,s))
    return {name,air,cloth,peak:0,last:0,displacement:0,peakPressure:0,maxX:0,maxZ:0,after:0,highAt:0}
  })
  for(let step=0;step<14*fps;step++){
    const t=step/fps
    for(const a of trials){
      const {air,cloth}=a
      if(step===9*fps)air.adjust(0)
      air.tick(t);cloth.strip.tick(t,air)
      a.peakPressure=Math.max(a.peakPressure,cloth.strip.impulse)
      if(step%Math.max(1,Math.round(fps/12))!==0)continue
      cloth.deform()
      const base=trials[0].cloth.mesh.attributes.position
      const v=cloth.mesh.attributes.position
      let delta=0
      for(let k=0;k<base.count;k++){
        const dx=v.getX(k)-base.getX(k),dy=v.getY(k)-base.getY(k),dz=v.getZ(k)-base.getZ(k)
        const distance=Math.hypot(dx,dy,dz)
        if(distance>a.peak){a.peak=distance;a.highAt=+t.toFixed(3)}
        a.maxX=Math.max(a.maxX,Math.abs(dx));a.maxZ=Math.max(a.maxZ,Math.abs(dz))
        if(k<=cloth.mesh.parameters.widthSegments)assert(distance<.00001)
        delta=Math.max(distance,delta)
      }
      if(step>=13*fps)a.after=Math.max(a.after,delta)
    }
  }
  const rows=trials.map(a=>({test:a.name,load:+a.peakPressure.toFixed(2),mm:Math.round(a.peak*1e3),
    x:Math.round(a.maxX*1e3),z:Math.round(a.maxZ*1e3),peakAt:a.highAt,off4s:+(a.after*1000).toFixed(2)}))
  console.log({index,s,fps,rows})
  if(!index&&s===-1){
    const [,low,high,away,sweep]=trials
    assert(high.peak>.1&&high.peak>low.peak*1.4)
    assert(high.peak>away.peak*2.5&&sweep.peak>.088)
    assert(high.after<.003)
  }
  return rows
}
run(0,-1);run(0,-1,24);run(1,1);run(3,-1)

