import {nudges} from './nudge.js'
import * as T from 'three'
import {cloudbank} from './cloudbank.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {lit,litKeep} from './lit.js'
import {decorate} from './surface.js'
import {RAIL,SKIN,AXIS,FAR,FLOOR,EDGE,BACK,WEST,EAST,HUT,FENCE,LAMP,STOVE,CAR,CARS,DOOR} from './stationPlan.js'
import {railcar,axles,disc,WHEEL,WIRE,leaf,mirrored,lettering,destination,rod,box,bare} from './railcar.js'
import {interior,strap} from './interior.js'
import {PIPING} from './foyer.js'
import {waiting,ember,doorway} from './waiting.js'
import {shelter} from './shelter.js'
import {soften} from './penumbra.js'
import {bytes} from './download.js'
import {aged} from './patina.js'

// 00, the platform. The only place from which the train may be seen, and it says nothing about
// what is inside: all its windows have in them is the sky. It has just come in, it waits with one
// door open, and once you are on it, it leaves.

// What the lamp does, on its own, so that it can be switched off.
export async function lampLayer(p){
  const data=new Uint8Array(await bytes('gi/0-lamp.bin')),{atlasWidth:w,atlasHeight:h,grid:[x,y,z]}=p,n=w*h*3
  if(data.length!==n+x*y*z*18)throw new Error('燈光資料與場景尺寸不符，請重新執行 node tools/platform-bake.mjs')
  const ready=t=>{t.format=T.RGBFormat;t.internalFormat='RGB8';t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return {value:t}}
  return {uLampLM:ready(new T.DataTexture(data.subarray(0,n),w,h)),uLampVol:ready(new T.Data3DTexture(data.subarray(n),x,y,z*6)),uLamp:{value:1}}
}

// Old window glass. It answers with the clouds, the shelter, the platform and the lamp. What is
// behind it is nobody's business, so there is nothing behind it. No two panes were set quite alike:
// each leans by a hair, and so has its own piece of sky.
function glass(lamp,roll){
  const f=n=>n.toFixed(3)
  return new T.ShaderMaterial({name:'Glass · sky only',uniforms:{sky:{value:null},uLamp:lamp.uLamp,roll},
    vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`uniform samplerCube sky;uniform float uLamp,roll;varying vec3 w;
    float rnd(float n){return fract(sin(n*12.9898)*43758.5453)-.5;}
    void main(){
      float x=w.x-roll,id=0.,near_=9.,upper=step(1.555,w.y),along=mod(x+3.35,20.),half_=along>9.75?1.:0.,m=half_>.5?19.5-along:along;
      const float AT[10]=float[10](.93,1.56,2.33,3.025,3.675,4.42,5.26,6.10,7.00,7.84);
      for(int i=0;i<10;i++){float d=abs(m-AT[i]);if(d<near_){near_=d;id=float(i);}}if(abs(m-8.68)<near_)id=10.;id+=half_*17.+floor((x+3.35)/20.)*31.;
      vec3 n=normalize(vec3(.016*rnd(id+3.+upper*7.)+.0022*sin(x*7.+w.y*3.),.013*rnd(id+9.+upper*5.)+.002*sin(w.y*8.+id),1.));
      vec3 r=reflect(normalize(w-cameraPosition),n),c=textureCube(sky,r).rgb;
      float t=(${f(BACK-.14)}-w.z)/max(r.z,1.e-4),y=w.y+r.y*t,e=fwidth(y)+1.e-4;
      float on=step(${f(WEST)},w.x+r.x*t)*step(w.x+r.x*t,${f(EAST)});
      c=mix(c,vec3(.20,.175,.18),on*(1.-smoothstep(-e,e,y)));
      // posts and rails of the fence
      float post=abs(fract((w.x+r.x*t+${f(-WEST-.2)})/${f(FENCE.step)}+.5)-.5)*${f(FENCE.step)};
      c=mix(c,vec3(.16,.14,.15),on*step(0.,y)*step(y,${f(FENCE.h)})*max(step(post,.065),max(step(abs(y-1.0),.024),max(step(abs(y-.68),.024),step(abs(y-.36),.024)))));
      {
        // the hut across the platform, and what the lamp does in its doorway
        float s=(${f(HUT.z0-HUT.wall)}-w.z)/max(r.z,1.e-4);vec2 q=vec2(w.x+r.x*s,w.y+r.y*s);float g=fwidth(q.x)+1.e-3;
        float wall=smoothstep(${f(HUT.x0-.1)}-g,${f(HUT.x0-.1)}+g,q.x)*smoothstep(${f(HUT.x1+.1)}+g,${f(HUT.x1+.1)}-g,q.x)*smoothstep(2.86+g,2.86-g,q.y)*step(0.,q.y);
        float gap=smoothstep(${f(HUT.open[0])}-g,${f(HUT.open[0])}+g,q.x)*smoothstep(${f(HUT.open[1])}+g,${f(HUT.open[1])}-g,q.x)*smoothstep(${f(HUT.lintel)}+g,${f(HUT.lintel)}-g,q.y);
        vec3 room=vec3(.022,.026,.036)+uLamp*vec3(.62,.38,.18)*exp(-2.2*length((q-vec2(${f(LAMP[0])},.25))*vec2(.8,1.)));
        c=mix(c,mix(vec3(.105,.085,.075)*(.85+.15*step(.08,fract(q.x/.36))),room,gap),wall);
      }
      float fr=.30+.70*pow(1.-abs(dot(r,n)),3.2);
      // the grime of the journey, wiped by nobody
      float low=smoothstep(.22,0.,w.y-1.2),dirt=1.-.16*low*(.6+.4*sin(x*17.+2.*sin(w.y*13.)));
      gl_FragColor=vec4(mix(vec3(.020,.026,.028),c*vec3(.93,.985,.97),fr)*dirt+vec3(.006),1.);
    }`})
}
// The window of the far door: what is outside on the other side
const beyond=()=>new T.ShaderMaterial({name:'Morning',uniforms:{sky:{value:null}},
  vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:'uniform samplerCube sky;varying vec3 w;void main(){gl_FragColor=vec4(textureCube(sky,normalize(w-cameraPosition)).rgb*.82,1.);}'})

export function station(scene,p,gi,lamp,{mobile=false,things}={}){
  // Materials: the baked clouds and sun from the shared path, and the lamp on top. The train keeps
  // its own place in the bake wherever it has rolled to.
  const roll={value:0}
  // the lamp is part of the light a dent answers to; and this is where the first car stands
  gi.uLampVol=lamp.uLampVol;gi.uLamp=lamp.uLamp;gi.uDeep={value:!mobile};gi.uCar={value:new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(CARS[0]+CAR.door,FLOOR,AXIS).invert()}
  const wear=(m,finish,near=false,rides=false)=>{
    decorate(m,gi,finish,p)
    const before=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.onBeforeCompile=function(s,r){
      before.call(this,s,r);Object.assign(s.uniforms,lamp);soften(s,mobile,doorway)
      if(rides){s.uniforms.roll=roll;s.vertexShader='uniform float roll;\n'+s.vertexShader.replace('dWorld=(modelMatrix*dPos).xyz;','dWorld=(modelMatrix*dPos).xyz-vec3(roll,0.,0.);')}
      s.fragmentShader=s.fragmentShader.replace('vec3 lightField(vec3 p,vec3 n){',`uniform sampler2D uLampLM;
        vec3 lampProbe(vec3 q,float a){return unpackLight(texture(uLampVol,vec3(q.xy,(q.z+a)/6.)).rgb);}
        vec3 lampField(vec3 p,vec3 n){
          vec3 edge=.5001/uGrid,q=clamp((p-uOrigin+n*.09)/uRoom,edge,1.-edge);
          return lampProbe(q,n.x>=0.?0.:1.)*n.x*n.x+lampProbe(q,n.y>=0.?2.:3.)*n.y*n.y+lampProbe(q,n.z>=0.?4.:5.)*n.z*n.z;
        }
        vec3 lightField(vec3 p,vec3 n){`)
        .replace(/irradiance\+=PI\*diffuseField/,
          // The bake has its fire on the face of the stove, not behind the opening. What is red in the light of the morning
          // is that fire; whoever stands close gets of it what comes through the door, and a little back from the floor.
          (near?'float through=firelight(dWorld);diffuseField=max(vec3(0.),diffuseField-vec3(30.,11.,3.)*max(0.,diffuseField.r-1.05*diffuseField.g)/18.45*.80*(1.-through));':'')+'diffuseField+=uLamp*(dAtlas.x>=0.?unpackLight(texture2D(uLampLM,dAtlas).rgb):lampField(dWorld,worldN));\n        '+
          // what stands close to the stove has its fire worked out on the spot
          (near?`vec3 hot=vec3(${ember.at.map(q=>q.toFixed(3))})-dWorld;float cool=dot(hot,hot)+.01;hot/=sqrt(cool);diffuseField+=through*${ember.heat}*max(dot(hot,worldN),0.)*max(hot.z,0.)/cool;`:'')+'irradiance+=PI*diffuseField')
    }
    m.customProgramCacheKey=()=>key+(near?'-lamp-near':'-lamp')+(rides?'-rides':'')
    return m
  }
  // grain: 1, 2 or 3 for timber that lies along x, stands, or lies along z
  const of=(k,rides,extra={},grain)=>{let q=p.materials[k];if(grain)q={...q,photo:{...q.photo,grain}};return wear(new T.MeshStandardMaterial({name:k,color:new T.Color(...q.albedo),roughness:q.rough,metalness:q.metal,shadowSide:T.DoubleSide,...extra}),q,false,rides)}
  // age: how it has worn, [kind, options], as in patina.js
  const plain=(name,color,roughness,metalness=0,{age,...extra}={},rides=false)=>{const m=new T.MeshStandardMaterial({name,color,roughness,metalness,...extra});return wear(age?aged(m,...age):m,null,false,rides)}
  const time={value:0},root=new T.Group();root.name='Platform';scene.add(root)
  const panes=glass(lamp,roll),dawn=beyond()
  const raw=new Set([panes,dawn])
  const add=(g,m,name,group,parent=root)=>{
    parent.updateWorldMatrix(true,false)
    const one=Array.isArray(g)?mergeGeometries(g.map(q=>{q=q.index?q.toNonIndexed():q;for(const k of Object.keys(q.attributes))if(!['position','normal','uv','rub'].includes(k))q.deleteAttribute(k);return q})):g
    const o=new T.Mesh(raw.has(m)?one:lit(one,p,group,parent.matrixWorld),m)
    o.name=name;o.castShadow=o.receiveShadow=!raw.has(m);parent.add(o);return o
  }
  const flat=(x0,x1,z0,z1,y=0)=>new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2).translate((x0+x1)/2,y,(z0+z1)/2)

  // Platform: slabs, a row of long stones at the edge, and the drop to the track
  const pave=of('pave'),stone=of('stone'),concrete=of('concrete'),dark=plain('pipe',0x3d4038,.55,.5,{age:['iron',{much:.9,seed:.3,dust:.4}]})
  add([[WEST,-7],[-7,3.4],[3.4,EAST]].map(([a,b])=>flat(a,b,EDGE+.46,BACK)),pave,'floor','floor').castShadow=false
  add(Array.from({length:EAST-WEST},(_,i)=>{const a=WEST+i,j=((i*37)%7-3)*.0011;return box(a+.003,a+.997,-.22,.004+j,EDGE-.02,EDGE+.457,.010)}),stone,'edge stones','floor')
  add([box(WEST,EAST,-1.2,-.2,EDGE+.03,EDGE+.3)],stone,'platform front','front')
  add([box(WEST-.02,WEST+.25,-1.2,.003,EDGE,BACK),box(EAST-.25,EAST+.02,-1.2,.003,EDGE,BACK),box(WEST,EAST,-1.2,.03,BACK-.02,BACK+.2)],concrete,'platform ends','floor')

  // Track
  add(flat(-90,50,FAR-.6,EDGE+.05,RAIL-.2),of('ballast'),'ballast','bed')
  const sleepers=[],I=[[-.075,-.15],[.075,-.15],[.075,-.135],[.012,-.12],[.012,-.045],[.036,-.035],[.036,-.004],[.030,0],[-.030,0],[-.036,-.004],[-.036,-.035],[-.012,-.045],[-.012,-.12],[-.075,-.135]]
  for(let x=-89.6;x<50;x+=.6)sleepers.push(new T.BoxGeometry(.22,.17,2.5).translate(x,RAIL-.235,AXIS))
  add(sleepers,of('timber',false,{color:0x4e4138},3),'sleepers','bed')
  add([-1,1].map(s=>new T.ExtrudeGeometry(new T.Shape(I.map(v=>new T.Vector2(...v))),{depth:140,bevelEnabled:false}).rotateY(Math.PI/2).translate(-90,RAIL,AXIS+s*.7535)),plain('rails',0x6a5a4e,.42,.75,{age:['rail']}),'rails','bed')

  const hut=shelter({add,of,plain,wear,litKeep,p,root,time,lamp,mobile})

  // Fence. The clouds begin right behind it.
  const posts=[],pipes=[],post=(x,z)=>posts.push(box(x-.065,x+.065,-.05,FENCE.h,z-.065,z+.065,.012),new T.ConeGeometry(.094,.05,4,1).rotateY(Math.PI/4).translate(x,FENCE.h+.022,z))
  for(let x=WEST+.2;x<EAST;x+=FENCE.step)post(x,FENCE.z)
  const ends=[WEST+.2,EAST-.2];post(EAST-.2,FENCE.z)
  for(const x of ends)for(const z of [-1.35,.42,2.19])post(x,z)
  for(const y of [.36,.68,1.0]){pipes.push(rod(.021,[ends[0],y,FENCE.z],[ends[1],y,FENCE.z]));for(const x of ends)pipes.push(rod(.021,[x,y,-1.35],[x,y,FENCE.z]))}
  add(posts,concrete,'fence posts');add(pipes,dark,'fence rails')

  // What carries the track and the poles: a viaduct. A kerb holds the stones in on either side, and under every pole
  // a crosshead reaches out from the deck, on a pier that goes down into the clouds.
  const SPAN=21.5,FIRST=-77.5,MAST=AXIS-3.05
  {
    const top=RAIL-.06,low=RAIL-1.3,near=EDGE+.05,far=FAR-.6,deck=[box(-90,50,low,top,far-.26,far,.03),box(-90,WEST-.02,low,top,near,near+.26,.03),box(EAST+.02,50,low,top,near,near+.26,.03),box(-90,50,low+.02,RAIL-.45,far-.02,near+.02)]
    for(let i=0;i<7;i++){
      const x=FIRST+i*SPAN
      deck.push(box(x-.62,x+.62,low-.35,top-.05,MAST-.48,far-.2,.04),box(x-.62,x+.62,low-.9,low+.05,MAST-.48,near+.2,.04),new T.CylinderGeometry(.30,.34,.16,20).translate(x,top+.02,MAST),new T.CylinderGeometry(.95,1.25,60,24).translate(x,low-30.8,AXIS))
    }
    add(deck,concrete,'viaduct')
  }

  // Poles and wires. The train takes its power from the lowest of them.
  {
    const poles=[],arms=[],wires=[],clay=[],span=SPAN,first=FIRST,Y=y=>RAIL+y,z=MAST,line=(q,r)=>wires.push(new T.TubeGeometry(new T.CatmullRomCurve3(q.map(v=>new T.Vector3(...v))),q.length*2,r,5))
    const bell=(x,y,z,flip)=>{const g=new T.LatheGeometry([[.02,0],[.06,.03],[.035,.06],[.06,.09],[.035,.12],[.06,.15],[.02,.19]].map(v=>new T.Vector2(...v)),14);return (flip?g.rotateX(Math.PI/2):g).translate(x,y,z)}
    for(let i=0;i<7;i++){
      const x=first+i*span
      poles.push(new T.CylinderGeometry(.115,.175,9.0,18).translate(x,Y(4.0),z))
      arms.push(rod(.030,[x,Y(WIRE+1.02),z+.12],[x,Y(WIRE+.98),AXIS-.10],8),rod(.024,[x,Y(WIRE+2.05),z+.10],[x,Y(WIRE+1.0),AXIS-.35],8),rod(.020,[x,Y(WIRE+.28),z+.13],[x,Y(WIRE+.24),AXIS+.42],8),rod(.012,[x,Y(WIRE+.24),AXIS+.40],[x,Y(WIRE+.02),AXIS],8),rod(.014,[x,Y(WIRE+1.0),AXIS-1.4],[x,Y(WIRE+.26),AXIS-1.4],6))
      arms.push(box(x-.045,x+.045,Y(7.55),Y(7.64),z-.75,z+.75),box(x-.20,x+.20,Y(WIRE+.92),Y(WIRE+1.10),z-.19,z+.19,.02),box(x-.20,x+.20,Y(WIRE+.20),Y(WIRE+.36),z-.19,z+.19,.02))
      clay.push(bell(x,Y(WIRE+1.02),z+.32,true),bell(x,Y(WIRE+.28),z+.32,true),bell(x,Y(WIRE+.98),AXIS-.0));for(const d of [-.62,.62])clay.push(bell(x,Y(7.64),z+d))
      if(i===6)break
      const sag=(y,k,z)=>Array.from({length:13},(_,j)=>[x+span*j/12,Y(y-k*4*(j/12)*(1-j/12)),z]),carry=t=>WIRE+1.17-.62*4*t*(1-t)
      line(Array.from({length:13},(_,j)=>[x+span*j/12,Y(carry(j/12)),AXIS]),.012);line([[x,Y(WIRE),AXIS],[x+span/2,Y(WIRE),AXIS],[x+span,Y(WIRE),AXIS]],.011)
      for(const d of [-.62,.62])line(sag(7.83,.42,z+d),.013)
      for(let j=1;j<5;j++)wires.push(rod(.006,[x+span*j/5,Y(WIRE),AXIS],[x+span*j/5,Y(carry(j/5)),AXIS],4))
    }
    add(poles,concrete,'poles');add(arms,plain('pole arms',0x5b5f60,.6,.4,{age:['iron',{much:.6}]}),'pole arms');add(wires,plain('wires',0x24272b,.7,.3),'wires').castShadow=false;add(clay,plain('insulators',0xd8d3c6,.22),'insulators')
  }

  // Train
  const train=new T.Group();train.name='Train';root.add(train)
  const screen=new T.ShaderMaterial({name:'Glass · front',side:T.DoubleSide,uniforms:{sky:dawn.uniforms.sky},
    vertexShader:'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`uniform samplerCube sky;varying vec3 w,n;void main(){vec3 d=normalize(w-cameraPosition),m=normalize(n);if(dot(m,d)>0.)m=-m;vec3 r=reflect(d,m),c=textureCube(sky,r).rgb;
      c=mix(vec3(.20,.175,.18),c,smoothstep(-.10,-.02,r.y+.02));float f=.050+.950*pow(1.-abs(dot(d,m)),3.2);gl_FragColor=vec4(mix(vec3(.022,.034,.040),c,f)+vec3(.004),1.);}`})
  // from inside one can look out
  const clear=new T.ShaderMaterial({name:'Glass · from inside',transparent:true,depthWrite:false,side:T.BackSide,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){float s=smoothstep(.02,.0,abs(fract((v.x+v.y*.55)*1.15)-.5)-.10);gl_FragColor=vec4(vec3(.80,.74,.72),.045+.05*s);}'})
  raw.add(screen);raw.add(clear)
  const twin={side:T.DoubleSide},paint={green:of('green',true),orange:of('orange',true),roof:of('roof',true),alu:plain('window frames',0xb9b8b2,.38,.6,{age:['alu',{much:1.1,dust:.6,grime:'sash'}]},true),rubber:plain('rubber',0x111213,.7,0,{...twin,age:['rubber',{much:1.2}]},true),seam:plain('seams',0x12100f,.85,0,twin,true),
    steel:plain('bright steel',0xa4a39e,.30,.8,{age:['alu',{much:.8}]},true),frame:plain('running gear',0x2b2c2d,.82,.15,{...twin,age:['under',{much:1}]},true),dull:plain('black iron',0x2b2d2f,.62,.25,{...twin,age:['under',{much:.75,seed:.4}]},true),gutter:plain('gutter',0x3c4a44,.6,.1,{age:['iron',{much:.9,dust:.9}]},true),roofgear:plain('roof gear',0x7d8083,.62,.1,{age:['iron',{much:.7,dust:1}]},true),
    clay:plain('roof insulators',0xd8d3c6,.22,0,{},true),arm:plain('pantograph',0x4d5254,.5,.5,{...twin,age:['iron',{much:.6}]},true),red:plain('tail lens',0x6a0f0b,.15,0,{},true),glass:panes,screen}
  paint.brow=paint.green
  const where={green:'body',orange:'body',brow:'body',roof:'roof',alu:'body',rubber:'body',seam:'body',gutter:'side',frame:'under',dull:'under'}
  const cars=CARS.map((x,i)=>{const g=new T.Group();g.name='car '+(i+1);g.position.set(x,RAIL,AXIS);train.add(g);return g})
  // the front has light of its own in the bake, and what looks that way takes it from there
  const lamps=new T.MeshBasicMaterial({color:new T.Color(6.4,5.4,3.9)})
  ;[{cab:true,open:true},{motor:true}].forEach((o,i)=>{for(const [k,g] of Object.entries(railcar(o))){if(k==='lamp'){const m=new T.Mesh(g,lamps);m.name='headlamps';cars[i].add(m)}else add(g,paint[k],k,where[k]??null,cars[i])}})
  // the last one is the one before it again
  for(const o of cars[1].children)cars[2].add(o.clone())
  const text=(map,g,car,group,glow=0,size=[1,1])=>{
    const m=wear(aged(new T.MeshStandardMaterial({map,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,...(glow?{emissive:0xffe6bc,emissiveMap:map,emissiveIntensity:glow}:{})}),glow?'plate':'stencil',{much:glow?1.1:1,size,seed:.2}),null,false,true)
    g.setAttribute('uv1',g.attributes.uv.clone());map.channel=1;car.updateWorldMatrix(true,false)
    const o=new T.Mesh(litKeep(g,p,group,car.matrixWorld),m);o.name='lettering';o.receiveShadow=true;car.add(o);return o
  }
  text(destination(),new T.PlaneGeometry(.82,.21).rotateY(-Math.PI/2).translate(-.0465,3.20,0),cars[0],'face',.7,[.82,.21])
  cars.slice(0,2).forEach((c,i)=>text(lettering(['1012','1019'][i]),new T.PlaneGeometry(.84,.14).translate(6.55,1.50,1.4515),c,'side'))
  // everything that turns follows the distance the train has rolled
  const set=disc(WHEEL),sets=CARS.flatMap(x=>axles.flatMap(a=>[1,-1].map(s=>[x+a,s]))),rolling=[[set.hub,plain('wheels',0x2f3030,.7,.2,{...twin,age:['under',{own:true}]},true)],[set.rim,plain('tyre edge',0x9a958b,.45,.3,{...twin,age:['under',{own:true,much:.5}]},true)],[set.tyre,plain('tyre',0x77726a,.3,.85,twin,true)]].map(([g,m])=>{
    const o=new T.InstancedMesh(lit(mergeGeometries(g.map(bare)),p,null,new T.Matrix4()),m,sets.length);o.name='wheels';o.castShadow=o.receiveShadow=true;o.frustumCulled=false;train.add(o);return o
  }),spot=new T.Object3D()
  function run(x){sets.forEach(([at,s],i)=>{spot.position.set(at,RAIL+WHEEL,AXIS+s*.735);spot.rotation.set(0,s<0?Math.PI:0,0);spot.rotateZ(s<0?x/WHEEL:-x/WHEEL);spot.updateMatrix();for(const o of rolling){o.setMatrixAt(i,spot.matrix);o.instanceMatrix.needsUpdate=true}})}
  run(0)

  // Behind the open door, and its two leaves, which go into the wall
  const here=new T.Group();here.position.set(CARS[0]+CAR.door,RAIL,AXIS);train.add(here)
  // The first car itself, as far as anyone can see into it from here. The skin outside has no back,
  // so its windows are open to whoever is in there.
  {
    const cabin=new T.Group(),k={steel:of('steel',true),alu:plain('aluminium inside',0xb9b8b2,.38,.6,{age:['alu',{grime:'car'}]},true),rubber:paint.rubber,dark:paint.seam,chrome:plain('poles',0xc9cbc9,.16,.95,{age:['chrome',{much:1}]},true),frame:plain('seat frame',0x8c958b,.42,.25,{...twin,age:['iron',{much:.10,dust:.4}]},true),cream:plain('armrest',0xd9d3c0,.40,0,{age:['resin']},true),white:plain('white parts',0xaeb0bb,.5,0,{age:['resin',{dust:.8}]},true),curtain:plain('curtain',0x39483f,.92,0,{...twin,age:['cloth']},true),blind:plain('blind',0x8f866c,.8,0,{...twin,age:['cloth']},true),piping:plain('piping',PIPING,.5,0,{age:['skai']},true)}
    for(const n of ['mint','board','seat','lino','ceiling'])k[n]=of(n,true)
    k.grille=k.frame;k.tube=plain('tube',0xf4efe4,.4,0,{emissive:0xffecd0,emissiveIntensity:2.6},true);cabin.name='first car, inside';cabin.position.y=FLOOR-RAIL;cabin.rotation.y=-Math.PI/2;here.add(cabin)
    const bins={},{straps}=interior((m,g)=>{if(m!=='pane'&&m!=='net')(bins[m]??=[]).push(g)},{to:9.05,open:true,thick:.045,fine:false}),one=strap()
    for(const [m,g] of [['dark',one.band],['cream',one.ring]])for(const at of straps)for(const q of g)bins[m].push(q.clone().translate(...at))
    for(const [m,g] of Object.entries(bins))add(g,k[m],'inside '+m,'hall',cabin).castShadow=false
    // and there it ends, in the dark
    const end=new T.Mesh(new T.PlaneGeometry(2.7,1.9).translate(0,.95,3.35-9.05),new T.MeshBasicMaterial({color:0x05060a}));cabin.add(end)
  }
  const inner=of('steel',true,twin)
  const L=leaf(),slide=[1,-1].map(s=>{
    const g=new T.Group(),q=x=>Array.isArray(x)?x.map(q):s>0?bare(x):mirrored(x);g.name='door leaf';g.position.z=CAR.wide/2-.062;here.add(g)
    add(q(L.panel),inner,'leaf','hall',g);add(q(L.green),paint.green,'leaf outside','side',g);add(q(L.orange),paint.orange,'leaf outside','side',g);add(q(L.trim),paint.rubber,'leaf trim','side',g);add(q(L.steel),paint.steel,'leaf handle','hall',g);add(q(L.glass),panes,'leaf window',null,g);add(q(L.glass).clone().translate(0,0,-.004),clear,'leaf window inside',null,g);return g
  })
  let gape=1
  const part=v=>{gape=v;const e=v*v*(3-2*v)*(DOOR.w/2+.010);slide[0].position.x=e;slide[1].position.x=-e}
  part(1)
  // What can be clicked: the opening, and the threshold in front of it
  const touchable=(y0,y1,z,name)=>{const o=new T.Mesh(new T.BoxGeometry(DOOR.w+.1,y1-y0,.5).translate(0,(y0+y1)/2-RAIL,z-AXIS),new T.MeshBasicMaterial());o.visible=false;o.name=name;here.add(o);return o}
  const doors=[touchable(FLOOR,FLOOR+DOOR.h,SKIN-.2,'way in'),touchable(-.02,FLOOR,SKIN-.05,'way up')]

  const turn=(q,n=40)=>new T.LatheGeometry(q.map(v=>new T.Vector2(...v)),n),rubber=plain('flex',0x0c0c0d,.86),brass=plain('lamp fitting',0x6d5335,.36,.8,{age:['brass',{own:true,dust:.4}]}),string=plain('cord',0x8d7a60,.9),h=HUT.h-.002,M={wood:of('timber')}

  // The lamp. It is on whenever anyone arrives.
  const swing=new T.Group(),hang=new T.Group();hang.name='lamp';swing.position.set(LAMP[0],h,LAMP[2]);hang.position.set(0,LAMP[1]-h,0);root.add(swing);swing.add(hang)
  const ramp=new T.DataTexture(new Uint8Array(Array.from({length:32},(_,i)=>{const q=Math.abs(i/31*2-1),l=255*(.34+.66*Math.pow(1-q,.8)*1.25);return [Math.min(255,l),Math.min(255,l*(.93+.07*(1-q))),Math.min(255,l*(.82+.18*(1-q))),255]}).flat()),1,32);ramp.needsUpdate=true;ramp.minFilter=ramp.magFilter=T.LinearFilter
  const milk=plain('milk glass',0xf2ead9,.16,0,{side:T.DoubleSide,emissive:0xffb469,emissiveMap:ramp,age:['milk',{own:true}]}),wire=plain('bulb',0xfff0d8,.3,0,{emissive:0xffd49a})
  const shade=[[.040,.142],[.072,.137],[.110,.118],[.146,.086],[.172,.044],[.1835,.006],[.1845,-.002],[.182,-.006],[.1788,-.002],[.1775,.006],[.166,.042],[.141,.082],[.107,.112],[.071,.131],[.040,.136]]
  const glow=new T.Mesh(new T.LatheGeometry(new T.CatmullRomCurve3(shade.map(([x,y])=>new T.Vector3(x,y,0)),false,'catmullrom',.4).getPoints(60).map(q=>new T.Vector2(q.x,q.y)),56),milk);glow.name='shade';glow.receiveShadow=true;hang.add(glow)
  add(new T.SphereGeometry(.034,20,14).scale(1,1.12,1).translate(0,.036,0),wire,'bulb',null,hang).castShadow=false
  add([turn([[0,.232],[.010,.231],[.013,.222],[.030,.214],[.034,.204],[.036,.168],[.047,.156],[.049,.140],[.041,.134],[0,.134]],28),new T.CylinderGeometry(.017,.020,.055,18).translate(0,.090,0)],brass,'lamp fitting',null,hang)
  add(new T.CylinderGeometry(.0042,.0042,h-LAMP[1]-.225,8).translate(0,.225+(h-LAMP[1]-.225)/2,0),rubber,'flex',null,hang);add(turn([[0,0],[.05,0],[.05,-.014],[.040,-.026],[0,-.030]].reverse(),28).translate(LAMP[0],h,LAMP[2]),rubber,'rose',null)
  const cord=new T.Group();cord.position.set(.022,.075,.03);hang.add(cord)
  add(new T.CylinderGeometry(.0016,.0016,.47,6).translate(0,-.235,0),string,'cord',null,cord)
  add(turn([[0,-.512],[.006,-.511],[.0135,-.503],[.0165,-.492],[.0145,-.480],[.008,-.470],[.0035,-.464],[0,-.463]],20),M.wood,'bead',null,cord)
  // A generous thing to touch: shade, cord and a hand's width around them.
  const reach=new T.Mesh(new T.BoxGeometry(.46,.86,.46).translate(0,-.16,0),new T.MeshBasicMaterial());reach.visible=false;hang.add(reach)

  const end=waiting(root,{wear,of,time,lamp:lamp.uLamp,mobile,things})

  // ---- what asks to be noticed: the bead on the cord, and lunch ----
  const nudge=nudges(scene,{amp:.8}),rolls=root.getObjectByName('lunch box').parent;nudge.add(cord,{near:3.4,door:true,soft:1.2});nudge.add(rolls,{near:2.4,soft:.5,when:()=>end.rice>2})

  // ---- coming in, waiting, leaving ----
  const HALF=.14,SEAT=[0,FLOOR+1.55,-2.86],ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b),mix=T.MathUtils.lerp
  let now=0,pulled=null,rolls_=null,tugged=false,on=1,cube,came=null,shutting=false,still=0,stale=true
  // Two pendulums, one hanging from the other: the lamp on its flex, and the cord from the lamp. x and z
  // are how far each leans, in radians. A draught is always about; a train that comes in is a big one.
  const lean={x:0,z:0,u:0,w:0},tail={x:0,z:0,u:0,w:0},LONG=h-LAMP[1]+.04,CORD=.49
  function sway(dt,t){
    const n=Math.max(1,Math.ceil(dt/.012)),s=dt/n,wind=came!==null&&t-came<4?.55*Math.max(0,1-(t-came)/4):shutting?.30:.018+.20*Math.pow(Math.max(0,Math.sin(t*.23+.6)),6)
    for(let i=0;i<n;i++)for(const [k,v,a] of [['x','u',1],['z','w',2.3]]){
      const push=wind*(Math.sin(t*1.13*a)+.6*Math.sin(t*4.1+a)),acc=-9.81/LONG*Math.sin(lean[k])-.42*lean[v]+push;lean[v]+=acc*s;lean[k]+=lean[v]*s
      tail[v]+=(-9.81/CORD*Math.sin(tail[k])-.75*tail[v]-acc*LONG/CORD*Math.cos(tail[k])+push*.8)*s;tail[k]+=tail[v]*s
    }
    swing.rotation.set(lean.x,0,lean.z);cord.rotation.set(tail.x-lean.x,0,tail.z-lean.z)
    // the shadows are looked at again for as long as anything moves
    const far=Math.hypot(lean.x,lean.z);if(Math.abs(far-still)>.0016){still=far;stale=true}
  }
  const place=x=>{if(x!==roll.value){roll.value=x;train.position.x=x;run(x);return true}return false}
  // The last few metres before it stands: slower and slower, and a small give at the end
  const arriving=s=>s>=4.2?0:(s>3.6?.012*Math.sin((s-3.6)/.6*Math.PI)*-1:3.1*Math.pow(1-s/3.6,2.2))
  // and away: hardly at all, and then there is no more platform
  const leaving=s=>s<=0?0:-(.30*s*s+.022*s*s*s)
  // long enough to have come away from the platform, and the last of it out of the window
  const AWAY=7.4
  let bank=null
  function tick(t,cam,moving){
    const dt=Math.min(.07,Math.max(0,t-now));now=t;time.value=t
    if(came!==null){const s=t-came;tick.moving=place(arriving(s));if(s>4.6)came=null}
    const wide=came===null&&!shutting?1:0,step=dt/.95;if(gape!==wide){part(T.MathUtils.clamp(wide,gape-step,gape+step));tick.moving=true}
    const s=pulled===null?9:t-pulled
    // down, a click, and it swings for a while
    cord.position.y=.075-.055*(s<HALF?s/HALF:Math.exp(-(s-HALF)*14))
    if(pulled!==null&&s>=HALF&&!tugged){tugged=true;lean.u+=.62;lean.w-=.34;tail.u-=1.5;tail.w+=.8}
    sway(dt,t)
    on=T.MathUtils.damp(on,pulled!==null&&s>HALF?0:1,pulled===null?4:19,dt)
    lamp.uLamp.value=on;milk.emissiveIntensity=1.05*on;wire.emissiveIntensity=11*on;hut.tick(on,hang)
    end.tick(t);if(cam&&came===null&&pulled===null)nudge(t,cam,moving)
  }
  tick.doors=doors
  const aim=new T.Object3D(),q0=new T.Quaternion(),q1=new T.Quaternion()
  const look=(from,to,q)=>{aim.position.set(...from);aim.lookAt(2*from[0]-to[0],2*from[1]-to[1],2*from[2]-to[2]);return q.copy(aim.quaternion)}
  const pace={cloud:0}
  tick.gear={
    pace,anchors:{switch:new T.Vector3(...LAMP),stove:new T.Vector3(STOVE[0],.72,STOVE[1])},
    hit(ray,peek){reach.updateWorldMatrix(true,false);return ray.intersectObject(reach,false).length?{board:true}:end.hit(ray,peek)},
    get rice(){return end.rice},
    get lit(){return on},
    get rolled(){return roll.value},
    get gape(){return gape},
    arrive(){came=now;place(arriving(0));part(0)},
    stay(){pace.cloud=0;bank?.set(0,0,0);pulled=null;rolls_=null;tugged=false;shutting=false;place(0);part(1)},
    // Everything between "I am coming" and the next car: the lamp, a few steps, in at the door, round, and the door
    // shuts. Then nothing moves for a moment, as it is with trains: that is when the car one is standing in is made
    // ready in earnest (ready says when), and only then does it start. The platform slides away in the windows, and
    // once it has gone (cut) one stands in that car on the same spot, looking the same way. s is in seconds.
    leave(s,from,cam,hurry,rear,ready){
      if(pulled===null){pulled=now;tugged=false;came=null;rolls_=null}
      const walk=T.MathUtils.clamp(Math.hypot(from.position.x,from.position.z+1.2)/2.7,.9,3.2)
      const a=.5,b=a+walk,c=b+1.05,d=c+1.05;if(rolls_===null&&ready&&s>c+1.9)rolls_=s+.45;const go=rolls_??1e9,p0=from.position,step=Math.min(1,Math.max(0,(s-b)/(c-b)))
      const w=ease(a,b,s),u=ease(b,c,s),off=leaving(s-go);place(off);shutting=s>c+.55
      // out of the hut by its doorway, whichever corner one was in
      const bend=p0.z>.3&&p0.x<HUT.x1&&p0.x>HUT.x0,via=(a,b,m)=>bend?mix(mix(a,m,w),mix(m,b,w),w):mix(a,b,w)
      cam.position.set(mix(via(p0.x,0,T.MathUtils.clamp(p0.x,HUT.open[0]+.5,HUT.open[1]-.4)),SEAT[0]+.06*ease(c,d,s),u)+off,mix(mix(p0.y,1.55,w),SEAT[1],u)+.022*Math.sin(step*3*Math.PI)**2*(1-step*.4)+(s<b?.016*Math.sin((s-a)*8.4)*w*(1-w)*4:0),mix(via(p0.z,-1.2,-.1),SEAT[2],u))
      // first towards the door, then in, then round
      look([p0.x,1.55,p0.z],[0,1.5,-3.2],q1);q0.copy(from.quaternion).slerp(q1,ease(.1,a+.55*walk,s))
      look([0,1.6,-1.2],[0,1.7,-4],q1);q0.slerp(q1,ease(a+.45*walk,b,s))
      const yaw=ease(c-.45,d,s)*(Math.PI-.20)
      q1.setFromEuler(new T.Euler(mix(.03,-.10,ease(c,d,s)),yaw,0,'YXZ'));cam.quaternion.copy(q0.slerp(q1,ease(b,b+.5,s)))
      cam.rotation.z+=.0035*Math.sin(s*5.1)*ease(go,go+1.5,s)
      const e=s-go
      // out over the edge, and into a cloud: when the windows are white it is time
      bank??=cloudbank(here.getObjectByName('first car, inside'),{light:[1.02,.90,.92]});pace.cloud=T.MathUtils.clamp((e-3.7)/3.2,0,1);bank.set(pace.cloud,0,Math.min(.07,Math.max(0,s-(bank.s??s))));bank.s=s
      return {lids:1,daze:0,sound:e>0?'depart':shutting?'doors':null,want:s>c+1.65,cut:ready&&(e>AWAY||hurry!=null&&s>c+1.2)}
    },
    // where the eye is, as the car itself would put it: the waiting car is built to the same measure (interior.js)
    aboard:cam=>{here.updateWorldMatrix(true,true);cam.updateMatrixWorld();return new T.Matrix4().copy(here.getObjectByName('first car, inside').matrixWorld).invert().multiply(cam.matrixWorld)}
  }
  // The clouds are far enough away to be the same from every window: photograph them once.
  tick.reflect=(renderer,mobile)=>{
    const dome=scene.getObjectByName('Cloud sea'),alone=new T.Scene();alone.add(dome)
    cube=new T.WebGLCubeRenderTarget(mobile?256:512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const eye=new T.CubeCamera(.1,150,cube);eye.position.set(0,1.55,0);eye.update(renderer,alone)
    scene.add(dome);panes.uniforms.sky.value=dawn.uniforms.sky.value=cube.texture
  }
  // Before each frame, if the lamp has moved
  tick.before=renderer=>{if(stale){stale=false;hut.shade.take(renderer,scene)}}
  hut.shade.cast(root)
  // What stands in the hut mirrors the hut, and not the morning outside
  tick.indoors={at:[STOVE[0]+.10,1.22,STOVE[1]-.62],use(map){root.traverse(o=>{if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;let q=o;while(q&&q.name!=='Waiting'&&q.name!=='lamp')q=q.parent;if(q||/^(hut (inside|floor|ceiling)|rails|window bars|panes inside|stove pipe)/.test(o.name)){o.material.envMap=map;o.material.envMapIntensity=1}})}}
  tick.dispose=()=>{cube?.dispose();lamp.uLampLM.value.dispose();lamp.uLampVol.value.dispose();end.dispose();hut.dispose();nudge.dispose()}
  tick(0)
  return tick
}
