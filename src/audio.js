import {desktop,transport} from './deviceAudio.js'
import {foley} from './foley.js'
import {mixer,point,rooms} from './mix.js'
import {roomTone} from './roomTone.js'

export function audioEngine(pulse=()=>{},{spatial=true,reduced=false}={}){
  let ctx,mix,air,hum,track,scrape,active=false,id=0,env,fanWind,motor,coil,engine
  let doorLatch,effects,tone,deck,fanPoint,tvPoint,eye,door,anchors={},snap=true
  const origin={x:0,y:0,z:0}
  let ember=0
  function placeMachines(){
    mix.move(fanPoint,anchors.fan||anchors.stove||origin)
    mix.move(tvPoint,anchors.tv||origin)
    tvPoint.rolloffFactor=id===8?.21:id===7?.43:0
  }
  function init(){
    ctx=new AudioContext()
    mix=mixer(ctx,{spatial,reduced})
    const noise=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate)
    const rail=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate)
    const hiss=noise.getChannelData(0),contact=rail.getChannelData(0)
    for(let k=0;k<hiss.length;k++){
      let t=k/ctx.sampleRate,v=Math.random()-.5
      hiss[k]=v
      const joint=(s)=>Math.exp(-47*(s%.8))
      contact[k]=(.78*joint(t)+.61*joint(t+.674))*(v+.34*Math.sin(t*446))+.075*v
    }
    function voice(buffer,type,freq,amp,bus){
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
      src.buffer=buffer;src.loop=true;f.type=type;f.frequency.value=freq;g.gain.value=amp
      src.connect(f).connect(g).connect(bus);src.start()
      return {f,g,src}
    }
    deck=transport(ctx,mix)
    effects=foley(ctx,mix,noise)
    tone=roomTone(ctx,mix,noise)
    air=voice(noise,'lowpass',325,0,mix.air)
    air.f.Q.value=-4
    track=voice(rail,'lowpass',460,0,mix.rail)
    fanPoint=mix.anchor(origin,0);fanPoint.connect(mix.machines)
    tvPoint=mix.anchor(origin,0);tvPoint.connect(mix.machines)
    scrape=voice(noise,'bandpass',1180,0,tvPoint)
    hum=ctx.createOscillator();hum.type='sine';hum.frequency.value=51
    fanWind=voice(noise,'bandpass',550,0,fanPoint)
    motor=ctx.createOscillator();motor.type='sine';motor.frequency.value=40
    coil=ctx.createGain();coil.gain.value=0;motor.connect(coil).connect(fanPoint);motor.start()
    env=ctx.createGain();env.gain.value=0;hum.connect(env).connect(mix.rail);hum.start()
  }
  function param(p,value,duration=.42){p.setTargetAtTime(value,ctx.currentTime,duration)}
  function room(n,plan,points){
    const changed=n!==id
    if(changed){
      deck?.stop()
      if(n===8)lit=0
      snap=true
    }
    if(plan||changed){
      door=Number.isFinite(plan?.front)?{x:0,y:1.14,z:plan.front}:null
      anchors=points||{}
    }
    id=n
    if(!ctx)return
    if(n===7&&!doorLatch){
      doorLatch=fetch(import.meta.env.BASE_URL+'webcore/latch.wav')
        .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>{doorLatch=buffer}).catch(()=>{doorLatch=null})
    }
    // a carriage nobody has given a sound to yet sounds like the empty one
    const as=rooms[n]?n:10;mix.enter(as);tone.enter(as);effects.enter(as)
    placeMachines()
    if(n===7&&active)desktop(ctx,mix.voice('cues'),'online',1)
    param(scrape.f.frequency,1180,.18)
    if(n===8)tube('hum',lit);else if(tubes)param(tubes.gain,0,.08)
    param(fanWind.g.gain,0,.19);param(coil.gain,0,.19)
    if(engine&&n){param(engine.gain,0,.25);engine=null}
    param(air.f.frequency,[178,620,1040,132,285,332,220,625,97,260,147,240,235][as])
    param(track.f.frequency,[200,505,274,124,690,355,237,1170,423,180,380,520,470][as])
    track.src.playbackRate.cancelScheduledValues(ctx.currentTime)
    param(track.src.playbackRate,[.75,.97,1,.88,1.05,.94,.9,1.02,.82,.72,.68,.80,.80][as])
    param(hum.frequency,[43,54,61,42,65,51,48,60,35,40,48,56,50][as])
    const [,,,,,wheels,wind,mains]=rooms[as]
    param(track.g.gain,wheels,.24);param(air.g.gain,wind,.23);param(env.gain,mains,.18)
    param(scrape.g.gain,n===7?.016:n===8?.024*lit:0,.16)
    if(thrust)param(thrust.g.gain,0,.09)
  }
  function trigger(){
    if(!active)return
    const bus=mix.voice('cues')
    const now=ctx.currentTime
    let snd=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
    snd.buffer=air.src.buffer;filter.type='bandpass';filter.frequency.value=654
    filter.frequency.exponentialRampToValueAtTime(145,now+.92)
    g.gain.value=.0001;g.gain.linearRampToValueAtTime(.16,now+.14);g.gain.exponentialRampToValueAtTime(.0001,now+1.07)
    snd.connect(filter).connect(g).connect(bus);snd.start();snd.stop(now+1.1)
  }
  function ball(){
    if(!active||id!==4)return
    const bus=mix.voice('objects')
    const now=ctx.currentTime
    const osc=ctx.createOscillator(),g=ctx.createGain()
    osc.frequency.value=510+Math.random()*130
    osc.frequency.exponentialRampToValueAtTime(206,now+.078)
    g.gain.value=.034;g.gain.exponentialRampToValueAtTime(.0001,now+.111)
    osc.connect(g).connect(bus);osc.start();osc.stop(now+.12)
  }
  function pool(name,level,at){
    const t=ctx.currentTime+.01,fold=name==='fold'
    const out=ctx.createGain()
    out.connect(mix.voice('objects',at,1.07,fold?0:.35,fold?Math.min(.68,.30*level):.68))
    const wash=(from,to,length,amp,q=.8,at=0)=>{
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),a=t+at
      s.buffer=air.src.buffer;f.type='bandpass';f.Q.value=q
      f.frequency.setValueAtTime(from,a);f.frequency.exponentialRampToValueAtTime(to,a+length)
      g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(amp*level,a+length*.3);g.gain.exponentialRampToValueAtTime(.0001,a+length)
      s.connect(f).connect(g).connect(out);s.start(a,Math.random()*5,length+.05)
    }
    const drop=(f0,f1,length,amp,at=0,type='sine')=>{
      const o=ctx.createOscillator(),g=ctx.createGain(),a=t+at
      o.type=type;o.frequency.setValueAtTime(f0,a);o.frequency.exponentialRampToValueAtTime(f1,a+length*.8)
      g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(amp*level,a+.008);g.gain.exponentialRampToValueAtTime(.0001,a+length)
      o.connect(g).connect(out);o.start(a);o.stop(a+length+.02)
    }
    if(name==='wade'){wash(260,620,.62,.22);wash(900,480,.5,.05,.6,.16);if(Math.random()<.5)drop(420+300*Math.random(),900,.07,.018,.3+.2*Math.random())}
    if(name==='lap'){
      wash(420,240,.8,.17);wash(1020,660,.53,.069,.72,.26)
      drop(640+240*Math.random(),1050,.05,.022,.24)
    }
    // Cloth: shaken out once, smoothed with the flat of the hand, turned over, patted down.
    // Nobody folds to a metronome, so no two are timed alike.
    if(name==='fold'){
      const r=(a,b)=>a+(b-a)*Math.random();let at=0
      wash(520,300,.24,.20,.5,at);wash(1900,1100,.2,.035,.5,at+.02);at+=r(.6,.85)
      for(let i=Math.random()<.4?3:2;i--;){wash(1250,2300,r(.42,.62),.062,.45,at);wash(420,520,.5,.035,.6,at);at+=r(.62,.85)}
      wash(700,380,.3,.10,.5,at);at+=r(.42,.6)
      wash(1500,2100,.4,.045,.45,at);at+=r(.5,.65)
      for(const v of [1,.7]){drop(135,82,.11,.11*v,at);wash(620,340,.13,.13*v,.6,at);at+=r(.24,.32)}
    }
    if(name==='drip')drop(760+520*Math.random(),1500,.055,.03)
    if(name==='lift'){wash(300,900,.5,.2);for(let i=0;i<5;i++)drop(700+500*Math.random(),1400,.05,.02,.25+.16*i)}
    if(name==='tap'){wash(700,260,.24,.12);drop(190,120,.14,.09)}
    if(name==='squeak'){drop(980,1720,.09,.05,0,'triangle');drop(1650,1050,.12,.034,.11,'triangle');wash(500,300,.3,.07)}
  }
  function stone(name,level,at){
    const t=ctx.currentTime+.01,out=ctx.createGain()
    out.gain.value=level*(name==='hers'?1.7:1.05)*(.88+.24*Math.random())
    out.connect(mix.voice('steps',at,.86,.72))
    const tune=.94+.12*Math.random()
    const puff=(a,f0,f1,q,amp,l,peak=.004)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0*tune,t+a);b.frequency.exponentialRampToValueAtTime(f1*tune,t+a+l)
      g.gain.setValueAtTime(.0001,t+a);g.gain.exponentialRampToValueAtTime(amp,t+a+peak);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);s.connect(b).connect(g).connect(out);s.start(t+a,Math.random()*6,l+.03)}
    const knock=(a,f0,f1,amp,l)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f0*tune,t+a);o.frequency.exponentialRampToValueAtTime(f1*tune,t+a+l);g.gain.setValueAtTime(.0001,t+a);g.gain.exponentialRampToValueAtTime(amp,t+a+.003);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);o.connect(g).connect(out);o.start(t+a);o.stop(t+a+l+.02)}
    // a heel, and then the sole
    if(name==='his'){puff(0,2300,1100,1.1,.30,.035,.002);knock(0,168,84,.152,.07);puff(.085,1250,520,.8,.17,.075,.008);puff(.10,4200,2600,.7,.03,.09,.02)}
    // skin: no knock in it, a little water
    if(name==='hers'){puff(0,620,240,.7,.55,.085,.010);knock(.004,104,66,.13,.08);puff(.010,3100,1700,1.6,.055,.030,.004);puff(.10,2100,3300,1.2,.026,.07,.03)}
  }
  // The gallery: water on boards and on earth, thin tin, an old chair
  function garden(bus,name,level=1){
    const r=(a,b)=>a+(b-a)*Math.random(),t=ctx.currentTime,ring=(f,a,l,at=0)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a,t+at+.004);g.gain.exponentialRampToValueAtTime(.0001,t+at+l);o.connect(g).connect(bus);o.start(t+at);o.stop(t+at+l+.02)}
    if(name==='patter'||name==='soak'){
      const wood=name==='patter';for(let i=0;i<(wood?9:6);i++)burst(bus,[[r(0,.16),wood?r(1700,3800):r(500,1300),wood?r(1100,2200):r(300,700),wood?2.2:.9,level*r(.010,.034)*(wood?1:1.5),r(.014,.05),.002]])
      burst(bus,[[0,3400,2900,.5,.020*level,.24,.09]])
    }
    if(name==='lift'||name==='set'){const k=name==='set'?1.5:1;for(const [f,a] of [[421,.020],[688,.014],[1130,.010],[1874,.005]])ring(f*r(.98,1.02),a*k,r(.22,.5));burst(bus,[[0,900,420,.8,.10*k,.06,.003]])}
    // stalks over boards, or over earth: it swells, and lets go
    if(name==='sweep'){const k=level;burst(bus,[[0,r(1500,1900),r(2700,3300),.7,.075*k,.44,.17],[.03,r(4200,5200),r(3000,3600),.9,.036*k,.36,.15],[.02,520,330,.8,.045*k,.34,.12]]);for(let i=0;i<7;i++)burst(bus,[[r(.05,.38),r(2600,5200),r(1700,3200),2.6,r(.006,.020)*k,r(.010,.030),.002]])}
    if(name==='broom')burst(bus,[[0,820,430,2.6,.07,.07,.003],[.05,2600,3600,.8,.030,.20,.06]])
    if(name==='stood')burst(bus,[[0,2800,1900,.8,.035,.14,.03],[.12,640,300,2.4,.11,.09,.002],[.21,700,340,2.4,.035,.06,.002]])
    if(name==='laid')burst(bus,[[0,2600,1700,.8,.045,.18,.02],[.10,520,230,2.2,.13,.12,.002],[.19,610,270,2.4,.06,.08,.002],[.27,660,300,2.4,.025,.06,.002]])
    if(name==='tip'){burst(bus,[[0,420,760,1.1,.05,.5,.2]]);ring(396,.008,.3)}
    if(name==='back')burst(bus,[[0,700,380,1.1,.04,.35,.08]])
    if(name==='paper')burst(bus,[[0,3800,5200,.8,.05,.09,.01],[.07,2600,4400,.8,.035,.12,.03]])
    if(name==='chair')burst(bus,[[0,340,260,6,.10,.09,.02],[.13,410,300,7,.07,.12,.03],[.05,180,90,.8,.12,.2,.02]])
  }
  // A pull cord: the slack goes, the switch turns over, and it lets go.
  function cord(bus){
    const t=ctx.currentTime
    for(const [at,f,q,a,l] of [[0,900,.7,.02,.09],[.135,2700,2.2,.16,.022],[.142,430,1.6,.12,.05],[.27,1900,1.8,.05,.018]]){
      const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain()
      s.buffer=air.src.buffer;b.type='bandpass';b.frequency.value=f;b.Q.value=q
      g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a*2.4,t+at+.003);g.gain.exponentialRampToValueAtTime(.0001,t+at+l)
      s.connect(b).connect(g).connect(bus);s.start(t+at,Math.random()*5,l+.03)
    }
  }
  // A lunch box picked up and put down
  function bite(bus){
    const t=ctx.currentTime
    for(const [at,f,a] of [[0,820,.030],[.19,560,.022]]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f*.6,t+at+.05)
      g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a,t+at+.004);g.gain.exponentialRampToValueAtTime(.0001,t+at+.07)
      o.connect(g).connect(bus);o.start(t+at);o.stop(t+at+.09)
    }
  }
  // Air let go, two leaves running, and the rubber edges meeting
  function doors(){
    if(!active)return
    const bus=mix.voice('cues',door,.75)
    mix.focus(.97)
    const t=ctx.currentTime
    for(const [at,f0,f1,q,a,l,peak] of [[0,2600,1500,.7,.085,.42,.03],[.12,420,300,1.4,.075,.80,.25],[.93,190,80,.8,.42,.16,.004],[.95,1300,500,.9,.10,.07,.004],[1.02,2200,900,.6,.07,.55,.02]]){
      const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;b.type='bandpass';b.Q.value=q
      b.frequency.setValueAtTime(f0,t+at);b.frequency.exponentialRampToValueAtTime(f1,t+at+l);g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a*2.2,t+at+peak);g.gain.exponentialRampToValueAtTime(.0001,t+at+l)
      s.connect(b).connect(g).connect(bus);s.start(t+at,Math.random()*5,l+.05)
    }
  }
  // It leaves: the couplings take up the slack, the motors under the floor begin to sing and climb,
  // and then the joints, slowly at first.
  function depart(){
    if(!active)return
    const t=ctx.currentTime
    const bus=mix.rail
    engine=ctx.createGain();engine.gain.value=1;engine.connect(bus)
    const under=ctx.createBiquadFilter(),level=ctx.createGain();under.type='lowpass';under.Q.value=.7
    under.frequency.setValueAtTime(260,t);under.frequency.linearRampToValueAtTime(980,t+8);level.gain.setValueAtTime(.0001,t);level.gain.exponentialRampToValueAtTime(.040,t+.9);level.gain.linearRampToValueAtTime(.062,t+6);under.connect(level).connect(engine)
    // gears: three voices in the ratio of their teeth, rising with the speed
    for(const [k,a,type] of [[1,.60,'sawtooth'],[2.02,.32,'triangle'],[3.98,.10,'sine']]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;g.gain.value=a;o.frequency.setValueAtTime(38*k,t)
      for(let s=.5;s<=9;s+=.5)o.frequency.linearRampToValueAtTime((38+21*(.60*s+.066*s*s))*k,t+s)
      o.connect(g).connect(under);o.start(t);o.stop(t+9.2)
    }
    level.gain.setValueAtTime(.062,t+8.2);level.gain.linearRampToValueAtTime(.0001,t+9.1)
    for(const [at,f,a] of [[0,96,.20],[.17,78,.13],[.38,88,.09],[.64,70,.06]]){
      const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain()
      s.buffer=air.src.buffer;b.type='lowpass';b.frequency.value=f*4.2
      g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a*2.6,t+at+.012);g.gain.exponentialRampToValueAtTime(.0001,t+at+.34)
      s.connect(b).connect(g).connect(bus);s.start(t+at,Math.random()*5,.4)
    }
    track.src.playbackRate.cancelScheduledValues(t);track.src.playbackRate.setValueAtTime(.16,t);track.src.playbackRate.linearRampToValueAtTime(.82,t+7.5)
    param(track.f.frequency,300,.6);param(track.g.gain,.36,1.6);param(fanWind.g.gain,0,.8)
  }
  // In the waiting car: paper taken by a corner, springs under old cloth, a door on its rail
  function burst(bus,list){
    const t=ctx.currentTime
    for(const [at,f0,f1,q,a,l,peak] of list){
      const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;b.type='bandpass';b.Q.value=q
      b.frequency.setValueAtTime(f0,t+at);b.frequency.exponentialRampToValueAtTime(f1,t+at+l);g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a*2.2,t+at+peak);g.gain.exponentialRampToValueAtTime(.0001,t+at+l)
      s.connect(b).connect(g).connect(bus);s.start(t+at,Math.random()*5,l+.05)
    }
  }
  const car=(bus,name)=>burst(bus,name==='seat'?[[0,300,120,.7,.12,.30,.03],[.05,900,420,1.1,.025,.35,.08]]:name==='paper'?[[0,3200,4600,.9,.030,.12,.02],[.09,2500,3600,.9,.022,.16,.03]]:[])
  // Doors that will not open yet, and what opens them. The same in every carriage.
  const LATCH={
    locked:[[0,1300,700,1.6,.15,.030,.002],[0,240,150,.9,.22,.07,.004],[.105,1100,620,1.6,.10,.028,.002],[.105,215,140,.9,.15,.07,.004]],
    unlock:[[.42,3200,2300,2.5,.05,.05,.003],[.50,2300,1600,3,.045,.03,.002],[.80,2600,1500,3,.06,.03,.002],[.98,900,420,1.2,.28,.05,.002],[.99,190,110,.9,.30,.10,.004]],
    open:[[0,900,420,1.2,.24,.05,.002],[.01,175,95,.8,.28,.12,.004],[.13,420,300,1.6,.055,.55,.18]],
    stamp:[[0,300,140,.8,.36,.10,.004],[0,1500,700,1,.08,.04,.002],[.17,2100,1500,1.2,.03,.08,.01]],
    slide:[[0,480,700,1.3,.055,.75,.22],[.02,1800,2400,2.2,.014,.70,.28]],vase:[[0,1900,1300,2,.05,.03,.002],[.01,260,180,1,.10,.09,.004]],petal:[[0,3600,5200,.8,.030,.12,.03]],fit:[[0,560,300,2.2,.26,.06,.002],[.07,480,260,2.2,.10,.05,.002]]}
  const RINGS={take:[[2150,.020,.5,0],[3270,.012,.34,.01],[4890,.006,.22,.02],[2480,.012,.4,.12],[3710,.007,.25,.13]],vase:[[418,.030,.55,0],[1096,.012,.34,.002],[2084,.005,.2,.004]]}
  function latch(name,at){
    pulse(name)
    if(!active)return
    const hardware=['open','locked','unlock','slide'].includes(name)
    const bus=mix.voice('cues',at||(hardware?door:null),.8,.16)
    if(['open','unlock','take','stamp','fit'].includes(name))mix.focus(name==='unlock'?1.1:.33)
    if(name==='collect')burst(bus,[[0,3200,1200,.65,.082,.115,.014],[.075,420,160,.8,.23,.085,.003],[.093,2400,950,1.3,.065,.057,.004]])
    if(LATCH[name])burst(bus,LATCH[name])
    for(const [f,a,l,at] of RINGS[name]||[]){const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;o.frequency.value=f*(1+.02*Math.random());g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(bus);o.start(t);o.stop(t+l+.02)}
  }
  // Turning over between the two floors.
  function aloft(bus,name,level=1){
    const r=(a,b)=>a+(b-a)*Math.random(),t=ctx.currentTime+.01
    const low=(f0,f1,a,l,at=0)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f0,t+at);o.frequency.exponentialRampToValueAtTime(f1,t+at+l*.8);g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(a*level,t+at+l*.12);g.gain.exponentialRampToValueAtTime(.0001,t+at+l);o.connect(g).connect(bus);o.start(t+at);o.stop(t+at+l+.02)}
    if(name==='turn'){burst(bus,[[0,140,620,.7,.16,1.25,.9],[1.0,640,150,.7,.17,1.3,.25],[.5,2300,3600,.5,.018,1.5,.8]]);low(46,92,.12,2.3)}
    if(name==='land'){low(96,44,.20,.26);burst(bus,[[0,900,300,.7,.12,.09,.003]])}
    // wet things turning in their sockets, all of them at once
    if(name==='stare'){for(let i=0;i<16;i++)burst(bus,[[r(0,.10)+.012*(i%4),r(900,1900),r(1900,3400),r(2.5,5),r(.012,.030)*level,r(.035,.085),.012]]);burst(bus,[[.30,420,210,1.4,.075*level,.05,.003]]);low(58,52,.07,.7,.28)}
    if(name==='release')for(let i=0;i<6;i++)burst(bus,[[r(0,.35),r(1800,2600),r(900,1500),3,r(.005,.012)*level,r(.05,.10),.02]])
  }
  const slide=()=>{if(active)burst(mix.voice('cues',door),[[0,520,760,1.3,.075,.70,.20],[.02,1900,2500,2.2,.020,.66,.25],[.70,210,90,.8,.30,.15,.004]])}
  function play(name,level,at){
    if(name==='ball'&&!at)return ball()
    const t=ctx.currentTime+.01,r=(a,b)=>a+(b-a)*Math.random()
    const out=ctx.createGain()
    out.gain.value=level*({crawl:1.22,door:1.2,knock:1.2,net:1.7,chime:1.55}[name]||2.18)
    out.connect(mix.voice(name==='chime'?'cues':'objects',at,name==='chime'?1.8:.43,.75))
    const puff=(a,f0,f1,q,amp,l,peak=.004)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t+a);b.frequency.exponentialRampToValueAtTime(f1,t+a+l)
      g.gain.setValueAtTime(.0001,t+a);g.gain.exponentialRampToValueAtTime(amp,t+a+peak);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);s.connect(b).connect(g).connect(out);s.start(t+a,Math.random()*6,l+.03)}
    const tone=(a,f0,f1,amp,l,type='sine',peak=.004)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t+a);o.frequency.exponentialRampToValueAtTime(f1,t+a+l*.8);g.gain.setValueAtTime(.0001,t+a);g.gain.exponentialRampToValueAtTime(amp,t+a+peak);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);o.connect(g).connect(out);o.start(t+a);o.stop(t+a+l+.02)}
    // hollow plastic: short, a little pitched, never two the same
    const clack=(a,amp)=>{const f=r(430,860);tone(a,f,f*.46,amp,r(.035,.07));puff(a,f*3.2,f*2,1.6,amp*.5,.02,.002)}
    if(name==='fit'){
      // The last few millimetres of a coloured ball settling into the sorter.
      clack(0,.085);puff(.045,380,180,.9,.14,.105)
    }
    if(name==='scatter'){
      clack(0,.088);puff(.002,2100,680,.64,.085,.092)
      if(level>.36)clack(r(.019,.045),.045)
      if(level>.66)puff(.025,1450,480,.52,.068,.16,.025)
    }
    if(name==='ball'){clack(0,.13);clack(r(.09,.13),.05)}
    if(name==='rustle'){puff(0,900,520,.6,.10,.26,.05);for(let i=0;i<5;i++)clack(r(0,.2),r(.03,.075))}
    if(name==='splash'){puff(0,700,300,.5,.26,.42,.02);tone(0,120,66,.16,.16);for(let i=0;i<13;i++)clack(.02+.5*Math.random()**1.6,r(.04,.11))}
    if(name==='roll'){puff(0,240,520,2.4,.22,.95,.30);puff(0,1500,900,1.2,.03,.9,.35);for(let i=0;i<4;i++)tone(.12+i*r(.17,.22),r(170,230),110,.07,.07)}
    if(name==='knock')for(const a of [0,.19])  {tone(a,205,122,.24,.15);puff(a,900,380,1.2,.12,.05)}
    if(name==='net'){puff(0,340,520,5,.16,.24,.09);puff(.06,1150,760,3,.05,.16,.05);tone(.02,96,70,.10,.12)}
    // hands and knees on the inside of a long hollow thing
    if(name==='crawl'){tone(0,r(128,150),84,.42,.17);puff(0,430,260,3.2,.26,.20,.006);puff(.02,2100,1300,1.4,.035,.13,.03)}
    if(name==='spring'){const f=r(205,232);for(const [k,a,l] of [[1,.075,.55],[2.42,.030,.36],[4.1,.013,.22]])tone(0,f*k,f*k*1.10,a,l,'sine',.012);puff(0,520,240,.8,.12,.14,.02);tone(.02,88,62,.13,.16)}
    if(name==='push'){puff(0,300,680,.8,.13,.42,.12);for(let i=0;i<4;i++)puff(.03+i*(.055+i*.012),2300,1500,3,.055,.022,.002)}
    if(name==='tick')puff(0,1900,1300,4,.030,.020,.002)
    if(name==='peek'){tone(0,300,520,.09,.09);puff(0,1300,2000,1.4,.035,.07,.01)}
    if(name==='door'){tone(0,92,48,.5,.32);puff(0,420,160,.8,.30,.22,.008);puff(.34,1500,900,2,.05,.05)}
    // four notes, going down, out of small loudspeakers in a very large building
    if(name==='chime')[783.99,659.25,587.33,392].forEach((f,i)=>{for(const [k,a,l] of [[1,.080,1.9],[2.01,.022,1.1],[3.02,.010,.6]])tone(i*.62,f*k,f*k*.9995,a,l,'sine',.010)})
  }
  // 05: card, foil, plastic, tape; and one other thing
  let thrust
  const tone5=(bus,a,f0,f1,amp,l,type='sine',peak=.004)=>{const t=ctx.currentTime+a,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+peak);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(bus);o.start(t);o.stop(t+l+.02)}
  function boy(bus,name,level=1,at=null){
    if(name==='bell'){   // two bars of a door chime, ding and dong, and the hammer
      for(const [a,f,k] of [[0,659.26,1],[.46,523.25,1.12]]){for(const [m,v,l] of [[1,.150,1.9],[2.76,.045,.9],[5.4,.018,.34],[1.004,.060,2.2]])tone5(bus,a,f*m,f*m*.9995,v*k*level,l);burst(bus,[[a,2600,1500,1.4,.035*level,.03,.002]])}
      tone5(bus,0,96,92,.012,.9,'sawtooth');return true}
    if(name==='mark'){burst(bus,[[0,2300,1700,1.1,.060*level,.13,.02],[.05,4200,3300,.9,.022*level,.09,.02],[.17,1900,3600,1.1,.080*level,.24,.03],[.19,5200,4300,.9,.030*level,.20,.04]]);return true}
    if(name==='seal'){const l=[[0,240,130,.9,.08,.10,.004]];for(let i=0;i<26;i++)l.push([.04+i*.019,1500+900*Math.random(),1100,1.6,.030+.02*Math.random(),.026,.003]);l.push([.56,5200,1700,.8,.10,.05,.002]);burst(bus,l.map(q=>{q[4]*=level;return q}));return true}
    if(at&&(name==='stir'||name==='packed')){   // from where it happens
      const t0=ctx.currentTime+.02,o=ctx.createGain()
      o.gain.value=2.6*level;o.connect(bus)
      const puff=(a,f0,f1,q,amp,l,peak=.004)=>{const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t0+a);f.frequency.exponentialRampToValueAtTime(f1,t0+a+l);g.gain.setValueAtTime(.0001,t0+a);g.gain.exponentialRampToValueAtTime(amp,t0+a+peak);g.gain.exponentialRampToValueAtTime(.0001,t0+a+l);s.connect(f).connect(g).connect(o);s.start(t0+a,Math.random()*5,l+.04)}
      if(name==='stir'){puff(0,700,420,1.2,.10,.34,.10);puff(.12,2400,1500,1,.045,.30,.10);puff(.55,520,300,1.2,.07,.26,.07);puff(.62,170,90,.9,.12,.10,.005)}
      else{   // tape comes away, one board after another goes down flat, and the lot is slid together
        for(let i=0;i<16;i++)puff(.02*i,1700+800*Math.random(),1200,1.7,.055,.028,.003)
        for(const [a,k] of [[.62,1],[1.08,.8],[1.46,1.1],[1.80,.7]]){puff(a-.16,900,1700,.7,.07*k,.20,.12);puff(a,210,95,.8,.34*k,.17,.004);puff(a+.01,1300,500,.8,.12*k,.12,.004)}
        puff(2.22,480,900,1.1,.12,.52,.22);puff(2.26,2600,3300,1,.040,.46,.20);puff(2.80,190,85,.8,.30,.20,.004);puff(2.81,1100,420,.8,.09,.12,.004)}
      return true}
    const r=(a,b)=>a+(b-a)*Math.random(),b=l=>(burst(bus,l.map(q=>{q[4]*=level;return q})),true)
    if(name==='card')return b([[0,900,420,.8,.055,.20,.03],[.05,2600,1500,1.1,.030,.16,.04],[.02,190,90,.9,.10,.12,.006]])
    if(name==='flaps'){const l=[];for(let i=0;i<4;i++){const a=.16+i*.36+r(0,.06);l.push([a,1500,700,.7,.050,.34,.10],[a+.05,3300,2100,.9,.026,.30,.12],[a+.30,230,110,.9,.13,.13,.005])}return b(l)}
    if(name==='sit')return b([[0,420,180,.7,.12,.34,.04],[.08,1700,800,.8,.040,.30,.06],[.28,2400,1300,1,.022,.20,.05]])
    if(name==='foil')return b(Array.from({length:9},(_,i)=>[i*.026+r(0,.02),r(4200,8200),r(3000,5200),2.2,r(.012,.034),r(.02,.07),.003]))
    if(name==='plush')return b([[0,520,240,.6,.050,.17,.04]])
    if(name==='plastic'){tone5(bus,0,r(1250,1700),r(700,900),.045,.05,'triangle');return b([[0,3600,2100,1.6,.050,.03,.002],[.045,2900,1800,1.6,.022,.03,.002]])}
    if(name==='take')return b([[0,1400,900,.8,.030,.10,.02]])
    if(name==='drop')return b([[0,300,120,.8,.10,.10,.004],[.01,1500,700,.9,.028,.07,.004]])
    if(name==='none')return true
    if(name==='lid'){tone5(bus,0,520,240,.10,.07,'triangle');tone5(bus,.09,760,560,.05,.05,'triangle');return b([[0,2600,1200,1.2,.10,.035,.002],[.09,3100,1700,1.3,.05,.03,.002]])}
    if(name==='insert')return b([[0,700,420,1.4,.07,.16,.02],[.20,320,150,1,.16,.10,.004],[.42,1900,2600,3,.024,.50,.18],[.95,520,260,1.2,.10,.08,.004]])
    if(name==='locked5'){tone5(bus,0,196,150,.09,.16,'triangle');tone5(bus,.17,175,130,.08,.20,'triangle');return b([[0,900,300,1,.08,.05,.002]])}
    if(name==='wink'){tone5(bus,0,1568,1568,.022,.16,'sine');tone5(bus,.13,1975,1975,.018,.26,'sine');return true}
    if(name==='pip'){tone5(bus,0,1046,1046,.050,.11,'square');return true}
    if(name==='pips'){tone5(bus,0,1318,1318,.055,.62,'square');return true}
    if(name==='focus')return b([[0,2600,2300,5,.012,.05,.01]])
    if(name==='land')return b(Array.from({length:3},()=>[r(0,.08),r(500,1500),r(200,500),1,r(.02,.05),r(.05,.1),.004]))
    return false
  }
  // Many picture tubes in one room: what the mains does in them, and over it the thin note one stops hearing until it is gone.
  let tubes,lit=0
  function tube(name,level,bus){
    if(name==='hum')lit=level
    if(!active||id!==8)return
    if(!tubes){tubes=ctx.createGain();tubes.gain.value=0;tubes.connect(tvPoint);for(const [f,a,type] of [[100,.027,'sawtooth'],[120.6,.013,'sawtooth'],[7812,.0024,'sine'],[7841,.0017,'sine']]){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createBiquadFilter();o.type=type;o.frequency.value=f;g.gain.value=a;l.type='lowpass';l.frequency.value=f<200?420:12000;o.connect(l).connect(g).connect(tubes);o.start()}}
    param(tubes.gain,lit,.05);param(scrape.g.gain,.024*lit,.08)
    if(name==='knob')burst(bus,[[0,2100,900,2,.10,.045,.002],[.05,1500,700,2,.05,.04,.002]])
    if(name==='snow')burst(bus,[[0,2100,900,2,.10,.045,.002],[.03,3600,2600,.4,.10,.55,.03]])
    if(name==='hiss')burst(bus,[[0,3400,2300,.4,.13,.75,.02]])
    if(name==='pop')burst(bus,[[0,5200,260,1.2,.045*level,.16,.002]])
    if(name==='lever')burst(bus,[[0,900,300,1.5,.30,.09,.003],[.10,260,70,.8,.55,.42,.004],[.13,1700,900,5,.10,.35,.003]])
    if(name==='dark')burst(bus,[[0,6400,90,1.1,.16,.60,.004],[.05,120,45,.8,.30,.9,.02]])
    if(name==='sit')burst(bus,[[0,320,130,.8,.11,.28,.03],[.10,1500,620,3,.030,.30,.06]])
    if(name==='rewind'){burst(bus,[[0,1500,700,2,.09,.05,.002],[.08,900,2900,1.3,.030,2.3,.5],[2.35,1200,500,2,.10,.06,.002]]);const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='triangle';o.frequency.setValueAtTime(190,t+.08);o.frequency.exponentialRampToValueAtTime(620,t+2.1);o.frequency.exponentialRampToValueAtTime(140,t+2.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.010,t+.5);g.gain.setValueAtTime(.010,t+2.1);g.gain.linearRampToValueAtTime(0,t+2.4);o.connect(g).connect(bus);o.start(t);o.stop(t+2.45)}
  }
  // one thing hitting the floor: a thump whose pitch is its size, and a click whose brightness is its material
  function knock(bus,level,of,size){
    const t=ctx.currentTime,hard={steel:1,chrome:1,acrylic:.9,abs:.7,candy:.75,polish:.7,vinyl:.2,rubber:.1,card:.35,crease:.12,wood:.55}[of]??.4,o=ctx.createOscillator(),g=ctx.createGain(),v=.10*level
    o.type=hard>.85?'triangle':'sine';o.frequency.setValueAtTime(Math.min(2400,(hard>.85?150:34)/Math.max(.03,size)*(.8+hard)),t);o.frequency.exponentialRampToValueAtTime(o.frequency.value*.6,t+.09);g.gain.setValueAtTime(v*(.4+.4*hard),t);g.gain.exponentialRampToValueAtTime(.0001,t+(hard>.85?.34:.10));o.connect(g).connect(bus);o.start(t);o.stop(t+.4)
    const n=ctx.createBufferSource(),len=Math.floor(ctx.sampleRate*.05),b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/len*7);n.buffer=b;const f=ctx.createBiquadFilter(),h=ctx.createGain();f.type='bandpass';f.frequency.value=500+4200*hard;f.Q.value=.8;h.gain.value=v*1.1;n.connect(f).connect(h).connect(bus);n.start(t)
  }
  // For a falling object the material and radius set the two resonances.
  function web(bus,name,level,of,size,delay=0){
    if(name==='knock')return knock(bus,level,of,size)
    if(name==='pop'){const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type='square';o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(660,t+.018);f.type='lowpass';f.frequency.value=2600;g.gain.setValueAtTime(.018,t);g.gain.setValueAtTime(.018,t+.03);g.gain.linearRampToValueAtTime(0,t+.042);o.connect(f).connect(g).connect(bus);o.start(t);o.stop(t+.05);return}
    // a window that goes, and one that wants an answer first
    if(name==='shut'){const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.setValueAtTime(620,t);o.frequency.setValueAtTime(410,t+.022);g.gain.setValueAtTime(.014,t);g.gain.linearRampToValueAtTime(0,t+.05);o.connect(g).connect(bus);o.start(t);o.stop(t+.06);return}
    if(name==='ding'){for(const [f,v] of [[784,.06],[1568,.02],[2349,.008]]){const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(g).connect(bus);o.start(t);o.stop(t+.75)}return}
    if(name==='doorfly'&&doorLatch instanceof AudioBuffer){
      const door=ctx.createBufferSource()
      door.buffer=doorLatch;door.connect(bus);door.start();return
    }
    if(name==='doorfly')return burst(bus,[[0,1800,880,2,.065,.035,.002],[.09,1100,560,2,.05,.05,.003]])
    // knuckles on the glass, three times, and then the rattle
    if(name==='anyone'){for(const [t0,v] of [[0,1],[.15,.85],[.30,1.1]]){const t=ctx.currentTime+t0;for(const [fr,to,a,l] of [[310,168,.172,.085],[905,540,.10,.045],[1790,1300,.035,.022]]){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a*v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(bus);o.start(t);o.stop(t+l+.02)}burst(bus,[[t0,2600,1200,.9,.10*v,.030,.002]])}web(bus,'nudge',level,null,null,.52);return}
    if(name==='nudge'){ // two short rattles, as if the desk itself were called
      for(const t0 of [0,.3]){const t=ctx.currentTime+delay+t0,g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.012);g.gain.setValueAtTime(.11,t+.17);g.gain.linearRampToValueAtTime(0,t+.22);g.connect(bus)
        const o=ctx.createOscillator(),m=ctx.createOscillator(),a=ctx.createGain(),d=ctx.createGain();o.type='triangle';o.frequency.value=196;m.type='square';m.frequency.value=27;a.gain.value=.5;d.gain.value=.5;m.connect(d).connect(a.gain);o.connect(a).connect(g);for(const q of [o,m]){q.start(t);q.stop(t+.24)}}
      return}
    if(name==='chime'){for(const [f,t0,v] of [[2093,0,.05],[3322,0,.022],[2349,.34,.032],[2093,.78,.02]]){const t=ctx.currentTime+t0,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+1.7);o.connect(g).connect(bus);o.start(t);o.stop(t+1.8)}return}
    return false
  }
  const focus={hers:.31,fold:1.5,whole:.64,chime:1.48,stir:.82,packed:2.77,
    bell:1.1,lever:.53,dark:.92,stare:.42,anyone:.85,drawn:1.7,peek:.28,fit:.25}
  function device(name,level=1,pan=0,size,where){
    if(!name)return
    const at=point(pan)?pan:where
    const tapes=id===7&&/^player(-\w+)?$/.exec(name),playback=name==='radio'&&id===5||!!tapes
    if(tapes)name='player'
    pulse(name,level,at&&eye&&!playback?{x:at.x-eye.x,y:at.y-eye.y,z:at.z-eye.z}:undefined)
    if(id===8&&name==='hum')return tube(name,level)
    if(!active)return playback?'請先開啟聲音':undefined
    if(name==='none')return
    if(focus[name])mix.focus(focus[name])
    if(id===2)return at&&stone(name,level,at)
    if(id===3&&name==='ford')return effects.wade(level,pan,size)
    if(id===3)return pool(name,level,at||pan)
    if(id===4)return play(name,level,at)
    if(id===5&&name==='impact')return effects.impact(level,pan)
    if(id===6&&name==='drip')return effects.drip(level,at||pan)
    if(id===9&&(name==='grass'||name==='marble'))return effects.turf(name==='marble',level,pan,size)
    const bus=mix.voice(focus[name]?'cues':'objects',at||anchors[name],.85,name==='rubber'||name==='knock'?0:.53)
    if(playback){
      const said=tapes?deck.key(tapes[1]?.slice(1)||'play',at):null,on=tapes?!!said:deck.toggle(name,at)
      burst(bus,[[0,2900,560,1.1,.2,.052,.002],[.054,1310,310,1,.15,.08,.003]])
      return tapes?said?'♪ '+said:'已暫停':on?'收音機播放中':'已停止播放'
    }
    if(id===12&&name==='rubber'){
      tone5(bus,0,158,70,.18*level,.135)
      tone5(bus,.003,325,165,.047*level,.064)
      burst(bus,[[0,1350,480,1.2,.12*level,.052,.002]])
      return
    }
    if(name==='drawn'){   // something is pulled out to a great length: a string let down, and the air of the car going after it
      const t=ctx.currentTime;for(const [f0,f1,a,d] of [[392,49,.050,2.6],[394.5,48.4,.040,2.9],[98,36,.075,3.4]]){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createBiquadFilter();o.type='triangle';l.type='lowpass';l.frequency.value=900;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*.42,t+.40);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(a*level,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(l).connect(g).connect(bus);o.start(t);o.stop(t+d+.05)}
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air.src.buffer;s.loop=true;f.type='bandpass';f.Q.value=2.2;f.frequency.setValueAtTime(1500,t);f.frequency.exponentialRampToValueAtTime(130,t+3.2);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.55*level,t+.18);g.gain.exponentialRampToValueAtTime(.0001,t+3.6);s.connect(f).connect(g).connect(bus);s.start(t);s.stop(t+3.7);return
    }
    if(name==='joint'||name==='leaves'){
      const now=ctx.currentTime,hits=name==='joint'?[[0,1,210,.15],[.15,.7,190,.15]]:[[0,.55,900,.75],[.72,1,170,.22]]
      for(const [w,l,f0,d] of hits){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=now+w;s.buffer=air.src.buffer;f.type='bandpass';f.frequency.value=f0;f.Q.value=1.3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(1.1*l*level,t+Math.min(.25,d*.3)*(name==='joint'?.05:1));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(bus);s.start(t,Math.random()*6,d+.05)}
      return
    }
    if(id===8)return tube(name,level,bus)
    if(id===0)return name==='bite'?bite(bus):cord(bus)
    if(id===11||id===0&&name==='seat')return car(bus,name)
    if(id===1)return garden(bus,name,level)
    if(id===9)return aloft(bus,name,level)
    if(id===7){
      if(name==='camera')burst(bus,[[.16,4700,590,1,.25,.096,.003],[.26,3320,910,1,.15,.06,.003]])
      if(desktop(ctx,bus,name,level))return
      if(name==='tune')return burst(bus,[[0,560,95,3,.19,.23,.005],[.02,2400,350,.9,.035,.17,.004]])
      if(name==='piece'||name==='whole')return web(bus,name==='piece'?'pop':'ding',level)
      if(name==='key')return burst(bus,[[0,3100,1160,1.2,.12,.041,.002],[.055,2200,870,1.1,.067,.04,.003]])
      return web(bus,name,level,pan,size)
    }
    if(id===5&&boy(bus,name,level,at))return
    if(id===6){
      if(name==='tug')burst(bus,[[0,620,300,1.3,.070,.16,.05],[.10,1500,700,1.8,.034,.10,.03]])
      if(name==='piece')burst(bus,[[0,1800,3800,.85,.055,.14,.032],[.055,850,470,1,.067,.08,.004]])
      if(name==='fit'||name==='whole'){
        burst(bus,[[0,1500,800,.9,.064,.065,.004],[.012,390,170,1,.16,.11,.003]])
        if(name==='whole')burst(bus,[[.07,920,420,.6,.074,.44,.13]])
      }
      return
    }
    if(id!==5&&!(id===12&&name==='switch'))return
    // A key bottoms out and springs back.
    if(name==='page')return garden(bus,'paper')
    if(name==='key'||name==='switch'||name==='play'||name==='VHS'||name==='tune'){
      const key=name==='key'
      burst(bus,[[0,key?2200:1250,610,1.5,.13,.052,.002],[key?.048:.085,2700,1500,1.6,.064,.05,.003]])
      if(name==='play'||name==='VHS')burst(bus,[[.08,180,360,4,.11,.77,.17],[.09,890,1410,1,.044,.69,.16],[.68,460,215,1,.14,.09,.005]])
      if(name==='tune')burst(bus,[[.07,3800,810,.64,.072,.69,.064],[.25,940,1750,6,.042,.26,.07]])
    }
  }
  function walk(...args){
    if(active)effects.walk(...args)
  }
  function setEnabled(enabled){
    if(enabled&&!ctx)init()
    active=enabled
    if(enabled)room(id)
    else deck.stop()
    mix.enable(active)
  }
  // A browser can suspend a default-on context until the first user gesture.
  function unlock(){
    if(active&&ctx.state!=='running')return ctx.resume()
  }
  return {room,walk,trigger,ball,latch,device,doors,depart,slide,unlock,
    start(){if(!active)setEnabled(true)},
    get spatial(){return mix?.spatial??spatial},
    set spatial(value){
      spatial=value
      if(!mix)return
      mix.spatial=value
      placeMachines()
    },
    get on(){return active},get tape(){return deck?.playing||null},async toggle(){
      setEnabled(!active)
      await unlock()
      return active
  },tick(t,fan,position,pace,q){
    eye=position
    if(!active)return
    mix.listen(eye,q,snap);snap=false
    const hush=id===5?pace?.hush||0:0
    const open=id===10&&eye?Math.min(1,Math.max(0,(-eye.z-14)/6)):0
    const pressure=id===6?pace?.pressure||0:0
    const gaze=id===9?pace||0:0
    const width=1-.64*pressure-.77*gaze
    const cloud=id===0||id===11?pace?.cloud||0:0
    mix.atmosphere(cloud,(1-.47*pressure)*(1-.63*open))
    deck.tick(eye,hush)
    const strength=id===12?pace||0:id===8?lit:(1-hush)*(1-.72*gaze)
    tone.tick(rooms[id]?id:10,t,strength,width,cloud,open)
    if(id===5&&pace?.uniforms){
      if(!thrust){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),s2=ctx.createBufferSource(),f2=ctx.createBiquadFilter(),g=ctx.createGain(),h=ctx.createGain();s.buffer=s2.buffer=air.src.buffer;s.loop=s2.loop=true;f.type='lowpass';f.frequency.value=92;f2.type='lowpass';f2.frequency.value=520;h.gain.value=.16;g.gain.value=0;s.connect(f).connect(g);s2.connect(f2).connect(h).connect(g);g.connect(mix.rail);s.start();s2.start(0,3);thrust={g,f,f2}}
      const k=pace.roar,q=1-pace.hush
      param(thrust.g.gain,k*(2.5+.5*Math.sin(t*11)*Math.sin(t*3.7)),.10);param(thrust.f2.frequency,300+900*k,.2)
      param(track.g.gain,.13*q*(1-.7*k),.16);param(air.g.gain,.23*q+.002,.16);param(env.gain,.012*q,.16)
    }
    // in the last carriage one hears time go by, and nothing when it does not
    if(id===12&&pace!=null){param(track.g.gain,.31*pace,.05);param(air.g.gain,.015+.24*pace,.06);param(env.gain,.018*pace,.05)}
    if(id===5&&fan&&eye&&anchors.fan){
      const {x,y,z}=anchors.fan
      const d=Math.hypot(eye.x-x,eye.y-y,eye.z-z)
      const direct=Math.max(0,Math.cos(fan.yaw-Math.atan2(eye.x-x,eye.z-z)))
      const volume=fan.power*(1-hush)/(1+d*.95)
      param(fanWind.g.gain,volume*(.096+.127*direct),.065)
      param(fanWind.f.frequency,217+640*fan.power,.085)
      param(motor.frequency,19+fan.power*53,.065)
      param(coil.gain,volume*(.053+.004*Math.cos(fan.rotor*4)),.075)
    }
    if(id===0&&eye&&anchors.stove){
      // water about to boil, for whoever comes near the stove
      const {x,z}=anchors.stove
      const d=Math.hypot(eye.x-x,eye.z-z)
      if(t>ember&&d<3.5){
        ember=t+.31+Math.random()**2*1.8
        const k=(.03+.071*Math.random())/(1+.46*d*d)
        burst(fanPoint,[[0,1750+2100*Math.random(),720,1.18,k,.029,.002],
          [.017,480,155,.87,.82*k,.087,.003],[.06,2300,1500,1.5,.28*k,.033,.004]])
      }
      param(fanWind.g.gain,.168/(1+.5*d*d)*(1+.25*Math.sin(t*1.7)*Math.sin(t*.61)),.12);param(fanWind.f.frequency,2300,.1)
    }
    if(id===8){
      param(track.g.gain,.033*lit,.21);param(env.gain,.005*lit,.2)
      param(air.g.gain,.021+.049*lit,.24)
    }
    if(id===9&&pace!=null)param(air.f.frequency,620-430*pace,.12)
    // The classroom closes around the listener. Beyond the low beams
    // the fluorescent buzz recedes and the high windows let the air back in.
    if(id===6&&pace){
      const {tv}=pace
      param(track.g.gain,.14+.11*pressure,.24)
      param(air.f.frequency,820-680*pressure,.23)
      param(air.g.gain,.22-.095*pressure,.23)
      param(env.gain,.008+.017*pressure,.24)
      param(scrape.f.frequency,2300,.18)
      param(scrape.g.gain,.004+.043*tv,.12)
    }
    if(id===10&&eye){
      // The track and last fluorescent fitting fall away before the light.
      param(track.g.gain,.065*(1-open),.45)
      param(env.gain,.007*(1-open),.45)
      param(air.f.frequency,340+510*open,.4)
      param(air.g.gain,.14+.035*open,.4)
    }
  }}
}
