import {Pit,scatterPit} from '../src/pitPhysics.js'
import {random} from '../src/plan.js'
import {writeFileSync,mkdirSync} from 'node:fs'
const seed=scatterPit(random(784))
const pit=new Pit(seed,true)
const begin=performance.now()
const entry={x:-.17,z:3.48,ux:0,uz:0}
for(let i=0;i<400;i++)pit.substep(entry)
// Spatially coherent slots keep buffer uploads local during a walk.
const order=Array.from({length:pit.count},(_,i)=>i).sort((a,b)=>pit.z[b]-pit.z[a])
order.forEach((i,k)=>seed.set([pit.x[i],pit.y[i],pit.z[i],pit.r[i]],k*4))
if(!seed.every(Number.isFinite))throw new Error('Invalid ball position')
mkdirSync('public/gi',{recursive:true})
writeFileSync('public/gi/balls.bin',Buffer.from(seed.buffer))
console.log('Settled',pit.count,'balls in', Math.round(performance.now()-begin),'ms, y span', Math.min(...pit.y),Math.max(...pit.y))
