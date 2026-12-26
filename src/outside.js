import {MathUtils} from 'three'
import {tape} from './tape.js'
// Whoever comes out of the dark sees nothing here at first but that it is bright. The room is what it always was; it is the eyes that need time.
export function outside(p){
  if(!tape.white)return null
  const {smoothstep,clamp}=MathUtils,own=p.exposure,veil=document.querySelector('#veil'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  let s=0,last=null;p.exposure=own*46
  const tick=(t,cam,transit)=>{if(transit)return;s+=clamp(t-(last??t),0,.1);last=t;const k=smoothstep(s,.2,reduced?3:9);p.exposure=own*Math.pow(46,1-k);if(veil){veil.style.opacity=1-smoothstep(s,.1,2.4);if(s>2.5)veil.remove()}if(k>=1)tape.white=false}
  tick.dispose=()=>{veil?.remove();tape.white=false};return tick
}
