// node tools/webcore-pages.mjs : draws every page into public/webcore/pages.webp and src/webcoreAtlas.js
import fs from 'node:fs'
import {chromium} from 'playwright'
import {LEFT,RIGHT,FRONT_PAGES,BACK_PAGES,CHILDREN,CHILD,LIT} from '../src/webcoreLayout.js'
const SIZE=4096,GAP=8,want=new Map(),cells={}
const ask=(id,w,h,ppc)=>{if(id.startsWith('pic:'))return;if(want.has(id))throw Error('A page hangs twice: '+id);cells[id]=[w,h];want.set(id,[Math.round(w*ppc),Math.round(h*ppc)])}
const PPC=+process.env.PPC||236 // pixels in 0.6 m: dots of 2 cm have to stay round
for(const {panels} of [LEFT,RIGHT])for(const p of panels)ask(p.page,p.w,p.h,PPC)
for(const id of [...FRONT_PAGES,...BACK_PAGES])ask(id,2.87,2,PPC)
Object.values(CHILDREN).flat().forEach(id=>ask(id,...CHILD,PPC))
const list=[...want].sort((a,b)=>b[1][1]-a[1][1]||b[1][0]-a[1][0]),sky=[[0,0,SIZE]],rect={}
for(const [id,[w,h]] of list){ // skyline, lowest place first
  const W=w+GAP,H=h+GAP;let best=null
  for(let i=0;i<sky.length;i++){const x=sky[i][0];if(x+W>SIZE)break;let y=0;for(let j=i;j<sky.length&&sky[j][0]<x+W;j++)y=Math.max(y,sky[j][1]);if(!best||y<best[1])best=[x,y]}
  const [x,y]=best;if(y+H>SIZE)throw Error('Picture is full at '+id);rect[id]=[x+GAP/2,y+GAP/2,w,h]
  const next=[];for(const [a,t,b] of sky){if(a<x)next.push([a,t,Math.min(b,x)]);if(b>x+W)next.push([Math.max(a,x+W),t,b])}next.push([x,y+H,x+W]);sky.length=0;sky.push(...next.sort((a,b)=>a[0]-b[0]))
}
const top=Math.ceil(Math.max(...sky.map(s=>s[1]))/8)*8
const IMG=Object.fromEntries(fs.readdirSync('tools/webcore/prints').filter(f=>f.endsWith('.png')).map(f=>[f.slice(0,-4),'data:image/png;base64,'+fs.readFileSync('tools/webcore/prints/'+f).toString('base64')]))
fs.mkdirSync('.work/pages',{recursive:true})
fs.writeFileSync('.work/pages/all.html',`<!doctype html><meta charset=utf8><style>body{margin:0;background:#060b3a}canvas{position:absolute}</style><body>${Object.entries(rect).map(([id,[x,y,w,h]])=>`<canvas data-p="${id}" width=${w} height=${h} style="left:${x}px;top:${y}px;box-shadow:0 0 0 ${GAP/2}px #060b3a"></canvas>`).join('')}<script>const SRC=${JSON.stringify(IMG)},IMG={};${fs.readFileSync('tools/webcore/prints.js','utf8')};(async()=>{for(const k in SRC){IMG[k]=new Image();IMG[k].src=SRC[k];await IMG[k].decode()}window.HOLES=draw(false);document.body.dataset.done=1})()</script>`)
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:SIZE,height:SIZE}});p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
await p.goto('file://'+process.cwd()+'/.work/pages/all.html');await p.waitForSelector('body[data-done]',{state:'attached',timeout:25000})
const clip={x:0,y:0,width:SIZE,height:top},holes=await p.evaluate(()=>window.HOLES),png=await p.screenshot({path:'.work/pages/all.png',clip})
await p.evaluate(()=>{document.body.style.background='transparent';for(const c of document.querySelectorAll('canvas'))c.style.boxShadow='none';draw(true)});const still=await p.screenshot({path:'.work/pages/still.png',clip,omitBackground:true})
const q=await b.newPage(),out=await q.evaluate(async([src,rect,cells,over])=>{
  const pack=async s=>{const i=new Image();i.src=s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);const a=new Uint8Array(await(await new Promise(r=>c.toBlob(r,'image/webp',.93))).arrayBuffer());let t='';for(let j=0;j<a.length;j+=32768)t+=String.fromCharCode(...a.subarray(j,j+32768));return btoa(t)}
  const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0)
  const m=document.createElement('canvas');m.width=m.height=8;const k=m.getContext('2d',{willReadFrequently:true}),mean={},lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4
  for(const [id,r] of Object.entries(rect)){k.imageSmoothingQuality='high';k.drawImage(i,...r,0,0,8,8);const d=k.getImageData(0,0,8,8).data,s=[0,0,0];for(let j=0;j<256;j+=4)for(let n=0;n<3;n++)s[n]+=lin(d[j+n])/64;mean[id]=s.map(v=>+v.toFixed(3))}
  const blob=await new Promise(r=>c.toBlob(r,'image/webp',.90)),a=new Uint8Array(await blob.arrayBuffer());let t='';for(let j=0;j<a.length;j+=32768)t+=String.fromCharCode(...a.subarray(j,j+32768));// what each 0.3 m of a page looks like, and what it gives off: bright and coloured pixels shine, grey ones hardly
  const glow={};for(const [id,r] of Object.entries(rect)){const nx=Math.max(1,Math.round(cells[id][0]*2)),ny=Math.max(1,Math.round(cells[id][1]*2)),S=8;m.width=nx*S;m.height=ny*S;const q=m.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(i,...r,0,0,nx*S,ny*S);const d=q.getImageData(0,0,nx*S,ny*S).data,o=[nx,ny]
    for(let y=ny-1;y>=0;y--)for(let x=0;x<nx;x++){const a=[0,0,0,0,0,0];for(let v=0;v<S;v++)for(let u=0;u<S;u++){const j=((y*S+v)*nx*S+x*S+u)*4,c=[lin(d[j]),lin(d[j+1]),lin(d[j+2])],hi=Math.max(...c),sat=hi?1-Math.min(...c)/hi:0,e=Math.min(1,Math.max(0,(hi-.12)/.55)),k=e*e*(3-2*e)*(.4+.6*sat);c.forEach((w,n)=>{a[n]+=w/S/S;a[n+3]+=w*k/S/S})}o.push(...a.map(v=>+v.toFixed(3)))}glow[id]=o}
  return {mean,glow,data:btoa(t),over:await pack(over)}
},['data:image/png;base64,'+png.toString('base64'),rect,cells,'data:image/png;base64,'+still.toString('base64')])
fs.writeFileSync('public/webcore/pages.webp',Buffer.from(out.data,'base64'))
fs.writeFileSync('public/webcore/over.webp',Buffer.from(out.over,'base64'))
fs.writeFileSync('src/webcoreAtlas.js',`// Written by tools/webcore-pages.mjs. page: [x, y, width, height, mean colour] in a picture of ATLAS by HIGH\nexport const ATLAS=${SIZE},HIGH=${top}\n// the free part of a window\nexport const HOLES=${JSON.stringify(holes)}\nexport const PAGES=${JSON.stringify(Object.fromEntries(Object.entries(rect).map(([id,r])=>[id,[...r,...out.mean[id]]]))).replaceAll('],','],\n')}\n`)
fs.writeFileSync('src/webcoreGlow.js',`// Written by tools/webcore-pages.mjs. For each page, in tiles of 0.3 m from the lower left: colour, then light given off\n// Which pages are screens that are switched on. The others are lit like paper: that is where the shade comes from\nexport const LIT=new Set(${JSON.stringify(LIT)})\nexport const GLOW=${JSON.stringify(out.glow).replaceAll('],','],\n')}\n`)
console.log(want.size,'pages, filled to',top,...['pages','over'].map(n=>(fs.statSync(`public/webcore/${n}.webp`).size/1e6).toFixed(2)+' MB'));await b.close()
