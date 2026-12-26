import assert from 'node:assert/strict'
import {pulse} from '../src/haptics.js'
import {audioEngine} from '../src/audio.js'

const calls=[]
const pad={connected:true,buttons:Array(16),vibrationActuator:{playEffect(type,o){calls.push({type,...o});return Promise.resolve()}}}
globalThis.document={body:{dataset:{input:'mouse'}},hidden:false}
Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>[null,pad]},configurable:true})
const audio=audioEngine(pulse)
audio.room(2)
const at={x:0,y:-1.5,z:1}
audio.device('hers',1,at)
assert.equal(calls.length,0)
document.body.dataset.input='pad'
audio.device('his',1,at)
assert.equal(calls.length,0)
audio.device('hers',.8,at)
audio.device('hers',.8,at)
assert.equal(calls.length,1)
assert.equal(calls[0].type,'dual-rumble')
assert.ok(calls[0].weakMagnitude>0&&calls[0].weakMagnitude<.15)
audio.latch('stamp')
assert.equal(calls.length,2)
assert.ok(calls[1].strongMagnitude>calls[0].strongMagnitude)
audio.device('scatter',1,at)
assert.equal(calls.length,2)
await new Promise(resolve=>setTimeout(resolve,130))
document.hidden=true
audio.latch('collect')
assert.equal(calls.length,2)
document.hidden=false
audio.latch('collect')
assert.equal(calls.length,3)
await new Promise(resolve=>setTimeout(resolve,125))
pad.vibrationActuator=null
audio.latch('stamp')
pad.connected=false
audio.latch('stamp')
assert.equal(calls.length,3)
pad.connected=true
pad.vibrationActuator={playEffect(type,o){calls.push({type,...o});return Promise.resolve()}}
for(const cue of ['radio','player','camera','handheld','disk','folderOpen','folderClose','nudge']){
  audio.room(cue==='radio'?5:7)
  const before=calls.length
  audio.device(cue)
  assert.equal(calls.length,before+1,cue)
  await new Promise(resolve=>setTimeout(resolve,110))
}
console.log('PASS muted haptics, priorities, hidden tab, inactive and unsupported controllers')
