import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {random} from './plan.js'
import {TOYS,LOOSE,LONG,FURNITURE,CHROME,BUST,MIRROR,FRONT,BACK} from './webcorePlan.js'
import {matter} from './webcoreMatter.js'
import {Bodies} from './webcoreBody.js'
import {dog} from './webcoreDog.js'
import {touch} from './webcorePage.js'
import {collection} from './webcoreCollection.js'
import {digits} from './webcorePixel.js'

// The things that exist outside the net too: made in blender/webcore_things.py, finished by webcoreMatter.js,
// moved by webcoreBody.js. None of them hops or wobbles by itself. They stand where gravity left them,
// until somebody comes past.
const base=()=>import.meta.env.BASE_URL
export async function things(scene,mobile){
  const draco=new DRACOLoader().setDecoderPath(base()+'draco/'),gltf=new GLTFLoader().setDRACOLoader(draco)
  const [file,make]=await Promise.all([gltf.loadAsync(base()+'webcore/things.glb'),matter(mobile)]);draco.dispose()
  const all=new Map(),work=[];file.scene.updateMatrixWorld(true)
  for(const o of [...file.scene.children]){const name=o.userData.name||o.name;all.set(name,o)
    o.traverse(m=>{if(!m.isMesh)return;const full=m.material.name,out=name==='balcony';work.push(make.get(full+(out?'~':'')).then(x=>{m.material=x;m.castShadow=!x.transparent&&!/^(print|decal|lit|led)/.test(full);m.receiveShadow=true;m.name=name+' '+full;if(x.transparent)m.renderOrder=4}))})}
  await Promise.all(work);return {all,make,take(n){const o=all.get(n);if(!o)throw Error('Nothing called '+n);o.rotation.reorder('YXZ');return o}}
}
// ---- the game in the cabinet. It plays itself, and not badly, until somebody takes it over
function blocks(still){
  const W=8,H=15,S=7,r=random(12),c=document.createElement('canvas');c.width=150;c.height=128;const g=c.getContext('2d'),map=new T.CanvasTexture(c);Object.assign(map,{colorSpace:T.SRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,anisotropy:4})
  const K=[[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[1,0],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[0,1]],[[0,0],[1,0],[2,0],[2,1]]],col=['#3fc8ff','#ffd23a','#a878ff','#ff4a90','#4ad880','#ff8a3a','#4a68ff'];let grid=Array(W*H).fill(0),cur,rows=0,beat=0,after=0
  const hit=(k,X,Y)=>k.some(([a,b])=>a+X<0||a+X>=W||b+Y<0||(b+Y<H&&grid[(b+Y)*W+a+X])),spin=k=>{const m=k.map(([a,b])=>[b,-a]),l=Math.min(...m.map(q=>q[1]));return m.map(([a,b])=>[a,b-l])}
  const fresh=()=>{const i=after;after=Math.floor(r()*7);let best=null;for(let t=0,k=K[i];t<4;t++,k=spin(k))for(let X=0;X<W;X++){if(hit(k,X,H))continue;let Y=H;while(!hit(k,X,Y-1))Y--;const n=grid.slice();k.forEach(([a,b])=>{if(b+Y<H)n[(b+Y)*W+a+X]=1});let holes=0,top=0,full=0;for(let a=0;a<W;a++){let cap=false;for(let b=H-1;b>=0;b--){if(n[b*W+a]){cap=true;top+=b}else if(cap)holes++}}for(let b=0;b<H;b++)if(n.slice(b*W,b*W+W).every(Boolean))full++;const v=holes*5+top*.12-full*9;if(!best||v<best.v)best={v,k,X}}
    if(!best||grid.slice((H-2)*W).some(Boolean)){grid=Array(W*H).fill(0);rows=0;return fresh()}cur={k:best.k,X:best.X,Y:H,c:i+1}}
  const step=()=>{if(hit(cur.k,cur.X,cur.Y-1)){cur.k.forEach(([a,b])=>{if(b+cur.Y<H)grid[(b+cur.Y)*W+a+cur.X]=cur.c});for(let b=0;b<H;b++)if(grid.slice(b*W,b*W+W).every(Boolean)){grid.splice(b*W,W);grid.push(...Array(W).fill(0));b--;rows++}fresh()}else cur.Y--}
  let mine=false,over=false,fall=0,drop=0,dirty=false,flash=-9;const held=new Map()
  const cell=(x,y,i)=>{g.fillStyle=col[i-1];g.fillRect(x,y,S-1,S-1);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,S-1,1);g.fillRect(x,y,1,S-1);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x,y+S-2,S-1,1)}
  const draw=()=>{g.fillStyle='#100a2c';g.fillRect(0,0,150,128);for(let i=0;i<40;i++){g.fillStyle='rgba(150,120,255,.35)';g.fillRect((i*37)%150,(i*53)%128,1,1)}const x0=20,y0=12;g.fillStyle='#5a3cc0';g.fillRect(x0-3,y0-3,W*S+5,H*S+5);g.fillStyle='#07040f';g.fillRect(x0,y0,W*S-1,H*S-1);grid.forEach((i,j)=>{if(i)cell(x0+(j%W)*S,y0+(H-1-Math.floor(j/W))*S,i)});if(mine&&!over){let Y=cur.Y;while(!hit(cur.k,cur.X,Y-1))Y--;g.fillStyle=col[cur.c-1]+'48';cur.k.forEach(([a,b])=>{if(b+Y<H)g.fillRect(x0+(a+cur.X)*S,y0+(H-1-b-Y)*S,S-1,S-1)})}
    if(!over)cur.k.forEach(([a,b])=>{if(b+cur.Y<H)cell(x0+(a+cur.X)*S,y0+(H-1-b-cur.Y)*S,cur.c)});if(over){g.fillStyle='rgba(7,4,15,.66)';g.fillRect(x0,y0,W*S-1,H*S-1);digits(g,String(rows).padStart(3,'0'),x0+10,y0+44,'#ffd23a',3)}
    g.fillStyle='#5a3cc0';g.fillRect(90,12,46,34);g.fillStyle='#07040f';g.fillRect(92,14,42,30);K[after].forEach(([a,b])=>cell(100+a*S,24+(1-b)*S,after+1));for(let i=0;i<8;i++){g.fillStyle=i<Math.min(8,rows)?col[i%7]:'#2a1c58';g.fillRect(92,112-i*7,42,4)}g.fillStyle='rgba(0,0,0,.20)';for(let y=0;y<128;y+=2)g.fillRect(0,y,150,1);map.needsUpdate=true}
  fresh();for(let i=0;i<420;i++)step();draw()
  // by hand: a piece comes in at the top, and nobody thinks for it
  const enter=()=>{const i=after,k=K[i];after=Math.floor(r()*7);cur={k,X:Math.floor((W-1-Math.max(...k.map(q=>q[0])))/2),Y:H-1-Math.max(...k.map(q=>q[1])),c:i+1};if(hit(k,cur.X,cur.Y))over=true;dirty=true}
  const begin=()=>{grid=Array(W*H).fill(0);rows=0;over=false;after=Math.floor(r()*7);fall=0;enter()}
  const move=d=>{if(over||hit(cur.k,cur.X+d,cur.Y))return null;cur.X+=d;dirty=true;return 'key'}
  // it turns about its middle, and gives way by a square or two where there is no room
  const turn=()=>{if(over)return null;const m=cur.k.map(([a,b])=>[b,-a]),l=Math.min(...m.map(q=>q[0])),d=Math.min(...m.map(q=>q[1])),k=m.map(([a,b])=>[a-l,b-d]),far=(q,i)=>Math.max(...q.map(v=>v[i])),X=cur.X+Math.round((far(cur.k,0)-far(k,0))/2),Y=cur.Y+Math.floor((far(cur.k,1)-far(k,1))/2)
    for(const [a,b] of [[0,0],[-1,0],[1,0],[0,1],[-2,0],[2,0],[0,2]])if(!hit(k,X+a,Y+b)){Object.assign(cur,{k,X:X+a,Y:Y+b});dirty=true;return 'key'}return null}
  const rest=()=>{cur.k.forEach(([a,b])=>{if(b+cur.Y<H)grid[(b+cur.Y)*W+a+cur.X]=cur.c});let n=0;for(let b=0;b<H;b++)if(grid.slice(b*W,b*W+W).every(Boolean)){grid.splice(b*W,W);grid.push(...Array(W).fill(0));b--;n++}rows+=n;enter();return over?'tune':n?'whole':'piece'}
  const down=()=>{if(over)return null;dirty=true;if(hit(cur.k,cur.X,cur.Y-1))return rest();cur.Y--;return null}
  const slam=()=>{if(over){begin();return 'key'}while(!hit(cur.k,cur.X,cur.Y-1))cur.Y--;dirty=true;return rest()}
  const hold={l:0,r:0,t:0,d:0,s:0};const WAYS={KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyW:'t',ArrowUp:'t',KeyS:'d',ArrowDown:'d',Space:'s',Enter:'s'},act={l:()=>move(-1),r:()=>move(1),t:turn,d:()=>{const s=down();fall=0;return s},s:slam}
  let now=0;for(const k of 'lrtds'){const f=act[k];act[k]=()=>{hold[k]=now+.13;return f()}}
  return {map,act,hand(t){const d=k=>mine&&(t<hold[k]||[...held.keys()].some(c=>WAYS[c]===k))?1:0;return {x:d('r')-d('l'),y:d('t')-d('d'),b:d('t')?0:d('s')?1:-1}},get state(){return {mine,over,rows,X:cur.X,Y:cur.Y,k:cur.k,full:grid.filter(Boolean).length}},
    take(){mine=true;held.clear();begin();draw()},leave(){mine=false;held.clear();over=false;grid=Array(W*H).fill(0);rows=0;fresh()},
    // a key that stays down repeats at the game's own pace, not at the keyboard's
    key(c,once){const w=WAYS[c];if(!w)return null;if(held.has(c))return '';if(!once)held.set(c,now+(w==='d'?.05:.19));return act[w]()||''},up(c){held.delete(c)},
    tick(t,fast){
      if(mine){const dt=Math.min(.1,Math.max(0,t-now));now=t;let said=null;for(const [c,at] of held){const w=WAYS[c];if(t<at||w==='t'||w==='s')continue;held.set(c,t+(w==='d'?.045:.055));said=act[w]()||said}
        fall+=dt;if(!over&&fall>Math.max(.12,.72-.045*rows)){fall=0;said=down()||said}if(dirty){dirty=false;draw()}return said}
      now=t;if(still||t<beat)return;beat=t+(fast?.05:.3);step();draw()}}
}
// Standing at the cabinet. Nothing comes out of it: one steps up to the glass, plays there, and steps back to where one was
const GO=.55
export function stand(m,game,say,{size=[.452,.392],bring=false,off=new T.Vector3(),lean=0,tip=['左右滑移動，點一下旋轉，往下滑落到底，點螢幕外離開','A D 移動，W 旋轉，S 加速，左鍵落到底，右鍵離開']}={}){
  let on=false,k=0,last=0,eye=null,press=null;const way={};const from={p:new T.Vector3(),q:new T.Quaternion()},to={p:new T.Vector3(),q:new T.Quaternion()},n=new T.Vector3(),aim=new T.Raycaster(),look=new T.Object3D(),spin=new T.Quaternion()
  const coarse=()=>matchMedia('(pointer:coarse)').matches,up=e=>game.up?.(e.code),lost=()=>{press=null;game.release?.()}
  const it={get on(){return on},all:[],m,game,get pane(){return on&&game.tap?m:null},get tip(){return tip[coarse()?0:1]},
    take(){if(on||!eye)return;for(const q in way)delete way[q];if(!k){from.p.copy(eye.position);from.q.copy(eye.quaternion)}on=true;game.take();addEventListener('keyup',up)},
    leave(){if(!on)return;on=false;press=null;removeEventListener('keyup',up);game.release?.();game.leave()},
    key(c,once){if(!on)return false;if(c==='Escape'){it.leave();return true}const s=game.key(c,once);if(s)say(s);return s!==null||['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft'].includes(c)},
    // the pad: its cross is the four keys, A is the button, B leaves; two games want more than that
    pad(p){if(!on)return;if(p.b&&!game.back?.())return it.leave();if(game.pad)return void(s=>s&&say(s))(game.pad(p));for(const [k,c] of [['l','ArrowLeft'],['r','ArrowRight'],['u','ArrowUp'],['d','ArrowDown']]){if(p.way[k]&&!way[k]){way[k]=true;const s=game.key(c);if(s)say(s)}else if(!p.way[k]&&way[k]){way[k]=false;game.up?.(c)}}
      const s=p.a?game.act.s():(p.x||p.y)&&!game.steer?game.act.t():null;if(s)say(s)},
    // a mouse only lets it fall; a finger slides, taps and flicks. The other button is for leaving
    down(ray,e){if(!on||e.button===2||e.button===1)return false;const finger=e.pointerType==='touch';if(finger&&!ray.intersectObject(m).length)return false;if(finger&&game.finger){const s=game.finger(e.clientX<innerWidth/2?0:1,true);if(s)say(s)}if(game.tap){const h=ray.intersectObject(m)[0];press={uv:h?.uv&&[h.uv.x,1-h.uv.y],x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,finger,talk:true};return true}press={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,finger,t:performance.now()};return true},
    move(e){if(press?.talk){if(press.finger){const d=e.clientY-press.y;press.y=e.clientY;if(Math.hypot(e.clientX-press.x0,e.clientY-press.y0)>8)press.moved=true;if(press.moved)game.scroll(-d)}return}if(!press?.finger||press.done||game.finger)return;if(game.steer){const a=e.clientX-press.x,b=e.clientY-press.y;if(Math.hypot(a,b)>22){press.x=e.clientX;press.y=e.clientY;press.moved=true;game.steer(Math.abs(a)>Math.abs(b)?a>0?0:2:b>0?1:3)}return}const step=Math.max(18,innerWidth*.055);if(e.clientY-press.y0>64&&e.clientY-press.y0>1.4*Math.abs(e.clientX-press.x0)){press.done=true;const s=game.act.s();if(s)say(s);return}
      while(Math.abs(e.clientX-press.x)>step){const d=Math.sign(e.clientX-press.x);press.x+=d*step;press.moved=true;const s=game.act[d<0?'l':'r']();if(s)say(s)}},
    up(e){const q=press;press=null;if(q?.talk){if(on&&q.uv&&!q.moved&&!e?.cancelled){const s=game.tap(...q.uv);if(s)say(s)}return}if(q?.finger&&game.finger){game.finger(0,false);return}if(!on||!q||q.done||q.moved||e?.cancelled)return;const s=!q.finger||game.state.over?game.act.s():game.act.t();if(s)say(s)},
    tick(t,cam,transit){const dt=Math.min(.05,Math.max(0,t-last));last=t;eye=cam;if(transit){if(on)it.leave();if(k&&bring)home();k=0;return}if(!on&&!k)return
      if(!cam)return;k=matchMedia('(prefers-reduced-motion:reduce)').matches?+on:Math.max(0,Math.min(1,k+(on?dt:-dt)/GO));const e=k*k*(3-2*k),half=Math.tan(cam.fov*Math.PI/360)
      if(bring){ // the window leaves the wall and hangs before the eye; it is no larger than there
        const D=Math.max(size[1]/(1.18*half),size[0]/(1.84*half*cam.aspect)),s=Math.min(1,.62/D);to.p.set(0,.13*half*D*s,-D*s).applyQuaternion(cam.quaternion).add(cam.position);if(!stay)stay={p:m.position.clone(),q:m.quaternion.clone()}
        m.position.lerpVectors(stay.p,to.p,e);m.quaternion.slerpQuaternions(stay.q,cam.quaternion,e);m.scale.setScalar(1+(s-1)*e);if(!k)home()}
      else{
        n.set(0,0,1).applyQuaternion(m.quaternion);if(lean)n.applyAxisAngle(look.up.set(1,0,0).applyQuaternion(m.quaternion),-lean);aim.ray.origin.copy(m.position).add(off);to.p.copy(aim.ray.origin).addScaledVector(n,Math.max(size[1]/(1.14*half),size[0]/(1.84*half*cam.aspect)))
        spin.setFromRotationMatrix(new T.Matrix4().lookAt(to.p,aim.ray.origin,look.up.set(0,1,0)));to.q.copy(spin);to.p.addScaledVector(n.set(0,1,0).applyQuaternion(spin),-.14*half*to.p.distanceTo(aim.ray.origin));if(m.material.isMeshPhysicalMaterial)m.material.specularIntensity=1-e
        cam.position.lerpVectors(from.p,to.p,e);cam.position.y-=(it.knock||0)*e;cam.rotation.setFromQuaternion(spin.slerpQuaternions(from.q,to.q,e),'YXZ')}
      const s=on?game.tick(t):null;if(s)say(s)}}
  let stay=null;const home=()=>{if(!stay)return;m.position.copy(stay.p);m.quaternion.copy(stay.q);m.scale.setScalar(1);stay=null}
  return it
}
export function toys(scene,p,still,set,mobile,head){
  const r=random(12),live=[],only=[],never=[],S=new T.Sphere(),v=new T.Vector3(),o=new T.Object3D(),{all,take}=set
  let cabinet=null,pal=null,called=()=>{} // the little figure of the messenger: tap it to ask whether somebody is there
  const used=new Set(),put=n=>{const q=take(n);used.add(n);scene.add(q);return q},spot=(key,f,r0)=>{const [x,z,w,h]=TOYS[key];const q={x,z,h,r:r0||Math.max(w,h*.42),y:h*.5,kick:-9,f};live.push(q);return q}
  // whatever does not move, and all that is glass
  for(const n of all.keys())if(/^(static|pane|balcony|machine|bar-|tubes|marquee|air|rabbit|suitcase)/.test(n))put(n)
  // ---- a lit sign on a motor
  {const q=put('at');q.position.x=TOYS.at[0];q.position.z=TOYS.at[1];spot('at',(t,k)=>{q.rotation.y=t*.55+k*2})}
  // ---- the friend throws letters over the chest of drawers. Each is a real throw: up, over and down at 9.81
  {const [fx,fz]=TOYS.buddy,[mx,mz]=TOYS.mail,friend=put('friend'),door=put('mail/door'),flag=put('mail/flag'),src=take('envelope');used.add('envelope');const geo=src.isMesh?src:src.children[0],T0=.80,EVERY=3.4,from=[fx-.02,.58,fz+.22],to=[mx-.03,.925,mz-.20],vy=(to[1]-from[1]+.5*9.81*T0*T0)/T0
    const mk=()=>{const g=src.clone();scene.add(g);g.traverse(m=>{m.castShadow=true;m.userData.loose=true;m.frustumCulled=false});return g},fly=mk(),back=mk();only.push(back);never.push(fly)
    const at=(m,u)=>{const s=u*T0,on=u>0&&u<1;m.scale.setScalar(on?Math.min(1.25,u*9):.0001);m.position.set(from[0]+(to[0]-from[0])*u,from[1]+vy*s-.5*9.81*s*s,from[2]+(to[2]-from[2])*u);const vv=vy-9.81*s;m.rotation.set(-Math.atan2(vv,(to[2]-from[2])/T0)+Math.PI/2*0,Math.PI/2*0+.25*Math.sin(u*5),.5*Math.sin(u*4.4+1),'YXZ');m.rotateX(-Math.PI/2)}
    const flagRest=1.45;let opened=0
    pal=spot('buddy',(t,k)=>{const c=t%EVERY,wind=Math.max(0,1-Math.abs(c-EVERY+.18)/.30),toss=c<.5?Math.sin(Math.min(1,c/.5)*Math.PI):0;friend.position.y=.11*toss*(still?0:1)+k*.25;friend.rotation.x=(-.10*wind+.16*toss)*(still?0:1);friend.scale.set(1,1-.05*wind,1)
      const u=still?-1:c/T0;at(fly,u);at(back,1-u);const want=u>.35&&u<1.5?1:0;opened+=(want-opened)*.22;door.rotation.x=opened*1.75;flag.rotation.x=-(1-Math.min(1,Math.max(0,(c-1.2)*2)))*flagRest*(c<EVERY-.2?1:0)},.34)
    spot('mail',(t,k)=>{door.rotation.z=.05*k*Math.sin(t*30)},.34)}
  // ---- works in progress. The lamp is a slow one: it swells and fades
  let lamp;{const q=put('works'),done=put('done');only.push(done);never.push(q);lamp=new T.Mesh(new T.SphereGeometry(.021,14,10),new T.MeshBasicMaterial({color:'#ffb03a'}));lamp.position.set(-.24,.855,0);lamp.userData.loose=true;q.add(lamp);spot('works',(t,k)=>{const b=.5+.5*Math.sin(t*2.6);lamp.material.color.setRGB(3.2*b+.25,1.5*b+.08,.25*b);q.rotation.x=.03*k*Math.sin(t*26)})}
  // ---- his clothes. Nobody is in them; the mirror has only the stand
  {const pole=put('stand'),coat=put('uniform');never.push(coat);const y0=coat.rotation.y;let a=0,w=0,b=0,u=0,last=0,px=0,pz=0
    spot('stand',(t,k,cam)=>{const dt=Math.min(.05,Math.max(0,t-last));last=t;if(cam&&dt){const d=Math.hypot(cam.position.x-TOYS.stand[0],cam.position.z-TOYS.stand[1]),s=Math.min(3,Math.hypot(cam.position.x-px,cam.position.z-pz)/dt),air=s*Math.max(0,1-d/1.3);px=cam.position.x;pz=cam.position.z;w+=(air*.9*Math.sin(t*2.1)+k*7)*dt;u+=(air*1.1*Math.cos(t*1.3)+k*4)*dt}
      w+=(-9.81/.62*Math.sin(a)-w*1.1)*dt;a+=w*dt;u+=(-7*b-u*1.3)*dt;b+=u*dt;coat.rotation.set(a*.6,y0+b*.5,a,'YXZ');pole.rotation.z=a*-.015},.62)}
  // ---- an upright cabinet
  {const [x,z]=TOYS.blocks,game=blocks(still),g=new T.PlaneGeometry(.452,.392,14,12),a=g.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,.016*(1-(a.getX(i)/.226)**2*.6-(a.getY(i)/.196)**2*.4))
    g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshPhysicalMaterial({color:0x05040a,roughness:.09,emissive:0xffffff,emissiveMap:game.map,emissiveIntensity:1.5}));m.name='方塊的螢幕';cabinet=stand(m,game,s=>sound(s),{size:[.48,.50],off:new T.Vector3(-.05,-.095,0),lean:.20});m.rotation.set(-.21,-Math.PI/2,0,'YXZ');m.position.set(x-.050+.054*Math.cos(.21),1.145-.054*Math.sin(.21)*-1*-1,z);scene.add(m);// stick and buttons: the ones in the model stand still, so they go, and these are moved by whoever plays
    const inn=(a,k)=>{const X=x-a.getX(k),Y=a.getY(k),Z=a.getZ(k)-z;return X>.12&&X<.31&&Y>.868&&Y<1.0&&(Z>-.158&&Z<-.102||Z>.036&&Z<.174)}
    scene.traverse(o=>{if(!o.isMesh||!/^static/.test(o.name)||!o.geometry.index||o.isInstancedMesh)return;const g=o.geometry,a=g.attributes.position,i=g.index,keep=[];for(let q=0;q<i.count;q+=3){const f=[i.getX(q),i.getX(q+1),i.getX(q+2)];if(!f.every(k=>inn(a,k)))keep.push(...f)}if(keep.length<i.count)g.setIndex(keep)})
    const desk=new T.Group();desk.position.set(x-.215,.876,z);desk.rotation.set(.41,-Math.PI/2,0,'YXZ');scene.add(desk);const mat=(c,r=.25,metal=0)=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:metal,clearcoat:metal?0:.7,clearcoatRoughness:.15}),add=(g,m,px,py,to=desk)=>{const q=new T.Mesh(g,m);q.position.set(px,py,0);q.castShadow=q.receiveShadow=true;q.userData.loose=true;to.add(q);return q}
    add(new T.CylinderGeometry(.021,.024,.005,32),mat('#17151f',.7),-.13,.0045);const boot=add(new T.SphereGeometry(.0135,24,12,0,7,0,1.4),mat('#17151f',.8),-.13,.001),stick=new T.Group();stick.position.set(-.13,.004,0);desk.add(stick);add(new T.CylinderGeometry(.0042,.0042,.062,16),mat('#d8dade',.18,1),0,.032,stick);add(new T.SphereGeometry(.0175,28,20),mat('#e03050'),0,.070,stick)
    const caps=[['#f0c230',.06],['#3a9ae0',.105],['#f4f4f6',.15]].map(([c,q])=>{add(new T.CylinderGeometry(.0165,.0180,.005,30),mat('#17151f',.5),q,.0045);const b=add(new T.CylinderGeometry(.0122,.0128,.011,30),mat(c),q,.0095);b.scale.y=1;return b});let sx=0,sy=0,vx=0,vy=0,was=0,knock=0,fell=0;const deep=[0,0,0],go=[0,0,0];
    cabinet.parts={stick,caps}
    spot('blocks',(t,k,cam)=>{if(!cabinet.on)game.tick(t,k>.05);const h=game.hand(t),dt=Math.min(.05,Math.max(0,t-was)),n=Math.max(1,Math.ceil(dt/.004)),d=dt/n;was=t
      // a stick on a spring: thrown against its gate, and let go it swings past the middle before it stands. The buttons are pushed down to the ring
      for(let i=0;i<n;i++){const kx=h.x?5200:2600,ky=h.y?5200:2600,cx=h.x?95:19,cy=h.y?95:19;vx+=((h.x-sx)*kx-vx*cx)*d;vy+=((h.y-sy)*ky-vy*cy)*d;sx+=vx*d;sy+=vy*d;for(let j=0;j<3;j++){const w=h.b===j?1:0;go[j]+=((w-deep[j])*(w?9000:4200)-go[j]*(w?150:62))*d;deep[j]=Math.min(1,deep[j]+go[j]*d)}}
      if(still){sx=h.x;sy=h.y;vx=vy=0}
      stick.rotation.set(-sy*.40,0,-sx*.40);boot.rotation.copy(stick.rotation);caps.forEach((b,i)=>{b.position.y=.0105-.0072*deep[i]})
      // a piece that is slammed down goes through the wood
      if(h.b===1&&!fell)knock=1;fell=h.b===1;knock*=Math.exp(-13*dt);cabinet.knock=still?0:.0035*knock*Math.cos(knock*9)},.6).touched=()=>cabinet.take()}
  // ---- time, in sand. It runs out, and stays so until a hand turns it over
  {const [x,z]=TOYS.glass,q=put('glass'),inner=[[-.216,.026],[-.206,.056],[-.180,.0670],[-.148,.0685],[-.100,.0605],[-.045,.0365],[-.012,.0105],[0,.0032]],R=y=>{y=-Math.abs(y);for(let i=1;i<inner.length;i++)if(y<=inner[i][0]){const [a,b]=inner[i-1],[c,d]=inner[i];return b+(d-b)*Math.max(0,(y-a)/(c-a))}return .0032}
    const mat=new T.MeshStandardMaterial({color:'#e9b7cf',roughness:.95}),up=new T.Mesh(new T.BufferGeometry(),mat),low=new T.Mesh(new T.BufferGeometry(),mat),thread=new T.Mesh(new T.CylinderGeometry(.0014,.0018,1,6),mat),turn=new T.Group();for(const m of [up,low,thread]){m.castShadow=true;m.userData.loose=true;turn.add(m)}turn.position.copy(q.position);scene.add(turn)
    const lathe=(pts,m)=>{m.geometry.dispose();m.geometry=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),26)}
    const fill=f=>{ // share still above
      const h=.004+.150*Math.cbrt(f)*(.55+.45*f),dip=Math.min(h*.5,.028*Math.min(1,f*4)),P=[[0,.002]];for(let i=0;i<=8;i++){const y=.002+h*i/8;P.push([R(y)-.002,y])}P.push([R(h)*.5,h-dip*.55],[0,h-dip]);up.visible=f>.004;if(up.visible)lathe(P,up)
      const g=1-f,hh=.006+.125*Math.sqrt(g),top=Math.min(.055,.09*g+.004),Q=[[0,-.216]];for(let i=0;i<=7;i++){const y=-.216+hh*i/7;Q.push([Math.max(.002,R(Math.min(y,-.02))-.002),y])}Q.push([R(-.216+hh)*.5,-.216+hh+top*.6],[0,-.216+hh+top]);low.visible=g>.004;if(low.visible)lathe(Q,low);const e=-.216+hh+top;thread.visible=f>.004&&f<.999;thread.scale.y=-e;thread.position.y=e/2}
    const RUN=48;let start=0,flip=-9,sum=0,beat=-1;fill(1);const me=spot('glass',(t,k)=>{if(me.kick!==sum&&me.kick>-9){sum=me.kick;const left=Math.max(0,1-(t-start)/RUN);flip=t;start=t+.9-RUN*left}
      const a=Math.min(1,(t-flip)/.9),e=a*a*(3-2*a);turn.rotation.z=q.rotation.z=flip>-9&&a<1?(e-1)*Math.PI:0;q.position.y=turn.position.y=.26+.13*Math.sin(Math.min(1,a)*Math.PI);const b=Math.floor(t*6);if(b!==beat){beat=b;fill(still?.6:Math.min(1,Math.max(0,1-(t-start)/RUN)))}},.34)}
  // ---- one modem and one telephone on one line: it is either or
  {const [x,z]=TOYS.modemR,leds=[],g=new T.Group();g.position.set(x,.424,z);g.rotation.y=-.95+.1;for(let i=0;i<7;i++){const m=new T.Mesh(new T.CircleGeometry(.0024,10),new T.MeshBasicMaterial());m.position.set(-.0615+i*.01217,.0232,.0682);m.userData.loose=true;leds.push(m);g.add(m)}scene.add(g)
    spot('modemR',(t,k)=>leds.forEach((m,i)=>{const n=Math.floor(t*(i+2)*.8),on=i<1||i===3||((n*37+i*11)%5)>1||k>.05;m.material.color.setRGB(on?.4:.03,on?2.6:.12,on?.6:.05)}),.3)
    const a=[FURNITURE.night[0]+.10,.53,FURNITURE.night[1]-.08],b=[x,.44,z],path=new T.CatmullRomCurve3([[a[0],a[1],a[2]],[-2.42,.75,a[2]+.27],[-2.55,2.5,a[2]+.27],[-1.5,3.40,a[2]-.1],[0,3.12,(a[2]+b[2])/2],[1.5,3.40,b[2]-.1],[2.52,2.5,b[2]-.25],[2.50,.9,b[2]-.25],[b[0]+.06,b[1]+.02,b[2]-.09]].map(q=>new T.Vector3(...q))),N=mobile?1100:1500,pts=[],F=path.computeFrenetFrames(N,false),at=path.getSpacedPoints(N)
    for(let i=0;i<=N;i++){const w=i*.72,k=.017*Math.min(1,i/40,(N-i)/40);pts.push(at[i].clone().addScaledVector(F.normals[i],Math.cos(w)*k).addScaledVector(F.binormals[i],Math.sin(w)*k))}
    const cord=new T.TubeGeometry(new T.CatmullRomCurve3(pts),N,.0042,5),cc=new Float32Array(cord.attributes.position.count*3),A0=new T.Color('#8fd0ff'),B0=new T.Color('#2f55e8'),q0=new T.Color();for(let i=0;i<cc.length/3;i++)q0.copy(A0).lerp(B0,T.MathUtils.smoothstep(cord.attributes.position.getX(i),-1.2,1.2)).toArray(cc,i*3);cord.setAttribute('color',new T.BufferAttribute(cc,3));const m=new T.Mesh(cord,new T.MeshStandardMaterial({vertexColors:true,roughness:.34}));m.name='電話線';m.castShadow=true;scene.add(m)
    const n=8,pulse=new T.InstancedMesh(new T.SphereGeometry(.017,10,8),new T.MeshBasicMaterial(),n);pulse.frustumCulled=false;pulse.name='線上的訊號';for(let i=0;i<n;i++)pulse.setColorAt(i,q0.set(i%2?'#eaf6ff':'#4fdcff').multiplyScalar(1.6));scene.add(pulse)
    live.push({x:0,z:-99,y:0,r:.01,kick:-9,f(t){for(let i=0;i<n;i++){const u=(t*.16+Math.floor(i/2)*.25+(i%2)*.06)%1;o.position.copy(path.getPointAt(i%2?1-u:u));o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();pulse.setMatrixAt(i,o.matrix)}pulse.instanceMatrix.needsUpdate=true}})}
  {const grip=put('stick/grip');spot('stick',(t,k)=>{const d=[[0,0],[.20,0],[0,0],[0,.20],[-.20,0],[0,-.20],[0,0],[.16,.16]][Math.floor(t*1.1)%8],e=still?0:.18;grip.rotation.x+=(d[0]+k*.3*Math.sin(t*30)-grip.rotation.x)*(e||1)*(still?0:1);grip.rotation.z+=(d[1]-grip.rotation.z)*e})}
  spot('folder',()=>{})
  // ---- ninety-nine per cent, behind acrylic
  {const [x,z,d,l,h]=LONG.bar,N=16,fill=new T.InstancedMesh(new T.BoxGeometry(.012,h-.075,(l*2-.12)/N-.016),new T.MeshBasicMaterial({color:0xffffff}),N),c=new T.Color();fill.name='進度條';for(let i=0;i<N;i++){o.position.set(x+.05,h/2,z-l+.06+(i+.5)*(l*2-.12)/N);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();fill.setMatrixAt(i,o.matrix);fill.setColorAt(i,c)}fill.frustumCulled=false;scene.add(fill)
    live.push({x,z,y:.2,r:.4,kick:-9,f(t,k){const u=((t*.045)%1)*1.5*N;for(let i=0;i<N;i++){const on=i===N-1?0:Math.min(1,Math.max(0,u-i));fill.setColorAt(i,c.setRGB(.05+.55*on,.06+.95*on,.10+2.6*on))}fill.instanceColor.needsUpdate=true}})}
  // ==== loose ================================================================================
  const solids=[],box=(x,z,a,b,h,y=0)=>solids.push([x-a,y,z-b,x+a,h,z+b]),F=FURNITURE
  box(F.bed[0],F.bed[1],F.bed[2],F.bed[3]+.02,.4597);box(F.night[0],F.night[1],F.night[2],F.night[3],F.night[4]);box(F.air[0],F.air[1],.38,.38,.42);box(F.desk[0],F.desk[1],F.desk[2],F.desk[3],.74);box(F.dresser[0],F.dresser[1],F.dresser[2],F.dresser[3],F.dresser[4]);box(F.case[0],F.case[1],F.case[2]*.8,F.case[3],.2);box(F.old[0],F.old[1],F.old[2],F.old[3],.47);box(F.table[0],F.table[1],F.table[2]*.9,F.table[3],.74)
  for(const [x,z] of F.chairs)box(x,z,.17,.17,.45);for(const n of ['at','mail','modemR','buddy','stand','folder','stick','blocks','bell','egg','discs','glass'])box(TOYS[n][0],TOYS[n][1],TOYS[n][2]*.92,TOYS[n][2]*.92,TOYS[n][3]);box(TOYS.works[0],TOYS.works[1],.24,.24,.7);box(F.last[0],F.last[1],.15,.15,1.5);box(LONG.bar[0],LONG.bar[1],LONG.bar[2],LONG.bar[3],LONG.bar[4]);box(LONG.meter[0],LONG.meter[1],.09,LONG.meter[3],1.1);box(BUST.x,BUST.z,.34,.34,1.3);box(MIRROR.x,MIRROR.z,.14,.42,1.7)
  const bodies=new Bodies(solids),grab=[],loose=(mesh,shape,of,opt={},drop=0)=>{const g=new T.Group();mesh.position.set(0,-drop,0);mesh.rotation.set(0,0,0);mesh.quaternion.identity();g.add(mesh);g.traverse(m=>{m.userData.loose=true});g.name='散落的東西';scene.add(g);const b=bodies.add(g,shape,of,opt);grab.push(b);return b}
  const copy=n=>{used.add(n);const q=take(n).clone();return q}
  LOOSE.cones.forEach(([x,z],i)=>loose(copy('cone'),{drum:[.150,.040,.226]},'vinyl',{at:[x,.228,z],turn:[0,i,0],hollow:.16},.226))
  const face=loose(copy('smile'),{ball:.24},'vinyl',{at:[LOOSE.smile[0],.25,LOOSE.smile[1]],turn:[-.15,1.0,.12],kg:.09,hollow:.1});face.spring=.78
  // five stand in file out of the corner, covers to the room, like dominoes; two were left lying
  {const [x,z]=LOOSE.boxes,c=Math.SQRT1_2;for(let i=0;i<7;i++){const up=i<5,d=i*.115,e=(i%2?.035:-.035);loose(copy('box'+i),{box:[.1,.1225,.023]},'card',up?{at:[x-.06+(d+e)*c,.1235,z+.18-(d-e)*c],turn:[0,2.356+[.04,-.05,.03,-.02,.06][i],0],hollow:.35}:{at:[x+[.62,.68][i-5],[.024,.071][i-5],z+[.24,.22][i-5]],turn:[-Math.PI/2,[2.7,2.3][i-5],0],hollow:.35})}}
  {const [x,z]=TOYS.discs;for(let i=0;i<6;i++){const a=i*1.05+.4,d=.17+.05*(i%3);loose(copy('disc'+i),{box:[.045,.0017,.047]},'abs',{at:[x+d*Math.cos(a),.004+.004*i,z+d*Math.sin(a)],turn:[0,a*2.3,0]})}
    for(let i=0;i<4;i++){const a=i*1.57+1,d=.26+.05*(i%2);loose(copy('cd'+i),{drum:[.06,.06,.0009]},'acrylic',{at:[x+d*Math.cos(a),.003,z+d*Math.sin(a)],turn:[i%2?0:Math.PI,a,0]})}}
  const [bx,bz]=LOOSE.bin;loose(copy('bin'),{drum:[.112,.142,.15],open:true},'steel',{at:[bx,.151,bz],kg:.55})
  for(let i=0;i<7;i++){const a=i*2.1,d=i<4?.045:.30+.06*(i%3);loose(copy('wad'+i),{ball:.031},'crease',{at:[bx+d*Math.cos(a)*(i<4?1:-Math.abs(Math.cos(a))/Math.max(.1,Math.abs(Math.cos(a)))*Math.sign(Math.cos(a))),i<4?.06+i*.06:.035,bz+d*Math.sin(a)],turn:[i,i*2,i*3],kg:.005})}
  const items=collection(scene,set.goods.see,still,s=>sound(s))
  // a coin, a turn, an egg
  const eggs=[0,1,2].map(i=>{const b=loose(copy('capsule'+i),{ball:.0285},'candy',{at:[TOYS.egg[0]+.30+.09*i,.03,TOYS.egg[1]-.12-.07*i],turn:[i*2,i,0],kg:.02});b.spring=.5;return b});let next=0
  const machine=spot('egg',()=>{},.42);let coin=-9
  // where each lies: a soft dark patch, tighter the closer to the floor
  // The bundle touches the tabletop at the folded rim and the spread cut ends.
  const contacts=[[.097,.176,.12,.065,.95],[-.025,-.172,.14,.085,1],[-.014,-.144,.10,.15,.55]]
  const spots=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;varying float k;void main(){q=uv*2.-1.;k=instanceMatrix[3].w;mat4 m=instanceMatrix;k=length(m[1].xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4((m*vec4(position.x,0.,position.z,1.)).xyz,1.);}',fragmentShader:'varying vec2 q;varying float k;void main(){float d=length(q);gl_FragColor=vec4(.03,.02,.07,k*.62*pow(max(0.,1.-d),1.6));}'}),grab.length+contacts.length);spots.name='散落的東西的影子';spots.frustumCulled=false;spots.renderOrder=1;spots.userData.loose=true;scene.add(spots)
  contacts.forEach(([x,z,w,d,k],i)=>{
    o.position.set(F.table[0]+x,.7406,F.table[1]+z);o.rotation.set(0,.30,0)
    o.scale.set(w,k,d);o.updateMatrix();spots.setMatrixAt(grab.length+i,o.matrix)
  })
  const patch=()=>{grab.forEach((b,i)=>{const s=b.shape,w=s.ball?s.ball*1.5:s.drum?s.drum[0]*2.5:Math.max(s.box[0],s.box[2])*2.7,low=Math.max(0,b.p.y-(s.ball||(s.drum?s.drum[2]:Math.min(...s.box))));o.position.set(b.p.x,.006+i*.00003,b.p.z);o.rotation.set(0,Math.atan2(2*(b.q.w*b.q.y+b.q.x*b.q.z),1-2*(b.q.y**2+b.q.x**2)),0);o.scale.set(w*(1+low),Math.max(.001,Math.min(1,1-low*2.4)),w*(1+low));o.updateMatrix();spots.setMatrixAt(i,o.matrix)});spots.instanceMatrix.needsUpdate=true}
  for(let i=0;i<300;i++)bodies.step();for(const b of grab){b.asleep=true;b.v.set(0,0,0);b.w.set(0,0,0);b.rest=1;b.hit=0;bodies.show(b)}patch()
  if(import.meta.env.DEV)window.webcoreBodies=bodies
  const cat=dog(scene,p,set.goods.take('dog'),still)
  for(const n of all.keys())if(!used.has(n)&&!/^(violet1|ivy1|chunk|bell)/.test(n))console.warn('left out:',n)
  for(const m of only){m.visible=false;m.traverse(q=>{q.castShadow=false})}
  let rung=0,now=0,then=0,sound=()=>{},quiet=0,eye=null;const eggAt=new T.Vector3()
  bodies.noise=(b,speed)=>{if(speed>.7&&b.p.z<4&&now>rung){rung=now+.12;touch(b.p.x,b.p.y,b.p.z)}if(now<quiet||speed<.45)return;quiet=now+.045;const d=eye?b.p.distanceTo(eye.position):9;if(d<6)sound('knock',Math.min(1,speed/3.5)*Math.max(.12,1-d/6),b.of,b.r,b.p)}
  return {only,never,bodies,items,cabinet,set sound(f){sound=f},
    set called(f){called=f},
    hit(ray,hover){if(cabinet.on){if(!hover)cabinet.leave();return null}let best=null,d=3.6;const far=(c,r0,q)=>{S.set(c,r0);const w=ray.ray.intersectSphere(S,v);if(!w)return;const e=w.distanceTo(ray.ray.origin);if(e<d){d=e;best=q}}
      for(const b of grab)far(b.p,Math.max(.055,b.r*.92),b);for(const q of [...live,cat,head])far(v.set(q.x,q.y??q.h*.5,q.z).clone(),q.r??q.h*.45,q)
      if(best&&!hover){if(best.pts||best.shape)bodies.throwUp(best,eye);else{best.kick=now;if(best===pal)called();else best.touched?.();if(best===machine&&now-coin>.7){coin=now;const b=eggs[next++%3],[x,z]=TOYS.egg;b.p.set(x+.20*Math.sin(1.2),.115,z+.20*Math.cos(1.2));b.v.set(.75*Math.sin(1.2),.1,.75*Math.cos(1.2));b.w.set(6,0,-5);bodies.wake(b)}}}
      return best?cabinet.on?{tone:'key',message:cabinet.tip}:{tone:best.shape||best===pal&&!hover?null:'key'}:null},
    tick(time,cam,transit){now=time;eye=cam;cabinet.tick(time,cam,transit);items.tick(time,cam,transit);const t=still?0:time,dt=Math.max(0,Math.min(.05,time-then));then=time
      for(const q of live){const a=time-q.kick;q.f(t,a<.8?Math.exp(-a*5)*(1-a/.8):0,cam)}
      bodies.run(dt,cam,!transit);if(bodies.list.some(b=>!b.asleep))patch();if(!transit)cat.walk(time,cam)}
  }
}
