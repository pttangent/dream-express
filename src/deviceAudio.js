// Short, non-musical desktop sounds. Each tuple is delay, start/end Hz,
// amplitude and decay. Use short decays so rapid clicks stay distinct.
const cues={
  online:[[0,340,810,.046,.28],[.065,1610,1584,.018,.55],[.1,795,791,.037,.68]],
  message:[[.04,1300,590,.069,.09],[.115,722,1130,.067,.23],[.12,2210,2190,.016,.32]],
  folderOpen:[[0,310,620,.053,.09],[.035,914,1400,.027,.12]],
  folderClose:[[0,810,304,.05,.105],[.045,370,160,.03,.06]],
  handheld:[[0,1660,1660,.035,.055],[.07,830,830,.043,.16],[.07,2490,2490,.014,.13]],
  camera:[[0,1960,1960,.024,.09],[.16,310,90,.09,.075],[.265,260,110,.07,.056]],
  disk:[[0,150,82,.06,.08],[.07,507,230,.042,.055],[.15,587,261,.035,.055]],
  alert:[[0,388,350,.056,.31],[0,522,490,.036,.29],[.04,1060,995,.02,.22]]
}
export function desktop(ctx,bus,name,level){
  if(!Object.hasOwn(cues,name))return false
  for(const [delay,hz,end,amp,duration] of cues[name]){
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
    if(name==='handheld'||name==='disk')o.type='triangle'
    o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*level,t+.004)
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    o.connect(g).connect(bus);o.start(t);o.stop(t+duration)
  }
  return true
}

// A shortwave time station and a home tape of breakers and shorebirds.
// Render once on demand at cassette bandwidth. No network or timers.
function recording(ctx,radio){
  const rate=16000,length=16,buffer=ctx.createBuffer(1,rate*length,rate),out=buffer.getChannelData(0)
  let low=0,mid=0,deep=0,phase=0
  const tau=2*Math.PI
  for(let i=0;i<out.length;i++){
    const t=i/rate,r=Math.random()*2-1
    low+=.081*(r-low);mid+=.56*(r-mid);deep+=.014*(r-deep)
    const hiss=mid-low
    let sample
    if(radio){
      const sweep=Math.max(0,1-t/1.55),sec=Math.floor(t),u=t-sec
      phase+=tau*(530+1640*sweep*sweep)/rate
      sample=hiss*(.038+.27*sweep)+.055*sweep*Math.sin(phase)
      if(sec>=2&&sec<=6&&u<(sec===6?.52:.095))sample+=.092*Math.sin(tau*990*t)
      // A distant signal breaks up in the fading carrier.
      const mark=Math.floor((t-8)/.12),signal='10101011100011101010100010111000111000101110101'
      if(signal[mark]==='1')sample+=.069*Math.sin(tau*725*t)*(.8+.2*Math.sin(12*t))
      sample+=low*(.12+.08*Math.sin(2.6*t))
    }else{
      const wave=.5+.5*Math.sin(tau*t/5.333+.64*Math.sin(tau*t/8))
      sample=deep*.57+low*(.085+.47*wave*wave)+hiss*(.009+.064*wave**4)
      const u=t%8,start=u<2.8?1.9:2.89,x=u-start
      if(x>0&&x<.64){
        phase+=tau*(1140+321*Math.sin(6*x)-405*x+18*Math.sin(75*x))/rate
        sample+=.049*Math.sin(4.9*x)**2*(Math.sin(phase)+.22*Math.sin(2*phase))
      }
    }
    out[i]=sample*Math.min(1,t*15,(length-t)*15)
  }
  return buffer
}
export function transport(ctx,mix){
  let playing=null
  function stop(){
    if(!playing)return
    const {src,g}=playing,t=ctx.currentTime
    g.gain.setTargetAtTime(0,t,.009);src.stop(t+.055);playing=null
  }
  function toggle(name,at){
    const same=playing?.name===name
    stop()
    if(same)return false
    const src=ctx.createBufferSource(),g=ctx.createGain(),p=at?mix.anchor(at,0):ctx.createGain()
    src.buffer=recording(ctx,name==='radio');src.loop=true
    g.gain.value=.65;src.connect(g).connect(p).connect(mix.machines);src.start(ctx.currentTime+.105)
    playing={name,src,g,p,at}
    return true
  }
  function tick(eye,hush=0){
    if(!playing||!eye)return
    const {at,g,p}=playing
    if(at)mix.move(p,at)
    const d=at?Math.hypot(at.x-eye.x,at.y-eye.y,at.z-eye.z):1
    g.gain.setTargetAtTime(.95*(1-hush)/(1+.32*d*d),ctx.currentTime,.07)
  }
  return {stop,toggle,tick}
}
