import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {tvUnit,local,tvPos,gamePos,redPos,speakerPos,keysPos,pcPos,cornerTV,lamps,jambs} from '../src/bedroomPlan.js'
import {cables} from '../src/bedroomCables.js'
import assert from 'node:assert/strict'
const hw=JSON.parse(await readFile(new URL('../public/bedroom/hardware.json',import.meta.url)))
const ports=(key,base,sc=1)=>Object.fromEntries(Object.entries(hw[key].ports).map(([k,[x,y,z]])=>[k,local(base,x*sc,y*sc,z*sc)]))
const scene=new T.Scene()
scene.userData.inspectLoom=true
cables(scene,{
  Stereo:ports('Stereo',tvPos,1.149),
  RecordDeck:ports('RecordDeck',[...local(tvUnit,-.253,.385,.132),tvUnit[3]]),
  Console:ports('Console',gamePos),
  Portable:ports('Portable',redPos),Loft:ports('Loft',cornerTV),
  Keyboard:ports('Keyboard',keysPos),
  Desktop:ports('Desktop',pcPos),
  Speaker:speakerPos.map(p=>ports('Speaker',p))
})
const paths=scene.userData.cablePaths
const p=new T.Vector3(),q=new T.Vector3(),ray=new T.Ray()
const rnd=x=>Math.round(x*1e4)/10,fail=[]
for(const [k,a] of paths.entries()){
  for(const b of paths.slice(0,k+1)){
    const av=a.vertices,bv=b.vertices
    let best=0,where
    for(let i=1;i<av.length;i++){
      const start=av[i-1],d=av[i].distanceTo(start)
      ray.origin.copy(start)
      ray.direction.subVectors(av[i],start).normalize()
      const behind=new T.Line3()
      for(let j=1;j<bv.length;j++){
        if(a===b&&j>=i-3)break
        if(start.distanceToSquared(bv[j])>.0025)continue
        if(a.key.endsWith('audio')&&b.key.endsWith('audio')&&i>av.length-3&&j>bv.length-3)continue
        if(a.key.endsWith('audio')&&b.key==='Audio jack'&&i>av.length-3&&j>bv.length-7)continue
        if(a.key.startsWith('Game RCA')&&b.key.startsWith('Game RCA')&&i>av.length-3&&j>bv.length-3)continue
        ray.distanceSqToSegment(bv[j-1],bv[j],p,q)
        if(p.distanceTo(start)>d){
          p.copy(av[i]);behind.set(bv[j-1],bv[j]).closestPointToPoint(p,true,q)
        }
        const gap=p.distanceTo(q)-a.r-b.r
        if(gap<best-.00001){best=gap;where=p.clone().lerp(q,.5)}
      }
    }
    if(best<-.0002)fail.push([a.key,b.key,rnd(best),...where.toArray().map(rnd)])
  }
}
console.log(paths.length,'leads',fail.length,'collisions (mm)',fail)
const min=Math.min(...lamps.flatMap(([x,z])=>jambs.map(k=>Math.abs(z-k)-.197-.219)))
console.log('Lamp ring to beam moulding, minimum',rnd(min),'mm')
assert(min>.3)
assert.equal(hw.Keyboard.keycaps.length,101)
const overlap=hw.Keyboard.keycaps.some((a,i)=>hw.Keyboard.keycaps.slice(i+1).some(b=>
  Math.abs(a[1]-b[1])<(a[4]+b[4])*.5&&Math.abs(a[3]-b[3])<(a[5]+b[5])*.5))
assert(!overlap)
if(fail.length)process.exitCode=1
