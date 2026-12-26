import {rooms} from './mix.js'

// Each side has a broad wash and a quieter material resonance. Hz, gain,
// motion rate, then Hz, filter Q and gain of the detail.
const colours={
   0:[ 610,.083,.68, 1750, 1.5,.032], // wind catching on the shelter
  11:[ 415,.067,.48,  152, 5.5,.099], // panel vibration
   1:[1470,.051,.75, 4100, 1.2,.023], // dry leaves
   3:[ 480,.083,.46, 1270, 3.2,.049], // water at the kerb
   2:[ 375,.110,.57,  805, 6.5,.055], // between the pillars
   4:[ 290,.068,.28,  173, 9.0,.088], // extraction duct
   5:[ 830,.039,.36, 3720, 7.0,.024], // summer through the curtain
   6:[1780,.021,.19,  117,12.0,.075], // ballast
   7:[1190,.040,.83,  610, 6.0,.053], // computer fans
   9:[ 310,.078,.39, 2350, 1.6,.026], // moving grass
   8:[3250,.018,1.1, 1980, 3.4,.021], // tube noise
  10:[ 645,.040,.24,  202, 8.0,.047], // concrete and tubes
  12:[ 395,.053,.52,  154, 5.5,.088]  // same shell as the waiting car
}

export function roomTone(ctx,mix,noise){
  const layers=[]
  for(const side of [-1,1])for(const detail of [false,true]){
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter()
    const g=ctx.createGain(),pan=ctx.createStereoPanner()
    src.buffer=noise;src.loop=true
    src.playbackRate.value=(detail?.87:1)+side*(detail?.017:.031)
    f.type='bandpass';g.gain.value=0
    src.connect(f).connect(g).connect(pan).connect(mix.air)
    src.start(0,Math.random()*noise.duration)
    layers.push({side,detail,f,g,pan})
  }
  const set=(p,v,s)=>p.setTargetAtTime(v,ctx.currentTime,s)
  function enter(id){
    for(const {g,f,detail} of layers){
      set(g.gain,0,.038)
      set(f.Q,detail?colours[id][4]:.72,.085)
    }
  }
  function tick(id,t,amount,width,cloud,open){
    const [hz,gain,rate,high,,fine]=colours[id]
    const spread=rooms[id][4]*width*(mix.spatial?1:.48)
    for(const {side,detail,f,g,pan} of layers){
      // The draft crosses one window before the other. The two bands
      // breathe at unrelated rates, even when the visitor is still.
      const a=t-.79*side
      const wind=.5+.5*Math.sin(rate*a+.85*Math.sin(.41*a+side))
      const ripple=.5+.5*Math.sin(1.79*a+.68*Math.sin(2.73*a))
      let colour=high,level=fine*(.32+.68*wind*ripple)
      if(!detail){
        colour=hz*(.86+.53*wind)
        level=gain*(.33+.67*wind)*(.81+.19*ripple)
        if(id===0||id===11)level+=.105*cloud
      }else if(id===3){
        colour*=.65+.68*ripple
        level*=.44+1.7*ripple**3
      }else if(id===1||id===9){
        level*=.22+2.2*wind*wind*ripple
      }else if(id===5){
        level*=.14+1.85*wind**3*(.8+.2*Math.sin(21*a))
      }else if(id===6||id===7||id===8){
        level*=.9+.10*Math.sin(13*t+side)
      }else if(id===10)level*=1-open
      set(pan.pan,side*spread*(detail?.76:1),.16)
      set(f.frequency,colour,.17)
      set(g.gain,level*amount,id===12?.043:detail?.081:.18)
    }
  }
  return {enter,tick}
}
