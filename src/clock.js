import * as T from 'three'
import CUT from './webcoreTime.json'
// Every clock on the train goes by the one of whoever is looking at it.
export const now=()=>{const d=new Date();return {h:d.getHours(),m:d.getMinutes(),s:d.getSeconds()+d.getMilliseconds()/1000}}
const two=n=>String(n).padStart(2,'0')
export const digital=()=>{const {h,m}=now();return two(h)+':'+two(m)}
// turns the hands of a face that looks along +z; the second goes by jerks, and comes to rest within a ninth of one
export function turn(hour,minute,second){
  const {h,m,s}=now(),a=Math.PI/30,j=Math.floor(s)-1+Math.min(1,(s%1)*9)
  hour.rotation.z=-a*(h%12*5+m/12+s/720);minute.rotation.z=-a*(m+s/60);if(second)second.rotation.z=-a*j
}
// Four figures of seven strokes and two points. at: middles of the figures and of the points; flat: a lying stroke, up: a standing one,
// wide and high: from the middle of a figure to its standing strokes and to its top one; dot: a point, and how far it is from the middle
const LIT={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}
export function figures({at,colon,y,z,flat,up,wide,high,dot,apart}){
  const P=[],I={},stroke=(key,cx,cy,[w,h])=>{const k=P.length/3;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])P.push(cx+a*w/2,cy+b*h/2,z);I[key]=[k,k+1,k+2,k,k+2,k+3]}
  at.forEach((x,i)=>{for(const [n,e] of [['a',1],['g',0],['d',-1]])stroke(i+n,x,y+e*high,flat);for(const [n,a,b] of [['f',-1,1],['b',1,1],['e',-1,-1],['c',1,-1]])stroke(i+n,x+a*wide,y+b*high/2,up)})
  for(const b of [-1,1])stroke('p'+b,colon,y+b*apart,[dot,dot])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(new Uint16Array(30*6),1));g.computeBoundingSphere();let was=''
  // the order in which the strokes are drawn is all that changes, once in a minute
  const tick=()=>{const t=digital();if(t===was)return;was=t;const o=[...I['p-1'],...I.p1];[t[0],t[1],t[3],t[4]].forEach((c,i)=>{for(const n of LIT[c])o.push(...I[i+n])});g.index.array.set(o);g.index.needsUpdate=true;g.setDrawRange(0,o.length)}
  tick();return {geometry:g,tick}
}
// the corner of the menu bar on the computer in the web carriage, in the letters of its language (tools/webcore-desktop.py)
export function menuBar(g,language){
  const {h,m}=now(),{end,y,glyphs}=CUT[language],w=(h%12||12)+':'+two(m),t=language==='en'?w+(h<12?' AM':' PM'):language==='ja'?h+':'+two(m):(h<12?'上午 ':'下午 ')+w
  g.drawImage(g.canvas,end-120,y,1,16,end-78,y,80,16);g.fillStyle='#000'
  let x=end-[...t].reduce((n,c)=>n+glyphs[c][0],0);for(const c of t){const [a,rows]=glyphs[c];rows.forEach((r,j)=>{for(let i=0;r>>i;i++)if(r>>i&1)g.fillRect(x+i,y+j,1,1)});x+=a}
  return t
}
