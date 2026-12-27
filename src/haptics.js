// The controller or the phone, whichever input.js says is in use. Never vibrate a connected
// but idle controller while someone is playing with the mouse.
let until=0, priority=0
const cues={
  radio:[45,.08,.26,2],player:[36,.06,.23,2],camera:[48,.10,.31,2],
  handheld:[32,.04,.21,2],disk:[29,.04,.18,2],nudge:[95,.14,.32,2],
  folderOpen:[25,.02,.15,2],folderClose:[22,.02,.13,2],
  stamp:[88,.44,.64,3],collect:[92,.25,.56,3],whole:[100,.34,.55,3],
  take:[38,.05,.24,2],piece:[42,.07,.28,2],fit:[50,.12,.32,2],
  bell:[56,.10,.36,2],ball:[46,.08,.35,2],land:[90,.40,.24,2],
  step:[34,.10,.16,1],key:[20,.03,.22,2],
  knob:[28,.03,.17,2],lift:[42,.06,.20,2],insert:[62,.10,.33,2],
  seal:[60,.18,.24,2],foil:[28,.025,.15,2],plush:[40,.06,.10,2],
  locked:[58,.18,.22,2],open:[55,.16,.28,2]
}
export function pulse(name,level=1,at){
  const cue=cues[name]
  const input=document.body.dataset.input
  if(!Array.isArray(cue)||document.hidden||input!=='pad'&&input!=='touch')return
  const [duration,heavy,light,rank]=cue,now=performance.now()
  if(now<until&&rank<=priority)return
  const distance=at&&typeof at==='object'?Math.hypot(at.x,at.y,at.z):0
  const k=Math.min(1,level)*Math.min(1,2.5/(distance||1))
  if(!(k>.12))return
  try{
    // a phone knows only how long, not how hard; not every one can
    if(input==='touch'){priority=rank;until=now+duration+10;navigator.vibrate?.(name==='step'?10:Math.round(duration*.5));return}
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.buttons.length>=10)
    const motor=pad?.vibrationActuator||pad?.hapticActuators?.[0]
    if(!motor)return
    priority=rank;until=now+duration+(rank===1?80:10)
    const result=motor.playEffect?motor.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude:heavy*k,weakMagnitude:light*k}):motor.pulse?.(light*k,duration)
    result?.catch(()=>{})
  }catch{} // Optional hardware or browser permission unavailable.
}
