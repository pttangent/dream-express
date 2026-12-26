import {picture} from './download.js'
import {random} from './plan.js'

// What is on in the corner: an hour about the sky, for children, in six short parts that go round.
// The globes wear the same photographs as the planets hung from his ceiling.
const W=288,H=216,LEN=10,TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const maps={};let asked=null
const ask=()=>asked??=Promise.all(['sun','moon','jupiter','saturn','mars','earth_daymap'].map(async n=>{const i=await picture('bedroom/planets/'+n+'.avif'),c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,512,256);maps[n]=g.getImageData(0,0,512,256).data})).catch(()=>{})

const discs=new Map()
// a globe of radius R, leaning, turned by `spin`, lit from L (x right, y up, z towards us)
function globe(g,name,x,y,R,spin,L,lean=0,dark=.035){
  const key=name+R;let d=discs.get(key)
  if(!d){
    const n=2*R+2,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),im=q.createImageData(n,n),list=[]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i-R-.5)/R,v=-(j-R-.5)/R,r=Math.hypot(u,v);if(r>1+.7/R)continue;const k=r>.999?.999/r:1,a=u*k,b=v*k,z=Math.sqrt(1-a*a-b*b),e=a*Math.cos(lean)+b*Math.sin(lean),f=b*Math.cos(lean)-a*Math.sin(lean);list.push([(j*n+i)*4,a,b,z,Math.atan2(e,z)/TAU,clamp(Math.floor((.5-Math.asin(f)/Math.PI)*256),0,255),clamp((1+.7/R-r)*R/1.4)])}
    discs.set(key,d={c,q,im,list})
  }
  const p=d.im.data,m=maps[name]
  for(const [o,a,b,z,lon,lat,edge] of d.list){const lit=L?Math.max(dark,ease(a*L[0]+b*L[1]+z*L[2],-.06,.75)):.62+.38*z,s=(lat*512+(Math.floor((lon+spin)*512)&511))*4;for(let k=0;k<3;k++)p[o+k]=(m?m[s+k]:150)*lit*(L?1.12:1.25);p[o+3]=255*edge}
  d.q.putImageData(d.im,0,0);g.drawImage(d.c,Math.round(x-R-1),Math.round(y-R-1))
}
const field=(()=>{const r=random(61);return Array.from({length:120},()=>[r()*W,r()*H,r(),r()])})()
function night(g,t,k=1,drift=0){g.fillStyle='#04060f';g.fillRect(0,0,W,H);for(const [x,y,m,h] of field){if(m>k)continue;const a=.28+.5*h+.14*Math.sin(t*2.1+x);g.fillStyle=h>.8?`rgba(255,226,190,${a})`:`rgba(196,214,255,${a})`;const s=m<.1?2:1;g.fillRect(Math.round((x+drift+W)%W),Math.round(y),s,s)}}
function says(g,big,small,u){
  const a=ease(u,.7,1.4)*(1-ease(u,LEN-1.3,LEN-.7));if(a<=0)return
  g.save();g.globalAlpha=a;g.textAlign='left';
  for(const [o,c] of [[1.4,'#000'],[0,'#fff4d0']]){g.fillStyle=c;g.font='bold 17px Verdana, sans-serif';g.fillText(big,20+o,H-33+o);g.fillStyle=o?'#000':'#a9cbff';g.font='bold 10.5px Verdana, sans-serif';g.fillText(small,20+o,H-18+o)}
  g.restore()
}
// lines that never change are drawn once
const kept={},once=(g,name,f)=>{let c=kept[name];if(!c){c=kept[name]=document.createElement('canvas');c.width=W;c.height=H;f(c.getContext('2d'))}g.drawImage(c,0,0)}
const FAMILY=[['MERCURY',30,.24,2,'#b7a48f'],['VENUS',43,.62,3,'#ecd08f'],['EARTH',57,1,3,'#6fa8ff'],['MARS',72,1.88,3,'#e0683c'],['JUPITER',93,5,7,'#dcb489'],['SATURN',115,9,6,'#e8cf94'],['URANUS',133,16,4,'#9fe0e4'],['NEPTUNE',149,24,4,'#5a7cf0']]
const parts=[
  (g,t,u)=>{   // everything goes round the sun, the near ones quickest
    night(g,t,.8);const cx=W/2,cy=92,flat=.40,at=q=>{const a=q[1]*2.1+t*1.5/Math.pow(q[2],.62);return [cx+q[1]*.92*Math.cos(a),cy-q[1]*.92*flat*Math.sin(a),-Math.sin(a)]}
    g.lineWidth=1;once(g,'family',g=>{for(const q of FAMILY){g.strokeStyle='#5570a866';g.beginPath();g.ellipse(cx,cy,q[1]*.92,q[1]*.92*flat,0,0,TAU);g.stroke()}})
    const dot=q=>{const [x,y]=at(q),r=q[3];const s=g.createRadialGradient(x+(cx-x)/99*r*.5,y-r*.3,0,x,y,r);s.addColorStop(0,'#fff');s.addColorStop(.35,q[4]);s.addColorStop(1,'#141420');g.fillStyle=s;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();if(q[0]==='SATURN'){g.strokeStyle='#d8c088';g.lineWidth=1.4;g.beginPath();g.ellipse(x,y,r*1.9,r*.6,-.3,0,TAU);g.stroke();g.lineWidth=1}}
    FAMILY.filter(q=>at(q)[2]<0).forEach(dot)
    const s=g.createRadialGradient(cx,cy,8,cx,cy,34);s.addColorStop(0,'#ffd060b0');s.addColorStop(1,'#ff901000');g.fillStyle=s;g.fillRect(cx-36,cy-36,72,72);globe(g,'sun',cx,cy,13,t*.03,null)
    FAMILY.filter(q=>at(q)[2]>=0).forEach(dot)
    const n=FAMILY[Math.min(7,Math.floor(u/LEN*8))],[x,y]=at(n);g.strokeStyle='#fff4d0';g.beginPath();g.arc(x,y,n[3]+5,0,TAU);g.stroke();says(g,'THE SOLAR SYSTEM',n[0],u)},
  (g,t,u)=>{   // the moon's month: sunlight comes from the right in the little plan, north is towards us
    night(g,t,.5);const m=clamp((u-.8)/(LEN-2)),a=m*TAU;globe(g,'moon',104,86,58,.5,[Math.sin(a),0,-Math.cos(a)],.12,.05)
    const x=228,y=84;g.strokeStyle='#5570a8';g.setLineDash([2,3]);g.beginPath();g.arc(x,y,32,0,TAU);g.stroke();g.setLineDash([]);for(let i=-1;i<2;i++){g.strokeStyle='#ffd66a';g.beginPath();g.moveTo(284,y+i*16);g.lineTo(271,y+i*16);g.lineTo(275,y+i*16-3);g.moveTo(271,y+i*16);g.lineTo(275,y+i*16+3);g.stroke()}
    globe(g,'earth_daymap',x,y,12,-t*.12,[1,0,.25]);const p=x+32*Math.cos(a),q=y-32*Math.sin(a);g.fillStyle='#2a2c34';g.beginPath();g.arc(p,q,5,0,TAU);g.fill();g.fillStyle='#f0ecdc';g.beginPath();g.arc(p,q,5,-Math.PI/2,Math.PI/2);g.fill()
    says(g,'THE MOON',['NEW','CRESCENT','FIRST QUARTER','GIBBOUS','FULL','GIBBOUS','LAST QUARTER','CRESCENT'][Math.round(m*8)%8]+' - DAY '+Math.floor(m*29.5),u)},
  (g,t,u)=>{   // Saturn: far half of the rings, the globe, the near half
    night(g,t,1,-u*1.2);const z=.86+.14*ease(u,0,LEN),x=150,y=88,bands=[[1.24,1.50,'#8d7b5c'],[1.53,1.93,'#e2cd9c'],[2.03,2.26,'#b8a47b']]
    const rings=near=>{g.save();g.translate(x,y);g.rotate(-.30);g.scale(z,z);for(const [a,b,c] of bands){g.beginPath();g.ellipse(0,0,46*b,46*b*.30,0,near?0:Math.PI,near?Math.PI:TAU);g.ellipse(0,0,46*a,46*a*.30,0,near?Math.PI:TAU,near?0:Math.PI,true);g.closePath();g.fillStyle=c;g.globalAlpha=.93;g.fill();g.globalAlpha=.35;g.strokeStyle='#3a3020';g.lineWidth=.8;for(let k=1;k<4;k++){const r=46*(a+(b-a)*k/4);g.beginPath();g.ellipse(0,0,r,r*.30,0,near?0:Math.PI,near?Math.PI:TAU);g.stroke()}}g.restore()}
    rings(false);globe(g,'saturn',x,y,Math.round(46*z),t*.06,[-.55,.35,.76],-.30);rings(true)
    for(const [r,w,o] of [[128,.5,1],[118,.8,4]]){const a=o+t*w*.4;g.fillStyle='#f4ecd8';g.fillRect(Math.round(x+r*Math.cos(a)),Math.round(y-26*Math.sin(a)-r*.28*Math.cos(a)),2,2)}says(g,'SATURN','RINGS OF ICE AND ROCK',u)},
  (g,t,u)=>{   // Orion: the stars first, then what people have always seen in them
    night(g,t,.62);const S=[[5.919,7.4,3.4,'#ffb27a'],[5.242,-8.2,3.4,'#cfe0ff'],[5.418,6.35,2.4,'#dbe6ff'],[5.533,-.3,2.3,'#e4ecff'],[5.604,-1.2,2.5,'#e4ecff'],[5.679,-1.94,2.4,'#e4ecff'],[5.796,-9.67,2.4,'#dbe6ff'],[5.586,9.93,1.7,'#e4ecff']],P=S.map(([r,d])=>[W/2-(r-5.58)*15*8.2,84-d*7.4]),J=[[7,0],[7,2],[0,2],[0,5],[2,3],[3,4],[4,5],[5,6],[3,1],[6,1]]
    g.lineWidth=1.2;g.strokeStyle='#7fa8ffcc';J.forEach(([a,b],i)=>{const k=ease(u,2.2+i*.36,2.7+i*.36);if(!k)return;g.beginPath();g.moveTo(...P[a]);g.lineTo(P[a][0]+(P[b][0]-P[a][0])*k,P[a][1]+(P[b][1]-P[a][1])*k);g.stroke()})
    S.forEach(([,,r,c],i)=>{const [x,y]=P[i],R=r*(1+.10*Math.sin(t*5+i*2)),h=g.createRadialGradient(x,y,0,x,y,R*3);h.addColorStop(0,'#fff');h.addColorStop(.25,c);h.addColorStop(1,'#0000');g.fillStyle=h;g.fillRect(x-R*3,y-R*3,R*6,R*6)})
    const k=ease(u,6.2,6.9);if(k){g.globalAlpha=k;g.fillStyle='#ffcf9f';g.font='bold 9.5px Verdana, sans-serif';g.textAlign='right';g.fillText('BETELGEUSE',P[0][0]-10,P[0][1]+3);g.textAlign='left';g.fillStyle='#cfe0ff';g.fillText('RIGEL',P[1][0]+10,P[1][1]+3);g.globalAlpha=1}says(g,'ORION','THE HUNTER',u)},
  (g,t,u)=>{   // Jupiter and the four moons Galileo saw: periods 1.77, 3.55, 7.15 and 16.7 days
    night(g,t,.7,u*.8);const M=[[62,1.77,2,'#f0d870'],[80,3.55,2,'#efe6d8'],[104,7.15,3,'#b8a894'],[132,16.7,3,'#8a8078']].map(([r,p,s,c],i)=>{const a=i*1.7+u*4.4/p;return [W/2+r*Math.sin(a),88+r*.05*Math.cos(a),Math.cos(a),s,c]}),moon=([x,y,,s,c])=>{g.fillStyle=c;g.beginPath();g.arc(x,y,s,0,TAU);g.fill()}
    M.filter(m=>m[2]<0).forEach(moon);globe(g,'jupiter',W/2,88,52,t*.09,[-.45,.2,.87],-.05);for(const m of M)if(m[2]>0){if(Math.abs(m[0]-W/2+8)<48){g.fillStyle='#1a0e08b0';g.beginPath();g.arc(m[0]+8,m[1]+2,m[3],0,TAU);g.fill()}moon(m)}says(g,'JUPITER','FOUR OF ITS MOONS',u)},
  (g,t,u)=>{   // a comet falls round the sun: quicker when it is near, and its tail always blown outwards
    night(g,t,.9);const e=.80,A=112,B=A*Math.sqrt(1-e*e),M=-2.3+u*.46;let E=M;for(let i=0;i<9;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));const sx=226,sy=80,at=E=>[sx-A*(e-Math.cos(E))*1,sy-B*Math.sin(E)*.82],[x,y]=at(E),d=Math.hypot(x-sx,y-sy)||1,ux=(x-sx)/d,uy=(y-sy)/d,T=clamp(1500/d,12,72)
    once(g,'comet',g=>{g.setLineDash([2,4]);g.strokeStyle='#5570a8';g.beginPath();for(let i=0;i<=80;i++)g.lineTo(...at(i/80*TAU));g.stroke()})
    const s=g.createRadialGradient(sx,sy,6,sx,sy,40);s.addColorStop(0,'#ffd870d0');s.addColorStop(1,'#ff901000');g.fillStyle=s;g.fillRect(sx-42,sy-42,84,84);globe(g,'sun',sx,sy,11,t*.03,null)
    for(const [w,c,l] of [[.20,'#ffe9b8',.8],[.09,'#8fc4ff',1]]){const h=g.createLinearGradient(x,y,x+ux*T*l,y+uy*T*l);h.addColorStop(0,c+'e0');h.addColorStop(1,c+'00');g.fillStyle=h;g.beginPath();g.moveTo(x-uy*2,y+ux*2);g.lineTo(x+(ux-uy*w)*T*l,y+(uy+ux*w)*T*l);g.lineTo(x+(ux+uy*w)*T*l,y+(uy-ux*w)*T*l);g.lineTo(x+uy*2,y-ux*2);g.fill()}
    g.fillStyle='#fff';g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill();says(g,'A COMET','ITS TAIL POINTS AWAY FROM THE SUN',u)}
]
export const PARTS=parts.length*LEN
export function skyShow(g,t){
  ask();const s=((t%PARTS)+PARTS)%PARTS,i=Math.floor(s/LEN),u=s-i*LEN;g.save();g.imageSmoothingEnabled=true;parts[i](g,t,u)
  const black=1-ease(u,0,.55)*(1-ease(u,LEN-.55,LEN));if(black>0){g.fillStyle=`rgba(2,3,8,${black})`;g.fillRect(0,0,W,H)}g.restore()
}
