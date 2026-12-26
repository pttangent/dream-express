import * as T from 'three'
import {EYE,TV,ceiling} from './traumaPlan.js'
import {film} from './traumaFilm.js'
import {jigsaw} from './traumaPuzzle.js'
import {classroom,DROPS} from './traumaRoom.js'
import {picture} from './download.js'
import {nudges} from './nudge.js'

// 傷核. Measurements: traumaPlan.js. Models and light: blender/trauma_*.py.
// This file only keeps what moves. Nothing in the room explains itself;
// see docs/traumacore/design.md before adding a word.
export async function trauma(scene,p,mobile,bounce){
  const print=picture('trauma/puzzle.jpg').then(i=>Object.assign(new T.Texture(i),{needsUpdate:true}))
  const [room,puzzle]=await Promise.all([classroom(scene,p,mobile,bounce),print])
  puzzle.colorSpace=T.SRGBColorSpace;puzzle.anisotropy=8
  const tv=television(scene),game=await jigsaw(scene,puzzle)
  let lift=EYE,previous=null
  const acoustics={pressure:0,tv:0}
  const nudge=nudges(scene,{amp:.55,pace:3.2}),asks=game.loose.map(m=>[m,nudge.add(m,{near:4.6,door:true,soft:2.2})]),table=nudge.add(game.board,{near:3.2,door:true,soft:.14,when:()=>!game.whole})
  const step=(time,cam,transit)=>{
    room.tick(time);tv.tick(time,cam);game.tick(time)
    const last=previous
    previous=time
    if(transit)return
    const eye=cam.position
    acoustics.pressure=T.MathUtils.clamp((2.9-ceiling(eye.z))/.95,0,1)
    acoustics.tv=1/(1+.31*eye.distanceToSquared(TV))
    if(last!==null&&time-last<.4){
      for(const [x,z,period] of DROPS){
        if(Math.floor(last/period)===Math.floor(time/period))continue
        const at={x,y:0,z}
        step.gear.sound?.('drip',1/(1+.12*eye.distanceToSquared(at)),at)
      }
    }
    if(game.found>heard)step.gear.sound?.(game.whole?'whole':'fit',1,game.board.position)
    heard=game.found
    for(const [m,q] of asks)if(m.userData.from!==undefined)q.done()
    nudge(time,cam)
    // her height. Under the low ceiling she gives a little of it up
    lift+=(Math.min(EYE,ceiling(cam.position.z)-.41)-lift)*.075
    p.eyeHeight=lift
  }
  let heard=0
  step.gear={speaks:true,anchors:{tv:TV},pace:acoustics,hit:(ray,hover)=>game.hit(ray,hover),lock:{get open(){return game.whole},skip(){game.skip();heard=game.found},tried(){nudge.urge()}}}
  step.dispose=()=>{room.dispose();tv.dispose();game.dispose();nudge.dispose()}
  return step
}

function television(scene){
  const {x,y,z,w,h,d}=TV,zf=z+d/2-.02
  const reel=film(),map=new T.CanvasTexture(reel.canvas);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const g=new T.PlaneGeometry(w-.110,h-.110,20,16),v=g.attributes.position
  for(let i=0;i<v.count;i++){const a=v.getX(i)/(w/2),b=v.getY(i)/(h/2);v.setZ(i,.020*(1-a*a*.9)*(1-b*b*.9))}
  g.computeVertexNormals()
  const glass=new T.MeshStandardMaterial({color:0x0b0d0e,roughness:.16,emissive:0xffffff,emissiveMap:map,emissiveIntensity:1.35})
  // aperture grille and a slow hum bar, only visible up close
  const hum={value:0}
  glass.onBeforeCompile=s=>{s.uniforms.hum=hum;s.fragmentShader='uniform float hum;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 e=vEmissiveMapUv*vec2(320.,240.);float near=1.-smoothstep(.25,.9,length(fwidth(e)));
    totalEmissiveRadiance*=mix(vec3(1.),vec3(.78)+.5*vec3(step(fract(e.x),.33),step(.33,fract(e.x))*step(fract(e.x),.66),step(.66,fract(e.x))),near)*(1.-.22*near*step(.5,fract(e.y)));
    totalEmissiveRadiance*=.93+.10*smoothstep(.0,.12,fract(vEmissiveMapUv.y+hum))*(1.-smoothstep(.12,.34,fract(vEmissiveMapUv.y+hum)));`)}
  glass.customProgramCacheKey=()=>'classroom television'
  const m=new T.Mesh(g,glass);m.position.set(x,y+.022,zf-.012);m.name='What Katy Did';scene.add(m)
  return {tick(t,cam){
    hum.value=t*.11
    if(cam.position.distanceTo(m.position)>13&&t>1)return
    if(reel.expose(t))map.needsUpdate=true
  },dispose(){map.dispose()}}
}
