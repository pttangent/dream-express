import * as T from 'three'
import {digits} from './webcorePixel.js'
import {framed,patience,pinball} from './webcoreGames.js'
import {called,jump,windowShadow} from './webcoreStacks.js'

// Two machines in the room are not only for looking at. From a distance they play by
// themselves; tapped, the picture swells out of its monitor and hands over the controls.
const INK='#10103a',VIO='#8a4cff',DEEP='#4a1fb0',GOLD='#ffd23a',LEAF='#2fae5a'
const violet=(g,x,y)=>{g.fillStyle=VIO;g.fillRect(x+1,y,2,2);g.fillRect(x+4,y,2,2);g.fillRect(x,y+2,2,2);g.fillRect(x+5,y+2,2,2);g.fillRect(x+2,y+4,3,2);g.fillStyle=DEEP;g.fillRect(x+3,y+1,1,1);g.fillStyle=GOLD;g.fillRect(x+3,y+3,1,1)}
const load=k=>{try{return Number(localStorage['dream-'+k])||0}catch{return 0}},save=(k,v)=>{try{localStorage['dream-'+k]=v}catch{}}

// ---- snake: 20 by 11, grows on violets. One colour of ink on a green backlight, as it was
export function snake(){
  const W=20,H=11,S=8,TOP=12,w=W*S,h=H*S+TOP;let body,dir,want,food,over,score,best=load('snake'),beat=0,first=true
  const free=()=>{let q;do q=[Math.floor(Math.random()*W),Math.floor(Math.random()*H)];while(body.some(b=>b[0]===q[0]&&b[1]===q[1]));return q}
  const reset=()=>{body=[[7,5],[6,5],[5,5],[4,5]];dir=[1,0];want=[];score=0;over=0;food=[13,5]}
  const turn=d=>{const l=want.at(-1)||dir;if(d[0]===-l[0]&&d[1]===-l[1]||d[0]===l[0]&&d[1]===l[1])return;if(want.length<2)want.push(d)}
  reset()
  const blocked=(x,y)=>x<0||y<0||x>=W||y>=H||body.slice(0,-1).some(b=>b[0]===x&&b[1]===y)
  function self(){const [x,y]=body[0],all=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>!(d[0]===-dir[0]&&d[1]===-dir[1])&&!blocked(x+d[0],y+d[1]));all.sort((a,b)=>Math.abs(x+a[0]-food[0])+Math.abs(y+a[1]-food[1])-Math.abs(x+b[0]-food[0])-Math.abs(y+b[1]-food[1]));if(all[0])dir=all[0];if(body.length>26)reset()}
  return {w,h,get state(){return {over:!!over,score,body:body.map(b=>[...b]),dir:[...dir]}},
    start(){reset();first=true},
    // returns the name of a sound, or nothing
    tick(time,playing){
      const pace=playing?1/Math.min(11,6+score*.18):1/5;if(time<beat)return;beat=time+pace
      if(over||playing&&first)return
      if(playing){if(want.length)dir=want.shift()}else self()
      const n=[body[0][0]+dir[0],body[0][1]+dir[1]]
      if(blocked(...n)){if(!playing){reset();return}over=time;if(score>best){best=score;save('snake',best)}return 'tune'}
      body.unshift(n);if(n[0]===food[0]&&n[1]===food[1]){score++;food=free();return playing?'piece':undefined}body.pop()
    },
    key(c){const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[c];if(d){if(over)reset();first=false;turn(d);return true}if(c==='Space'||c==='Enter'){if(over)reset();first=false;return true}},
    swipe(dx,dy){if(over)reset();first=false;turn(Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)])},
    // a tap turns the head towards the finger
    tap(x,y){if(over){reset();first=true;return}const u=x/S-body[0][0]-.5,v=(y-TOP)/S-body[0][1]-.5;first=false;turn(dir[0]?[0,Math.sign(v)||1]:[Math.sign(u)||1,0])},
    draw(g,time,playing){
      const LCD='#8ea544',INKY='#1d2a10',B=(x,y,a,b)=>g.fillRect(x,y,a,b);g.fillStyle=LCD;g.fillRect(0,0,w,h);g.fillStyle='#869c40';for(let y=0;y<h;y+=2)g.fillRect(0,y,w,1)
      g.fillStyle=INKY;digits(g,String(score*7).padStart(4,'0'),3,2,INKY);digits(g,String(Math.max(best,score)*7).padStart(4,'0'),w-18,2,INKY);B(0,9,w,1);B(0,11,w,1);B(0,h-1,w,1);B(0,11,1,h-11);B(w-1,11,1,h-11)
      // a flower of five pixels' width, and a snake with scales
      {const x=food[0]*S+1,y=TOP+food[1]*S;B(x+1,y,2,2);B(x+4,y,2,2);B(x,y+3,2,2);B(x+5,y+3,2,2);B(x+2,y+5,3,2);B(x+3,y+3,1,1)}
      body.forEach(([x,y],i)=>{const a=x*S,b=TOP+y*S;g.fillStyle=INKY;if(over&&playing&&Math.floor(time*4)%2)return;const p=body[i-1],q=body[i+1];B(a+1,b+1,S-2,S-2);for(const o of [p,q])if(o){const dx=o[0]-x,dy=o[1]-y;if(dx)B(dx>0?a+S-1:a,b+1,1,S-2);if(dy)B(a+1,dy>0?b+S-1:b,S-2,1)}
        g.fillStyle=LCD;if(!i){B(a+3+dir[0],b+3+dir[1],2,2)}else{B(a+3,b+3,1,1);B(a+5,b+5,1,1)}})
      if(playing&&(first||over)){const x=w/2-24,y=h/2-8;g.fillStyle=LCD;B(x-1,y-1,50,26);g.fillStyle=INKY;B(x,y,48,1);B(x,y+23,48,1);B(x,y,1,24);B(x+47,y,1,24);if(over)digits(g,String(score*7).padStart(4,'0'),x+9,y+7,INKY,2);else for(let i=0;i<7;i++)B(x+20+i,y+5+i,1,14-2*i)}
    }}
}
// ---- mines: 10 by 8 with 10 bombs; the flags are violets
function mines(old){
  const W=10,H=8,S=14,TOP=18,M=10,w=W*S,h=H*S+TOP;let cell,laid,over,won,began,flagging=false,clock=0,now=0,last=0
  const at=(x,y)=>x<0||y<0||x>=W||y>=H?null:cell[y*W+x],round=(x,y)=>{const r=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if((i||j)&&at(x+i,y+j))r.push([x+i,y+j]);return r}
  const reset=()=>{cell=Array.from({length:W*H},()=>({}));laid=over=won=false;began=0;clock=0;flagging=false}
  const lay=(x,y)=>{let n=0;while(n<M){const i=Math.floor(Math.random()*W),j=Math.floor(Math.random()*H);if(Math.abs(i-x)<2&&Math.abs(j-y)<2||at(i,j).bomb)continue;at(i,j).bomb=true;n++}for(let j=0;j<H;j++)for(let i=0;i<W;i++)at(i,j).n=round(i,j).filter(q=>at(...q).bomb).length;laid=true;began=now}
  function open(x,y){
    const c=at(x,y);if(!c||c.flag||c.open||over||won)return;if(!laid)lay(x,y)
    if(c.bomb){over=true;c.hit=true;return 'tune'}
    const go=[[x,y]];while(go.length){const [a,b]=go.pop(),q=at(a,b);if(q.open||q.flag)continue;q.open=true;if(!q.n)go.push(...round(a,b).filter(r=>!at(...r).open))}
    if(cell.every(q=>q.open||q.bomb)){won=true;return 'whole'}return 'key'
  }
  const mark=(x,y)=>{const c=at(x,y);if(!c||c.open||over||won)return;c.flag=!c.flag;return 'piece'}
  reset()
  const NUM=old?['','#0000ff','#008000','#ff0000','#000080','#800000','#008080','#000000','#808080']:['','#1c36ff','#0a7a4a','#e8005a','#4a1fb0','#8a1048','#007a8a','#14142c','#666']
  return {w,h,hop:[14,14],first:[80,102],tip:old?['點開格子，長按插旗，點外面離開','左鍵點開，右鍵插旗，Esc 離開']:['點開格子，長按放花，點外面離開','左鍵點開，右鍵放花，Esc 離開'],start(){if(over||won||!laid)reset()},
    tick(time,playing){now=time;if(playing){if(laid&&!over&&!won)clock=Math.min(999,Math.floor(time-began));return}
      if(time<last)return;last=time+1.1;if(over||won){if(Math.random()<.4)reset();return}
      const shut=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++){const c=at(i,j);if(!c.open&&!c.flag)shut.push([i,j,c])}const q=shut[Math.floor(Math.random()*shut.length)];if(!q)return;if(q[2].bomb)mark(q[0],q[1]);else open(q[0],q[1])},
    key(c){if(c==='Space'||c==='Enter'){if(over||won)reset();else flagging=!flagging;return true}return c.startsWith('Arrow')},
    tap(x,y,alt){if(y<TOP){if(Math.abs(x-w/2)<11)reset();else if(x<38)flagging=!flagging;return 'key'}if(over||won){reset();return 'key'}const i=Math.floor(x/S),j=Math.floor((y-TOP)/S);return alt!==flagging?mark(i,j):open(i,j)},
    draw(g){
      if(old){const F=(c,x,y,a,b)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};F('#c0c0c0',0,0,w,h);F('#000',2,2,28,14);digits(g,String(Math.max(0,M-cell.filter(c=>c.flag).length)).padStart(3,'0'),4,4,'#ff2020',2);F('#000',w-30,2,28,14);digits(g,String(clock).padStart(3,'0'),w-28,4,'#ff2020',2);if(flagging)F('#ff2020',32,7,5,4)
        F('#808080',w/2-8,1,16,16);F('#ffe020',w/2-7,2,14,14);F('#000',w/2-4,6,2,2);F('#000',w/2+2,6,2,2);if(over){F('#000',w/2-3,11,6,1);F('#000',w/2-4,12,1,1);F('#000',w/2+3,12,1,1)}else{F('#000',w/2-4,won?9:10,1,2);F('#000',w/2+3,won?9:10,1,2);F('#000',w/2-3,12,6,1)}
        for(let j=0;j<H;j++)for(let i=0;i<W;i++){const c=at(i,j),x=i*S,y=TOP+j*S;if(c.open||over&&c.bomb&&!c.flag){F(c.hit?'#ff0000':'#c0c0c0',x,y,S,S);F('#808080',x,y,S,1);F('#808080',x,y,1,S);if(c.bomb){F('#000',x+4,y+4,7,7);F('#000',x+7,y+2,1,11);F('#000',x+2,y+7,11,1);F('#fff',x+5,y+5,2,2)}else if(c.n)digits(g,c.n,x+4,y+2,NUM[c.n],2)}
          else{F('#808080',x,y,S,S);F('#fff',x,y,S-1,S-1);F('#808080',x+2,y+2,S-2,S-2);F('#c0c0c0',x+2,y+2,S-4,S-4);if(c.flag||won&&c.bomb){F('#ff0000',x+4,y+3,4,4);F('#000',x+7,y+3,1,7);F('#000',x+4,y+10,7,1)}}}return}
      g.fillStyle='#ccd3ff';g.fillRect(0,0,w,h);g.fillStyle=INK;g.fillRect(2,2,34,14);if(flagging){g.fillStyle='#ff4fb4';g.fillRect(2,2,34,14)}violet(g,5,5);digits(g,Math.max(0,M-cell.filter(c=>c.flag).length),16,4,'#fff',2);g.fillStyle=INK;g.fillRect(w-30,2,28,14);digits(g,String(clock).padStart(3,'0'),w-28,4,'#ff6fb6',2)
      g.fillStyle=GOLD;g.fillRect(w/2-7,2,14,14);g.fillStyle=INK;g.fillRect(w/2-4,6,2,over?1:2);g.fillRect(w/2+2,6,2,over?1:2);if(over){g.fillRect(w/2-3,11,6,1);g.fillRect(w/2-4,12,1,1);g.fillRect(w/2+3,12,1,1)}else{g.fillRect(w/2-4,won?9:10,1,2);g.fillRect(w/2+3,won?9:10,1,2);g.fillRect(w/2-3,12,6,1)}
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){const c=at(i,j),x=i*S,y=TOP+j*S
        if(c.open||over&&c.bomb&&!c.flag){g.fillStyle=c.hit?'#ff4fb4':'#eef0ff';g.fillRect(x,y,S,S);g.fillStyle='#b9c0ee';g.fillRect(x,y,S,1);g.fillRect(x,y,1,S)
          if(c.bomb){g.fillStyle=INK;g.fillRect(x+4,y+4,7,7);g.fillRect(x+7,y+2,1,11);g.fillRect(x+2,y+7,11,1);g.fillStyle='#fff';g.fillRect(x+5,y+5,2,2)}else if(c.n)digits(g,c.n,x+4,y+2,NUM[c.n],2)}
        else{g.fillStyle='#9aa6ff';g.fillRect(x,y,S,S);g.fillStyle='#e6eaff';g.fillRect(x,y,S-1,2);g.fillRect(x,y,2,S-1);g.fillStyle='#5a66c8';g.fillRect(x+1,y+S-2,S-1,2);g.fillRect(x+S-2,y+1,2,S-1)
          if(c.flag||won&&c.bomb){violet(g,x+4,y+3);g.fillStyle=LEAF;g.fillRect(x+7,y+9,1,3)}else if(over&&c.bomb){g.fillStyle=INK;g.fillRect(x+4,y+4,6,6)}}
        if(over&&c.flag&&!c.bomb){g.fillStyle='#e8005a';g.fillRect(x+3,y+7,8,1)}}
    }}
}
// the glass of a tube is a piece of a big ball: the picture lies on it
const swell=k=>{const g=new T.BoxGeometry(1,1,1,16,16,1),p=g.attributes.position;g.userData.flat=p.array.slice();g.userData.k=k;return g}
export function arcade(scene,monitors,still){
  const N=5,v=new T.Vector3()
  const all=[['g-cards',framed('g-cards',patience())],['g-mines',framed('g-mines',mines(true))]].map(([page,game])=>{
    const s=monitors.find(m=>m.page===page),c=document.createElement('canvas'),S=game.sharp||1;c.width=game.w*S;c.height=game.h*S;const g=c.getContext('2d');g.scale(S,S);const map=new T.CanvasTexture(c)
    Object.assign(map,{colorSpace:T.SRGBColorSpace,magFilter:T.NearestFilter,minFilter:s.wall?T.LinearMipmapLinearFilter:T.LinearFilter,generateMipmaps:!!s.wall,anisotropy:s.wall?8:1})
    const m=new T.Mesh(s.bulge?swell(s.bulge):new T.BoxGeometry(1,1,1),[...Array(4).fill(new T.MeshStandardMaterial({color:'#eef0ff',roughness:.4})),new T.MeshBasicMaterial({map}),new T.MeshStandardMaterial({color:'#5a66c8'})]);m.name='可以玩的電腦 '+page;m.castShadow=true;scene.add(m)
    const n=[Math.sin(s.yaw),Math.cos(s.yaw)],ratio=game.w/game.h,a={s,air:{up:false,since:-9,k:0},W:.98,ratio,game,g,map,m,at:s.at,yaw:s.yaw,next:0,k:0,dir:0,step:0,
      face:s.yaw,put(){const t=1-(1-a.k/N)**2,mix=(p,q)=>p+(q-p)*t,out=mix(s.flush?0:.014,.36),yaw=mix(s.yaw,a.face);m.position.set(s.at[0]+mix(n[0],Math.sin(a.face))*out,mix(s.at[1],1.34),s.at[2]+mix(n[1],Math.cos(a.face))*out);m.rotation.set((s.pitch||0)*(1-t),yaw,0,'YXZ');const deep=mix(s.flush?.0008:.02,.02);m.scale.set(mix(s.w*.96,a.W),mix(s.h*.95,a.W/ratio),deep);if(s.bulge){const p=m.geometry.attributes.position,f=m.geometry.userData.flat,b=s.bulge*(1-t)/deep;for(let i=0;i<p.count;i++)p.setZ(i,f[i*3+2]+b*(1-2*(f[i*3]**2+f[i*3+1]**2)));p.needsUpdate=true}}}
    if(s.wall){ // what it drops on the wall while it hangs there
      const d=windowShadow(s.w,s.h);d.rotation.y=s.yaw;scene.add(d);const put=a.put;a.put=()=>{put();d.visible=!a.k;const k=(s.wall-.115-a.at[0])/.30;d.position.set(a.at[0]+.034+.13*k,s.at[1]-.03-.06*k,s.at[2]-.022-.05*k)}}
    a.put();return a
  })
  let arrow=null
  const point=(g,x,y)=>{g.fillStyle='#000';g.beginPath();[[0,0],[0,15],[3.6,11.6],[6.2,17],[8.6,16],[6,10.6],[11,10.6]].forEach(([a,b],i)=>i?g.lineTo(x+a,y+b):g.moveTo(x+a,y+b));g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=1.1;g.stroke()}
  const aim=new T.Raycaster();let on=null,sound=()=>{},press=null,spill=()=>{};const seen=new T.Vector3();let eye=null
  const local=(a,ray)=>{const d=v.set(0,0,1).applyQuaternion(a.m.quaternion);if(ray.ray.direction.dot(d)>-.05)return null;const p=new T.Plane().setFromNormalAndCoplanarPoint(d.clone(),a.m.position.clone().addScaledVector(d,.01)),q=ray.ray.intersectPlane(p,new T.Vector3());if(!q)return null;const e=q.distanceTo(ray.ray.origin);a.m.updateMatrixWorld();a.m.worldToLocal(q);return Math.abs(q.x)<=.5&&Math.abs(q.y)<=.5?{x:(q.x+.5)*a.game.w,y:(.5-q.y)*a.game.h,d:e}:null}
  let face=null;const turned=new T.Object3D()
  const leave=()=>{if(on){face=null;arrow=null;on.dir=-1;on=null;press=null}}
  return {
    get on(){return !!on},get pane(){return on?.m},all,set sound(f){sound=f},games:all.map(a=>a.game),leave,
    pick(ray){let best=null,d=4;for(const a of all){const h=local(a,ray);if(h&&h.d<d){best=a;d=h.d}}return best},
    set spill(f){spill=f},
    take(a){if(a===on)return null;
      leave();on=a;
      // it turns to whoever is asking, but stays over its machine
      {const t=Math.atan2(seen.x-a.at[0],seen.z-a.at[2]);a.face=a.yaw+Math.atan2(Math.sin(t-a.yaw),Math.cos(t-a.yaw))
        const D=Math.max(.6,Math.hypot(seen.x-a.at[0],seen.z-a.at[2])-.36),high=2*D*Math.tan(eye.fov*Math.PI/360);a.W=Math.min(1.05,.84*high*eye.aspect,.62*high*a.ratio)}
      face={t:0,q:eye.quaternion.clone()};a.game.start();a.dir=1;return {tone:'piece',message:a.game.tip[matchMedia('(pointer:coarse)').matches?0:1]}},
    // true if the finger landed on the game; anywhere else it still turns the head
    down(ray,e){const h=on&&local(on,ray);if(!h)return false;press={x:e.clientX,y:e.clientY,h,done:false,alt:e.button===2};if(on.game.grab){on.game.grab(h.x,h.y);return true}
      if(!on.game.swipe)press.timer=setTimeout(()=>{if(press&&!press.done&&on){press.done=true;const s=on.game.tap(h.x,h.y,true);if(s)sound(s)}},380);return true},
    move(e){if(!press||press.done||!on)return;const ray=aim;aim.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},eye);if(on.game.grab){if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press.moved=true;const h=ray&&local(on,ray);if(h){press.h=h;if(press.moved)on.game.drag(h.x,h.y)}return}const dx=e.clientX-press.x,dy=e.clientY-press.y;if(on.game.swipe&&Math.hypot(dx,dy)>18){on.game.swipe(dx,dy);press.x=e.clientX;press.y=e.clientY;press.moved=true}else if(!on.game.swipe&&Math.hypot(dx,dy)>14){press.done=true;clearTimeout(press.timer)}},
    up(){if(!press)return;clearTimeout(press.timer);const q=press;press=null;if(!on)return;if(q.moved&&on.game.grab){const s=on.game.drop(q.h.x,q.h.y);if(s)sound(s);return}if(q.done||q.moved)return;const s=on.game.tap(q.h.x,q.h.y,q.alt);if(s)sound(s)},
    // with a pad an arrow goes over the window: the cross by a card or a field, the stick smoothly
    pad(p){if(!on)return;const a=on,g=a.game,[sx,sy]=g.hop||[32,18];if(!arrow)arrow={x:g.first?.[0]??g.w/2,y:g.first?.[1]??g.h/2,down:false,moved:false};if(p.b){if(arrow.down&&g.grab){g.drop(-99,-99);arrow.down=false}leave();return}
      const cross=p.on(12)||p.on(13)||p.on(14)||p.on(15);let mx=0,my=0;if(cross)for(const [x,y] of p.steps){mx+=x*sx;my+=y*sy}else{mx=p.stick[0]*Math.abs(p.stick[0])*g.w*.95*p.dt;my=p.stick[1]*Math.abs(p.stick[1])*g.w*.95*p.dt}
      if(mx||my){arrow.x=Math.max(2,Math.min(g.w-3,arrow.x+mx));arrow.y=Math.max(2,Math.min(g.h-3,arrow.y+my));if(arrow.down){arrow.moved=true;g.drag?.(arrow.x,arrow.y)}arrow.new=true}
      if(p.a){if(g.grab){arrow.down=true;arrow.moved=false;g.grab(arrow.x,arrow.y)}else{const s=g.tap(arrow.x,arrow.y,false);if(s)sound(s)}arrow.new=true}
      if(p.off(0)&&arrow.down){arrow.down=false;const s=arrow.moved?g.drop(arrow.x,arrow.y):g.tap(arrow.x,arrow.y,false);if(s)sound(s);arrow.new=true}
      if(p.x||p.y){const s=g.grab?g.key('Space')&&'key':g.tap(arrow.x,arrow.y,true);if(s)sound(s);arrow.new=true}},
    key(c){if(!on)return false;if(c==='Escape'){leave();return true}return !!on.game.key(c)},
    tick(time,c){eye=c;seen.copy(c.position)
      // the head turns to the window once and then stays there
      if(on&&face&&face.t<1){face.t=still?1:Math.min(1,face.t+.045);const k=face.t*face.t*(3-2*face.t);turned.position.copy(c.position);turned.lookAt(c.position.clone().multiplyScalar(2).sub(on.m.position));c.rotation.setFromQuaternion(turned.quaternion.clone().slerp(face.q,1-k),'YXZ')}
      for(const a of all){
      if(a.s.wall){const up=called(a.air.up,c.position.z-a.at[2]);if(up!==a.air.up){a.air.up=up;a.air.since=time}const k=up?(still?1:jump(time-a.air.since)):0;if(k!==a.air.k){a.air.k=k;a.at[0]=a.s.wall-.115-k*.30;a.put()}}
      if(a===on&&a.m.position.distanceTo(c.position)>3)leave()
      if(a.dir&&time>=a.step){a.step=time+1/15;a.k=still?(a.dir>0?N:0):Math.max(0,Math.min(N,a.k+a.dir));if(a.k===0||a.k===N)a.dir=0;a.put()}
      const s=a.game.tick(time,a===on);if(s&&a===on)sound(s)
      if(time>=a.next&&(a===on||a.m.position.distanceTo(c.position)<7)){a.next=time+(a===on?1/30:a.game.brisk?1/15:1/6);const drawn=a===on&&arrow;if(!a.game.same?.(a===on)||drawn){a.game.draw(a.g,time,a===on);if(drawn)point(a.g,arrow.x,arrow.y);a.map.needsUpdate=true}}}}
  }
}
