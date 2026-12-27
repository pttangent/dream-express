// node tools/audio-test.mjs — render into memory, without touching loudspeakers.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {audioPage} from './audio-page.mjs'

import {Mesh,BoxGeometry,Vector3,PerspectiveCamera} from 'three'
import {weightless} from '../src/weightless.js'

// Even if a shelf empties all at once, only the closest hard landing wins.
const contacts=[],cam=new PerspectiveCamera()
cam.position.set(0,1,0)
const drift=weightless(false,(body,level)=>contacts.push({body,level}))
for(let i=0;i<16;i++){
  const box=new Mesh(new BoxGeometry(.08,.08,.08))
  box.position.set(.15*i,1,-1)
  drift.loose(drift.add(box),new Vector3())
}
for(let frame=0;frame<90;frame++)drift.tick(frame/60,1/60,1,0,cam)
assert.equal(contacts.length,1)
assert.equal(contacts[0].body,drift.list[0])
assert.ok(contacts[0].level>0&&contacts[0].level<=1)

const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
try{
  const page=await audioPage(browser)
  const results=await page.evaluate(async()=>{
    const {foley}=await import('/foley.js'),{audioEngine}=await import('/audio.js')
    const {mixer}=await import('/mix.js')
    let seed=21
    Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
    function desk(c,id){
      const mix=mixer(c)
      mix.enter(id);mix.enable(true)
      return mix
    }
    const rate=44100,results={}
    function measure(buffer){
      const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
      let peak=0,left=0,right=0,tail=0
      for(let i=0;i<l.length;i++){
        peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
        left+=l[i]**2;right+=r[i]**2
        if(i>rate*.32)tail+=l[i]**2+r[i]**2
      }
      return {peak,left,right,tail}
    }
    for(const [name,id,wet,weight] of [['stone',10],['web',7],['weird',9],['cloud',2],['wake',12],['water',3,true],['float',5,false,0],['drip',6],['impact',5],['oak',1],['loam',1],['flowers',1],['turf',9],['marble',9],['shallows',3],['deep',3]]){
      const ctx=new OfflineAudioContext(2,rate,rate),noise=ctx.createBuffer(1,rate,rate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()-.5
      const f=foley(ctx,desk(ctx,id),noise)
      f.enter(id)
      if(name==='drip')f.drip(1,.8)
      else if(name==='impact')f.impact(1,{pan:-.8,radius:.08,soft:false})
      else if(id===1)f.walk(.35,.23,1,false,()=>({soil:name==='oak'?0:1,brush:name==='flowers'?1:0,at:{x:.38,y:.6,z:-.16}}),{position:{x:0,z:0},rotation:{y:0}})
      else if(name==='turf'||name==='marble')f.turf(name==='marble',1,.18,{cover:1})
      else if(name==='shallows'||name==='deep')f.wade(.85,-.16,{depth:name==='deep'?1:.08,pace:.66})
      else f.walk(.32,.1,weight??1,wet)
      results[name]=measure(await ctx.startRendering())
    }
    // A fixed source to the listener's right, then a half turn and a
    // retreat. Measure the waveform, not the panner's configuration.
    for(const spatial of [true,false]){
      const c=new OfflineAudioContext(2,rate*2,rate),mix=desk(c,3)
      mix.spatial=spatial
      const eye={x:10,y:1.5,z:-8},back={x:0,y:1,z:0,w:0}
      mix.listen(eye,null,true)
      const o=c.createOscillator(),a=c.createGain()
      o.frequency.value=2470;a.gain.value=.035
      o.connect(a).connect(mix.voice('objects',{...eye,x:11.6},.32))
      o.start()
      const later=(t,fn)=>c.suspend(t).then(()=>{fn();return c.resume()})
      const [b]=await Promise.all([c.startRendering(),
        later(.35,()=>mix.listen(eye,back)),
        later(.77,()=>mix.listen({...eye,x:-2},back)),
        later(1.25,()=>mix.enter(12))])
      const energy=(channel,start,end)=>b.getChannelData(channel)
        .subarray(start*rate,end*rate).reduce((sum,x)=>sum+x*x,0)
      if(!(energy(1,.13,.32)>1.6*energy(0,.13,.32)))throw Error('right before turn '+spatial)
      if(!(energy(0,.54,.73)>1.6*energy(1,.54,.73)))throw Error('left after turn '+spatial)
      if(!(energy(0,.54,.73)>5*energy(0,1,1.19)))throw Error('distance '+spatial)
      if(energy(0,1.72,1.91)>1e-8)throw Error('old scene still audible')
    }
    // Switch without retriggering a sound. A signal to the hard right
    // reaches the far ear via HRTF only, with reflections turned off.
    {
      const c=new OfflineAudioContext(2,rate*2,rate),mix=desk(c,5)
      const source=c.createOscillator(),trim=c.createGain()
      source.frequency.value=820;trim.gain.value=.04
      source.connect(trim).connect(mix.voice('objects',{x:1.5,y:0,z:0},0))
      source.start()
      const flip=(t,v)=>c.suspend(t).then(()=>{mix.spatial=v;return c.resume()})
      const [b]=await Promise.all([c.startRendering(),flip(.5,false),flip(1,true)])
      const ear=(channel,t)=>b.getChannelData(channel).subarray(t*rate,(t+.16)*rate).reduce((s,v)=>s+v*v,0)
      if(!(ear(0,.25)>.001&&ear(0,.72)<1e-6&&ear(0,1.3)>.001&&ear(1,.72)>.001))throw Error('live A/B')
    }
    // Gain automation acts on the continuous bed, without gating a cue.
    {
      const c=new OfflineAudioContext(2,rate*2,rate),mix=desk(c,1)
      const o=c.createOscillator(),g=c.createGain();g.gain.value=.021
      o.connect(g).connect(mix.air);o.start()
      const duck=c.suspend(.25).then(()=>{mix.focus(.35);return c.resume()})
      const mute=c.suspend(1.46).then(()=>{mix.enable(false);return c.resume()})
      const [b]=await Promise.all([c.startRendering(),duck,mute])
      const power=t=>b.getChannelData(1).subarray(t*rate,(t+.1)*rate).reduce((s,v)=>s+v*v,0)
      if(!(power(.45)<power(.1)*.45&&power(1.32)>power(.1)*.8&&power(1.8)<1e-8))throw Error('duck / release / mute')
    }
    // Exercise the same public API as main.js, including room changes while muted.
    let ctx
    window.AudioContext=class extends OfflineAudioContext{
      constructor(){super(2,rate,rate);ctx=this}
      async resume(){}
      createMediaElementSource(){return this.createGain()}
    }
    // the tapes are files; what counts here is that they are started and stopped
    let played=0,paused=0
    window.Audio=class{play(){played++;return Promise.resolve()}pause(){paused++}}
    const {desktop,transport}=await import('/deviceAudio.js')
    for(const name of ['online','alert','message','folderOpen','folderClose','handheld','camera','disk','radio']){
      const c=new OfflineAudioContext(2,rate,rate)
      if(name==='radio'){
        const deck=transport(c,desk(c,5))
        deck.toggle(name,{x:1,y:0,z:0})
        deck.tick({x:0,y:0,z:0})
        c.suspend(.72).then(()=>{deck.stop();return c.resume()})
      }else desktop(c,c.destination,name,1)
      const audio=await c.startRendering()
      results[name]=measure(audio)
      if(audio.getChannelData(1).some((v,i)=>i>rate*.85&&v!==0))throw Error(name+' did not stop')
    }
    const check=audioEngine()
    check.room(7)
    if(check.device('player')!=='請先開啟聲音')throw Error('muted start')
    await check.toggle()
    let stops=0
    const stop=AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop=function(...args){
      if(this.loop&&this.buffer?.duration===16)stops++
      return stop.apply(this,args)
    }
    check.device('player')
    await check.toggle()
    if(played!==1||paused!==1)throw Error('mute did not stop tape')
    check.room(5)
    await check.toggle()
    check.device('radio')
    check.room(6)
    if(stops!==1)throw Error('radio escaped its room')
    AudioBufferSourceNode.prototype.stop=stop
    const engine=audioEngine()
    engine.room(0)
    await engine.toggle()
    for(const id of [0,11,1,3,2,4,5,6,7,9,8,10,12]){
      engine.room(id)
      const state=id===6?{pressure:.8,tv:.4}:id===5?{uniforms:{},roar:.3,hush:.2}:0
      engine.tick(1,null,{x:0,y:1.5,z:-4},state)
      engine.walk(.31,.1,1,false)
      if(id===2)engine.device('hers',.65,{x:-1,y:-1.5,z:2})
      if(id===3)engine.device('ford',.8,.16,{depth:.72,pace:.6})
      if(id===4)engine.device('scatter',.8,{x:1,y:-1,z:0})
      if(id===11)for(const name of ['stamp','locked','open','slide'])engine.latch(name)
      if(id===7){
        for(const name of ['key','piece','whole','tune','shut','nudge','anyone','chime'])engine.device(name)
        engine.device('knock',.8,'steel',.12)
      }
      if(id===9)for(const name of ['grass','marble','turn','land','stare','release'])engine.device(name,.6,.55)
      if(id===5)for(const name of ['key','switch','page','play','VHS','radio','tune'])engine.device(name)
      if(id===6)for(const name of ['piece','fit','whole','drip'])engine.device(name)
    }
    results.mix=measure(await ctx.startRendering())
    return results
  })
  console.table(results)
  for(const name of ['weird','cloud','wake','water','float'])assert.equal(results[name].peak,0,name)
  for(const name of ['web','stone','drip','impact','mix','online','alert','message','folderOpen','folderClose','handheld','camera','disk','radio'])assert.ok(results[name].peak>0&&results[name].peak<1,name)
  for(const name of ['oak','loam','flowers','turf','marble','shallows','deep']){
    assert.ok(results[name].peak>0&&results[name].peak<.94,name)
  }
  assert.ok(results.flowers.tail>results.loam.tail)
  assert.ok(results.marble.tail>results.turf.tail)
  assert.ok(results.deep.tail>results.shallows.tail)
  assert.ok(results.stone.tail>0)
  assert.ok(results.drip.right>results.drip.left)
  assert.ok(results.impact.left>results.impact.right)
  for(const name of ['radio'])assert.ok(results[name].right>results[name].left&&results[name].tail>0)
}finally{await browser.close()}
