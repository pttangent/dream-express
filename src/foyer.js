import * as T from 'three'
import {cloudbank} from './cloudbank.js'
import {lit,litKeep} from './lit.js'
import {decorate} from './surface.js'
import {canvasMap} from './objects.js'
import {rod,box,bare,rounded} from './railcar.js'
import {interior,exitDoor,strap,merged} from './interior.js'
import {WIDE,HIGH,FRONT,BACK,at,DOORS,DOOR,PANES,SILL,LINTEL,SEATS,BENCHES,AISLE,BILL,BILLS,EXIT} from './foyerPlan.js'
import {posters} from './posters.js'
import {aged} from './patina.js'
import {sheet as leafOf} from './paper.js'
import {stampDesk} from './stampDesk.js'
import {nudges} from './nudge.js'
import {down} from './passage.js'

// 11, the waiting car. One has boarded, the doors have shut, and one wakes up to an empty train in
// the morning. What there is to know about the exhibition is printed where a train has its notices:
// on the bills across the aisle, over the doors and beside the way on.
const HERE=new T.Matrix4(),PI=Math.PI,{clamp,lerp,smoothstep,smootherstep}=T.MathUtils
// the cord sewn into the edge of the seats
export const PIPING=0x4a2a1f
const GAP=46,SPEED=11.5,POLE=6.4      // poles along the line: how far apart, how fast they go by, how far off

// Light on polished floor: what a ray finds that goes on from here to the windows, the walls or the
// ceiling, with the rows of seats in its way.
// The sun is half a degree wide and three.js looks for it in five places, which shows as a grid of dots along the
// edge of every shadow. Here in more, so that they run together.
const softer=mobile=>{
  const n=mobile?9:20,chunk=T.ShaderChunk.shadowmap_pars_fragment,one=/shadow = \(\s*(texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \) \)\s*\+?\s*){5}\) \* 0\.2;/
  if(!one.test(chunk))throw new Error('three.js softens its shadows differently now; see src/foyer.js')
  return chunk.replace(one,`shadow=0.;for(int i=0;i<${n};i++)shadow+=textureLod(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,${n},phi)*radius*1.35,shadowCoord.z),0.);shadow/=${n}.;`)
}
const mirrorOf=()=>{
  const f=n=>n.toFixed(3),n=PANES.length
  return `
  const vec3 PANE[${n+6}]=vec3[${n+6}](${[...PANES.map(q=>`vec3(${f(at(q.s))},${f(q.w/2)},${q.slim?'1.':'0.'})`),...DOORS.flatMap(s=>[-.325,.325].map(d=>`vec3(${f(at(s)+d)},.200,2.)`))].join()});
  vec3 beyond(vec3 r){float up=smoothstep(-.03,.10,r.y);return mix(vec3(1.10,1.16,1.24),vec3(.52,.78,1.06),up);}
  // soft is how much the picture has spread by the time it gets there
  vec3 roomAt(vec3 q,vec3 r,float rough){
    float side=r.x<0.?-1.:1.,tx=(side*${f(WIDE)}-q.x)/r.x,ty=(${f(HIGH)}-q.y)/max(r.y,1.e-4),t=min(tx,ty);
    vec3 h=q+r*t;float soft=.012+rough*t;
    vec3 c=ty<tx?vec3(.060,.068,.085):mix(vec3(.10,.12,.115),vec3(.12,.14,.19),smoothstep(1.,1.9,h.y));
    if(tx<=ty){
      float open=0.;
      for(int i=0;i<${n+6};i++){vec3 w=PANE[i];float d=abs(h.z-w.x)-w.y;if(d>.4)continue;
        open=max(open,smoothstep(soft,-soft,d)*(w.z>1.5?smoothstep(.935-soft,.935+soft,h.y)*smoothstep(1.735+soft,1.735-soft,h.y):smoothstep(${f(SILL)}-soft,${f(SILL)}+soft,h.y)*smoothstep(${f(LINTEL)}+soft,${f(LINTEL)}-soft,h.y)));}
      c=mix(c,beyond(r)*1.5,open);
    }
    // seats: boxes along either side, as high as their backs
    if(abs(r.x)>1.e-3){
      float ts=(side*${f(AISLE)}-q.x)/r.x;if(ts<0.)ts=0.;
      vec3 a=q+r*ts,b=q+r*min(t,ts+.9/abs(r.x));float hide=0.;
      for(int i=0;i<${SEATS.length};i++){float z=SEATZ[i];float t0=(z-q.z)/(abs(r.z)<1.e-4?1.e-4:r.z);if(t0>ts&&t0<t){float y=q.y+r.y*t0;hide=max(hide,smoothstep(1.16+soft,1.16-soft,y));}
        float near_=smoothstep(.55+soft,.45-soft,abs(a.z-z));hide=max(hide,near_*smoothstep(.60+soft,.60-soft,a.y));}
      c=mix(c,vec3(.075,.060,.058),hide*.92);
    }
    return c;
  }`.replace(/SEATZ\[i\]/g,'SEATZ[i]').replace('const vec3 PANE',`const float SEATZ[${SEATS.length}]=float[${SEATS.length}](${SEATS.map(q=>f(at(q.s))).join()});\n  const vec3 PANE`)
}

export async function foyer(scene,p,gi,{mobile=false,onward='',open=[]}={}){
  const own=gi.uBounce;gi.uBounce={value:1};gi.uDeep={value:!mobile};gi.uCar={value:new T.Matrix4()}
  const time={value:0},sway={value:1},still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches
  const root=new T.Group();root.name='Waiting car';scene.add(root)
  // The shared material, and on top of it the poles outside, each of which draws its shadow
  // through the car as it goes by.
  const wear=(m,finish=null,{move='',floor=false}={})=>{
    if(!finish)m.userData.useAtlas=true
    decorate(m,gi,finish,p)
    const before=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.onBeforeCompile=function(s,r){
      before.call(this,s,r);Object.assign(s.uniforms,{uTime:time,uSway:sway})
      s.fragmentShader='uniform float uTime,uSway;\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',softer(mobile)).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
        {float t=(${POLE.toFixed(2)}-dWorld.x)/uSun.x,q=mod(dWorld.z+uSun.z*t+uTime*${SPEED.toFixed(2)},${GAP.toFixed(1)});directLight.color*=1.-uSway*.88*smoothstep(.21,.10,abs(q-${(GAP/2).toFixed(1)}));}`))
      if(move)s.vertexShader='uniform float uTime,uSway;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+move)
      if(floor)s.fragmentShader=s.fragmentShader.replace('void main() {',mirrorOf()+'\nvoid main() {').replace('#include <opaque_fragment>',`{
          vec3 d=normalize(dWorld-cameraPosition),r=reflect(d,normalize(mix(vec3(0.,1.,0.),worldN,.55)));r.y=max(r.y,.003);
          float fr=.055+.945*pow(1.-max(0.,-d.y),5.);
          outgoingLight+=roomAt(dWorld+vec3(0.,.001,0.),r,.055+.10*max(0.,roughnessFactor-.25))*fr*(1.-.75*smoothstep(.35,.75,roughnessFactor));
        }
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey=()=>key+'-car'+(floor?'-floor':'')+(move?'-'+move.length:'')
    return m
  }
  const twin={side:T.DoubleSide,shadowSide:T.DoubleSide}
  const of=(k,extra={},opt={})=>{const q=p.materials[k];return wear(new T.MeshStandardMaterial({name:k,color:new T.Color(...q.albedo),roughness:q.rough,metalness:q.metal,emissive:new T.Color(...q.emission),shadowSide:T.DoubleSide,...extra}),q,opt)}
  const plain=(name,color,roughness,metalness=0,{age,...extra}={},opt)=>{const m=new T.MeshStandardMaterial({name,color,roughness,metalness,shadowSide:T.DoubleSide,...extra});return wear(age?aged(m,...age):m,null,opt)}
  const weave=canvasMap(64,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();for(const [a,b,c,d] of [[-8,-8,72,72],[72,-8,-8,72],[-40,24,24,-40],[40,104,104,40],[-40,40,24,104],[40,-40,104,24]]){g.moveTo(a,b);g.lineTo(c,d)}g.stroke()},false)
  const slots=canvasMap(128,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#0c0d0c';for(const [x,y] of [[8,8],[72,8],[-24,40],[40,40],[104,40]]){g.beginPath();g.roundRect(x,y,48,13,6);g.fill()}})
  for(const t of [weave,slots]){t.wrapS=t.wrapT=T.RepeatWrapping;t.channel=1}
  const glass=new T.ShaderMaterial({name:'Window glass',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time},
    vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 q=vec2(w.z+w.x,w.y);float wipe=smoothstep(.45,.9,n(q*vec2(2.1,5.)+3.*n(q*1.7))),low=smoothstep(1.15,.86,w.y);
      vec3 d=normalize(w-cameraPosition);float g=pow(1.-abs(abs(w.x)>1.2?d.x:d.z),4.);
      float foot=min(abs(w.y-.885),min(abs(w.y-1.285),9.)),cake=smoothstep(.085,.0,foot+.05*n(q*21.))*step(.0,w.y-.86),drops=smoothstep(.62,.80,n(q*vec2(63.,41.))*.6+n(q*17.)*.4)*(.25+low),brow=smoothstep(.55,.85,n(q*6.3))*smoothstep(.20,.02,abs(w.y-1.33));
      vec3 c=mix(vec3(.80,.90,1.02),vec3(.52,.47,.37),clamp(cake*1.2,0.,1.));float s=abs(n(q*vec2(9.,2.3)+4.)-.5);float line=(1.-smoothstep(.0,.012+fwidth(s),s))*smoothstep(.5,.8,n(q*2.7+7.));
      gl_FragColor=vec4(c,.045+.07*wipe+.12*low+.35*g+.34*cake+.10*drops+.09*brow+.10*line);}`})
  const M={mint:of('mint'),steel:of('steel'),board:of('board'),seat:of('seat'),lino:of('lino',{envMapIntensity:0},{floor:true}),ceiling:of('ceiling',{side:T.DoubleSide}),
    blind:of('blind',{side:T.DoubleSide,emissiveIntensity:.8}),alu:plain('aluminium',0xa7aaa6,.36,.75,{age:['alu',{grime:'car'}]}),chrome:plain('chrome',0xc9cbc9,.16,.95,{age:['chrome',{much:1}]}),frame:plain('seat frame',0x8c958b,.42,.25,{...twin,age:['iron',{much:.10,dust:.4}]}),cream:plain('armrest',0xd9d3c0,.40,0,{age:['resin',{dust:.35}]}),white:plain('white parts',0xaeb0bb,.5,0,{age:['resin',{dust:.8}]}),piping:plain('piping',PIPING,.5,0,{age:['skai']}),
    tube:plain('tubes, off',0x83879a,.55),rubber:plain('rubber',0x131414,.62,0,{age:['rubber']}),dark:plain('dark',0x0c0d0e,.8,0,twin),curtain:plain('curtain',0x39483f,.92,0,{...twin,age:['cloth',{much:1}]}),
    net:plain('net',0x8d9088,.6,.3,{...twin,alphaMap:weave,alphaTest:.45}),grille:plain('heater cover',0x8b918a,.42,.55,{...twin,map:slots,age:['alu',{much:1,dust:.6,grime:'car'}]}),pane:glass}
  const bins={},put=(m,g,group)=>((bins[m]??={})[group??'']??=[]).push(bare(g))
  const {straps}=interior(put,{fine:!mobile})
  for(const [name,groups] of Object.entries(bins)){
    const m=M[name];if(!m)throw Error('No such material '+name)
    const parts=Object.entries(groups).map(([group,l])=>{
      const g=merged(l);if(name==='pane')return g
      if(name!=='net'&&name!=='grille')return lit(g,p,group||null,HERE)
      const P=g.attributes.position,q=new Float32Array(P.count*2);for(let i=0;i<P.count;i++){q[2*i]=P.getX(i)/(name==='net'?.030:.10);q[2*i+1]=name==='net'?P.getZ(i)/.030:P.getY(i)/.052}
      g.setAttribute('uv1',new T.BufferAttribute(q,2));return litKeep(g,p,group||null,HERE)
    })
    const g=name==='pane'?merged(parts):join(parts)
    const o=new T.Mesh(g,m);o.name=name;o.castShadow=name!=='pane'&&name!=='tube';o.receiveShadow=name!=='pane';if(name==='pane')o.renderOrder=960;root.add(o)
  }
  // The door to the next carriage. It slides to the left.
  const door=new T.Group();door.name='way on';door.position.set(0,0,FRONT);root.add(door);door.updateMatrixWorld(true)
  for(const [k,l] of Object.entries(exitDoor())){const m={leaf:'leaf',rubber:'rubber',pane:'pane',chrome:'chrome',alu:'alu'}[k];const o=new T.Mesh(k==='pane'?merged(l):lit(merged(l),p,k==='leaf'?'leaf':null,door.matrixWorld),k==='leaf'?(M.leaf=of('leaf')):M[m]);o.name='exit '+k;o.castShadow=o.receiveShadow=k!=='pane';if(k==='pane')o.renderOrder=960;door.add(o)}

  // Where wall and roof meet there is no slit for the sun: this is never seen, it only casts
  {const o=new T.Mesh(merged([-1,1].map(k=>box(Math.min(k*(WIDE+.006),k*(WIDE+.12)),Math.max(k*(WIDE+.006),k*(WIDE+.12)),1.84,2.36,FRONT-.1,BACK+.1))),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));o.name='outer skin';o.castShadow=true;root.add(o)}

  // Straps, all of them giving way to the same bend at the same moment, or nearly
  const S=strap(),swing='{float z0=instanceMatrix[3].z,a=uSway*(.050*sin(uTime*1.9+z0*.22)+.028*sin(uTime*4.7+z0*1.31)),c=cos(a),s=sin(a);transformed.xy=mat2(c,s,-s,c)*transformed.xy;}'
  const spot=new T.Matrix4()
  for(const [g,m] of [[S.band,plain('strap band',0x3b4138,.8,0,{age:['cloth',{own:true}]},{move:swing})],[S.ring,plain('strap ring',0xd8d6c8,.34,0,{age:['resin',{own:true,dust:.4,much:1.1}]},{move:swing})]]){
    const one=lit(merged(g),p,null,HERE),o=new T.InstancedMesh(one,m,straps.length);straps.forEach((q,i)=>o.setMatrixAt(i,spot.makeTranslation(...q)));o.name=m.name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;root.add(o)
  }

  // ---- paper ----
  const print=await posters({mobile,onward,open}),touch=[]
  const sheet=(map,g,group,key,{glow=0,move='',age,...extra}={})=>{
    g.setAttribute('uv1',g.attributes.uv.clone());map.channel=1
    const m=wear(aged(new T.MeshStandardMaterial({name:'paper',map,roughness:.62,...(glow?{emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow}:{}),...extra}),...age),null,{move})
    const o=new T.Mesh(litKeep(g,p,group,HERE),m);o.name='notice '+key;o.receiveShadow=true;o.castShadow=!!move;o.userData.notice=key;root.add(o);touch.push(o);return o
  }
  BILLS.forEach((s,i)=>{
    const z=at(s),top=(BILL.y+BILL.h).toFixed(3)
    const blow=`{float a=uSway*(.030*sin(uTime*1.35+${(i*1.7).toFixed(1)})+.014*sin(uTime*3.9+${(i*.9).toFixed(1)}));float d=transformed.y-${top};transformed.z+=-sin(a)*d;transformed.y=${top}+cos(a)*d;}`
    for(const f of [1,-1]){
      const {map,left,right}=(f>0?print.bills:print.backs)[i],key=[left,right]
      const g=hanging(BILL.w,BILL.h,i*2+(f<0?1:0),mobile);if(f<0)g.rotateY(PI);g.translate(0,BILL.y+BILL.h/2,z+f*.0015);sheet(map,g,'bill'+i,key,{move:blow,glow:.07,age:['paper',{much:.42,seed:.13+i*.217+(f<0?.5:0),dust:i%3===1?.8:.15,size:[BILL.w,BILL.h]}]})
    }
  })
  // the line, over every door, on the slanting lid
  for(const s of DOORS)for(const k of [1,-1]){
    const g=new T.PlaneGeometry(1.36,.235).translate(0,-.012,.006),m=new T.Matrix4().makeBasis(new T.Vector3(0,0,k),new T.Vector3(-k*.702,.711,0),new T.Vector3(-k*.711,-.702,0)).setPosition(k*1.1915,1.980,at(s))
    sheet(print.line,g.applyMatrix4(m),'cove','line',{glow:.06,age:['plate',{much:1,size:[1.36,.235],seed:s*.13+k}]})
  }
  for(const [k,key] of [[1,'notice'],[-1,'credits']]){
    const x=k*.625,y=1.085,z=FRONT+.012;sheet(print[key],new T.PlaneGeometry(.364,.515).translate(x,y,z),'end',key,{glow:.05,age:['plate',{much:.9,size:[.364,.515],seed:k*.3+.5}]})
    const f=new T.Shape();f.moveTo(-.196,-.272);f.lineTo(.196,-.272);f.lineTo(.196,.272);f.lineTo(-.196,.272);f.closePath();f.holes.push(rounded(0,-.2575,.364,.515,.004,T.Path))
    const o=new T.Mesh(lit(bare(new T.ExtrudeGeometry(f,{depth:.016,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1}).translate(x,y,FRONT)),p,'end',HERE),M.alu);o.castShadow=o.receiveShadow=true;root.add(o)
  }
  sheet(print.next,new T.PlaneGeometry(.78,.150).translate(0,1.968,FRONT+.052),'end','line',{glow:.34,age:['plate',{much:1,size:[.78,.15],seed:.7}]})
  {const o=new T.Mesh(lit(bare(box(-.41,.41,1.880,2.056,FRONT,FRONT+.050,.008)),p,'end',HERE),M.steel);o.castShadow=o.receiveShadow=true;root.add(o)}

  // ---- outside: poles, and what is left of the wires between them ----
  const far=new T.MeshBasicMaterial({color:new T.Color(.40,.47,.56)}),line=new T.Group();line.name='poles';scene.add(line)
  const poleAt=new T.Mesh(merged([new T.CylinderGeometry(.10,.15,14,10).translate(0,0,0),box(-.9,.9,3.2,3.32,-.05,.05),box(-.9,.9,2.5,2.62,-.05,.05)]),far)
  for(let i=-2;i<=2;i++){const o=i===-2?poleAt:poleAt.clone();o.position.set(POLE,0,i*GAP);line.add(o)}
  line.traverse(o=>{o.userData.excludeProbe=true;o.frustumCulled=false})

  // Dust, seen only where the sun comes in
  const N=mobile?90:170,D=new Float32Array(N*4),dust=new T.BufferGeometry(),P=new Float32Array(N*3),A=new Float32Array(N)
  for(let i=0;i<N;i++)D.set([Math.random()*2.6-1.3,Math.random()*1.9+.1,FRONT+Math.random()*(BACK-FRONT),Math.random()*6.28],i*4)
  dust.setAttribute('position',new T.BufferAttribute(P,3));dust.setAttribute('a',new T.BufferAttribute(A,1))
  const motes=new T.Points(dust,new T.ShaderMaterial({name:'Dust',transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float a;varying float v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);v=a*smoothstep(.25,.6,-q.z)*smoothstep(9.,3.,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=clamp(6./-q.z,1.2,5.);}',
    fragmentShader:'varying float v;void main(){float d=length(gl_PointCoord-.5);if(v<.01)discard;gl_FragColor=vec4(vec3(1.,.93,.78)*v*smoothstep(.5,.1,d),1.);}'}))
  motes.name='dust';motes.frustumCulled=false;motes.renderOrder=970;motes.userData.excludeProbe=true;root.add(motes)
  const [sx,sy,sz]=p.sun
  const inSun=(x,y,z)=>{const t=(WIDE-x)/sx,b=y+sy*t,c=z+sz*t;if(b<SILL||b>LINTEL+.06)return 0;return PANES.some(q=>Math.abs(c-at(q.s))<q.w/2-.02)||DOORS.some(s=>[-.325,.325].some(d=>Math.abs(c-at(s)-d)<.18))?1:0}

  // ---- what the door waits for ----
  const lock={
    sound:null,get open(){return desk.open},
    skip(){desk.skip();asks.done()},
    known(){this.skip()},
    tried(){if(desk.t>=0&&!desk.open)return true;nudge.urge();shake=0}
  }
  const desk=stampDesk(p,root,plain,{say:n=>lock.sound?.(n,desk.stamp.position)}),nudge=nudges(scene,{amp:.8})
  const asks=nudge.add(desk.stamp,{near:4.6,door:true,soft:1.5});let ajar=0,shake=9,near=0,slid=false
  // it slides behind the wall as far as its handle
  const WAY=.60

  // ---- what can be touched ----
  const ghost=(b,data)=>{const o=new T.Mesh(b,new T.MeshBasicMaterial());o.visible=false;Object.assign(o.userData,data);root.add(o);return o}
  const seats=[]
  for(const k of [-1,1]){
    for(const {s,dir} of SEATS){const z=at(s)-dir*.31;seats.push(ghost(box(Math.min(k*AISLE,k*WIDE),Math.max(k*AISLE,k*WIDE),.1,.95,z-.25,z+.25),{sit:{at:[k*1.05,1.17,at(s)-dir*.25],to:[k*2.4,1.05,at(s)-dir*3.2],up:[0,1.55,at(s)-dir*.55]}}))}
    for(const [a,b] of BENCHES){const z=(at(a)+at(b))/2;seats.push(ghost(box(Math.min(k*(WIDE-.5),k*WIDE),Math.max(k*(WIDE-.5),k*WIDE),.1,.9,at(b),at(a)),{sit:{at:[k*(WIDE-.33),1.17,z],to:[-k*2,1.12,z-1.1],up:[k*.12,1.55,z]}}))}
  }
  const back=ghost(box(WIDE-.12,WIDE+.1,0,DOOR.h,-DOOR.w/2,DOOR.w/2),{name:'way back'})
  const way=ghost(box(-EXIT.w/2-.05,EXIT.w/2+.05,0,2.08,FRONT-.06,FRONT+.06),{name:'way on'})
  // it comes out of the cloud it went into at the platform, and here it is morning
  const pace={cloud:0}
  let bank=null,gone=9
  const tick=(t,cam,moving)=>{
    const dt=Math.min(.07,Math.max(0,t-(tick.t??t)));tick.t=t;time.value=t
    if(!moving&&cam){
      desk.tick(dt);nudge(t,cam);if(desk.open&&!ajar)lock.sound?.('open')
      near=desk.open?near+((1-smoothstep(cam.position.z-FRONT,1.1,2.3))*(1-smoothstep(Math.abs(cam.position.x),.5,.9))-near)*(1-Math.exp(-4*dt)):0;if(near>.02&&!slid){slid=true;lock.sound?.('slide')}else if(near<.01)slid=false
      ajar=desk.open?Math.max(.0001,ajar+(1-ajar)*(1-Math.exp(-4*dt))):0;shake+=dt
      door.position.x=-lerp(.030*ajar,WAY,near)+(shake<.6?.0035*Math.sin(shake*72)*Math.exp(-shake*8):0)
    }
    // clouds go by between the sun and the train
    const k=still?1:clamp(.93+.16*Math.sin(t*.23+1.4)+.11*Math.sin(t*.61)+.05*Math.sin(t*1.7),.56,1.08)
    let sunny=k,sky=k;if(bank&&gone<4.6){gone+=dt;pace.cloud=1-clamp((gone-1.1)/3.4,0,1);bank.set(1,1-pace.cloud,dt);const c=smoothstep(gone,1.7,3.5);sunny=k*(.04+.96*c);sky=k*(.74+.26*c)}
    if(tick.sun)tick.sun.intensity=sunny
    gi.uBounce.value=own.value*sky;p.scatter=tick.scatter*sunny;sway.value=still?0:1
    // the shadow follows the same clock: see wear()
    line.position.z=GAP/2-((t*SPEED)%GAP)
    for(let i=0;i<N;i++){const f=D[i*4+3],x=D[i*4]+.10*Math.sin(t*.17+f),y=D[i*4+1]+.09*Math.sin(t*.13+f*2.1),z=D[i*4+2]+.14*Math.sin(t*.11+f*1.3);P.set([x,y,z],i*3);A[i]+=((inSun(x,y,z)?.55+.45*Math.sin(t*.9+f*5):0)*k-A[i])*Math.min(1,dt*6)}
    dust.attributes.position.needsUpdate=dust.attributes.a.needsUpdate=true
  }
  tick.scatter=p.scatter;tick.doors=[way,door];tick.back=[back]
  tick.light=sun=>{tick.sun=sun}
  const ray0=(ray,l)=>ray.intersectObjects(l,false)[0]
  const q0=new T.Quaternion(),q1=new T.Quaternion(),aim=new T.Object3D(),look=(a,b,q)=>{aim.position.set(...a);aim.lookAt(2*a[0]-b[0],2*a[1]-b[1],2*a[2]-b[2]);return q.copy(aim.quaternion)}
  function stamp(){
    desk.press();asks.done()
    return {tone:null,message:'蓋章後，向前走進花核'}
  }
  tick.gear={lock,stamp,
    pace,
    emerge(){gone=0;pace.cloud=1;bank??=cloudbank(root,{light:[.86,.90,.96],seed:40});bank.set(1,0,0)},
    hit(ray,peek){
      const s=ray0(ray,[desk.reach]);if(s&&s.distance<2.6)return peek?{tone:null}:stamp()
      const a=ray0(ray,touch),b=ray0(ray,seats);
      if(a&&a.distance<7&&(!b||a.distance<b.distance+.2)){const key=a.object.userData.notice;return {tone:'paper',source:a.point,notice:Array.isArray(key)?key[a.uv1&&a.uv1.x>.5?1:0]:key}}
      if(b&&b.distance<3.2)return {tone:'seat',source:b.point,sit:b.object.userData.sit}
      return null
    },
    // something to read or sit on, nearer than the door behind it
    before:(ray,d)=>[touch,seats,[desk.reach]].some(l=>{const a=ray0(ray,l);return a&&a.distance<d+.02&&a.distance<7}),
    get gape(){return door.position.x},
    stay(){door.position.x=-.030*ajar},
    // On: down the aisle and through the door, which somebody slides open. Back: to the door one
    // came in by, and the eyes shut on the way.
    leave(s,from,cam,hurry,rear){
      if(!rear){
        const w=down(s,from.position,0,0,FRONT,-1,hurry);cam.position.set(...w.at);look([0,1.52,0],[0,1.50,-6],q1);cam.quaternion.copy(q0.copy(from.quaternion).slerp(q1,smootherstep(s,0,.8)))
        door.position.x=-lerp(lerp(.030*ajar,WAY,near),WAY,smootherstep(w.gone,-1.9,-.5))
        return {lids:1,daze:.5*w.white,white:Math.max(1e-6,w.white),sound:w.gone>-1.9?'slide':null,done:w.done}
      }
      const p0=from.position,end=[.42,1.55,0],l=Math.hypot(p0.x-end[0],p0.z-end[2]),walk=clamp(l/4.4,.8,3.1),k=smootherstep(s,.12,.12+walk),a=.12+walk
      // out of the seats first, then along the aisle
      const kx=Math.min(1,smootherstep(s,.05,.75))
      cam.position.set(lerp(p0.x,lerp(0,end[0],smoothstep(k,.6,1)),kx),lerp(p0.y,end[1],k)+.014*Math.sin(s*8.6)*k*(1-k)*4,lerp(p0.z,end[2],k))
      look([.3,1.55,0],[3,1.42,.05],q1)
      cam.quaternion.copy(q0.copy(from.quaternion).slerp(q1,smootherstep(s,.05,Math.max(.7,walk*.8))))
      const shut=hurry!=null?clamp((s-hurry)/.6,0,1):0,lids=Math.min(1-shut,1-smootherstep(s,a+.05,a+.85))
      return {lids,daze:Math.max(shut,.6*smoothstep(s,a-.1,a+.8)),sound:null,done:lids<=.001}
    }
  }
  tick.dispose=()=>{nudge.dispose();print.dispose();weave.dispose();slots.dispose()}
  tick(0)
  return tick
}
// A bill as it hangs from its clip: rolled up for the post, it still wants to roll, and its foot stands away from the other one's
function hanging(w,h,n,mobile){
  const g=leafOf(w,h,{bow:0,off:0,n:mobile?16:44,seed:n}),P=g.attributes.position,s=Math.sin(n*2.7)
  for(let i=0;i<P.count;i++){const x=P.getX(i),d=(h/2-P.getY(i))/h,u=2*x/w;P.setZ(i,.0004+d*d*(.013+.010*u*u*(1+.5*s)+.005*Math.sin(x*6.3+n)+.0035*Math.sin(x*13+n*3))+.0016*d*Math.sin(x*21+n))}
  g.computeVertexNormals();return g
}
function join(l){
  const names=Object.keys(l[0].attributes),g=new T.BufferGeometry()
  for(const n of names){const size=l[0].attributes[n].itemSize,a=new Float32Array(l.reduce((s,q)=>s+q.attributes[n].count,0)*size);let o=0;for(const q of l){a.set(q.attributes[n].array,o);o+=q.attributes[n].array.length}g.setAttribute(n,new T.BufferAttribute(a,size))}
  return g
}
