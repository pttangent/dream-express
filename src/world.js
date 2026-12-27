import {trauma} from './trauma.js'
import {belongs} from './leftBehind.js'
import {carriage} from './carriages.js'
import {sidings} from './sidings.js'
import {ballpit} from './ballpit.js'
import {chute} from './chute.js'
import {kidProps} from './kidProps.js'
import {playmate} from './playmate.js'
import {mallWindows} from './mallWindows.js'
import {mallCeiling} from './mallCeiling.js'
import {receivers} from './receivers.js'
import {controlRoom} from './broadcast.js'
import * as T from 'three'
import {planFor} from './rooms.js'
import {weirdRoomSlowly} from './weird.js'
import {construct} from './architecture.js'
import {gate} from './gate.js'
import {piles} from '../piles.js'
import {illumination,scan,decorate,developed} from './surface.js'
import {mirror} from './mirror.js'
import {sky} from '../sky.js'
import {station,lampLayer} from './station.js'
import {belongings} from './things.js'
import {foyer} from './foyer.js'
import {FOYER,WAKE,STORAGE,WORKSHOP,EMPTY,nextOpen} from './curation.js'
import {piece} from './download.js'
import {fieldSlowly} from './patina.js'
import {prepareInTurns,uploadInTurns} from './prepare.js'
import {passage,openUp,pocket} from './passage.js'
import {heavens} from './heavens.js'
import {train} from '../train.js'
import {props} from '../props.js'

// Shaders are compiled beside the page and not in front of it. Only when all of them are ready is
// the room drawn, so that whoever is still in the last one can go on looking about.
async function ready(renderer,scene,camera,samples){
  const like=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples})
  await prepareInTurns(renderer,scene,camera,like);like.dispose()
}
// rooms in which nothing solid moves, so that the sun's shadows are drawn once
const STILL=new Set([0,2,3,4,5,6,FOYER])
let generator
function reflectionProbe(scene,p,renderer,at){
  const hidden=[]
  scene.traverse(obj=>{
    if(obj.visible&&(obj.isReflector||obj.userData.excludeProbe)){
      hidden.push(obj);obj.visible=false
    }
  })
  const position=at?new T.Vector3(...at):new T.Vector3(0,p.id===4?.83:1.42,p.id===4?1.02:-.67)
  generator??=new T.PMREMGenerator(renderer)
  const old=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  try{
    const probe=generator.fromScene(scene,0,.039,140,{size:256,position})
    if(!at){scene.environment=probe.texture;scene.environmentIntensity=p.env}
    return probe
  }finally{
    renderer.shadowMap.autoUpdate=old
    for(const obj of hidden)obj.visible=true
  }
}
export async function buildWorld(id,bounce,mobile,renderer,samples=0,late=false){
  if(id===WAKE){const {last}=await piece(()=>import('./last.js')),room=await last(renderer,{mobile,station:()=>buildWorld(0,bounce,mobile,renderer,samples,true)});await room.ready();return room}
  if(id===8){const {analog}=await piece(()=>import('./analog.js')),room=await analog(renderer,{mobile});belongs(room.scene,8);await room.ready();return room}
  const car=carriage(id),own=car&&await piece(car.open)
  let p=id===9?await weirdRoomSlowly():own?own.plan(id,car):planFor(id)
  const [gi]=p?await Promise.all([illumination(p,bounce),fieldSlowly()]):[null]
  const scene=new T.Scene()
  const steps=[]
  let doors,back,pit,gear,live,platform
  if(id===0){
    const [lamp,things]=await Promise.all([lampLayer(p),belongings(),developed(p)])
    platform=station(scene,p,gi,lamp,{mobile,things});doors=platform.doors;gear=platform.gear;steps.push(platform);belongs(scene,0);sidings(scene,late)
  }else if(id===FOYER){
    platform=await foyer(scene,p,gi,{mobile,onward:nextOpen(id,1)});doors=platform.doors;back=platform.back;gear=platform.gear;steps.push(platform)
  }else if(!p){
    p={id,width:4,height:3,front:-12,back:4,threshold:0,doorWidth:1.6,
      camera:{eye:[0,1.55,3],target:[0,1.48,-5],fov:62},eyeHeight:1.55,
      sun:[-1,.84,.7],sunRGB:[3.3,2.85,2.32],air:[.47,.56,.66],fog:.018,scatter:.004,exposure:1,
      baseline:1.2,tint:[1,1,1],grain:.015,obstacles:[]}
    doors=train(scene,id)
    steps.push(props(scene,id))
  }else{
    doors=construct(scene,p,gi)
    if(id===8)piles(scene,id)
    if(id===8)steps.push(receivers(scene,p))
    if(id===4){
      chute(scene)
      const things=kidProps(scene,p)
      mallCeiling(scene,p)
      mallWindows(scene,p,doors)
      pit=await ballpit(scene,mobile,samples)
      steps.push(pit)
      const other=playmate(scene,p,pit,things,typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches)
      gear=other.gear;live=other.state;steps.push(other)
    }
    if(id===5){
      const {bedroom}=await piece(()=>import('./bedroom.js'))
      const room=await bedroom(scene,p,gi)
      gear=room.gear;live=room.live;steps.push(room)
    }
    if(id===6){
      const room=await trauma(scene,p,mobile,bounce)
      gear=room.gear;steps.push(room)
    }
    if(id===9){
      const {weirdcore}=await piece(()=>import('./weirdcore.js'))
      const room=await weirdcore(scene,p,gi,doors,renderer,mobile)
      gear=room.gear;live=room.state;steps.push(room);back=room.back
    }
    if(id===7){
      const {webcore}=await piece(()=>import('./webcore.js'))
      const room=await webcore(scene,p,mobile,renderer)
      gear=room.gear;steps.push(room)
    }
    if(id===STORAGE){const {lostProperty}=await piece(()=>import('./lostProperty.js')),room=lostProperty(scene,p);gear=room.gear;live=room.state;steps.push(room)}
    if(own){const room=own.furnish(scene,p,car);gear=room.gear;live=room.state;steps.push(room)}
    if(id===WORKSHOP||id===EMPTY){const {furnish}=id===EMPTY?await piece(()=>import('./emptyCar.js')):await piece(()=>import('./workshop.js')),room=furnish(scene,p);gear=room.gear;live=room.state;steps.push(room)}
    if(id===8)steps.push(controlRoom(scene,p))
    if(id===1){
      const {bloomcore}=await piece(()=>import('./bloomcore.js'))
      const room=await bloomcore(scene,p,gi,doors,renderer,mobile)
      gear=room.gear;live=room.state;steps.push(room)
    }
    if(id===2){
      const {cloudcore}=await piece(()=>import('./cloudcore.js'))
      const room=await cloudcore(scene,p,gi,doors,renderer,mobile)
      gear=room.gear;live=room.state;steps.push(room)
    }
    if(id===3){
      const {poolcore}=await piece(()=>import('./poolcore.js'))
      const room=await poolcore(scene,p,gi,doors,renderer,mobile)
      gear=room.gear;live=room.state;steps.push(room)
    }
    if(id===5)p.gate={clear:['Clippings · boyhood flights, August 1996','Pins, tabs and clock polish','Pins, tabs and clock fabric']}
    if([10,3,5,6,7].includes(id)){
      const {pulls,brass}=await piece(()=>import('./handles.js'))
      if(id===5)brass(doors,{x:.086,y:.93,z:-14.983})
      else pulls(doors,id===7?{x:.125,y:1.12,z:p.front+.0175,long:.42,r:.0115,off:.054,color:0xc9d2e4,rough:.26,metal:.7}:id===10?{x:.135,y:1.07,z:-20.9825,long:.35}:id===6?{x:.100,y:1.12,z:-12.483,long:.24,r:.0105,off:.050,bare:'steel',color:0xd6c3c6,rough:.32,metal:.35}:{x:.125,y:1.30,z:-25.9825,long:.56,r:.0125,off:.058,color:0xbfc8c6,rough:.34,metal:.35})
    }
    back??=gate(scene,p,doors)
    belongs(scene,id)
    scene.traverse(o=>{if(o.isMesh&&o.material)for(const m of [o.material].flat())decorate(m,gi)})
    if(id===5&&renderer)for(const step of steps)await step.attach?.(renderer,mobile)
    if(id===10){const {outside}=await piece(()=>import('./outside.js')),eyes=outside(p);if(eyes)steps.push(eyes)}
    if(id===10)steps.push(mirror(scene,p,scan('lime'),mobile))
  }
  if(id!==0&&doors?.length){scene.updateMatrixWorld(true);if(p.mason)openUp(scene,p);pocket(p,doors);passage(scene,p);if(p.gate)passage(scene,p,true,back)}
  const above=p.heavens?await heavens(scene,p,renderer,mobile):null
  if(above)steps.push(above,above.tick)
  const {time,volume}=above||await sky(scene,p,mobile)
  if(renderer)platform?.reflect?.(renderer,mobile)
  const sun=new T.DirectionalLight(new T.Color(...p.sunRGB),1)
  const z=(p.front+p.back)/2
  sun.target.position.set(0,p.height*.4,z)
  sun.position.set(...p.sun).normalize().multiplyScalar(32).add(sun.target.position)
  sun.castShadow=true
  let span=Math.max(10,(p.back-p.front)*.54)
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:66})
  const size=id===4?(mobile?1024:2048):id===5||id===6?(mobile?2048:4096):(mobile?1536:3072)
  if(STILL.has(id)){
    // The shutters, grille and roof never move. Their directional occlusion
    // is reused. Sphere and leg contact shadows follow the solver separately.
    sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  }
  sun.shadow.mapSize.set(size,size);sun.shadow.normalBias=.009;sun.shadow.bias=-.000055;sun.shadow.radius=2.35
  if(id===0||id===6||id===3||id===10||id===FOYER||p.mason){
    // A long room and a slanting sun: fit the map to what it has to cover, or a phone
    // spends most of its texels on nothing and the desks show the grid.
    const c=sun.shadow.camera,m=new T.Matrix4().lookAt(sun.position,sun.target.position,new T.Vector3(0,1,0)).setPosition(sun.position).invert(),b=new T.Box3()
    for(const x of p.span||[-p.width/2-.1,p.width/2+.4])for(const y of [-.1,p.height+.1])for(const z of p.shade||[p.front-.2,p.back+.2])b.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(m))
    Object.assign(c,{left:b.min.x,right:b.max.x,bottom:b.min.y,top:b.max.y,near:Math.max(.1,-b.max.z-1),far:-b.min.z+1})
    sun.shadow.normalBias=id===3?.05:id===0||p.mason?.03:id===FOYER?.012:mobile?.016:.009
  }
  if(id===10){sun.shadow.mapSize.set(mobile?2560:4608,mobile?1088:1920);sun.shadow.normalBias=mobile?.045:.028;sun.shadow.bias=-.0004}
  // eleven looks down a long narrow car: the map is as long and as narrow
  if(id===FOYER)sun.shadow.mapSize.set(mobile?2560:4608,mobile?1088:1920)
  platform?.light?.(sun)
  scene.add(sun,sun.target,new T.HemisphereLight(0xf4f7ff,0xb8a891,p.baseline))
  const tick=(t,cam,inTransit=false)=>{
    time.value=t
    if(STILL.has(id)&&inTransit)sun.shadow.needsUpdate=true
    if(gi)gi.uSec.value=t
    for(const step of steps)if(typeof step==='function')step(t,cam,inTransit)
    if(platform?.moving)sun.shadow.needsUpdate=true
  }
  const eye=new T.PerspectiveCamera()
  // Its own reflections are photographed with everything already in place. A black picture stands in for them until
  // then: without it every material would be translated twice, once for having something to mirror and once for not.
  let blank;if(renderer&&gi){const nothing=new T.Scene();nothing.background=new T.Color(0);generator??=new T.PMREMGenerator(renderer);blank=generator.fromScene(nothing,0,.1,10,{size:256});scene.environment=blank.texture}
  if(renderer)await ready(renderer,scene,eye,samples)
  if(renderer)await uploadInTurns(renderer,scene,sun)
  if(renderer)platform?.before?.(renderer)
  const probe=renderer&&gi?reflectionProbe(scene,p,renderer):null
  const indoors=probe&&platform?.indoors?reflectionProbe(scene,p,renderer,platform.indoors.at):null;if(indoors)platform.indoors.use(indoors.texture)
  if(probe)await ready(renderer,scene,eye,samples)
  blank?.dispose()
  function dispose(){
    probe?.dispose();indoors?.dispose()
    for(const step of steps)step?.dispose?.()
    const resources=new Set()
    scene.traverse(o=>{
      if(o.isReflector)resources.add(o.getRenderTarget())
      if(o.geometry)resources.add(o.geometry)
      if(o.isInstancedMesh)resources.add(o)
      if(o.customDepthMaterial)resources.add(o.customDepthMaterial)
      if(o.userData.signal)resources.add(o.material.uniforms.feed.value)
      if(o.material)for(const m of [o.material].flat()){
        for(const mval of Object.values(m))if(mval?.isTexture&&!mval.userData.permanent)resources.add(mval)
        // what a shader of our own looks at hangs on its uniforms and not on the material; what was added to one of three's
        // is known to the renderer only. Left alone it stays on the card for as long as the page is open
        for(const u of Object.values(m.uniforms||renderer?.properties.get(m).uniforms||{}))if(u?.value?.isTexture&&!u.value.isRenderTargetTexture&&!u.value.userData.permanent)resources.add(u.value)
        resources.add(m)
      }
    })
    if(gi)for(const u of Object.values(gi))if(u.value?.isTexture)resources.add(u.value)
    sun.shadow.dispose()
    for(const o of resources)o.dispose()
    scene.clear()
  }
  for(const step of steps)step.sky?.(above,sun)
  return {scene,doors,back,sun,p,tick,dispose,volume,above,before:platform?.before||steps.find(s=>s.before)?.before,pit:pit?.solver,gear,live,interact:gear?.hit}
}
