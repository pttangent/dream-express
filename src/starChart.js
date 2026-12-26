import * as T from 'three'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
import {crayon,waxy} from './craft.js'

// One group of stars, which turns up wherever this boy has drawn a sky.
// x, y, brightness; the lines are his.
export const STARS=[[-.92,.02,1],[-.50,.36,.72],[-.04,.24,.62],[.30,.62,.9],[.88,.40,1],[.62,-.20,.7],[.02,-.34,.85]]
export const LINES=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,2]]
export const others=(n,seed,near=.12)=>{const r=random(seed),out=[];while(out.length<n){const x=r()*2-1,y=r()*2-1;if(STARS.every(s=>Math.hypot(s[0]-x,s[1]-y*.8)>near))out.push([x,y,r()])}return out}
const spike=(g,x,y,R,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?R*.42:R;g.lineTo(x+k*Math.cos(a),y+k*Math.sin(a))}g.closePath();g.fill()}

// The page of the encyclopedia: a printed chart, in which he has found something with a pencil
export const chartPage=(pencilled=true)=>canvasMap(1024,720,(g,w,h)=>{
  const r=random(61);g.fillStyle='#eadfc4';g.fillRect(0,0,w,h)
  for(const s of [0,1]){
    const x=s*w/2;g.save();g.beginPath();g.rect(x,0,w/2,h);g.clip()
    if(s){g.fillStyle='#1d2c4b';g.fillRect(x+30,34,w/2-64,h-118);g.strokeStyle='#8c9bbd55';g.lineWidth=1.2;const cx=x+w/4-4,cy=300
      for(let i=1;i<6;i++){g.beginPath();g.arc(cx,cy,i*62,0,6.3);g.stroke()}for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+340*Math.cos(a),cy+340*Math.sin(a));g.stroke()}
      for(const [a,b,k] of others(150,12,.07)){g.fillStyle='#f4ecd2';g.globalAlpha=.4+.6*k;g.beginPath();g.arc(cx+a*205,cy-b*250,1+2.2*k*k,0,6.3);g.fill()}g.globalAlpha=1
      for(const [a,b,k] of STARS){g.fillStyle='#fff6d8';g.beginPath();g.arc(cx+a*150,cy-b*150,3+3.4*k,0,6.3);g.fill()}
      if(pencilled)for(const [i,j] of LINES)crayon(g,[[cx+STARS[i][0]*150,cy-STARS[i][1]*150],[cx+STARS[j][0]*150,cy-STARS[j][1]*150]],'#d9d2c2',3.2,2,i+3)
      g.fillStyle='#3b3227';g.font='italic 17px Georgia, serif';g.fillText('The northern sky in late summer',x+40,h-52);g.font='13px Georgia, serif';g.fillText('212',w-54,h-22)
    }else{g.fillStyle='#8a2f22';g.font='bold 34px Georgia, serif';g.fillText('STARS',44,78);g.fillStyle='#3b3227';for(let c=0;c<2;c++)for(let y=108;y<h-60;y+=15)if(!(c&&y>250&&y<470)){let u=44+c*222;while(u<44+c*222+196){const l=8+r()*34;g.globalAlpha=.72;g.fillRect(u,y,Math.min(l,44+c*222+200-u),4.2);u+=l+6}}
      g.globalAlpha=1;g.fillStyle='#c9b48a';g.fillRect(266,256,200,196);g.fillStyle='#50698f';g.beginPath();g.arc(366,352,70,0,6.3);g.fill();g.strokeStyle='#e9dfc4';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.ellipse(366,352,70,70*Math.cos(i*.5),0,0,6.3);g.stroke()}g.font='13px Georgia, serif';g.fillStyle='#3b3227';g.fillText('211',36,h-22)}
    g.restore()
  }
  const q=g.createLinearGradient(w/2-70,0,w/2+70,0);q.addColorStop(0,'#3a240000');q.addColorStop(.5,'#3a240088');q.addColorStop(1,'#3a240000');g.fillStyle=q;g.fillRect(w/2-70,0,140,h)
  for(let i=0;i<9000;i++){g.fillStyle=i%2?'#fff4d812':'#41230c12';g.fillRect(r()*w,r()*h,1+r()*2,1)}
})
// The first of all: a leaf out of an exercise book, folded in four and unfolded again
export const firstChart=()=>canvasMap(640,820,(g,w,h)=>{
  const r=random(8);g.fillStyle='#ece3cc';g.fillRect(0,0,w,h);g.strokeStyle='#7f9dc066';g.lineWidth=1.4;for(let y=96;y<h;y+=27){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}g.strokeStyle='#c2605a88';g.beginPath();g.moveTo(74,0);g.lineTo(74,h);g.stroke()
  const cx=w*.54,cy=h*.47,S=225,at=i=>[cx+STARS[i][0]*S,cy-STARS[i][1]*S]
  for(const [i,j] of LINES)crayon(g,[at(i),at(j)],'#4a4a52',4,3,i+20)
  STARS.forEach((s,i)=>{const [x,y]=at(i);spike(g,x,y,17+13*s[2],'#e8b51f');crayon(g,Array.from({length:11},(_,k)=>{const a=-Math.PI/2+k*Math.PI/5,q=(k%2?.42:1)*(17+13*s[2]);return [x+q*Math.cos(a),y+q*Math.sin(a)]}),'#b97a10',4,2,i)})
  for(const [a,b,k] of others(16,77,.24)){const x=cx+a*250,y=cy-b*300;g.fillStyle='#4a4a52aa';g.beginPath();g.arc(x,y,2+3*k,0,6.3);g.fill()}
  for(const [x,y,l,v] of [[w*.5,0,h,1],[0,h*.5,w,0]]){const q=v?g.createLinearGradient(x-9,0,x+9,0):g.createLinearGradient(0,y-9,0,y+9);q.addColorStop(0,'#5b402000');q.addColorStop(.46,'#5b402044');q.addColorStop(.54,'#fffbe899');q.addColorStop(1,'#fffbe800');g.fillStyle=q;v?g.fillRect(x-9,0,18,l):g.fillRect(0,y-9,l,18)}
  for(let i=0;i<7000;i++){g.fillStyle=i%2?'#fff4d818':'#41230c14';g.fillRect(r()*w,r()*h,1+r()*2,1)}
})
// In crayon on the inside of a carton
export const waxChart=()=>canvasMap(1024,512,(g,w,h)=>{
  const at=i=>[w*.5+STARS[i][0]*330,h*.52-STARS[i][1]*250]
  for(const [i,j] of LINES)crayon(g,[at(i),at(j)],'#f1ead7',9,3,i+40)
  STARS.forEach((s,i)=>{const [x,y]=at(i),R=20+15*s[2];crayon(g,Array.from({length:6},(_,k)=>{const a=-Math.PI/2+k*4*Math.PI/5;return [x+R*Math.cos(a),y+R*Math.sin(a)]}),['#f0c02c','#f3d15a','#eeb21e'][i%3],9,4,i)})
  for(const [a,b,k] of others(20,5,.22)){const x=w*(.5+a*.46),y=h*(.5+b*.44);crayon(g,[[x-7,y],[x+7,y]],k>.5?'#f1ead7':'#8fb4dd',6,2,k*99|0);crayon(g,[[x,y-7],[x,y+7]],k>.5?'#f1ead7':'#8fb4dd',6,2,k*77|0)}
  waxy(g,w,h,4,.8)
})
