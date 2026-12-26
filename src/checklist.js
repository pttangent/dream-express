import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {objects} from './objects.js'
import {crayon,waxy} from './craft.js'
// A list, in pictures, on a sheet torn from a pad. What is done gets its tick by itself, in red
// crayon, with the sound of it. There is one on the console and one on the box by the door, drawn by
// the same hand: whoever has seen the first can read the second.
const ink='#2b2b30',ring=(g,x,y,R,c=ink,w=7,s=1)=>crayon(g,Array.from({length:20},(_,i)=>{const a=i/19*6.5+s;return [x+R*Math.cos(a)*(1+.04*Math.sin(3*a+s)),y+R*Math.sin(a)]}),c,w,3,s),poly=(g,p,c=ink,w=7,s=1)=>crayon(g,[...p,p[0]],c,w,3,s)
export const DRAW={
  bear(g){ring(g,0,8,46,'#8a5a2c',9,2);ring(g,-34,-36,17,'#8a5a2c',8,3);ring(g,34,-36,17,'#8a5a2c',8,4);ring(g,0,24,18,'#8a5a2c',6,5);g.fillStyle=ink;for(const x of [-16,16]){g.beginPath();g.arc(x,-2,5.5,0,6.3);g.fill()}g.beginPath();g.arc(0,16,6,0,6.3);g.fill();crayon(g,[[-9,30],[0,35],[9,30]],ink,4,2,7)},
  wing(g){poly(g,[[-44,34],[-40,-20],[36,-40],[46,-20],[30,22]],'#8a6a3c',8,2);crayon(g,[[-30,6],[34,-14]],'#b5281f',8,3,3)},
  helmet(g){crayon(g,Array.from({length:14},(_,i)=>{const a=Math.PI+i/13*Math.PI;return [44*Math.cos(a),12+48*Math.sin(a)]}),'#77787c',9,3,2);crayon(g,[[-46,12],[46,12]],'#77787c',8,3,4);crayon(g,[[-30,12],[-20,34],[20,34],[30,12]],'#2458a6',7,3,5)},
  torch(g){poly(g,[[-46,-11],[12,-11],[12,11],[-46,11]],'#b5281f',8,2);poly(g,[[12,-20],[28,-24],[28,24],[12,20]],ink,7,3);for(const a of [-.5,0,.5])crayon(g,[[36,22*a],[54,46*a]],'#e0a013',7,3,4)},
  go(g){ring(g,0,6,34,'#b5281f',16,2);ring(g,0,6,20,'#c4281c',15,5);for(let i=0;i<7;i++){const a=-2.9+i*.44;crayon(g,[[48*Math.cos(a),6+48*Math.sin(a)],[62*Math.cos(a),6+62*Math.sin(a)]],'#e0a013',7,3,i)}},
  caps(g){ring(g,-22,0,19,'#77787c',9,2);ring(g,24,0,19,'#e0a013',9,3)},
  ball(g){for(const [x,y,c,s] of [[-21,6,'#c4281c',2],[22,-6,'#2458a6',5]]){ring(g,x,y,23,c,8,s);ring(g,x,y,14,c,8,s+1)}},
  bricks(g){poly(g,[[-42,4],[-4,4],[-4,40],[-42,40]],'#b5281f',8,2);poly(g,[[4,4],[42,4],[42,40],[4,40]],'#2458a6',8,3);poly(g,[[-20,-38],[18,-38],[18,-2],[-20,-2]],'#3d8a52',8,4)},
  truck(g){poly(g,[[-46,-14],[10,-14],[10,16],[-46,16]],'#2458a6',8,2);poly(g,[[14,-30],[38,-30],[46,-6],[46,16],[14,16]],'#b5281f',8,3);ring(g,-28,28,11,ink,7,4);ring(g,28,28,11,ink,7,5)},
  rings(g){for(let i=0;i<5;i++)crayon(g,[[-40+7*i,34-16*i],[40-7*i,34-16*i]],['#b5281f','#e0a013','#3d8a52','#2458a6','#b5281f'][i],12,3,i)}
}
// across: how many side by side. done: ticked already, from before
export function checklist(parent,{matrix,w,h,across,rows,done=[],tape=[],title,words}){
  const root=new T.Group();root.applyMatrix4(matrix);root.name='Loose list';parent.add(root)
  const W=Math.round(1024*Math.min(1,w/h)),H=Math.round(W*h/w),cw=W/across,down=Math.ceil(rows.length/across),top=title?H*.17:H*.05,ch=(H-top-H*.03)/down,made={},state=Object.fromEntries(rows.map(k=>[k,done.includes(k)?1:0])),seed=Object.fromEntries(rows.map((k,i)=>[k,i*3+2]))
  let G;const wide=ch>0&&cw>ch*1.35
  const paint=(g,W,H)=>{
    const local=s=>({'BEFORE LIFTOFF':label('起飛前','BEFORE LIFTOFF','離陸前'),'KEEP':label('留下','KEEP','とっておく'),'wing on':label('裝上機翼','wing on','翼をつける'),'bear in':label('小熊就座','bear in','クマを乗せる'),'helmet on':label('戴上頭盔','helmet on','ヘルメット'),'GO!':label('出發！','GO!','出発！')})[s]||s
    G=g;g.globalAlpha=1;g.fillStyle='#f3edd9';g.fillRect(0,0,W,H);g.strokeStyle='#9fb6cf';g.lineWidth=2;for(let y=H*.06;y<H;y+=H/13){g.globalAlpha=.55;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.globalAlpha=.6;g.strokeStyle='#d98f8f';g.beginPath();g.moveTo(W*.045,0);g.lineTo(W*.045,H);g.stroke();g.globalAlpha=1
    if(title){g.fillStyle=ink;g.globalAlpha=.86;g.font='bold '+Math.round(Math.min(H*.105,W/title.length*1.42))+'px "Bradley Hand","Segoe Print","Comic Sans MS",cursive';g.textAlign='center';g.fillText(local(title),W/2,H*.125,W*.88);g.textAlign='left';g.globalAlpha=1}
    rows.forEach((k,i)=>{if(words){const y=top+(i+.5)*ch;g.fillStyle='#2458a6';g.globalAlpha=.88;g.textAlign='center';g.font='bold '+Math.round(ch*.52)+'px "Comic Sans MS","Bradley Hand",cursive';g.fillText(String(i+1),W*.125,y+ch*.17);g.fillStyle=ink;g.font='bold '+Math.round(ch*.20)+'px "Comic Sans MS","Bradley Hand",cursive';g.fillText(local(words[k]),W*.375,y+ch*.455);g.textAlign='left';g.globalAlpha=1}const x=(i%across+.5)*cw,y=top+(Math.floor(i/across)+.5)*ch,s=Math.min(cw,ch)/(wide?122:176);g.save();g.translate(words?W*.375:wide?x-cw*.16:x,words?y-ch*.10:wide?y:y-ch*.13);g.scale(words?s*.80:s,words?s*.80:s);DRAW[k](g);g.restore();const b=Math.min(cw,ch)*(wide?.25:.15),bx=wide?x+cw*.27:x,by=wide?y:y+ch*.35;made[k]=[bx,by,b];poly(g,[[bx-b,by-b],[bx+b,by-b*1.04],[bx+b*.97,by+b],[bx-b*1.02,by+b*.97]],ink,5,seed[k]);if(state[k])tick(g,k,1)})
  }
  function tick(g,k,f){const [x,y,b]=made[k],P=[[x-b*.95,y-b*.10],[x-b*.15,y+b*.85],[x+b*1.55,y-b*1.7]],n=24,L=[];for(let i=0;i<=n*f;i++){const t=i/n*2,j=t<1?0:1,u=Math.min(1,t-j);L.push([P[j][0]+(P[j+1][0]-P[j][0])*u,P[j][1]+(P[j+1][1]-P[j][1])*u])}if(L.length>1)crayon(g,L,'#c4281c',Math.max(12,b*.42),4,seed[k])}
  const map=printed(W,H,paint);map.anisotropy=8
  // paper that has been carried in a pocket: it does not lie quite flat
  const geo=new T.PlaneGeometry(w,h,18,18),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/w,y=p.getY(i)/h;p.setZ(i,.0011+.0016*Math.exp(-(((x-.02)/.035)**2))+.0014*Math.exp(-(((y+.03)/.035)**2))+.0050*Math.max(0,x+y-.72)**1.4+.0006*Math.sin(x*9+y*7))}geo.computeVertexNormals()
  const sheet=new T.Mesh(geo,new T.MeshStandardMaterial({name:'Writing pad',map,roughness:.86,side:T.DoubleSide}));sheet.name='Loose list sheet';sheet.receiveShadow=true;root.add(sheet)
  const tp=objects(root,'List tape');for(const [x,y,a] of tape)tp.box(0xe3d5a6,x*w,y*h,.0022,.042,.017,.0004,0,'fabric',[0,0,a]);tp.finish()
  let now=null,t=0;const queue=[]
  return {root,sheet,state,get busy(){return !!now||queue.length>0},done:k=>state[k]===1,mark(k,on){if(on&&!state[k]&&!queue.includes(k)&&now!==k)queue.push(k);else if(!on&&(state[k]||now===k)){if(now===k)now=null;state[k]=0;paint(G,W,H);map.needsUpdate=true}},
    // returns the name of the tick that has just begun
    tick(dt){let begun=null;if(!now&&queue.length){now=queue.shift();t=0;begun=now}if(now){t=Math.min(1,t+dt/.42);const f=t<.3?t*1.0:.3+(t-.3);paintTick(now,f);if(t>=1){state[now]=1;now=null}}return begun}}
  function paintTick(k,f){tick(G,k,f);map.needsUpdate=true}
}
