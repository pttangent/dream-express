import * as T from 'three'
import {snake} from './webcoreArcade.js'
import {KEYS,crown,oval} from './webcorePhonePlan.js'
// The telephone one can take off the desk. The snake is on its own little screen, and the key that steers it rocks under the thumb
const WAY=12,TURN={KeyW:['ArrowUp',0,-1],ArrowUp:['ArrowUp',0,-1],KeyA:['ArrowLeft',-1,0],ArrowLeft:['ArrowLeft',-1,0],KeyD:['ArrowRight',1,0],ArrowRight:['ArrowRight',1,0],KeyS:['ArrowDown',0,1],ArrowDown:['ArrowDown',0,1],Space:['Space',0,0],Enter:['Space',0,0]}
export function telephone(item,say){
  const game=snake(),W=game.w+26,H=game.h+10,K=6,low=document.createElement('canvas'),c=document.createElement('canvas');low.width=game.w;low.height=game.h;c.width=W*K;c.height=H*K
  const l=low.getContext('2d',{willReadFrequently:true}),g=c.getContext('2d'),map=new T.CanvasTexture(c);Object.assign(map,{colorSpace:T.SRGBColorSpace,anisotropy:8,minFilter:T.LinearMipmapLinearFilter})
  // a liquid crystal: a lit ground, brighter near its two lamps, dots with a gap between them and a shadow under each
  const ground=document.createElement('canvas');ground.width=c.width;ground.height=c.height;{const q=ground.getContext('2d'),f=q.createLinearGradient(0,0,c.width,0);[[0,'#c3d36a'],[.12,'#a9bd58'],[.5,'#98ad4e'],[.88,'#a9bd58'],[1,'#c3d36a']].forEach(([a,b])=>f.addColorStop(a,b));q.fillStyle=f;q.fillRect(0,0,c.width,c.height);q.fillStyle='rgba(50,66,16,.045)';for(let y=0;y<H;y++)q.fillRect(0,y*K+K-1,c.width,1);for(let x=0;x<W;x++)q.fillRect(x*K+K-1,0,1,c.height)
    // signal on the left, the cell on the right
    const dot=(x,y,a=1,b=1)=>{q.fillStyle='rgba(40,52,14,.22)';q.fillRect(x*K+2,y*K+3,a*K-1,b*K-1);q.fillStyle='#202c0e';q.fillRect(x*K,y*K,a*K-1,b*K-1)};for(let i=0;i<5;i++)dot(3,H-14-i*15,4+i*.8|0,10);for(let i=0;i<5;i++)dot(W-9+(4-i)*.6|0,H-14-i*15,6,10);dot(3,6,7,1);dot(6,7,1,5);dot(W-8,5,3,2);dot(W-9,7,5,5)}
  const paint=(time)=>{game.draw(l,time,on);const d=l.getImageData(0,0,game.w,game.h).data;g.drawImage(ground,0,0);const runs=[];for(let y=0;y<game.h;y++)for(let x=0;x<game.w;x++){let n=0;while(x+n<game.w&&d[(y*game.w+x+n)*4+1]<96)n++;if(n){runs.push([x+13,y+5,n]);x+=n}}
    g.fillStyle='rgba(40,52,14,.20)';for(const [x,y,n] of runs)g.fillRect(x*K+2,y*K+3,n*K-1,K-1);g.fillStyle='#202c0e';for(const [x,y,n] of runs)g.fillRect(x*K,y*K,n*K-1,K-1);g.fillStyle='rgba(160,180,84,.55)';for(const [x,y,n] of runs)for(let i=1;i<n;i++)g.fillRect((x+i)*K-1,y*K,1,K-1);map.needsUpdate=true}
  const inside=new T.Group();inside.position.copy(item.model.position);item.root.add(inside)
  const lcd=new T.Mesh(new T.PlaneGeometry(.0345,.0345*H/W).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,color:'#bcbcbc'}));lcd.position.set(0,.02055,-.0272);lcd.name='手機的螢幕';inside.add(lcd)
  // the glass over it bulges a little
  {const q=new T.PlaneGeometry(.0385,.0440,16,16).rotateX(-Math.PI/2),a=q.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i)/.0193,z=a.getZ(i)/.0220;a.setY(i,.0007*(1-x*x)*(1-z*z*.6))}q.computeVertexNormals();const m=new T.Mesh(q,new T.MeshPhysicalMaterial({color:'#000',transparent:true,opacity:.10,roughness:.05,clearcoat:1,clearcoatRoughness:.04,depthWrite:false}));m.position.set(0,.02075,-.0296);m.renderOrder=8;inside.add(m)}
  // a key with a crown to it; what is printed on it follows the curve
  const solidKey=k=>{const o=oval(k.w,k.d,k.e,44),n=o.length,prof=[[1,0],[1,.0010],[.975,.00155],[.90,.00190],[.72,.00212],[.44,.00224],[.16,.00228]],P=[],U=[],I=[];for(const [r,y] of prof)for(const [x,z] of o){P.push(x*r,y,z*r);U.push(.5+x*r/k.w,.5-z*r/k.d)}P.push(0,.00229,0);U.push(.5,.5);for(let j=0;j<prof.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}const e=(prof.length-1)*n;for(let i=0;i<n;i++)I.push(e+i,prof.length*n,e+(i+1)%n)
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();return q}
  const legend=k=>{const a=document.createElement('canvas'),w=a.width=320,h=a.height=Math.round(320*k.d/k.w),q=a.getContext('2d'),base={digit:'#dfe6f2',call:'#dfe6f2',end:'#dfe6f2',soft:'#dfe6f2',way:'#aebbd6'}[k.kind];q.fillStyle=base;q.fillRect(0,0,w,h);q.textBaseline='middle';q.lineCap='round';q.lineJoin='round';q.fillStyle=q.strokeStyle='#22315e'
    if(k.kind==='digit'){const wide=k.small.length;q.textAlign='center';q.font=`700 ${h*.60}px "Helvetica Neue",Arial,sans-serif`;q.fillText(k.text,wide?w*.34:w*.5,h*(k.text==='*'?.64:.53));q.font=`600 ${h*.27}px "Helvetica Neue",Arial,sans-serif`;q.fillText(k.small,w*.68,h*.55)}
    else if(k.kind==='way'){q.lineWidth=13;for(const [x,y,u,v] of [[.5,.20,1,0],[.5,.80,-1,0],[.17,.5,0,1],[.83,.5,0,-1]]){const X=x*w,Y=y*h;q.beginPath();if(u){q.moveTo(X-22,Y+u*11);q.lineTo(X,Y-u*11);q.lineTo(X+22,Y+u*11)}else{q.moveTo(X+v*11,Y-22);q.lineTo(X-v*11,Y);q.lineTo(X+v*11,Y+22)}q.stroke()}const f=q.createRadialGradient(w/2,h/2,10,w/2,h/2,h*.22);f.addColorStop(0,'#f4f7fc');f.addColorStop(.8,'#cdd7ea');f.addColorStop(1,'#7e8eb4');q.fillStyle=f;q.beginPath();q.arc(w/2,h/2,h*.21,0,7);q.fill()}
    else if(k.kind==='soft'){q.lineWidth=14;q.beginPath();q.moveTo(w*.36,h*.5);q.lineTo(w*.64,h*.5);q.stroke()}
    else{q.save();q.translate(w/2,h*.52);q.rotate(k.kind==='call'?-.75:2.36);q.strokeStyle=k.kind==='call'?'#1c9a4a':'#d0283c';q.lineWidth=20;q.beginPath();q.arc(0,-34,56,.55,Math.PI-.55);q.stroke();q.lineWidth=30;for(const e of [-1,1]){q.beginPath();q.moveTo(e*44,-8);q.lineTo(e*50,-22);q.stroke()}q.restore()}
    const m=new T.CanvasTexture(a);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m}
  const keys=[];for(const k of KEYS){const m=legend(k),o=new T.Group(),b=new T.Mesh(solidKey(k),new T.MeshPhysicalMaterial({map:m,color:'#c4cde0',roughness:.62,clearcoat:.12,clearcoatRoughness:.5,metalness:k.kind==='way'?.25:0,emissive:'#6f9cff',emissiveMap:m,emissiveIntensity:.07}));o.add(b);o.position.set(k.x,crown(k.x)+.0004,k.z);o.rotation.y=k.turn||0;o.userData={down:0,y:crown(k.x)+.0004};inside.add(o);keys.push(o)}
  inside.traverse(m=>{m.userData.loose=true;if(m.isMesh)m.castShadow=!m.material.transparent})
  let on=false,press=null,next=0;const held=new Set(),give={x:0,z:0,y:0},to={x:0,z:0},speed={x:0,z:0};let now=0,till=0
  const push=(w,t=.13)=>{till=Math.max(till,now+t);to.x=w[1];to.z=w[2]},MID=TURN.Space
  const it={hand:true,give,all:[],game,keys,get on(){return on},get tip(){return matchMedia('(pointer:coarse)').matches?'往哪邊滑就往哪邊轉':'WASD 轉彎，右鍵放下'},
    take(){on=true;game.start();addEventListener('keyup',up)},put(){on=false;press=null;held.clear();removeEventListener('keyup',up)},
    key(c){const w=TURN[c];if(!w)return false;if(!held.has(c)){held.add(c);push(w);say('key');game.key(w[0])}return true},
    pad(p){if(!on)return;if(p.b)return it.lay?.();for(const [k,c] of [['l','ArrowLeft'],['r','ArrowRight'],['u','ArrowUp'],['d','ArrowDown']]){if(p.way[k]&&!held.has(c))it.key(c);else if(!p.way[k])held.delete(c)}if(p.a){push(MID);say('key');game.key('Space')}},
    down(ray,e){if(!on||e.button===2)return false;press={x:e.clientX,y:e.clientY,finger:e.pointerType==='touch'};if(!press.finger){push(MID);say('key');if(game.state.over)game.key('Space')}return true},
    move(e){if(!press?.finger)return;const a=e.clientX-press.x,b=e.clientY-press.y;if(Math.hypot(a,b)<22)return;press.x=e.clientX;press.y=e.clientY;press.moved=true;const w=Math.abs(a)>Math.abs(b)?a>0?'KeyD':'KeyA':b>0?'KeyS':'KeyW';push(TURN[w]);say('key');game.key(TURN[w][0])},
    up(){if(press?.finger&&!press.moved&&game.state.over)game.key('Space');press=null},
    tick(time){const dt=Math.min(.05,Math.max(0,time-now));now=time;const s=game.tick(time,on);if(s&&on)say(s);for(const c of held)push(TURN[c],.03)
      // the key goes down at the side one presses, and the whole telephone gives way there a little and comes back
      const want=time<till?1:0,k=keys[WAY],u=k.userData,q=k.children[0],n=Math.max(1,Math.ceil(dt/.004)),d=dt/n;u.down+=(want-u.down)*(1-Math.exp(-(want?60:26)*dt));k.position.y=u.y-.0009*u.down
      for(const a of ['x','z'])for(let i=0;i<n;i++){const aim=to[a]*want;speed[a]+=((aim-give[a])*(want?3200:1300)-speed[a]*(want?80:26))*d;give[a]+=speed[a]*d}give.y=u.down
      q.rotation.set(give.z*.17,0,-give.x*.15);q.material.emissiveIntensity=.07+.55*u.down
      if(time>=next){next=time+(on?1/30:1/5);paint(time)}}}
  function up(e){held.delete(e.code)}
  return it
}
