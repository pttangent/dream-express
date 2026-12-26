import * as T from 'three'
import {turns} from './turns.js'
// Programs are made ready beside the page. The browser is asked whether they are, and with many pages open
// it can go on saying "not yet" for ever. After a while one no longer asks but draws, and that settles it. Once that has happened, one does not wait so long again.
let long=20000
export async function prepare(renderer,...pairs){
  let late;const limit=new Promise(r=>{late=setTimeout(()=>{performance.mark('drawn unasked');long=2000;r()},long)})
  await Promise.race([Promise.all(pairs.map(([scene,camera])=>renderer.compileAsync(scene,camera))),limit]);clearTimeout(late)
}
// The same, one material after another, with a breath between them. A material is translated once for each kind of
// thing it is on: many alike, bent, coloured at the corners.
const kind=(o,m)=>m.uuid+(o.isInstancedMesh?'i':'')+(o.instanceColor?'c':'')+(o.isBatchedMesh?'b':'')+(o.isSkinnedMesh?'s':'')+(o.isPoints?'p':'')+(o.isLine?'l':'')+Object.keys(o.geometry?.morphAttributes||{}).length+(o.geometry?.attributes.color?.itemSize||'')+(o.geometry?.attributes.tangent?'t':'')
export async function prepareInTurns(renderer,scene,camera,target){
  const turn=turns(),seen=new Set(),list=[];scene.traverse(o=>{if(o.material)for(const m of [o.material].flat()){const k=kind(o,m);if(!seen.has(k)){seen.add(k);if(list.at(-1)!==o)list.push(o)}}})
  let late;const limit=new Promise(r=>{late=setTimeout(()=>{long=2000;r()},long)}),all=[]
  for(const o of list){const kids=o.children;o.children=[];const was=renderer.getRenderTarget();renderer.setRenderTarget(target);all.push(renderer.compileAsync(o,camera,scene));renderer.setRenderTarget(was);o.children=kids;await turn()}
  await Promise.race([Promise.all(all),limit]);clearTimeout(late)
  // and each is asked once what it wants to be told, which it would otherwise be in the middle of the first picture
  for(const p of [...renderer.info.programs]){p.getUniforms();p.getAttributes();await turn()}
}
// What is drawn for the first time has to be handed over first: every picture by itself, then the things, a few at a
// time and with the shadow they throw, on one pixel
export async function uploadInTurns(renderer,scene,sun){
  const turn=turns(),pictures=new Set(),list=[]
  const note=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&!t.isVideoTexture&&t.version>0&&t.image)pictures.add(t)}
  scene.traverseVisible(o=>{if(!o.material||o.isLight)return;for(const m of [o.material].flat()){for(const v of Object.values(m))note(v);for(const u of Object.values(renderer.properties.get(m).uniforms||m.uniforms||{}))for(const v of [u?.value].flat())note(v)}
    // what does something of its own before it is drawn (a mirror draws the whole room) waits for its real turn
    if(o.onBeforeRender===T.Object3D.prototype.onBeforeRender)list.push(o)})
  for(const t of pictures){renderer.initTexture(t);await turn()}
  const one=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),eye=new T.PerspectiveCamera(170,1,.01,200),layer=30,ears=[]
  eye.position.set(0,2,3);eye.updateMatrixWorld();eye.layers.set(layer);const auto=renderer.shadowMap.autoUpdate
  // lights are counted whatever the eye can see of them
  scene.traverse(o=>{if(o.isLight){o.layers.enable(layer);ears.push(o)}})
  for(let i=0,n=2;i<list.length;){
    const some=list.slice(i,i+=n),was=some.map(o=>[o.layers.mask,o.frustumCulled]),old=renderer.getRenderTarget(),since=performance.now();for(const o of some){o.layers.set(layer);o.frustumCulled=false}
    renderer.shadowMap.autoUpdate=true;if(sun)sun.shadow.needsUpdate=true;renderer.setRenderTarget(one);renderer.render(scene,eye);renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=auto
    some.forEach((o,k)=>{[o.layers.mask,o.frustumCulled]=was[k]});const took=performance.now()-since;n=took<9?Math.min(64,n*2):took>22?Math.max(1,n>>1):n;await turn()}
  for(const o of ears)o.layers.disable(layer);one.dispose();if(sun)sun.shadow.needsUpdate=true
}
