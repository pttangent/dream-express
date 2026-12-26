import {STARS,others} from './starChart.js'
// SKY.EXE. He typed it in himself, out of a magazine, and then changed it.
const W=288,H=216,far=others(46,9,.12)
export function program(earth){
  const s={on:false,x:206,y:62,a:-2.4,vx:-9,vy:7,turn:0,trail:[],t:0,lit:0},small=document.createElement('canvas');small.width=small.height=46
  {const g=small.getContext('2d',{willReadFrequently:true});g.drawImage(earth,20,19,672,679,0,0,46,46);const d=g.getImageData(0,0,46,46),pal=[[10,24,96],[16,60,170],[40,120,210],[60,120,56],[150,120,60],[220,232,240]];for(let i=0;i<d.data.length;i+=4){const x=(i/4)%46-22.5,y=Math.floor(i/184)-22.5;if(x*x+y*y>22.4*22.4){d.data[i+3]=0;continue}let b=0,m=1e9;pal.forEach((c,k)=>{const q=(c[0]-d.data[i])**2+(c[1]-d.data[i+1])**2+(c[2]-d.data[i+2])**2;if(q<m){m=q;b=k}});d.data.set([...pal[b],255],i)}g.putImageData(d,0,0)}
  const at=i=>[Math.round(148+STARS[i][0]*82),Math.round(66-STARS[i][1]*50)]
  s.draw=(g,t)=>{
    const dt=Math.min(.25,Math.max(0,t-s.t));s.t=t;g.fillStyle='#000';g.fillRect(0,0,W,H)
    for(const [x,y,k] of far){g.fillStyle=k>.7?'#bcd0ff':'#6474a4';g.fillRect(Math.round(W/2+x*140),Math.round(H/2-y*102),1,1)}
    STARS.forEach((q,i)=>{const [x,y]=at(i),z=q[2]>.8?1:0,tw=Math.sin(t*3+i*2)>.86;g.fillStyle=tw?'#fff':'#ffe98a';g.fillRect(x,y,2,2);if(z){g.fillRect(x-2,y,6,1);g.fillRect(x,y-2,1,6)}})
    const X=70,Y=150;g.drawImage(small,X-23,Y-23)
    if(s.on){s.a+=s.turn*dt*2.6;const dx=X-s.x,dy=Y-s.y,r=Math.max(20,Math.hypot(dx,dy)),pull=5200/(r*r);s.vx+=(dx/r*pull+Math.cos(s.a)*5)*dt;s.vy+=(dy/r*pull+Math.sin(s.a)*5)*dt;const v=Math.hypot(s.vx,s.vy);if(v>34){s.vx*=34/v;s.vy*=34/v}
      s.x+=s.vx*dt;s.y+=s.vy*dt;if(r<=27){const n=[-dx/r,-dy/r],k=s.vx*n[0]+s.vy*n[1];if(k<0){s.vx-=1.7*k*n[0];s.vy-=1.7*k*n[1]}s.x=X+n[0]*27.5;s.y=Y+n[1]*27.5}s.x=(s.x+W)%W;s.y=(s.y+H)%H;s.trail.push([s.x,s.y]);if(s.trail.length>54)s.trail.shift()}
    s.trail.forEach(([x,y],i)=>{if(i%3===0){g.fillStyle=i>30?'#e0752a':'#6a3a26';g.fillRect(Math.round(x),Math.round(y),1,1)}})
    g.save();g.translate(Math.round(s.x),Math.round(s.y));g.rotate(s.a+Math.PI/2);g.fillStyle='#f4f4f4';g.fillRect(-1,-6,3,10);g.fillRect(0,-8,1,3);g.fillStyle='#e04030';g.fillRect(-4,1,3,4);g.fillRect(2,1,3,4);if(s.on&&Math.sin(t*30)>-.3){g.fillStyle='#ffd040';g.fillRect(-1,5,3,3)}g.restore()
    g.fillStyle='#84ffc8';g.font='bold 11px monospace';g.fillText('S K Y',12,18);g.fillText('FUEL '+'|'.repeat(6+Math.round(4*Math.sin(t*.05)**2)),190,206)
  }
  return s
}
