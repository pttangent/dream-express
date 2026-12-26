import {raise} from './stone.js'
import {piece} from './download.js'
import {stage} from './heavens.js'
import {way,trodden,kept,pressed,SPARED,SUPPORT} from './bloomThings.js'
import {watering,waiting,wetGLSL} from './bloomWater.js'
import {sweeping} from './bloomBroom.js'
import {settle} from './bloomRoom.js'
import {doorKey} from './bloomKey.js'
import {nudges} from './nudge.js'
import {levers} from './handles.js'
import {HALF,FRONT,BACK,PITCH,BAYS,WIN,HEAD,middles,grown} from './bloom.js'
const door=['plaster',.9,.3,.5,[0,0,0,0],.25]
export const LOOKS={
  leafL:door,leafR:door,gripL:door,gripR:door,
  wall:['plaster',2,.7,.7,[0,0,0,0],.38],trim:['plaster',1.3,.45,.6,[0,0,0,0],.3],ceiling:['plaster',2,.7,.6,[0,0,0,0],.35],
  sash:['plaster',.9,.4,.6,[0,0,0,0]],oak:['parquet',1.68,1,1,[0,0,0,0]],ground:['lime',1.4,.8,.8,[0,0,0,0]]
}
// Where the plants have taken over there is earth on the boards, blown in and rotted down. Before
// that they are looked after, on one's knees and with a cloth.
const earth=(wet,swept)=>({oak:{uniforms:{uWet:{value:wet.map.texture},uWetBox:wet.box,...swept},
  head:`${wetGLSL}uniform sampler2D uSwept;
  float wayAt(float z){return .55*sin(z*.31+.6)+.22*sin(z*.83);}
  // value and slope of one layer of noise; what is finer than a pixel fades to its mean
  float speck(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec3 ground3(vec2 p,float w){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);
    float a=speck(i),b=speck(i+vec2(1.,0.)),c=speck(i+vec2(0.,1.)),e=speck(i+1.),k=a-b-c+e;
    return mix(vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,d*(vec2(b-a,c-a)+k*u.yx)),vec3(.5,0.,0.),smoothstep(.3,.9,w));}
  float soilAt(vec3 p){
    float g=smoothstep(1.3,-4.6,p.z);g=g*g*(3.-2.*g);
    float n=texture2D(uStoneN,p.xz*.31).b*.6+texture2D(uStone,p.zx*.93+.2).g*.7+texture2D(uStoneN,p.xz*2.1).b*.35;
    return smoothstep(.0,.16,g*1.35-n*.72-.02);}`,
  colour:`float soil=soilAt(vAt);
    vec2 onWet=(vAt.xz-uWetBox.xy)/uWetBox.zw;float held_=texture2D(uWet,onWet).r,damp=.55*smoothstep(.05,.16,held_)+.45*smoothstep(.16,.62,held_);
    // How far she still wipes: all of it by the door, then less and less, and at last only where she walks
    float fine_=max(fwidth(vAt.x),fwidth(vAt.z)),bent=smoothstep(2.4,-1.4,vAt.z),u_=vAt.x-wayAt(vAt.z)*bent,reach=mix(3.7,.40,smoothstep(2.0,-3.0,vAt.z));
    float wiped=1.-smoothstep(reach-.10,reach+.34,abs(u_)+.10*sin(vAt.z*3.1));
    vec2 spot=vAt.xz-vec2(${SPARED[0].toFixed(3)},${SPARED[1].toFixed(3)});float off=length(spot),turn_=atan(spot.y,spot.x),around=smoothstep(.43,.33,off+.022*sin(turn_*2.+.7)+.012*sin(turn_*5.));
    // where a broom has been since: less lies there. Right round the one flower it never got to the floor
    float swept=smoothstep(.02,.62,texture2D(uSwept,onWet).g)*smoothstep(.055,.13,off+.02*sin(turn_*3.+1.));
    wiped=max(wiped,swept);soil*=1.-.38*swept;
    // strokes: bows as wide as an arm, one row after another; and round the one flower a circle
    float row=vAt.z/.47+.5*floor(u_/.86+.5),bow=length(vec2(fract(u_/.86+.5)-.5,fract(row)-.5)*vec2(.86,.47)+vec2(0.,.50));
    float path_=mix(bow,off,step(.5,around)),hair=ground3(vec2(path_*150.,(u_+vAt.z)*1.1),fine_*150.).x-.5,band=ground3(vec2(path_*34.,floor(row)*3.7),fine_*34.).x-.5;
    float stroke=(.60*band+.55*hair)*wiped*(1.-soil),spared=(1.-smoothstep(.062,.085,off+.014*sin(atan(spot.y,spot.x)*3.+1.)));
    // what has settled since the morning, thinner round the flower, which was done last
    float since_=(1.-swept)*(1.-.85*around)*(1.-soil)*(.55+.45*ground3(vAt.xz*3.1,0.).x+.35*(ground3(vAt.xz*61.,fine_*61.).x-.5));
    float dust=(1.-wiped)*(1.-soil)*.75+spared*.9;stroke+=.35*swept*(.6*band+.55*hair)*(1.-soil);
    // where the cloth went round it this morning the wood is not quite dry yet
    // yet: four or five short bows of the arm, each a little farther out, that begin and end somewhere
    // The cloth leaves many fine threads of damp, and no bow is quite round nor has quite the same middle.
    float cloth_=0.;
    for(int i=0;i<6;i++){float k=float(i);vec2 c=spot-.030*vec2(sin(k*2.4),cos(k*3.7));float l=length(c),t=mod(atan(c.y,c.x)+1.7*k+.4,6.28318)-3.14159;
      float r=.135+.052*k+.018*sin(k*5.1),w=.030+.010*sin(k*3.3+1.),long_=.85+.45*sin(k*1.9+2.),d=(l+.012*t*sin(k*4.)-r)/w;
      float threads=ground3(vec2(l*230.,t*1.6+k*7.),fine_*230.).x*.65+ground3(vec2(l*70.,t*2.3+k*3.),fine_*70.).x*.55;
      cloth_=max(cloth_,(1.-smoothstep(.45,1.15,abs(d)))*smoothstep(-long_,-long_+.25,t)*(1.-smoothstep(long_*.1,long_,t))*smoothstep(.28,.74,threads));}
    cloth_*=1.-soil;
    diffuseColor.rgb*=1.+.22*stroke;diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.395,.375),cloth_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.32,.255),.30*dust*(.7+.6*hair));
    // dust is paler than the wood; where the stalks went the wood is itself again, and a little deeper
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.545,.47),.24*since_);diffuseColor.rgb*=1.-(1.-soil)*swept*(.15+.20*band);
    // what it brought up with it
    float brought=ground3(vAt.xz*210.,fine_*210.).x;soil=max(soil,smoothstep(.040,.012,off+.030*(brought-.5)));soil=max(soil,smoothstep(.080,.02,off)*step(.80,brought)*.9);
    // Its own relief, from clods down to crumbs. Read from the boards' picture it kept their joints.
    float wide=max(fwidth(vAt.x),fwidth(vAt.z));
    vec3 clod=ground3(vAt.xz*7.,wide*7.)*.5+ground3(vAt.zx*19.+3.1,wide*19.).xzy*.3+ground3(vAt.xz*53.+7.7,wide*53.)*.22+ground3(vAt.zx*131.,wide*131.).xzy*.14;
    vec3 loam=mix(vec3(.020,.013,.008),vec3(.105,.070,.040),smoothstep(.30,.95,clod.x));
    // moss, in cushions, where the earth has lain longest
    vec3 bed=ground3(vAt.xz*2.3+5.,0.)*.62+ground3(vAt.zx*5.9,0.).xzy*.38,tuft=ground3(vAt.xz*88.,wide*88.);
    float moss=smoothstep(.40,.58,bed.x+.16*(clod.x-.55));
    loam=mix(loam,mix(vec3(.018,.030,.007),vec3(.092,.128,.024),smoothstep(.15,.95,tuft.x*.6+bed.x*.5)),moss);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.30*smoothstep(3.4,0.,vAt.z)*smoothstep(.45,.75,clod.x)),loam,soil);
    diffuseColor.rgb*=mix(1.,mix(.50,.46,soil),damp);`,
  rough:`roughnessFactor=clamp(roughnessFactor-.34*stroke+.34*dust+.30*since_-.05*wiped,.08,1.);roughnessFactor=mix(roughnessFactor,.16,.85*cloth_);roughnessFactor=mix(roughnessFactor,1.,soil);roughnessFactor=mix(roughnessFactor,mix(.12,.62,soil),damp);nm.rg=mix(nm.rg,clamp(.5-(clod.yz*.42+tuft.yz*.16*moss),0.,1.),smoothstep(.0,.55,soil));nm.rg=mix(nm.rg,vec2(.5),.6*damp*(1.-soil));`,key:'earth'}})
// Where the climbers have got to: up beside the pilasters, round the windows, along the
// cornice. The farther in, the higher. They wander, and lie a finger off the wall.
function creepers(){
  let n=77;const r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  const paths=[],off=.022
  const go=(pts,wob=.05,normal=[-1,0,0],d=.13)=>{ // follow the given corners, never straight
    const out=[];let a=r()*9,b=r()*9
    for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),k=Math.max(1,Math.round(L/d))
      for(let j=i?1:0;j<=k;j++){const t=j/k,s=a+(i+t)*7,w=wob*Math.min(1,(i+t)*3);out.push([p[0]+(q[0]-p[0])*t,Math.max(0,p[1]+(q[1]-p[1])*t+w*.8*Math.sin(s*2.1+b)),p[2]+(q[2]-p[2])*t+w*Math.sin(s*1.7)+w*.5*Math.sin(s*4.3)])}}
    paths.push({points:out,normal})}
  // On the panelled side each plant has one root and many shoots, that fan out over the
  // panels, search upwards, and turn along the cornice when they meet it.
  const X=z=>{const k=Math.round((BACK-z)/PITCH);return HALF-off-(Math.abs(BACK-k*PITCH-z)<.24?.065:.012)}
  const roots=[[-5.3,1.5,3],[-9.0,2.6,5],[-12.4,3.6,8],[-15.1,4.0,7],[-18.7,4.0,9]]
  for(const [z0,high,shoots] of roots)for(let i=0;i<shoots;i++){
    const out=[];let z=z0+.10*(r()-.5),y=0,a=(r()-.5)*(i?2.1:.5),turn=(r()-.5)*.5,bent=0
    const long=(.55+.6*r())*high*1.12,from=i?r()*.45:0,d=.12
    for(let l=0;l<long;l+=d){
      out.push([X(z)-.010*Math.sin(l*3+i),y,z])
      turn+=(r()-.5)*.42-turn*.12;a+=turn*d*2.4-a*.085
      z+=Math.sin(a)*d*(l<from*high?.25:1);y+=Math.cos(a)*d
      if(y>3.93){y=3.93-.05*r();if(!bent)bent=Math.sign(a)||1;a=bent*(1.45+.35*r());turn=0}
      z=Math.max(FRONT+.12,Math.min(BACK-.2,z))
    }
    if(out.length>4)paths.push({points:out,normal:[-1,0,0],density:i?.45+.35*r():.8,spread:.055+.04*r(),strands:i?1:3,thick:i?.0042:.0085})
  }
  const W=-HALF+.075+off
  middles.forEach((c,k)=>{
    if(k<1)return
    const up=Math.min(1,.25+k*.2)
    for(const s of [-1,1]){
      if(r()>(s>0?.85:.30))continue
      const z=c+s*(WIN+.11),H=HEAD+.09
      if(up>.8)go([[W,0,z],[W,1.8,z+s*.03],[W,H,z],[W,H+.03,c+s*WIN*(.5-r())]],.035,[1,0,0])
      else go([[W,0,z],[W,H*up*.6,z+s*.03],[W,H*up,z]],.035,[1,0,0])
    }
  })
  // and one that has found the far door, from the left
  const Z=FRONT+.10+off
  for(const [x0,run,h] of [[-1.02,1.9,2.80],[-1.10,.8,2.84],[-.98,.2,2.5]]){const out=[],L=h+run;for(let l=0;l<L;l+=.12){const over=Math.max(0,l-h);out.push([x0+over+.035*Math.sin(l*3.1+run),Math.min(h,l)-.10*over*over*.3+.03*Math.sin(l*4.3),Z-(l<h?.075:0)])}paths.push({points:out,normal:[0,0,1],density:.6,strands:1})}
  return paths
}
export async function bloomcore(scene,p,gi,doors,renderer,mobile){
  const time={value:0},draw=stage(renderer),room=await settle(scene,p,time),beds=waiting(mobile)
  let water,broom
  const gear={speaks:true,sound:null,hit},say=(name,level=1,pan=0)=>gear.sound?.(name,level,pan)
  const {flora,climb}=await piece(()=>import('./flora.js'))
  const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
  const lerp=(a,b,t)=>a+(b-a)*t,noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)}
  // Someone still walks through here. The way is not straight and never quite bare.
  const field={x0:-HALF+.04,x1:HALF-.04,z0:FRONT+.06,z1:BACK-.1,ground:()=>0,
    keep:(x,z)=>{if(kept(x,z))return false;const g=grown(x,z),d=trodden(x,z),edge=Math.max(0,Math.abs(x)-2.2);return hash(x*9.1,z*7.7)<Math.min(1,g*1.25+edge*.22*(z<3?1:0))*(d<.26?.42:1)&&!(z<FRONT+.9&&Math.abs(x)<.8&&hash(x,z)<.5)},
    tall:(x,z)=>{const d=trodden(x,z),g=grown(x,z);return Math.min(1,(.42+.58*pressed(x,z))*(.16+.84*Math.min(1,Math.max(0,(d-.18)/1.0)))*(.35+.65*g)*(.78+.44*noise(x*1.3,z*1.1)))}}
  const plants=await flora(scene,{field,mobile,sun:p.sun,seed:11,also:(S,place)=>{room.flowers(S,place);beds.plant(S,place)}})
  // Check only the rows within reach of this foot. Keep references so
  // flowers brought up by watering become audible as they grow.
  const rows=new Map()
  for(const plant of plants.stand.list){
    if(plant.m[13]>.06)continue
    const row=Math.floor(plant.z)
    if(!rows.has(row))rows.set(row,[])
    rows.get(row).push(plant)
  }
  gear.surface=(x,z)=>{
    const g=grown(x,z),soil=g*g*(3-2*g)
    let brush=0,best=0,at
    for(let i=Math.floor(z-.48);i<=Math.floor(z+.48);i++)for(const q of rows.get(i)||[]){
      if(q.hidden||q.g[1]<.1)continue
      const reach=Math.max(0,1-((q.x-x)**2+(q.z-z)**2)/.48**2)
      const contact=reach*Math.min(1,q.g[1]*1.75)
      brush+=contact
      if(contact>best){best=contact;at=q}
    }
    return {soil,brush:1-Math.exp(-(mobile?.17:.075)*brush),at}
  }
  const vines=await climb(scene,[...creepers(),...room.support],{mobile,sun:p.sun,seed:3,blossom:.30})
  water=watering(scene,p,{renderer,draw,mobile,beds,stand:plants.stand,shared:plants.shared,can:room.can,rose:room.rose,level:room.level,say})
  broom=sweeping(scene,{renderer,draw,mobile,shared:plants.shared,broom:room.broom,shade:room.stood,say})
  await raise(scene,p,gi,LOOKS,{doors,shade:earth(water.wet,broom.uniforms)});levers(doors)
  let eye=null,was=null,x=0,z=0
  // the way out, and what asks to be noticed
  const lock={sound:null,get open(){return key.hand.open},skip(){key.skip()},tried(){if(key.hand.mode!=='lying'){key.hand.use();return true}key.stir();nudge.urge()}},key=doorKey(scene,doors,room,{say:n=>lock.sound?.(n)})
  const nudge=nudges(scene,{amp:.55}),asks={can:nudge.add(room.can,{near:4}),broom:nudge.add(room.broom,{near:3,soft:.4}),note:nudge.add(room.note,{near:2.8,soft:.26}),chair:nudge.add(room.chair,{near:3,soft:.4}),key:nudge.add(key.key,{near:3.6,door:true,soft:1.6}),band:nudge.add(key.band,{near:4.4,door:true,soft:1.1})}
  gear.lock=lock
  // The can is taken by a touch, tips by the next one, and is put down by touching the can itself.
  function hit(ray,hover){
    if(!eye)return null
    water.point(ray,eye);broom.point(ray,eye);const near=o=>ray.intersectObject(o,true)[0]
    if(key.hit(ray)){if(hover)return true;key.take();asks.key.done();asks.band.done();return {tone:null}}
    if(water.me.held){
      if(near(room.can)){if(!hover){water.put(eye);return {tone:'set'}}return true}
      if(hover)return null
      return {tone:water.toggle()?'tip':'back'}
    }
    if(broom.me.held){
      if(near(room.broom)){if(!hover){broom.put(eye);return {tone:broom.me.back.wall?'stood':'laid'}}return true}
      if(hover)return null
      broom.toggle();return {tone:null}
    }
    const s=near(room.note);if(s&&s.distance<2.2){if(hover)return true;key.read();asks.note.done();return {tone:'paper',source:s.point,notice:'sheet'}}
    const w=near(room.broom);if(w&&w.distance<2.6){if(hover)return true;broom.take();asks.broom.done();return {tone:'broom',source:w.point}}
    const q=near(room.can),c=near(room.chair),r=q&&(!c||q.distance<c.distance)?q:c
    if(!r||r.distance>3)return null
    if(hover)return true
    if(r===q){water.take();asks.can.done();return {tone:'lift'}}
    asks.chair.done();return {tone:'chair',source:c.point,sit:room.seat}
  }
  Object.defineProperty(gear,'held',{get:()=>water.me.held||broom.me.held});gear.drop=()=>water.me.held?(water.put(eye),{tone:'set'}):broom.me.held?(broom.put(eye),{tone:broom.me.back.wall?'stood':'laid'}):null
  const tick=(t,cam,transit)=>{
    const dt=was===null?0:Math.min(.05,Math.max(0,t-was));was=t;eye=cam;time.value=t
    const moved=dt?Math.min(4,Math.hypot(cam.position.x-x,cam.position.z-z)/dt):0;x=cam.position.x;z=cam.position.z
    water.tick(t,dt,cam,moved,transit);if(!transit){key.tick(dt,cam);nudge(t,cam)}
    // leaves shake where it falls on them
    const n=plants.shared.uNear.value[2],k=water.me.pour&&water.me.tilt>.7?1:0;if(!broom.tick(dt,cam,moved,transit))n.set(water.me.falls.x,water.me.falls.z,.30,k*(.05+.035*Math.sin(t*31.)*Math.sin(t*17.)))
    plants(t,cam,transit);vines(t,cam,transit)
  }
  tick.gear=gear;tick.state={water,broom,beds,room}
  tick.dispose=()=>{plants.dispose?.();vines.dispose?.();water.dispose();broom.dispose();nudge.dispose()}
  return tick
}
