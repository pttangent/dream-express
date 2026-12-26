import * as T from 'three'
import {dice,step,TAU} from './floraShapes.js'
import * as grow from './floraPlants.js'
import {loadSkins,plantMaterial} from './floraShade.js'
import {turns} from './turns.js'

// A field of flowers, and a climber for the walls. Placement never changes between visits.
const {lerp}=T.MathUtils
function lattice(seed){
  const g=new Float32Array(4096),r=dice(seed);for(let i=0;i<4096;i++)g[i]=r()
  const at=(x,z)=>g[(x&63)+(z&63)*64]
  return (x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b)}
}
// A stand: many plants of a few shapes, each drawn as finely as its distance asks for.
class Stand{
  constructor(scene,kit,{near,mid,mobile}){
    Object.assign(this,{scene,kit,near,mid,mobile,kinds:[],list:[],root:new T.Group(),eye:new T.Vector3(1e9,0,0),look:new T.Vector3()})
    this.root.name='flora';scene.add(this.root)
  }
  shape(plant){
    this.kinds.push({levels:[0,1,2].map(l=>plant.cut(l)),height:plant.height,plants:[]});return this.kinds.length-1
  }
  plant(kind,matrix,paint,phase,canopy,height,open=0){
    const k=this.kinds[kind],p={kind,m:matrix.elements.slice(),v:[...paint,phase],g:[canopy,height,open],x:matrix.elements[12],y:matrix.elements[13]+height*.6,z:matrix.elements[14],level:2};k.plants.push(p);return p
  }
  // One that turns from one drawing into another
  opening(shut,wide){
    const levels=[0,1,2].map(l=>{const a=shut.cut(l),b=wide.cut(l);if(a.attributes.position.count!==b.attributes.position.count)throw new Error('花：花苞和花的點數不同');a.setAttribute('aWide',b.attributes.position);a.setAttribute('aWideN',b.attributes.normal);return a})
    this.kinds.push({levels,height:wide.height,plants:[]});return this.kinds.length-1
  }
  // It has grown, or moved, or opened: let that be seen, and its shadow too.
  changed(p){
    this.stale=true;const c=p.home.shade_,i=p.bar;if(i===undefined)return
    c[0].array.set(p.m,i*16);c[2].array.set(p.g,i*3);c[0].needsUpdate=c[2].needsUpdate=true
  }
  finish(){
    const {material,distant,depth}=this.kit
    for(const k of this.kinds){
      const n=k.plants.length;if(!n)continue
      const buffers=()=>[new T.InstancedBufferAttribute(new Float32Array(n*16),16),new T.InstancedBufferAttribute(new Float32Array(n*4),4),new T.InstancedBufferAttribute(new Float32Array(n*3),3)]
      const mesh=(g,mat,[a,b,c])=>{
        g=new T.BufferGeometry().copy(g);g.setAttribute('aPlant',b);g.setAttribute('aGrow',c)
        const m=new T.InstancedMesh(g,mat,0);m.instanceMatrix=a;m.frustumCulled=false;m.matrixAutoUpdate=false;this.root.add(m);return m
      }
      k.meshes=k.levels.map((g,l)=>{const m=mesh(g,l===2?distant:material,buffers());for(const b of [m.instanceMatrix,m.geometry.attributes.aPlant,m.geometry.attributes.aGrow])b.setUsage(T.DynamicDrawUsage);m.receiveShadow=true;m.renderOrder=l;m.userData.excludeProbe=l<2;return m})
      const still=buffers(),bars=k.thin?k.plants.filter((_,i)=>i%3===0):k.plants;bars.forEach((p,i)=>{p.bar=i;still[0].array.set(p.m,i*16);still[1].array.set(p.v,i*4);still[2].array.set(p.g,i*3)})
      // The coarse plants are the ones that stand in the sun's way; they are drawn for it alone.
      const cast=mesh(k.levels[2],this.veil??=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),still)
      k.shade_=still;k.cast=bars.length;cast.castShadow=true;cast.customDepthMaterial=depth;cast.userData.excludeProbe=true
      cast.onBeforeShadow=()=>{cast.count=bars.length};cast.onAfterShadow=()=>{cast.count=0}
      for(const p of k.plants){p.home=k;this.list.push(p)}
      k.levels=k.levels.map(g=>{const c=g.index.count/3;g.dispose();return c})
    }
    this.bins=Array.from({length:40},()=>[]);this.sort(null)
  }
  sort(cam){
    const near=this.near,mid=this.mid
    let half=-2,fx=0,fy=0,fz=0,ex=0,ey=0,ez=0
    if(cam){
      const e=cam.matrixWorld.elements;fx=-e[8];fy=-e[9];fz=-e[10];ex=e[12];ey=e[13];ez=e[14]
      const t=Math.tan(cam.fov*Math.PI/360);half=Math.cos(Math.min(3.1,Math.atan(t*Math.hypot(1,cam.aspect))+.16))
    }
    for(const b of this.bins)b.length=0
    for(const p of this.list){
      if(p.hidden)continue
      if(!cam){p.level=2;this.bins[0].push(p);continue}
      const dx=p.x-ex,dy=p.y-ey,dz=p.z-ez,d=Math.hypot(dx,dy,dz)
      if(!this.wide&&d>1.1&&(dx*fx+dy*fy+dz*fz)<half*d-.35)continue
      const k=(p.v[3]*.18+.91)*(p.home.thin?.66:1)   // not all at the same distance; grass sooner
      // far away the flowers hide what grows between them
      const lot=p.v[3]*7.3%1
      if(!this.whole&&(p.home.thin?d>6+p.v[3]*2&&lot<.5||d>10&&lot<.8:d>9+p.v[3]*2&&lot<.3&&p.g[0]>0))continue
      p.level=d<near*k*(p.level===0?1.08:1)?0:d<mid*k*(p.level<2?1.06:1)?1:2
      this.bins[Math.min(39,Math.floor(d*2.2))].push(p)
    }
    for(const k of this.kinds)if(k.meshes)for(const m of k.meshes)m.count=0
    for(const b of this.bins)for(const p of b){
      const m=p.home.meshes[p.level],i=m.count++,a=m.geometry.attributes
      m.instanceMatrix.array.set(p.m,i*16);a.aPlant.array.set(p.v,i*4);a.aGrow.array.set(p.g,i*3)
    }
    this.drawn=0;this.shade=0
    for(const k of this.kinds)if(k.meshes){k.meshes.forEach((m,l)=>{
      m.visible=m.count>0;this.drawn+=m.count*k.levels[l];if(!m.count)return
      for(const b of [m.instanceMatrix,m.geometry.attributes.aPlant,m.geometry.attributes.aGrow]){b.clearUpdateRanges();b.addUpdateRange(0,m.count*b.itemSize);b.needsUpdate=true}
    });this.shade+=k.cast*k.levels[2]}
  }
  tick(cam){
    const e=cam.matrixWorld.elements,d=Math.hypot(e[12]-this.eye.x,e[13]-this.eye.y,e[14]-this.eye.z),t=-e[8]*this.look.x-e[9]*this.look.y-e[10]*this.look.z
    if(d<.07&&t>.9986&&this.fov===cam.fov&&!this.stale&&this.wide===this.wide_)return
    this.stale=false;this.wide_=this.wide
    this.eye.set(e[12],e[13],e[14]);this.look.set(-e[8],-e[9],-e[10]);this.fov=cam.fov;this.sort(cam)
  }
}
const DRY=new T.DataTexture(new Uint8Array(4),1,1);DRY.needsUpdate=true;DRY.userData.permanent=true
function breath(sun){return {uDew:{value:DRY},uDewBox:{value:new T.Vector4(0,0,1,1)},uWindTime:{value:0},uWind:{value:1},uNear:{value:[new T.Vector4(0,99,.62,0),new T.Vector4(0,99,.62,0),new T.Vector4(0,99,.3,0)]},uToSun:{value:new T.Vector3(...sun).normalize()}}}

const paints={
  cosmos:[[.86,.16,.42],[.78,.08,.34],[.98,.52,.70],[1,.72,.82],[1.02,1.0,1.0],[1.02,.98,.98]],
  poppy:[[1.02,.66,.05],[1.02,.44,.05],[1.0,.24,.13],[1.02,.40,.27],[1.02,.98,.92],[1.02,.80,.22]],
  plain:[[1,1,1]]
}
export async function flora(scene,{field,mobile=false,sun=[.4,.7,.3],seed=1,samples=4,density=1,mix={},also=null}){
  const kit=plantMaterial(await loadSkins(mobile),breath(sun),{samples,mobile}),shared=breathOf(kit)
  const stand=new Stand(scene,kit,mobile?{near:.75,mid:2.4,mobile}:{near:1.0,mid:3.1,mobile})
  const S=stand,stages=mobile?[.45,.6,.15]:[.40,.52,.62,.30,.08,.92]
  const turn=turns(),make=async(name,list)=>{const o=[];if(mix[name]!==0)for(let i=0;i<list.length;i++){o.push(S.shape(grow[name](seed*100+i*13+name.length*7,list[i])));await turn()}return o}
  const kinds={
    daisy:await make('daisy',mobile?[.5,.62,.28]:[.45,.55,.66,.34,.12,.95]),cosmos:await make('cosmos',stages),poppy:await make('poppy',mobile?[.5,.65]:[.45,.55,.68,.30,.05,.9]),
    cornflower:await make('cornflower',mobile?[.5,.6]:[.45,.55,.65,.3,.92]),buttercup:await make('buttercup',mobile?[.5,.6]:[.45,.55,.65,.3]),
    lace:await make('lace',mobile?[.5,.6]:[.45,.55,.3,.96]),delphinium:await make('delphinium',mobile?[.5]:[.3,.55,.8])
  }
  const under={grass:await make('grass',(mobile?[0,2,1]:[0,0,0,2,1]).map(k=>k===2&&field.straw?3:k)),rosette:await make('rosette',mobile?[0]:[0,0,0]),clover:await make('clover',mobile?[0]:[0,0])}
  // low growth is in shade already; a third of it is enough to throw some
  for(const i of Object.values(under).flat())S.kinds[i].thin=true
  const share={daisy:1.25,cornflower:1.05,buttercup:.85,lace:.62,cosmos:.62,poppy:.62,delphinium:.34,...mix}
  const names=Object.keys(kinds),drift=names.map((_,i)=>lattice(seed*31+i*7+1)),hue=lattice(seed*31+99)
  const r=dice(seed*977+5),{x0,x1,z0,z1,tall=()=>1,keep=()=>true,ground=()=>0}=field
  const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),P=new T.Vector3(),C=new T.Vector3()
  const place=(kind,x,z,size,lean,paint,canopy,phase)=>{
    e.set(r.sway(lean),r()*TAU,r.sway(lean));M.compose(P.set(x,ground(x,z),z),q.setFromEuler(e),C.setScalar(size))
    S.plant(kind,M,paint,phase??r(),canopy,S.kinds[kind].height*size)
  }
  const grid=(gap,fn)=>{for(let z=z0;z<z1;z+=gap)for(let x=x0;x<x1;x+=gap){const a=x+r()*gap,b=z+r()*gap;if(a<x1&&b<z1&&keep(a,b))fn(a,b,tall(a,b))}}
  // a phone gets fewer flowers, but the ground still has to be covered
  const canopyAt=k=>lerp(.16,.62,k),D=1/Math.sqrt(density*(mobile?.34:1)),low=1/Math.sqrt(density*(mobile?.72:1))
  grid(.132*D,(x,z,k)=>{
    if(field.flower&&!field.flower(x,z))return
    if(r()>.25+.85*k)return
    // They keep company: each kind has its own places, and the places overlap.
    let best=0,top=-1
    names.forEach((n,i)=>{const f=drift[i](x*1.05+i*9.7,z*.62+i*3.1)*.68+drift[i](x*2.9+40,z*2.3+i)*.32,w=share[n]*Math.exp(7.5*(f-.5))*(.25+r()*.75);if(w>top){top=w;best=i}})
    const n=names[best],set=kinds[n],age=r(),kind=set[Math.floor(Math.pow(age,1.35)*set.length)]
    let paint=[1,1,1];if(paints[n]){const c=paints[n],h=hue(x*.9+best*13,z*.7)*1.3-.15+r.sway(.22);paint=c[Math.max(0,Math.min(c.length-1,Math.floor(h*c.length)))].map(v=>v*r.in(.93,1.05))}
    place(kind,x,z,lerp(.52,1,k)*r.in(.84,1.14),.16,paint,canopyAt(k))
  })
  await turn()
  grid(.112*low,(x,z,k)=>{
    if(r()>.35+.8*k)return
    const g=under.grass,a=r(),dry_=field.straw??1,i=a<.14*dry_?g.length-1:a<.22*dry_?g.length-2:Math.floor(r()*Math.max(1,g.length-2))
    place(g[i],x,z,lerp(.42,1,k)*r.in(.75,1.2)*(field.rank?.(x,z)??1),.2,[1,1,1],canopyAt(k))
  })
  grid(.135*low,(x,z,k)=>{const set=drift[2](x*1.6,z*1.3)>.5?under.clover:under.rosette;place(set[Math.floor(r()*set.length)],x,z,r.in(.75,1.2),.1,[1,1,1],canopyAt(k)*.8)})
  also?.(S,(kind,x,y,z,size,{turn=0,tip=[0,0],paint=[1,1,1],canopy=-1,open=0}={})=>S.plant(kind,M.compose(P.set(x,y,z),q.setFromEuler(e.set(tip[0],turn,tip[1],'YXZ')),C.setScalar(size)),paint,r(),canopy,S.kinds[kind].height*size,open))
  await turn();S.finish();await turn()
  return life(S,kit,shared,mobile?3:2)
}
const breathOf=kit=>kit.shared
function life(S,kit,shared,pace=0){
  let light=null,turn=0
  const late=new T.Vector2(),speed=new T.Vector2();let was=null
  const tick=(t,cam)=>{
    const dt=was===null?0:Math.min(.05,Math.max(0,t-was));was=t
    shared.uWindTime.value=t
    const e=cam.matrixWorld.elements,x=e[12],z=e[14],[a,b]=shared.uNear.value
    if(!dt||Math.hypot(late.x-x,late.y-z)>2){late.set(x,z);speed.set(0,0)}
    // what one has pushed aside comes back like a spring, a little past where it was
    speed.x+=((x-late.x)*46-speed.x*7.4)*dt;speed.y+=((z-late.y)*46-speed.y*7.4)*dt
    late.x+=speed.x*dt;late.y+=speed.y*dt
    a.set(x,z,.66,.30*tick.push);b.set(late.x,late.y,.55,.16*tick.push)
    S.tick(cam)
    // Shadows of slow things: drawn every other frame, nobody can tell which.
    if(pace&&tick.pace){
      if(!light)S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)light??=o})
      if(light){light.shadow.autoUpdate=false;if(turn++%pace===0)light.shadow.needsUpdate=true}
    }
  }
  tick.dispose=()=>{for(const k of S.kinds)if(k.meshes)k.meshes.forEach(m=>{m.geometry.dispose();m.dispose()});S.root.traverse(o=>{o.geometry?.dispose();o.dispose?.()});kit.material.dispose();kit.distant.dispose();kit.depth.dispose();S.veil?.dispose();S.root.removeFromParent()}
  tick.stand=S;tick.push=1;tick.pace=true;tick.wind=shared.uWind;tick.shared=shared
  return tick
}
// Something that climbs. paths: [{points:[[x,y,z],...],normal:[x,y,z]}], the normal pointing
// away from what it holds on to; a point may carry its own as a fourth to sixth number.
export async function climb(scene,paths,{mobile=false,sun=[.4,.7,.3],seed=5,samples=4,gap=.030,blossom=.42,paint=[[1.02,.90,.90],[1.02,.80,.82],[1.02,.97,.93],[1.02,.99,.95]],reach=.035,spread=.09}={}){
  const kit=plantMaterial(await loadSkins(mobile),breath(sun),{samples,mobile}),shared=kit.shared,r=dice(seed*733)
  const S=new Stand(scene,kit,mobile?{near:.7,mid:2.2}:{near:1.25,mid:4.2})
  const turn=turns(),bare=[],full=[];for(const i of [0,1,2,3].slice(0,mobile?2:4)){bare.push(S.shape(grow.shoot(seed*50+i)));await turn()}
  for(const [i,n] of [3,5,4,2].slice(0,mobile?2:4).entries())if(blossom){full.push(S.shape(grow.shoot(seed*50+20+i,n)));await turn()}
  const {Plant,stalk}=await import('./floraShapes.js'),q=new T.Quaternion(),M=new T.Matrix4(),up=new T.Vector3(0,1,0),d=new T.Vector3(),s1=new T.Vector3()
  for(const path of paths){
    await turn()
    const curve=new T.CatmullRomCurve3(path.points.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal'),L=curve.getLength(),N=path.points.length-1
    const normalAt=t=>{const f=t*N,i=Math.min(N-1,Math.floor(f)),a=path.points[i],b=path.points[i+1],n=path.normal||[0,0,1];return new T.Vector3().fromArray(a.length>5?a.slice(3):n).lerp(new T.Vector3().fromArray(b.length>5?b.slice(3):n),f-i).normalize()}
    const vine=new Plant(),wob=path.points.map((p,i)=>{const n=normalAt(i/N),o=reach*(.35+.5*r());return [p[0]+n.x*o,p[1]+n.y*o,p[2]+n.z*o]}),seg=Math.max(6,Math.ceil(L*14))
    for(let k=0;k<(path.strands||2);k++){
      const off=wob.map(p=>[p[0]+r.sway(.02),p[1]+r.sway(.02),p[2]+r.sway(.02)])
      stalk(vine,off,(path.thick||.0055)*(k?.62:1),.0016,{cuts:[[8,seg],[5,Math.ceil(seg/2)],[3,Math.ceil(seg/3)]],tint:[1.15,.74,.52],repeat:Math.ceil(L*6)})
    }
    vine.height=1e4                        // it holds on: the wind does not move it
    S.plant(S.shape(vine),M.identity(),[1,1,1],r(),-1,1e4)
    const many=Math.round(L/gap*(path.density||1)*(mobile?.5:1)),wide=path.spread??spread
    for(let i=0;i<many;i++){
      const t=(i+r())/many,young=step(t,.62,1);if(r()<young*.45)continue
      // toward its end a shoot thins out, keeps close to its stem and has small new leaves
      const p=curve.getPoint(t),n=normalAt(t),tan=curve.getTangent(t),side=s1.crossVectors(n,tan)
      p.addScaledVector(n,reach*.7).addScaledVector(side,r.sway(wide*(1-.75*young)))
      d.copy(n).multiplyScalar(r.in(.35,1)).addScaledVector(side,r.sway(1.2)).addScaledVector(tan,r.in(-.2,.7));d.y-=.12;d.normalize()
      const size=r.in(.75,1.25)*(1-.60*young),set=r()<blossom*(1-young)?full:bare,kind=set[Math.floor(r()*set.length)]
      q.setFromUnitVectors(up,d);M.compose(p,q.multiply(new T.Quaternion().setFromAxisAngle(up,r()*TAU)),new T.Vector3().setScalar(size))
      const c=r.pick(paint).map(v=>v*r.in(.95,1.04))
      S.plant(kind,M,c,r(),-1,S.kinds[kind].height*size*2.4)
    }
    // and the very end is a tip still growing, never a cut
    const end=curve.getPoint(1),on=curve.getTangent(1).addScaledVector(normalAt(1),.35).normalize()
    for(const [back,size] of [[0,.46],[.05,.52],[.11,.60]]){
      const p=back?curve.getPointAt(Math.max(0,1-back/L)):end,kind=bare[Math.floor(r()*bare.length)]
      d.copy(on).addScaledVector(s1.crossVectors(normalAt(1),on),back?r.sway(1.1):0).normalize()
      M.compose(p.addScaledVector(normalAt(1),reach*.5),q.setFromUnitVectors(up,d),new T.Vector3().setScalar(size));S.plant(kind,M,[1,1,1],r(),-1,S.kinds[kind].height*size*2.4)
    }
  }
  S.finish()
  return life(S,kit,shared)
}
