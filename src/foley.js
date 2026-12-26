// Internal room numbers. Cloud has its own pair of walkers, and time itself
// controls the sound in the last car. Neither gets a second set of feet.
// Heel resonance, sole friction, level, reflection send.
const floors={
  0:[185,1850,.82,.12], 11:[125,930,.83,.12],
  1:[152,1200,.85,.65], 3:[240,2680,.74,.65],
  4:[97,590,.45,.06], 5:[136,840,.63,.09],
  6:[207,2250,.81,.32], 7:[268,2890,.63,.22], 8:[141,1570,.59,.15], 10:[184,2170,.95,1.16]
}
const random=(lo,hi)=>lo+Math.random()*(hi-lo)
export function foley(ctx,mix,noise){
  let room,remaining,side=1,drain=0
  function enter(id){
    room=id
    remaining=.28
    drain=0
  }
  // A short filtered contact or the decaying vibration beneath it.
  function strike(out,delay,hz,end,amp,duration,attack=.003,resonant=false){
    if(amp<.0002)return
    const t=ctx.currentTime+delay,g=ctx.createGain()
    const s=resonant?ctx.createOscillator():ctx.createBufferSource()
    let f
    if(resonant){f=s.frequency;s.connect(g)}
    else{
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass';filter.Q.value=.93;f=filter.frequency
      s.buffer=noise;s.connect(filter).connect(g)
    }
    f.setValueAtTime(hz,t);f.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,t+duration)
    g.connect(out)
    if(resonant)s.start(t)
    else s.start(t,random(0,noise.duration-duration))
    s.stop(t+duration+.005)
  }
  function walk(distance,dt,grounded,wet,surface,cam){
    const floor=floors[room]
    if(!floor||grounded<.1||distance<=0||dt<=0)return
    if(wet){remaining=.29;drain=1;return}
    remaining-=distance
    if(remaining>0)return
    const speed=Math.min(1,distance/dt/2.5)
    remaining+=.58+.21*speed
    remaining=Math.max(.12,remaining)
    side=-side
    const [heel,sole,volume,echo]=floor
    const pos=cam?.position||{x:0,z:0},yaw=cam?.rotation?.y||0
    const layer=surface?.(pos.x+side*.125*Math.cos(yaw),pos.z-side*.125*Math.sin(yaw))
    const soil=layer?.soil||0
    const out=mix.voice('steps',side*.19,echo*(1-.66*soil))
    const k=1.77*volume*grounded*(.43+.62*speed)*random(.82,1.1),p=random(.91,1.08)
    if(layer?.brush){
      const {brush,at}=layer,leaves=mix.voice('steps',at,.18)
      // Stems bend at different times. Flowers brushing the leg are
      // brighter and higher up than the ground under the sole.
      strike(leaves,0,1350,3200,.16*k*brush,.26,.06)
      for(let i=0;i<5;i++)strike(leaves,random(.02,.21),random(2600,5400),1380,.082*k*brush,random(.049,.11),.011)
      strike(leaves,.21,2700,1300,.083*k*brush,.19,.038)
    }
    if(soil)loam(out,k*soil,p,speed)
    const hard=k*(1-soil)
    if(!hard)return
    // A secondary contact follows the material, not a second footfall.
    if(room===1){
      strike(out,.003,212*p,171*p,.048*hard,.18,.004,true)
      strike(out,.007,504*p,371*p,.018*hard,.13,.005,true)
      strike(out,.068,2250*p,920,.074*hard,.12,.012)
    }
    if(room===0)strike(out,.045,2500*p,1150,.064*hard,.21,.025)
    if(room===11||room===5)strike(out,.032,98*p,73,.021*hard,.19,.012,true)
    if(room===3){
      strike(out,.048,3200*p,1800,.062*hard,.12,.009)
      strike(out,.007,1170*p,965*p,.019*hard,.12,.002,true)
      if(drain>.05){
        strike(out,.105,2900,880,.17*drain*hard,.15,.024)
        strike(out,.17,590,1160,.028*drain*hard,.063,.004,true)
        drain*=.54
      }
    }
    if(room===4)strike(out,.025,380*p,130,.18*hard,.23,.036)
    if(room===6||room===7)strike(out,.078,1460*p,820,.052*hard,.10,.018)
    if(room===8||room===10)strike(out,.085,heel*p,.68*heel,.10*hard,.23,.008)
    strike(out,0,heel*p,heel*.45,.31*hard,.14)
    strike(out,.004,heel*.74*p,heel*.39,.043*hard,.115,.006,true)
    strike(out,.012,sole*p,sole*.48,.084*hard,.092)
    strike(out,random(.065,.107),sole*.58,sole*1.35,.062*hard,.15,.025)
  }
  function loam(out,k,p,speed){
    strike(out,0,140*p,58,.41*k,.18,.016)
    strike(out,.012,91*p,52,.034*k,.14,.013,true)
    strike(out,.018,650*p,275,.19*k,.20,.036)
    for(let i=0;i<4;i++)strike(out,random(.01,.08),random(830,1600),430,.075*k,.062,.004)
    strike(out,.21-.095*speed,395,1060,.095*k,.14,.026)
  }
  function turf(marble,level,weight,{cover=.7,pace=.6,side=1}={}){
    const out=mix.voice('steps',side*.17,marble?1.32:.18)
    const k=level*(.89+.52*pace),p=random(.92,1.08)*(1-.28*weight)
    if(marble){
      strike(out,0,2510*p,1290,.16*k,.043)
      strike(out,0,234*p,159,.073*k,.092,.003,true)
      strike(out,.079+.05*weight,1620*p,550,.10*k,.085,.005)
    }else{
      loam(out,k*(.97-.29*cover),p,pace)
      // Blades compress under the heel and spring back behind the toe.
      const lift=random(.198,.26)-.096*pace+.052*weight
      for(let i=0;i<5;i++)strike(out,random(0,.086),random(1700,3950)*p,845,.084*k*cover,.108,.009)
      strike(out,lift,random(830,1370),3300*p,random(.10,.16)*k*cover,random(.14,.25),.042)
      strike(out,lift+.042,3260*p,1940,.071*k*cover,.095,.011)
    }
    if(weight>.05)strike(out,0,74,41,.117*level*weight,.24,.024,true)
  }
  // Displaced water is broad and low. The spray consists of many short
  // damped resonances, spread across the entry and the wake of the foot.
  function wade(level,pan,{depth,pace}){
    const out=mix.voice('steps',pan,.66)
    const k=level*(.52+.48*depth)*random(.86,1.11),lift=random(.188,.248)-.108*pace+.054*depth
    strike(out,0,330,120,.48*level*(1-.79*depth),.14,.009)
    if(depth<.65)strike(out,0,248,151,.053*level*(1-depth/.65),.087,.003,true)
    strike(out,.005,random(358,500),194,.64*k,.39,.035)
    strike(out,.021,180,81,.68*depth*level,.48,.068)
    strike(out,.037,1240,520,.24*k,.29,.045)
    strike(out,lift,740,1480,.15*k,.26,.049)
    const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(.62*rate),rate)
    const data=buffer.getChannelData(0),count=Math.round(64+90*pace+55*depth)
    for(let i=0;i<count;i++){
      const wake=i>count*.52
      const start=Math.floor(rate*(wake?lift+.20*Math.random()**1.6:.012+.142*Math.random()**1.65))
      const hz=random(850,2500)*(1+1.43*Math.random()**2)*(wake?1.12:.86)
      const amp=random(.004,.019)*level*(wake?.68:1)*(.62+.52*pace)
      const len=Math.floor(rate*random(.009,.048)*Math.sqrt(1650/hz))
      const omega=2*Math.PI*hz/rate
      for(let j=0;j<len;j++){
        const u=j/len
        data[start+j]+=amp*Math.min(1,u*27)*Math.exp(-5*u)*Math.sin(omega*j*(1+.15*u))
      }
    }
    const spray=ctx.createBufferSource()
    spray.buffer=buffer;spray.connect(out);spray.start()
  }
  function drip(level,pan){
    const out=mix.voice('objects',pan,1.18,0),f=random(680,1250)
    strike(out,0,3400,1250,.12*level,.05)
    strike(out,.005,f,f*1.84,.042*level,.085,.003,true)
    strike(out,.045,1450,640,.046*level,.115)
  }
  function impact(level,{pan,at,radius,soft}){
    const out=mix.voice('objects',at||pan,.64,0),f=Math.min(1400,32/radius)*random(.91,1.08)
    strike(out,0,f,f*.51,.30*level,.13)
    strike(out,.002,soft?740:3400,soft?360:1700,.115*level,.064)
    if(!soft)strike(out,0,f*1.4,f*1.15,.047*level,.10,.002,true)
  }
  return {enter,walk,drip,impact,turf,wade}
}
