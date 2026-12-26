import * as T from 'three'
const {clamp}=T.MathUtils
export const FAN=[1.704,1.065,-.579]
export const fanTilt=.2054
const levels=[0,.46,.739,1]

// The pressure field and the render transform share the same yaw and pitch.
// The motor spools up before the louvres, hems or paper corners move.
export function airFlow(){
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const setting=reduced?0:2
  const state={setting,power:levels[setting],swing:-1.38,rotor:0,yaw:1.78,step:0,t:0,sweeping:true}
  const axis=new T.Vector3()
  const front=new T.Vector3(...FAN)
  const uniforms={jet:{value:new T.Vector4()},inlet:{value:front}},sunny={value:1}
  function adjust(choice){
    if(choice===4){
      state.sweeping=!state.sweeping
      return {tone:'switch',message:state.sweeping?'風扇 · 左右擺頭':'風扇 · 固定風向'}
    }
    state.setting=Number.isInteger(choice)?clamp(choice,0,3):(state.setting+1)%levels.length
    return {tone:'switch',message:['風扇關閉','風扇 · 微風','風扇 · 中速','風扇 · 強風'][state.setting]}
  }
  const sample=(x,y,z)=>{
    const dx=x-front.x,dy=y-front.y,dz=z-front.z
    const fwd=dx*axis.x+dz*axis.z+dy*axis.y
    if(fwd<.045)return 0
    const r=.232+.278*fwd
    const d2=Math.max(0,dx*dx+dy*dy+dz*dz-fwd*fwd)
    return state.power*Math.exp(-d2/(r*r)) / (1.+.19*fwd*fwd)
  }
  function tick(t){
    const dt=state.step=clamp(t-state.t,0,.0667)
    state.t=t
    const goal=levels[state.setting]*(1+(state.setting?state.boost||0:0))
    state.power+=(goal-state.power)*(1-Math.exp(-dt*(goal?2.38:1.28)))
    state.rotor=(state.rotor+state.power*dt*49)%(Math.PI*2)
    if(state.sweeping)state.swing+=state.power*dt*1.154
    state.yaw=2.945+1.198*Math.sin(state.swing)
    const r=Math.cos(fanTilt)
    axis.set(Math.sin(state.yaw)*r,Math.sin(fanTilt),Math.cos(state.yaw)*r)
    uniforms.jet.value.set(axis.x,axis.y,axis.z,state.power)
  }
  tick(0)
  return {sample,adjust,tick,state,uniforms,axis,front,reduced,sunny}
}

// Driven, damped sheet over a grid of pleats. A node is attached at each
// ring. In-plane springs propagate loads between neighbouring folds. The
// two velocity components retain momentum between sweeps. A yawing jet
// changes direction as well as pressure. The lower skirt can flutter in
// the sideways flow when the jet strikes the window.
export function fabricStrip(index,edge,at){
  const n=16,m=at.folds,stride=m+1,N=(n+1)*stride
  const baseX=new Float32Array(N),baseZ=baseX.slice(),baseY=baseX.slice()
  const offset=baseX.slice(),across=baseX.slice(),up=baseX.slice()
  const vx=baseX.slice(),vz=baseX.slice(),next=baseX.slice(),lateral=baseX.slice()
  const near=index<2
  const stops=[-.256,.128]
  const limits=(index===0&&edge===-1)?[-.068,.257]:[-.035,index===1?.043:.079]
  const stepY=at.h/n
  let impulse=0
  function bind(rest,nx,ny){
    for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
      const i=j*stride+k
      const p=3*(Math.round(j*ny/n)*(nx+1)+Math.round(k*nx/m))
      baseX[i]=rest[p];baseY[i]=rest[p+1];baseZ[i]=rest[p+2]
    }
  }
  function tick(t,air){
    const elapsed=air.state.step
    if(elapsed<=0)return
    const steps=Math.ceil(elapsed*100),dt=elapsed/steps
    const Nair=air.axis,phase=t*1.695+index*1.257+edge*1.111
    impulse=0
    const breeze=air.reduced?0:.011
    for(let k=0;k<steps;k++){
      for(let j=1;j<=n;j++){
        const v=j/n,loose=v*(.16+v*.84)
        const w=t+dt*k-v*.46
        for(let h=0;h<=m;h++){
          const i=j*stride+h,u=h/m
          const l=i-(h>0?1:0),r=i+(h<m?1:0),a=i-stride,b=i+(j<n?stride:0)
          const x=baseX[i]+offset[i],y=baseY[i]+up[i],z=baseZ[i]-edge*across[i]
          const velocity=near?air.sample(x,y,z):0.
          impulse=Math.max(impulse,velocity)
          const wake=.85+.176*Math.sin(w*8.36+u*5.6+v*4)+.073*Math.cos(w*14.3-v*6.02)
          const pressure=velocity*velocity*wake
          const draft=breeze*(.55+.78*Math.sin(phase-3.97*v+.64*u)+.35*Math.cos(phase*1.49-v*4.9-u*2.3))
          const push=pressure*Nair.x*Math.abs(Nair.x)
          // The hem opens toward the centre when air is deflected by the
          // glass. Intake behind the spinning motor is much weaker.
          const intake=near?.066*air.state.power*Math.max(0.,-Nair.x)
            *Math.exp(-((z+.58)**2+(y-1.07)**2)*1.75):0
          const thrust=air.state.thrust||0,load=push*.722-intake-draft-thrust*(.17+.06*Math.sin(w*13.1+u*4.4+v*6))*(.4+.6*v)
          const slide=thrust*(.09+.05*Math.sin(w*9.3+v*5))+pressure*((index===0&&edge<0?1.247:.63)*Math.abs(Nair.x)-edge*.53*Nair.z)
          const ripple=Math.sin(w*9.94+v*9.4+u*2.77)*pressure
          const spread=offset[l]+offset[r]-2*offset[i]
          const pull=offset[a]+offset[b]-2*offset[i]
          const sideways=across[l]+across[r]-2*across[i]
          const tensile=across[a]+across[b]-2*across[i]
          vx[i]+=dt*(39*((.86+u*.24)*load*loose+loose*.072*ripple-offset[i])+
            212*pull+89*spread-(3.56+.67*v)*vx[i])
          vz[i]+=dt*(32*(loose*(slide+.75*draft+.186*ripple)-across[i])+
            215*tensile+144*sideways-4.23*vz[i])
          next[i]=clamp(offset[i]+vx[i]*dt,stops[0],stops[1])
          lateral[i]=clamp(across[i]+vz[i]*dt,limits[0],limits[1])
          // Upper hem pinned; limit shear between neighbouring strips.
          next[i]=clamp(next[i],next[a]-.54*stepY,next[a]+.54*stepY)
          lateral[i]=clamp(lateral[i],lateral[a]-.483*stepY,lateral[a]+.483*stepY)
          if(h){
            const gap=.55*Math.abs(baseZ[i]-baseZ[l])
            lateral[i]=clamp(lateral[i],lateral[l]-gap,lateral[l]+gap)
          }
          if(next[i]!==offset[i]&&Math.abs(next[i]-(offset[i]+vx[i]*dt))>.0001)vx[i]*=.62
          if(Math.abs(lateral[i]-(across[i]+vz[i]*dt))>.0001)vz[i]*=.62
          const dx=(next[i]-next[a]),dz=(lateral[i]-lateral[a])
          up[i]=up[a]+stepY-Math.sqrt(Math.max(.030*stepY*stepY,stepY*stepY-dx*dx-dz*dz))
        }
      }
      offset.set(next);across.set(lateral)
    }
  }
  return {tick,bind,offset,across,up,n,m,stride,stops,limits,get impulse(){return impulse}}
}
