import * as T from 'three'
import {shells} from './webcoreShell.js'

// The see-through things: modelled in tools/webcore/goods.js, printed here, made of webcoreShell.js.
const SHEET=1024,CELLS={white:[0,0,8,8],green:[16,0,336,336],blue:[360,0,336,336],vhs:[16,344,360,150],lcdpet:[384,344,96,96],lcdgame:[488,344,120,120],floppy0:[16,504,160,130],floppy1:[184,504,160,130],floppy2:[352,504,160,130],cassette:[520,504,220,140],keys:[752,504,150,200],perf:[16,650,256,256]}
function print(){
  const c=document.createElement('canvas');c.width=c.height=SHEET;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,SHEET,SHEET);let k=11;const r=()=>{k=(k*16807)%2147483647;return k/2147483647}
  const on=(n,f)=>{const [x,y,w,h]=CELLS[n];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()},R=(f,x,y,w,h)=>{g.fillStyle=f;g.fillRect(x,y,w,h)}
  // a board: ground plane, tracks at right angles and forty-five degrees, holes with a rim of tin
  for(const [n,a,b,l] of [['green','#0f6b43','#0a5233','#2c9a63'],['blue','#1c4fae','#153c8a','#4d86e6']])on(n,(w,h)=>{R(a,0,0,w,h);for(let i=0;i<16;i++)R(b,r()*w,r()*h,20+r()*70,20+r()*60);g.lineCap='round';g.lineJoin='round'
    for(let i=0;i<64;i++){let x=r()*w,y=r()*h;const m=1+Math.floor(r()*4),dir=Math.floor(r()*4),len=20+r()*70,bend=(r()<.5?1:-1)*(8+r()*14);g.strokeStyle=l;g.lineWidth=1.3;for(let q=0;q<m;q++){const o=q*3.4;g.beginPath();if(dir%2){g.moveTo(x+o,y);g.lineTo(x+o,y+len);g.lineTo(x+o+bend,y+len+Math.abs(bend));g.lineTo(x+o+bend,y+len*2)}else{g.moveTo(x,y+o);g.lineTo(x+len,y+o);g.lineTo(x+len+Math.abs(bend),y+o+bend);g.lineTo(x+len*2,y+o+bend)}g.stroke()}}
    for(let i=0;i<210;i++){const x=r()*w,y=r()*h,q=1.6+r()*1.4;g.fillStyle='#cfd2c4';g.beginPath();g.arc(x,y,q,0,7);g.fill();g.fillStyle='#0b1a14';g.beginPath();g.arc(x,y,q*.4,0,7);g.fill()}
    g.fillStyle='rgba(240,246,240,.75)';for(let i=0;i<26;i++){g.fillRect(r()*w,r()*h,4+r()*9,1.6)}})
  const hand=(x,y,w,n,d,c,t=2)=>{g.strokeStyle=c;g.lineWidth=t;g.lineCap='round';for(let i=0;i<n;i++){let u=x;const end=x+w*(i===n-1?.6:.95);while(u<end){const l=7+r()*18;g.beginPath();g.moveTo(u,y+i*d);for(let q=0;q<l;q+=3)g.lineTo(u+q,y+i*d+(r()-.5)*d*.45);g.stroke();u+=l+6}}}
  on('vhs',(w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#0b1c86');q.addColorStop(.6,'#2a5cf0');q.addColorStop(1,'#a6d6ff');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='italic 700 44px Georgia,serif';g.fillText('La Prisonnière',18,56);g.font='600 16px "Helvetica Neue",Arial';g.fillText('120',w-52,28);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.moveTo(18,84+i*22);g.lineTo(w-18,84+i*22);g.stroke()}hand(22,79,150,1,22,'#fff',2)})
  on('lcdpet',(w,h)=>{R('#b9c4ae',0,0,w,h);g.strokeStyle='#aab69f';g.lineWidth=.6;for(let i=0;i<=w;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}['....XXXX....','..XXXXXXXX..','.XX.XXXX.XX.','.XXXXXXXXXX.','.XXXX..XXXX.','..XXXXXXXX..','...XX..XX...'].forEach((s,j)=>[...s].forEach((c,i)=>c==='X'&&R('#27301f',24+i*4,38+j*4,3.6,3.6)));for(let i=0;i<4;i++){R('#6d7a63',10+i*22,8,8,8);R('#6d7a63',10+i*22,80,8,8)}})
  on('lcdgame',(w,h)=>{R('#a9b48a',0,0,w,h);const S=8;for(const [x,y,n] of [[1,13,5],[7,13,7],[1,12,3],[5,12,2],[9,12,5],[2,11,2],[10,11,3],[6,5,3],[7,4,1]])for(let i=0;i<n;i++){R('#2c3622',x*S+i*S,y*S,S-1,S-1);R('#7d8a63',x*S+i*S+2,y*S+2,S-5,S-5)}R('#6f7b58',0,0,4,h);R('#6f7b58',w-4,0,4,h)})
  for(let i=0;i<3;i++)on('floppy'+i,(w,h)=>{R('#fbfaf6',0,0,w,h);R(['#2f62c8','#7a4fc8','#d8436e'][i],0,0,w,16);g.strokeStyle='#c6cbdb';for(let j=0;j<4;j++){g.beginPath();g.moveTo(8,42+j*22);g.lineTo(w-8,42+j*22);g.stroke()}hand(12,37,120,1+i%2,22,['#26356e','#3a2464','#26356e'][i],2);g.fillStyle='#6f49c4';if(i!==1)for(let q=0;q<5;q++){const a=q*1.257-1.57;g.beginPath();g.ellipse(w-24+7*Math.cos(a),h-24+7*Math.sin(a),7,4.6,a,0,7);g.fill()}})
  on('cassette',(w,h)=>{R('#e6ebf6',0,0,w,h);R('#3a66e0',10,14,w-20,40);hand(20,34,150,1,20,'#fff',2.4);R('#1a1c26',54,64,w-108,34);R('#f4f4f6',70,70,22,22);R('#f4f4f6',w-92,70,22,22)})
  on('keys',(w,h)=>{R('#fff',0,0,w,h);[...'123456789*0#'].forEach((s,i)=>{g.fillStyle='#23356c';g.font='600 30px "Helvetica Neue",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(s,(i%3+.5)*50,(Math.floor(i/3)+.53)*50)})})
  on('perf',(w,h)=>{R('#8fa6cc',0,0,w,h);g.fillStyle='#10162c';for(let j=0;j<21;j++)for(let i=0;i<21;i++){const x=(i+.5+(j%2)*.5)*w/21,y=(j+.5)*h/21;if(Math.hypot(x-w/2,y-h/2)<w*.47){g.beginPath();g.arc(x,y,3.6,0,7);g.fill()}}})
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;return t
}
export async function goods(){
  const raw=await fetch(import.meta.env.BASE_URL+'webcore/goods.bin').then(r=>r.arrayBuffer()),b=new Uint8Array(raw)
  // some servers unpack it on the way, some do not
  const buf=b[0]===31&&b[1]===139?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw
  const size=new DataView(buf).getUint32(0,true),heads=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size))),from=4+size,dress=shells(print()),all={}
  const open=h=>{const g=new T.BufferGeometry(),[p,n,u,c,m,i]=h.at.map(v=>v+from),raw=new Int16Array(buf,p,h.n*4),P=new Float32Array(h.n*3);for(let j=0;j<h.n;j++)for(let k=0;k<3;k++)P[j*3+k]=raw[j*4+k]/32767*h.k+h.c[k]
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,n,h.n*4),4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(buf,u,h.n*2),2,true));g.setAttribute('color',new T.BufferAttribute(new Uint16Array(buf,c,h.n*4),4,true));g.setAttribute('mat',new T.BufferAttribute(new Uint8Array(buf,m,h.n*4),4,true));g.setIndex(new T.BufferAttribute(h.wide?new Uint32Array(buf,i,h.i):new Uint16Array(buf,i,h.i),1));g.computeBoundingBox();g.computeBoundingSphere();return g}
  for(const h of heads)all[h.name]={solid:h.solid&&open(h.solid),shell:h.shell&&open(h.shell)}
  return {names:heads.map(h=>h.name),make(name,ground,lit){if(!all[name])throw Error('No '+name);return dress(name,all[name],ground,lit)},
    // half sizes and middle, for whatever has to weigh and catch it
    size(name){const b=new T.Box3();for(const g of Object.values(all[name]))if(g)b.union(g.boundingBox);return [b.getSize(new T.Vector3()).multiplyScalar(.5),b.getCenter(new T.Vector3())]}}
}
