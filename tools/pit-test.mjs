import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {Pit,STEP,BALL_COUNT} from '../src/pitPhysics.js'
import {tubeLaunch} from '../src/chute.js'

// This is intentionally a Node-only harness. It consumes the same settled
// binary that the renderer consumes, and drives the solver at its fixed 120 Hz
// step so that a performance number is also a useful interaction regression.
const X=2.25,Z0=-14.91,Z1=3.94,Y1=2.997
const CELL=.194
const REST_STEPS=600
const SEVERE_PENETRATION=.012
const sourceBytes=readFileSync(new URL('../public/gi/balls.bin',import.meta.url))
const source=new Float32Array(sourceBytes.buffer,sourceBytes.byteOffset,sourceBytes.byteLength/4)
const failures=[]
const cpu=[]
let activeHighWater=0

function fail(message,details){
  const suffix=details===undefined?'':` ${JSON.stringify(details)}`
  failures.push(`${message}${suffix}`)
  console.error(`FAIL ${message}${suffix}`)
}

function check(condition,message,details){
  if(condition)console.log(`PASS ${message}`)
  else fail(message,details)
}

function cloneSeed(){return new Float32Array(source)}

function finite(value){return Number.isFinite(value)}

function firstStateMismatch(a,b){
  for(const name of ['x','y','z','u','v','w']){
    const left=a[name],right=b[name]
    for(let i=0;i<left.length;i++)if(left[i]!==right[i])return {array:name,index:i,left:left[i],right:right[i]}
  }
  return null
}

function stateStats(p){
  let finiteState=true,bounds=true,minY=Infinity,maxY=-Infinity
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,maxSpeed=0
  for(let i=0;i<p.count;i++){
    const x=p.x[i],y=p.y[i],z=p.z[i],r=p.r[i]
    if(![x,y,z,r,p.u[i],p.v[i],p.w[i]].every(finite))finiteState=false
    minX=Math.min(minX,x);maxX=Math.max(maxX,x)
    minY=Math.min(minY,y);maxY=Math.max(maxY,y)
    minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
    maxSpeed=Math.max(maxSpeed,Math.hypot(p.u[i],p.v[i],p.w[i]))
    if(x < -X+r-.002 || x > X-r+.002 || z < Z0+r-.002 || z > Z1-r+.002 || y < -.02 || y > Y1-r+.002)
      bounds=false
  }
  return {finiteState,bounds,minX,maxX,minY,maxY,minZ,maxZ,maxSpeed}
}

// Cell width is larger than the largest possible diameter, so a pair can only
// be in the same or one of the 26 neighbouring cells. Insert after checking so
// each pair is visited once.
function overlapStats(p){
  const cells=new Map()
  let penetratingPairs=0,maxPenetration=0,severePairs=0,maxPair=null
  const key=(x,y,z)=>{
    const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL),cz=Math.floor(z/CELL)
    return [cx,cy,cz]
  }
  const id=(x,y,z)=>((x+128)*512+(y+128))*512+(z+128)
  for(let i=0;i<p.count;i++){
    const x=p.x[i],y=p.y[i],z=p.z[i],c=key(x,y,z)
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
      const list=cells.get(id(c[0]+dx,c[1]+dy,c[2]+dz))
      if(!list)continue
      for(const j of list){
        const penetration=p.r[i]+p.r[j]-Math.hypot(x-p.x[j],y-p.y[j],z-p.z[j])
        if(penetration<=0)continue
        penetratingPairs++
        if(penetration>maxPenetration){
          maxPenetration=penetration
          maxPair=[j,i]
        }
        if(penetration>SEVERE_PENETRATION)severePairs++
      }
    }
    const k=id(c[0],c[1],c[2]),list=cells.get(k)
    if(list)list.push(i)
    else cells.set(k,[i])
  }
  return {penetratingPairs,maxPenetration,severePairs,maxPair}
}

function percentile(values,q){
  if(!values.length)return 0
  const sorted=[...values].sort((a,b)=>a-b)
  return sorted[Math.min(sorted.length-1,Math.ceil(q*sorted.length)-1)]
}

function formatMs(value){return `${value.toFixed(4)} ms`}

function run(p,steps,bodyAt=null){
  const timings=[]
  let maxLive=0,maxTests=0,maxPairs=0
  for(let step=0;step<steps;step++){
    // Constructing the camera/body pose is outside the solver timing. This
    // leaves CPU numbers comparable between walking, sprinting, and idling.
    const body=bodyAt?.(step,steps)
    const begin=performance.now()
    p.substep(body)
    const elapsed=performance.now()-begin
    timings.push(elapsed);cpu.push(elapsed)
    maxLive=Math.max(maxLive,p.liveCount)
    maxTests=Math.max(maxTests,p.tests)
    maxPairs=Math.max(maxPairs,p.pairs)
    activeHighWater=Math.max(activeHighWater,p.liveCount,p.maxAwake)
  }
  return {
    steps,timings,maxLive,maxTests,maxPairs,
    p50:percentile(timings.slice(Math.min(10,timings.length)),.5),
    p95:percentile(timings.slice(Math.min(10,timings.length)),.95),
    live:p.liveCount,maxAwake:p.maxAwake
  }
}

function reportRun(name,p,runResult,{final=false}={}){
  const stats=stateStats(p),overlaps=overlapStats(p)
  const ratio=runResult.maxAwake?runResult.maxTests/runResult.maxAwake:0
  console.log(`${name} ${JSON.stringify({
    steps:runResult.steps,live:runResult.live,maxAwake:runResult.maxAwake,
    maxTests:runResult.maxTests,maxPairs:runResult.maxPairs,
    candidatePerAwake:Number(ratio.toFixed(2)),
    cpuP50:formatMs(runResult.p50),cpuP95:formatMs(runResult.p95),
    maxPenetration:Number(overlaps.maxPenetration.toFixed(6)),
    severePairs:overlaps.severePairs,maxSpeed:Number(stats.maxSpeed.toFixed(4))
  })}`)
  check(stats.finiteState,`${name}: positions and velocities remain finite`)
  check(stats.bounds,`${name}: balls remain inside pit bounds`,stats)
  if(final)check(overlaps.severePairs===0,`${name}: no severe final ball overlaps`,overlaps)
  else if(overlaps.severePairs)
    console.warn(`NOTE ${name}: transient severe overlap observed ${JSON.stringify(overlaps)}`)
  check(runResult.maxPairs<=runResult.maxTests,`${name}: contact pairs do not exceed candidates`,runResult)
  if(runResult.maxAwake){
    check(runResult.maxAwake<p.count*.75,`${name}: active high-water mark stays local`,{
      maxAwake:runResult.maxAwake,count:p.count
    })
    check(ratio<64,`${name}: candidate checks stay local to active balls`,{
      maxTests:runResult.maxTests,maxAwake:runResult.maxAwake,ratio:Number(ratio.toFixed(2))
    })
  }
  return {stats,overlaps}
}

function restAndCheck(name,p){
  const result=run(p,REST_STEPS)
  const before=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)before.set([p.x[i],p.y[i],p.z[i]],i*3)
  run(p,60)
  let drift=0
  for(let i=0;i<p.count;i++)drift=Math.max(drift,
    Math.hypot(p.x[i]-before[i*3],p.y[i]-before[i*3+1],p.z[i]-before[i*3+2]))
  check(p.liveCount===0,`${name}: active balls eventually sleep`,{live:p.liveCount,ticks:p.ticks})
  check(drift<1e-6,`${name}: sleeping bed is stable`,{maxDrift:drift})
  return result
}

function pathBody(start,end,speed,x=0){
  return (step,steps)=>({
    x,z:start+(end-start)*(step+1)/steps,
    ux:0,uz:(end-start)/(steps*STEP)
  })
}

function sideBody(step,steps){
  return {x:-1.2+2.4*(step+1)/steps,z:-7.5,ux:2.4/(steps*STEP),uz:0}
}

function appendStill(frames,x,z,steps){
  for(let i=0;i<steps;i++)frames.push({x,z,ux:0,uz:0})
}

function appendSegment(frames,x0,z0,x1,z1,speed){
  const distance=Math.hypot(x1-x0,z1-z0)
  const steps=Math.max(1,Math.ceil(distance/(speed*STEP)))
  for(let i=1;i<=steps;i++){
    frames.push({
      x:x0+(x1-x0)*i/steps,z:z0+(z1-z0)*i/steps,
      ux:(x1-x0)/(steps*STEP),uz:(z1-z0)/(steps*STEP)
    })
  }
}

function runPath(name,start,end,speed,bodyAt){
  const steps=Math.ceil(Math.abs(end-start)/(speed*STEP))
  const p=new Pit(cloneSeed())
  const active=run(p,steps,bodyAt||pathBody(start,end,speed))
  reportRun(name+' active',p,active)
  const resting=restAndCheck(name,p)
  reportRun(name+' final',p,resting,{final:true})
  return {p,active,resting}
}

const bytes=readFileSync(new URL('../public/gi/balls.bin',import.meta.url))
check(bytes.byteLength===BALL_COUNT*16,'packed fixture has the expected ball count',{
  bytes:bytes.byteLength,balls:bytes.byteLength/16,expected:BALL_COUNT
})
check(source.every(finite),'packed fixture starts finite')

// Replay a short, fixed walk twice. Exact state equality catches accidental
// dependence on wall-clock time, iteration order, or an unseeded random path;
// the CPU samples themselves are deliberately not compared.
const replay=()=>{
  const p=new Pit(cloneSeed())
  run(p,180,pathBody(3.48,1.08,1.6))
  return p
}
const replayA=replay(),replayB=replay(),mismatch=firstStateMismatch(replayA,replayB)
check(!mismatch,'fixed-step replay is deterministic',mismatch)

const idlePit=new Pit(cloneSeed())
let hits=0
idlePit.contacts=()=>hits++
const idle=run(idlePit,240)
check(hits===0,'resting balls emit no contacts')
reportRun('idle',idlePit,idle,{final:true})
check(idlePit.liveCount===0,'idle fixture does not wake balls')

const propagationPit=new Pit(cloneSeed())
propagationPit.moveBody(0,-7.5,0,0)
const directlyWoken=propagationPit.liveCount
const directIds=new Set(Array.from(propagationPit.live.slice(0,directlyWoken)))
const propagationStep=run(propagationPit,1)
let propagated=0
for(let i=0;i<propagationPit.liveCount;i++)if(!directIds.has(propagationPit.live[i]))propagated++
console.log(`activity propagation ${JSON.stringify({directlyWoken,afterStep:propagationPit.liveCount,propagated,maxAwake:propagationPit.maxAwake})}`)
check(directlyWoken>0,'body contact wakes nearby balls',{directlyWoken})
check(propagated>0,'contact activity propagates into sleeping neighbours',{propagated})
reportRun('propagation active',propagationPit,propagationStep)
const propagationRest=restAndCheck('propagation',propagationPit)
reportRun('propagation final',propagationPit,propagationRest,{final:true})

runPath('walk',3.48,-14.56,1.6)
runPath('sprint',3.48,-14.56,3.8)
runPath('sideways',-1.2,1.2,1.5,sideBody)

// Keep the mannequin's planted/supporting pose beside the front-right corner,
// reverse direction without a pause, then carry that still pose through the
// solver's rest window. The legs wrapper is only instrumentation: it leaves
// the original collision method and return value untouched.
const cornerFrames=[],cornerX=1.92,cornerZ=3.5
appendStill(cornerFrames,cornerX,cornerZ,90)
appendSegment(cornerFrames,cornerX,cornerZ,cornerX,2.4,2.4)
appendSegment(cornerFrames,cornerX,2.4,cornerX,cornerZ,4.0)
appendSegment(cornerFrames,cornerX,cornerZ,1.45,cornerZ,3.5)
appendSegment(cornerFrames,1.45,cornerZ,cornerX,cornerZ,3.5)
const cornerPit=new Pit(cloneSeed())
let legContacts=0,legKicks=0
const originalLegs=cornerPit.legs.bind(cornerPit)
cornerPit.legs=(i,x,y,z,kick)=>{
  const touched=originalLegs(i,x,y,z,kick)
  if(touched){legContacts++;if(kick)legKicks++}
  return touched
}
const cornerActive=run(cornerPit,cornerFrames.length,(step)=>cornerFrames[step])
console.log(`wall/corner stress ${JSON.stringify({
  steps:cornerFrames.length,legContacts,legKicks,maxAwake:cornerActive.maxAwake,
  maxLive:cornerActive.maxLive
})}`)
check(legKicks>0,'mannequin leg capsules make support contact near the corner',{legKicks,legContacts})
check(cornerActive.maxLive>0,'corner support wakes balls',{maxLive:cornerActive.maxLive})
reportRun('corner active',cornerPit,cornerActive)
const stillBody={x:cornerX,z:cornerZ,ux:0,uz:0}
const cornerStill=run(cornerPit,180,()=>stillBody)
console.log(`corner still body ${JSON.stringify({
  live:cornerStill.live,maxLive:cornerStill.maxLive,actorMoving:cornerPit.actor.moving,
  weight:cornerPit.actor.weight,legContacts,legKicks
})}`)
check(cornerStill.live<cornerActive.live,'still body lets corner activity drain',{active:cornerActive.live,still:cornerStill.live})
check(!cornerPit.actor.moving,'still body reaches the gait support phase',{moving:cornerPit.actor.moving})
reportRun('corner still body',cornerPit,cornerStill)
const cornerRest=restAndCheck('corner',cornerPit)
reportRun('corner final',cornerPit,cornerRest,{final:true})

const throwPit=new Pit(cloneSeed())
let target=-1
for(let i=0;i<throwPit.count;i++){
  if(Math.abs(throwPit.x[i])<.8&&throwPit.z[i]>-10&&throwPit.z[i]<0&&
    (target<0||throwPit.y[i]>throwPit.y[target]))target=i
}
const origin={x:throwPit.x[target],y:throwPit.y[target]+1,z:throwPit.z[target]}
const picked=throwPit.pick(origin,{x:0,y:-1,z:0})
const beforeThrow=[throwPit.x[picked.id],throwPit.y[picked.id],throwPit.z[picked.id]]
check(picked.id>=0&&finite(picked.distance),'ray pick finds a deterministic ball',{
  target,pickedId:picked.id,distance:picked.distance
})
const didThrow=throwPit.throwBall(picked.id,0,-1)
check(didThrow&&throwPit.liveCount>0,'picked ball accepts a throw',{didThrow,live:throwPit.liveCount})
throwPit.contacts=(speed,x,y,z)=>{if(speed>.29&&Number.isFinite(x+y+z))hits++}
const throwActive=run(throwPit,600)
check(hits>0,'throw produces audible impacts with finite positions')
const throwAfter=[throwPit.x[picked.id],throwPit.y[picked.id],throwPit.z[picked.id]]
const displacement=Math.hypot(...throwAfter.map((v,i)=>v-beforeThrow[i]))
console.log(`pick + throw ${JSON.stringify({id:picked.id,displacement:Number(displacement.toFixed(4)),maxAwake:throwActive.maxAwake})}`)
check(displacement>.08,'throw produces visible ball displacement',{displacement})
reportRun('throw active',throwPit,throwActive)
const throwRest=restAndCheck('throw',throwPit)
reportRun('throw final',throwPit,throwRest,{final:true})

const launchSamples=[]
for(const w of [-.215,0,.215]){
  const [position,velocity]=tubeLaunch(w)
  launchSamples.push({w,position,velocity})
  const valid=position.length===3&&velocity.length===3&&position.every(finite)&&velocity.every(finite)
  check(valid,`tubeLaunch(${w}) returns finite position and velocity`,{position,velocity})
  check(position[1]>0&&position[1]<Y1&&velocity[1]<0&&Math.hypot(velocity[0],velocity[2])>.1,
    `tubeLaunch(${w}) exits above the bed with downhill velocity`,{position,velocity})
  check(position[0]>-X&&position[0]<X&&position[2]>Z0&&position[2]<Z1,
    `tubeLaunch(${w}) starts inside pit bounds`,{position})
}
check(Math.abs(launchSamples[0].position[0]-launchSamples[2].position[0])>.1,
  'tube launch lateral offset changes the spawn point',launchSamples)

// Exercise the actual Pit.launch() path with the same hidden-ball selection
// rule used by ballpit.js, rather than only checking tubeLaunch's geometry.
const launchPit=new Pit(cloneSeed()),[launchPosition,launchVelocity]=tubeLaunch(.13)
let launchId=-1
for(let i=0;i<launchPit.count;i++){
  if(launchPit.slot[i]>=0||launchPit.y[i]>.235||Math.abs(launchPit.z[i])<6)continue
  launchId=i;break
}
if(launchId<0){
  fail('tube launch found no hidden sleeping ball')
}else{
  launchPit.launch(launchId,launchPosition,launchVelocity)
  const launchPositionError=Math.hypot(launchPit.x[launchId]-launchPosition[0],launchPit.y[launchId]-launchPosition[1],launchPit.z[launchId]-launchPosition[2])
  const launchVelocityError=Math.hypot(launchPit.u[launchId]-launchVelocity[0],launchPit.v[launchId]-launchVelocity[1],launchPit.w[launchId]-launchVelocity[2])
  const affectedAtLaunch=launchPit.affectedCount
  check(launchPit.slot[launchId]>=0&&launchPit.liveCount>0,'Pit.launch wakes the recycled ball',{
    launchId,live:launchPit.liveCount
  })
  check(launchPositionError<1e-6&&launchVelocityError<1e-6,'Pit.launch applies tube position and velocity',{
    launchPositionError,launchVelocityError,affectedAtLaunch
  })
  check(affectedAtLaunch>0,'Pit.launch marks neighbouring shading support',{affectedAtLaunch})
  const launchActive=run(launchPit,360)
  const launchDistance=Math.hypot(launchPit.x[launchId]-launchPosition[0],launchPit.y[launchId]-launchPosition[1],launchPit.z[launchId]-launchPosition[2])
  console.log(`tube launch motion ${JSON.stringify({
    id:launchId,distance:Number(launchDistance.toFixed(4)),live:launchActive.live,
    maxAwake:launchActive.maxAwake
  })}`)
  check(launchDistance>.25,'tube-launched ball moves into the pit',{
    launchDistance,position:[launchPit.x[launchId],launchPit.y[launchId],launchPit.z[launchId]]
  })
  reportRun('tube launch active',launchPit,launchActive)
  const launchRest=restAndCheck('tube launch',launchPit)
  reportRun('tube launch final',launchPit,launchRest,{final:true})
}

const aggregate=cpu.slice(10)
console.log(`fixed-step CPU ${JSON.stringify({
  stepSeconds:STEP,samples:aggregate.length,
  activeHighWater,
  p50:formatMs(percentile(aggregate,.5)),p95:formatMs(percentile(aggregate,.95))
})}`)

if(failures.length){
  console.error(`\n${failures.length} pit regression(s) failed`)
  for(const failure of failures)console.error(`- ${failure}`)
  process.exitCode=1
}else{
  console.log('\nAll pit regressions passed')
}
