import * as T from 'three'
import {objects} from './objects.js'
import {random} from './plan.js'
import {breath} from './turns.js'
import {wood,field} from './treeline.js'
import {columbia,orbiterAlone} from './bedroomOrbiter.js'

// What he taped in June and in July: off the air, on the long-play setting.
// Both are small scenes that are filmed while one watches, on to a picture 288 by 216.
const W=288,H=216,Q=Math.PI/2,{clamp,lerp}=T.MathUtils,ease=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const LAUNCH=48,LANDING=44,IGNITION=14

// The same kits that stand in the room, at ninety times the size: metres, nose +y
const LIFE=90,real=(g,parent)=>{g.scale.setScalar(LIFE);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;const m=o.material;m.side=T.DoubleSide;if(m.metalness>.2)m.metalness=.0;m.envMapIntensity=0}});parent.add(g);return g}
const puff=()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.45,'#ffffffa8');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const domeOf=(low,high,sun)=>{const m=new T.Mesh(new T.SphereGeometry(9000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{low:{value:new T.Color(...low)},high:{value:new T.Color(...high)},deep:{value:0}},vertexShader:'varying vec3 q;void main(){q=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 q;uniform vec3 low,high;uniform float deep;void main(){vec3 c=mix(low,high,smoothstep(-.02,.45,q.y));c=mix(c,vec3(.02,.05,.19),deep);gl_FragColor=vec4(c,1.);}'}));return m}

function launchFilm(){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(5,W/H,20,16000),sky=domeOf([.62,.72,.80],[.16,.36,.72]);s.add(sky)
  s.add(new T.HemisphereLight(0xbfd4ee,0x6d6a55,1.5));const sun=new T.DirectionalLight(0xffe8c8,3.4);sun.position.set(-.6,.7,.6);s.add(sun)
  const ground=objects(s,'Pad'),r=random(4);ground.box(0x9a9a92,0,-5,0,90,8,70);ground.box(0x86867f,0,-1.6,0,46,3,42)
  // the tower
  for(const [x,z] of [[17,-6],[25,-6],[17,2],[25,2]])ground.box(0x8c5a45,x,40,z,.9,84,.9);for(let i=0;i<13;i++){ground.box(0x8c5a45,21,3+i*6.4,-2,9,.7,9);ground.box(0x7c5040,21,6.2+i*6.4,2.2,.5,8.6,.5,0,'paint',[0,0,i%2?.9:-.9])}
  ground.box(0x9b6650,12,46,-2,10,1.6,2);ground.box(0x9b6650,11,58,-2,12,1.2,1.6);ground.box(0xd8d8d2,21,88,-2,.6,14,.6)
  ground.cyl(0xe8e8e2,-120,38,-180,9,9,8);ground.cyl(0xb8b8b2,-120,14,-180,1.6,2.4,44);
  // what is behind it: scrub and pine and a few palms, the lagoon, and miles of the same
  field(s,{y:-8.95,w:9000,d:5000,seed:5,tile:70});const lagoon=new T.Mesh(new T.PlaneGeometry(9000,46).rotateX(-Q),new T.MeshBasicMaterial({color:0x7f97ab}));lagoon.position.set(0,-8.9,-236);s.add(lagoon)
  wood(s,71,{y:-9.2,z:-1500,width:4200,height:34,far:.62,haze:[182,198,208],tall:.72,palms:0});wood(s,72,{y:-9.2,z:-900,width:3000,height:30,far:.36,haze:[176,192,200],palms:2});wood(s,73,{y:-9.2,z:-430,width:2200,height:27,far:.12,palms:9});wood(s,74,{y:-9.4,z:-150,width:1600,height:11,far:.04,tall:.7,palms:0})
  ground.finish()
  const v=new T.Group();s.add(v);real(columbia(),v).position.y=1.2;v.rotation.y=.55
  const flames=new T.Group();v.add(flames);const hot=new T.MeshBasicMaterial({color:new T.Color(3.4,2.5,1.4),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  const cones=[[-6.48,-3.42,2.6,40,1.4],[6.48,-3.42,2.6,40,1.4],[0,1.1,2.0,15,6.2]].map(([x,z,w,l,y])=>{const m=new T.Mesh(new T.ConeGeometry(w,l,18,1,true).rotateX(Math.PI).translate(0,-l/2,0),hot);m.position.set(x,y,z);flames.add(m);return m})
  const tex=puff(),glare=new T.Sprite(new T.SpriteMaterial({map:tex,color:new T.Color(1.5,.95,.45),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));glare.position.set(0,-10,-5);flames.add(glare)
  // smoke: each has its moment of birth; where it began follows from that
  const n=1100,birth=new Float32Array(n),seed=new Float32Array(n*3);for(let i=0;i<n;i++){birth[i]=i<240?-1+r()*4.5:2+30*((i-240)/(n-240));seed.set([r(),r(),r()],3*i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('birth',new T.BufferAttribute(birth,1));g.setAttribute('seed',new T.BufferAttribute(seed,3))
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},map:{value:tex},px:{value:1}},vertexShader:`attribute float birth;attribute vec3 seed;uniform float t,px;varying float a,lit,hot;
    float high(float s){s=max(0.,s-1.2);return 3.1*s*s;}
    void main(){float age=t-birth;vec3 p;float side=seed.x<.5?-1.:1.;
      if(birth<3.6){float k=1.-exp(-age*.62);p=vec3(side*(6.+150.*k*(.35+.65*seed.y)),-4.+46.*k*seed.z*seed.z+10.*k*sin(seed.y*9.),(seed.z-.5)*70.*k+22.*k);}
      else{p=vec3((seed.x-.5)*(14.+age*8.),high(birth)-26.-9.*min(age,1.)+(seed.y-.5)*24.,(seed.z-.5)*(9.+age*7.));p.x+=age*1.5;}
      a=age<0.?0.:smoothstep(0.,.35,age)*(birth<3.6?.92-.015*age:.9*exp(-age*.045));hot=birth<3.6?exp(-age*1.7):exp(-age*2.6);lit=.5+.5*seed.y;
      vec4 q=modelViewMatrix*vec4(p,1.);float size=(birth<3.6?20.+34.*(1.-exp(-age*.5)):23.+age*7.5)*(.7+.6*seed.z);gl_PointSize=age<0.?0.:clamp(px*size/-q.z,0.,150.);gl_Position=projectionMatrix*q;}`,
    fragmentShader:`uniform sampler2D map;varying float a,lit,hot;void main(){vec2 q=gl_PointCoord;float k=texture2D(map,q).a;vec3 c=mix(vec3(.44,.43,.46),vec3(1.0,.96,.90),clamp(lit*.6+.75-q.y*.95,0.,1.));c+=vec3(1.6,.75,.22)*hot;gl_FragColor=vec4(c,k*a);if(gl_FragColor.a<.01)discard;}`})
  const smoke=new T.Points(g,m);smoke.frustumCulled=false;s.add(smoke)
  const at=new T.Vector3(),eye=new T.Vector3()
  return {scene:s,cam,length:LAUNCH,frame(t){
    const e=t-IGNITION,rise=Math.max(0,e-3.2),h=e>2?3.1*Math.max(0,e-3.2)**2:0;v.position.y=h;v.position.x=.02*h*ease(e,9,20);v.rotation.y=.55+1.9*ease(e,8.5,14);v.rotation.z=-.10*ease(e,10,24)
    flames.visible=e>-2.4;const f=1+.16*Math.sin(t*71)+.1*Math.sin(t*113);cones[0].visible=cones[1].visible=e>1.9;cones.forEach((c,i)=>c.scale.set(1,f*(i<2?1.25:ease(e,-2.4,-1)),1));glare.scale.setScalar((e>1.9?64:20)*f)
    m.uniforms.t.value=e-.9;sky.material.uniforms.deep.value=.72*ease(e,14,27)
    if(t<9){cam.fov=5.6-.12*t;eye.set(-190,14,1180);at.set(6,34,0)}
    else if(t<IGNITION+1.7){cam.fov=2.7;eye.set(-520,10,900);at.set(0,14,0)}
    else if(e<12){cam.fov=lerp(4.9,6.2,ease(e,2,12));eye.set(-190,14,1180);at.set(4+v.position.x,30+h*.985,0)}
    else{cam.fov=lerp(5.6,2.6,ease(e,12,20));eye.set(700,30,1500);at.set(v.position.x,h+4-Math.max(0,e-20)*3,0)}
    // whoever holds the camera is doing his best
    const j=(e>2?1:.35)*cam.fov/5;at.x+=j*(1.3*Math.sin(t*1.7)+.7*Math.sin(t*4.1));at.y+=j*(1.2*Math.sin(t*1.3+1)+.8*Math.sin(t*5.3))
    cam.position.copy(eye);cam.lookAt(at);cam.updateProjectionMatrix();m.uniforms.px.value=H/(2*Math.tan(cam.fov*Math.PI/360))
    return {cut:Math.min(...[0,9,IGNITION+1.7,IGNITION+12].map(k=>t>=k?t-k:9)),end:ease(t,LAUNCH-2.4,LAUNCH-2.2)}
  },dispose(){tex.dispose();s.traverse(o=>{o.geometry?.dispose?.();o.material?.map?.dispose?.();o.material?.dispose?.()})}}
}
function landingFilm(){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(5,W/H,5,16000);s.add(domeOf([.74,.80,.84],[.30,.50,.80]));s.fog=new T.Fog(0xb9c7cf,700,4200)
  s.add(new T.HemisphereLight(0xc9dcf2,0x75795c,1.7));const sun=new T.DirectionalLight(0xfff0d8,3.1);sun.position.set(.3,.8,.7);s.add(sun)
  const b=objects(s,'Runway'),r=random(6);b.box(0xa9a79f,0,-.09,0,6000,.1,91);for(const z of [-43,43])b.box(0xe9e7df,0,-.03,z,6000,.05,1);for(let i=-60;i<60;i++)b.box(0xe9e7df,i*48,-.03,0,28,.05,1);for(let i=0;i<60;i++)b.box(0x55534e,-900+r()*1400,-.032,(r()-.5)*30,60+r()*120,.03,.7+r())
  b.finish();field(s,{y:-.06,w:9000,d:2600,seed:9,base:[112,120,70],tile:64});const canal=new T.Mesh(new T.PlaneGeometry(9000,30).rotateX(-Q),new T.MeshBasicMaterial({color:0x8ea3b2}));canal.position.set(0,-.03,-216);s.add(canal)
  wood(s,81,{y:-.4,z:-1200,width:7000,height:36,far:.60,haze:[188,200,206],tall:.7,palms:0});wood(s,82,{y:-.4,z:-560,width:5600,height:26,far:.32,haze:[182,194,198],palms:3});wood(s,83,{y:-.4,z:-300,width:9200,height:19,far:.10,palms:10})
  s.traverse(o=>o.isMesh&&(o.receiveShadow=o.castShadow=false))
  const v=new T.Group(),body=new T.Group();s.add(v);v.add(body);const o=new T.Group();body.add(o);real(orbiterAlone(),o).position.set(0,-23.6,-1.2);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),new T.Vector3(-1,0,0),new T.Vector3(0,1,0)))   // nose to -x, belly down
  const legs=new T.Group();body.add(legs);const lb=objects(legs,'Gear');for(const [x,z] of [[4,-3.6],[4,3.6],[-13,0]]){lb.cyl(0xdcdcd6,x,-3.4,z,.18,.18,3.2);for(const k of [-.45,.45])lb.cyl(0x1b1b1d,x,-5,z+k,.62,.62,.4,'vinyl',[Q,0,0])}lb.finish()
  const blob=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:puff(),color:0x20241c,transparent:true,opacity:.55,depthWrite:false}));blob.rotation.x=-Q;s.add(blob)
  const chute=new T.Group();s.add(chute);const canopy=new T.Mesh(new T.SphereGeometry(6,22,10,0,6.3,0,Q),new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true}));{const p=canopy.geometry.attributes.position,c=[];for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),q=Math.floor((a+Math.PI)/Math.PI*5)%2,k=p.getY(i)>5.2;c.push(...(k?[.75,.2,.12]:q?[.96,.95,.92]:[.75,.2,.12]))}canopy.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))}canopy.rotation.z=-Q;chute.add(canopy)
  const lines=objects(chute,'Lines');for(let i=0;i<8;i++){const a=i*Math.PI/4;lines.wire(0xe8e6da,[[0,6*Math.cos(a),6*Math.sin(a)],[-24,0,0]],.05,'paint',2,4)}lines.finish()
  const tex=puff(),dust=Array.from({length:26},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:tex,color:0xdadada,transparent:true,depthWrite:false}));s.add(m);return {m,s:[r(),r(),r()],i}})
  // down the glide path, a flare, and then the ground
  const TOUCH=17,x=t=>t<TOUCH?(TOUCH-t)*92:-(t-TOUCH<17?92*(t-TOUCH)-2.7*(t-TOUCH)**2:783.7),y=t=>{const q=Math.max(0,TOUCH-t);return .9*q*q*.42+q*.7}
  const at=new T.Vector3(),eye=new T.Vector3()
  return {scene:s,cam,length:LANDING,frame(t){
    const X=x(t),Y=y(t),d=t-TOUCH;v.position.set(X,Y+5.6,0);const nose=lerp(lerp(.10,.19,ease(d,-6,-1)),0,ease(d,5,9.5));body.rotation.z=-nose;v.position.y+=nose*4
    legs.scale.y=ease(d,-8.5,-5.6)+.001;legs.visible=d>-8.5;blob.position.set(X+3-Y*.4,.02,-Y*.3);blob.scale.set(40+Y*.3,26+Y*.2,1);blob.material.opacity=.6*Math.exp(-Y*.02)
    const open=ease(d,6.4,7.2)*.35+.65*ease(d,8.6,9.8),gone=ease(d,15.5,16.4);chute.visible=d>6.4&&gone<1;chute.position.set(X+46,Y+8+1.1*Math.sin(t*2.3)-5*gone,1.6*Math.sin(t*1.7));canopy.scale.set(Math.max(.12,open),.9,Math.max(.12,open));canopy.scale.x=canopy.scale.z=Math.max(.14,open)
    for(const q of dust){const a=d-q.s[0]*.5-(q.i%2?0:.05),k=ease(a,0,.15)*Math.exp(-a*.75);q.m.visible=a>0&&k>.01;q.m.position.set(6-q.s[0]*40+a*-14*Math.exp(-a),1+a*2.6*q.s[1]+q.s[1]*2,(q.i%2?-3.6:3.6)+(q.s[2]-.5)*4);q.m.scale.setScalar(4+a*7);q.m.material.opacity=.8*k}
    if(t<11.5){cam.fov=lerp(1.7,2.7,t/11.5);eye.set(-900,8,1250);at.set(X,Y+4,0)}
    else if(t<21.5){cam.fov=lerp(5.2,4.6,ease(t,11,21));eye.set(-190,5,620);at.set(X-3,Y+4.5,0)}
    else if(t<30){cam.fov=2.9;eye.set(-2100,9,240);at.set(X+16,Y+5,0)}
    else{cam.fov=lerp(9.5,8.2,ease(t,31,42));eye.set(-930,6,420);at.set(X+26,Y+5.5,0)}
    const j=cam.fov/5;at.x+=j*(.9*Math.sin(t*1.9)+.5*Math.sin(t*4.7));at.y+=j*(.6*Math.sin(t*1.5+2)+.45*Math.sin(t*5.1));cam.position.copy(eye);cam.lookAt(at);cam.updateProjectionMatrix()
    return {cut:Math.min(...[0,11.5,21.5,30].map(k=>t>=k?t-k:9)),end:ease(t,LANDING-1.9,LANDING-1.7)}
  },dispose(){tex.dispose();s.traverse(o=>{o.geometry?.dispose?.();o.material?.map?.dispose?.();o.material?.dispose?.()})}}
}

export function tapes(renderer){
  const target=mips=>new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,generateMipmaps:mips,minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,samples:mips?0:4})
  const raw=target(false),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{pic:{value:raw.texture},t:{value:0},cut:{value:9},end:{value:0},wind:{value:0},code:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D pic;uniform float t,cut,end,wind;
      float sq(float x){return x*x;}float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.54);}
      vec3 y(vec3 c){return vec3(dot(c,vec3(.30,.59,.11)),dot(c,vec3(.6,-.28,-.32)),dot(c,vec3(.21,-.52,.31)));}
      vec3 at(vec2 p){return pow(clamp(texture2D(pic,p).rgb,0.,4.),vec3(1.));}
      void main(){
        float row=floor(v.y*216.),k=floor(t*24.);vec2 p=v;
        // long play: the edges of things breathe, the last lines slip, and colour comes late
        p.x+=(h(vec2(row,k))-.5)*.0034+.0016*sin(row*.21+t*5.);float skew=smoothstep(.052,.0,v.y);p.x+=skew*(.055+.02*sin(t*9.));
        float band=exp(-sq((v.y-fract(t*.071+.2)*1.4+.2)*17.));p.x+=band*(h(vec2(row,k+9.))-.5)*.035;
        float jump=exp(-cut*9.);p.y=fract(p.y+jump*.12);p.x+=jump*(h(vec2(row,k))-.5)*.2;
        p.x+=wind*(h(vec2(floor(row/5.),k))-.5)*.30;p.y=fract(p.y+wind*t*3.1);
        float l=0.;vec3 c=vec3(0.);for(int i=-1;i<=1;i++)l+=y(at(p+vec2(float(i)*.0026,0.))).x*(i==0?.5:.25);l+=.42*(l-y(at(p-vec2(.0085,0.))).x);
        for(int i=0;i<6;i++)c+=y(at(p-vec2(float(i)*.0075,-.004)))/6.;
        l=l/(1.+.28*l)*1.12;vec3 o=l+c.y*vec3(.956,-.272,-1.106)*1.0+c.z*vec3(.621,-.647,1.703)*1.0;
        o+=(h(vec2(floor(v.x*180.),row)+k)-.5)*(.055+.35*band+.5*skew+.6*jump+.25*wind);
        float drop=step(.9982-.03*wind-.02*jump,h(vec2(row,k*1.7)))*step(h(vec2(row,k)),v.x)*step(v.x,h(vec2(row,k))+.2);o+=drop*.8;
        o=mix(o,vec3(.02,.05,.62)+(h(vec2(v.x*200.,row)+k)-.5)*.05,end);
        gl_FragColor=vec4(max(vec3(0.),o),1.);}`}))
  const stage=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;stage.add(quad)
  const reel=(make,start)=>({film:null,make,out:target(true),at:start,last:-1,wind:0})
  const reels={launch:reel(launchFilm,3),landing:reel(landingFilm,0)}
  // each picture twenty-four times a second, and only while somebody can see it
  function show(name,dt){
    const r=reels[name];r.film??=r.make();r.at+=dt*(r.wind>0?-14:1);r.wind=Math.max(0,r.wind-dt);r.at=(r.at%r.film.length+r.film.length)%r.film.length;r.since=(r.since??1)+dt;if(r.since<1/24&&r.last>=0)return;r.since%=1/24;r.last=1
    const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.enabled,e=r.film.frame(r.at),u=quad.material.uniforms;renderer.shadowMap.enabled=false
    renderer.setRenderTarget(raw);renderer.render(r.film.scene,r.film.cam);u.t.value=r.at;u.cut.value=e.cut;u.end.value=e.end;u.wind.value=Math.min(1,r.wind*4);renderer.setRenderTarget(r.out);renderer.render(stage,flat)
    renderer.setRenderTarget(old);renderer.shadowMap.enabled=shadow
  }
  // Both are whole scenes. Made when somebody first looks, they stop the room for a second or more; so that is done
  // before one comes in, a piece at a time
  async function ready(turn=breath){
    for(const r of Object.values(reels)){
      await turn();r.film??=r.make();await turn()
      const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.enabled,bind=()=>{renderer.shadowMap.enabled=false;renderer.setRenderTarget(raw)},back=()=>{renderer.shadowMap.enabled=shadow;renderer.setRenderTarget(old)}
      bind();const made=renderer.compileAsync(r.film.scene,r.film.cam);back();await Promise.race([made,new Promise(done=>setTimeout(done,6000))]);await turn()
      r.film.frame(r.at);bind();renderer.render(r.film.scene,r.film.cam);renderer.setRenderTarget(r.out);renderer.render(stage,flat);back()
    }
  }
  return {show,ready,reels,launch:reels.launch.out.texture,landing:reels.landing.out.texture,dispose(){raw.dispose();for(const r of Object.values(reels)){r.out.dispose();r.film?.dispose()}quad.material.dispose()}}
}
