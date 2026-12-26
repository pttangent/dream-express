import * as T from 'three'
import {HEIGHT,BACK,BUST} from './webcorePlan.js'
import {PAGES} from './webcoreAtlas.js'
import {CELL,CHILD,CHILDREN} from './webcoreLayout.js'
import {page,windows,frame,POPS} from './webcorePage.js'

// Windows open where the visitor is. They do not follow anyone: a stack opens once,
// in steps, then stands still like a thing. It closes only after one has really left,
// so walking to and fro on the edge never makes it flap.
// Every window in a stack is a different page, and no page is open twice.
export const NEAR=3.5,FAR=4.6,GAP=.12,STEP=1/12,HOLD=1.1,REST=2.5,ROOM=.66
const LAYERS=5,UP=.12,ALONG=.2,W=CHILD[0]*CELL*.86,H=CHILD[1]*CELL*.86
// which of the ways a stack can fan out without cutting through a neighbour in higher relief
function ways(w,all,hole){
  const out=[],[,y,z]=w.center
  for(const [up,along] of [[1,1],[1,-1],[-1,1],[-1,-1],[0,1],[0,-1]]){
    let ok=true
    for(let k=1;k<=LAYERS&&ok;k++){
      const yy=y+up*k*UP,zz=z+along*k*ALONG,d=w.depth+k*GAP
      if(yy-H/2<.45||yy+H/2>HEIGHT-.5)ok=false
      for(const o of all)if(o!==w&&o.wall===w.wall&&o.depth>d-.03&&Math.abs(o.center[1]-yy)<o.h/2+H/2&&Math.abs(o.center[2]-zz)<o.w/2+W/2)ok=false
    }
    if(ok)out.push([up,along])
  }
  return out
}
export function popups(scene,p,still,quiet){ // quiet: the heaps of old windows do this now (webcoreStacks.js)
  // beside a poster, over the place where there is no wall; never in front of its picture
  const things=[BUST],free0=Object.fromEntries(Object.entries(CHILDREN).map(([k,v])=>[k,[...v]]))
  const slots=p.windows.filter(w=>'LR'.includes(w.wall)&&w.v>=.6-.01&&w.v+w.h/2<2.5&&w.w>.7&&!w.dead).map(w=>{
    const s=w.wall==='L'?-1:1,[x,y0,z0]=w.center,z=z0-w.w/2-.12,y=Math.min(1.75,Math.max(1.25,y0)),pool=(s<0?'L':'R')+Math.min(4,Math.floor((BACK-z)/4.8))
    const blocked=things.some(m=>Math.sign(m.x)===s&&Math.abs(m.z-z)<w.w/2+.45&&w.v<1.1)||s<0&&z<-7.2
    return {w,s,x,y,z,pool,blocked,rest:0,ways:ways({...w,center:[x,y,z]},p.windows)}
  }).filter(q=>!quiet&&!q.blocked&&q.ways.length&&free0[q.pool])
  const mesh=windows(Array.from({length:POPS*LAYERS},()=>({at:[0,-9,0],size:[.01,.01,.01]})),'#d5d7ea')
  mesh.name='彈出的視窗';scene.add(mesh)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(POPS*LAYERS*3).fill(1),3)
  // White edges on black pictures strobe like a zebra crossing when one walks past a stack
  const blue=new T.Color('#1a2a9c'),rose=new T.Color('#2a4ad8')
  const rect=mesh.geometry.attributes.rect,open=[],o=new T.Object3D();let wait=0
  const lane=Array.from({length:POPS},(_,i)=>i)
  function place(q){
    const {s,x,y,z}=q.slot
    for(let i=0;i<LAYERS;i++){
      const n=q.lane*LAYERS+i,on=i<q.shown,k=i+1
      if(on){o.position.set(x-s*(k*GAP),y+q.up*k*UP,z+q.along*k*ALONG);o.rotation.set(0,-s*Math.PI/2,0);o.scale.set(W,H,.035);rect.setXYZW(n,...frame(q.pages[i]))}
      else{o.position.set(0,-9,0);o.scale.setScalar(.001)}
      o.updateMatrix();mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n,s<0?blue:rose)
    }
    const k=q.shown;page.pop.value[q.lane].set(s,z+q.along*k*ALONG,y+q.up*k*UP,k?k*GAP:0);page.popSize.value[q.lane].set(W/2,H/2)
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=rect.needsUpdate=true
  }
  const view=new T.Vector3();let lastZ=null,heading=-1
  const tick=(time,cam,transit)=>{
    if(transit)return
    const {x:px,z:pz}=cam.position
    if(lastZ!==null&&Math.abs(pz-lastZ)>.004)heading=Math.sign(pz-lastZ);lastZ=pz
    for(const q of [...open]){
      const {slot}=q,away=Math.hypot(px-slot.x,pz-slot.z)
      if(away>FAR){q.left??=time}else q.left=null
      // too close: the front windows give way instead of being walked through
      const beside=Math.abs(pz-slot.z)<W/2+ALONG*q.shown+.6,free=Math.abs(px-slot.x)-ROOM
      if(beside)q.want=Math.min(q.want,Math.max(0,Math.floor(free/GAP)))
      const goal=q.left!==null&&time-q.left>HOLD?0:q.want
      if(!goal&&beside&&free<0){q.shown=0;q.next=0;place(q)}
      if(q.shown!==goal&&time>=q.next||!goal&&!q.shown){
        const yields=goal&&goal<q.shown
        q.shown=still||yields?goal:q.shown+Math.sign(goal-q.shown);q.next=time+STEP;place(q)
        if(!q.shown&&goal===0){slot.rest=time+REST;free0[slot.pool].push(...q.pages);open.splice(open.indexOf(q),1);lane.push(q.lane)}
      }
    }
    if(time<wait||!lane.length)return
    cam.getWorldDirection(view)
    let best=null,score=9
    for(const slot of slots){
      if(slot.rest>time||!free0[slot.pool].length||open.some(q=>q.slot.s===slot.s&&Math.abs(q.slot.z-slot.z)<W+ALONG*LAYERS+.1))continue
      const dx=slot.x-px,dz=slot.z-pz,d=Math.hypot(dx,dz);if(d>NEAR+W*.3)continue
      const front=(dx*view.x+dz*view.z)/Math.max(d,.01);if(front<-.1)continue      // something should be there to see it
      if(Math.abs(dx)-ROOM<GAP)continue
      const v=d-front*.5;if(v<score){score=v;best=slot}
    }
    if(!best)return
    // fan out the way the visitor is walking, if the neighbours allow it
    const way=best.ways.find(v=>v[1]===heading)??best.ways[0],free=Math.abs(px-best.x)-ROOM,pool=free0[best.pool]
    const want=Math.min(LAYERS,3+Math.round(best.w.seed*2),Math.floor(free/GAP),pool.length)
    open.push({slot:best,lane:lane.shift(),shown:0,next:time,left:null,want,up:way[0],along:way[1],pages:pool.splice(0,want)});wait=time+.25
  }
  // a window that has just opened throws light into the room, in its own colour
  const newest=()=>{let q=null;for(const v of open)if(v.shown&&(!q||v.next>q.next))q=v;if(!q)return null
    const {s,x,y,z}=q.slot,k=q.shown,c=PAGES[q.pages[k-1]].slice(4),m=Math.max(.05,...c);return {at:[x-s*(k*GAP+.24),y+q.up*k*UP,z+q.along*k*ALONG],hue:c.map(v=>v/m),k:.55*Math.min(1,.35+m)}}
  return {tick,newest,open,slots,mesh,W,H,GAP,UP,ALONG,reset(){for(const v of page.pop.value)v.set(0,0,0,0)}}
}
