import {redrawable} from './sceneText.js'
import {prepare} from './prepare.js'
import * as T from 'three'
import {day,eye,air as haze} from './lastShader.js'
import {B,CELL,DAY,FIRST,LAST,ASIDE,SPOT,BALL_SIDE,DONE,SEAT,BOARD,STAND,OPEN,SHUT,GOES,PARTS,partAt,hisX as walked,rests,goneBy} from './lastLine.js'
import {hours as light} from './lastHours.js'
import {carriage} from './carriages.js'
import {posters} from './posters.js'
import {FLOOR,AXIS} from './stationPlan.js'
import {bytes,blob,picture as image} from './download.js'

// The end of the line. One wakes up in the car one fell asleep in, by the door one came in by (foyer.js), only it is night
// and there is one other passenger.
// He stands by the next door and looks out. Nothing goes on until one has come up to him: touched, he is drawn out along the
// car, and what has happened to him happens to everything. The length of the car and time change places, and he has turned
// round and goes ahead. From then on whoever walks passes the hours and stays where
// they are. In the first car he gets off by the door he once came in by, drawn out along the seconds it took him, and one
// can only stand and watch. Then length and time change back, slowly and before one's eyes: a train that stands still, the
// platform it all began on, and nobody in it.
const {clamp,lerp,smoothstep,smootherstep,damp}=T.MathUtils,mod=(a,n)=>((a%n)+n)%n
const SEC=s=>s*B,EYE=1.55
// from when on one no longer walks but watches him go; the moment everything stops at in the end, when he has gone and the door
// is still open; and the hour of the day it is then
export const HOURS={off:SEC(SEAT+.5),stop:SEC(BOARD-.15),end:SEC(24.05),swap:SEC(DONE+3.2)}
const DUSK=.225,CAR=7.5*DAY/115.2,ROOM=5.5*DAY/115.2,AHEAD=3.1,hisX=t=>walked(t/B)
// where the shape of the film runs into the shape of the train: the carriage lies along -z, the film along x
const TURN=new T.Matrix3().set(0,0,-1, 0,1,0, 1,0,0)

export async function last(renderer,{mobile=false,station=null,reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches}={}){
  const scene=new T.Scene(),stage=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={platform:{value:null},bounce:{value:-1},me:{value:new T.Vector4()},turn:{value:new T.Vector2(1,0)},him_:{value:new T.Vector4(1,0,0,0)},wave:{value:new T.Vector2()},land:{value:0},held:{value:0},there:{value:null},real:{value:0},lean:{value:0},looks:{value:mobile?0:3},sway:{value:1},gone:{value:0},ends:{value:1},where:{value:0},base:{value:0},ill:{value:1},skies:{value:null},strip:{value:null},hours:{value:null},radii:{value:null},cut:{value:0},days:{value:new T.Vector2(1,0)},shake:{value:0},print:{value:null},cloth:{value:null},skull:{value:null},mist:{value:null},paint:{value:null},folds:{value:null},zero:{value:0},size:{value:new T.Vector2(1,1)},view:{value:new T.Matrix3()},lens:{value:.6},fine:{value:1},frame:{value:0}}
  // the bills and the line are the ones that hang in the waiting car
  const paper=await posters({mobile}),sheets=document.createElement('canvas');sheets.width=mobile?768:1280;sheets.height=sheets.width*4*.354|0
  function reprint(){const g=sheets.getContext('2d'),h=sheets.height/4;[...paper.bills.slice(0,3).map(q=>q.map),paper.line].forEach((t,i)=>g.drawImage(t.image,0,i*h,sheets.width,h))}
  reprint();const print=redrawable(new T.CanvasTexture(sheets),reprint);Object.assign(print,{colorSpace:T.SRGBColorSpace,flipY:false,anisotropy:8,minFilter:T.LinearMipmapLinearFilter});u.print.value=print
  // what the one passenger has on (Tripo, after a painting made for it), and the cloud that stands in for the rest of him
  const solid=(data,w,h,d,format,wrap)=>{const x=new T.Data3DTexture(data,w,h,d);Object.assign(x,{format,minFilter:T.LinearFilter,magFilter:T.LinearFilter,unpackAlignment:1,needsUpdate:true});if(wrap)x.wrapS=x.wrapT=x.wrapR=T.RepeatWrapping;return x}
  const [suit,air,paint,folds,platform]=(await Promise.all([bytes('last/coat.bin'),bytes('last/head.bin'),image('last/coat.webp'),image('last/cloth.webp'),image('last/platform.webp')])).map((x,i)=>i<2?new Uint8Array(x):Object.assign(new T.Texture(x),{generateMipmaps:false,minFilter:T.LinearFilter,needsUpdate:true})),HEAD=32*44*36
  paint.colorSpace=T.SRGBColorSpace
  Object.assign(platform,{colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4})
  const wear={platform,cloth:solid(suit,97,245,56,T.RedFormat),skull:solid(air.subarray(0,HEAD),32,44,36,T.RedFormat),mist:solid(air.slice(HEAD),64,64,64,T.RGBAFormat,true),paint,folds};for(const k in wear)u[k].value=wear[k]
  // The rooms one came through, as they are seen from the middle of the way: what, how far, and whether it is out of doors
  // (tools/last-rooms.mjs). They are large, so there are never more than three of them unpacked: the one in which one is, and
  // the next. The rest wait as they came over the line, and what has been left behind is let go
  const SHAKE={1:.010,2:.012,3:.012,4:.004,5:.002,6:.002,7:.004,8:.0015,9:.004,10:.004},rooms={},small=mobile||renderer.capabilities.maxTextureSize<4096
  const FAR=Float32Array.from({length:4096},(_,i)=>.45*20**(i/4095)),FAR_=Uint16Array.from(FAR,T.DataUtils.toHalfFloat),OPEN=Uint16Array.from({length:256},(_,i)=>T.DataUtils.toHalfFloat(Math.min(1,i/248)))
  const shine=room=>{const l=light(room),x=new T.DataTexture(Uint16Array.from(l.data,T.DataUtils.toHalfFloat),l.width,l.height,T.RGBAFormat,T.HalfFloatType);return Object.assign(x,{wrapS:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter,needsUpdate:true})}
  const breath=()=>new Promise(r=>setTimeout(r)),way=PARTS.filter(p=>p.kind===2);let ended=false
  for(const p of way)rooms[p.room]={part:p,shake:SHAKE[p.room]??.004,state:'away'}
  async function fetched(g){const n='last/room-'+g.part.room;const own=carriage(g.part.room)?.passage;return g.files??=Promise.all(own?own.map(u=>fetch(u).then(r=>r.ok?r.blob():Promise.reject(new Error(u)))):[blob(n+'.webp'),blob(n+'-far.webp')]).catch(e=>{g.files=null;throw e})}
  async function unpack(g){
    if(g.state!=='away')return;g.state='coming'
    try{
      const [a,b]=await fetched(g),k=small?.5:1,size=await createImageBitmap(a),pic=small?await createImageBitmap(size,{resizeWidth:size.width>>1,resizeHeight:size.height>>1,resizeQuality:'high'}):size;if(small)size.close()
      const m=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),w=m.width,h=m.height,c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h}),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(m,0,0);m.close()
      const step=small?2:1,H=h/step,far=new Uint16Array(w*H),rg=new Uint16Array(w*H*2),PART=8
      for(let q=0;q<PART;q++){const y0=H*q/PART|0,y1=H*(q+1)/PART|0,px=x.getImageData(0,y0*step,w,(y1-y0)*step).data
        for(let y=y0;y<y1;y++)for(let i=0;i<w;i++){let n=((y-y0)*step*w+i)*4,d=px[n]<<4|px[n+1]>>4,o=px[n+2];if(small){n+=w*4;d=Math.min(d,px[n]<<4|px[n+1]>>4)}const t=y*w+i;far[t]=d;rg[t*2]=FAR_[d];rg[t*2+1]=OPEN[o]}
        await breath()}
      if(ended||g.state!=='coming')return void pic.close()
      const strip=new T.Texture(pic);Object.assign(strip,{colorSpace:T.SRGBColorSpace,flipY:false,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,anisotropy:4,needsUpdate:true})
      const radii=new T.DataTexture(rg,w,H,T.RGFormat,T.HalfFloatType);Object.assign(radii,{wrapT:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter,unpackAlignment:2,needsUpdate:true})
      Object.assign(g,{strip,radii,far,w,h:H,hours:shine(g.part.room),fresh:[radii,strip],state:'here'})
    }catch(e){g.state='away';throw e}
  }
  function drop(g){g.strip?.image?.close?.();g.strip?.dispose();g.radii?.dispose();g.hours?.dispose();Object.assign(g,{strip:null,radii:null,hours:null,far:null,fresh:null,files:null,state:'past'})}
  u.skies.value=shine(0)
  await Promise.all(way.slice(0,2).map(p=>unpack(rooms[p.room])))
  // the others come while one lies awake and walks, one after the other
  void(async()=>{for(const p of way.slice(2)){for(let i=0;i<5&&!ended;i++)try{await fetched(rooms[p.room]);break}catch{await new Promise(r=>setTimeout(r,4000))}}})()
  // how far one can go: not into a room that has not come yet
  const least=()=>{const g=way.find(p=>rooms[p.room].state!=='here'&&rooms[p.room].state!=='past');return g?g.b+.30:FIRST}
  function keep(x){
    let next=null;for(const p of way){const g=rooms[p.room];if(x<p.a-1.6){if(g.state==='here')drop(g)}else if(g.state==='away'&&!next&&x<p.b+13){next=g}else if(g.state==='coming'){next=null;break}}
    if(next)unpack(next).catch(()=>{})
  }
  // how far to the side one can step there
  const reach=side=>{const p=partAt(me.x),g=rooms[p.room];if(!g.far)return .3;const i=Math.round((me.x-p.a)/(p.b-p.a)*(g.w-1));let m=9;for(let k=-14;k<=4;k++){const j=((Math.round((side>0?0:.5)*g.h)+Math.round(k/180*g.h/2)*side)%g.h+g.h)%g.h;m=Math.min(m,FAR[g.far[j*g.w+i]])}return Math.max(.12,m-.42)}
  const head='precision highp float;precision highp int;\n'
  const march=new T.RawShaderMaterial({name:'A day in a carriage',glslVersion:T.GLSL3,uniforms:u,depthTest:false,depthWrite:false,vertexShader:head+'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:head+day+eye})
  const sheet=new T.PlaneGeometry(2,2),film=new T.Mesh(sheet,march);film.frustumCulled=false;stage.add(film)
  const over=new T.RawShaderMaterial({name:'The cloud in it',glslVersion:T.GLSL3,uniforms:{...u,seen:{value:null}},depthTest:false,depthWrite:false,vertexShader:march.vertexShader,fragmentShader:head+day+haze}),second=new T.Scene(),veil=new T.Mesh(sheet,over);veil.frustumCulled=false;second.add(veil)
  const picture=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}),bare=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});over.uniforms.seen.value=bare.texture
  // The picture is drawn a little smaller than the screen; its edges are smoothed as it is laid over it
  // The platform one gets off at is the one it all began on. It is made ready behind one's back, on the last stretch of the way,
  // and seen through the door before one goes out to it. Its own train is left out: one is in it
  const spot=new T.PerspectiveCamera(),view_=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:mobile?0:4});let coming=null,there=null,given=false
  function summon(){coming??=station?station().then(w=>{if(ended)return void w.dispose();there=w;const train=w.scene.getObjectByName('Train');w.train=train;train.visible=false;w.sun.shadow.needsUpdate=true;return w}).catch(()=>{coming=null;return null}):Promise.resolve(null);return coming}
  function platform_(r,w,h){
    if(!there||!cam_&&!eye_||!(u.real.value>0))return;const c=eye_
    spot.matrixAutoUpdate=false;spot.matrix.makeRotationY(-Math.PI/2).multiply(new T.Matrix4().makeRotationFromQuaternion(c.quaternion)).setPosition(me.x-u.base.value,c.position.y+FLOOR,c.position.x+AXIS);spot.matrix.decompose(spot.position,spot.quaternion,spot.scale)
    spot.fov=c.fov;spot.aspect=c.aspect;spot.near=.05;spot.far=156;spot.updateProjectionMatrix();spot.updateMatrixWorld(true)
    if(view_.width!==w||view_.height!==h)view_.setSize(w,h)
    there.before?.(r);r.setRenderTarget(view_);r.render(there.scene,spot);u.there.value=view_.texture
  }
  const lay=new T.RawShaderMaterial({name:'What is seen of it',glslVersion:T.GLSL3,uniforms:{pic:{value:picture.texture}},depthTest:false,depthWrite:false,vertexShader:head+'in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader:head+`in vec2 v;out vec4 frag;uniform sampler2D pic;float lum(vec3 c){c=c/(1.+c);return dot(c,vec3(.299,.587,.114));}vec3 get(vec2 u){return texture(pic,u).rgb;}
    void main(){vec2 e=1./vec2(textureSize(pic,0));float n=lum(get(v+e*vec2(-.75,.75))),m=lum(get(v+e*vec2(.75,.75))),l=lum(get(v+e*vec2(-.75,-.75))),r=lum(get(v+e*vec2(.75,-.75)));vec2 g=vec2(-((n+m)-(l+r)),(n+l)-(m+r));float k=1./(min(abs(g.x),abs(g.y))+max((n+m+l+r)*.03,.004));g=clamp(g*k,-6.,6.)*e;frag=vec4(.5*(get(v-g/6.)+get(v+g/6.)),1.);}`})
  const cover=new T.Mesh(sheet,lay);cover.frustumCulled=false;scene.add(cover)
  const sun=new T.DirectionalLight(0xffffff,0);sun.castShadow=true;sun.shadow.mapSize.set(16,16);sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;scene.add(sun,sun.target)

  // x and t: a place in the film. way: how far the two have changed places. part: what is going on
  const me={x:-.30,t:SEC(DONE+2.4),way:0,part:'night',since:0,still:0,speed:0,sway:1,gone:0,lids:1,pace:0,daze:0}
  let shy=0,drawn=0,waited=0,slid=0,phase=0,slip=0,sill=0,now=0,awake=null,was=null,kept=null,heard=null,sound=()=>{},share=mobile?.36e6:1.44e6,late=0,seen=0,stamp=0,out=false,ground=0
  // the head is turned for one, and one steps aside a little. The turn is always the short way round
  const TURNS=6.4,OFF=HOURS.off,turnTo=(yaw,pitch,x,dt)=>{const c=cam_,q=reduced?1:1-Math.exp(-dt*1.6);if(!c||!(dt>0))return
    c.rotation.y+=(yaw-(c.rotation.y-Math.round((c.rotation.y-yaw)/(2*Math.PI))*2*Math.PI))*q;c.rotation.x+=(pitch-c.rotation.x)*q;c.position.x+=(x-c.position.x)*q}
  let cam_=null,eye_=null
  const part=(name)=>{me.part=name;me.since=now}
  const wink=(s,a=.16,b=.30,c=.62)=>s<0||s>c?1:s<a?1-smoothstep(s,0,a):s<b?0:smoothstep(s,b,c)
  // everything that swings in there swings nine and six tenths of a second round: so much can be left out, and nobody sees it
  const ROUND=SEC(9.6),beside=cam=>Math.hypot(LAST-me.x,ASIDE-cam.position.x)
  function touch(){if(me.part!=='night'||awake===null||now-awake<1.2)return false
    const l=u.land;l.value=mod(l.value+DAY,2*DAY)-DAY;slid=l.value;slip=me.t-HOURS.swap
    // not to be left standing in the edge of a door frame: one comes to stand at the window in it, where
    // the ball was, too
    // and out there it stays at one place too, near where the train is now, with no pole in the way of the windows
    {const h=goneBy(me.t)+l.value;u.held.value=h+mod(-3.47-h+7.2,14.4)-7.2}
    shy=SPOT-me.x;part('turning');sound('drawn',1,{x:ASIDE,y:1.15,z:was+me.x-LAST});return true}
  const hour=()=>mod(me.t-SEC(15),DAY)+SEC(15),between=(a,b)=>hour()>a&&hour()<b
  // 0 a car, 1 the way between two of them, 2 the room with the water
  const place=x=>partAt(x)?.kind??0

  function tick(time,cam,transit){
    const dt=clamp(time-now,0,.07);now=time;cam_=transit?null:cam;eye_=cam
    if(was===null||transit)was=cam.position.z
    if(transit)awake=null;else awake??=now
    const step=was-cam.position.z;was=cam.position.z              // metres walked towards the front
    const w=me.way*Math.PI/2,cs=Math.cos(w),sn=me.way===1?1:Math.sin(w),x0=me.x,since=now-me.since
    let t0=me.t
    me.still=Math.abs(step)>.0015*Math.max(dt,.001)*60?0:me.still+dt
    let clock=0,drift=0
    // The passenger faces the window. His right hand is toward the entrance.
    if(me.part==='night'){
      // he stands there and looks out, for as long as it takes. The night hardly gets on
      clock=B;if(awake!==null)waited+=dt;if(me.t>SEC(DONE+2.4)+ROUND){me.t-=ROUND;t0-=ROUND;u.land.value+=2.1453*ROUND}
      phase=Math.min(SEC(8),waited*.12*B)-(me.t-SEC(DONE+2.4))
      // whoever walks right up to him has touched him, too
      sill=beside(cam)<.66&&Math.abs(step)>.0004?sill+dt:Math.max(0,sill-dt*.5);if(sill>.28&&touch())t0=me.t
    }else if(me.part==='turning'){
      me.lids=reduced?wink(since,.25,.6,1.1):1
      // at once he is long; then it goes out from him over the whole car; then all of it goes round
      const k=reduced?Number(since>.4):.866*smootherstep(since,1.15,3.0)+.134*smootherstep(since,3.0,7.4);me.way=k
      u.land.value=reduced?0:slid*(1-smootherstep(since,1.8,6.6));{const back_=slip*(smootherstep(since,2.6,6.4)-smootherstep(since-dt,2.6,6.4));me.t-=reduced&&since>.4?slip:back_;if(!reduced)me.x+=shy*(smootherstep(since,2.0,5.0)-smootherstep(since-dt,2.0,5.0));if(reduced&&since>.4)slip=0}
      // a little to the left, so that what goes on behind him is seen past him
      if(!reduced&&!transit){const q=1-Math.exp(-dt*1.5*smoothstep(since,1.2,3.4));cam.rotation.y-=(cam.rotation.y-Math.round(cam.rotation.y/(2*Math.PI))*2*Math.PI+.38)*q;cam.rotation.x-=(cam.rotation.x+.22)*q;cam.position.x-=(cam.position.x+.38)*q}
      if(k>=1&&since>(reduced?1.2:7.4)){me.lids=1;me.speed=0;part('hours')}
    }else if(me.part==='hours'){
      // Walking passes the hours, and ahead is earlier. The place is his: only when one keeps up with him does the train go
      // by, back towards the first car. Without him there is no way out of a place: only its days and nights, as many as one likes
      keep(me.x);const to=Math.max(Math.min(me.x,hisX(me.t-SEC(AHEAD))),Math.min(me.x,least())),x=damp(me.x,to,5,dt);me.speed=(me.x-x)/Math.max(dt,1e-4);drift=(to-x>-.002?to:x)-me.x;drift/=Math.max(dt,1e-4)
      // he is by the door, and one does not catch up with him any more
      if(me.x<FIRST+.35&&me.t<HOURS.off)part('off')
    }else if(me.part==='back'){
      // nothing is covered up: what was drawn out draws itself together again. Only who wants no movement is spared it
      me.lids=reduced?wink(since,.25,.6,1.1):1
      me.sway=reduced?0:1-smoothstep(since,.5,4)
      me.way=reduced?Number(since<.4):1-smootherstep(since,.2,TURNS)
      turnTo(-1.22,-.05,-.36,dt*smoothstep(since,0,1.6))
      if(since>(reduced?1.1:TURNS+.1)){me.way=0;me.lids=1;me.sway=0;part('still')}
    }else if(me.part==='off'){
      // the seconds in which he goes run by themselves, a little slower than they were
      const long=(OFF-HOURS.stop)/B*1.18;me.t=lerp(OFF,HOURS.stop,1-(1-clamp(since/long,0,1))**1.25)
      me.x=damp(me.x,FIRST,3,dt);turnTo(-.90,-.07,-.60,dt*smoothstep(since,0,1.4))
      if(since>long+.35){me.t=HOURS.stop;me.x=FIRST;me.gone=1;kept=null;part('back')}
    }
    if(me.part!=='back'&&me.part!=='off'){me.x+=cs*step+drift*dt;me.t+=-sn*step+cs*clock*dt}
    if(me.part==='night')me.x=clamp(me.x,-1.06,LAST+5.6);else if(me.part==='turning')me.x=clamp(me.x,-1.06,LAST+5.6);else if(me.part==='hours')me.x=Math.max(me.x,FIRST);else if(me.part==='still')me.x=clamp(me.x,FIRST-1.06,FIRST+15.75)
    // Light comes and goes three times as fast in the rooms: from any one place one sees the evening, the night, and the morning
    // behind it. Where he leads one through, it is the hour it should be
    // and when length is changed for time, a day opens along the windows: it is night where one stands, and the evening is ahead
    if(me.part==='back'||me.part==='still'){
      // the hour it was stays as it is while the days draw together to one
      const u_=u.days.value;kept??={k:u_.x,at:u_.x*me.t+u_.y};const at=mod(kept.at-HOURS.end+DAY/2,DAY)-DAY/2
      u_.x=1+(kept.k-1)*me.way;u_.y=HOURS.end+at*me.way-u_.x*me.t
    }else{const u_=u.days.value,on=me.part==='hours'||me.part==='off',front=me.x<FIRST+5.2,k=on?lerp(ROOM,CAR,smoothstep(me.x,-3.2,-1.33)+.45*(1-smoothstep(me.x-FIRST,3,6))):me.part==='turning'?1+(CAR-1)*me.way:1
      if(on){u_.y-=(k-u_.x)*me.t;const d=mod((1-k)*(front?HOURS.end:me.t)-u_.y+DAY/2,DAY)-DAY/2;u_.y+=d*(1-Math.exp(-Math.abs(me.x-x0)*(me.x>-1.33?.12:.9)))}
      else u_.y=(me.part==='turning'?(1-k)*me.t-DUSK*DAY*me.way:0)+(me.part==='night'||me.part==='turning'?phase*(1-me.way):0)
      u_.x=k}
    me.daze=reduced?0:Math.max(.62*(1-me.lids),me.daze*Math.exp(-dt*1.5)-.012*dt);if(me.daze<.004)me.daze=0
    // The night clock wraps every ten bounces. The film keeps the same
    // phase at the camera, then each slice supplies its own time offset.
    const prevBounce=u.bounce.value
    u.bounce.value=mod(me.t/B,.96)/.96
    if(!transit&&me.part==='night'&&prevBounce>u.bounce.value){
      const d=Math.hypot(me.x-SPOT,cam.position.x-BALL_SIDE)
      sound('rubber',.85/(1+.13*d*d),{x:BALL_SIDE,y:.06,z:cam.position.z+me.x-SPOT})
    }
    // where one can stand
    const v=Math.abs(mod(me.x+CELL/2,CELL)-CELL/2)
    if(!transit){
      const here=me.part==='hours'?place(me.x):0,room=here===2?1.2:here===1?.16:v<.62?1.04:v<1.42?.60:.20;let side=room,far=-room
      // beside him, while he looks out
      if(me.part==='hours'){const w=rests(me.t/B);if(w!==null&&Math.abs(me.x-w)<.6)side=Math.min(side,.12);if(here===2){side=Math.min(side,reach(1));far=Math.max(far,-reach(-1))}}
      if(me.part==='still'){if(Math.abs(me.x-FIRST)<.46||cam.position.x>1.15)side=2.1;if(cam.position.x>1.15)me.x=clamp(me.x,FIRST-.44,FIRST+.44)}
      // one does not walk through him
      if(me.part==='night'){const dx=me.x-LAST,dz=cam.position.x-ASIDE,d=Math.hypot(dx,dz),R=.52;if(d<R){const k=(R-d)/Math.max(d,.05);me.x+=dx*k;cam.position.x+=dz*k}}
      const c=cam.position.x;cam.position.x=c>side?Math.max(side,c-dt*2.2):c<far?Math.min(far,c+dt*2.2):c
      if(me.part==='still'&&cam.position.x>1.72)out=true
    }
    was=cam.position.z
    // sound belongs to time: where no time passes, there is none, and none while the train stands
    const passed=mod(me.t-t0+DAY/2,DAY)-DAY/2,h=hour(),going=me.part==='still'||me.part==='back'?0:1-smoothstep(h,...STAND.map(SEC))*(1-smoothstep(h,...GOES.map(SEC)))
    me.pace=damp(me.pace,Math.min(1.25,Math.abs(passed)/Math.max(dt,.004)/B)*going,6,dt)
    if(!transit){const g=ground;ground+=Math.abs(passed)*going;if(Math.floor(ground/4.2)!==Math.floor(g/4.2)&&me.pace>.15)sound('joint',Math.min(1,me.pace))
      const door=between(SEC(OPEN[0]),SEC(SHUT[1]));if(heard!==null&&door!==heard&&me.part!=='back'&&me.part!=='still'&&Math.abs(passed)>0)sound('leaves',me.way<1?.5:.9,{x:1.36,y:1.12,z:was+me.x-Math.round(me.x/CELL)*CELL});heard=door}

    const a=(me.part==='turning'||me.part==='back')&&me.way>0&&me.way<1?me.way*Math.PI/2:me.way*Math.PI/2
    const last_=me.part==='off'||me.part==='back'||me.part==='still',first=last_||me.part==='hours'&&me.x<FIRST+5.2;u.base.value=first?FIRST:0;const now_=me.part==='hours'?partAt(me.x):null;u.where.value=now_?.kind??0;if(now_?.kind===2&&rooms[now_.room].strip){const g=rooms[now_.room];u.strip.value=g.strip;u.radii.value=g.radii;u.hours.value=g.hours;u.cut.value=clamp((me.x-now_.a)/(now_.b-now_.a),.002,.998);u.shake.value=reduced?0:g.shake;u.lean.value=drawn?1/(drawn*(now_.b-now_.a)):0}
    u.ill.value=reduced||first||me.gone?0:1-.82*me.way
    {const on=me.part==='turning'&&!reduced,s=now-me.since,ahead=LAST-me.x,h=u.him_.value.set(ahead,1.15-cam.position.y,ASIDE-cam.position.x,0);h.multiplyScalar(1/Math.max(.2,Math.hypot(h.x,h.y,h.z)));h.w=on?ahead*(1-smootherstep(s,3.0,6.6)):0
      const q=clamp(s/.46,0,1),snap=1+2.4*(q-1)**3+1.4*(q-1)**2;u.wave.value.set(1.37*snap,on&&me.way<.868?.95*smoothstep(s,0,.30)+7*smootherstep(s,1.0,2.9):0)}
    u.me.value.set(me.x-u.base.value,cam.position.y,cam.position.x,me.t);u.turn.value.set(me.way===1?0:Math.cos(a),me.way===1?-1:-Math.sin(a));u.sway.value=me.sway;u.gone.value=me.gone;u.ends.value=me.part==='hours'||me.part==='off'?0:1
    // it is made ready in the dark between the last room and the first car; and it is there as soon as nothing is drawn out any more
    if(me.part==='off'||me.part==='back'||me.part==='still'||me.part==='hours'&&me.x<FIRST+6.1)summon()
    u.real.value=there&&last_&&me.part!=='off'?1-smoothstep(me.way,.004,.13):0;if(there&&u.real.value>0)there.tick(time,spot,true)
    u.view.value.setFromMatrix4(cam.matrixWorld).premultiply(TURN);u.lens.value=Math.tan(cam.fov*Math.PI/360);u.frame.value++
    // it gives away sharpness before smoothness
    const ms=performance.now(),gap=ms-stamp;stamp=ms
    if(!transit&&typeof document!=='undefined'&&!document.hidden&&gap<250&&++seen>50&&!tick.held){late+=((gap>25?1:gap<17.6?-.25:0)-late)*.05;if(late>.45&&share>.15e6){share*=.82;late=0;seen=0}else if(late<-.2&&share<(mobile?.62e6:3.2e6)){share*=1.06;late=0}}
  }
  function before(r){
    // one thing at a time goes over to the graphics card, well before one gets there
    for(const k in rooms){const g=rooms[k];if(g.fresh?.length){r.initTexture(g.fresh.shift());break}}
    const c=r.domElement,k=Math.min(1,Math.sqrt(share/(c.width*c.height))),w=Math.max(2,Math.round(c.width*k)),h=Math.max(2,Math.round(c.height*k))
    if(picture.width!==w||picture.height!==h){picture.setSize(w,h);bare.setSize(w,h)}
    u.size.value.set(w,h);const old=r.getRenderTarget();platform_(r,w,h);r.setRenderTarget(bare);r.render(stage,flat);r.setRenderTarget(picture);r.render(second,flat);r.setRenderTarget(old)
  }
  const p={id:12,width:4.8,height:2.24,front:-1e6,back:1e6,threshold:0,doorWidth:1.3,eyeHeight:EYE,obstacles:[],camera:{eye:[.02,EYE,0],target:[-.05,1.33,-7],fov:62,tall:{eye:[0,EYE,0],target:[0,1.38,-7]}},
    pace:()=>me.way===1?.62:.60,sun:[0,1,0],sunRGB:[0,0,0],air:[0,0,0],fog:0,scatter:0,exposure:1.28,baseline:0,tint:[1,1,1],grain:.017,vignette:.42,bloom:1.15}
  const gear={
    // while he goes, and until things have found their places again, one stands where one is
    holds:()=>me.part==='off'||me.part==='back',
    // one gets off when it has come to a stand, and not before
    lock:{get open(){return me.part==='still'}},
    speaks:true,listen:true,set sound(f){sound=f},get pace(){return me.pace},
    eyes(e){e.lids=Math.min(e.lids,me.lids);e.daze=e.since==null?me.daze:Math.max(e.daze,me.daze)},
    out:()=>out&&!(out=false),
    ahead:async n=>{if(n!==0||!await summon()||!there)return null;const w=there;there=null;given=true;w.train.visible=true;w.sun.shadow.needsUpdate=true;return w},
    // the open door, once there is nothing else left to do
    hit(ray,only){
      // him
      if(me.part==='night'){const {origin:a,direction:d}=ray.ray,cx=ASIDE,cz=was-(LAST-me.x),l=d.x*d.x+d.z*d.z,s=Math.max(0,((cx-a.x)*d.x+(cz-a.z)*d.z)/Math.max(l,1e-6)),y=a.y+d.y*s;if(Math.hypot(a.x+d.x*s-cx,a.z+d.z*s-cz)>.27||y<.02||y>1.92||s*Math.sqrt(l)>2.9)return null;if(only)return {};return touch()?{tone:'none'}:null}
      if(me.part!=='still')return null;const {origin:a,direction:d}=ray.ray;if(d.x<=.05)return null;const s=(1.36-a.x)/d.x,x=me.x-(a.z+d.z*s-was),y=a.y+d.y*s;return Math.abs(x-FIRST)<.62&&y>.05&&y<1.85&&s<9?{board:true,tone:'switch'}:null},
    leave(s,from,cam,hurry){const go=me.part==='still'&&from.position.x>1.0,k=smoothstep(s,0,1.5);if(go)cam.position.x=from.position.x+.9*k
      const shut=hurry!=null?clamp((s-hurry)/.6,0,1):0,lids=Math.min(1-shut,1-smootherstep(s,.35,1.7));return {lids,daze:Math.max(shut,.7*smoothstep(s,.1,1.5)),done:lids<=.001}}
  }
  tick.held=false
  return {scene,doors:[],back:null,sun,p,tick,volume:null,above:null,before,gear,live:{me,u,HOURS,rooms,touch,get there(){return there},get drawn(){return drawn},set drawn(v){drawn=v},HIS:[LAST,ASIDE],hold(v){tick.held=true;share=v},get share(){return share}},
    async ready(){const like=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),old=renderer.getRenderTarget();renderer.setRenderTarget(like);const done=prepare(renderer,[stage,flat],[second,flat],[scene,flat]);renderer.setRenderTarget(old);await done;like.dispose()},
    dispose(){view_.dispose();if(!given)there?.dispose();picture.dispose();bare.dispose();over.dispose();paper.dispose();print.dispose();u.skies.value.dispose();Object.values(wear).forEach(x=>x.dispose());ended=true;Object.values(rooms).forEach(drop);march.dispose();lay.dispose();sheet.dispose();sun.shadow.dispose();scene.clear();stage.clear()}}
}
