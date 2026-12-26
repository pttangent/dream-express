// Render the project's actual Web Audio graph twice. Both halves use the same
// clock, listener motion, pseudo-random variations and audition gain.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
import {cues,materials} from './catalog.mjs'
import {audioPage} from '../audio-page.mjs'

async function pair({cue,materials,seed}){
  const {audioEngine}=await import('/audio.js')
  const {room:r,key:k,duration}=cue,rate=48000,frames=Math.round(rate*duration)
  const point=(x,y,z)=>({x,y,z})
  const clamp=x=>Math.max(0,Math.min(1,x))
  async function one(spatial){
    let rnd=seed,ctx
    Math.random=()=>((rnd=rnd*16807%2147483647)-1)/2147483646
    const shift=k==='rails'?4.5:0
    window.AudioContext=class extends OfflineAudioContext{
      constructor(){super(2,frames+shift*rate,rate);ctx=this}
    }
    const sound=audioEngine(undefined,{spatial})
    const mixed=cue.kind==='環境'||['depart','rails','launch','climb','float','return','fall','low','echo','exit','tail','night','approach','turning','time','still','cascade','behind','pair','stare','release'].includes(k)
    const machine=['radio','player'].includes(k)
    sound.start()
    sound.room(r,{front:-1.8},{fan:point(1.14,1.12,-.75),stove:k==='wind'?null:point(-1,.75,.4),tv:point(.78,1.2,-1.61)})
    const m=sound.monitor
    if(!mixed){m.rail.gain.value=0;m.air.gain.value=0;if(!machine)m.machines.gain.value=0}
    if(k==='wheels')m.air.gain.value=.14
    if(k==='hum')m.rail.gain.value=.45
    if(k==='stove')m.air.gain.value=.12
    const pos=point(.43,1.14,-1.08)
    const play=(name,at=pos,level=1)=>sound.device(name,level,at)
    const land=(x,z,rad,soft=false)=>sound.device('impact',.83,{radius:rad,soft,at:point(x,.03,z)})
    const walk=(wet=false,speed=.58,layer)=>sound.walk(.72,.72/(speed*2.5),1,wet,()=>layer)
    const back=point(.66,.77,1.29)
    const ticks=(duration+shift)*8
    function update(i){
      const t=i/8,u=clamp(t/duration),n=i-2,once=n===0
      let pace=0,fan=null,yaw=0,eye=point(0,1.47,0)
      if(k==='cross')pace={cloud:Math.sin(Math.PI*u)**2}
      if(k==='fan'||k==='hearth'||k==='stove')yaw=Math.PI*clamp((u-.33)*2)
      if(k==='fan'||k==='breeze')fan={power:k==='fan'?.95:.39,rotor:t*59,yaw:-1+.69*Math.sin(t)}
      if(r===5&&['launch','climb','float','return','fall'].includes(k)){
        const [roar,hush]={launch:[clamp(u*2),0],climb:[1-u,u],float:[0,.7+.296*clamp(2*u)],return:[.22*(1-u),1-clamp(1.7*u)],fall:[0,.66*(1-clamp(3*u))]}[k]
        pace={uniforms:{},roar,hush}
      }
      if(r===6)pace={pressure:k==='low'?clamp(u*1.4):k==='echo'?.85:0,tv:k==='school'?.81:.31}
      if(r===8)sound.device('hum',k==='dead'?0:k==='cascade'?clamp(1.2-1.5*u):1)
      if(r===9)pace=k==='stare'?clamp(u*2):k==='release'?1-u:.02
      if(k==='exit')eye.z=-13-8*u
      if(r===12)pace=k==='still'?clamp(1.6-3.6*u):k==='time'?Math.sin(Math.PI*u):k==='night'?.46:.92
      sound.tick(t,fan,eye,pace,{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})
      if(n<0||cue.kind==='環境')return
      if(k==='depart'||k==='rails'){if(once)sound.depart();return}
      if(['doors','slide','trigger'].includes(k)){if(once)sound[k]();return}
      if(k[0]==='#'||k==='collect'||r===2&&['flower','fit','vase'].includes(k)){
        if(once)sound.latch(k==='flower'?'petal':k.replace('#',''),point(-.42,.95,-1.05))
        return
      }
      const step=n%4===0&&n<=16,j=n/4,side=j%2?1:-1
      if(k==='step'||['tile','soil','flowers','wet','tail'].includes(k)){
        if(k==='wet'&&once)walk(true)
        if(step&&!(k==='wet'&&once)&&(k!=='tail'||j<2)){
          const brush=k==='flowers'?.95:0
          walk(false,.6,{soil:brush||k==='soil'?1:0,brush,at:point(side*.37,.56,-.18)})
        }
        return
      }
      if(['enter','shallow','deep','run'].includes(k)){
        if(n%(k==='run'?3:4)||t>duration-.78)return
        const f=n/(k==='run'?3:4),pace=k==='run'?.98:.51
        if(k==='enter'&&!f){walk();return}
        const depth=k==='enter'?clamp(.28*f):k==='shallow'?.13:k==='run'?.68:1
        sound.device('ford',.42+.58*pace,f%2?.16:-.16,{depth,pace})
        return
      }
      if(['his','hers','pair','behind'].includes(k)){
        if(step&&(k==='his'||k==='pair'))play('his',point(k==='his'?-.72:side*.14,0,-.42),.9)
        if((k==='pair'?n%5===3:n%5===0)&&k!=='his'&&t<duration-.58)play('hers',point(k==='hers'?1.04:-.66,0,Math.max(.5,2.38-.067*n)),.91)
        return
      }
      if(['grass','path','pressed','marble'].includes(k)){
        if(step)sound.device(k==='marble'?k:'grass',.98,.18,{side,cover:k==='path'?.05:k==='pressed'?.31:1,pace:.62})
        return
      }
      if(r===7&&materials.includes(k)){
        if(once||n===5)sound.device('knock',n?.42:.9,k,k==='steel'?.13:k==='crease'?.032:.075,point(n?.78:-.57,.04,-.96))
        return
      }
      if(k==='patter'||k==='soak'){if(n%2===0&&n<11)play(k,point(-.45,.02,-.88));return}
      if(k==='low'||k==='echo'){if((n===6||n===15&&k==='low'))play('drip',point(-.8,0,-.95));return}
      if(k==='puzzle'||k==='finish'){
        if(once||n===10)play('piece',point(-.53,.7,-.78))
        if(n===4||n===14)play(k==='finish'&&n===14?'whole':'fit',pos)
        if(k==='finish'&&n===18)sound.latch('unlock')
        return
      }
      if(k==='countdown'){if(n%8===0&&n<=32)play(n===32?'pips':'pip',pos);return}
      if(k==='cascade'){if(n%3===0&&n<=27)play('pop',point(Math.sin(n)*1.8,1+n*.04,-1.4));return}
      if(k==='fall'){if(n===4||n===6||n===11||n===16)land(Math.sin(n),-1,.05+.007*n);return}
      if(['time','still','approach','turning'].includes(k)){
        if(k==='turning'&&once)play('drawn',back)
        if(n===3&&k==='approach')play('rubber',point(.8,0,-1.3))
        if(n===9||n===20&&k!=='still')play('joint',point(.31,0,-.3),.72)
        return
      }
      if(['launch','climb','return','float','exit'].includes(k))return
      if(k==='key'||k==='tick'||k==='focus'){if(n%(k==='focus'?1:3)===0&&n<9)play(k,pos,.88);return}
      if(!once)return
      if(k==='drip'){play(k,point(-1,.02,-.51));return}
      if(k==='left'||k==='right')return play('drip',point(k==='left'?-.99:1.03,.02,-.48))
      if(k==='fold')return play(k,point(-2.2,.65,-3.6),2)
      if(k==='bounce')return play('ball',point(1.23,.39,-1.27))
      if(k==='ball')return sound.ball()
      if(k==='sort')return play('fit')
      if(k==='light'||k==='heavy'||k==='soft')return land(k==='heavy'?1.61:-1.56,-.61,k==='light'?.029:k==='heavy'?.16:.11,k==='soft')
      if(k==='packed')return play(k,back)
      if(k==='stir')return play(k,point(-1.32,.52,-1.1))
      if(k==='chime')return play(k,point(-1.25,2.15,-1.52))
      if(k==='radio'||k==='player')return play(k,point(-.83,.81,-.69))
      if(k==='stare')return play(k,point(-.72,1.64,-1))
      play(k)
    }
    update(0)
    const pause=[]
    for(let i=1;i<ticks;i++)pause.push(ctx.suspend(i/8).then(()=>{update(i);return ctx.resume()}))
    const [b]=await Promise.all([ctx.startRendering(),...pause])
    return [0,1].map(c=>b.getChannelData(c).slice(shift*rate))
  }
  const A=await one(false),B=await one(true)
  let peak=0,energy=0,difference=0
  const bars=[]
  for(let i=0;i<frames;i++){
    for(let c=0;c<2;c++){
      peak=Math.max(peak,Math.abs(A[c][i]),Math.abs(B[c][i]))
      energy+=A[c][i]**2+B[c][i]**2
      difference+=(A[c][i]-B[c][i])**2
    }
    const b=Math.floor(i*160/frames)
    bars[b]=Math.max(bars[b]||0,...[A[0],A[1],B[0],B[1]].map(v=>Math.abs(v[i])))
  }
  if(!(peak>.000002&&(difference>0||k==='dead')))throw Error('empty or identical '+cue.id+' '+k+' '+peak+' '+difference)
  const gain=Math.min(k==='dead'?1:Infinity,.7/peak,.068/Math.sqrt(energy/(4*frames)))
  const pcm=new Int16Array(4*frames)
  for(const [j,s] of [A,B].entries())for(let i=0;i<frames;i++){
    const fade=gain*Math.min(1,i/1500,(frames-i-1)/5500)
    for(let c=0;c<2;c++)pcm[j*frames*2+i*2+c]=Math.round(32767*fade*s[c][i])
  }
  const data=new Uint8Array(pcm.buffer),pieces=[]
  for(let i=0;i<data.length;i+=32766)pieces.push(btoa(String.fromCharCode(...data.subarray(i,i+32766))))
  return {data:pieces.join(''),bars:bars.map(v=>Math.round(100*Math.sqrt(v/peak))),peak,diff:Math.sqrt(difference/energy)}
}
const dir='.work/atlas/audio'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
try{
  const p=await audioPage(b)
  // Audition the foreground by itself. Expose the mixer only to this local
  // renderer and suppress Webcore's automatic entry cue during other samples.
  const src=readFileSync('src/audio.js','utf8').replace('return {room,walk','return {get monitor(){return mix},room,walk').replace("if(n===7&&active)desktop","if(false)desktop")
  await p.route('**/audio.js',route=>route.fulfill({body:src,contentType:'application/javascript'}))
  for(const [i,cue] of cues.entries()){
    const stem=dir+'/'+cue.id
    if(process.argv.length>2?!process.argv.slice(2).includes(String(cue.id)):existsSync(stem+'.json'))continue
    try{
      const {data,...metrics}=await p.evaluate(pair,{cue,materials,seed:10577+i})
      execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','192k','-joint_stereo','0',stem+'.mp3'],{input:Buffer.from(data,'base64')})
      writeFileSync(stem+'.json',JSON.stringify(metrics))
      console.log(i,cue.id,cue.key,metrics.diff.toFixed(4))
    }catch(e){console.log('FAIL',cue.id,e.message.slice(0,190));process.exitCode=1}
  }
}finally{await b.close()}
