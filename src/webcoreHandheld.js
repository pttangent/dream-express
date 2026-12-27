import * as T from 'three'
import {oval} from './webcorePhonePlan.js'
import {mat,cap,plus,spring,step} from './webcorePad.js'
import {meadow} from './webcoreMeadow.js'
// The handheld on the rug, switched on. Its cross, buttons and glass are the real ones: what goes down is what one presses
const KEYS={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'a',Enter:'a',KeyZ:'a',KeyX:'b',Backspace:'b',ShiftLeft:'b'}
const CROSS=[-.0215,.0195],A=[.0265,.0145],B=[.0135,.0205],TOP=.0262
export function handheld(item,say,still){
  const inside=new T.Group();inside.position.copy(item.model.position);item.root.add(inside)
  const put=(g,m,x,y,z,to=inside)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;q.userData.loose=true;to.add(q);return q}
  const game=meadow(still,say),K=5,c=document.createElement('canvas');c.width=game.w*K;c.height=game.h*K;const g=c.getContext('2d');g.imageSmoothingEnabled=false
  const map=new T.CanvasTexture(c);Object.assign(map,{colorSpace:T.SRGBColorSpace,anisotropy:8,minFilter:T.LinearMipmapLinearFilter})
  // dots of a liquid crystal: a hair of the ground between them
  const net=document.createElement('canvas');net.width=c.width;net.height=c.height;{const q=net.getContext('2d');q.fillStyle='rgba(214,218,208,.30)';for(let y=0;y<game.h;y++)q.fillRect(0,y*K+K-1,c.width,1);for(let x=0;x<game.w;x++)q.fillRect(x*K+K-1,0,1,c.height)}
  const paint=()=>{game.draw();g.drawImage(game.canvas,0,0,c.width,c.height);g.drawImage(net,0,0);map.needsUpdate=true}
  const lcd=new T.Mesh(new T.PlaneGeometry(.0435,.0392).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,color:'#b2b5ac'}));lcd.position.set(.0015,.0286,-.032);lcd.name='掌機的螢幕';lcd.userData.loose=true;inside.add(lcd)
  const cross=new T.Group();cross.position.set(CROSS[0],TOP,CROSS[1]);inside.add(cross);put(plus(.0106,.0036,.0030,.0006),mat('#23242c',.45),0,.0006,0,cross)
  const caps=[A,B].map(([x,z])=>put(cap(oval(.0100,.0100,2,34),.0042,-.0004),mat('#7a2348',.35),x,.0258,z)),pills=[-.0085,.0075].map(x=>{const q=put(cap(oval(.0095,.0034,3,30),.0022,.0002),mat('#8f93a4',.6),x,.0262,.0405);q.rotation.y=.42;return q})
  const cx=spring(),cy=spring(),da=spring(),db=spring(),give={x:0,z:0,y:0},down=new Map(),tilt=spring(),lean=spring();let on=false,next=0,last=0,finger=null
  const press=(k,by)=>{if(![...down.values()].includes(k))say('key');down.set(by,k);game.press(k)},lift=by=>{const k=down.get(by);if(!k)return;down.delete(by);if(![...down.values()].includes(k))game.lift(k)},up=e=>lift(e.code)
  const at=ray=>{item.root.updateMatrixWorld();const o=item.root.worldToLocal(ray.ray.origin.clone()).sub(inside.position),d=item.root.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(inside.position).sub(o),t=(.028-o.y)/d.y;return t>0?[o.x+d.x*t,o.z+d.z*t]:null}
  // under a finger: the cross, the two buttons, the glass, or beside it all
  const part=p=>{if(!p)return null;const [x,z]=p,dx=x-CROSS[0],dz=z-CROSS[1];if(Math.hypot(dx,dz)<.0175)return Math.hypot(dx,dz)<.0025?'':Math.abs(dx)>Math.abs(dz)?dx>0?'right':'left':dz>0?'down':'up';if(Math.hypot(x-A[0],z-A[1])<.0085)return 'a';if(Math.hypot(x-B[0],z-B[1])<.0085)return 'b';return Math.abs(x)<.041&&Math.abs(z)<.069?'':null}
  const it={hand:true,give,all:[],game,get on(){return on},get state(){return {down:[...down.values()],cross:[cx.v,cy.v],a:da.v,b:db.v}},get tip(){return matchMedia('(pointer:coarse)').matches?'按掌機上的鍵，點旁邊放下':'WASD 移動，左鍵確定，X 返回，右鍵放下'},
    take(){on=true;game.take();addEventListener('keyup',up)},put(){on=false;for(const k of [...down.keys()])lift(k);game.put();finger=null;removeEventListener('keyup',up)},
    key(k){const w=KEYS[k];if(!w)return false;if(!down.has(k))press(w,k);return true},
    // B goes back in what is open; on the meadow it puts the thing down
    pad(p){if(!on)return;if(p.b&&!game.busy)return it.lay?.();for(const [k,w] of [['l','left'],['r','right'],['u','up'],['d','down']]){if(p.way[k]&&!down.has('p'+k))press(w,'p'+k);else if(!p.way[k])lift('p'+k)}for(const [i,w] of [[0,'a'],[1,'b']]){if(p.on(i)&&!down.has('p'+i))press(w,'p'+i);else if(!p.on(i))lift('p'+i)}},
    down(ray,e){if(!on||e.button===2||e.button===1)return false;if(e.pointerType!=='touch'){press('a','mouse');return true}const w=part(at(ray));if(w===null){finger={away:true};return true}finger={ray:true};if(w)press(w,'finger');return true},
    // a finger may slide from one side of the cross to the other
    move(e){if(!finger||finger.away||!it.eye)return;const r=new T.Raycaster();r.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},it.eye);const w=part(at(r));if(!w||w==='a'||w==='b'||w===down.get('finger'))return;lift('finger');press(w,'finger')},
    up(){lift('mouse');lift('finger');const q=finger;finger=null;if(q?.away)it.lay?.()},
    tick(time,cam){it.eye=cam;const dt=Math.min(.05,Math.max(0,time-last));last=time;game.tick(time);const has=k=>[...down.values()].includes(k)?1:0,wx=has('right')-has('left'),wy=has('down')-has('up'),a=has('a'),b=has('b')
      step(cx,wx,dt,wx);step(cy,wy,dt,wy);step(da,a,dt,a);step(db,b,dt,b);cross.rotation.set(cy.v*.13,0,-cx.v*.13);cross.position.y=TOP-.0007*Math.min(1,Math.hypot(cx.v,cy.v));caps[0].position.y=.0258-.0021*Math.min(1.1,da.v);caps[1].position.y=.0258-.0021*Math.min(1.1,db.v)
      give.x=step(tilt,wx*.8+(a||b?.7:0),dt,wx||a||b);give.z=step(lean,wy*.8,dt,wy);give.y=a||b||(wx||wy?.6:0)
      if(time>=next){next=time+(on?1/30:1/4);paint()}}}
  return it
}
