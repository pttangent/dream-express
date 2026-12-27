import {prepare} from './prepare.js'
import * as T from 'three'
import {canvasMap} from './objects.js'
import {tape,delay} from './tape.js'
import {screens,great} from './crt.js'
import {heap,TURNED} from './analogModel.js'
import {random} from './plan.js'
import {nudges} from './nudge.js'
// A mountain of sets, a chair before it, and behind the chair one more, as large as a wall. The sets show what one saw on the way here.
// They have knobs; what the knobs do goes further than one would think. Behind the mountain is where all of it comes from.
// The sets were stacked by their own weight and the light was traced beforehand. Here is what they do.
const {clamp,lerp,smoothstep,damp}=T.MathUtils,PI=Math.PI
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches
// a small yellow set at the foot of the heap, by the way in on the left
const NEAR=112
const W=7.2,H=5.2,BACK=4,FRONT=-14.5
// the machine all the lines come from, the hole its light comes through, and the switch
export const MACHINE=[1.95,1.22,-10.9],HOLE=[1.95,1.30],LEVER=[W/2-.06,1.42,-10.4]
export const HEAP={x:.42,z:-3.75,rx:3.0,rz:2.45,h:4.55}
// when the great one behind the chair goes out
const END=reduced?.35:7.6
const SEAT=[.05,1.45],GREAT={w:3.03,h:2.28,y:1.66,z:3.826,bulge:.16}
// two lengths of wallpaper, a little over a metre: broad stripes, and between them a sprig that has been printed a great many times
const stripes=()=>{const r=random(77),m=canvasMap(1024,1024,(g,w,h)=>{g.fillStyle='#888683';g.fillRect(0,0,w,h);const u=w/8
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#7d7c74':'#918f8a';g.fillRect(i*u,0,u,h);g.fillStyle='#64625a';g.fillRect(i*u-1.5,0,3,h);g.globalAlpha=.6;g.fillRect(i*u+9,0,1.5,h);g.fillRect(i*u+u-10,0,1.5,h);g.globalAlpha=1}
  const sprig=(x,y,s,f)=>{g.save();g.translate(x,y);g.scale(f*s,s);g.strokeStyle=g.fillStyle='#57594d';g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(0,46);g.bezierCurveTo(-10,20,12,2,0,-26);g.stroke();for(const [a,b,q] of [[-13,22,-.9],[13,8,.9],[-10,-6,-.8],[9,-16,.7]]){g.save();g.translate(a*.5,b);g.rotate(q);g.beginPath();g.ellipse(0,-9,4,10,0,0,7);g.fill();g.restore()}g.fillStyle='#8d6f63';for(let k=0;k<5;k++){g.save();g.translate(0,-34);g.rotate(k*1.2566);g.beginPath();g.ellipse(0,-7,5,7.5,0,0,7);g.fill();g.restore()}g.fillStyle='#b8a56f';g.beginPath();g.arc(0,-34,3.4,0,7);g.fill();g.restore()}
  for(let i=0;i<4;i++)for(let j=0;j<6;j++)sprig((2*i+.5)*u,(j+(i%2)*.5+.25)*h/6%h,1,j%2?1:-1)
  g.globalAlpha=.10;for(let i=0;i<5200;i++){g.fillStyle=r()<.5?'#2c2a26':'#d8d5cc';g.fillRect(r()*w,r()*h,1+r()*2,1)}g.globalAlpha=1});m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;return m}
export async function analog(renderer,{mobile}){
  tape.white=false;const print=stripes(),[atlas,all]=await Promise.all([tape.atlas(mobile),heap(renderer,{paper:print,mobile})])
  const scene=new T.Scene(),{list:every,pieces,lamps}=all,list=every.filter(q=>q.screen)
  scene.background=new T.Color(0x010203)
  const p={id:8,width:W,height:H,front:FRONT,back:BACK,threshold:0,doorWidth:1.5,doorHeight:2.3,eyeHeight:1.55,
    camera:{eye:[1.12,1.55,3.20],target:[.12,1.62,-3],fov:66,tall:{eye:[.75,1.55,3.25],target:[.30,1.85,-3]}},
    sun:[0,1,0],sunRGB:[0,0,0],air:[.012,.026,.028],fog:.016,scatter:0,exposure:1.05,baseline:0,tint:[.97,1,1.03],grain:.020,vignette:.42,bloom:1.1}
  const put=(geo,m,x,y,z,rx=0,ry=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);scene.add(o);return o},dw=1.5,dh=2.3
  scene.add(all.root)
  // both leaves of the door, and the switch, are pieces by themselves
  const doors=[0,1].map(i=>{const g=pieces['door'+i];scene.add(g);return g}),lever=pieces.lever;lever.position.set(LEVER[0]-.10,LEVER[1]-.20,LEVER[2]);scene.add(lever)
  put(new T.PlaneGeometry(dw,dh),new T.MeshBasicMaterial({color:0x010101}),0,dh/2,FRONT-.12)
  const bulbM=new T.MeshBasicMaterial({color:0xffc98a}),bulb=put(new T.SphereGeometry(.043,24,16),bulbM,1.0,2.44,-8.9),signM=new T.MeshBasicMaterial({color:0xffd9a0});put(new T.BoxGeometry(.34,.06,.01),signM,0,dh+.345,FRONT+.134)
  // three knobs on the set with the camera; each does one thing to the picture, and then the same thing to everything
  // what one's own eyes see is on two sets already where the way past the heap begins
  list[NEAR].feed=2
  const front=list.find(q=>q.feed===1),turned=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(front.at)),LENS=new T.Matrix4().fromArray(all.H.cam)
  const knobs=all.H.kinds[front.key].knobs.map((k,i)=>{const g=pieces['knob'+i]??new T.Group(),v=new T.Vector3(...k).applyMatrix4(front.at),o=new T.Group();o.position.copy(v);o.quaternion.copy(turned);o.scale.setScalar(front.size);o.add(g);scene.add(o)
    const sign=canvasMap(64,64,(c)=>{c.strokeStyle=c.fillStyle='#d9c79a';c.lineWidth=4;c.translate(32,32);if(i===0){c.beginPath();c.arc(0,0,8,0,7);c.fill();for(let a=0;a<8;a++){c.rotate(PI/4);c.beginPath();c.moveTo(0,14);c.lineTo(0,23);c.stroke()}}else if(i===1){c.beginPath();c.arc(0,0,17,0,7);c.stroke();c.beginPath();c.arc(0,0,17,-PI/2,PI/2);c.fill()}else for(const s of [-1,1]){c.beginPath();c.moveTo(0,s*24);c.lineTo(-10,s*10);c.lineTo(10,s*10);c.fill();c.fillRect(-2,s>0?0:-12,4,12)}}),p_=new T.Mesh(new T.PlaneGeometry(.030,.030),new T.MeshBasicMaterial({map:sign,transparent:true,color:0x55534a}));p_.position.set(.066,0,.0012);o.add(p_);return {g,at:v.clone(),n:0,turn:0,sign:p_}})

  // --- what they show
  const late=delay(.2,mobile?10:15),lateMap=new T.CanvasTexture(late.canvas);lateMap.colorSpace=T.SRGBColorSpace;lateMap.generateMipmaps=false;lateMap.minFilter=T.LinearFilter
  // two, by turns: the camera sees the very set its picture is on, and what is drawn into cannot be looked at
  const lives=[0,1].map(()=>new T.WebGLRenderTarget(mobile?256:400,mobile?192:300,{type:T.HalfFloatType})),lens=new T.PerspectiveCamera(64,4/3,.03,40);lens.position.set(0,.070,.20).applyMatrix4(LENS);lens.lookAt(SEAT[0]*.5,1.22,BACK)
  // This one has a good line. It stands at the back of the heap and looks towards the switch and the door. It shows what one would
  // go back to, from the beginning to the end and again; its knob winds it back
  const fond=list[TURNED[0]],film=tape.fond(),reel=Object.assign(document.createElement('canvas'),{width:mobile?240:320,height:mobile?180:240}),reelMap=new T.CanvasTexture(reel),play={at:0,back:false,since:1}
  reelMap.colorSpace=T.SRGBColorSpace;reelMap.generateMipmaps=false;reelMap.minFilter=T.LinearFilter;if(film)fond.feed=3
  function wind(dt){
    if(!film||fond.life<=0)return
    if(play.back){play.at-=dt*Math.max(5,film.long/2.6);if(play.at<=0){play.at=0;play.back=false}}else play.at=(play.at+dt)%film.long
    pictures.u.back.value=damp(pictures.u.back.value,play.back?1:0,9,dt);if((play.since+=dt)<.06)return
    play.since=0;film.draw(reel.getContext('2d'),reel.width,reel.height,play.at);reelMap.needsUpdate=true
  }
  const pictures=screens(list,{atlas,feeds:{live:lives[0].texture,late:lateMap,fond:reelMap},glass:all.glass,mobile});scene.add(pictures.mesh)
  const wall=great({...GREAT,glass:all.glass,mobile}),sky=wall;scene.add(wall.mesh)
  const redM=new T.MeshBasicMaterial({color:0xff2a18});put(new T.CylinderGeometry(.011,.011,.006,14),redM,.52,.345,3.700,PI/2)

  // --- the door, and the hole beside it: on the other side it is day
  const day=new T.MeshBasicMaterial({color:0xffffff}),glowPlane=put(new T.PlaneGeometry(dw-.03,dh),day,0,dh/2,FRONT-.052)
  const ten=await new Promise(done=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;done(t)};i.onerror=()=>done(new T.Texture());i.src=import.meta.env.BASE_URL+'demo/ten.jpg'})
  const holeM=new T.ShaderMaterial({name:'hole',uniforms:{map:{value:ten}},vertexShader:'varying vec3 at;varying vec2 v;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 at;varying vec2 v;uniform sampler2D map;void main(){vec3 d=normalize(at-cameraPosition);vec2 q=d.xy/max(.05,-d.z)*.5+.5;vec3 a=texture2D(map,clamp(q,.002,.998)).rgb;float e=length(v*2.-1.),far=smoothstep(.10,.9,length(at-cameraPosition));
      gl_FragColor=vec4(mix(pow(a,vec3(.80))*2.6,vec3(5.5,5.7,6.),far)*smoothstep(1.,.93,e),1.);}`}),hole=new T.Mesh(new T.CircleGeometry(.055,96),holeM);hole.position.set(HOLE[0],HOLE[1],FRONT+.004);scene.add(hole);{const r=new T.Mesh(new T.RingGeometry(.054,.070,96),new T.MeshBasicMaterial({color:0x0b0805}));r.position.set(HOLE[0],HOLE[1],FRONT+.006);scene.add(r)}
  const [mx,my,mz]=MACHINE,L0=mz-.49-FRONT,beam=new T.Mesh(new T.CylinderGeometry(.072,.050,L0,28,1,true),new T.ShaderMaterial({name:'beam',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},vertexShader:'varying vec3 at,n;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 at,n;uniform float t,k;void main(){float f=pow(abs(dot(normalize(cameraPosition-at),normalize(n))),1.6);float d=.75+.25*sin(at.z*9.+t*.6)*sin(at.z*23.-t*.4+at.y*40.);d*=smoothstep(.10,.75,distance(at,cameraPosition));gl_FragColor=vec4(vec3(.80,.90,1.)*f*d*.30*k*smoothstep(-11.34,-11.52,at.z),1.);}'}));beam.rotation.x=PI/2;beam.position.set(HOLE[0],HOLE[1],FRONT+L0/2);scene.add(beam)

  // In front of the hole hangs a pane of ground glass. An eye at the hole sees the other side as it is. But light that has come through a
  // small hole has crossed over: on anything it falls on, the same place stands on its head. Seen from here it is turned right round
  const pane=pieces.glass,HINGE=[2.235,1.30,FRONT+.31];pane.position.set(...HINGE);scene.add(pane);let shut=1,ajar=0
  const frostM=new T.ShaderMaterial({name:'ground glass',side:T.DoubleSide,uniforms:{map:{value:ten},k:{value:1},t:{value:0}},vertexShader:'varying vec2 v;varying vec3 at,n;void main(){v=position.xy;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec2 v;varying vec3 at,n;uniform sampler2D map;uniform float k;
      float r(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.11369,.13787));s+=dot(s,s.yzx+19.19);return fract((s.x+s.y)*s.z);}
      void main(){vec2 q=-v/.31;float c=1./sqrt(1.+dot(q,q));vec2 u=q*.5+.5;vec3 a=vec3(0.);
        // it is a hole and not a point: a little soft, more so towards the edge; and the glass has a grain
        float s=.0022+.0030*dot(q,q);for(int i=0;i<9;i++){float h=float(i)*2.39996,l=sqrt((float(i)+.5)/9.);a+=texture2D(map,clamp(u+vec2(cos(h),sin(h))*l*s*(1.6+r(v*4100.)),.002,.998)).rgb;}a/=9.;
        a=pow(a,vec3(1.38))*3.3*mix(1.,c*c*c,.6)*vec3(1.02,1.,.94)*(.93+.14*r(floor(v*2600.)));
        // brightest where one looks through it towards the hole
        vec3 e=normalize(cameraPosition-at),b=normalize(at-vec3(${HOLE[0].toFixed(3)},${HOLE[1].toFixed(3)},${FRONT.toFixed(3)}));float hot=pow(max(0.,dot(e,b)),24.)*exp(-dot(v,v)*46.);
        gl_FragColor=vec4((a*(.72+.28*abs(dot(e,n)))+vec3(.9,.95,1.)*hot*.10)*k+vec3(.012,.013,.013)*(1.-k*.5),1.);}`})
  {const m=new T.Mesh(new T.PlaneGeometry(.502,.402),frostM);m.position.x=-.285;m.name='ground glass';pane.add(m)}
  // Push the pane aside and there is nothing for it to fall on but the room: the walls, the floor and the dead sets have the other
  // side on them, upside down, and what stands in between throws its shadow into it
  const upturned=canvasMap(mobile?512:1024,mobile?512:1024,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);if(!ten.image)return;g.translate(0,h);g.scale(1,-1);g.filter='contrast(1.55) brightness(1.25) saturate(1.35) blur('+(w/1024*1.2)+'px)';g.drawImage(ten.image,0,0,w,h)});upturned.anisotropy=1
  const obscura=new T.SpotLight(0xffffff,0,0,PI/4,.18,0);obscura.map=upturned;obscura.position.set(HOLE[0],HOLE[1],FRONT+.03);obscura.target.position.set(HOLE[0],HOLE[1],0);obscura.castShadow=true;obscura.shadow.mapSize.setScalar(mobile?1024:2048);obscura.shadow.camera.near=.9;obscura.shadow.camera.far=22;obscura.shadow.bias=-.0004;obscura.shadow.normalBias=.02;obscura.shadow.radius=2;obscura.shadow.autoUpdate=false;obscura.shadow.needsUpdate=true;scene.add(obscura,obscura.target)
  all.root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});for(const g of [...doors,lever])g.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
  // the lens has light on it as long as there is day on the other side of the wall
  const shine=new T.PointLight(0xdfeaff,.95,3.6,1.6);shine.position.set(mx-.03,HOLE[1]+.03,mz-.72);scene.add(shine)
  // what falls on the lines and the floor before the ones that look this way
  const spill=new T.PointLight(0xffe2cc,0,3.4,1.7);{const v=new T.Vector3(fond.screen[0],fond.screen[1]+.1,.62).applyMatrix4(fond.at);spill.position.copy(v)}scene.add(spill)
  const facing=list.filter(q=>q!==fond&&q!==front&&(q.back||q.turned)&&new T.Vector3(0,0,1).transformDirection(q.at).dot(new T.Vector3(...LEVER).sub(q.place).normalize())>.3).sort((a,b)=>b.place.distanceTo(fond.place)-a.place.distanceTo(fond.place))
  // --- walking
  const solid=[[-.50,-.90,.62,-.24],[-1.86,3.68,1.86,4.1],[SEAT[0]-.32,SEAT[1]-.32,SEAT[0]+.32,SEAT[1]+.36],[mx-.48,mz-.52,mx+.48,mz+.62]];for(let k=-9;k<=9;k++){const z=k/9*(HEAP.rz+.16),w=(HEAP.rx+.16)*Math.sqrt(Math.max(0,1-(z/(HEAP.rz+.22))**2));solid.push([Math.max(-2.56,HEAP.x-w),HEAP.z+z-.14,Math.min(W/2,HEAP.x+w+.6),HEAP.z+z+.14])}
  solid.push([-2.60,-6.76,-2.54,-.84])        // the rack by the wall: under it one can walk
  // where the lines lie in heaps one does not go: there is a way beside them, as far as the door
  for(let z=-9.9;z<-6.8;z+=.31)solid.push([-2.60-(6.75+z)*.862+.22,z,W/2,z+.31]);solid.push([-2.05,-7.0,W/2,-5.4],[mx-.48,mz+.6,mx+.48,-9.9],[mx+.48,-10.25,W/2,-9.9],[2.72,-2.6,W/2,-.72])
  p.obstacles=solid;p.pace=()=>.78
  let last_=true,t0=null,cut=null,dead=false,out=false,seen=1,heard=0,gone_=12,sound=()=>{},sat=false,window_=1
  const ray_=new T.Ray(),hitAt=new T.Vector3(),power=[0,0,0],full=[0,0,0],all_=all,LIT={sets:23,great:7.5,lamp:150,gap:14,day:1100,upturned:3.6},tune={bright:1,colour:1,roll:0,room:1,world:1,sky:0}
  for(const q of list)full[q.band]+=q.power
  const meet=ray=>{let best=null,d=1e9;list.forEach(q=>{ray_.copy(ray.ray).applyMatrix4(q.inv);const h=ray_.intersectBox(q.box,hitAt);if(!h)return;const w=h.applyMatrix4(q.at).distanceTo(ray.ray.origin);if(w<d){d=w;best=q}});return best&&d<6?{q:best,d}:null}
  // things one can put a hand to: where, how large, from how far
  const things_=[
    ...knobs.map((k,i)=>({at:k.at,r:.070,reach:3.2,act(){k.n=(k.n+1)%3;return {tone:'knob'}},name:'knob'+i})),
    {name:'chair',at:new T.Vector3(SEAT[0],.62,SEAT[1]),r:.42,reach:3,act:()=>{sat=true;return {tone:'sit',sit:{at:[SEAT[0],1.14,SEAT[1]],to:[.25,1.60,-3],up:[SEAT[0]-.62,1.55,SEAT[1]-.45]}}}},
    {name:'lever',at:new T.Vector3(LEVER[0]-.12,LEVER[1]+.12,LEVER[2]),r:.42,reach:3,act:()=>dead?null:(pull(),{tone:'lever'})},
    {name:'glass',at:new T.Vector3(HOLE[0],HOLE[1],HINGE[2]),r:.27,reach:3.0,act(){shut=1-shut;return {tone:'knob'}}},
    {name:'hole',at:new T.Vector3(HOLE[0],HOLE[1],FRONT+.02),r:.13,reach:2.6,act:()=>({tone:'',sit:{watch:[HOLE[0],HOLE[1],FRONT+.004],at:[HOLE[0],HOLE[1],FRONT+.075],to:[HOLE[0]-.02,HOLE[1]+.01,FRONT-4],up:[HOLE[0]-.75,1.55,FRONT+.95]}})}]
  // The way out is shut as long as the sets are on. Who pushes at the door finds that out, and light goes over the handle of the switch
  let shake=9,gap=0,known=false;const nudge=nudges(scene,{amp:.7}),lock={sound:null,show:true,get open(){return dead},tried(){nudge.urge();shake=0},
    // whoever has been here finds it ajar
    known(){known=true},
    skip(){if(dead)return;dead=true;cut=99;window_=0;gap=1;for(const q of list){q.want=q.life=0;q.wait=0;q.fresh=true}lever.rotation.z=1.95}}
  nudge.add(lever,{near:3.6,door:true,when:()=>!dead})
  // One pulls, and all of it goes: from the machine outwards, set after set, and last of all the one thing nobody had counted among them
  function pull(){dead=true;cut=0;for(const q of list){q.want=0;q.wait=reduced?0:.25+(q.place.z-(HEAP.z-HEAP.rz))*.50+q.seed*.45}front.wait=reduced?0:3.35;
    // those one has before one's eyes at the switch go slowly, one after the other, and the good one after all of them
    if(!reduced)facing.forEach((q,i)=>q.wait=.9+i*.47)
    if(film){fond.wait=reduced?.2:6.5;last_=false}}
  // Whoever sits down sees them change by themselves, each between how it was and how it was not. Every set has a time of its own to begin with.
  // They pull at one another, a little and then more (as clocks do that hang on one wall), until all of them change at once.
  // Then that is once in a second and a half: slow enough for anybody's eyes
  const crowd=list.map((q,i)=>({q,i})).filter(o=>!o.q.back&&!o.q.feed),TURN=reduced?.8:2*PI/3,rnd=random(41);let low=false, swap=null
  function flicker(t,dt){
    if(low&&!dead&&!swap)swap={t:-1.6,kept:crowd.map(o=>o.q.mode||0),heard:-1,o:crowd.map(o=>({a:rnd()*2*PI,w:TURN*(.35+1.9*rnd()),side:-1}))}
    if(!swap)return
    if(!low||dead){crowd.forEach((o,k)=>{o.q.mode=swap.kept[k];o.q.fresh=true});swap=null;return}
    if((swap.t+=dt)<0)return
    const pull=clamp(swap.t/13.4,0,1);let x=0,y=0,n=0;for(const o of swap.o){x+=Math.cos(o.a);y+=Math.sin(o.a)}x/=crowd.length;y/=crowd.length;const r=Math.hypot(x,y),mean=Math.atan2(y,x)
    swap.together=r;swap.o.forEach((o,k)=>{o.a+=dt*(lerp(o.w,TURN,pull)+pull*pull*3.4*r*Math.sin(mean-o.a));if(swap.t<k%23*.12)return;const s=Math.cos(o.a)<0?1:0;if(s===o.side)return;o.side=s;n++;const {q,i}=crowd[k];q.mode=s?2:3;pictures.set(i,q.life,q.mode,reduced?t-1:t)})
    if(n&&t-swap.heard>.09){swap.heard=t;sound('knob',clamp(.12+.9*n/crowd.length,0,.8),front.place)}
  }
  function tick(t,cam,transit){
    const dt=clamp(t-(t0??t),0,.1);t0=t;const c=cam.position,was=tune.roll;if(cut!=null)cut+=dt
    pictures.u.t.value=t;sky.u.t.value=t;beam.material.uniforms.t.value=t
    // when one gets up out of the chair they all stop for a moment
    if(sat&&c.y<1.3)low=true;if(low&&c.y>1.45&&!transit){sat=low=false;pictures.u.jolt.value=1;pictures.u.still.value=1.6;if(!dead)sound('hiss')}
    flicker(t,dt);all_.time()
    pictures.u.jolt.value=Math.max(0,pictures.u.jolt.value-dt*2.2)
    let fading=null,live_=0,all=0;power.fill(0);list.forEach((q,i)=>{if(!q.back)all++;if((q.wait-=dt)<=0){const v=q.life+clamp(q.want-q.life,-dt*3.4,dt*2.8);if(v!==q.life||q.fresh){if(!q.back&&q.life>v)fading=q.place;q.life=v;q.fresh=false;pictures.set(i,v,q.mode||0)}}if(!q.back)live_+=q.life;power[q.band]+=q.life*q.power*(q===fond&&dead?1+1.5*smoothstep(cut,3,5.5):1)});spill.intensity=.75*fond.life+.5*facing.reduce((k,q)=>k+(q.turned?q.life:0),0)/Math.max(1,TURNED.length-1);if(!last_&&fond.wait<=0){last_=true;sound('pop',1.5,fond.place)}wind(dt)
    const k=live_/all;seen=damp(seen,k,8,dt);if(Math.abs(seen-heard)>.03||(seen<.01&&heard)){heard=seen<.01?0:seen;sound('hum',heard)}
    if(dead){const n=Math.round(k*12);if(n<gone_){gone_=n;sound('pop',1,fading)}if(window_===1&&cut>END)sound('dark')}
    // the window is the last
    if(dead&&cut>END)window_=Math.max(0,window_-dt*2.6);sky.u.on.value=window_;sky.u.after.value=dead&&window_<=0?Math.exp(-(cut-END-.4)*.10):0
    // the lamp goes a moment later: there was a little left in it
    const lamp=dead?clamp(1-(cut-4.1)*1.4,0,1)*(.6+.4*Math.sin(cut*41)*Math.sin(cut*17)):1+.02*Math.sin(t*50)
    // knobs. The first turn is the picture's, the second is everybody's
    knobs.forEach(q=>{q.turn=damp(q.turn,q.n*1.15,9,dt);q.g.rotation.z=-q.turn})
    const [b1,b2,b3]=knobs.map(q=>q.n);tune.bright=damp(tune.bright,b1?2.3:1,4,dt);tune.room=damp(tune.room,b1===2&&!dead?2.6:1,1.6,dt);tune.colour=damp(tune.colour,b2?0:1,1.4,dt);tune.world=damp(tune.world,b2===2?0:1,.9,dt)
    tune.roll=b3?(tune.roll+dt*.24)%1:damp(tune.roll,tune.roll>.5?1:0,4,dt);if(!b3&&(tune.roll>.999||tune.roll<.001))tune.roll=0
    tune.sky=b3===2?(tune.sky+dt*.24)%1:damp(tune.sky,tune.sky>.5?1:0,4,dt);if(b3!==2&&(tune.sky>.999||tune.sky<.001))tune.sky=0
    pictures.u.tune.value.set(tune.bright,tune.colour,tune.roll);sky.u.roll.value=tune.sky;renderer.domElement.style.filter=tune.world<.995?`grayscale(${(1-tune.world).toFixed(3)})`:''
    // the light in the room is the light of what is on: three groups of sets, the great one, the lamp, and the day under the door
    const fl=n=>1+.045*Math.sin(t*(19+n*3.1)+n)+.035*Math.sin(t*(11.3-n*1.7)+n*2.1)+.03*Math.sin(t*(37+n*5))+.05*Math.sin(t*.9+n*1.9),bright=LIT.sets*tune.room
    ;['A','B','C'].forEach((n,i)=>{const k=bright*fl(i)*power[i]/full[i];lamps[n].set(k*.94,k*1.02,k*1.12)})
    lamps.window.set(.80,.92,1.10).multiplyScalar(LIT.great*window_*tune.room*(1+.02*Math.sin(t*23)));lamps.lamp.set(1,.62,.32).multiplyScalar(LIT.lamp*lamp)
    pictures.u.gain.value=.10+.9*seen;const haze=.10+.90*seen;p.air=[.010*haze*tune.room,.020*haze*tune.room,.022*haze*tune.room];p.fog=lerp(.008,.016,haze);bulbM.color.setRGB(1,.70,.40).multiplyScalar(.02+7*lamp);signM.color.setRGB(1,.80,.52).multiplyScalar(dead?.02:1.6);redM.color.setRGB(1,.10,.05).multiplyScalar(window_>.5?2:.02)
    // and the light under the door, which was there all the time
    const night=dead?smoothstep(cut,END-2,END+2):0;day.color.setRGB(.94,.97,1).multiplyScalar(lerp(1.4,6,night));lamps.door.set(.94,.97,1).multiplyScalar(lerp(LIT.gap,LIT.day,night));all_.update()
    pictures.u.shine.value.set(.12+.88*Math.max(seen,window_*.5),.15+.85*lamp);sky.u.shine.value=.06+.94*seen*tune.room;for(const q of knobs)q.sign.material.color.setScalar(.05+.30*Math.max(seen,window_)*tune.room)
    // the pane turns on its hinge. While it hangs before the hole the machine gets what light comes through it, which is less
    ajar=reduced?1-shut:damp(ajar,1-shut,4.2,dt);if(Math.abs(ajar-1+shut)<.0005)ajar=1-shut;pane.rotation.y=ajar*3.02;const lit_=1-smoothstep(ajar,.02,.40);frostM.uniforms.k.value=lit_*(dead?lerp(1,.80,night):1);beam.material.uniforms.k.value=lerp(1,.42,lit_);shine.intensity=.95*lerp(1,.45,lit_);obscura.intensity=smoothstep(ajar,.25,1)*lerp(LIT.upturned*.45,LIT.upturned,night)
    {const g=things_.find(q=>q.name==='glass'),a=pane.rotation.y;g.at.set(HINGE[0]-.285*Math.cos(a),HINGE[1],HINGE[2]+.285*Math.sin(a));g.r=shut?.27:.20;things_.find(q=>q.name==='hole').reach=shut?0:2.6}
    lever.rotation.z=damp(lever.rotation.z,dead?1.95:0,dead?9:20,dt)
    p.exposure=damp(p.exposure,(dead?1.45:1.02)*lerp(1,1.5,(tune.room-1)/1.6),1.0,dt)
    if(dead&&!looked&&cut>END+1.8){looked=true;again=true}
    if(dead&&c.z<FRONT+.62&&Math.abs(c.x)<.6&&!transit)out=true      // when it is shut, main.js tries the door, and lets it be heard
    // it rattles; and when it gives it stands open by a finger
    shake+=dt;gap=damp(gap,known||dead&&cut>END+.6?1:0,1.6,dt);if(!transit){const j=shake<.6?.0032*Math.sin(shake*72)*Math.exp(-shake*8):0;doors.forEach((d,i)=>d.position.x=(i?1:-1)*.012*gap+j)}
    nudge(t,cam,transit)
  }
  tick.see=(canvas,ms)=>{if(late.push(canvas,ms)){lateMap.needsUpdate=true;pictures.u.lateOn.value=1}}
  let n=0,again=true,looked=false
  function before(r){
    if(again&&!list.some(q=>q.fresh)){again=false;all.look(scene,[pictures.u,wall.u])}
    if(window_>0)wall.draw(r)
    // the camera on the set looks at the chair, and what is behind the chair
    if(n++%(mobile?6:3)===0){const old=r.getRenderTarget(),au=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;lives.reverse();r.setRenderTarget(lives[0]);r.clear();r.render(scene,lens);r.setRenderTarget(old);r.shadowMap.autoUpdate=au;pictures.u.live.value=lives[0].texture}
  }
  const near_=ray=>{let best=null,d=1e9,e=9;for(const q of things_){const o=ray.ray.origin,l=q.at.clone().sub(o),a=l.dot(ray.ray.direction);if(a<0||a>q.reach)continue;const h=l.addScaledVector(ray.ray.direction,-a).length();const k=h/q.r+a*.02;if(h<q.r&&k<e){e=k;d=a;best=q}}return best&&{q:best,d}}
  let veil=null
  const gear={
    speaks:true,listen:true,get crowd(){return swap&&{t:swap.t,together:swap.together,fake:swap.o.filter(o=>o.side===1).length,of:crowd.length}},anchors:{tv:new T.Vector3(HEAP.x,HEAP.h*.45,HEAP.z)},lock,set sound(f){sound=f},
    hit(ray,only){
      const a=near_(ray),b=meet(ray);if(a&&(!b||a.d<b.d+.35||b.q===front)){
        if(only)return a.q
        const hit=a.q.act()
        if(hit)hit.source=a.q.at
        return hit
      }
      if(!b||b.q===front||b.q.back||dead)return null;if(only)return b.q
      // one turn, and there is nothing but snow. Another, and it is the same room; only it was not like that. Another, and it was
      const q=b.q;if(q===fond&&film){if(play.back||play.at<.4)return null;play.back=true;return {tone:'rewind',source:q.place}}
      q.mode=(q.mode||0)%3+1;q.fresh=true;return {tone:q.mode===1?'snow':'knob',source:q.place}
    },
    out:()=>out&&!(out=false),
    leave(s,from,cam,hurry,rear){
      const at=from.position.z<FRONT+2.5,open=at?smoothstep(s,.0,1.5):0;doors.forEach((d,i)=>d.position.x=(i?1:-1)*lerp(.012*gap,.72,open))
      // out of the dark one cannot see what one walks into: only that it is bright
      if(dead&&at&&!rear){
        tape.white=true;cam.position.x=lerp(from.position.x,0,smoothstep(s,0,1.6));cam.position.z=lerp(from.position.z,FRONT-.05,smoothstep(s,.5,2.7));p.exposure=1.45*(1+9*smoothstep(s,.3,2.4));day.color.setRGB(.94,.97,1).multiplyScalar(12+40*smoothstep(s,0,2))
        veil??=Object.assign(document.createElement('div'),{id:'veil'});if(!veil.isConnected){veil.style.cssText='position:fixed;inset:0;background:#fbfdff;opacity:0;pointer-events:none;z-index:40';document.body.append(veil)}veil.style.opacity=smoothstep(s,1.1,2.7);return {lids:1,daze:0,done:s>2.8}}
      const k=Math.max(smoothstep(s,.4,1.7),hurry!=null?clamp((s-hurry)/.4,0,1):0);if(at&&!rear)cam.position.z=lerp(from.position.z,FRONT-.05,smoothstep(s,.3,1.8));return {lids:1-k,daze:.5*k,done:k>=1}
    }
  }
  // the page asks every room for a sun
  const sun=new T.DirectionalLight(0xffffff,0);sun.castShadow=true;sun.shadow.mapSize.set(16,16);sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;scene.add(sun,sun.target)
  return {scene,doors,back:null,sun,p,tick,volume:null,above:null,before,gear,live:{say:(n,l)=>sound(n,l),tape,fond,facing,film,play,list,pictures,front,knobs,late,tune,LIT,all,look(){again=true},things:things_,sky,aim(cam,x,y){const r=new T.Raycaster();r.setFromCamera({x,y},cam);return gear.hit(r,true)},get dead(){return dead},get cut(){return cut},get window(){return window_}},
    async ready(){tick(0,lens,true);const like=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),old=renderer.getRenderTarget();renderer.setRenderTarget(like);const done=prepare(renderer,[scene,lens]);renderer.setRenderTarget(old);await done;like.dispose()},
    dispose(){renderer.domElement.style.filter='';lives.forEach(t=>t.dispose());ten.dispose();lateMap.dispose();reelMap.dispose();pictures.u.sheet.value.dispose();pictures.life.dispose();wall.dispose();all.dispose();print.dispose();scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose()}})}}
}
