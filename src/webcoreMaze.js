import {digits} from './webcorePixel.js'
// A maze full of lamps. A small tram puts them out one after the other, four clouds are after it; a big lamp turns that round for a while
const MAP=['###################','#o...............o#','#.####.##.##.####.#','#.................#','#.##.#.#####.#.##.#','#....#...#...#....#','####.###.#.###.####','####.#.......#.####','####.#.##=##.#.####','    ...#   #...    ','####.#.#####.#.####','####.#.......#.####','####.#.#####.#.####','#........#........#','#.##.###.#.###.##.#','#o.#...........#.o#','##.#.#.#####.#.#.##','#....#...#...#....#','#.######.#.######.#','#.................#','###################']
const W=19,H=21,S=9,DIR=[[1,0],[0,1],[-1,0],[0,-1]],wall=(x,y)=>MAP[y]?.[(x+W)%W]==='#',shut=(x,y)=>'#='.includes(MAP[y]?.[(x+W)%W]??'#')
const CLOUD=['..ooo..','.ooooo.','ooooooo','ooooooo','ooooooo','ooooooo','o.oo.oo'],HUE=['#ff3a3a','#ff9ad0','#40e0d8','#ffa030'],HOME=[[17,1],[1,1],[17,19],[1,19]]
export function maze(){
  let lamps,left,score=0,best=0,lives=3,me,them,mine=false,over=false,won=0,scare=-9,streak=0,now=0,wait=0,round=0,said=null
  try{best=Number(localStorage['dream-maze'])||0}catch{}
  const line=document.createElement('canvas');line.width=W*S;line.height=H*S
  {const g=line.getContext('2d'),solid=(x,y)=>x<0||y<0||x>=W||y>=H||wall(x,y),deep=(x,y)=>{for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if(!solid(x+i,y+j))return false;return true};g.fillStyle='#000';g.fillRect(0,0,W*S,H*S)
    for(const [c,k,o] of [['#a84c00',5,0],['#ff9410',5,-.5],['#ffc060',1,-2]]){g.fillStyle=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!wall(x,y)||deep(x,y))continue;const a=Math.round(x*S+4.5-k/2+o*(k>1?1:.8)),b=Math.round(y*S+4.5-k/2+o);g.fillRect(a,b,k,k);if(x+1<W&&wall(x+1,y)&&!deep(x+1,y))g.fillRect(a,b,S+k,k);if(y+1<H&&wall(x,y+1)&&!deep(x,y+1))g.fillRect(a,b,k,S+k)}}
    g.fillStyle='#ff9ad0';g.fillRect(9*S,8*S+3,S,2)}
  const spot=(x,y,d,v)=>({x,y,d,k:0,v,next:d})
  const line_up=()=>{me=spot(9,15,2,5.6);me.want=2;them=[[9,7,0],[8,9,3],[9,9,3],[10,9,3]].map(([x,y,d],i)=>({...spot(x,y,d,4.6+Math.min(1,round*.2)),i,in:i>0,out:i*2.4,eaten:false}));wait=1.1;scare=-9}
  const fill=()=>{lamps=MAP.map(r=>[...r].map(c=>c==='.'?1:c==='o'?2:0));lamps[15][9]=0;left=lamps.flat().filter(Boolean).length}
  const reset=()=>{score=0;lives=3;round=0;over=false;won=0;fill();line_up()}
  const add=n=>{score+=n;if(mine&&score>best){best=score;try{localStorage['dream-maze']=best}catch{}}}
  const free=(q,d,ghost)=>{const x=q.x+DIR[d][0],y=q.y+DIR[d][1];return ghost&&(q.in||q.eaten)?!wall(x,y):!shut(x,y)}
  // alone: the way to the nearest lamp that no cloud is close to
  const think=()=>{const seen=new Map([[me.y*W+me.x,-1]]),q=[[me.x,me.y,-1,0]],hot=now>scare;while(q.length){const [x,y,f,n]=q.shift();if(n&&lamps[y][x])return f;for(let d=0;d<4;d++){const X=(x+DIR[d][0]+W)%W,Y=y+DIR[d][1];if(shut(X,Y)||seen.has(Y*W+X))continue;if(hot&&n<6&&them.some(t=>!t.eaten&&Math.abs(t.x-X)+Math.abs(t.y-Y)<3))continue;seen.set(Y*W+X,1);q.push([X,Y,f<0?d:f,n+1])}}return me.d}
  const chase=t=>{if(t.eaten&&t.x===9&&t.y===9){t.eaten=false;t.in=true;t.out=0}const f=DIR[me.d],calm=now%27<7;let to=t.eaten?[9,9]:t.in?[9,7]:calm?HOME[t.i]:[[me.x,me.y],[me.x+f[0]*4,me.y+f[1]*4],[2*me.x-them[0].x,2*me.y-them[0].y],Math.hypot(t.x-me.x,t.y-me.y)>7?[me.x,me.y]:HOME[3]][t.i];if(t.in&&t.y===7)t.in=false
    let a=null,m=1e9;const flee=now<scare&&!t.eaten&&!t.in;for(let d=0;d<4;d++){if(d===(t.d+2)%4&&!t.in||!free(t,d,true))continue;const x=t.x+DIR[d][0],y=t.y+DIR[d][1],v=flee?Math.random()*9-Math.hypot(x-me.x,y-me.y):Math.hypot(x-to[0],y-to[1]);if(v<m){m=v;a=d}}return a??(t.d+2)%4}
  const at=q=>[q.x+DIR[q.d][0]*q.k,q.y+DIR[q.d][1]*q.k]
  function run(q,dt,ghost){
    if(ghost&&q.out>0){q.out-=dt;return}
    if(!q.k){if(ghost)q.d=chase(q);else{if(!mine)q.want=think();if(free(q,q.want))q.d=q.want;if(!free(q,q.d))return}}
    const slow=ghost&&!q.eaten&&now<scare?.6:q.eaten?2:1;q.k+=q.v*slow*dt
    // turning round is allowed at any time
    if(!ghost&&q.want===(q.d+2)%4){q.x=(q.x+DIR[q.d][0]+W)%W;q.y+=DIR[q.d][1];q.k=Math.max(0,1-q.k);q.d=q.want}
    if(q.k>=1){const over_=q.k-1;q.x=(q.x+DIR[q.d][0]+W)%W;q.y+=DIR[q.d][1];q.k=0;if(!ghost){const l=lamps[q.y][q.x];if(l){lamps[q.y][q.x]=0;left--;add(l===2?50:10);if(l===2){scare=now+6.5;streak=0;said='whole'}else said??='key';if(!left){won=now+1.6;round++;said='tune'}}if(free(q,q.want))q.d=q.want;if(free(q,q.d))q.k=Math.min(.9,over_)}}
  }
  const steer=d=>{if(over){reset();return 'key'}me.want=d;return ''},WAY={KeyD:0,ArrowRight:0,KeyS:1,ArrowDown:1,KeyA:2,ArrowLeft:2,KeyW:3,ArrowUp:3}
  reset()
  return {w:W*S,h:200,steer,get state(){return {score,left,lives,over,x:me.x,y:me.y,d:me.d,mine}},
    take(){mine=true;reset()},leave(){mine=false;reset()},key(c){if(c in WAY)return steer(WAY[c]);if(c==='Space'||c==='Enter')return over?steer(0):'';return null},act:{s(){return over?steer(0):null},t(){return over?steer(0):null}},
    tick(time){const gone=Math.min(.05,Math.max(0,time-now));now=time;said=null;if(over){if(!mine)reset();return null}if(won){if(now>won){won=0;fill();line_up()}return null}if(wait>0){wait-=gone;return null}
      for(let t=gone;t>1e-6;t-=1/120){const dt=Math.min(t,1/120);run(me,dt,false);for(const q of them)run(q,dt,true)
        const [x,y]=at(me);for(const q of them){if(q.eaten)continue;const [a,b]=at(q);if(Math.hypot(a-x,b-y)>.62)continue;if(now<scare){q.eaten=true;add(200*2**streak++);said='piece'}else{lives--;said='shut';if(lives<=0)over=true;else line_up();return mine?said:null}}}
      return mine?said:null},
    draw(g,time){const F=(c,x,y,a,b)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),a,b)},Y0=11;F('#000',0,0,W*S,200);digits(g,String(score).padStart(5,'0'),4,3,'#ffffff');digits(g,String(best).padStart(5,'0'),W*S/2-10,3,'#8a8ab0')
      if(won&&Math.floor(time*6)%2){g.globalAlpha=.45}g.drawImage(line,0,Y0);g.globalAlpha=1
      lamps.forEach((r,y)=>r.forEach((l,x)=>{if(l===1)F('#ffe8c0',x*S+4,y*S+Y0+4,1,1);else if(l&&Math.floor(time*4)%4)F('#fff4d8',x*S+3,y*S+Y0+2,3,5),F('#fff4d8',x*S+2,y*S+Y0+3,5,3)}))
      const tram=(x,y,d)=>{F('#ffd820',x+1,y,7,8);F('#fff49a',x+1,y,7,1);F('#c89000',x+1,y+7,7,1);if(d===3){F('#8a5a00',x+2,y+2,5,3);return}const o=d===0?1:d===2?-1:0;F('#1a2a5a',x+2+Math.max(0,o),y+2,2,2);F('#1a2a5a',x+5+Math.min(0,o),y+2,2,2);F('#e85a30',x+1,y+5,7,1);F('#ffffff',x+4+o*2,y+6,1,1);F('#808098',x+4,y-1,1,1)}
      for(let i=1;i<lives;i++)tram(W*S-10-(i-1)*10,1,0)
      if(!over){const [x,y]=at(me);tram(x*S,y*S+Y0,me.d)}
      for(const q of them){const [x,y]=at(q),X=Math.round(x*S)+1,Y=Math.round(y*S)+Y0+1,fear=time<scare&&!q.eaten,c=fear?(scare-time<2&&Math.floor(time*6)%2?'#ffffff':'#3048ff'):HUE[q.i];if(!q.eaten)CLOUD.forEach((r,j)=>{for(let i=0;i<7;i++)if(r[(i+(j===6?Math.floor(time*8)%2:0))%7]==='o')F(c,X+i,Y+j,1,1)});const e=DIR[q.d];for(const i of [1,4]){F('#ffffff',X+i,Y+2,2,2);if(!fear)F('#1020a0',X+i+(e[0]>0?1:0),Y+2+(e[1]>0?1:0),1,1)}}
      if(over){F('#000',W*S/2-26,86,52,18);F('#ff9410',W*S/2-26,86,52,1);F('#ff9410',W*S/2-26,103,52,1);digits(g,String(score).padStart(5,'0'),W*S/2-20,90,'#ffd820',2)}}}
}
