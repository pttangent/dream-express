import * as T from 'three'
import {language,t} from './language.js'
export const words=(zh,en,ja)=>language==='ja'?ja:language==='en'?en:zh
export {language,t}
// Keep the texture itself intact so that fitted materials and their UV channels survive.
const prints=new Set()
globalThis.document?.addEventListener('dreamlanguage',()=>{
  for(const ref of prints){
    const tex=ref.deref()
    if(tex)tex.redrawText()
    else prints.delete(ref)
  }
})
export function redrawable(tex,paint){
  const ref=new WeakRef(tex)
  tex.redrawText=()=>{paint();tex.needsUpdate=true}
  prints.add(ref)
  tex.addEventListener('dispose',()=>prints.delete(ref))
  return tex
}
export function printed(w,h,draw,srgb=true){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=w;c.height=h
  const tex=new T.CanvasTexture(c)
  if(srgb)tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const paint=()=>{c.width=w;draw(g,w,h)}
  paint()
  return redrawable(tex,paint)
}
