import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {surfaceNormal,random} from './plan.js'
import {WIDTH,HEIGHT,BACK,FRONT,LONG,FURNITURE} from './webcorePlan.js'
import {page,pageMaterial,frame,openAtlas,SOIL,touch} from './webcorePage.js'
import {voxelize} from './webcoreVoxel.js'
import {light,blocks,relight,walker} from './webcoreLight.js'
import {turns,breath} from './webcoreTurns.js'
import {popups} from './webcorePopups.js'
import {reader} from './webcoreReader.js'
import {bells} from './webcoreBell.js'
import {mirror} from './webcoreMirror.js'
import {chrome} from './webcoreChrome.js'
import {bedroom,plush} from './webcoreBedroom.js'
import {live} from './webcoreLive.js'
import {y2k,place,SCREENS,GAMES} from './webcoreY2K.js'
import {openDesk,closeDesk} from './webcorePixel.js'
import {stacks} from './webcoreStacks.js'
import {skylights} from './webcoreSky.js'
import {cascade} from './webcoreDoor.js'
import {bust} from './webcoreBust.js'
import {neon} from './webcoreNeon.js'
import {walls} from './webcoreLife.js'
import {things,toys} from './webcoreToys.js'
import {arcade} from './webcoreArcade.js'
import {walls as hang,desktop} from './webcoreWalls.js'
import {talk} from './webcoreTalk.js'
import {pack} from './webcoreCards.js'
import {garden} from './webcoreGarden.js'
import {courtCard} from './webcoreCard.js'
import {entry} from './webcoreEntry.js'
import {openViolets,violets,hers} from './webcoreViolets.js'
import {colour} from './webcoreTint.js'

// 網核. Electronic things move in steps, only the chrome flows.
// Measurements: webcorePlan.js. Pictures: webcorePage.js. Pop-ups: webcorePopups.js
const HW=WIDTH/2
// too thin, too far or only there in the mirror: these stop no light
const NOT=new Set(['地面倒影','草','短草','computer','phone-base','phone-hand','雲','電話線','線上的訊號','飛過去的紫羅蘭','滑出來的掃描線','彈出的視窗','回去的水珠','水珠的影子','展臺的影子','機械狗','壁紙','霓虹底板','霓虹 OPEN','霓虹 EXIT','紫羅蘭','紫羅蘭葉','藤蔓','常春藤','葉','滑鼠','掠過的雲絮','跟著飛的鳥','花地毯的毛','兔子的毛','鉻的水窪','水管'])
export async function webcore(scene,p,mobile,renderer){
  let rabbit=null,nap=null
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=random(41),atlas=await openAtlas(),[set,goods,film]=await Promise.all([things(scene,mobile),y2k(),live(renderer,p,{mobile,still,base:import.meta.env.BASE_URL})]),before=new Set(scene.children);blocks(null);page.atlas.value=film.texture;set.goods=goods;place(scene,goods)
  await openDesk(import.meta.env.BASE_URL);await openViolets(import.meta.env.BASE_URL);page.still.value=still?1:0;page.paper.value=await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'webcore/paper.png').then(x=>Object.assign(x,{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.NearestFilter,anisotropy:8,needsUpdate:true}));page.oakMap.value=set.make.pics.wood;page.oakNr.value=set.make.pics.wood_nr
  scene.add(sheet(p));const below=reflection(scene,p,mobile);set.all.get('rabbit').traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)rabbit=o});if(rabbit)nap=plush(rabbit,mobile)
  // one game is on her computer, the other on the telephone everybody played it on
  await breath();const monitors=SCREENS,green=await garden(scene,p,mobile,still,set)
  await breath();const bars=levels(scene),pipe=pipes(scene,rnd,mobile),metal=await chrome(scene,p,mobile,below)
  await breath();const head=bust(scene,metal,goods,still),mice=swarm(scene,set),globe=wire(scene),signs=neon(scene,still)
  await breath();skylights(scene,p);const door=cascade(scene,p,still),heap=stacks(scene,still),pop=popups(scene,p,still,true),read=reader(scene,p,pop,monitors,still),games=arcade(scene,GAMES,still),screen=desktop(scene,monitors[0]),bell=bells(scene,still,set);await breath();const toy=toys(scene,p,still,set,mobile,head);games.spill=heap.spill;let heard=()=>{};const hung=hang(scene,s=>heard(s)),loose=pack(scene,p,still),chat=talk(scene,heap.moving,s=>heard(s)),at=()=>toy.cabinet.on?toy.cabinet:[...hung.all,...chat.all].find(s=>s.on);{const a=games.all.find(a=>a.s.page==='g-cards');a.game.out=()=>loose.go(a.m,a.game);a.game.again=()=>loose.clear()};toy.called=()=>{bell.call(6.14);heap.chat()};await breath();const home=bedroom(scene,still,set,mobile);await breath();const hall=entry(p);const court=await courtCard(scene,still);await breath();walls(scene);mirror(scene,toy,p.mobile??matchMedia('(pointer:coarse)').matches);const been=new T.Vector3(),pace=new T.Vector3(),trod=new T.Vector3(0,0,99)
  let born=null,beat=-1,then=0,solid=false,clock=0,sun=null,shades=0;turns.reset();const walk=walker()
  {const g=scene.getObjectByName('網頁');g.onBeforeRender=r=>{if(solid&&light.q.value&&!r.getRenderTarget()?.isWebGLCubeRenderTarget&&turns.mine('光'))walk.run(r)}}
  // everything takes the same light; what came over the wire is made of pixels
  const VIRTUAL=new Set()
  scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())relight(m,{pixel:m.userData.pixel??0,meets:/^(水管|線框地球|飛過去)/.test(o.name),open:!m.userData.useAtlas})})
  scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())colour(m)})
  const skip=o=>o.isReflector||o.userData.loose||o.isPoints||o.isLine||o.material.userData?.useAtlas||o.material.transparent||o.material.isShaderMaterial||NOT.has(o.name)||before.has(o)
  // what stands in the way of the moving light: worked out when the room is baked, only looked up here
  const build=()=>{if(import.meta.env.DEV&&new URLSearchParams(location.search).has('voxels')){const v=voxelize(scene.children.filter(o=>!before.has(o)&&!NOT.has(o.name)),skip);blocks(v.occ);window.webcoreVoxels=v}else fetch(import.meta.env.BASE_URL+'webcore/blocks.bin').then(r=>r.arrayBuffer()).then(b=>{const q=new Uint8Array(b),occ=new Uint8Array(q.length*8);for(let i=0;i<occ.length;i++)if(q[i>>3]>>(i&7)&1)occ[i]=255;blocks(occ)})
    const b=new T.Box3();for(const o of scene.children)if(o.visible&&!before.has(o)&&!o.isLight&&!o.isCamera&&(!o.userData.loose||o.name==='看得穿的東西')){b.setFromObject(o);if(!b.isEmpty()&&(b.min.z>4||b.max.x<-2.75||['草','短草','常春藤','葉','藤蔓','紫羅蘭','紫羅蘭葉','滑鼠','balcony','牆磚','灰泥的斷面','散落的東西的影子','燈串的燈'].includes(o.name)))unseen.push(o)}if(import.meta.env.DEV)window.webcoreLight=light}
  const lampAt=(i,x,y,z,r,c,k)=>{light.lamp.value[i].set(x,y,z,r);light.hue.value[i].set(c[0]*k,c[1]*k,c[2]*k)}
  const moving=time=>{const s=still?0:time
    const u=s*.42;lampAt(0,1.75*Math.cos(u*.9),2.5+.4*Math.sin(u*2.1),-2.6+2.3*Math.sin(u*.63),4,[.12,.35,1],1.5)
    const w=pop.newest?.();if(w)lampAt(1,...w.at,3.2,w.hue,w.k);else lampAt(1,0,-9,0,1,[0,0,0],0)}
  const step=(time,cam,transit)=>{
    if(!transit)born??=time
    turns.next();turns.every('光',mobile?1/6:1/11);turns.every('影子',mobile?1/8:1/13)
    // the sun's shadows step like everything else in here
    sun??=scene.children.find(o=>o.isDirectionalLight);if(sun){sun.shadow.autoUpdate=false;if(transit||turns.mine('影子')||shades<3){shades++;sun.shadow.needsUpdate=true}}
    page.t.value=still?Math.floor(time)*.2:time;page.eye.value.copy(cam.position);film.tick(time,cam,pop.open.flatMap(q=>q.pages.slice(0,q.shown)))
    // steps ring on a floor that is not there
    if(!transit&&!still&&Math.hypot(cam.position.x-trod.x,cam.position.z-trod.z)>.72){if(trod.z<90)touch(cam.position.x,0,cam.position.z);trod.copy(cam.position)}
    const dt=time-then;if(dt>0){pace.copy(cam.position).sub(been).divideScalar(dt);if(pace.length()>9)pace.set(0,0,0);page.travel.value.lerp(pace.multiplyScalar(1/90),Math.min(1,dt*9));then=time;been.copy(cam.position)}
    const age=born===null?0:time-born,b=Math.floor(time*12)
    if(b!==beat){beat=b;const s=(still?0:b/12);bars(s);mice(s)}pipe(time,still)
    metal(still?0:time,cam);globe.rotation.y=time*(still?.1:.5)
    hall.tick(time,cam,transit);court(hall.blue,time,transit);
    screen.tick();pop.tick(time,cam,transit);heap.tick(time,cam,transit,hall.blue);door.tick(time,cam,transit);read.tick(time,cam);games.tick(time,cam);hung.tick(time,cam,transit);chat.tick(time,cam,transit);loose.tick(time);bell.tick(time,cam,transit);toy.tick(time,cam,transit);home(time,cam);nap?.userData.thin(cam,2.6,4.5);green(time,cam);head.tick(time,cam);signs(time);clock=time;moving(time)
    if(!solid){solid=true;build()}
  }
  step.popups=pop;step.reader=read;step.gear={speaks:true,anchors:{tv:new T.Vector3(FURNITURE.desk[0],1.1,FURNITURE.desk[1])},lock:door.lock,get held(){return games.on||!!at()||toy.items.held},holds:()=>games.on||!!at()||toy.items.held,inspect:toy.items,toys:toy,drop(){if(toy.items.held)return toy.items.drop();{const s=at();if(s){s.leave();return {tone:'key'}}}if(!games.on)return null;games.leave();return {tone:'key'}},before:door.before,get play(){return at()||(toy.items.play||games)},get cabinet(){return at()||toy.cabinet},hung,loose,chat,heaps:heap,set sound(f){heap.sound=door.sound=hall.sound=f;games.sound=f;heard=f;loose.sound=f;bell.sound=f;toy.sound=f},hit(ray,hover){
    if(at()){if(!hover)at().leave();return null}
    if(!games.on){const item=toy.items.hit(ray,hover);if(item)return item}
    const w=door.hit(ray,hover);if(w)return w
    if(!games.on){const s=chat.pick(ray)||hung.pick(ray);if(s){if(!hover)s.take();return {tone:'key',message:hover?undefined:s.tip}}}
    const g=games.pick(ray);if(g){if(hover)return {tone:'key'};const r=games.take(g);if(r)return r}
    if(games.on&&!hover){games.leave();return {tone:'key'}}
    return bell.hit(ray,hover)||toy.hit(ray,hover)||heap.hit(ray,hover)||read.hit(ray,hover)}}
  step.door=door;step.gear.hall=hall;step.dispose=()=>{if(import.meta.env.DEV)delete window.webcoreBodies;door.dispose();chat.dispose();loose.dispose();screen.dispose();violets.map?.dispose();hers.map?.dispose();hall.dispose();closeDesk();walk.dispose();film.dispose();light.occ.value?.dispose();pop.reset();atlas.dispose();atlas.image.close?.()}
  // the pictures go to the graphics card one by one, and not all at once with the first look
  {const seen=new Set();scene.traverse(o=>{for(const m of [o.material||[]].flat())for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture&&!v.isDataTexture&&v.image)seen.add(v)});for(const v of seen){renderer.initTexture(v);await breath()}}
  return step
}
// the page itself: faces the plan marked with .web, lit by the bake
function sheet(p){
  const pos=[],nor=[],uv=[],cell=[],info=[],rect=[],idx=[]
  const along={L:v=>BACK-v[2],R:v=>v[2]-FRONT,F:v=>v[0]+HW,B:v=>HW-v[0],top:v=>v[0],floor:v=>v[0]}
  for(const f of p.faces){
    if(!f.web)continue
    const {wall,u,v,w,h,id,seed=0,bar}=f.web,k=pos.length/3,n=surfaceNormal(f.p),[x,y,cw,ch]=f.chart,flat=wall==='top'||wall==='floor'
    const mid=(f.p[0][2]+f.p[2][2])/2
    f.p.forEach((c,j)=>{
      pos.push(...c);nor.push(...n);uv.push((x+(j===1||j===2?cw:0))/p.atlasWidth,(y+(j>1?ch:0))/p.atlasHeight)
      cell.push(along[wall](c)-u,(flat?c[2]:c[1])-v,w,h);info.push(id,seed,.25,100+mid);rect.push(...(f.web.page?frame(f.web.page):[0,0,0,0]))
    })
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  for(const [name,a,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['cell',cell,4],['info',info,4],['rect',rect,4]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  g.setIndex(idx)
  const m=new T.Mesh(g,pageMaterial({baked:true}));m.name='網頁';m.receiveShadow=true;return m
}
// a wet-looking floor at the resolution of its day
// what the floor cannot show: her own room stands on wood, and leaves are too small for these pixels
const unseen=[]
function reflection(scene,p,mobile){
  unseen.length=0
  const f=new Reflector(new T.PlaneGeometry(WIDTH,BACK-FRONT),{textureWidth:mobile?320:880,textureHeight:mobile?320:496,clipBias:.002,multisample:0,shader:{
    uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null}},
    vertexShader:'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:SOIL+'uniform sampler2D tDiffuse;varying vec4 q;varying vec3 w;void main(){vec3 v=normalize(cameraPosition-w);gl_FragColor=vec4(texture2DProj(tDiffuse,q).rgb,(.16+.5*pow(1.-max(v.y,0.),3.))*(1.-soil(w.xz))*(1.-.82*board(w.xz))*(1.-.45*tile(w.xz)));}'}})
  f.material.transparent=true;f.material.depthWrite=false
  {const draw=f.onBeforeRender;let drawn=0,rest=false;f.onBeforeRender=function(...a){if(turns.odd()&&drawn>2)return;
    // from her room the tiles are a strip far off: half as often will do
    if(a[2].position.z>3.4&&(rest=!rest)&&drawn>2)return;drawn++;light.q.value=0;const off=[...unseen,...scene.children.filter(o=>o.name==='鉻的水窪')].filter(o=>o.visible);for(const o of off)o.visible=false;draw.apply(this,a);for(const o of off)o.visible=true;light.q.value=1}}f.name='地面倒影';f.rotation.x=-Math.PI/2;f.position.set(0,.004,(FRONT+BACK)/2);scene.add(f);return f.material.uniforms
}
// numbers straight out of a file: spelled out, one corner after the other
const plain=o=>{const q=(o.isMesh?o:o.children[0]).geometry,g=q.index?q.toNonIndexed():q.clone(),out=new T.BufferGeometry();for(const n of ['position','normal','color']){const a=g.attributes[n];if(!a)continue;const b=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)b.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);out.setAttribute(n,new T.BufferAttribute(b,3))}return out}
// a level meter somebody left on the floor
function levels(scene){
  const [x,z,,l]=LONG.meter,n=24,mesh=new T.InstancedMesh(new T.CylinderGeometry(.027,.027,1,18).translate(0,.5,0),new T.MeshBasicMaterial(),n),o=new T.Object3D(),c=new T.Color();mesh.name='音量柱';mesh.frustumCulled=false;scene.add(mesh)
  for(let i=0;i<n;i++)mesh.setColorAt(i,c.set('#1c3cff').lerp(new T.Color('#9fd8ff'),i/n).multiplyScalar(1.5))
  return s=>{for(let i=0;i<n;i++){o.position.set(x,.058,z+((i+.5)/n*2-1)*l);o.scale.set(1,.05+.93*Math.pow(.5+.5*Math.sin(s*1.9+i*.5)*Math.cos(s*1.1+i*.21),1.6),1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}mesh.instanceMatrix.needsUpdate=true}
}
// The old screensaver, the way everybody remembers it: it never stops. Four pipes grow, turn, and pass each
// other; the far end of each is taken up again behind it. One that has shut itself in starts afresh elsewhere.
function pipes(scene,rnd,mobile){
  const K=mobile?3:4,L=mobile?60:80,N=K*(L+3),CELL=.3,RATE=5.5,m=()=>new T.MeshStandardMaterial({metalness:.35,roughness:.16,emissive:'#16306e',emissiveIntensity:.4})
  const tube=new T.InstancedMesh(new T.CylinderGeometry(.034,.034,1,20,1,true).translate(0,.5,0),m(),N),ball=new T.InstancedMesh(new T.SphereGeometry(.052,20,14),m(),N)
  const o=new T.Object3D(),used=new Set(),D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],col=['#c3d0e4','#4a76ff','#8fc4ff','#2f52ff','#7fd0e8','#d6e2f2'],up=new T.Vector3(0,1,0),d3=new T.Vector3(),c=new T.Color(),NONE=new T.Matrix4().makeScale(0,0,0)
  tube.name=ball.name='水管';for(const q of [tube,ball]){q.castShadow=true;q.receiveShadow=true;q.frustumCulled=false;for(let i=0;i<N;i++){q.setMatrixAt(i,NONE);q.setColorAt(i,c.set('#fff'))}scene.add(q)}
  // along the ceiling, and down the grey wall at the very end
  // and not in front of the cards and meters on the right: a pipe, a card and a meter at once is a flicker for whoever walks by
  const free=r=>r[0]>=-7&&r[0]<=(r[2]<-44?7:3)&&r[1]>=(r[2]<-43?3:9)&&r[1]<=11&&r[2]<=-28&&r[2]>=-47&&!(r[1]<9&&Math.abs(r[0])<7)&&!used.has(r+''),add=(a,b)=>a.map((v,i)=>v+b[i]),room=q=>D.reduce((n,d)=>n+free(add(q,d)),0)
  let next=0;const all=Array.from({length:K},(_,k)=>({k,runs:[],late:k*.23,cells:0,q:null,d:null,slot:0}))
  // where to go: mostly straight on, never into a corner with no way out if there is another way
  const turn=w=>{const ways=D.filter(d=>free(add(w.q,d)));if(!ways.length)return null;const on=w.d&&ways.find(d=>d.every((v,i)=>v===w.d[i]));if(on&&rnd()<.70&&room(add(w.q,on))>0)return on;const good=ways.filter(d=>d!==on&&room(add(w.q,d))>1);const list=good.length?good:ways;return list[Math.floor(rnd()*list.length)]}
  const begin=w=>{for(let i=0;i<80;i++){const q=[Math.round((rnd()-.5)*14),9+Math.floor(rnd()*3),-28-Math.round(rnd()*18)];if(free(q)&&room(q)>2){w.q=q;w.d=null;w.fresh=true;w.colour=col[next++%col.length];used.add(q+'');return true}}return false}
  // one more length of pipe. A joint only where it starts or turns
  const grow=w=>{let d=w.q&&turn(w);if(!d){if(!begin(w))return false;d=turn(w);if(!d)return false}
    const r=add(w.q,d),joint=w.fresh||!w.d||d.some((v,i)=>v!==w.d[i]);w.runs.push({from:w.q,to:r,d,joint,colour:w.colour,slot:w.k*(L+3)+w.slot++%(L+3),fresh:w.fresh});w.fresh=false;used.add(r+'');w.q=r;w.d=d;return true}
  const drop=w=>{const a=w.runs.shift();if(!a)return;used.delete(a.from+'');if(w.runs[0]?.fresh||!w.runs.length)used.delete(a.to+'');tube.setMatrixAt(a.slot,NONE);ball.setMatrixAt(a.slot,NONE)}
  const draw=(a,from,to)=>{o.quaternion.setFromUnitVectors(up,d3.set(...a.d));o.position.set(...a.from.map((v,i)=>(v+a.d[i]*from)*CELL));o.scale.set(1,Math.max(1e-4,(to-from)*CELL),1);o.updateMatrix();tube.setMatrixAt(a.slot,o.matrix)
    if(a.joint&&from===0){const k=Math.min(1,to*4);o.position.set(...a.from.map(v=>v*CELL));o.scale.setScalar(k);o.updateMatrix();ball.setMatrixAt(a.slot,o.matrix)}else ball.setMatrixAt(a.slot,NONE)
    c.set(a.colour);tube.setColorAt(a.slot,c);ball.setColorAt(a.slot,c)}
  let begun=null
  return (time,still)=>{begun??=time-L*.6/RATE;if(still&&begun!==null&&all[0].cells)return   // someone was here before: it is well under way
    for(const w of all){const at=Math.max(0,(time-begun)*RATE*(1-.12*w.k)-w.late),whole=Math.floor(at)+1;if(whole-w.cells>L*2)w.cells=whole-L
      while(w.cells<whole){w.cells++;const last=w.runs.at(-1);if(last)draw(last,0,1);if(!grow(w))break;while(w.runs.length>L){drop(w);if(w.runs[0])draw(w.runs[0],0,1)}draw(w.runs.at(-1),0,.001)}
      const part=at-Math.floor(at);if(w.runs.length)draw(w.runs.at(-1),0,Math.max(.001,part));if(w.runs.length>=L)draw(w.runs[0],Math.min(.999,part),1)}
    for(const q of [tube,ball]){q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true}}
}
// what is sent from one side to the other, leaving a copy of itself at every step
function swarm(scene,set){
  const N=44,mesh=new T.InstancedMesh(plain(set.take('violet1')),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:'#2a3cff',emissiveIntensity:.45,side:T.DoubleSide}),N),o=new T.Object3D();mesh.name='飛過去的紫羅蘭';mesh.castShadow=true;mesh.frustumCulled=false;scene.add(mesh)
  return s=>{for(let i=0;i<N;i++){const u=s*.42-i*.055;o.position.set(1.75*Math.cos(u*.9),2.55+.4*Math.sin(u*2.1),-2.6+2.3*Math.sin(u*.63));o.rotation.set(-.2,Math.sin(u)*.5,u*2.2);o.scale.setScalar(.088*(1-.7*i/N));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}mesh.instanceMatrix.needsUpdate=true}
}
// a globe of bent glass tube with light in it
function wire(scene){
  const R=.5,g=[];for(let i=0;i<8;i++)g.push(new T.TorusGeometry(R,.0075,8,72).rotateY(i/8*Math.PI));for(let i=1;i<8;i++){const w=(i-4)/8*Math.PI;g.push(new T.TorusGeometry(R*Math.cos(w),.0075,8,64).rotateX(Math.PI/2).translate(0,R*Math.sin(w),0))}
  const m=new T.Mesh(mergeGeometries(g),new T.MeshStandardMaterial({color:'#8fc9d6',roughness:.12,emissive:'#2fd8f0',emissiveIntensity:.5}));m.name='線框地球';m.position.set(1.98,2.72,-14.05);scene.add(m);return m
}
