import * as T from 'three'
import {FRONT} from './cloud.js'
import {aged} from './patina.js'
import {merged} from './interior.js'
// One flower and one vase. The flower lies by the door one came in by, beside the feet that stand still there, and it
// cannot be had. The vase stands before the way out, empty, and cannot be moved. In between there is only this: that
// one turns round. Then whoever was behind has put the flower down, and gone, and the cloud opens over the place.
const PI=Math.PI,{smootherstep:ease_,lerp,clamp}=T.MathUtils,ease=(a,b,t)=>ease_(t,a,b)
const START=new T.Vector3(.50,.012,-.30),STAND=new T.Vector3(0,0,FRONT+.24),MOUTH=.230,TALL=1.12,BIG=1.18
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4711)
// A windflower: eight petals of silk, a black middle, a ruff of cut leaves under it, and a stem with a bend in it.
// The head is at the origin and looks along +y; the stem goes down.
function anemone(){
  const parts={petal:[],dark:[],green:[]}
  const petal=(turn,tilt,long,wide,seed,flat=1)=>{
    const n=14,m=9,g=new T.PlaneGeometry(1,1,m-1,n-1),P=g.attributes.position,C=new Float32Array(P.count*3),c=new T.Color(),deep=new T.Color(.40,.170,.185),pale=new T.Color(.66,.62,.44),edge=new T.Color(.70,.50,.465)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const t=i/(n-1),u=j/(m-1)*2-1,w=wide*Math.pow(Math.sin(Math.min(1,.10+t*.98)*PI*.86),.72)*(1-.10*t)*(flat<1?.16+.84*ease(0,.42,t):1),k=i*m+j,r=.0055+long*t
      const cup=flat*.0105*u*u*(1-.35*t),lift=flat*long*(.30*t*t)+.0022*Math.sin(u*7+seed)*t*t+.0013*Math.sin(t*19+u*5+seed*2)*t+(1-flat)*.10*long*Math.sin(t*PI)
      const x=u*w*.5,y=lift+cup,z=(flat<1?r-.0055:r)-long*(flat<1?.34:.10)*u*u*t*t,ca=Math.cos(tilt),sa=Math.sin(tilt),Y=y*ca+z*sa*.62,Z=z*ca-y*sa
      P.setXYZ(k,x*Math.cos(turn)+Z*Math.sin(turn),Y,-x*Math.sin(turn)+Z*Math.cos(turn))
      const vein=.5+.5*Math.sin(u*38+Math.sin(t*5+seed)*1.4);c.copy(deep).lerp(edge,t*.8+.1*vein);c.multiplyScalar(.80+.26*vein*t+.10*rnd());c.lerp(pale,.62*(1-ease(.06,flat<1?.16:.26,t)));C.set([c.r,c.g,c.b],k*3)
    }
    g.setAttribute('color',new T.BufferAttribute(C,3));g.computeVertexNormals();return g.toNonIndexed()
  }
  for(let i=0;i<4;i++)parts.petal.push(petal(i*PI/2+.10*(rnd()-.5),.36+.10*rnd(),.040+.004*rnd(),.036,i*2.1))
  for(let i=0;i<5;i++)parts.petal.push(petal(i*2*PI/5+.55+.12*(rnd()-.5),.12+.12*rnd(),.043+.004*rnd(),.038,9+i*1.7))
  parts.loose=[0,1,2].map(i=>petal(0,0,.040,.034,5+i*2.3,.45))
  // the middle, and a crown of anthers round it
  parts.dark.push(new T.SphereGeometry(.0068,20,12).scale(1,.72,1).translate(0,.0060,0))
  for(let i=0;i<64;i++){const a=i*2.39996,r=.0085+.0060*Math.sqrt(rnd()),h=.0060+.0045*rnd(),A=new T.Vector3(.0052*Math.cos(a),.0045,.0052*Math.sin(a)),B=new T.Vector3(r*Math.cos(a),h+.003,r*Math.sin(a)),d=B.clone().sub(A);parts.dark.push(new T.CylinderGeometry(.00013,.00016,d.length(),4).translate(0,d.length()/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())).translate(...A),new T.SphereGeometry(.00085,7,5).scale(1,1.5,1).translate(...B))}
  const bend=new T.CatmullRomCurve3([[0,.001,0],[.001,-.030,.001],[.005,-.070,.002],[.008,-.125,-.001],[.005,-.180,-.003],[-.002,-.235,-.003]].map(q=>new T.Vector3(...q)))
  parts.green.push(new T.TubeGeometry(bend,60,.0021,9),new T.SphereGeometry(.0021,9,6).translate(-.002,-.235,-.003))
  // the ruff: three leaves, each cut into many narrow ones
  for(let i=0;i<3;i++)for(let j=0;j<11;j++){
    const a=i*2*PI/3+.4+(j-5)*.155,long=(.034-.0022*Math.abs(j-5))*(.85+.3*rnd()),up=.35+.3*rnd(),n=7,g=new T.PlaneGeometry(1,1,2,n),P=g.attributes.position
    for(let q=0;q<=n;q++)for(let s=0;s<3;s++){const t=q/n,w=.0032*Math.sin((.12+.86*t)*PI)*(s-1),r=.0018+long*t,y=-.036+long*t*up-.40*long*t*t;P.setXYZ(q*3+s,r*Math.sin(a)+w*Math.cos(a),y+.0006*Math.abs(s-1),r*Math.cos(a)-w*Math.sin(a))}
    g.computeVertexNormals();parts.green.push(g)
  }
  return parts
}
// The kind that stands on a table for two, for a single flower
const vaseOutline=[[0,.003],[.0215,.003],[.0240,.0045],[.0250,.0080],[.0262,.0200],[.0290,.0420],[.0302,.0620],[.0282,.0860],[.0226,.1120],[.0168,.1380],[.0132,.1640],[.0118,.1880],[.0120,.2060],[.0136,.2200],[.0156,.2285],[.0160,.2300],[.0154,.2312],[.0134,.2270],[.0104,.2080],[.0101,.1880],[.0114,.1640],[.0148,.1390],[.0205,.1120],[.0260,.0820],[.0268,.0560],[.0230,.0300],[0,.0260]]
export function windflower(scene,p,{mobile,say=()=>{},step=()=>{}}={}){
  const std=(name,color,roughness,o={})=>new T.MeshStandardMaterial({name,color,roughness,...o}),petal=std('petals',0xffffff,.56,{vertexColors:true,side:T.DoubleSide}),dark=std('anthers',0x0c0a10,.62),green=std('stem',0x4b6a35,.60,{side:T.DoubleSide})
  // light comes through silk
  petal.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS>0
      {vec3 l=directionalLights[0].direction;float through=max(0.,-dot(normal,l));reflectedLight.directDiffuse+=.34*through*directionalLights[0].color*diffuseColor.rgb;}
    #endif`)};petal.customProgramCacheKey=()=>'windflower'
  const Q=anemone(),flower=new T.Group();flower.name='flower'
  const glue=l=>{const g=merged(l.map(q=>{q=q.index?q.toNonIndexed():q;return q}));return g}
  {const g=new T.BufferGeometry(),n=Q.petal.reduce((s,q)=>s+q.attributes.position.count,0);for(const [k,size] of [['position',3],['normal',3],['color',3],['uv',2]]){const a=new Float32Array(n*size);let o=0;for(const q of Q.petal){a.set(q.attributes[k].array,o);o+=q.attributes[k].array.length}g.setAttribute(k,new T.BufferAttribute(a,size))}flower.add(new T.Mesh(g,petal))}
  flower.add(new T.Mesh(glue(Q.dark),dark),new T.Mesh(glue(Q.green),green));for(const o of flower.children){o.castShadow=o.receiveShadow=true;o.name='flower'}
  flower.scale.setScalar(BIG);scene.add(flower)
  // small and slender, of white porcelain, at the foot of the door
  const vase=new T.Group();vase.name='vase';const shape=new T.SplineCurve(vaseOutline.slice(1,-1).map(q=>new T.Vector2(...q))).getPoints(mobile?90:150),body=new T.Mesh(new T.LatheGeometry([new T.Vector2(0,.003),...shape,new T.Vector2(0,.026)],mobile?56:96),aged(std('porcelain',0xdde2e0,.17,{side:T.DoubleSide}),'resin',{own:true,much:.30,dust:.12,seed:.3}));body.castShadow=body.receiveShadow=true;body.name='vase';vase.add(body);vase.scale.setScalar(TALL);vase.position.copy(STAND);vase.rotation.y=.4;scene.add(vase)
  const block=[STAND.x-.05,STAND.z-.05,STAND.x+.05,STAND.z+.05];p.obstacles.push(block)
  // petals the wind brings from behind
  const loose=[0,1,2].map(i=>{const g=Q.loose[i];g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-c.y,-c.z);const o=new T.Mesh(g,petal);o.name='petal';o.visible=false;o.scale.setScalar(1.2);scene.add(o);return {o,t:-1,from:new T.Vector3(),to:new T.Vector3(),mid:new T.Vector3(),k:0}})
  const box=(w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),dark);o.visible=false;scene.add(o);return o},reach=box(.50,.34,.50),reachVase=box(.36,.46,.36)
  const me={mode:'start',open:false,moving:false,flower,vase,body},from=new T.Vector3(),turn=new T.Quaternion(),a=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),v0=new T.Vector3()
  const lie=(x,z,yaw)=>{flower.position.set(x,.044,z);flower.quaternion.setFromEuler(e.set(-1.36,yaw,.0,'YXZ'));flower.visible=true}
  // on its side, the head a little raised by its own petals
  lie(START.x,START.z,.9);let t=0,clock=0,since=0,refused=-9,shake=9,blown=0,near=0
  // The low vase stays on the centreline. Once filled it can be stepped over.
  function unlock(){
    me.mode='done';me.open=true
    const i=p.obstacles.indexOf(block)
    if(i>=0)p.obstacles.splice(i,1)
  }
  const inVase=(o=flower)=>{a.set(.004,MOUTH+.072,.002);vase.updateMatrixWorld();o.position.copy(a.applyMatrix4(vase.matrixWorld));o.quaternion.setFromEuler(e.set(.10,vase.rotation.y+.6,-.05,'YXZ'))}
  function breeze(cam,k=0){
    const b=loose.find(q=>q.t===-1);if(!b)return;b.t=-k-.001;b.k=k;cam.getWorldDirection(a);a.y=0;a.normalize();const sx=-a.z,sz=a.x,{x,y,z}=cam.position
    // over one's shoulder, past one's face, and down to the foot of the door, where it lies for a while
    b.from.set(x-a.x*.35-sx*.42,y+.10,z-a.z*.35-sz*.42);b.mid.set(x+a.x*.80-sx*(.10-.22*k),y-.02-.10*k,z+a.z*.80-sz*(.10-.22*k));b.to.set(vase.position.x+.17-.42*k,.022,vase.position.z+.13+.10*k)
  }
  return Object.assign(me,{
    // what one points at: what it is, and whether anything comes of it
    hit(ray,hover){
      if(me.mode==='start'||me.mode==='left'){reach.position.copy(flower.position).setY(.12);reach.updateMatrixWorld();const h=ray.intersectObject(reach,false)[0]
        if(h&&h.distance<3.1){if(!hover){if(me.mode==='left')me.pick();else{shake=0;say('petal')}}return true}}
      reachVase.position.copy(vase.position).setY(.20);reachVase.updateMatrixWorld();const h=ray.intersectObject(reachVase,false)[0]
      if(h&&h.distance<2.7&&!me.open){if(!hover)me.tryVase();return true}
      return false
    },
    pick(){if(me.mode!=='left')return;me.mode='hand';t=0;from.copy(flower.position);turn.copy(flower.quaternion);say('petal')},
    tryVase(){if(me.mode==='hand'&&t>.5){me.mode='placing';t=0;from.copy(flower.position);turn.copy(flower.quaternion);return}if(me.mode!=='placing'&&clock-refused>1){refused=clock;shake=0;say('vase');blown=-9}},
    // taken up by somebody else, while nobody was looking
    gone(){if(me.mode==='start'){me.mode='theirs';flower.visible=false;me.stale=true}},
    // and put down
    left(x,z){if(me.mode==='start'||me.mode==='theirs'){me.mode='left';lie(x,z,2.2);me.stale=true}},
    skip(){unlock();inVase();flower.visible=true;me.stale=true},
    tick(dt,cam){
      clock+=dt;t+=dt;shake+=dt;me.moving=!!me.stale;me.stale=false
      const d=Math.hypot(cam.position.x-vase.position.x,cam.position.z-vase.position.z)
      // somebody stands before it and does not know: the wind brings a petal, from behind
      if(!me.open&&(me.mode==='theirs'||me.mode==='start'||me.mode==='left')&&d<2.4){near+=dt;if(blown<0||near>5&&clock-since>14){if(blown<0||near>5){breeze(cam);breeze(cam,.8);since=clock;blown=1}}}else near=0
      for(const b of loose){if(b.t===-1)continue;b.t+=dt;if(b.t<0){b.o.visible=false;continue}
        const k=Math.min(1,b.t/3.2);if(b.t>12){b.t=-1;b.o.visible=false;continue}
        b.o.visible=true;{const w=(1-k)*(1-k),m=2*k*(1-k),n=k*k;b.o.position.set(0,0,0).addScaledVector(b.from,w).addScaledVector(b.mid,m).addScaledVector(b.to,n);b.o.position.y+=.045*Math.sin(k*13+b.k*3)*(1-k);b.o.position.x+=.03*Math.sin(k*10+b.k)*(1-k)}{const r=1-ease(.7,1,k);b.o.rotation.set(k*9*r+b.k*r,k*5+b.k*2,k*7*r)}b.o.scale.setScalar(1.05*ease(0,.06,k)*(1-ease(10.5,12,b.t)))}
      // it does not come up: it only trembles
      if(me.mode==='start'&&shake<1.2)flower.rotation.z=.10*Math.sin(shake*17)*Math.exp(-shake*4)
      vase.rotation.z=me.mode==='placing'||me.mode==='done'?0:shake<1&&me.mode!=='start'||shake<1&&d<2.8?.012*Math.sin(shake*30)*Math.exp(-shake*5):0
      if(me.mode==='left'&&Math.hypot(cam.position.x-flower.position.x,cam.position.z-flower.position.z)<.55)me.pick()
      if(me.mode==='hand'){
        const D=.42,h=Math.tan(cam.fov*PI/360)*D;a.set(Math.min(.150,h*cam.aspect*.60),-h*.30,-D).applyQuaternion(cam.quaternion).add(cam.position);q.setFromEuler(e.set(.42,-.35,-.16+.03*Math.sin(clock*1.3),'YXZ')).premultiply(cam.quaternion)
        const k=ease(0,.7,t);flower.position.lerpVectors(from,a,k);flower.quaternion.slerpQuaternions(turn,q,k);me.moving=true
        if(d<1.05&&t>.8)me.tryVase()
      }
      if(me.mode==='placing'){
        me.moving=true;const over=ease(0,.75,t),down=ease(.65,1.25,t)
        if(t>1.24&&!me.set){me.set=true;say('fit')}
        inVase();v0.copy(flower.position);q.copy(flower.quaternion);a.copy(v0);a.y+=.24*(1-down)
        flower.position.lerpVectors(from,a,over);flower.quaternion.slerpQuaternions(turn,q,over)
        if(t>1.55){unlock();say('vase')}
      }
    }})
}
