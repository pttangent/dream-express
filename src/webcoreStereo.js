import * as T from 'three'
import {mat,spring,step} from './webcorePad.js'
// The personal stereo: four keys at its side (back, play, on, stop), and two hubs that turn as long as the tape does
export function stereo(item,say){
  const inside=new T.Group();inside.position.copy(item.model.position);item.root.add(inside);const put=(g,m,x,y,z,to=inside)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;q.userData.loose=true;to.add(q);return q}
  const white=mat('#f1f2f4',.4),hubs=[-.0085,.0045].map(x=>{const h=new T.Group();h.position.set(x,.0336,-.0060);inside.add(h);put(new T.TorusGeometry(.0041,.0011,10,32).rotateX(Math.PI/2),white,0,0,0,h);for(let i=0;i<6;i++){const a=i*Math.PI/3,t=put(new T.BoxGeometry(.0018,.0012,.0010),white,.0026*Math.cos(a),.0002,.0026*Math.sin(a),h);t.rotation.y=-a}return h})
  const keys=[0,1,2,3].map(i=>{const g=new T.ExtrudeGeometry(new T.Shape([[-.005,-.0055],[.005,-.0055],[.005,.0055],[-.005,.0055]].map(p=>new T.Vector2(...p))),{depth:.003,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0008,bevelSegments:3}).rotateY(Math.PI/2);return put(g,mat(i===1?'#2a58d8':'#e6e9ef',.35),.0448,.0155,-.036+i*.016)}),deep=keys.map(spring),till=[0,0,0,0]
  const give={x:0,z:0,y:0},lean=spring();let on=false,playing=false,now=0,speed=0,finger=null
  const does=(what,i)=>{till[i]=now+.16;const said=say(what==='play'?'player':'player-'+what);playing=typeof said==='string'&&said[0]==='♪';return said}
  const it={hand:true,give,all:[],get on(){return on},get playing(){return playing},get tip(){return matchMedia('(pointer:coarse)').matches?'點中間暫停或播放，點左右切歌，點旁邊放下':'左鍵暫停或播放，A D 切歌，右鍵放下'},
    take(){on=true;if(!playing)does('play',1)},put(){on=false;finger=null},off(){playing=false},
    key(k){if(['KeyA','ArrowLeft'].includes(k))does('prev',0);else if(['KeyD','ArrowRight'].includes(k))does('next',2);else if(['Space','Enter'].includes(k))does('pause',1);else return ['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k);return true},
    pad(p){if(!on)return;if(p.b)return it.lay?.();if(p.a)does('pause',1);else if(p.hit(14))does('prev',0);else if(p.hit(15))does('next',2)},
    down(ray,e){if(!on||e.button===2||e.button===1)return false;if(e.pointerType!=='touch'){does('pause',1);return true}
      item.root.updateMatrixWorld();const o=item.root.worldToLocal(ray.ray.origin.clone()).sub(inside.position),d=item.root.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(inside.position).sub(o),t=(.03-o.y)/d.y,x=o.x+d.x*t,z=o.z+d.z*t;finger=Math.abs(x)<.055&&Math.abs(z)<.066?x<-.018?['prev',0]:x>.018?['next',2]:['pause',1]:'away';return true},
    move(){},up(){const q=finger;finger=null;if(q==='away')it.lay?.();else if(q)does(...q)},
    tick(time){const dt=Math.min(.05,Math.max(0,time-now));now=time;speed+=((playing?1:0)-speed)*(1-Math.exp(-5*dt));hubs[0].rotation.y-=speed*3.1*dt;hubs[1].rotation.y-=speed*2.2*dt
      let any=0;keys.forEach((k,i)=>{const w=time<till[i]?1:0;any=Math.max(any,w);k.position.x=.0448-.0022*step(deep[i],w,dt,w)});give.x=-step(lean,any,dt,any);give.y=any}}
  return it
}
