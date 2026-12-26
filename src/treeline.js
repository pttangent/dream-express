import * as T from 'three'
import {random} from './plan.js'
// A wood as a long lens sees it from a mile off: crowns one behind the other, each a heap of leaves
// with the light on one shoulder, and between them it is dark.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(c,a=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,v))|0).join(',')},${a})`
export function treeline(seed,{haze=[170,186,196],far=.0,w=2048,h=256,tall=1,palms=5}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),r=random(seed),put=(x,f)=>{for(const o of [0,-w,w])if(x+o>-80&&x+o<w+80)f(x+o)}
  const leaf=(x,y,s,k,hue)=>{const base=[[58,74,38],[70,82,44],[48,66,40],[80,84,48],[62,70,34]][hue],c=mix(mix([30,38,27],base,Math.min(1,k*1.35)),[196,196,128],Math.max(0,k-.62)*1.1);g.fillStyle=css(mix(c,haze,far),.92);g.beginPath();g.ellipse(x,y,s*(.8+.7*r()),s*(.5+.4*r()),r()*3,0,6.3);g.fill()}
  const crown=(x,y,R,H,hue)=>{const lobes=Array.from({length:6+Math.floor(r()*5)},()=>{const a=r()*6.28,q=Math.sqrt(r())*.72;return [Math.cos(a)*q*R,Math.sin(a)*q*H,R*(.32+.30*r())]}).sort((a,b)=>a[1]-b[1]);g.strokeStyle=css(mix([40,34,28],haze,far),.8);g.lineWidth=1.6;put(x,X=>{g.beginPath();g.moveTo(X,h);g.lineTo(X+(r()-.5)*4,y);g.stroke()})
    for(const [lx,ly,lr] of lobes){const n=Math.round(lr*lr*.34);for(let i=0;i<n;i++){const a=r()*6.28,q=Math.sqrt(r()),dx=Math.cos(a)*q,dy=Math.sin(a)*q,k=.42-.26*dy-.17*dx+.10*(1-q)+(r()-.5)*.30-.16*(ly/H);put(x+lx+dx*lr*1.12,X=>leaf(X,y+ly+dy*lr*.86,1.1+r()*1.7,k,hue))}}}
  g.fillStyle=css(mix([22,30,20],haze,far));g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=3)g.lineTo(x,h-h*tall*(.52+.06*Math.sin(x/w*6.283*5)+.05*Math.sin(x/w*6.283*13+1))-r()*5);g.lineTo(w,h);g.fill()
  const n=Math.round(w/7);for(let j=0;j<3;j++)for(let i=0;i<n/3;i++){const R=(17+r()*20)*(.8+.2*j/2),x=r()*w,top=h*tall*(.70-.15*j)*(.82+.24*r()+.13*Math.sin(x/w*6.283*4+seed)+.07*Math.sin(x/w*6.283*11));crown(x,h-top,R,R*(.62+.3*r()),Math.floor(r()*5))}
  for(let i=0;i<palms;i++){const x=r()*w,y=h-h*tall*(.70+.22*r());put(x,X=>{g.strokeStyle=css(mix([92,84,70],haze,far));g.lineWidth=2.4;g.beginPath();g.moveTo(X,h);g.quadraticCurveTo(X+3,(h+y)/2,X,y);g.stroke();for(let k=0;k<26;k++){const a=-3.4+k/25*3.7,l=13+r()*8;g.strokeStyle=css(mix([58+r()*50,76+r()*44,36],haze,far),.9);g.lineWidth=1.3;g.beginPath();g.moveTo(X,y);g.quadraticCurveTo(X+Math.cos(a)*l*.7,y+Math.sin(a)*l*.9-3,X+Math.cos(a)*l,y+Math.sin(a)*l*.6+7);g.stroke()}})}
  // scrub along the foot of it
  for(let i=0;i<w*2.6;i++){const x=r()*w,k=r();put(x,X=>leaf(X,h-r()*r()*h*.20*tall,1+r()*1.5,.15+.5*k*r(),Math.floor(r()*5)))}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;return t
}
export function wood(scene,seed,{x=0,y=0,z,width,height,...o}){
  const map=treeline(seed,o);map.repeat.x=width/(height*8);const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.12,fog:false,toneMapped:false,color:new T.Color(1.35,1.35,1.3)}));m.position.set(x,y+height/2,z);scene.add(m);return m
}
// Grass, mown and not, as flat as it is there: seen along the ground it is all streaks
export function field(scene,{y,w,d,seed=2,base=[92,104,58],dry=[150,140,92],tile=60,z=0}){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=random(seed);g.fillStyle=css(base);g.fillRect(0,0,512,512)
  for(let i=0;i<260;i++){const x=r()*512,y=r()*512,R=20+r()*80,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,css(r()>.5?dry:mix(base,[40,54,30],.7),.30));q.addColorStop(1,css(base,0));g.fillStyle=q;g.fillRect(0,0,512,512)}
  for(let i=0;i<15000;i++){g.fillStyle=css(mix(r()>.55?dry:[44,60,30],base,r()),.5);g.fillRect(r()*512,r()*512,1+r()*2,1+r()*3)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w/tile,d/tile);t.anisotropy=16;const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:t}));m.position.set(0,y,z);scene.add(m);return m
}
