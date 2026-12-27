import {critter,KINDS,GREY} from './webcoreCritters.js'
import {language} from './language.js'
import WORDS from './webcoreMeadow.json'
import FONT from './webcoreFont.json'

// The cartridge in the handheld: a meadow without an end, and something in the high grass. Made for what such a thing could do in 1998:
// 160 by 144 dots, four greys, squares of 8 dots, letters 16 dots high, two lines of them at a time. Nothing glides, nothing is see-through.
export const W=160,H=144
const KEY='dream-meadow',STEP=16/60,MOST=6
const MOVES={bite:[0,42],kick:[0,48,.92],nap:[0,0,1,'heal'],glare:[0,0,.95,'weak'],peck:[4,42],gust:[4,46,.95],dive:[0,54,.88],tackle:[0,40],vine:[2,46,.95],seed:[2,42],splash:[1,44],sing:[0,0,.62,'sleep'],shock:[3,46,.95],noise:[3,32,1,'weak?'],flash:[3,0,.95,'weak']}
// what hits what: 0 plain, 1 water, 2 plants, 3 current, 4 wind
const CHART={'3>1':2,'3>4':2,'2>1':2,'4>2':2,'3>2':.5,'3>3':.5,'2>2':.5,'1>2':.5,'1>1':.5,'4>3':.5,'2>4':.5}
const art=(rows,c=document.createElement('canvas'))=>{c.width=rows[0].length;c.height=rows.length;const g=c.getContext('2d');rows.forEach((r,y)=>[...r].forEach((v,x)=>{if(v!=='.'){g.fillStyle=GREY[v];g.fillRect(x,y,1,1)}}));return c}
const flip=im=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.scale(-1,1);g.drawImage(im,-im.width,0);return c}
// ---- squares of the meadow
const TILE={
  ground:['00000000','00000100','01000000','00000000','00000000','00010000','00000001','00000000'],
  bare:['00000000','00000000','00000000','00000000','00000000','00000000','00000000','00000000'],
  high:['00030000','30032003','33032033','23313133','21321321','12121213','01210210','00000000'],
  flowerA:['00300300','03133130','00311300','03133130','00300300','00020000','00220200','00020000'],
  flowerB:['00000000','00300300','03133130','00311300','03133130','00320300','00220200','00020000'],
  waterA:['11111111','11001111','10110011','11111111','11111111','11111001','11110110','11111111'],
  waterB:['11111111','11111111','11001111','10110011','11111111','11111111','11111001','11110110']}
const TREE=['....33333333....','..331212121233..','.33101111212133.','.31011112121223.','3101111212121223','3111112121212223','3111121212122223','3121212121222223','3212121212222233','.32121212222233.','.33222222222333.','..3333222233333.','....33322333....','.....312213.....','....33122133....','...3333333333...']
// ---- whoever walks there: cap, satchel, from four sides
const DOWN=['....33333333....','...3222222223...','..321222222223..','..322222222223..','..333333333333..','.33000000000033.','.30003000030003.','..300300003003..','..330000000033..','...3333333333...','..321111111123..','.30311111111303.','.30321111112303.','..333222222333..','...3223..3223...','....33....33....']
const UP=['....33333333....','...3222222223...','..321222222223..','..322222222223..','..322222222223..','.33333333333333.','.32222222222223.','..322222222223..','..332222222233..','...3333333333...','..313222222313..','.30322222222303.','.30332222223303.','..333333333333..','...3223..3223...','....33....33....']
const LEFT=['.....3333333....','....322222223...','...32122222223..','...32222222223..','..333333332223..','.33333300023333.','...30030002223..','...30030000223..','...3000000033...','....33333333....','....31111223....','....310012223...','....310032223...','....333333333...','.....322223.....','.....33333......']
const legs=(rows,a,b,c)=>[...rows.slice(0,13),a,b,c],mirror=r=>r.map(s=>[...s].reverse().join(''))
const SPOT={'0':'01110100011001110101110011000101110','1':'00100011000010000100001000010001110'}
// ---- small figures, 8 dots
const TINY={0:'3E676F7B73633E',1:'0C1C0C0C0C0C3F',2:'3E63030E38607F',3:'3E63031E03633E',4:'0E1E36667F0606',5:'7F607E0303633E',6:'3E607E6363633E',7:'7F63060C181818',8:'3E63633E63633E',9:'3E6363633F033E','/':'03060C18306040','L':'60606060606060'.slice(0,12)+'7F',':':'00181800181800','H':'6363637F636363','P':'7E63637E606060'}
export function meadow(still,say=()=>{}){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingEnabled=false
  const T={};for(const k in TILE)T[k]=art(TILE[k]);T.tree=art(TREE)
  const walkA=['..333222222333..','...3223333333...','....33..........'],step1=legs(DOWN,...walkA),step2=mirror(step1),up1=legs(UP,'..333333333333..','...3223333333...','....33..........'),left1=legs(LEFT,'....333333333...','...32233223.....','...333..333.....')
  const MAN={down:[art(DOWN),art(step1),art(DOWN),art(step2)],up:[art(UP),art(up1),art(UP),art(mirror(up1))],left:[art(LEFT),art(left1),art(LEFT),art(left1)]};MAN.right=MAN.left.map(flip)
  // ---- letters
  const glyphs=new Map(),glyph=(ch,ink)=>{const k=ch+ink;if(glyphs.has(k))return glyphs.get(k);const h=FONT[ch]||FONT['?'],wide=h.length===64?16:8,im=document.createElement('canvas');im.width=wide;im.height=16;const q=im.getContext('2d');q.fillStyle=GREY[ink];for(let y=0;y<16;y++){const n=parseInt(h.slice(y*wide/4,(y+1)*wide/4),16);for(let x=0;x<wide;x++)if(n>>(wide-1-x)&1)q.fillRect(x,y,1,1)}glyphs.set(k,im);return im}
  const wide=ch=>(FONT[ch]||'').length===64?16:8,long=s=>[...s].reduce((n,ch)=>n+wide(ch),0)
  const write=(s,x,y,ink=3)=>{for(const ch of s){const im=glyph(ch,ink);g.drawImage(im,x,y);x+=im.width}return x}
  const tiny=(s,x,y)=>{g.fillStyle=GREY[3];for(const ch of String(s)){const h=TINY[ch];if(h)for(let j=0;j<7;j++){const n=parseInt(h.slice(j*2,j*2+2),16);for(let i=0;i<8;i++)if(n>>(7-i)&1)g.fillRect(x+i,y+j,1,1)}x+=8}return x}
  // two lines at the most at one time; more is shown after that
  const pages=(s,room=144)=>{const lines=[''];let x=0;const parts=language==='en'?s.split(/(?<= )/):[...s];for(const p of parts){const l=long(p.trimEnd());if(x+l>room&&x){lines.push('');x=0}lines[lines.length-1]+=p;x+=long(p)}
    for(let i=1;i<lines.length;i++)if(/^[！？。，…]/.test(lines[i])){const l=[...lines[i-1]];lines[i]=l.pop()+lines[i];lines[i-1]=l.join('')}const out=[];for(let i=0;i<lines.length;i+=2)out.push(lines.slice(i,i+2));return out}
  const word=()=>WORDS[language]||WORDS['zh-Hant'],tell=(k,...a)=>a.reduce((s,v,i)=>s.replaceAll('{'+i+'}',v),word()[k]),name=k=>word().names[k]
  // ---- who is who
  const full=p=>Math.floor(KINDS[p.k].hp*2*p.L/100)+p.L+10,stat=(p,s)=>Math.floor(KINDS[p.k][s]*2*p.L/100)+5,make=(k,L)=>{const p={k,L,xp:L**3};p.hp=full(p);return p}
  let me={party:[make('hare',5)],x:0,y:0,seen:0};try{const s=JSON.parse(localStorage[KEY]||'null');if(s?.party?.length&&s.party.every(p=>KINDS[p.k]&&p.L>0&&p.L<100&&p.hp>=0&&p.xp>=0)&&Number.isInteger(s.x)&&Number.isInteger(s.y))me=s}catch{}
  const keep=()=>{try{localStorage[KEY]=JSON.stringify(me)}catch{}}
  // ---- the land: the same place looks the same every time one comes by, and there is always more
  const hash=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296},soft=t=>t*t*(3-2*t)
  const noise=(x,y,size,s)=>{x/=size;y/=size;const X=Math.floor(x),Y=Math.floor(y),u=soft(x-X),v=soft(y-Y),m=(a,b,t)=>a+(b-a)*t;return m(m(hash(X,Y,s),hash(X+1,Y,s),u),m(hash(X,Y+1,s),hash(X+1,Y+1,s),u),v)}
  const land=(x,y)=>{const near=Math.max(Math.abs(x),Math.abs(y));if(near>2){if(noise(x,y,9,3)>.76)return 'water';if(noise(x,y,6,5)>.72||hash(x,y,11)>.984)return 'tree'}if(noise(x,y,5,7)>.50&&near>1)return 'high';if(hash(x,y,2)>.90)return 'flower';return noise(x,y,4,9)>.55?'ground':'bare'}
  const open=(x,y)=>!['tree','water'].includes(land(x,y))
  if(!open(me.x,me.y)){me.x=me.y=0}
  let mode='walk',face='down',way=null,done=0,turn=0,quiet=0,time=0,on=false,held=[],bump=0,wipe=null
  const DIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
  // ---- a fight is a list of things that happen one after another
  let f=null,play=null,wait=0,box=null,menu=null,said=null
  const lead=()=>me.party.find(p=>p.hp>0)
  function* speak(s){for(const p of pages(s)){box={lines:p,n:0,of:p.join('').length,t:0};while(box.n<box.of){box.n=Math.min(box.of,box.n+(said==='a'||hold('a')?3:1));said=null;yield .028}let t=0;while(t<.95&&said!=='a'){t+=.03;yield .03}said=null}}
  const hold=k=>held.includes(k)
  function* choose(m){menu={at:0,...m};said=null;while(true){yield .016;const k=said;said=null;if(!k)continue;const n=menu.items.length,cols=menu.cols||1;let a=menu.at;if(k==='a'){say('key');const r=menu.at;menu=null;return r}if(k==='b'&&menu.back!=null){if(menu.back==='last'){menu.at=n-1;continue}say('key');menu=null;return menu_none}if(k==='left'&&cols>1&&a%cols)a--;else if(k==='right'&&cols>1&&a%cols<cols-1&&a+1<n)a++;else if(k==='up'&&a-cols>=0)a-=cols;else if(k==='down'&&a+cols<n)a+=cols;if(a!==menu.at){menu.at=a;say('key')}}}
  const menu_none=-1
  const who=p=>p===f.foe?tell('foe',name(p.k)):name(p.k)
  function* drain(p,to){to=Math.max(0,Math.min(full(p),to));const d=Math.sign(to-p.hp),n=Math.max(1,Math.round(full(p)/48));while(p.hp!==to){p.hp=d>0?Math.min(to,p.hp+n):Math.max(to,p.hp-n);yield .035}}
  function* act(a,b,m){const [type,pow,sure=1,what]=MOVES[m],A=a===f.foe?f.fs:f.ms,B=b===f.foe?f.fs:f.ms
    if(A.sleep>0){A.sleep--;if(A.sleep){yield*speak(tell('sleeps',who(a)));return}yield*speak(tell('wakes',who(a)))}
    yield*speak(tell('used',who(a),word().moves[m]));A.lunge=1;yield .07;A.lunge=0
    if(what!=='heal'&&Math.random()>sure){yield .2;yield*speak(tell('miss'));return}
    if(what==='heal'){f.fx={who:a,type:9,t:time};yield .6;f.fx=null;yield*drain(a,a.hp+Math.ceil(full(a)/2));A.sleep=2;yield*speak(tell('heal',who(a)));return}
    f.fx={who:b,type,t:time};yield .55;f.fx=null
    if(pow){const e=CHART[type+'>'+KINDS[b.k].type]||1,own=KINDS[a.k].type===type?1.3:1,hit=Math.max(1,Math.floor(((2*a.L/5+2)*pow*stat(a,'atk')*A.might/stat(b,'def')/50+2)*e*own*(.85+Math.random()*.15)));say('pop');if(!still){for(let i=0;i<6;i++){B.gone=i%2===0;yield .075}B.gone=false}else yield .3
      yield*drain(b,b.hp-hit);if(e>1)yield*speak(tell('good'));else if(e<1)yield*speak(tell('bad'));if(what==='weak?'&&b.hp&&Math.random()<.3){B.might=Math.max(.5,B.might*.8);yield*speak(tell('weak',who(b)))}}
    else if(what==='weak'){B.might=Math.max(.5,B.might*.75);yield*speak(tell('weak',who(b)))}
    else if(what==='sleep'){if(!B.sleep)B.sleep=2+Math.floor(Math.random()*2);yield*speak(tell('asleep',who(b)))}}
  function* fall(p){const s=p===f.foe?f.fs:f.ms;for(let i=1;i<=8;i++){s.down=i/8;yield .04}yield*speak(tell('faint',who(p)))}
  const fresh=()=>({might:1,sleep:0,lunge:0,gone:false,down:0,x:0,dark:false})
  function* send(p){f.me=p;f.ms=fresh();f.ms.down=1;yield*speak(tell('go',name(p.k)));f.puff=time;yield .22;f.ms.down=0;f.puff=-9;say('pop');f.mine=true;yield .2}
  function* pick(must){while(true){const i=yield*choose({kind:'party',items:me.party,back:must?null:1});if(i<0)return null;const p=me.party[i];if(p.hp>0&&p!==f.me)return p}}
  function* fight(){
    f.fs.x=-1;for(let i=0;i<=36;i++){f.slide=1-i/36;yield 1/45}f.slide=0;f.dark=false;yield .15;f.seen=true;yield*speak(tell('wild',name(f.foe.k)));yield*send(lead())
    let tries=0
    while(true){
      box=null;const M=KINDS[f.me.k].moves,V=KINDS[f.foe.k].moves,a=yield*choose({kind:'main',items:word().menu,cols:2,back:'last'});let mine=null
      if(a===0){const i=yield*choose({kind:'moves',items:M.map(m=>word().moves[m]),cols:2,back:1});if(i<0)continue;mine=M[i]}
      else if(a===1){if(me.party.length>=MOST){yield*speak(tell('full'));continue}yield*speak(tell('throw'));f.ball={t:0};for(let i=0;i<=20;i++){f.ball.t=i/20;yield .03}f.fs.gone=true;f.puff2=time;say('pop');yield .3;f.ball.t=2
        const p=Math.min(.95,(1-.72*f.foe.hp/full(f.foe))*(f.fs.sleep?1.5:1)*.85),got=Math.random()<p,n=got?3:Math.floor(Math.random()*3);for(let i=0;i<n;i++){yield .45;f.ball.lean=i%2?1:-1;say('key');yield .16;f.ball.lean=0}yield .5
        if(got){yield*speak(tell('caught',name(f.foe.k)));say('whole');me.party.push({k:f.foe.k,L:f.foe.L,xp:f.foe.L**3,hp:Math.max(1,f.foe.hp)});return}
        f.ball=null;f.fs.gone=false;say('pop');yield*speak(tell('out'))}
      else if(a===2){const p=yield*pick(false);if(!p)continue;f.ms.down=1;f.mine=false;yield*send(p)}
      else{tries++;if(Math.random()<.55+.2*tries+(stat(f.me,'spd')-stat(f.foe,'spd'))/60){yield*speak(tell('fled'));return}yield*speak(tell('stuck'))}
      const easy=V.filter(m=>m!=='nap'||f.foe.hp<full(f.foe)*.45),his=easy[Math.floor(Math.random()*easy.length)],first=mine&&stat(f.me,'spd')*(.9+Math.random()*.2)>=stat(f.foe,'spd')
      const turns=mine?first?[1,0]:[0,1]:[0];for(const t of turns){if(!f.me.hp||!f.foe.hp)break;yield*(t?act(f.me,f.foe,mine):act(f.foe,f.me,his))
        if(!f.foe.hp){yield*fall(f.foe);const xp=Math.floor(64*f.foe.L/7)+8,p=f.me;yield*speak(tell('exp',name(p.k),xp));p.xp+=xp;while(p.L<99&&p.xp>=(p.L+1)**3){const was=full(p);p.L++;p.hp+=full(p)-was;say('tune');yield*speak(tell('up',name(p.k),p.L))}return}
        if(!f.me.hp){yield*fall(f.me);f.mine=false;if(!lead()){yield*speak(tell('dark'));for(const p of me.party)p.hp=full(p);return}const p=yield*pick(true);yield*send(p);break}}
    }}
  function meet(){const top=Math.max(...me.party.map(p=>p.L)),L=Math.max(2,Math.min(99,Math.round(lead().L*.6+top*.4)-2+Math.floor(Math.random()*3))),all=Object.keys(KINDS),k=all[Math.floor(Math.random()*all.length)];f={foe:make(k,L),me:lead(),fs:fresh(),ms:fresh(),slide:1,dark:true,seen:false,mine:false,fx:null,ball:null,puff:-9,puff2:-9};me.seen++;mode='wipe';wipe=0;say('nudge',.5)}
  function leave(){mode='walk';f=play=box=menu=null;quiet=4;for(const p of me.party)if(!p.hp)p.hp=1;keep()}
  // ---- drawing
  const frame=(x,y,w,h)=>{g.fillStyle=GREY[0];g.fillRect(x,y,w,h);g.fillStyle=GREY[3];const R=(a,b,p,q)=>g.fillRect(x+a,y+b,p,q);R(4,1,w-8,1);R(4,3,w-8,1);R(4,h-2,w-8,1);R(4,h-4,w-8,1);R(1,4,1,h-8);R(3,4,1,h-8);R(w-2,4,1,h-8);R(w-4,4,1,h-8);for(const [a,b] of [[1,1],[w-5,1],[1,h-5],[w-5,h-5]]){R(a+1,b,2,1);R(a+1,b+3,2,1);R(a,b+1,1,2);R(a+3,b+1,1,2)}}
  const bar=(p,x,y,w=48)=>{tiny('H',x,y);tiny('P',x+7,y);x+=17;g.fillStyle=GREY[3];g.fillRect(x,y+1,w+2,1);g.fillRect(x,y+5,w+2,1);g.fillRect(x-1,y+2,1,3);g.fillRect(x+w+2,y+2,1,3);const n=p.hp?Math.max(1,Math.round(p.hp/full(p)*w)):0;g.fillStyle=GREY[n<w*.22?3:n<w*.5?2:1];g.fillRect(x+1,y+2,n,3)}
  function field(px,py){
    const x0=Math.floor(px/16)-5,y0=Math.floor(py/16)-5,beat=Math.floor(time*2.2)%2;for(let j=0;j<12;j++)for(let i=0;i<13;i++){const X=x0+i,Y=y0+j,sx=Math.round(X*16-px+72),sy=Math.round(Y*16-py+64);if(sx<=-16||sy<=-16||sx>=W||sy>=H)continue;const t=land(X,Y)
      if(t==='tree'){for(const a of [0,8])for(const b of [0,8])g.drawImage(T.bare,sx+a,sy+b);g.drawImage(T.tree,sx,sy);continue}
      const im=t==='water'?T[beat?'waterA':'waterB']:t==='high'?T.high:t==='ground'?T.ground:T.bare;for(const a of [0,8])for(const b of [0,8])g.drawImage(im,sx+a,sy+b)
      if(t==='flower'){g.drawImage(T[beat?'flowerA':'flowerB'],sx,sy);g.drawImage(T[beat?'flowerA':'flowerB'],sx+8,sy+8)}
      if(t==='water'){g.fillStyle=GREY[3];if(land(X,Y-1)!=='water'){g.fillRect(sx,sy,16,1);g.fillStyle=GREY[2];g.fillRect(sx,sy+1,16,2);g.fillStyle=GREY[3]}if(land(X,Y+1)!=='water')g.fillRect(sx,sy+15,16,1);if(land(X-1,Y)!=='water')g.fillRect(sx,sy,1,16);if(land(X+1,Y)!=='water')g.fillRect(sx+15,sy,1,16)}}}
  function walk(){const [dx,dy]=way?DIR[way]:[0,0],k=way?done:0,px=(me.x+dx*k)*16,py=(me.y+dy*k)*16;field(px,py);const n=way&&k>.12&&k<.62?turn%2?1:3:bump>0?1:0;g.drawImage(MAN[face][n],72,60)
    // the grass comes up to the hips
    for(const [X,Y] of [[me.x,me.y],[me.x+dx,me.y+dy]])if(land(X,Y)==='high'){const sx=Math.round(X*16-px+72),sy=Math.round(Y*16-py+64);if(Math.abs(sx-72)<16&&Math.abs(sy-64)<9)for(const a of [0,8])g.drawImage(T.high,sx+a,sy+8)}}
  const shade=im=>{const q=document.createElement('canvas');q.width=im.width;q.height=im.height;const z=q.getContext('2d');z.drawImage(im,0,0);z.globalCompositeOperation='source-in';z.fillStyle=GREY[3];z.fillRect(0,0,q.width,q.height);return q},shades=new Map(),black=(k,b)=>{const id=k+b;if(!shades.has(id))shades.set(id,shade(critter(k,b)));return shades.get(id)}
  function puff(x,y,t){const r=4+t*60;g.fillStyle=GREY[3];for(let i=0;i<8;i++){const a=i*.785,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r*.8;g.fillRect(Math.round(X)-2,Math.round(Y)-2,5,5);g.fillStyle=GREY[0];g.fillRect(Math.round(X)-1,Math.round(Y)-1,3,3);g.fillStyle=GREY[3]}}
  const FX={0:['3..3..3','.3.3.3.','..303..','33000333'.slice(0,7),'..303..','.3.3.3.','3..3..3'],1:['...3...','..303..','..303..','.30103.','.31113.','.31123.','..333..'],2:['.33....','3223...','32223..','.32223.','..32223','...3223','....33.'],3:['...333.','..303..','.303...','.30333.','..3003.','...33..','..3....'],4:['.......','.3333..','3....3.','..33..3','.3..3.3','..3..3.','...33..'],9:['3333...','..3....','.3.....','3333...','....333','.....3.','....333']}
  const fxArt={};for(const k in FX)fxArt[k]=art(FX[k])
  function battle(){
    g.fillStyle=GREY[0];g.fillRect(0,0,W,H);const s=f.slide,a=critter(f.foe.k),b=critter(f.me.k,true)
    if(!f.fs.gone){const x=Math.round(98-s*150)+(f.fs.lunge?-5:0),drop=Math.round(f.fs.down*56);g.save();g.beginPath();g.rect(0,0,W,55);g.clip();g.drawImage(f.dark?black(f.foe.k,false):a,x,drop-1);g.restore()}
    if(f.mine||f.dark||f.ms.down<1&&f.puff>0){if(!f.ms.gone){const x=Math.round(8+s*150)+(f.ms.lunge?6:0),drop=Math.round(f.ms.down*56);if(f.dark||f.mine){g.save();g.beginPath();g.rect(0,38,W,58);g.clip();g.drawImage(f.dark?black(f.me.k,true):b,x,40+drop,56,56);g.restore()}}}
    if(time-f.puff<.22)puff(36,72,time-f.puff);if(time-f.puff2<.24)puff(126,34,time-f.puff2)
    if(f.ball){const t=f.ball.t,x=t<2?40+86*t:126+(f.ball.lean||0)*2,y=t<2?70-40*t-46*Math.sin(t*Math.PI)*.8:48;g.fillStyle=GREY[3];g.beginPath();const X=Math.round(x),Y=Math.round(y);for(const [i,j,w] of [[-2,-5,5],[-4,-4,9],[-5,-3,11],[-5,-2,11],[-5,-1,11],[-5,0,11],[-5,1,11],[-5,2,11],[-4,3,9],[-2,4,5]])g.fillRect(X+i,Y+j,w,1);g.fillStyle=GREY[2];g.fillRect(X-3,Y-4,7,1);g.fillRect(X-4,Y-3,9,3);g.fillStyle=GREY[0];g.fillRect(X-4,Y+1,9,2);g.fillRect(X-3,Y+3,7,1);g.fillRect(X-2,Y-3,2,1)}
    if(f.fx){const foe=f.fx.who===f.foe,x=foe?126:36,y=foe?30:70,t=time-f.fx.t,im=fxArt[f.fx.type]||fxArt[0];for(let i=0;i<4;i++){const k=Math.floor(t*9+i*1.7);g.drawImage(im,Math.round(x-18+(k*13+i*11)%34),Math.round(y-18+(k*17+i*7)%32))}}
    if(f.seen){write(name(f.foe.k),8,0);tiny('L',8,17);tiny(f.foe.L,16,17);bar(f.foe,10,26);g.fillStyle=GREY[3];g.fillRect(6,20,1,15);g.fillRect(6,35,78,1);g.fillRect(84,34,2,3);g.fillRect(86,35,3,1)}
    if(f.mine){const p=f.me;write(name(p.k),72,54);bar(p,82,70);const hp=p.hp+'/'+full(p);tiny(hp,152-8*hp.length,79);tiny('L'+p.L,72,79);g.fillStyle=GREY[3];g.fillRect(153,66,1,26);g.fillRect(76,91,78,1);g.fillRect(74,90,2,3);g.fillRect(71,91,3,1);const lo=p.L**3,hi=(p.L+1)**3;g.fillStyle=GREY[2];g.fillRect(84,89,Math.round(66*Math.min(1,(p.xp-lo)/(hi-lo))),2)}
    frame(0,96,W,48)
    if(menu?.kind==='main'||menu?.kind==='moves'){const small=menu.kind==='main'&&language==='zh-Hant',x=small?64:0,w=W-x;frame(x,96,w,48);const col=(w-16)/2;menu.items.forEach((s,i)=>{const X=x+8+(i%2)*col,Y=104+(i>>1)*16;write(s,X+8,Y);if(i===menu.at)arrow(X,Y+4)});if(small)frame(0,96,64,48)}
    else if(box){let n=box.n;box.lines.forEach((l,i)=>{const s=[...l].slice(0,Math.max(0,n)).join('');n-=[...l].length;write(s,8,104+i*16)});if(box.n>=box.of&&Math.floor(time*2.5)%2){g.fillStyle=GREY[3];g.fillRect(145,134,7,1);g.fillRect(146,135,5,1);g.fillRect(147,136,3,1);g.fillRect(148,137,1,1)}}
    if(menu?.kind==='party'){g.fillStyle=GREY[0];g.fillRect(0,0,W,H);menu.items.forEach((p,i)=>{const y=i*24;if(i===menu.at)arrow(1,y+5);write(name(p.k),12,y+1,p.hp?3:1);tiny('L',96,y+5);tiny(p.L,104,y+5);bar(p,84,y+14)})}}
  const arrow=(x,y)=>{g.fillStyle=GREY[3];for(let i=0;i<4;i++)g.fillRect(x+1+i,y+i,1,7-2*i)}
  function stripes(k){g.fillStyle=GREY[3];for(let y=0;y<18;y++){const w=Math.ceil(k*20)*8;g.fillRect(y%2?0:W-w,y*8,w,8)}}
  let idle=null
  const draw=()=>{if(mode==='walk')walk();else if(mode==='wipe'){walk();
      // the greys go down and up again twice, slowly; then black from both sides, a square at a time
      if(wipe<.8&&!still){const n=[0,1,2,1][Math.floor(wipe*10)%4];if(n){g.fillStyle=GREY[3];for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(n===2?(x+y)%4===0||x%4===0:(x+y)%4===0)g.fillRect(x,y,1,1)}}else stripes(still?1:Math.min(1,(wipe-.8)/.55))}else battle()}
  return {canvas:c,w:W,h:H,get busy(){return mode!=='walk'},get deep(){return !!menu&&menu.kind!=='main'},get state(){return {mode,x:me.x,y:me.y,party:me.party.map(p=>({...p})),foe:f&&{...f.foe},menu:menu&&{kind:menu.kind,at:menu.at},box:box?.lines,on,face}},
    // for whoever tests it
    set state(s){if(s.meet&&mode==='walk')meet();if(s.party)me.party=s.party},
    take(){on=true;held=[]},put(){on=false;held=[];keep()},
    press(k){if(!on)return;if(!held.includes(k))held.push(k);said=k},lift(k){held=held.filter(q=>q!==k)},release(){held=[]},
    tick(t){const dt=Math.min(.05,Math.max(0,t-time));time=t
      if(mode==='walk'){
        if(way){done+=dt/STEP;if(done>=1){me.x+=DIR[way][0];me.y+=DIR[way][1];done-=1;turn++;const was=way;way=null;if(quiet>0)quiet--;if(turn%4===0)for(const p of me.party)if(p.hp&&p.hp<full(p))p.hp++;if(on&&land(me.x,me.y)==='high'&&!quiet&&Math.random()<.15){done=0;meet();return}if(turn%12===0)keep();if(!held.includes(was))done=0}}
        if(!way&&on){const k=[...held].reverse().find(q=>DIR[q]);if(k){const [dx,dy]=DIR[k];if(face!==k){face=k}if(open(me.x+dx,me.y+dy)){way=k;bump=0}else{done=0;bump=(bump+dt)%.3>.15?.2:0}}else{done=0;bump=0}}
      }else if(mode==='wipe'){wipe+=dt;if(wipe>(still?.4:1.5)){mode='battle';play=fight();wait=0;said=null}}
      else if(on){wait-=dt;let n=0;while(wait<=0&&n++<4){const r=play.next();if(r.done){leave();break}wait+=r.value;if(wait<-.05)wait=0}}},
    draw}
}
