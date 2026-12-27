import * as T from 'three'
import {language} from './language.js'
import {AT,desk} from './webcorePixel.js'
import {stand} from './webcoreToys.js'
import {windowShadow} from './webcoreStacks.js'
import {hers} from './webcoreViolets.js'
import HERS from './webcoreHers.json'
import WORDS from './webcoreTalk.json'

// The windows with his name on them can be written in. What one writes stays in this browser and goes nowhere else.
// The letters come from a real field that is out of sight, so every way of typing works; what one sees is drawn on the window.
const K=3,LONG=200,LINE=16,KEEP=60,FACES=16,CODE=0xE100,BIG=112
// sixteen faces, nineteen pixels across, drawn here
function smile(g,i,x,y,r=8){
  const L=(w,c,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();p.forEach(([a,b],j)=>j?g.lineTo(x+a,y+b):g.moveTo(x+a,y+b));g.stroke()},A=(a,b,q,s,e,c='#5a3400',w=1.3)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.arc(x+a,y+b,q,s,e);g.stroke()},D=(a,b,q,c)=>{g.fillStyle=c;g.beginPath();g.arc(x+a,y+b,q,0,7);g.fill()}
  if(i>=12){ // a heart, a violet, a moon, a cup
    if(i===12){g.fillStyle='#e8285a';g.strokeStyle='#8a0c30';g.lineWidth=1;g.beginPath();g.moveTo(x,y+7);g.bezierCurveTo(x-11,y-1,x-7,y-9,x,y-3.6);g.bezierCurveTo(x+7,y-9,x+11,y-1,x,y+7);g.fill();g.stroke();D(-3.4,-3.2,1.3,'#ffb0c8')}
    else if(i===13){for(const [a,c] of [[-.62,'#7a4cdc'],[Math.PI+.62,'#7a4cdc'],[.42,'#9668f0'],[Math.PI-.42,'#9668f0'],[Math.PI/2,'#a87cff']]){D(4*Math.cos(a),4*Math.sin(a),4.1,'#3c1e82');D(4*Math.cos(a),4*Math.sin(a),3.4,c)}D(0,0,1.7,'#ffc83c')}
    else if(i===14){D(0,0,7.4,'#b88a10');D(0,0,6.7,'#ffe27a');g.save();g.beginPath();g.arc(x,y,6.7,0,7);g.clip();D(3.6,-2.2,6,'#ffffff00');g.globalCompositeOperation='destination-out';D(4,-2.4,5.8,'#000');g.restore()}
    else{g.fillStyle='#fff';g.strokeStyle='#4a5a8a';g.lineWidth=1;g.beginPath();g.moveTo(x-6,y-2);g.lineTo(x-5,y+6);g.lineTo(x+3,y+6);g.lineTo(x+4,y-2);g.closePath();g.fill();g.stroke();A(4.4,1.4,2.4,-1.5,1.5,'#4a5a8a',1.2);g.fillStyle='#6a3c1c';g.fillRect(x-5.3,y-1.4,8.8,1.6);A(-3,-5,1.4,1.6,4.4,'#9aa8c8',1);A(1,-5.6,1.4,1.6,4.4,'#9aa8c8',1)}
    return}
  D(0,0,r,'#a87408');const q=g.createRadialGradient(x-2.6,y-3,1,x,y,r);q.addColorStop(0,'#fff6b8');q.addColorStop(.55,'#ffdc48');q.addColorStop(1,'#f2b01c');D(0,0,r-.8,q)
  const E=(s=1.15)=>{for(const e of [-2.8,2.8])D(e,-1.8,s,'#3c2400')}
  if(i===0){E();A(0,.6,4,.35,Math.PI-.35)}
  else if(i===1){E();g.fillStyle='#8a1c1c';g.beginPath();g.arc(x,y+.8,4.4,0,Math.PI);g.fill();g.fillStyle='#fff';g.fillRect(x-3.6,y+.8,7.2,1.4)}
  else if(i===2){D(-2.8,-1.8,1.15,'#3c2400');L(1.4,'#3c2400',[1.4,-1.8],[4.2,-2.3]);A(0,.6,4,.35,Math.PI-.35)}
  else if(i===3){E();A(0,.4,3.8,.35,Math.PI-.35);g.fillStyle='#ff6a8a';g.strokeStyle='#a02848';g.lineWidth=.7;g.beginPath();g.ellipse(x+1.4,y+5,1.9,2.5,0,0,7);g.fill();g.stroke()}
  else if(i===4){E();A(0,6.4,3.8,Math.PI+.45,-.45)}
  else if(i===5){E();A(0,6.6,3.6,Math.PI+.45,-.45);g.fillStyle='#4aa8ff';g.beginPath();g.ellipse(x-3.6,y+2.4,1.3,2.3,0,0,7);g.fill()}
  else if(i===6){E(1.4);D(0,3.4,2,'#5a1c10')}
  else if(i===7){E();for(const e of [-4.8,4.8])D(e,1.4,1.6,'#ff8a7a');A(0,1.2,2.6,.35,Math.PI-.35)}
  else if(i===8){for(const e of [-2.8,2.8]){A(e,-1.6,1.6,.2,Math.PI-.2,'#3c2400',1.2)}A(0,1.6,2.4,.35,Math.PI-.35);g.fillStyle='#3a5ad0';g.font='bold 7px Tahoma,Arial,sans-serif';g.textAlign='left';g.fillText('z',x+4.6,y-5)}
  else if(i===9){for(const e of [-2.9,2.9]){g.fillStyle='#e8285a';g.beginPath();g.moveTo(x+e,y+.6);g.bezierCurveTo(x+e-4.2,y-2.4,x+e-2.4,y-5,x+e,y-3);g.bezierCurveTo(x+e+2.4,y-5,x+e+4.2,y-2.4,x+e,y+.6);g.fill()}A(0,1,3.8,.35,Math.PI-.35)}
  else if(i===10){E();L(1.4,'#5a3400',[-3,3.4],[3,3.4])}
  else{for(const e of [-1,1])L(1.4,'#3c2400',[e*4.6,-4.2],[e*1.6,-2.8]);E();A(0,6.2,3.4,Math.PI+.4,-.4)}
}
// what can be sent as a picture: things that are in this carriage
const PICS=[()=>[hers.map?.image,...HERS.at.reach],()=>[hers.map?.image,...HERS.at.hand],()=>[desk.image,...AT.flower],()=>[desk.table,135,4,57,59],()=>[desk.card?.image,0,0,desk.card?.image.width,desk.card?.image.height],()=>[desk.table,37,94,45,45]]
// Letters for whoever has no keys: a board on the window itself. Chinese has no way to be spelt here, so the board has whole characters
const ABC=['1234567890','qwertyuiop','asdfghjkl?','zxcvbnm,.!'],BOARD={
  'zh-Hant':[[['晚安','早安','謝謝','對不起','想你了','我在'],...['我你他她的了嗎吧呢啊','在不是有沒好要想到來','去回家這那裡哪什麼誰','今天明晚早上下午點等','吃喝睡醒累忙開心難過','愛喜歡見看聽說話雨？']],ABC],
  en:[ABC,ABC.map(r=>r.toUpperCase())],
  ja:[['あかさたなはまやらわ','いきしちにひみゆりを','うくすつぬふむよるん','えけせてねへめゃれっ','おこそとのほもゅろょ'],['がざだばぱアカサタナ','ぎじぢびぴイキシチニ','ぐずづぶぷウクスツヌ','げぜでべぺエケセテネ','ごぞどぼぽオコソトノ'],ABC]}
const LAST={'zh-Hant':['換頁','空白','刪除','表情','圖片','傳送'],en:['Page','Space','Delete','Faces','Pics','Send'],ja:['切替','空白','削除','絵文字','画像','送信']},ACT=['page','space','back','face','pic','send']
export function talk(scene,moving,say){
  const field=document.createElement('input');Object.assign(field,{id:'talk',type:'text',maxLength:LONG,autocomplete:'off',tabIndex:-1});field.setAttribute('aria-label','對話');field.setAttribute('enterkeyhint','send');field.style.cssText='position:fixed;left:50%;bottom:12%;width:2px;height:20px;padding:0;border:0;opacity:0;pointer-events:none;font-size:16px;z-index:-1';document.body.append(field)
  let open=null
  field.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'){e.preventDefault();const s=open?.game.send();if(s)say(s)}else if(e.key==='Escape'){e.preventDefault();open?.stand.leave()}});for(const n of ['keyup','keypress'])field.addEventListener(n,e=>e.stopPropagation())
  addEventListener('wheel',e=>{open?.game.scroll(e.deltaY*(e.deltaMode===1?16:.5))},{passive:true})
  const all=[['him',0],['him2',1]].map(([n,which])=>{
    const q=moving.find(q=>q.n===n),[ax,ay,W,H]=AT[n],R=W-26-BIG,B=H-108,c=document.createElement('canvas');c.width=W*K;c.height=H*K;const g=c.getContext('2d');g.scale(K,K);g.imageSmoothingQuality='high'
    const map=new T.CanvasTexture(c);Object.assign(map,{colorSpace:T.SRGBColorSpace,anisotropy:8,minFilter:T.LinearMipmapLinearFilter})
    const m=new T.Mesh(new T.PlaneGeometry(q.W,q.H),new T.MeshBasicMaterial({map,color:'#c2c4d0'}));m.name='可以寫的對話窗 '+n;m.rotation.y=-q.side*Math.PI/2;m.visible=false;scene.add(m);const d=windowShadow(q.W,q.H);d.rotation.y=m.rotation.y;d.visible=false;scene.add(d)
    const store='dream-talk-'+which;let mine=[],shelf=null,board=false,leaf=0,cur=[0,0],spot=0,off=0,tall=0,dirty=true,drawn='',blink=0;try{mine=JSON.parse(localStorage[store]||'[]').filter(o=>typeof o.t==='string'||o.p>=0&&o.p<PICS.length).slice(-KEEP)}catch{}
    const word=()=>WORDS[language]||WORDS['zh-Hant'],font=()=>g.font=(language==='en'?'11.5px Tahoma,Verdana,sans-serif':language==='ja'?'12px "MS PGothic","Hiragino Sans","Noto Sans JP",sans-serif':'12px "PMingLiU","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif')
    const wide=ch=>{const k=ch.codePointAt(0)-CODE;return k>=0&&k<FACES?18:g.measureText(ch).width}
    // letters into lines; a face is a letter too
    const fold=(t,w)=>{const o=[[]];let x=0;for(const ch of t){const l=wide(ch);if(x+l>w&&x){o.push([]);x=0}o.at(-1).push([ch,x]);x+=l}return o}
    // thin letters fade when the window is small: they get a little more ink
    const ink=(t,x,y,col)=>{g.fillStyle=g.strokeStyle=col;g.lineWidth=.55;g.lineJoin='round';g.strokeText(t,x,y);g.fillText(t,x,y)}
    const write=(line,x,y,col)=>{for(const [ch,dx] of line){const k=ch.codePointAt(0)-CODE;if(k>=0&&k<FACES)smile(g,k,x+dx+9,y+1);else ink(ch,x+dx,y,col)}}
    const shot=(i,x,y,w)=>{const [im,a,b,p,r]=PICS[i]();if(!im)return 0;const h=w*r/p;g.drawImage(im,a,b,p,r,x,y,w,h);return h},heightOf=(i,w)=>{const [,,,p,r]=PICS[i]();return w*r/p}
    const cell=26,box={x:12,y:B-4*cell-12,w:4*cell+8,h:4*cell+8},tray={x:12,y:B-150,w:3*66+10,h:2*70+8}
    // the board: rows of keys, each with its place on the window
    const keys=()=>{const pages=BOARD[language]||BOARD['zh-Hant'],rows=pages[leaf%pages.length],n=rows.length+1,kh=Math.min(21,(B-112)/n),y0=B-n*kh-2,w=R-14,out=rows.map((r,j)=>{const c=[...r],k=w/c.length;return c.map((t,i)=>({t,v:t,x:11+i*k,y:y0+j*kh,w:k,h:kh}))});out.push((LAST[language]||LAST['zh-Hant']).map((t,i)=>({t,act:ACT[i],x:11+i*w/6,y:y0+(n-1)*kh,w:w/6,h:kh})));out.top=y0;return out}
    const type=t=>{const a=field.selectionStart??field.value.length,b=field.selectionEnd??a;if(field.value.length+t.length<=LONG)field.setRangeText(t,a,b,'end')}
    const press=q=>{if(!q)return null;if(!q.act){type(q.v);return 'key'}if(q.act==='page'){leaf++;cur=[Math.min(cur[0],keys().length-1),cur[1]];cur=[keys().length-1,0]}else if(q.act==='space')type(' ');else if(q.act==='back')rub();else if(q.act==='send')return game.send()||'key';else{shelf=q.act;spot=0}return 'key'}
    const rub=()=>{const a=field.selectionStart??field.value.length;if(a){const l=[...field.value.slice(0,a)].at(-1).length;field.setRangeText('',a-l,a,'end')}}
    function paint(playing,time){
      font();g.textBaseline='middle';g.textAlign='left';g.drawImage(desk.image,ax,ay,W,H,0,0,W,H);const w=word(),x0=9,y0=105,x1=R-16,h=B-1-y0,width=x1-x0-22
      g.fillStyle='#fff';g.fillRect(x0,y0,x1-x0,h)
      const rows=[];let who=null,y=4;const put=(n,f,hh)=>{if(n!==who){if(who!==null)y+=3;rows.push([y,0,n]);y+=15;who=n}rows.push([y,f,n]);y+=hh}
      for(const [n,t] of w.talks[which])put(n,{t:fold(t,width)},LINE);for(const o of mine){if(o.p>=0)put(1,{p:o.p},heightOf(o.p,104)+7);else{const l=fold(o.t,width);put(1,{t:l},LINE*l.length)}}
      tall=Math.max(0,y+4-h);off=Math.max(0,Math.min(tall,off));const up=tall-off
      g.save();g.beginPath();g.rect(x0,y0,x1-x0,h);g.clip();for(const [ry,f,n] of rows){const Y=y0+ry-up;if(Y>B+130||Y<y0-190)continue;if(!f){ink(w.says.replace('{}',n?w.me:w.names[1]),14,Y+7,'#50505c')}else if(f.t)f.t.forEach((l,i)=>write(l,24,Y+7+i*LINE,n?'#0c2890':'#5a20b0'));else{const hh=heightOf(f.p,104);g.fillStyle='#8c9cd0';g.fillRect(23,Y,106,hh+2);shot(f.p,24,Y+1,104)}}g.restore()
      // the bar beside it
      g.fillStyle='#e8eefc';g.fillRect(R-15,120,13,B-136);const span=B-136,size=Math.max(24,span*h/(h+tall)),at=120+(span-size)*(tall?up/tall:1);g.fillStyle='#c8d6f8';g.strokeStyle='#8ca2de';g.lineWidth=1;g.beginPath();g.roundRect(R-14.5,at+.5,12,size-1,2);g.fill();g.stroke()
      // what is being written
      {const l=fold(field_(),R-56-20),shown=l.slice(-3),end=l.at(-1);g.fillStyle='#fff';g.fillRect(10,B+26,R-68,H-36-B-26);shown.forEach((q,i)=>write(q,14,B+35+i*LINE,'#14143c'));if(playing&&Math.floor(time*1.8)%2===0){const e=end.at(-1),x=14+(e?e[1]+wide(e[0]):0);g.fillStyle='#14143c';g.fillRect(x+.5,B+28+(shown.length-1)*LINE,1,13)}}
      if(playing&&board){const Q=keys();g.fillStyle='#dbe4fa';g.fillRect(9,Q.top-4,R-11,B-Q.top+3);g.fillStyle='#7890d6';g.fillRect(9,Q.top-5,R-11,1);g.textAlign='center';Q.forEach((r,j)=>r.forEach((q,i)=>{const me=!shelf&&cur[0]===j&&cur[1]===i;g.fillStyle=me?'#ffb020':q.act?'#c3d1f4':'#ffffff';g.strokeStyle=me?'#a85c00':'#8ca2de';g.lineWidth=1;g.beginPath();g.roundRect(q.x+1,q.y+1,q.w-2,q.h-2,2.5);g.fill();g.stroke();ink(q.t,q.x+q.w/2,q.y+q.h/2+.5,'#0c0c34')}));g.textAlign='left'}
      if(shelf){const b=shelf==='face'?box:tray;g.fillStyle='rgba(20,30,80,.25)';g.fillRect(b.x+3,b.y+3,b.w,b.h);g.fillStyle='#f4f7ff';g.strokeStyle='#5a78c8';g.fillRect(b.x,b.y,b.w,b.h);g.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1)
        if(shelf==='face')for(let i=0;i<FACES;i++)smile(g,i,b.x+4+(i%4+.5)*cell,b.y+4+(Math.floor(i/4)+.5)*cell);else for(let i=0;i<6;i++){const X=b.x+7+(i%3)*66,Y=b.y+6+Math.floor(i/3)*70,hh=heightOf(i,60),s=Math.min(1,62/hh);g.fillStyle='#dfe7fb';g.fillRect(X,Y,62,64);shot(i,X+31-30*s,Y+32-hh*s/2,60*s)}
        if(board){g.strokeStyle='#ff9a00';g.lineWidth=2;if(shelf==='face')g.strokeRect(b.x+5+spot%4*cell,b.y+5+Math.floor(spot/4)*cell,cell-2,cell-2);else g.strokeRect(b.x+6+spot%3*66,b.y+5+Math.floor(spot/3)*70,64,66)}}
      map.needsUpdate=true}
    const field_=()=>open?.n===n?field.value:''
    const save=()=>{mine=mine.slice(-KEEP);try{localStorage[store]=JSON.stringify(mine)}catch{}off=0;dirty=true}
    const game={get state(){return {board,cur:[...cur],leaf,keys:board?keys().map(r=>r.map(q=>q.t)):null,mine:mine.map(o=>({...o})),shelf,text:field_(),tall,off}},spots:{face:[30/W,(B+16)/H],pic:[0,(B+16)/H],send:[(R-30)/W,(B+51)/H],W,H,R,B,box,tray,cell},
      take(){open={n,game,stand:s};field.value='';off=0;shelf=null;board=false;dirty=true;field.focus({preventScroll:true})},leave(){board=false;shelf=null;dirty=true;if(open?.n===n)open=null;field.value='';field.blur()},
      // B closes what is open before it leaves
      back(){if(!shelf)return false;shelf=null;dirty=true;return true},
      pad(p){dirty=true;if(!board){board=true;cur=[1,4];if(!p.a)return null}
        if(shelf){const n=shelf==='face'?4:3,m=shelf==='face'?FACES:PICS.length;for(const [x,y] of p.steps){const c=spot%n+x,r=Math.floor(spot/n)+y;if(c>=0&&c<n&&r>=0&&r*n+c<m)spot=r*n+c}
          if(p.a){const k=shelf;shelf=null;if(k==='face')type(String.fromCodePoint(CODE+spot));else{mine.push({p:spot});save();return 'piece'}return 'key'}return null}
        const Q=keys();for(const [x,y] of p.steps){const q=Q[cur[0]][cur[1]];if(x)cur=[cur[0],(cur[1]+x+Q[cur[0]].length)%Q[cur[0]].length];else{const j=(cur[0]+y+Q.length)%Q.length,m=q.x+q.w/2;cur=[j,Q[j].reduce((b,k,i)=>Math.abs(k.x+k.w/2-m)<Math.abs(Q[j][b].x+Q[j][b].w/2-m)?i:b,0)]}}
        if(p.hit(4)||p.hit(5)){leaf+=p.hit(5)?1:(BOARD[language]||BOARD['zh-Hant']).length-1;const N=keys();cur=[Math.min(cur[0],N.length-1),0];return 'key'}
        if(p.stick&&Math.abs(p.stick[1])>.4&&p.on(6))off-=p.stick[1]*260*p.dt
        if(p.x){rub();return 'key'}if(p.y){type(' ');return 'key'}if(p.hit(7))return game.send();return p.a?press(Q[cur[0]][cur[1]]):null},
      key(){return null},act:{s(){},t(){}},scroll(v){off-=v;dirty=true},
      send(){const t=field.value.trim();if(!t)return null;mine.push({t});field.value='';shelf=null;save();return 'piece'},
      // a tap somewhere on the window, 0 to 1 both ways
      tap(u,v){const x=u*W,y=v*H,inn=b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h;dirty=true;field.focus({preventScroll:true})
        if(board&&!shelf&&x<R&&y<B&&y>keys().top){const Q=keys();for(let j=0;j<Q.length;j++)for(let i=0;i<Q[j].length;i++)if(inn(Q[j][i])){cur=[j,i];return press(Q[j][i])}}
        if(shelf==='face'&&inn(box)){const i=Math.floor((x-box.x-4)/cell)+4*Math.floor((y-box.y-4)/cell);if(i>=0&&i<FACES&&field.value.length<LONG){const a=field.selectionStart??field.value.length;field.setRangeText(String.fromCodePoint(CODE+i),a,field.selectionEnd??a,'end')}shelf=null;return 'key'}
        if(shelf==='pic'&&inn(tray)){const i=Math.floor((x-tray.x-7)/66)+3*Math.floor((y-tray.y-6)/70);shelf=null;if(i>=0&&i<PICS.length){mine.push({p:i});save();return 'piece'}return 'key'}
        if(y>B+6&&y<B+25&&x<R){font();const first=14+14+g.measureText(word().form[0]).width+5,name=x<first?'face':x<first+16+g.measureText(word().form[1]).width+8?'pic':null;shelf=shelf===name?null:name;return 'key'}
        shelf=null;if(x>R-56&&x<R&&y>B+34&&y<H-32)return game.send()||'key';return null},
      tick(){return null}}
    const s=stand(m,game,say,{size:[q.W,q.H],bring:true,tip:['點輸入框打字，點視窗外離開','打字後按 Enter 傳送，右鍵離開']})
    return Object.assign(s,{page:n,next:0,frame(time,cam,transit){
      const here=q.down===0&&!q.far===false&&q.k_!==false&&moving.some(w=>w===q)&&(q.k||q.away);if(!s.on&&!s.busy){m.position.set(q.at[0]-q.side*.006,q.at[1]+(q.sway||0),q.at[2])}
      if(!!here!==m.visible){m.visible=d.visible=!!here;q.away=!!here;dirty=true}if(!here&&s.on)s.leave();d.position.set(q.side*(Math.abs(q.at[0])+q.side*0+.17),q.at[1]-.05,q.at[2]-.05);s.tick(time,cam,transit)
      const key=language+field_()+(s.on?Math.floor(time*1.8)%2:'');if(m.visible&&(dirty||key!==drawn)){dirty=false;drawn=key;paint(s.on,time)}}})})
  return {all,pick(ray){let best=null,d=3.8;for(const s of all){if(!s.m.visible)continue;const h=ray.intersectObject(s.m)[0];if(h&&h.distance<d){best=s;d=h.distance}}return best},tick(time,cam,transit){for(const s of all)s.frame(time,cam,transit)},dispose(){field.remove();open=null}}
}
