// What one has seen on the way here. While one walks, the picture on the page is kept now and then, very small: sixteen moments to a
// carriage. It stays in this page's memory only; nothing is saved, and nothing is sent.
const W=320,H=240,N=16
export const ORDER=[1,3,2,4,5,6,7,9]          // whose moments the sets show, in the order of the train
// One reel is kept apart: a second and a half at a time, as long as somebody else is there too
const FW=240,FH=180,CLIP=10,CLIPS=6
const sheets=new Map(),stay=new Map(),reel={c:null,n:0,every:4600,start:-1e9,shot:0,last:0},dot=typeof document==='undefined'?null:Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true})
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const crop=(g,src,x,y)=>{const s=Math.min(src.width/4,src.height/3);if(s>0)g.drawImage(src,(src.width-s*4)/2,(src.height-s*3)/2,s*4,s*3,x,y,W,H)}
// where in the other version one can see what is different
export const TELL={1:[0,1,2,5,8,10],3:[0,1,2],2:[0,1,2,3],4:[0,1,4,5,8,10],5:[0,1,2,5,10],6:[0,1,4,5,9],7:[0,1,4,5,9],9:[0,1,9,10,11]}
const recorded=new Map()
const fetchSheet=n=>recorded.has(n)?null:new Promise(done=>{const i=new Image();i.onload=()=>{const c=canvas(W*4,H*4);c.getContext('2d').drawImage(i,0,0);recorded.set(n,c);done()};i.onerror=done;i.src=import.meta.env.BASE_URL+'demo/'+n+'.webp'})
export const tape={
  white:false,            // one is walking out into the light
  watch(src,id,ms,company=false){
    if(!ORDER.includes(id))return
    const [d,l]=stay.get(id)||[0,ms];stay.set(id,[d+Math.min(200,ms-l),ms]);if(company)this.film(src,ms)
    let s=sheets.get(id);if(!s)sheets.set(id,s={c:canvas(W*4,H*4),n:0,every:900,last:-1e9});if(ms-s.last<s.every)return
    const g=s.c.getContext('2d');s.last=ms
    // when it is full every second one is let go, and one looks half as often: a long stay is remembered no better than a short one
    if(s.n===N){const o=canvas(W*4,H*4);o.getContext('2d').drawImage(s.c,0,0);for(let i=0;i<N/2;i++){const j=2*i;g.drawImage(o,(j%4)*W,(j>>2)*H,W,H,(i%4)*W,(i>>2)*H,W,H)}s.n=N/2;s.every*=2}
    crop(g,src,(s.n%4)*W,(s.n>>2)*H);s.n++
  },
  count:id=>sheets.get(id)?.n||0,
  film(src,ms){
    const r=reel;r.c??=canvas(FW*CLIP,FH*CLIPS)
    if(r.shot===0){if(ms-r.start<r.every)return;r.start=ms;r.last=-1e9
      if(r.n===CLIPS){const o=canvas(FW*CLIP,FH*CLIPS);o.getContext('2d').drawImage(r.c,0,0);const g=r.c.getContext('2d');for(let i=0;i<CLIPS/2;i++)g.drawImage(o,0,2*i*FH,FW*CLIP,FH,0,i*FH,FW*CLIP,FH);r.n=CLIPS/2;r.every*=2}}
    if(ms-r.last<130)return
    r.last=ms;const s=Math.min(src.width/4,src.height/3);if(s>0)r.c.getContext('2d').drawImage(src,(src.width-s*4)/2,(src.height-s*3)/2,s*4,s*3,r.shot*FW,r.n*FH,FW,FH)
    if(++r.shot===CLIP){r.shot=0;r.n++}
  },
  // What one would go back to: the afternoon with somebody else in it, or the place where one stayed longest.
  // -> how long it runs, in seconds, and how to draw it at any moment
  fond(){
    const N0=reel.n;if(N0>=2)return {id:4,kind:'film',long:N0*CLIP/4.5,draw(g,w,h,at){
      const f=at*4.5,c=Math.min(N0-1,Math.floor(f/CLIP)),k=f-c*CLIP,i=Math.min(CLIP-1,Math.floor(k)),put=(c,i,a)=>{g.globalAlpha=a;g.drawImage(reel.c,i*FW,c*FH,FW,FH,0,0,w,h)}
      put(c,i,1);if(i<CLIP-1)put(c,i+1,k-i);if(k>CLIP-2)put((c+1)%N0,0,(k-CLIP+2)/2);g.globalAlpha=1}}
    const most=[...stay].filter(([id])=>this.count(id)>5).sort((a,b)=>b[1][0]-a[1][0])[0]?.[0],s=most?sheets.get(most).c:recorded.get('4');if(!s)return null
    const n=most?sheets.get(most).n:N,LONG=3.4;return {id:most||4,kind:'stills',long:n*LONG,draw(g,w,h,at){
      const q=at/LONG,i=Math.min(n-1,Math.floor(q)),k=q-i,put=(i,z,a)=>{const m=.05*z;g.globalAlpha=a;g.drawImage(s,(i%4+m)*W,((i>>2)+m)*H,W*(1-2*m),H*(1-2*m),0,0,w,h)}
      put(i,k*.6+.4,1);if(k>.72)put((i+1)%n,(k-.72)*.6,(k-.72)/.28);g.globalAlpha=1}}
  },
  // Everything on one sheet: three rows to a carriage. As one saw it; and then, from one and the same place, as it was and as it also was.
  // One's own moments were seen from wherever one stood, so there is nothing to hold them against: a set that has been turned shows the pair
  async atlas(small=false){
    await Promise.all(ORDER.flatMap(id=>[fetchSheet(id+'b'),fetchSheet(''+id)]))
    const R=ORDER.length,z=small?.5:1,c=canvas(W*N*z,H*R*3*z),g=c.getContext('2d');g.scale(z,z);const lay=(src,n,row,pick)=>{for(let i=0;i<N&&src;i++){const j=pick(i);g.drawImage(src,(j%4)*W,(j>>2)*H,W,H,i*W,row*H,W,H)}}
    ORDER.forEach((id,r)=>{const own=this.count(id)>5&&sheets.get(id),t=TELL[id];lay(own?own.c:recorded.get(''+id),16,r,i=>i%(own?own.n:N));const same=i=>t.includes(i)?i:t[i%t.length];lay(recorded.get(''+id),16,R+r,same);lay(recorded.get(id+'b')||recorded.get(''+id),16,2*R+r,same)})
    dot.drawImage(c,0,0,W*N*z,H*R*z,0,0,1,1);const m=[...dot.getImageData(0,0,1,1).data].slice(0,3).map(v=>(v/255)**2.2)
    return {canvas:c,mean:m}
  }
}
// One's own eyes, a little late
export function delay(seconds=6,rate=8){
  const n=Math.max(1,Math.round(seconds*rate)),ring=Array.from({length:n},()=>canvas(W,H)),out=canvas(W,H),o=out.getContext('2d');let i=0,filled=0,last=0
  return {canvas:out,push(src,ms){if(ms-last<1000/rate)return false;last=ms;if(filled>=n)o.drawImage(ring[i],0,0);crop(ring[i].getContext('2d'),src,0,0);i=(i+1)%n;filled=Math.min(n,filled+1);return filled>=n},get ready(){return filled>=n}}
}
