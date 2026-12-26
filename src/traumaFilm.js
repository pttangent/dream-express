// "What Katy Did", the picture on the hanging classroom television. A silent cut-paper
// film drawn here frame by frame: nothing is taken from any existing adaptation.
const W=320,H=240,INK='#17121a'
const lerp=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
function limb(c,pts,w){
  c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(...pts[0])
  for(const p of pts.slice(1))c.lineTo(...p)
  c.stroke()
}
// A paper figure: feet at the origin, one unit tall. Long legs, long plait.
function katy(c,x,y,s,{step=0,bow=0,sit=0,arms=0,face=1,tall=1}={}){
  c.save();c.translate(x,y);c.scale(s*face,s);c.fillStyle=c.strokeStyle=INK
  const hip=-.50*tall,top=-.80*tall
  if(sit){limb(c,[[0,hip],[.20,hip+.02],[.25+.12*sit,hip+.27],[.33+.12*sit,hip+.28]],.045);limb(c,[[0,hip],[.17,hip+.05],[.20+.1*sit,hip+.30],[.28+.1*sit,hip+.31]],.045)}
  else for(const k of [-1,1]){const a=k*step*.17;limb(c,[[0,hip],[a*.7,hip/2+.01],[a,-.02],[a+.055,-.01]],.042)}
  c.save();c.translate(0,hip);c.rotate(bow*.75);c.translate(0,-hip)
  c.beginPath();c.moveTo(-.045,top+.05);c.lineTo(.05,top+.05);c.quadraticCurveTo(.06,hip-.06,.15,hip+.17);c.lineTo(-.14,hip+.17);c.quadraticCurveTo(-.05,hip-.08,-.045,top+.05);c.fill()
  const hy=top-.075
  for(const k of [-1,1])limb(c,arms?[[k*.03,top+.08],[k*.09,top-.02],[k*.10,top-.16]]:[[k*.03,top+.09],[k*.065+step*k*.05,top+.22],[k*.05-step*k*.09,top+.34]],.028)
  c.save();c.translate(.01,hy);c.rotate(bow*.5)
  c.beginPath();c.ellipse(0,0,.057,.068,0,0,7);c.fill();c.beginPath();c.moveTo(.05,-.01);c.lineTo(.075,.012);c.lineTo(.048,.03);c.fill()
  limb(c,[[-.04,.0],[-.075-.02*Math.sin(step*3),.08],[-.065-.05*sit,.20]],.026);limb(c,[[-.062-.05*sit,.21],[-.10-.05*sit,.23]],.02)
  c.restore();c.restore();c.restore()
}
function small(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=c.strokeStyle=INK
  for(const k of [-1,1])limb(c,[[0,-.3],[k*Math.sin(t*7+x)*.10,-.02]],.06)
  c.beginPath();c.moveTo(-.05,-.72);c.lineTo(.05,-.72);c.lineTo(.19,-.24);c.lineTo(-.19,-.24);c.fill()
  c.beginPath();c.arc(0,-.84,.115,0,7);c.fill();c.restore()
}
function sky(c,a,b){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)}
function hills(c,y,shade,off=0){c.fillStyle=shade;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=8)c.lineTo(x,y+Math.sin((x+off)*.017)*13+Math.sin((x+off)*.041+2)*5);c.lineTo(W,H);c.fill()}
function tree(c,x,y,s){
  c.strokeStyle=c.fillStyle=INK;limb(c,[[x,y],[x+3*s,y-34*s],[x-1*s,y-62*s]],7*s);limb(c,[[x+2*s,y-38*s],[x+30*s,y-66*s],[x+66*s,y-70*s]],4*s)
  for(let i=0;i<26;i++){const a=i*2.4,r=(10+i*1.35)*s;c.beginPath();c.ellipse(x+8*s+Math.cos(a)*r*1.25,y-76*s+Math.sin(a)*r*.6,7*s,3.4*s,a,0,7);c.fill()}
}
function card(c,lines,t){
  c.fillStyle='#120e14';c.fillRect(0,0,W,H);c.strokeStyle='#d9cdb8';c.lineWidth=1.5;c.strokeRect(17,17,W-34,H-34);c.lineWidth=.6;c.strokeRect(22,22,W-44,H-44)
  c.fillStyle='#efe4cd';c.textAlign='center';c.globalAlpha=ease(t*2.2)
  lines.forEach(([s,z],i)=>{c.font=`${z>24?'bold ':''}${z}px Georgia,serif`;c.fillText(s,W/2,H/2+(i-(lines.length-1)/2)*(z+13)+5)});c.globalAlpha=1
}
const swing=(c,cx,py,len,a,f)=>{
  c.save();c.translate(cx,py);c.rotate(a);c.strokeStyle=INK;c.lineWidth=1.6
  for(const k of [-7,7]){c.beginPath();c.moveTo(k,0);c.lineTo(k,len);c.stroke()}
  c.fillStyle=INK;c.fillRect(-11,len,22,3.5);f?.();c.restore()
}
const scenes=[
  [4,(c,t)=>card(c,[['WHAT',20],['KATY DID',38]],t)],
  [8,(c,t)=>{
    sky(c,'#d9c7a6','#f0dfbf');hills(c,150,'#b59f86',t*9);hills(c,176,'#7d6a63',t*18)
    const x=lerp(-20,W*.60,clamp(t/6.2)),duck=ease((t-4.7)/1.1)
    c.fillStyle=INK;c.fillRect(0,206,W,34);c.fillRect(206,98,114,110);c.beginPath();c.moveTo(194,100);c.lineTo(262,52);c.lineTo(326,100);c.fill()
    c.fillStyle='#f3dcae';c.fillRect(214,128,34,78);c.fillRect(276,122,22,24);c.fillStyle=INK;c.fillRect(286,122,2,24);c.fillRect(276,133,22,2)
    for(let i=0;i<4;i++)small(c,x-34-i*24,206,46,t+i)
    katy(c,x,207,124,{step:t<6.2?Math.sin(t*6):0,bow:duck*.95})
  }],
  // the shadow that reaches the ceiling
  [6,(c,t)=>{
    sky(c,'#e8d3a6','#cdb088');c.fillStyle='#8f7660';c.fillRect(0,196,W,44)
    const g=1+ease(t/5)*.85;c.save();c.globalAlpha=.34;katy(c,206,206,176*g,{tall:1.08,bow:ease((t-3)/2)*.9});c.restore()
    c.fillStyle=INK;c.fillRect(0,0,W,18);katy(c,112,212,128,{step:.25*Math.sin(t*2),bow:ease((t-2.4)/2)*.62})
  }],
  // the swing: higher, and higher, and then only the swing
  [13,(c,t)=>{
    sky(c,'#bcd0cf','#f3e2bd');c.fillStyle='#fbf3d8';c.beginPath();c.arc(238,70,22,0,7);c.fill()
    hills(c,168,'#9aa38c',40);hills(c,194,'#5d5f58',90);tree(c,58,226,2.1)
    const fall=t>9.2,amp=fall?.95*Math.exp(-(t-9.2)*.42):lerp(.16,.98,ease(t/8.6)),a=amp*Math.sin(t*2.25)
    swing(c,176,62,104,a,fall?null:()=>katy(c,0,104+60,118,{sit:clamp(.4+a),arms:1}))
    if(t>9.1&&t<9.35){c.fillStyle='#f6ecd2';c.fillRect(0,0,W,H)}
  }],
  // a row of smaller bones, counted one at a time
  [8,(c,t)=>{
    sky(c,'#1d2a38','#0f161f');const n=Math.min(24,Math.floor(t*4.3))
    for(let i=0;i<24;i++){
      const u=i/23,y=20+u*196,x=160+17*Math.sin(u*6.4+.5),w=11+u*13,h=6.4
      c.fillStyle=i<n?'#dfeaf0':'#33475a';c.beginPath();c.roundRect(x-w/2,y,w,h,2.4);c.fill();c.fillRect(x-w/2-6,y+2.2,w+12,1.7);c.fillRect(x+w/2,y+3,8,2.4)
    }
  }],
  // she stands up. The picture has to make room for her
  [11,(c,t)=>{
    const z=lerp(1.72,1,ease((t-4.2)/4.6)),up=ease((t-.6)/3.2)
    c.save();c.translate(W/2,H*.93);c.scale(z,z);c.translate(-W/2,-H*.93)
    sky(c,'#e9b99c','#f7e6c2');c.fillStyle='#fff3d2';c.beginPath();c.arc(96,118,30,0,7);c.fill();hills(c,176,'#b99a8c',10);hills(c,204,'#6d5f62',60)
    for(let i=0;i<5;i++)small(c,56+i*52+(i>1?34:0),222,42,.2)
    katy(c,168,223,168,{bow:(1-up)*1.05,step:.12});c.restore()
    if(z>1.01){c.fillStyle=INK}
  }]
]
export const LENGTH=scenes.reduce((s,[d])=>s+d,0)
export function film(){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d');let last=-1
  // time in seconds; returns true when a new frame has been exposed
  function expose(time){
    const n=Math.floor(time*12);if(n===last)return false;last=n
    let t=(n/12)%LENGTH,k=0;while(t>=scenes[k][0])t-=scenes[k++][0]
    c.save();c.globalAlpha=1;c.translate(Math.sin(n*12.9)*.5,Math.sin(n*7.7)*.8);scenes[k][1](c,t,n);c.restore()
    const cut=Math.min(1,t*5,(scenes[k][0]-t)*5);if(cut<1){c.fillStyle=`rgba(10,8,12,${1-cut})`;c.fillRect(0,0,W,H)}
    // projector wear: a hair, dust, flicker
    c.fillStyle=`rgba(255,244,220,${.03+.035*Math.abs(Math.sin(n*3.1))})`;c.fillRect(0,0,W,H)
    c.strokeStyle='rgba(30,20,20,.28)';c.lineWidth=.7;const sx=(n*n*.37)%W;if(n%5<2){c.beginPath();c.moveTo(sx,0);c.lineTo(sx+3,H);c.stroke()}
    for(let i=0;i<6;i++){c.fillStyle=i%2?'rgba(255,250,235,.5)':'rgba(20,14,16,.5)';c.fillRect((n*73.3+i*97)%W,(n*41.7+i*61)%H,1.4,1.4)}
    const g=c.createRadialGradient(W/2,H/2,70,W/2,H/2,215);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,4,10,.62)');c.fillStyle=g;c.fillRect(0,0,W,H)
    return true
  }
  return {canvas,expose}
}
