import * as T from 'three'
import route from '../route.json'
import {printed,language,t,words} from './sceneText.js'
import {notices} from './notices.js'
import {paint} from './qr.js'
import {isOpen,WAKE,STOPS,stop as stop_} from './curation.js'
import {BILL} from './foyerPlan.js'
import {picture} from './download.js'

// The printed matter of the waiting car, drawn when it is needed, so that it never disagrees with
// which carriages are open. Sizes in millimetres; q is pixels to one of them.
const serif='"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif',sans='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',mono='"SFMono-Regular",Consolas,monospace'
const PAPER='#ece6d6',INK='#22303a',RED='#a8402c',GREEN='#2f5a48',num=n=>String(n).padStart(2,'0')
const photo=name=>picture('waiting-car/'+name+'.jpg').catch(()=>null)

function press(w,h,q,draw){
  const tex=printed(Math.round(w*q),Math.round(h*q),g=>{g.scale(q,q);draw(g,w,h)})
  tex.anisotropy=8;return tex
}
function type(g,str,x,y,size,{face=serif,weight=500,color=INK,space=0,align='left',max}={}){
  str=t(str)
  g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign='left';g.letterSpacing=space*size+'px'
  let w=g.measureText(str).width-space*size;if(max&&w>max){size*=max/w;g.font=weight+' '+size+'px '+face;g.letterSpacing=space*size+'px';w=g.measureText(str).width-space*size}
  g.fillText(str,align==='center'?x-w/2:align==='right'?x-w:x,y);g.letterSpacing='0px';return w
}
// Chinese breaks anywhere except before its punctuation; Latin words stay whole
function flow(g,str,x,y,width,size,lead,opt={}){
  str=t(str)
  g.font=(opt.weight||400)+' '+size+'px '+(opt.face||sans);let line='',n=0
  const out=()=>{type(g,line.trimEnd(),x,y+n*lead,size,{face:sans,weight:400,max:width,...opt});n++;line=''}
  for(const p of str.match(/[A-Za-z0-9.\-()]+\s?|./gu)||[]){if(g.measureText(line+p).width>width&&!/^[，。、：；」』！？]/.test(p))out();line+=p}
  if(line)out();return y+n*lead
}
// tall text, read from the top down
const column=(g,str,x,y,size,opt={})=>[...str].forEach((c,i)=>type(g,c,x,y+size*(.86+i*1.10),size,{align:'center',...opt}))
function cover(g,img,x,y,w,h,fx=.5,fy=.5){
  if(!img)return false
  const k=Math.max(w/img.width,h/img.height),a=w/k,b=h/k;g.drawImage(img,(img.width-a)*fx,(img.height-b)*fy,a,b,x,y,w,h);return true
}
const age=(g,w,h)=>{let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle='rgba(90,70,40,.05)';for(let i=0;i<120;i++)g.fillRect(r()*w,r()*h,.3+r()*1.2,.3+r()*.8);const e=g.createLinearGradient(0,0,0,h);e.addColorStop(0,'rgba(70,55,30,.10)');e.addColorStop(.12,'rgba(70,55,30,0)');e.addColorStop(.9,'rgba(70,55,30,0)');e.addColorStop(1,'rgba(70,55,30,.08)');g.fillStyle=e;g.fillRect(0,0,w,h)}

function travel(g,x,w,h,id,img){
  const [en,name,line,,pal]=route[id-1]
  g.save();g.beginPath();g.rect(x,0,w,h);g.clip()
  if(!cover(g,img,x,0,w,h)){g.fillStyle=pal[1];g.fillRect(x,0,w,h)}
  let e=g.createLinearGradient(0,h*.58,0,h);e.addColorStop(0,'rgba(8,14,20,0)');e.addColorStop(1,'rgba(8,14,20,.72)');g.fillStyle=e;g.fillRect(x,h*.5,w,h*.5)
  e=g.createLinearGradient(x+w,0,x+w*.62,0);e.addColorStop(0,'rgba(8,14,20,.58)');e.addColorStop(1,'rgba(8,14,20,0)');g.fillStyle=e;g.fillRect(x+w*.6,0,w*.4,h)
  if(language!=='en')column(g,t(name),x+w-48,22,Math.min(62,210/t(name).length),{weight:600,color:'#fbf8ee'})
  type(g,num(stop_(id)),x+24,58,38,{face:mono,weight:400,color:'#fbf8ee'})
  type(g,en,x+24,h-70,27,{weight:600,color:'#fbf8ee',space:.04});flow(g,line,x+24,h-42,w-48,16,20,{color:'#f1ede0'})
  g.restore()
}

// Of a carriage that is not open yet there is no picture: a plain sheet in its colour, and what is to be said
function later(g,x,w,h,id){
  const [,name,,,pal]=route[id-1],c=new T.Color(pal[1]).lerp(new T.Color('#46504f'),.80).multiplyScalar(.80)
  g.fillStyle='#'+c.getHexString();g.fillRect(x,0,w,h);const m=16;g.strokeStyle='rgba(251,248,238,.38)';g.lineWidth=1.2;g.strokeRect(x+m,m,w-2*m,h-2*m)
  type(g,num(stop_(id)),x+34,64,34,{face:mono,weight:400,color:'rgba(251,248,238,.72)'})
  type(g,'策展中',x+w/2,h/2+24,66,{weight:600,align:'center',color:'#fbf8ee',space:language==='zh-Hant'?.22:.02,max:w-90})
  type(g,name,x+w/2,h-42,21,{align:'center',color:'rgba(251,248,238,.66)',space:.08,max:w-90})
}
export async function posters({mobile=false,onward=null}={}){
  const pics=Object.fromEntries(await Promise.all(['train',...STOPS.filter(isOpen)].map(async k=>[k,await photo(k)]))),q=mobile?.95:1.7,W=BILL.w*1000,H=BILL.h*1000,all=[]
  const bill=draw=>{const t=press(W,H,q,draw);all.push(t);return t}
  const sheet=(g,x,w,color=PAPER)=>{g.fillStyle=color;g.fillRect(x,0,w,H)}
  const pairs=[]
  for(let i=0;i<STOPS.length;i+=2){
    const left=STOPS[i],right=STOPS[i+1]
    const key=id=>isOpen(id)?'room'+id:'soon',half=(g,x,w,h,id)=>isOpen(id)?travel(g,x,w,h,id,pics[id]):later(g,x,w,h,id)
    pairs.push({left:key(left),right:key(right),map:bill((g,w,h)=>{
      g.fillStyle='#14191c';g.fillRect(0,0,w,h);half(g,0,w/2-1,h,left);half(g,w/2+1,w/2-1,h,right)
    })})
  }
  const info=[
    // what this is
    {left:'about',right:'about',map:bill((g,w,h)=>{
      const n=notices.about;sheet(g,0,w);cover(g,pics.train,0,0,w*.60,h,.35,.5)||(g.fillStyle='#8fb0cc',g.fillRect(0,0,w*.6,h))
      const x=w*.60+42;type(g,n.title,x,112,78,{weight:700,space:.10,max:w-x-34});if(language!=='en')type(g,'DREAM EXPRESS',x+2,146,17,{face:mono,weight:400,space:.30,color:RED})
      g.fillStyle=INK;g.fillRect(x,168,w-x-42,.8);let y=flow(g,n.lead,x,202,w-x-40,21,30,{face:serif,weight:600})
      flow(g,n.text[0],x,y+10,w-x-40,15.5,24,{color:'#45525a'});type(g,'2026',w-40,h-24,14,{face:mono,weight:400,align:'right',color:'#6c746f'});age(g,w,h)})},
    // what the word means
    {left:'core',right:'core',map:bill((g,w,h)=>{
      const n=notices.core;sheet(g,0,w,'#e9e4d8');g.fillStyle=GREEN;g.fillRect(0,0,h*1.02,h)
      type(g,words('核','core','コア'),h*.51,h*.69,words(215,108,135),{weight:700,align:'center',color:'#f0ead8'});if(language!=='en')type(g,'-core',h*.51,h*.92,30,{weight:500,align:'center',color:'#cfe0cb',space:.06})
      const x=h*1.02+46;type(g,n.title,x,82,46,{max:w-x-42,weight:700,space:.06});let y=flow(g,n.lead,x,128,w-x-46,22,32,{face:serif,weight:600,color:GREEN})
      for(const s of n.text)y=flow(g,s,x,y+10,w-x-46,17,24,{color:'#38444b'});age(g,w,h)})},
    {left:'walk',right:'stamps',map:bill((g,w,h)=>{
      const n=notices.walk,m=notices.stamps,half=w*.59;sheet(g,0,w)
      type(g,n.title,34,58,34,{weight:700,max:half-70})
      g.fillStyle=GREEN;g.fillRect(34,78,half-68,1)
      n.steps.forEach(([a,b],i)=>{
        const y=115+i*62
        type(g,a,34,y,18,{color:GREEN,weight:700,max:98})
        flow(g,b,146,y,half-170,15,19)
      })
      sheet(g,half,w-half,'#e2d9c2')
      type(g,m.title,half+24,58,32,{weight:700,max:w-half-48})
      flow(g,m.lead,half+24,96,w-half-48,16,21)
      STOPS.forEach((id,i)=>{
        const x=half+24+(i%2)*(w-half-36)/2,y=158+41*Math.floor(i/2)
        type(g,num(i+1),x,y,16,{face:mono,color:isOpen(id)?RED:'#aaa391'})
        type(g,route[id-1][1],x+32,y,19,{max:138,color:isOpen(id)?INK:'#aaa391'})
      })
      age(g,w,h)
    })}
  ]
  // Six hangers. All ten destinations face boarding passengers, with reading material on the reverse.
  const bills=[info[0],...pairs],backs=[info[1],pairs[0],pairs[1],pairs[2],pairs[3],info[2]]
  const plate=(w,h,k,draw)=>{const t=press(w,h,k,draw);all.push(t);return t}
  // the line: every stop, the open ones filled in
  const line=plate(1360,235,mobile?.7:1.15,(g,w,h)=>{
    g.fillStyle='#e8e6dc';g.fillRect(0,0,w,h);g.fillStyle=GREEN;g.fillRect(0,0,w,20);g.fillStyle='#c9622b';g.fillRect(0,20,w,7)
    const x0=70,x1=w-70,y=112,at=i=>x0+(x1-x0)*i/11;g.fillStyle='#c9622b';g.fillRect(x0,y-5,w-x0,10)
    // beyond the last open stop the line is only pencilled in
    const far=STOPS.filter(isOpen).length;if(far<STOPS.length){const x=at(far)+10;g.fillStyle='#e8e6dc';g.fillRect(x,y-6,w-x,12);g.fillStyle='#b9b4a5';for(let i=x+6;i<x1;i+=16)g.fillRect(i,y-2,9,4)}
    const stop=(x,name,on,n)=>{g.fillStyle=on?'#f5f2e8':'#d5d1c4';g.strokeStyle=on?INK:'#98958a';g.lineWidth=on?5:3;g.beginPath();g.arc(x,y,on?14:10,0,7);g.fill();g.stroke();type(g,name,x,y+52,on?31:26,{max:100,face:sans,weight:on?700:400,align:'center',color:on?INK:'#8a877c',max:(x1-x0)/11-8});if(n)type(g,n,x,y-28,19,{face:mono,weight:400,align:'center',color:on?INK:'#98958a'})}
    stop(at(0),'月臺',true);STOPS.forEach((n,i)=>stop(at(i+1),route[n-1][1],isOpen(n),num(i+1)));stop(at(11),'夢醒',isOpen(WAKE))
  })
  const next=plate(780,150,mobile?.8:1.3,(g,w,h)=>{
    g.fillStyle='#f0ede2';g.fillRect(0,0,w,h);g.fillStyle=GREEN;g.fillRect(0,0,178,h)
    type(g,'下一節',89,90,42,{face:sans,weight:600,align:'center',color:'#f3efdf',max:155})
    const r=route[(onward||STOPS[0])-1]
    type(g,r[1],214,102,74,{face:sans,weight:700,max:language==='en'?528:315})
    if(language!=='en')type(g,r[0],w-30,98,30,{face:sans,align:'right',color:'#5b665f',max:200})
  })
  const card=(key,color)=>plate(364,515,mobile?2:3,(g,w,h)=>{const n=notices[key];g.fillStyle=PAPER;g.fillRect(0,0,w,h);g.fillStyle=color;g.fillRect(0,0,w,92);type(g,n.title,30,62,36,{max:language==='en'?304:205,weight:700,color:'#f5f0e2',space:.04});if(language!=='en')type(g,n.en,w-28,60,14,{max:94,weight:500,align:'right',color:'#f5f0e2'})
    let y=flow(g,n.lead,30,132,w-60,18.5,28,{face:serif,weight:600});for(const s of n.text){y+=9;g.fillStyle=color;if(key==='notice')g.fillRect(30,y-9,5,5);y=flow(g,s,key==='notice'?46:30,y,w-(key==='notice'?76:60),15.5,23,{color:'#38444b'})}
    // the codes along the lower edge
    n.codes?.forEach((q,i,l)=>{const s=138,x=30+(i+.5)*(w-60)/l.length;paint(g,q,x-s/2,h-s-52,s);type(g,q.name,x,h-26,17,{align:'center',weight:600,max:130})})
    age(g,w,h)})
  return {bills,backs,line,next,notice:card('notice',RED),credits:card('credits',INK),dispose:()=>all.forEach(t=>t.dispose())}
}
