// A scripted audition of the actual Web Audio graph. Use the same gain
// for every stop, including the quiet after the switch and after landing.
import {writeFile,mkdir} from 'node:fs/promises'
import {audioPage} from './audio-page.mjs'
import {chromium} from 'playwright'

async function audition(spatial){
  const {audioEngine}=await import('/audio.js')
  const rate=48000,length=96
  let ctx,seed=614
  Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
  window.AudioContext=class extends OfflineAudioContext{
    constructor(){super(2,rate*length,rate);ctx=this}
  }
  const audio=audioEngine(undefined,{spatial})
  audio.start()
  const pos=(x,y,z)=>({x,y,z})
  const stops=[
    [0,0,{stove:pos(-1.02,.72,1.98),switch:pos(-.58,1.98,1.42)}],
    [7,11],[12,1],[22,3],[35,2],[42,4],[47,5,{fan:pos(1.704,1.065,-.579)}],
    [55,6,{tv:pos(1.02,1.81,-1.12)}],[60,7,{tv:pos(2.36,1.1,3.12)}],
    [65,9],[75,8,{tv:pos(.42,2,-3.75)}],[82,10],[88,12]
  ]
  const events=new Map()
  const at=(t,fn)=>events.set(t,fn)
  const sound=(t,...args)=>at(t,()=>audio.device(...args))
  const step=(t,soil=0,brush=0)=>at(t,()=>audio.walk(.71,.48,1,false,()=>({soil,brush,at:pos(t%1?.4:-.4,.64,-.24)})))
  function steps(t,count,soil,brush){
    for(let i=0;i<count;i++)step(t+.5*i,soil,brush)
  }
  steps(1.5,3);sound(3,'switch');at(4,audio.doors);at(5.5,audio.depart)
  steps(8.5,3);at(10,()=>audio.latch('stamp',pos(-.6,.74,-1)));at(10.75,()=>audio.latch('slide'))
  steps(13,4);steps(15,4,1,.15);steps(17,6,1,1)
  for(let i=0;i<4;i++)sound(20+i*.25,'soak',.95,pos(.48,0,-.6))
  steps(23,3)
  for(let i=0;i<12;i++){
    const depth=Math.min(1,(i+1)/4,(12-i)/4),pace=i<5?.42:.83
    at(24.5+.5*i,()=>{
      audio.walk(.59,.4,1,true)
      audio.device('ford',.42+.58*pace,i%2?.16:-.16,{depth,pace})
    })
  }
  steps(30.5,5);sound(33.25,'lap',.9,pos(-1.5,0,-.7))
  for(let i=0;i<5;i++)sound(36+i*.5,'his',.83,pos(i%2?.11:-.11,0,0))
  for(let i=0;i<4;i++)sound(36.75+i*.75,'hers',1,pos(-.95,0,2.8-i*.42))
  at(41,()=>audio.latch('vase',pos(.45,1.1,-.5)))
  sound(43,'roll',1,pos(1.4,1,-.2));sound(44,'ball',.9,pos(-1.2,.6,-1))
  sound(45,'rustle',.7,pos(-1,.6,-.6));sound(45.75,'splash',.68,pos(1.1,.45,.6))
  sound(49,'stir',1,pos(-.65,.45,1.8))
  sound(51,'packed',1,pos(-.65,.45,1.8))
  steps(56,3);sound(57.75,'drip',1,pos(-.82,0,-.7));sound(58.5,'drip',1,pos(1.3,0,.3))
  sound(59,'whole');sound(61,'anyone');sound(62.5,'chime',1,pos(-1.8,2.08,.45))
  sound(64.25,'shut',1,pos(.4,1.42,-1))
  for(let i=0;i<7;i++)sound(66+i*.5,'grass',1,.24,{cover:i<3?.05:1,pace:.6,side:i%2?1:-1})
  sound(69.75,'turn',.65);sound(72,'land',.73)
  for(let i=0;i<4;i++)sound(72.5+i*.5,'marble',1,.1,{side:i%2?1:-1})
  sound(76.5,'snow',1,pos(-1,1.1,-1));sound(77.5,'lever',1,pos(1.2,1.3,-.3))
  for(let i=0;i<6;i++)sound(78+i*.25,'pop',1,pos((i%2?1:-1)*1.8,1+i*.38,-1.7))
  sound(79.75,'dark')
  steps(83,5);sound(89.5,'rubber',.72,pos(.78,.06,-1))
  sound(90.5,'drawn',.85,pos(.9,1.15,-.82));sound(92,'joint',.75)
  let index=-1
  function tick(t){
    if(t===stops[index+1]?.[0]){
      index++
      const [,room,anchors]=stops[index]
      audio.room(room,{front:-1.4},anchors)
    }
    const [,room]=stops[index]
    const eye=room===0?pos(.1,1.55,1.3):pos(0,1.55,room===10?-14-Math.min(6,t-82):0)
    const fan=room===5?{yaw:-1.35+.5*Math.sin(t),power:.74,rotor:54*t}:null
    const pace=room===6?{pressure:1-Math.abs(t-57.5)/2.5,tv:.48}:
      room===12?Math.min(1,Math.max(0,94-t)):room===9?.24:
      room===11?{cloud:Math.max(0,1-(t-7)*.9)}:room===0?{cloud:Math.max(0,t-6)}:0
    const turn=room===5?Math.PI*Math.min(1,Math.max(0,t-51.5)/1.7):0
    if(room===8)audio.device('hum',Math.max(0,Math.min(1,(79.75-t)*.44)))
    audio.tick(t,fan,eye,pace,{x:0,y:Math.sin(turn/2),z:0,w:Math.cos(turn/2)})
    events.get(t)?.()
  }
  tick(0)
  const pauses=[]
  for(let frame=1;frame<length*8;frame++){
    const t=frame/8
    pauses.push(ctx.suspend(t).then(()=>{tick(t);return ctx.resume()}))
  }
  const [buffer]=await Promise.all([ctx.startRendering(),...pauses])
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
  function level(a,b){
    let peak=0,energy=0,side=0
    for(let i=Math.round(a*rate);i<Math.round(b*rate);i++){
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
      energy+=l[i]**2+r[i]**2;side+=(l[i]-r[i])**2
    }
    const db=v=>Math.round(10*Math.log10(v)*10)/10
    return {peak:db(peak**2),rms:db(energy/(2*(b-a)*rate)),side:db(side/(2*energy))}
  }
  const levels=stops.map(([t,id],i)=>({id,t,...level(t,stops[i+1]?.[0]||length),bed:level(t+.6,t+.98).rms}))
  const wav=new ArrayBuffer(44+buffer.length*4),v=new DataView(wav)
  const str=(offset,s)=>{for(let j=0;j<s.length;j++)v.setUint8(offset+j,s.charCodeAt(j))}
  const u=(o,n)=>v.setUint32(o,n,true),h=(o,n)=>v.setUint16(o,n,true)
  str(0,'RIFF');u(4,wav.byteLength-8);str(8,'WAVEfmt ');u(16,16);h(20,1);h(22,2)
  u(24,rate);u(28,rate*4);h(32,4);h(34,16);str(36,'data');u(40,wav.byteLength-44)
  for(let i=0;i<buffer.length;i++){
    const fade=Math.min(1,(buffer.length-i)/(.18*rate),i/(.12*rate))
    v.setInt16(44+4*i,Math.round(32767*l[i]*fade),true)
    v.setInt16(46+4*i,Math.round(32767*r[i]*fade),true)
  }
  const bytes=new Uint8Array(wav),pieces=[]
  for(let i=0;i<bytes.length;i+=32766)pieces.push(btoa(String.fromCharCode(...bytes.subarray(i,i+32766))))
  return {levels,base64:pieces.join('')}
}

// Re-render with the same seed and timing. Four seconds each, stereo
// followed by headphones. Leave dynamics and the master gain untouched.
function compare(stereo,spatial){
  const rate=48000,frames=4*rate
  const chunks=[spatial.subarray(0,44)]
  for(const start of [16.5,26.25,35.75,50.75,82.5]){
    for(const mix of [stereo,spatial]){
      const offset=44+4*start*rate
      const clip=Buffer.from(mix.subarray(offset,offset+frames*4))
      for(let i=0;i<frames;i++){
        const fade=Math.min(1,i/(rate*.06),(frames-i-1)/(rate*.11))
        if(fade===1)continue
        for(const j of [4*i,4*i+2])clip.writeInt16LE(Math.round(clip.readInt16LE(j)*fade),j)
      }
      chunks.push(clip)
    }
  }
  const wav=Buffer.concat(chunks)
  wav.writeUInt32LE(wav.length-8,4);wav.writeUInt32LE(wav.length-44,40)
  return wav
}

const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
try{
  const page=await audioPage(browser)
  const {levels,base64}=await page.evaluate(audition,true)
  console.table(levels)
  if(levels.some(l=>!(l.peak<0&&l.rms>-80&&Number.isFinite(l.side))))throw Error('Invalid mix')
  if(!process.argv[2])await mkdir('.work',{recursive:true})
  const spatial=Buffer.from(base64,'base64')
  await writeFile(process.argv[2]||'.work/mix-preview.wav',spatial)
  if(process.argv[3]){
    const other=await page.evaluate(audition,false)
    const stereo=Buffer.from(other.base64,'base64')
    if(stereo.length!==spatial.length||stereo.equals(spatial))throw Error('Invalid comparison')
    await writeFile(process.argv[3],compare(stereo,spatial))
  }
}finally{await browser.close()}
