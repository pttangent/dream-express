import * as T from 'three'
import {language} from './language.js'
import {WIDTH} from './webcorePlan.js'
import {AT} from './webcorePixel.js'
import {menuBar,digital} from './clock.js'
import {framed,pinball} from './webcoreGames.js'
import {maze} from './webcoreMaze.js'
import {stand} from './webcoreToys.js'
import {windowShadow} from './webcoreStacks.js'

// Two windows with a game in them that stay on their wall. One steps up to them and plays them there, as at the cabinet.
const HW=WIDTH/2
// the table is played with two bats and a spring; which keys, is written here, how it rolls in webcoreGames.js
function table(){
  const g=framed('g-pinball',pinball()),BAT={KeyA:0,ArrowLeft:0,KeyD:1,ArrowRight:1},FIRE=['Space','Enter','KeyS','ArrowDown','KeyW','ArrowUp'];let mine=false,quick=[0,0],pads=[false,false]
  return {w:g.w,h:g.h,draw:(c,t)=>g.draw(c,t,mine),get state(){return {...JSON.parse(JSON.stringify(g.state)),mine}},take(){mine=true;g.start()},leave(){mine=false;release()},release,
    key(c,once){if(c in BAT){g.bat(BAT[c],true);if(once)quick[BAT[c]]=now+.18;return ''}return FIRE.includes(c)?g.fire()||'':null},up(c){if(c in BAT)g.bat(BAT[c],false)},finger(i,on){if(!on)return release();const s=g.fire();if(!s)g.bat(i,true);return s},
    // shoulders for the bats, as they lie under the fingers
    pad(p){for(const [i,[a,b,w]] of [[4,6,'l'],[5,7,'r']].entries()){const d=p.on(a)||p.on(b)||p.way[w];if(d!==!!pads[i]){pads[i]=d;g.bat(i,d)}}return p.a||p.way.u&&p.steps.length?g.fire():null},
    act:{s:()=>g.fire(),t:()=>null},tick(t){now=t;quick.forEach((q,i)=>{if(q&&t>q){quick[i]=0;g.bat(i,false)}});return g.tick(t,mine)}}
  function release(){g.bat(0,false);g.bat(1,false)}
}
let now=0
// the computer on the desk, switched on and left alone (tools/webcore-desktop.py). Its names are in the visitor's language
export function desktop(scene,s){
  const g=new T.PlaneGeometry(s.w*.96,s.h*.95,16,14),a=g.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,s.bulge*(1-(2*a.getX(i)/s.w)**2*.6-(2*a.getY(i)/s.h)**2*.4))
  g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshPhysicalMaterial({color:0x04050a,roughness:.12,specularIntensity:.5,emissive:0xffffff,emissiveIntensity:0}));m.name='電腦的桌面';m.position.set(...s.at);m.rotation.set(s.pitch||0,s.yaw,0,'YXZ');scene.add(m)
  let gone=false,shown='',said=null;const show=async()=>{const lang=language,x=await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'webcore/desktop'+(lang==='zh-Hant'?'':'-'+lang)+'.webp');if(gone||lang!==language)return x.dispose();const c=document.createElement('canvas');c.width=x.image.width;c.height=x.image.height;c.getContext('2d').drawImage(x.image,0,0);x.dispose();const y=new T.CanvasTexture(c);Object.assign(y,{colorSpace:T.SRGBColorSpace,anisotropy:8});m.material.emissiveMap?.dispose();m.material.emissiveMap=y;said=lang;shown='';time();m.material.emissiveIntensity=.95;m.material.needsUpdate=true}
  const time=()=>{const t=digital();if(!said||t===shown)return;shown=t;const y=m.material.emissiveMap;menuBar(y.image.getContext('2d'),said);y.needsUpdate=true}
  show();document.addEventListener('dreamlanguage',show);return {mesh:m,tick:time,dispose(){gone=true;document.removeEventListener('dreamlanguage',show);m.material.emissiveMap?.dispose()}}
}
export function walls(scene,say){
  const all=[
    {page:'g-pinball',game:table(),side:-1,at:[2.02,.02],w:.80,tip:['點左右兩邊打擊板，點視窗外離開','A D 打擊板，左鍵或空白鍵發球，右鍵離開']},
    {page:'g-maze',game:framed('g-maze',maze()),side:1,at:[1.66,-8.95],w:.74,tip:['往哪邊滑就往哪邊走，點視窗外離開','WASD 移動，右鍵離開']}
  ].map(({page,game,side,at:[y,z],w,tip})=>{const [,,W,H]=AT[page],h=w*H/W,K=2,c=document.createElement('canvas');c.width=W*K;c.height=H*K;const g=c.getContext('2d');g.scale(K,K);g.imageSmoothingEnabled=false
    const map=new T.CanvasTexture(c);Object.assign(map,{colorSpace:T.SRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,anisotropy:8})
    const m=new T.Mesh(new T.BoxGeometry(w,h,.02),[...Array(4).fill(new T.MeshStandardMaterial({color:'#8f92b4',roughness:.45})),new T.MeshBasicMaterial({map,toneMapped:true}),new T.MeshStandardMaterial({color:'#5a66c8'})]);m.name='牆上的遊戲 '+page;m.position.set(side*(HW-.125),y,z);m.rotation.y=-side*Math.PI/2;m.castShadow=true;scene.add(m)
    const d=windowShadow(w,h);d.position.set(side*(HW-.022),y-.05,z-.045);d.rotation.y=m.rotation.y;scene.add(d)
    const s=stand(m,game,say,{size:[w,h],tip,bring:true});return Object.assign(s,{page,next:0,paint(t){game.draw(g,t,s.on);map.needsUpdate=true}})})
  return {all,pick(ray){let best=null,d=3.6;for(const s of all){const q=ray.intersectObject(s.m)[0];if(q&&q.distance<d&&q.face.materialIndex===4){best=s;d=q.distance}}return best},
    tick(time,cam,transit){for(const s of all){s.tick(time,cam,transit);if(!s.on)s.game.tick(time);if(time>=s.next&&(s.on||cam&&s.m.position.distanceTo(cam.position)<8)){s.next=time+(s.on?1/60:1/12);s.paint(time)}}}}
}
