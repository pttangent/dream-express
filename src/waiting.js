import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {random} from './plan.js'
import {STOVE,SEATS,SIDE,HUT,LAMP} from './stationPlan.js'
import {hearth,spoutSteam,pulse} from './fire.js'
import {thing,skin,relief,drape} from './things.js'
import {aged} from './patina.js'
import {turn} from './clock.js'

// Inside the hut of 00: two rows of seats, a stove, and something to eat. Two people were here all night. A bow to one scene in a film about trains, distance and the
// speed at which petals fall; it is not explained anywhere.

const FALL=.05        // metres in a second
const HEAT='vec3(.26,.095,.026)'
export const ember={at:[STOVE[0],.54,STOVE[1]-.215],heat:HEAT}
// The fire is behind an opening, and its frame keeps the light off whatever is under it. How much of the
// fire one can see from p, looked for in four places of it.
export const doorway=`float firelight(vec3 p){
  vec3 q=p-vec3(${STOVE[0].toFixed(3)},.555,${STOVE[1].toFixed(3)});float seen=0.;
  for(int i=0;i<4;i++){vec3 s=vec3((float(i&1)-.5)*.10,(float(i>>1)-.5)*.11-.01,-.10);vec2 o=mix(s.xy,q.xy,clamp(-.105/min(q.z-s.z,-.105),0.,1.));vec2 e=smoothstep(vec2(.024),vec2(-.024),abs(o)-vec2(.104,.108));seen+=e.x*e.y;}
  return seen*.25;
}`

const bare=g=>{const n=g.attributes.position.count;g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2).fill(-1),2));return g}

function gingham(){
  const N=64,data=new Uint8Array(N*N*4),cream=[.93,.80,.64],red=[.66,.235,.135],put=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const k=((x>=N/2)+(y>=N/2))/2,weave=.93+.10*((x+y&2)>>1)
    data.set([...put(cream,red,k).map(q=>255*Math.min(1,Math.pow(q*weave,1/2.2))),255],(y*N+x)*4)
  }
  const t=new T.DataTexture(data,N,N);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.generateMipmaps=true;t.channel=1;t.needsUpdate=true
  return t
}
const frame=(w,d,r,Path=T.Shape)=>{
  const s=new Path(),a=w/2,b=d/2
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,1.5*Math.PI)
  return s
}
// An open box of thin wood
function lunchBox(w,d,h){
  const wall=frame(w,d,.018);wall.holes.push(frame(w-.007,d-.007,.0145,T.Path))
  return [new T.ExtrudeGeometry(wall,{depth:h,bevelEnabled:true,bevelSize:.0010,bevelThickness:.0010,bevelSegments:2,curveSegments:8}).rotateX(-Math.PI/2),new T.ShapeGeometry(frame(w-.004,d-.004,.016),6).rotateX(-Math.PI/2).translate(0,.003,0)]
}

function flurry(time){
  const rnd=random(505),P=[],C=[],S=[],I=[],quad=(rest,x,y,z)=>{
    const n=P.length/3,s=.0066+.0032*rnd(),seed=[rnd(),rnd(),rnd(),rest]
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x,y,z);C.push(a,b,s);S.push(...seed)}
    I.push(n,n+1,n+2,n,n+2,n+3)
  }
  // where the sky is open: between the roof and the train, and at either end of the hut
  for(let i=0;i<44;i++)quad(0,-9+13*rnd(),rnd(),-1.85+1.2*rnd())
  for(let i=0;i<22;i++)quad(0,2+4*rnd(),rnd(),-1.6+5.2*rnd());for(let i=0;i<22;i++)quad(0,-7.6+3.6*rnd(),rnd(),-1.6+5.2*rnd())
  // and on the ground, what the air has carried in: thick on the step of the hut, a few inside
  for(let i=0;i<54;i++)quad(1,-1+3.6*(rnd()+rnd()-1),.0035,HUT.z0-.1-2.1*Math.pow(rnd(),1.4))
  for(let i=0;i<12;i++)quad(1,HUT.open[0]+.3+2.5*rnd(),.0085,HUT.z0+.85*Math.pow(rnd(),1.6))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('corner',new T.Float32BufferAttribute(C,3));g.setAttribute('seed',new T.Float32BufferAttribute(S,4));g.setIndex(I)
  const m=new T.ShaderMaterial({name:'Petals',side:T.DoubleSide,uniforms:{time},
    vertexShader:`attribute vec3 corner;attribute vec4 seed;uniform float time;varying vec2 v;varying float day;
    mat3 turn(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
    void main(){
      vec3 p=position,q=vec3(corner.x*.82,0.,corner.y)*corner.z,n;float t=time;
      vec3 a=seed.xyz*6.283;
      if(seed.w<.5){
        // five centimetres in a second, whatever the air does with it sideways
        p.y=mod(position.y*2.7-t*${FALL.toFixed(3)},2.7);
        p.x+=.10*sin(t*.31+a.x)+.03*sin(t*.93+a.y);p.z+=.09*sin(t*.27+a.z);
        a+=t*vec3(.41+.5*seed.x,.33,.27+.5*seed.y);
        q*=smoothstep(0.,.05,p.y)*smoothstep(2.7,2.45,p.y);
      }else a=vec3(.16*(seed.x-.5),a.y,.16*(seed.z-.5));
      mat3 r=turn(a);n=r*vec3(0.,1.,0.);p+=r*q;v=corner.xy;
      // the hut keeps the sun off whatever is behind it
      float high=smoothstep(-3.4,-4.,p.x)*.5+smoothstep(1.3,1.9,p.x);
      day=.30+.16*abs(n.y)+high*.95*abs(dot(n,normalize(vec3(-.68,.168,.73))));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec2 v;varying float day;
    void main(){
      float y=v.y*.5+.5,w=.94*pow(sin(3.1416*pow(y,.72)),.62)*(.55+.45*y);
      if(abs(v.x)>w||y>.97-.13*exp(-v.x*v.x*60.))discard;
      gl_FragColor=vec4(mix(vec3(.96,.70,.74),vec3(1.,.93,.92),smoothstep(0.,.55,y))*day,1.);
    }`})
  const o=new T.Mesh(g,m);o.name='petals';o.frustumCulled=false;o.userData.excludeProbe=true
  return o
}

export function waiting(root,{wear,of,time,lamp,mobile,things}){
  const group=new T.Group();group.name='Waiting';root.add(group)
  const plain=(name,color,roughness,metalness=0,{age,...extra}={})=>{const m=new T.MeshStandardMaterial({name,color,roughness,metalness,...extra});return wear(age?aged(m,...age):m,null,true)}
  const add=(g,m,name,parent=group)=>{
    if(Array.isArray(g))g=mergeGeometries(g.map(q=>q.index?q.toNonIndexed():q))
    const o=new T.Mesh(g.attributes.uv1?g:bare(g),m);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o
  }
  // something modelled: where, how large, which way round
  const put=(name,parent,size,at,turn=[0,0,0],g=thing(things[name]),m=wear(skin(name,things[name]),null,true))=>{const o=add(g,m,name,parent);o.scale.setScalar(size);o.position.set(...at);o.rotation.set(...turn);return o}
  const rnd=random(1995),box=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,3,r).translate(x,y,z)
  const rod=(r,l,x,y,z,axis)=>{const g=new T.CylinderGeometry(r,r,l,14);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return g.translate(x,y,z)}

  // Seats, bolted to one rail along each wall: blue, orange, blue. Scratched by whoever sat here before.
  const row=new T.Group();row.position.set(SEATS.x,0,SEATS.z);row.rotation.y=Math.PI/2;group.add(row)
  const other=new T.Group();other.position.set(SIDE.x,0,SIDE.z);group.add(other)
  const shell=thing(things.seat).rotateY(Math.PI/2).scale(.486,.520,.486).translate(.255,.388,0),top=relief(shell,[0,.52],[-.25,.25])
  const pipe=plain('seat frame',0x54555a,.34,.85,{age:['chrome',{much:1.1,dust:.6}]}),places=[[],[]],at=new T.Matrix4()
  for(const [to,n] of [[row,SEATS.n],[other,SIDE.n]]){
    const z=i=>(i-(n-1)/2)*SEATS.pitch,all=[...Array(n).keys()],l=n*SEATS.pitch-.14;to.updateMatrix()
    for(const i of all)places[i%2].push(to.matrix.clone().multiply(at.makeTranslation(0,0,z(i))))
    add([rod(.019,l,.27,.360,0,'z'),...[-1,1].flatMap(s=>[rod(.017,.35,.27,.18,s*(l/2-.18)),rod(.015,.40,.27,.016,s*(l/2-.18),'x'),...[-1,1].map(q=>rod(.019,.010,.27+q*.19,.005,s*(l/2-.18)))]),...all.map(i=>box(.17,.010,.20,.003,.28,.383,z(i)))],pipe,'seat frame',to)
  }
  // sixteen pictures is all a material may look at: what is not metal does without the one for metal
  ;[['seats blue',0x4c6d92],['seats orange',0xb9643a]].forEach(([name,color],k)=>{
    const c=new T.Color(color).multiplyScalar(2),o=new T.InstancedMesh(shell,wear(aged(skin(name,things.seat,{color:c,metalness:0,metalnessMap:null,side:T.DoubleSide,shadowSide:T.DoubleSide}),'shell',{much:.9,seed:k*.4,dust:.35}),null,true),places[k].length)
    places[k].forEach((q,i)=>{o.setMatrixAt(i,q);o.setColorAt(i,new T.Color().setScalar(.88+.2*rnd()))});o.name=name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;group.add(o)
  })

  // Lunch, on the cloth it came in
  const BOX={x:.250,z:.113,a:.30,w:.142,d:.165},LONG={x:.285,z:-.128,a:1.50,w:.084,d:.168},FLASK={x:.262,z:-.026},inside=(q,x,z,e=.004)=>{const c=Math.cos(q.a),s=Math.sin(q.a),u=(x-q.x)*c-(z-q.z)*s,v=(x-q.x)*s+(z-q.z)*c;return Math.abs(u)<q.w/2+e&&Math.abs(v)<q.d/2+e}
  const check=gingham(),spread=drape({half:.182,at:[.292,.004],turn:.21,top,flat:(x,z)=>inside(BOX,x,z)||inside(LONG,x,z)||Math.hypot(x-FLASK.x,z-FLASK.z)<.036,rnd})
  {const U=spread.attributes.uv1;for(let i=0;i<U.array.length;i++)U.array[i]/=.056}
  add(bare(spread),plain('cloth',0xffffff,.93,0,{map:check,side:T.DoubleSide,shadowSide:T.DoubleSide,age:['cloth',{much:.6,size:[.056,.056]}]}),'cloth',row)
  // what stands on the seat leans the way the seat does
  const stand=(o,{x,z,a=0,w=.05,d=.05},over=.0045,shift=0)=>{
    const h=(u,v)=>top(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)),e=.42,A=h(w*e,0),B=h(-w*e,0),C=h(0,d*e),D=h(0,-d*e)
    o.position.set(x,(A+B+C+D)/4+over,z+shift);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-(A-B)/(2*w*e),1,-(C-D)/(2*d*e)).applyAxisAngle(new T.Vector3(0,1,0),a).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a));return o
  }
  stand(put('bento',row,.165,[0,0,0]),BOX)
  const tray=stand(new T.Group(),LONG);row.add(tray)
  const wood=wear(aged(new T.MeshStandardMaterial({name:'lunch box',color:0xb58a58,roughness:.62}),'wood',{own:true,much:.5,dust:0}),null,true),lacquer=plain('chopsticks',0x5c1f14,.24,0,{age:['resin',{own:true,dust:0,much:.5}]})
  add(lunchBox(LONG.w,LONG.d,.036),wood,'lunch box',tray)
  const ball=thing(things.onigiri),pressed=wear(skin('rice',things.onigiri,{metalness:0}),null,true),rice=[0,1,2,3].map(i=>{const o=put('rice ball',tray,.0605,[0,.0040,(i-1.5)*.0400],[.05*(rnd()-.5),.16*(rnd()-.5)+(i%2)*Math.PI,0],ball,pressed);o.position.x=.003*(rnd()-.5);return o})
  // two pairs of chopsticks
  const pair=(to,x,y,z,a)=>{const o=add([-1,1].map(s=>{const g=new T.CylinderGeometry(.0013,.0026,.190,10).rotateZ(Math.PI/2);return g.rotateY(s*.022).translate(0,0,s*.0046)}),lacquer,'chopsticks',to);o.position.set(x,y,z);o.rotation.set(0,a,.02)}
  const rest=stand(new T.Group(),BOX);row.add(rest);pair(rest,.004,.0455,.040,-.10);pair(tray,-.030,.0395,.004,1.50)
  // a flask in the middle of the seat, where it is flattest, between the two boxes: upright, on the cloth; and a cup on either side
  {const h=[0,1,2,3,4,5,6,7].map(i=>top(FLASK.x+.027*Math.cos(i*.785),FLASK.z+.027*Math.sin(i*.785)));put('flask',row,.248,[FLASK.x,(Math.max(...h)+Math.min(...h))/2+.0040,FLASK.z],[0,1.1,0]);group.userData.lean=Math.max(...h)-Math.min(...h)}
  const tea=[[.32,SEATS.pitch-.11,.5],[.29,-SEATS.pitch+.12,2.2]].map(([x,z,a])=>{const o=put('cup',row,.074,[0,0,0]),near=z>0?z-SEATS.pitch:z+SEATS.pitch;stand(o,{x,z:near,a},.0004,z-near);return o})

  // The stove. Somebody keeps it going.
  const heat=new T.Group();heat.position.set(STOVE[0],0,STOVE[1]);group.add(heat)
  const iron=plain('stove tray',0x2b2928,.55,.7,{age:['iron',{much:1,dust:1,seed:.2}]})
  add([box(.84,.010,.84,.003,0,.009,0),box(.84,.030,.014,.004,0,.022,.413),box(.84,.030,.014,.004,0,.022,-.413),box(.014,.030,.84,.004,.413,.022,0),box(.014,.030,.84,.004,-.413,.022,0)],iron,'stove tray',heat)
  put('stove',heat,.92,[0,.012,0],[0,Math.PI,0])
  // poker, against the rim
  const poker=add([rod(.0045,.60,0,.30,0),new T.TorusGeometry(.017,.0042,8,20).translate(0,.617,0),rod(.0043,.035,.016,.004,0,'x')],plain('poker',0x47433f,.42,.85,{age:['iron',{much:.7,own:true}]}),'poker',heat);poker.position.set(.335,.020,-.335);poker.rotation.set(.40,.5,.46)
  put('coal',heat,.305,[.585,.004,-.02],[0,-2.1,0])
  const fire=hearth({w:.208,h:.216,time,steps:mobile?16:32});fire.rotation.y=Math.PI;fire.position.set(0,.555,-.205);heat.add(fire)
  // and its light on the floor in front of it
  const blaze=new T.SpotLight(0xff7526,0,3.4,1.02,1,1.6);blaze.name='firelight';blaze.position.set(0,.57,-.20);blaze.target.position.set(0,.02,-1.15);heat.add(blaze,blaze.target)
  const kettle=new T.Group();kettle.position.set(-.01,.893,-.035);kettle.rotation.y=-.62;heat.add(kettle)
  put('kettle',kettle,.300,[-.015,0,0])
  const wisp=spoutSteam(time,lamp,LAMP,mobile);wisp.rotation.y=Math.PI;wisp.position.set(-.152,.158,.004);kettle.add(wisp)

  // On the wall it is as late as it is. The clock was modelled in one piece, with its hands at ten past ten: its face is cut
  // out, and a picture of the same face without them laid in (tools/clock-dial.py)
  const bezel=thing(things.clock);{const P=bezel.attributes.position,I=bezel.index.array,keep=[];for(let i=0;i<I.length;i+=3){const q=[0,1,2].map(k=>I[i+k]),mid=f=>q.reduce((n,a)=>n+f(a)/3,0),in_=Math.hypot(mid(a=>P.getX(a)),mid(a=>P.getY(a)-.5))<.390&&mid(a=>P.getZ(a))>.003;if(!in_)keep.push(...q)}bezel.setIndex(keep)}
  const clock=put('clock',group,.315,[.005,1.67,HUT.z1-.018],[0,Math.PI,0],bezel)
  const paper=new T.CircleGeometry(.398,72);{const u=paper.attributes.uv.array;for(let i=0;i<u.length;i++)u[i]=.5+(u[i]-.5)*.398/.40;paper.setAttribute('uv1',paper.attributes.uv);paper.setAttribute('uv',new T.BufferAttribute(new Float32Array(u.length).fill(-1),2))}
  add(paper,wear(new T.MeshStandardMaterial({name:'dial',map:things.dial,roughness:.55}),null,true),'dial',clock).position.set(0,.5,.0112)
  const black=plain('clock hands',0x15130f,.42),arm=(pts,z,m,name)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(q=>new T.Vector2(...q))),{depth:.004,bevelEnabled:true,bevelThickness:.0014,bevelSize:.0014,bevelSegments:2}),o=add(g,m,name,clock);o.position.set(0,.5,z);return o}
  const hour=arm([[-.007,-.02],[.007,-.02],[.009,.09],[.020,.150],[0,.222],[-.020,.150],[-.009,.09]],.017,black,'hour hand'),minute=arm([[-.007,-.03],[.007,-.03],[.0115,.10],[.0020,.335],[-.0020,.335],[-.0115,.10]],.025,black,'minute hand')
  const second=add([box(.0055,.36,.004,.0015,0,.115,0),new T.CylinderGeometry(.017,.017,.008,20).rotateX(Math.PI/2)],plain('second hand',0x7c1d14,.4),'second hand',clock);second.position.set(0,.5,.035)
  // and somebody sweeps the petals out
  put('broom',group,1.22,[HUT.x1-.290,.006,2.36],[0,.22,-.205])
  group.add(flurry(time))

  // One for you. A little later there is one less on the other side as well.
  const reach=new T.Mesh(new T.BoxGeometry(.46,.24,.46).translate(.30,.50,0),new T.MeshBasicMaterial());reach.visible=false;row.add(reach)
  // Six of the nine have nothing on them. From the row at the back one looks out at the train, from the other at the stove, and past it
  const seats=[],free=(x,z,sit)=>{const o=new T.Mesh(new T.BoxGeometry(.46,.66,.46).translate(x,.62,z),new T.MeshBasicMaterial());o.visible=false;o.name='free seat';o.userData.sit=sit;group.add(o);seats.push(o)}
  for(let i=0;i<SEATS.n;i++){if(i>0&&i<SEATS.n-1)continue;const x=SEATS.x+(i-(SEATS.n-1)/2)*SEATS.pitch;free(x,SEATS.z-.27,{at:[x,1.16,SEATS.z-.34],to:[x*.6,1.28,-1.2],up:[x,1.55,SEATS.z-.80]})}
  for(let i=0;i<SIDE.n;i++){const z=SIDE.z+(i-(SIDE.n-1)/2)*SEATS.pitch;free(SIDE.x+.27,z,{at:[SIDE.x+.34,1.16,z],to:[-.20,1.02,z*.55],up:[SIDE.x+.82,1.55,z]})}
  let now=0,due=null
  const gone=new Map(),take=o=>o&&gone.set(o,now),left=()=>rice.filter(o=>!gone.has(o))
  return {
    hit(ray,peek){
      reach.updateWorldMatrix(true,false)
      const [at]=ray.intersectObject(reach,false)
      const seat=ray.intersectObjects(seats,false)[0]
      if(seat&&seat.distance<2.8&&(!at||seat.distance<at.distance))return {tone:'seat',source:seat.point,sit:seat.object.userData.sit}
      if(!at||at.distance>2.6||due!==null||!left().length)return null
      if(!peek){take(left()[0]);due=now+2.8}
      return {tone:'bite'}
    },
    tick(t){
      now=t
      const burn=pulse(t);fire.material.uniforms.power.value=burn;blaze.intensity=4.2*burn*burn;blaze.position.x=.012*Math.sin(t*7.3)+.008*Math.sin(t*11.9);blaze.position.y=.57+.010*Math.sin(t*9.1);turn(hour,minute,second)
      if(due!==null&&t>=due){due=null;take(left().at(-1))}
      for(const [o,s] of gone){const k=Math.min(1,(t-s)/.42);o.scale.setScalar(.0605*Math.max(.0001,1-k*k));o.position.y=.004+.05*k;o.visible=k<1}
    },
    get rice(){return left().length},
    dispose(){check.dispose()}
  }
}
