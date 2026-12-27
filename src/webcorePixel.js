import {language} from './language.js'
import * as T from 'three'
import DESK from './webcoreDesk.json'

// The picture with the old windows, the frames of the games and the cards (tools/webcore-desk.py)
export const [WIDE,HIGH]=DESK.size,AT=DESK.at,INSIDE=DESK.inside
export const desk={map:null,image:null,card:null,deck:null,table:null}
const filename=lang=>'webcore/desk'+(lang==='zh-Hant'?'':'-'+lang)+'.png'
let doorMap
export function doorTexture(){
  doorMap=desk.map.clone()
  doorMap.magFilter=T.NearestFilter
  doorMap.needsUpdate=true
  return doorMap
}
export function closeDesk(){
  document.removeEventListener('dreamlanguage',refresh)
  doorMap=null
  desk.map=desk.image=desk.deck=desk.table=null
}
async function refresh(){
  const lang=language,map=desk.map
  const image=await new T.ImageLoader().loadAsync(import.meta.env.BASE_URL+filename(lang))
  if(language!==lang||map!==desk.map)return
  map.image=desk.image=image
  map.needsUpdate=true
  if(doorMap)doorMap.needsUpdate=true
}
export async function openDesk(base){
  const lang=language
  const x=await new T.TextureLoader().loadAsync(base+filename(lang));Object.assign(x,{colorSpace:T.SRGBColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8,needsUpdate:true});desk.map=x;desk.image=x.image
  document.addEventListener('dreamlanguage',refresh)
  if(lang!==language)await refresh()
  desk.deck=await new T.ImageLoader().loadAsync(base+'webcore/deck.webp')
  desk.table=await new T.ImageLoader().loadAsync(base+'webcore/pinball.png')
  // one real card among the drawn ones (tools/webcore-card.py)
  const c=desk.card=await new T.TextureLoader().loadAsync(base+'webcore/card.webp');Object.assign(c,{colorSpace:T.SRGBColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8,needsUpdate:true});return x
}
export const stamp=(g,name,x,y)=>{const [a,b,w,h]=AT[name];g.imageSmoothingEnabled=false;g.drawImage(desk.image,a,b,w,h,Math.round(x),Math.round(y),w,h)}
// one of the pack: 0 to 51, and 52 is a back (tools/webcore-deck.mjs)
export const deal=(g,i,x,y,w,h)=>{g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(desk.deck,i%13*140,Math.floor(i/13)*190,140,190,x,y,w,h)}
const GLYPH=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001010010','111101111101111','111101111001111']
export const digits=(g,n,x,y,c,k=1)=>{g.fillStyle=c;for(const d of String(n)){for(let i=0;i<15;i++)if(GLYPH[d][i]==='1')g.fillRect(x+(i%3)*k,y+Math.floor(i/3)*k,k,k);x+=4*k}}
