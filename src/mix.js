// Room IDs, not stops. Seconds to -60 dB, first reflection (ms), brightness,
// return level, stereo spread of the air, wheel / air / mains levels.
export const rooms={
  0: [.41,23,.53,.12,.92,  0,.32,.007], // platform
  11:[.44, 7,.38,.24,.62,.30,.24,.016], // carriage
  1: [.84,12,.56,.28,.85,.055,.19,.008],
  3: [3.3,24,.72,.72,.94,.066,.18,.007],
  2: [1.4,17,.63,.40,.97,.018,.16,.005],
  4: [2.2,32,.32,.34,.78,.12,.20,.012],
  5: [.36, 8,.27,.19,.56,.13,.23,.012],
  6: [1.1,14,.49,.37,.76,.11,.22,.012],
  7: [.59,10,.52,.23,.77,.12,.19,.011],
  9: [1.6,29,.38,.36,.92,.04,.22,.006],
  8: [.69,11,.27,.23,.63,.033,.07,.005],
  10:[2.9,36,.48,.68,.88,.065,.14,.007],
  12:[.52, 8,.33,.17,.60,  0,.02,0]
}

// Direct sound keeps its bearing. Early side-wall returns have different
// path lengths, then a diffuse field loses treble faster than bass.
function impulse(ctx,[decay,ms,bright]){
  const rate=ctx.sampleRate,delay=ms*.001
  const ir=ctx.createBuffer(2,Math.ceil(decay*rate),rate)
  for(let ch=0;ch<2;ch++){
    const data=ir.getChannelData(ch)
    let v=0,energy=0
    for(let i=Math.ceil(delay*rate);i<data.length;i++){
      const t=i/rate-delay,e=Math.exp(-6.91*t/decay)
      v+=(Math.random()*2-1-v)*bright*(.20+.8*Math.sqrt(e))
      data[i]=v*e*Math.min(1,t*72)
      energy+=data[i]**2
    }
    const gain=.58/Math.sqrt(energy)
    for(let i=0;i<data.length;i++)data[i]*=gain
    for(const [k,amp] of [[1,.45],[1.63,-.28],[2.31,.22]]){
      data[Math.round(rate*(k*delay+ch*.0021))]+=amp
    }
  }
  return ir
}

export const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)
export function mixer(ctx,{spatial=true,reduced=false}={}){
  const gain=(level,to)=>{
    const g=ctx.createGain()
    g.gain.value=level
    if(to)g.connect(to)
    return g
  }
  const target=(p,v,s)=>p.setTargetAtTime(v,ctx.currentTime,s)
  // Leave quiet detail linear. The last stage catches coincident impacts
  // that precede the compressor's attack.
  const master=gain(0),cut=ctx.createBiquadFilter(),compressor=ctx.createDynamicsCompressor()
  cut.type='highpass';cut.frequency.value=23;cut.Q.value=-3
  compressor.threshold.value=reduced?-24:-15
  compressor.knee.value=8;compressor.ratio.value=6
  compressor.attack.value=.003;compressor.release.value=.21
  const guard=ctx.createWaveShaper()
  guard.curve=Float32Array.from({length:4097},(_,i)=>{
    const x=i/2048-1,a=Math.abs(x)
    return a<.65?x:Math.sign(x)*(.65+.28*Math.tanh((a-.65)/.28))
  })
  master.connect(cut).connect(compressor).connect(guard).connect(ctx.destination)

  // The rail never restarts at a door. Only the foreground and its room
  // response belong to one exhibition at a time.
  const duck=gain(1,master),bed=ctx.createBiquadFilter()
  bed.type='lowpass';bed.frequency.value=18000;bed.Q.value=-3
  bed.connect(duck)
  const rail=gain(.83,bed),air=gain(.53,bed),machines=gain(.87,duck)
  let scene,channels,profile,send,reflection,space
  const shots=new Map()
  const roomLevel=()=>profile[3]*space*(spatial?1:.55)
  function enter(id){
    if(scene)target(scene.gain,0,.023)
    shots.clear()
    space=1
    profile=rooms[id]
    scene=gain(1,master)
    channels={steps:gain(1,scene),objects:gain(.91,scene),cues:gain(reduced?.75:1,scene)}
    reflection=gain(roomLevel(),scene)
    send=null
    duck.gain.cancelScheduledValues(ctx.currentTime)
    target(duck.gain,1,.16)
  }
  function roomSend(){
    if(!send){
      const tail=ctx.createConvolver(),low=ctx.createBiquadFilter()
      tail.normalize=false
      tail.buffer=impulse(ctx,profile)
      low.type='highpass';low.frequency.value=105;low.Q.value=-3
      // Fold only the send to mono so both ears hear the room even with
      // a point source hard to one side.
      send=gain(1);send.channelCount=1;send.channelCountMode='explicit'
      send.connect(low).connect(tail).connect(reflection)
    }
    return send
  }
  function focus(seconds){
    const now=ctx.currentTime,p=duck.gain
    p.cancelScheduledValues(now)
    p.setTargetAtTime(.52,now,.042)
    p.setTargetAtTime(1,now+seconds,.30)
  }
  function atmosphere(cloud,openness){
    space=openness
    target(bed.frequency,18000*Math.pow(.026,cloud),.13)
    target(reflection.gain,roomLevel(),.14)
  }
  const listener=ctx.listener
  function listen(eye,q,snap=false){
    if(!eye)return
    const {x,y,z,w}=q||{x:0,y:0,z:0,w:1}
    // Three cameras look down -Z. Both axes must turn for the ceiling walk.
    const fx=-2*(x*z+w*y),fy=2*(w*x-y*z),fz=2*(x*x+y*y)-1
    const ux=2*(x*y-w*z),uy=1-2*(x*x+z*z),uz=2*(y*z+w*x)
    if(!listener.positionX){
      listener.setPosition(eye.x,eye.y,eye.z)
      listener.setOrientation(fx,fy,fz,ux,uy,uz)
      return
    }
    const set=(p,v)=>{
      if(snap)p.setValueAtTime(v,ctx.currentTime)
      else if(p.value!==v)target(p,v,.012)
    }
    set(listener.positionX,eye.x);set(listener.positionY,eye.y);set(listener.positionZ,eye.z)
    set(listener.forwardX,fx);set(listener.forwardY,fy);set(listener.forwardZ,fz)
    set(listener.upX,ux);set(listener.upY,uy);set(listener.upZ,uz)
  }
  function setModel(p){
    const mode=spatial?'HRTF':'equalpower'
    if(p.panningModel!==mode){
      try{p.panningModel=mode}catch{spatial=false;p.panningModel='equalpower'}
    }
  }
  function move(p,at){
    setModel(p)
    if(p.positionX){
      p.positionX.value=at.x;p.positionY.value=at.y;p.positionZ.value=at.z
    }else p.setPosition(at.x,at.y,at.z)
  }
  function anchor(at,rolloff=.56){
    const p=ctx.createPanner()
    p.distanceModel='inverse';p.refDistance=1.6;p.rolloffFactor=rolloff
    move(p,at)
    return p
  }
  // Coordinates are world metres. A numeric pan is reserved for sounds
  // attached to the listener, such as the alternating soles.
  function voice(layer,at,wet=1,rolloff,dry=1){
    let input
    if(point(at)){
      input=anchor(at,rolloff)
      // Keep live one-shots switchable through the longest scheduled
      // sequence. Continuous sources use move() instead.
      for(const [node,end] of shots){
        if(end>ctx.currentTime)break
        shots.delete(node)
      }
      shots.set(input,ctx.currentTime+6)
    }else if(Number.isFinite(at)&&at!==0){
      input=ctx.createStereoPanner()
      input.pan.value=Math.max(-1,Math.min(1,at))
    }else input=gain(1)
    input.connect(dry===1?channels[layer]:gain(dry,channels[layer]))
    if(wet)input.connect(gain(wet,roomSend()))
    return input
  }
  return {rail,air,machines,enter,listen,focus,atmosphere,voice,anchor,move,
    get spatial(){return spatial},
    set spatial(value){
      spatial=value
      for(const p of shots.keys())setModel(p)
      if(reflection)target(reflection.gain,roomLevel(),.1)
    },
    enable(on){target(master.gain,on?(reduced?.38:.91):0,on?.006:.012)}
  }
}
