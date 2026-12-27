import {t} from './language.js'
import * as T from 'three'
// Everything a visitor may have in hand: mouse and keys, a controller, a telephone. They all come down to the same few
// things: turning the head, walking, touching what is in the middle of the view, putting down what one holds, asking
// what there is to touch, and the line plan.
//   mouse     the pointer is caught by the first click or step; Esc lets it go and opens the stamps; closing them goes on
//   keys      WASD, Shift; Q what can be touched; E spatial audio; M mute; F full screen; 1 to 0 twice for a carriage
//   pad       sticks walk and look; A touch, B put down, X spatial audio, Y highlight, LT mute, View report, Start stamps, LB info
//   telephone drag or turn the telephone itself; the thumb walks
const KEY='dreamHands',{clamp}=T.MathUtils
// Letters for whoever holds a pad come from the keyboard of the system (Windows has one that is made for a pad). Pages may only ask for it;
// where the system does not answer, it has to be opened by hand. While one writes, every button belongs to it, and B ends the writing.
export const typing={field:null,done:null}
export function write(field,done){
  typing.field=field;typing.done=done;field.setAttribute('virtualkeyboardpolicy','manual');field.focus({preventScroll:true});document.body.classList.add('typing');try{navigator.virtualKeyboard?.show()}catch{}
}
export function written(){
  const {field,done}=typing;if(!field)return;typing.field=typing.done=null;field.removeAttribute('virtualkeyboardpolicy');document.body.classList.remove('typing');try{navigator.virtualKeyboard?.hide()}catch{}done?.()
}
export const hands={lock:true,speed:1,upside:false,gyro:false}
try{Object.assign(hands,JSON.parse(localStorage[KEY]||'{}'))}catch{}
export const keep=()=>{try{localStorage[KEY]=JSON.stringify(hands)}catch{}}

export function input({canvas,ui,able,busy,look,press,drag,lift,putDown,reveal,travel,game,leaveGame,played=()=>null,changed,catches=true}){
  const body=document.body,mid=()=>({clientX:spot?spot.x:innerWidth/2,clientY:spot?spot.y:innerHeight/2,pointerId:-1,pointerType:'mouse',button:0})
  let locked=false,letGo=false,loose=0,had=false,mode='',down=null,chosen=-1,until=0
  let spot=null
  // what one is holding in one's hand right now decides which signs are shown
  function use(m){
    if(m===mode)return
    const previous=mode
    mode=m;body.dataset.input=m
    if(previous)changed?.(m)
    if(m!=='pad'&&chosen>=0){route(-1);ui.hush()}
    if(m==='pad'&&ui.panel.open)ui.panel.querySelector('#soundEnabled')?.focus({preventScroll:true})
  }
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch')use('touch');else if(e.pointerType==='mouse')use('mouse')},true)
  use(matchMedia('(pointer:coarse)').matches?'touch':'mouse')
  const centred=()=>locked||loose||mode==='pad'

  // ---- the middle of the view, as a finger. While something is being turned in the hands, the head keeps still
  function hold(button=0){if(down)return;const e={...mid(),button};down=e;press(e)}
  function free(){if(!down)return;const e=down;down=null;lift(e)}
  function turn(x,y){if(down&&drag){down.clientX+=x*620;down.clientY+=y*620;if(drag(down))return}look(-x,-y*(hands.upside?-1:1))}

  // ---- mouse
  // While a window is used the caught pointer is an arrow on that window and cannot leave it; the head keeps still
  const arrow=document.createElement('div');arrow.id='arrow';arrow.setAttribute('aria-hidden','true');arrow.innerHTML='<svg viewBox="0 0 14 20"><path d="M1 1v15.2l3.7-3.5 2.4 5.7 2.7-1.1-2.4-5.6h5z"/></svg>';body.append(arrow)
  let pane=null
  function within(r){
    if(!r||mode!=='mouse'||!locked&&!loose){if(spot){spot=pane=null;body.classList.remove('pointing')}return}
    if(!spot){spot={x:(r.l+r.r)/2,y:(r.t+r.b)/2};body.classList.add('pointing')}
    pane=r;point(0,0)
  }
  function point(x,y){
    spot.x=clamp(spot.x+x,Math.max(1,pane.l+2),Math.min(innerWidth-2,pane.r-2));spot.y=clamp(spot.y+y,Math.max(1,pane.t+2),Math.min(innerHeight-2,pane.b-2));arrow.style.transform=`translate(${spot.x}px,${spot.y}px)`
    if((x||y)&&down&&drag){down.clientX=spot.x;down.clientY=spot.y;drag(down)}
  }
  const wanted=()=>catches&&hands.lock&&!locked&&!!canvas.requestPointerLock&&mode==='mouse'
  function grab(){if(!wanted())return;try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}}
  // For a good second after Esc a browser does not let a page have the pointer again. Until it does, the pointer is out of
  // sight and turns the head all the same, and it is asked for again and again; nobody has to click for it.
  function resume(){if(!had||!wanted())return grab();loose=performance.now();body.classList.add('loose');again()}
  function again(){if(!loose)return;if(ui.panel.open||!wanted()||performance.now()-loose>9000)return settle();grab();setTimeout(again,260)}
  function settle(){loose=0;body.classList.remove('loose')}
  addEventListener('blur',settle)
  function release(){if(locked){letGo=true;document.exitPointerLock()}}
  document.addEventListener('pointerlockchange',()=>{
    const kept=loose&&document.pointerLockElement===canvas;locked=document.pointerLockElement===canvas;body.classList.toggle('locked',locked);if(locked){had=true;settle()}if(!kept)free()
    if(!locked&&!letGo&&document.hasFocus()&&!ui.panel.open&&!busy()&&!leaveGame?.())ui.ticket()
    letGo=false
  })
  document.addEventListener('mousemove',e=>{if(!locked&&!loose||!able()||!e.movementX&&!e.movementY)return;use('mouse');if(spot)return point(e.movementX,e.movementY);const k=.0021*hands.speed;turn(clamp(e.movementX,-180,180)*k,clamp(e.movementY,-180,180)*k)})
  document.addEventListener('mousedown',e=>{if(!locked&&!loose||e.target.closest?.('#panel'))return;if(loose)grab();use('mouse');if(e.button===0)hold();else if(e.button===2)putDown(mid())})
  document.addEventListener('mouseup',e=>{if(e.button===0)free()})
  addEventListener('contextmenu',e=>{if(!e.target.closest?.('#panel'))e.preventDefault()})
  // reading something needs the pointer; afterwards it goes back
  new MutationObserver(()=>{if(ui.panel.open){settle();release();free();route(-1)}else resume()}).observe(ui.panel,{attributes:true,attributeFilter:['open']})
  ui.panel.addEventListener('mousedown',e=>{if(e.button===2)ui.panel.close()})

  // ---- the line plan: once to choose, once more to go
  function route(j){if(j===chosen)return;chosen=j;ui.pick(j)}
  function number(j){const now=performance.now();if(j===chosen&&now<until){route(-1);travel(j);return}route(j);until=now+2600;ui.ask(j,'再按一次 {key} 前往');setTimeout(()=>{if(performance.now()>=until&&mode!=='pad')route(-1)},2650)}

  // ---- keys
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
    if(typing.field)return
    use('mouse')
    if(e.code==='Escape'&&!ui.panel.open){
      if(chosen>=0)return route(-1)
      if(!busy()){e.preventDefault();if(!leaveGame?.())ui.ticket()}
      return
    }
    if(ui.panel.open&&!ui.panel.querySelector('.ticket-controls'))return
    if(e.target.matches?.('textarea,input:not([type=checkbox])'))return
    if(e.code==='KeyE')return ui.spatial()
    if(e.code==='KeyM')return ui.sound()
    if(e.code==='KeyF')return ui.full()
    if(ui.panel.open)return
    if(/^(Key[WASD]|Arrow\w+)$/.test(e.code)&&!busy())grab()
    const n=/^(?:Digit|Numpad)(\d)$/.exec(e.code)
    if(n){if(!busy())number((+n[1]+9)%10)}
    else if(e.code==='KeyQ')reveal()
  })

  // ---- controller. Buttons by the standard plan: 0 A, 1 B, 2 X, 3 Y, 6 7 triggers, 8 back, 9 start, 10 left stick, 12 to 15 cross
  const pad={x:0,y:0,run:false},was=[];let running=false,axisDir=-1,repeatAt=0
  const soft=(x,y)=>{const l=Math.hypot(x,y);if(l<.15)return [0,0];const k=Math.min(1,(l-.15)/.80)/l;return [x*k,y*k]}
  const parts=()=>[...ui.panel.querySelectorAll('button,input,textarea')].filter(o=>o.offsetParent&&!o.disabled&&o.getAttribute('aria-disabled')!=='true')
  // from one thing in the panel to the nearest one that way
  function step(dx,dy){const l=parts(),o=document.activeElement,a=l.includes(o)?o.getBoundingClientRect():null;if(!a)return l.find(q=>q.id!=='close')?.focus({focusVisible:true})
    if(dy>0&&o.closest('.ticket-controls'))return ui.panel.querySelector('#report')?.focus({focusVisible:true})
    if(dy<0&&o.id==='report')return ui.panel.querySelector('#soundEnabled')?.focus({focusVisible:true})
    if(o.type==='range'&&dx){o.value=+o.value+dx*(+o.step||1);o.dispatchEvent(new Event('input'));return}
    let best=null,least=1e9;for(const q of l){if(q===o)continue;const b=q.getBoundingClientRect(),x=(b.left+b.right-a.left-a.right)/2,y=(b.top+b.bottom-a.top-a.bottom)/2,on=x*dx+y*dy,off=Math.abs(x*dy)+Math.abs(y*dx);if(on<4||off>on*2.2+8)continue;const w=on+off*2.2;if(w<least){least=w;best=q}}
    best?.focus({focusVisible:true});best?.scrollIntoView({block:'nearest'})}
  const next={l:0,r:0,u:0,d:0}
  function tick(dt){
    let g=null,eaten=false;try{g=[...navigator.getGamepads?.()||[]].find(q=>q?.connected&&q.buttons.length>=10)}catch{}
    pad.x=pad.y=0;pad.run=false;if(!g){was.length=0;if(mode==='pad')use(matchMedia('(pointer:coarse)').matches?'touch':'mouse');return}
    const on=i=>!!g.buttons[i]?.pressed,hit=i=>on(i)&&!was[i],off=i=>!on(i)&&was[i],[lx,ly]=soft(g.axes[0]||0,g.axes[1]||0),[rx,ry]=soft(g.axes[2]||0,g.axes[3]||0)
    if(lx||ly||rx||ry||g.buttons.some((b,i)=>b.pressed&&!was[i]))use('pad')
    if(mode==='pad'&&typing.field){
      if(!typing.field.isConnected||document.activeElement!==typing.field||hit(1))written()
    }else if(mode==='pad'){
      const dirs=[[14,-1,0],[15,1,0],[12,0,-1],[13,0,1]],cross=dirs.filter(([i])=>hit(i))
      const axis=ui.panel.open&&Math.max(Math.abs(lx),Math.abs(ly))>.45
        ?Math.abs(lx)>Math.abs(ly)?(lx<0?0:1):(ly<0?2:3):-1
      const now=performance.now()
      if(axis>=0&&(axis!==axisDir||now>=repeatAt)){
        if(!cross.length)cross.push(dirs[axis])
        repeatAt=now+(axis===axisDir?155:380)
      }
      axisDir=axis
      if(ui.panel.open){
        for(const [,x,y] of cross)step(x,y)
        if(ry)ui.panel.scrollTop+=ry*900*dt
        if(hit(0)){const o=document.activeElement;if(ui.panel.contains(o)&&o.matches('textarea,input:not([type=checkbox]):not([type=range])'))write(o,()=>(ui.panel.querySelector('#reportSend:not(:disabled)')||o).focus({focusVisible:true}));else if(ui.panel.contains(o)&&o!==ui.panel)o.click();else step(0,1)}
        if(hit(1)&&ui.panel.querySelector('#reportBack'))ui.panel.querySelector('#reportBack').click()
        else if(hit(1)||hit(9))ui.panel.close()
      }else if(chosen>=0){
        // choosing a carriage: nothing else moves meanwhile
        for(const [,x,y] of cross){const j=clamp(chosen+(x||y),0,ui.stops-1);route(j);ui.ask(j,'A 前往　B 返回',1e6)}
        if(hit(0)){const j=chosen;route(-1);ui.hush();travel(j)}else if(hit(1)||hit(9)){route(-1);ui.hush()}
      }else if(able()&&played()){
        // a game has the pad to itself: the cross or the stick, one step at once and then more, and every button
        const far=.45,way={l:on(14)||lx<-far,r:on(15)||lx>far,u:on(12)||ly<-far,d:on(13)||ly>far},steps=[];for(const [k,x,y] of [['l',-1,0],['r',1,0],['u',0,-1],['d',0,1]]){if(!way[k]){next[k]=0;continue}if(!next[k]||now>=next[k]){steps.push([x,y]);next[k]=now+(next[k]?95:330)}}
        played()({way,steps,stick:[lx,ly],dt,hit,off,on,a:hit(0),b:hit(1),x:hit(2),y:hit(3)});eaten=true
        if(hit(9)&&!busy())ui.ticket()
      }else{
        if(able()){pad.x=lx;pad.y=ly;if(!lx&&!ly)running=false;else if(hit(10))running=!running;pad.run=running||(g.buttons[7]?.value||0)>.4
          const bend=v=>v*Math.abs(v)*.72+v*.28,k=hands.speed*dt*(body.classList.contains('onto')?.62:1);if(rx||ry)turn(bend(rx)*2.7*k,bend(ry)*1.9*k)}
        if(hit(0))hold();if(off(0))free();if(hit(1))putDown(mid());if(hit(3))reveal();if(hit(9)&&!busy())ui.ticket();if(hit(4)&&!busy())ui.info()
        if(cross.length&&!busy()){if(!game?.(cross[0])){const j=Math.max(0,ui.here());route(j);ui.ask(j,'A 前往　B 返回',1e6)}}
      }
      if(hit(8)){if(!ui.panel.querySelector('#bugForm')||!ui.panel.open)ui.report()}
      else if(eaten){if(hit(6))ui.sound()}
      else if(hit(2)||hit(6)||hit(5)&&document.fullscreenEnabled){
        const id=hit(2)?'spatial':hit(6)?'soundEnabled':'screen'
        const box=ui.panel.open&&ui.panel.querySelector('#'+id)
        if(box){box.focus({focusVisible:true});box.click()}
        else if(hit(2))ui.spatial()
        else if(hit(6))ui.sound()
        else ui.full()
      }
    }
    g.buttons.forEach((b,i)=>was[i]=b.pressed)
  }
  addEventListener('gamepadconnected',()=>ui.toast('已接上手把'))

  // ---- a telephone turned in the hand turns the head. Only the change counts, so that a finger may help as well
  const e0=new T.Euler(),q=new T.Quaternion(),back=new T.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),round=new T.Quaternion(),z=new T.Vector3(0,0,1);let last=null,heard=false
  function tilt(e){
    if(e.alpha==null||e.beta==null)return;heard=true
    const r=T.MathUtils.degToRad;q.setFromEuler(e0.set(r(e.beta),r(e.alpha),-r(e.gamma),'YXZ')).multiply(back).multiply(round.setFromAxisAngle(z,-r(screen.orientation?.angle??window.orientation??0)));e0.setFromQuaternion(q,'YXZ')
    const now=[e0.y,e0.x];if(last&&mode==='touch'&&able()&&!ui.panel.open){let a=now[0]-last[0];a=Math.atan2(Math.sin(a),Math.cos(a));const b=now[1]-last[1];if(Math.abs(a)<.6&&Math.abs(b)<.6&&Math.abs(now[1])<1.45)look(a,b)}
    last=now
  }
  async function gyro(on){
    if(on){
      try{const ask=window.DeviceOrientationEvent?.requestPermission;if(ask&&await ask.call(DeviceOrientationEvent)!=='granted'){ui.toast('手機沒有允許使用動作感應');on=false}}catch{on=false}
      if(on){last=null;heard=false;addEventListener('deviceorientation',tilt);setTimeout(()=>{if(hands.gyro&&!heard){gyro(false);ui.toast('這台裝置沒有陀螺儀')}},1800)}
    }
    if(!on)removeEventListener('deviceorientation',tilt)
    document.querySelector('#gyroHint').textContent='　'+t(on?'轉動手機環視':'右上開啟陀螺儀')
    hands.gyro=on;keep();const b=document.querySelector('#gyro');b.setAttribute('aria-pressed',String(on));if(on)ui.toast('轉動手機就能環視')
  }
  const g=document.querySelector('#gyro');if(!window.DeviceOrientationEvent)g.hidden=document.querySelector('#gyroHint').hidden=true;g.onclick=()=>gyro(!hands.gyro)
  // where no leave has to be asked, it goes on as it was left
  if(hands.gyro&&!window.DeviceOrientationEvent?.requestPermission)gyro(true);else hands.gyro=false
  document.querySelector('#glow').onclick=()=>reveal()
  document.querySelector('#drop').onclick=()=>{if(!leaveGame?.())putDown(mid())}
  addEventListener('blur',()=>{free();last=null})
  // a window in which one writes wants the arrow itself, and gives it back afterwards
  return {within,get spot(){return spot},pad,tick,grab,use,get locked(){return locked||!!loose},get centred(){return centred()},get choosing(){return chosen>=0&&mode==='pad'},get mode(){return mode}}
}
