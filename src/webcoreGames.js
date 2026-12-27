import {AT,INSIDE,desk,stamp,digits,deal as deal52} from './webcorePixel.js'

// Games that came with the machine, each in its own old window. Alone they play by themselves (webcoreArcade.js).
// framed(): the window round a game; what is inside only knows its own corner.
export function framed(name,game){
  const [ox,oy,iw,ih]=INSIDE[name],[,,w,h]=AT[name],inner=f=>f&&((x,y,...r)=>f(x-ox,y-oy,...r))
  let kept=false
  return Object.assign(Object.create(game),{w,h,tap:inner(game.tap),grab:inner(game.grab),drag:inner(game.drag),drop:inner(game.drop),
    draw(g,time,playing){const keep=game.keeps?.(playing);if(!keep||!kept)stamp(g,name,0,0);kept=keep;g.save();g.beginPath();g.rect(ox,oy,iw,ih);g.clip();g.translate(ox,oy);game.draw(g,time,playing);g.restore()}})
}

// ---- patience: seven piles, four homes, one card at a time
export function patience(){
  const [,,w,h]=INSIDE['g-cards'],CW=28,CH=38,GX=4,X=i=>5+i*(CW+GX),TOP=5,Y0=50,OPEN=11,SHUT=4
  let gone=0,out=null,again=null;let stock,waste,home,pile,held=null,won=false,then=0,dance=null,then2=0,over=false
  const suit=c=>c.id/13|0,rank=c=>c.id%13,red=c=>suit(c)%2===0
  // It is dealt as it stands shortly before the end: everything up to the jack is home. The rest hangs in good order from four kings,
  // and two of the queens have gone back into the stock. The lowest card left can always be got at, so nobody can be stuck
  const deal=()=>{again?.();const c=id=>({id,up:true}),flip=()=>Math.random()<.5?[0,1]:[1,0],hue=Math.random()<.5?0:1;home=[0,1,2,3].map(s=>Array.from({length:11},(_,r)=>c(s*13+r)));pile=Array.from({length:7},()=>[])
    for(let r=12;r>10;r--){const pick=[flip(),flip()],used=[0,0];for(let i=0;i<4;i++){const t=(i+r+hue)%2;pile[i].push(c((t+2*pick[t][used[t]++])*13+r))}}
    stock=[];for(const i of flip()){const q=pile[i*2+(Math.random()<.5?0:1)].pop();q.up=false;stock.splice(Math.floor(Math.random()*(stock.length+1)),0,q)}
    waste=[];held=null;won=false;gone=0;dance=null;over=true}
  const ys=p=>{const step=Math.min(OPEN,p.length>1?(h-Y0-CH-3-p.filter(c=>!c.up).length*SHUT)/Math.max(1,p.filter(c=>c.up).length-1):OPEN);let y=Y0;return p.map(c=>{const v=y;y+=c.up?step:SHUT;return v})}
  const fits=(c,to,n=1)=>{if(to[0]==='h'){const q=home[to[1]];return n===1&&(q.length?suit(q[0])===suit(c)&&rank(q.at(-1))===rank(c)-1:rank(c)===0)}const q=pile[to[1]];return q.length?q.at(-1).up&&red(q.at(-1))!==red(c)&&rank(q.at(-1))===rank(c)+1:rank(c)===12}
  const from=s=>s[0]==='w'?waste:s[0]==='h'?home[s[1]]:pile[s[1]]
  function move(cards,s,to){const q=to[0]==='h'?home[to[1]]:pile[to[1]];q.push(...cards);const p=from(s);if(s[0]==='p'&&p.length&&!p.at(-1).up)p.at(-1).up=true;if(home.every(q=>q.length===13)){won=true;dance=null;gone=0;out?.();return 'whole'}return 'piece'}
  const next=()=>{if(stock.length){const c=stock.pop();c.up=true;waste.push(c)}else{stock=waste.reverse();for(const c of stock)c.up=false;waste=[]}return 'key'}
  // what lies under a finger: [where, index]
  function under(x,y){
    if(y<TOP+CH+3){const i=Math.floor((x-3)/(CW+GX));if(i===0)return ['s'];if(i===1)return waste.length?['w',0,waste.length-1]:null;return i>=3&&i<7&&home[i-3].length?['h',i-3,home[i-3].length-1]:null}
    const i=Math.floor((x-3)/(CW+GX));if(i<0||i>6)return null;const p=pile[i],v=ys(p);for(let k=p.length-1;k>=0;k--)if(y>=v[k]&&y<v[k]+CH)return p[k].up?['p',i,k]:null;return null
  }
  const best=(cards,s)=>{const c=cards[0];if(s[0]!=='h')for(let i=0;i<4;i++)if(fits(c,['h',i],cards.length))return ['h',i];for(let k=1;k<=7;k++){const i=((s[0]==='p'?s[1]:-1)+k+7)%7;if(s[0]==='p'&&i===s[1])continue;if(rank(c)===12&&s[0]==='p'&&s[2]===0)continue;if(fits(c,['p',i]))return ['p',i]}return null}
  deal()
  const lay=(g,i,x,y)=>deal52(g,i,x,y,CW,CH)
  // by itself: a finished game, and the cards leap off the piles and leave themselves behind on the way
  function leap(g,time){
    if(!dance){dance={n:0,c:null};g.fillStyle='#007a3a';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)lay(g,i*13+12,X(i+3),TOP)}
    for(let k=0;k<3;k++){let c=dance.c;if(!c){if(dance.n>=52){if(!dance.rest)dance.rest=time;if(time-dance.rest>2.5){dance=null;leaping=false}return}const s=dance.n%4,r=12-(dance.n>>2);c=dance.c={id:s*13+r,x:X(s+3),y:TOP,vx:(Math.random()<.72?-1:1)*(1.1+Math.random()*2.4),vy:-Math.random()*2.2};if(r)lay(g,s*13+r-1,X(s+3),TOP);dance.n++}
      c.x+=c.vx;c.y+=c.vy;c.vy+=.34;if(c.y>h-CH){c.y=h-CH;c.vy*=-.80}lay(g,c.id,c.x,c.y);if(c.x<-CW||c.x>w)dance.c=null}
  }
  let leaping=false,last=null,home7=0
  return {hop:[32,11],first:[22,118],set out(f){out=f},set again(f){again=f},left(n){gone=n},slot:i=>X(i+3),top:TOP,get brisk(){return leaping||won},keeps:p=>!p&&leaping||won,leap(){if(leaping)return false;leaping=true;dance=null;return true},tip:['點牌會自己找位置，也可以拖，點外面離開','點牌會自己找位置，也可以拖，Esc 離開'],get state(){return {stock,waste,home,pile,won}},
    // nothing has moved: the picture may stay as it is
    get sharp(){return 4},same(playing){const n=!playing&&leaping||won?null:[stock.length,...[waste,...home,...pile].map(p=>p.map(c=>c.up?c.id:'-').join()),held&&[held.x,held.y]].join('|'),k=n!==null&&n===last;last=n;return k},
    start(){if(held){from(held.s).push(...held.cards);held=null}leaping=false;dance=null;if(won||!over)deal()},
    // once every card lies open the rest is only work: they go home by themselves, the lowest first
    tick(time,playing){if(!playing||won||held||stock.length||waste.length||time<home7||pile.some(p=>p.some(c=>!c.up)))return
      let from7=-1,to7=-1;for(let i=0;i<7;i++){const c=pile[i].at(-1);if(!c||from7>=0&&rank(c)>=rank(pile[from7].at(-1)))continue;for(let j=0;j<4;j++)if(fits(c,['h',j])){from7=i;to7=j;break}}
      if(from7<0)return;home7=time+.085;return move([pile[from7].pop()],['p',from7],['h',to7])},
    key(c){if(c==='Space'){return !!next()}if(c==='Enter'){deal();return true}return c.startsWith('Arrow')},
    grab(x,y){if(won)return;const s=under(x,y);if(!s||s[0]==='s')return;const p=from(s),v=s[0]==='p'?ys(p)[s[2]]:TOP,u=s[0]==='p'?X(s[1]):s[0]==='w'?X(1):X(3+s[1]);held={s,x,y,dx:x-u,dy:y-v,cards:p.splice(s[2])}},
    drag(x,y){if(held){held.x=x;held.y=y}},
    drop(x,y){if(!held)return;const q=held;held=null;const mx=x-q.dx+CW/2,my=y-q.dy+CH/2,i=Math.floor((mx-3)/(CW+GX));let to=null;if(my<Y0-2&&i>=3&&i<7)to=['h',i-3];else if(i>=0&&i<7)to=['p',i];if(to&&!(to[0]===q.s[0]&&to[1]===q.s[1])&&fits(q.cards[0],to,q.cards.length))return move(q.cards,q.s,to);from(q.s).push(...q.cards)},
    tap(x,y){if(held){from(held.s).push(...held.cards);held=null}if(won){deal();return 'key'}const s=under(x,y);if(!s)return;if(s[0]==='s')return next();if(s[0]==='h')return 'key';const p=from(s),cards=p.slice(s[2]),to=best(cards,s);if(!to)return 'key';p.splice(s[2]);return move(cards,s,to)},
    draw(g,time,playing){
      if(won&&out){g.fillStyle='#007a3a';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){const n=13-Math.floor((gone+3-i)/4);g.fillStyle='#00602c';g.fillRect(X(i+3),TOP,CW,CH);g.fillStyle='#007a3a';g.fillRect(X(i+3)+1,TOP+1,CW-2,CH-2);if(n>0)lay(g,i*13+n-1,X(i+3),TOP)}return}
      if(!playing&&leaping||won){if(playing!==then2){dance=null;then2=playing}leap(g,time);return}then2=playing
      g.fillStyle='#007a3a';g.fillRect(0,0,w,h);const slot=(x,y)=>{g.fillStyle='#00602c';g.fillRect(x,y,CW,CH);g.fillStyle='#007a3a';g.fillRect(x+1,y+1,CW-2,CH-2)}
      slot(X(0),TOP);if(stock.length)for(let i=0;i<Math.min(3,1+stock.length/9);i++)lay(g,52,X(0)+i,TOP-i);if(waste.length)lay(g,waste.at(-1).id,X(1),TOP)
      for(let i=0;i<4;i++){slot(X(i+3),TOP);if(home[i].length)lay(g,home[i].at(-1).id,X(i+3),TOP)}
      pile.forEach((p,i)=>{if(!p.length)slot(X(i),Y0);const v=ys(p);p.forEach((c,k)=>lay(g,c.up?c.id:52,X(i),v[k]))})
      if(held)held.cards.forEach((c,k)=>lay(g,c.id,held.x-held.dx,held.y-held.dy+k*OPEN))
    }}
}

// round and three-cornered things in whole pixels
const disc=(F,x,y,r,c)=>{x=Math.round(x);y=Math.round(y);for(let j=-Math.ceil(r);j<=r;j++){const q=r*r-j*j;if(q<0)continue;const k=Math.floor(Math.sqrt(q)+.35);F(c,x-k,y+j,k*2+1,1)}}
const tri=(F,p,q,r,c)=>{for(let y=p[1];y<=r[1];y++){const at=(a,b)=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),e=[at(p,r),y<=q[1]?at(p,q):at(q,r)].sort((a,b)=>a-b);F(c,Math.round(e[0]),y,Math.max(1,Math.round(e[1]-e[0])),1)}}
// ---- pinball: a night over the clouds, three bumpers, three balls. The table is a picture (tools/webcore-pinball.py)
export function pinball(){
  const [,,w,h]=INSIDE['g-pinball'],R=3,LX=119,wall=[],dt=1/300;let b,score=0,best=0,left=3,flip=[0,0],hold=[0,0],lit=[0,0,0],glow=[0,0,0,0,0],gate=true,now=0,last=0,over=false,shake=0,said=null,drained=0
  try{best=Number(localStorage['dream-pinball'])||0}catch{}
  const seg=(a,b,c,d,o={})=>wall.push({a:[a,b],b:[c,d],e:.45,...o})
  {const cx=65,cy=66,r=62,n=22;for(let i=0;i<n;i++){const p=Math.PI+i/n*Math.PI,q=Math.PI+(i+1)/n*Math.PI;seg(cx+r*Math.cos(p),cy+r*Math.sin(p),cx+r*Math.cos(q),cy+r*Math.sin(q),{e:.3})}}
  seg(3,66,3,148);seg(3,148,37,173);seg(LX-3,148,82,173);seg(LX-3,72,LX-3,198);seg(127,66,127,198);seg(LX-3,195,127,195,{e:.1})
  seg(41,8,37,21,{e:.55}) // turns the ball into the middle
  seg(LX-3,72,125,50,{gate:true}) // shuts behind the ball
  for(const [a,b,c,d] of [[14,122,14,140],[14,140,30,152],[105,122,105,140],[105,140,89,152]])seg(a,b,c,d,{e:.3})
  seg(14,122,30,152,{kick:3});seg(105,122,89,152,{kick:4})
  for(let i=0;i<3;i++)seg(3,78+i*14,3,88+i*14,{target:i})
  const bump=[[42,58,9],[80,54,9],[62,84,9]],PIV=[[38,174],[81,174]],LEN=17,angle=i=>{const down=.52,up=-.50,a=down+(up-down)*flip[i];return i?Math.PI-a:a},tipOf=i=>[PIV[i][0]+LEN*Math.cos(angle(i)),PIV[i][1]+LEN*Math.sin(angle(i))]
  const serve=()=>{b={x:121.5,y:186,vx:0,vy:0};gate=false},launch=(k=1)=>{if(b&&b.x>LX-3&&b.y>150&&Math.abs(b.vy)<30){b.vy=-(236+62*Math.random())*k;return 'piece'}}
  const reset=()=>{score=0;left=3;lit=[0,0,0];over=false;serve()}
  const add=n=>{score+=n;if(score>best){best=score;try{localStorage['dream-pinball']=best}catch{}}}
  function against(p,q,e,o,spin=0,piv){
    const ex=q[0]-p[0],ey=q[1]-p[1],t=Math.max(0,Math.min(1,((b.x-p[0])*ex+(b.y-p[1])*ey)/(ex*ex+ey*ey))),px=p[0]+ex*t,py=p[1]+ey*t;let nx=b.x-px,ny=b.y-py;const d=Math.hypot(nx,ny),rr=R+(piv?1.6:0);if(d>=rr||d<1e-6)return false
    nx/=d;ny/=d;b.x=px+nx*rr;b.y=py+ny*rr;let sx=0,sy=0;if(spin){sx=-(py-piv[1])*spin;sy=(px-piv[0])*spin}const v=(b.vx-sx)*nx+(b.vy-sy)*ny;if(v<0){b.vx-=(1+e)*v*nx;b.vy-=(1+e)*v*ny}
    if(o?.kick&&v<-12){b.vx+=nx*120;b.vy+=ny*120;glow[o.kick]=now;add(25);said='piece'}
    if(o?.target!==undefined&&!lit[o.target]){lit[o.target]=1;add(200);said='key';if(lit.every(Boolean)){add(1500);lit=[0,0,0];said='whole'}}return true
  }
  function step(){
    for(const i of [0,1]){const want=hold[i]>now?1:0,old=angle(i);flip[i]=Math.max(0,Math.min(1,flip[i]+(want?1:-1)*dt*(want?17:9)));const spin=(angle(i)-old)/dt;against(PIV[i],tipOf(i),.25,null,spin||1e-9,PIV[i])}
    b.vy+=150*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;const s=Math.hypot(b.vx,b.vy);if(s>330){b.vx*=330/s;b.vy*=330/s}
    if(!gate&&b.x<LX-8&&b.y<80)gate=true
    for(const o of wall)if(!o.gate||gate)against(o.a,o.b,o.e,o)
    bump.forEach(([x,y,r],i)=>{let nx=b.x-x,ny=b.y-y;const d=Math.hypot(nx,ny);if(d<r+R){nx/=d;ny/=d;b.x=x+nx*(r+R);b.y=y+ny*(r+R);const v=b.vx*nx+b.vy*ny;b.vx+=(Math.max(0,-v)*1.1+105)*nx;b.vy+=(Math.max(0,-v)*1.1+105)*ny;glow[i]=now;add(100);said='key'}})
  }
  serve()
  return {brisk:true,tip:['點左右兩邊打擊板，點外面離開','左右方向鍵打擊板，空白鍵發球，Esc 離開'],get state(){return {b,score,left,over,flip}},
    start(){reset()},bat(i,on){hold[i]=on?1e9:0},fire(){if(over){reset();return 'key'}return launch()},
    tick(time,playing){
      const gone=Math.min(.05,Math.max(0,time-last));last=time;now=time;said=null;if(over){if(!playing&&time-drained>3)reset();return}
      if(!playing){if(b.x>LX-3&&b.y>180&&Math.abs(b.vy)<4&&Math.random()<.02)launch();for(const i of [0,1])if(b.y>158&&b.y<176&&b.vy>0&&(i?b.x>58&&b.x<84:b.x>34&&b.x<62)&&Math.random()<.5)hold[i]=time+.14}
      for(let t=gone;t>0;t-=dt){step();if(b.y>h+6){left--;if(left>0)serve();else{over=true;drained=time;said='tune'}break}}
      return playing?said:undefined
    },
    key(c){if(over&&(c==='Space'||c==='Enter')){reset();return true}if(c==='ArrowLeft'||c==='KeyZ'||c==='KeyA'){hold[0]=now+.17;return true}if(c==='ArrowRight'||c==='Slash'||c==='KeyD'){hold[1]=now+.17;return true}if(c==='Space'||c==='ArrowDown'||c==='Enter'||c==='ArrowUp'){launch();return true}},
    // both hands: the side one touches. A finger that stays keeps the bat up
    grab(x){if(over){reset();return}if(b.x>LX-3&&b.y>150){launch();return}hold[x<62?0:1]=now+1.2},drag(){},drop(){hold=hold.map(v=>Math.min(v,now+.03))},tap(){hold=hold.map(v=>Math.min(v,now+.09))},
    draw(g,time,playing){
      const F=(c,x,y,a,q)=>{g.fillStyle=c;g.fillRect(x,y,a,q)}
const near=k=>time-glow[k]<.13,spot=(rows,x,y,pal)=>rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(pal[r[i]])F(pal[r[i]],x+i,y+j,1,1)});g.imageSmoothingEnabled=false;g.drawImage(desk.table,0,0)
      // lamps that run: round the violet, and in the lanes
      for(let i=0;i<12;i++)if((i+Math.floor(time*6))%4===0)disc(F,59+17*Math.cos(i*Math.PI/6),116+17*Math.sin(i*Math.PI/6),2,i%2?'#d8ccff':'#ffb0d8');const lane=Math.floor(time*3)%5;[[22,30],[47,16],[66,12],[85,17],[104,27]].forEach(([x,y],i)=>{if(i!==lane)disc(F,x,y,2,'#8a5a2a')})
      for(let i=0;i<3;i++){const y=78+i*14;F('#1a0820',3,y-1,7,12);F(lit[i]?'#ffe87a':'#a83e78',4,y,5,10);F(lit[i]?'#ffffff':'#e87ab0',4,y,5,1);F(lit[i]?'#e8a030':'#5a1c48',4,y+9,5,1)}
      if(near(3))tri(F,[14,122],[14,140],[30,152],'#ffffff');if(near(4))tri(F,[105,122],[105,140],[89,152],'#ffffff')
      if(gate)for(let i=0;i<=11;i++)F(i%2?'#ffffff':'#ff5a8c',Math.round(LX-3+i*.82),Math.round(72-i*2),2,2)
      bump.forEach(([x,y,r],i)=>{const on=near(i),[a,c,e]=[['#a81c58','#f0407c','#ff9ac0'],['#1c5aa8','#38a0f0','#a8dcff'],['#1c8a58','#40d890','#b8ffd8']][i];disc(F,x+2,y+3,r+1,'#0c0626');disc(F,x,y,r+1,'#0c0626');disc(F,x,y,r,on?'#ffffff':'#d8dcf0');disc(F,x+1,y+1,r-1,on?'#ffe87a':'#8a90b8');disc(F,x,y,r-2,on?'#ffd040':a);disc(F,x-.6,y-.6,r-3.2,on?'#fff4b0':c);F(on?'#ffffff':e,x-4,y-4,3,1);F(on?'#ffffff':e,x-5,y-3,1,2)
        spot(['.o.o.','ooooo','.oyo.','ooooo','..o..'],x-2,y-2,{o:on?'#ff6aa0':'#ffffff',y:'#ffb020'})})
      for(const i of [0,1]){const p=PIV[i],t=tipOf(i);for(const [c,r0,r1,d] of [['#0c0626',4.6,3.2,1],['#0c0626',4.4,3,0],['#e8508c',3.4,2,0],['#ffd0e4',1.4,.8,-1]])for(let k=0;k<=14;k++){const u=k/14;disc(F,p[0]+(t[0]-p[0])*u,p[1]+(t[1]-p[1])*u+d,r0+(r1-r0)*u,c)}disc(F,p[0],p[1],1.6,'#ffffff')}
      if(!over){disc(F,b.x+1,b.y+2,R,'#0c0626');disc(F,b.x,b.y,R+.6,'#2a2c48');disc(F,b.x,b.y,R-.2,'#aab0d0');disc(F,b.x-.6,b.y-.6,1.6,'#e8ecff');F('#ffffff',Math.round(b.x)-1,Math.round(b.y)-1,1,1)}
      digits(g,String(best).padStart(6,'0'),140,72,'#7a5ac0',2);digits(g,String(score).padStart(6,'0'),140,83,'#ffc840',2);for(let i=0;i<3;i++){disc(F,147+i*16,105,3.4,'#2a1c50');if(i<left){disc(F,147+i*16,105,3,'#aab0d0');F('#ffffff',145+i*16,103,2,1)}}
      // the train climbs with the score, and somebody sleeps through it
      stamp(g,left%2?'k11':'k10',148,122);for(let i=0;i<10;i++){const on=over?Math.floor(time*4)%2:score>=[100,300,600,1000,1500,2200,3000,4000,5500,7500][i];F('#0c0626',137,188-i*4,53,3);F(on?['#40d890','#38a0f0','#a87aff','#ff5a8c','#ffc840'][i>>1]:'#2a1c50',138,188-i*4,51,2)}
    }}
}
