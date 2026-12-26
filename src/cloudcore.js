import {raise,STONES} from './stone.js'
import {cloudFlow,nearGLSL} from './cloudFlow.js'
import {steps,paving} from './cloudSteps.js'
import {stage} from './heavens.js'
import {windflower} from './cloudFlower.js'
import {nudges} from './nudge.js'
import {levers} from './handles.js'
const door=['plaster',.9,.4,.6,[0,0,0,0]]
export async function cloudcore(scene,p,gi,doors,renderer,mobile){
  const feet=steps(renderer,stage(renderer),mobile)
  await raise(scene,p,gi,{...STONES,leafL:door,leafR:door,gripL:door,gripR:door},{doors,shade:{paving:paving(feet.wet)}});levers(doors,{color:0x8d6a43,rough:.34,much:1})
  const lock={sound:null,get open(){return bloom.open},skip(){bloom.skip()},tried(){nudge.urge();if(bloom.mode==='hand')bloom.tryVase();else{bloom.tryVase();if(eye)behind()}return true}}
  const bloom=windflower(scene,p,{mobile,say:n=>lock.sound?.(n,n==='petal'?bloom.flower.position:bloom.vase.position)}),nudge=nudges(scene,{amp:.6,tint:[1,.95,.88]}),she=feet.state.she,spots=feet.flow.spots.value
  const asks=[nudge.add(bloom.flower,{near:3.2,door:true,soft:.9,when:()=>bloom.mode==='start'||bloom.mode==='left'}),nudge.add(bloom.vase,{near:4.2,door:true,soft:.7,when:()=>!bloom.open&&bloom.mode!=='placing'})]
  // one step, behind one
  const behind=()=>{if(she.mode==='follow'||she.mode==='come')feet.hear('hers',.8,she.x,she.z)}
  let eye=null,was=null,sun=null
  feet.gear.lock=lock;feet.gear.hit=(ray,hover)=>bloom.hit(ray,hover)?{tone:null}:null
  function between(t,cam){
    const dt=was===null?0:Math.min(.07,Math.max(0,t-was));was=t;eye=cam;if(!dt)return
    // it is not there any more once they have set out, and nobody has seen it taken
    if(bloom.mode==='start'&&she.mode!=='wait'&&cam.position.z<-3.2&&-cam.matrixWorld.elements[10]<.2)bloom.gone()
    if(she.left&&bloom.mode!=='left'&&(bloom.mode==='theirs'||bloom.mode==='start'))bloom.left(she.left.x,she.left.z)
    if(bloom.mode==='left')spots[0].set(she.left.x,she.left.z+.02,.62,Math.min(3,1.2+1.4*(she.mode==='gone'?1:Math.min(1,she.t/3))))
    else if(cam.position.z<-9)spots[0].w=0;else if(cam.position.z>-6&&(bloom.mode==='start'||bloom.open))spots[0].set(.10,.55,1.45,spots[0].w)
    // the cloud leaves the little vase free
    spots[8].set(bloom.vase.position.x,bloom.vase.position.z+.42,.62,cam.position.z<-11?2.6:0)
    bloom.tick(dt,cam);nudge(t,cam);if(bloom.moving&&sun)sun.shadow.needsUpdate=true
  }
  let flow
  const tick=(t,cam,transit)=>{feet.tick(t,cam,transit);if(!transit)between(t,cam);flow?.tick(t,cam)}
  // called once the sky is up
  tick.sky=(above,light)=>{
    sun=light
    flow=cloudFlow(above.draw,mobile,feet.flow)
    above.view.near({uniforms:{...flow.uniforms,uBounce:gi.uBounce,uSkyVol:gi.uSkyVol,uBounceVol:gi.uBounceVol,uOrigin:gi.uOrigin,uRoom:gi.uRoom,uGrid:gi.uGrid},code:nearGLSL(mobile)})
  }
  tick.gear=feet.gear;tick.state={get flow(){return flow},feet:feet.state,bloom}
  tick.dispose=()=>{flow?.dispose();feet.dispose();nudge.dispose()}
  return tick
}
