// The creatures of the game in the handheld, as such things were drawn for a screen of four greys around 1998: on their feet, half turned,
// lit from the upper left with one step of grey for the shade, and seen from behind in a small picture blown up to twice its size.
// Each is modelled once from round pieces along bones and then taken down to dots, so that front and back belong together.
// A bone: [grey 0-3, from [x,y,z], to [x,y,z], thick at the start, thick at the end, name of the part]. x to its left, y up, z to the front
export const KINDS={
  // a hare that sleeps too little
  hare:{type:0,hp:50,atk:50,def:40,spd:62,turn:.75,moves:['bite','kick','nap','glare'],bones:[
    [0,[0,15,-7],[0,17,5],9,8,'b'],[0,[0,26,12],[0,25,16],8,6.6,'h'],[1,[-3.5,32,10],[-8,49,3],2.6,3.0,'e1'],[1,[3.5,32,10],[10,47,-1],2.6,3.0,'e2'],[0,[-6,10,-8],[-7,6,-3],7.4,5,'l1'],[0,[6,10,-8],[7,6,-3],7.4,5,'l2'],[0,[-7,3,-3],[-7,2.4,5],3,2.6,'f1'],[0,[7,3,-3],[7,2.4,5],3,2.6,'f2'],[0,[-5,12,9],[-5,2,12],3,2.4,'a1'],[0,[5,12,9],[5,2,12],3,2.4,'a2'],[0,[0,17,-16],[0,18,-17],4.4,4,'t']],eyes:[[-4.6,28,18.6],[4.6,28,18.6]],nose:[0,24.6,22.6],angry:1},
  // a swallow with its wings half open
  bird:{type:1,hp:44,atk:52,def:38,spd:66,turn:.85,moves:['peck','gust','glare','dive'],bones:[
    [0,[0,16,2],[0,22,5],8.4,7,'b'],[2,[0,20,-5],[0,24,2],7,6.4,'k'],[2,[0,32,8],[0,32,9],7.4,7,'h'],[3,[0,30.5,15],[0,29.5,21],2.4,.6,'m'],[2,[-7,24,0],[-22,32,-10],4,2.6,'w1'],[2,[-22,32,-10],[-25,16,-16],3.4,1.2,'w1'],[2,[7,24,0],[22,32,-10],4,2.6,'w2'],[2,[22,32,-10],[25,16,-16],3.4,1.2,'w2'],[2,[-2,15,-9],[-7,7,-26],3,1,'t1'],[2,[2,15,-9],[7,7,-26],3,1,'t2'],[3,[-3,9,3],[-3.4,2,5],1.3,1.3,'l1'],[3,[3,9,3],[3.4,2,5],1.3,1.3,'l2'],[3,[-3.4,1.6,5],[-4.4,1.4,10],1.2,.9,'l1'],[3,[3.4,1.6,5],[4.4,1.4,10],1.2,.9,'l2']],eyes:[[-4.4,33.4,14],[4.4,33.4,14]],angry:1},
  // a bulb that has put out leaves and roots
  bulb:{type:2,hp:52,atk:46,def:52,spd:34,turn:.6,moves:['tackle','vine','seed','nap'],bones:[
    [1,[0,12,0],[0,14,0],12,11,'b'],[1,[0,20,0],[0,27,0],7,3,'b'],[2,[0,27,0],[-9,40,4],2.4,4.0,'v1'],[2,[-9,40,4],[-20,42,8],4.0,.8,'v1'],[2,[0,27,0],[8,42,-3],2.4,4.0,'v2'],[2,[8,42,-3],[21,41,-6],4.0,.8,'v2'],[2,[0,27,0],[1,46,-1],2.2,1,'v3'],[0,[-7,4,6],[-12,1.6,10],3,1.2,'r1'],[0,[7,4,6],[12,1.6,10],3,1.2,'r2'],[0,[0,3,9],[1,1.4,15],3,1.2,'r3'],[0,[-8,4,-5],[-14,1.6,-7],3,1.2,'r4']],eyes:[[-5,15.4,10.4],[5,15.4,10.4]],mouth:[0,10,12.6,5],angry:1},
  // a frog, sitting
  frog:{type:1,hp:58,atk:44,def:48,spd:42,turn:.7,moves:['tackle','splash','sing','dive'],bones:[
    [1,[0,12,-5],[0,17,6],12,10.4,'b'],[0,[0,10,6],[0,14,11],9,7.4,'u'],[1,[-7,26,8],[-7,27,9],4.6,4.4,'o1'],[1,[7,26,8],[7,27,9],4.6,4.4,'o2'],[1,[-11,9,-6],[-15,14,1],7,3.6,'l1'],[1,[11,9,-6],[15,14,1],7,3.6,'l2'],[1,[-15,14,1],[-13,3,4],3.6,2.2,'l1'],[1,[15,14,1],[13,3,4],3.6,2.2,'l2'],[1,[-13,2,4],[-15,1.4,12],2.2,1.4,'f1'],[1,[13,2,4],[15,1.4,12],2.2,1.4,'f2'],[1,[-7,11,11],[-7,2,14],2.6,2,'a1'],[1,[7,11,11],[7,2,14],2.6,2,'a2']],eyes:[[-7.4,27.6,12.4],[7.4,27.6,12.4]],mouth:[0,19,16,9],spots:1},
  // a set that has grown legs
  tv:{type:3,hp:50,atk:54,def:58,spd:28,turn:.55,moves:['tackle','shock','noise','glare'],box:[2,[0,23,0],[17,13,11],'b'],pane:[-3.5,23,11.2,10,8.6],bones:[[3,[-2,36,0],[-13,52,-3],.8,.8,'n1'],[3,[2,36,0],[12,50,-3],.8,.8,'n2'],[1,[-11,12,4],[-14,2,7],2.6,2.2,'l1'],[1,[11,12,4],[14,2,7],2.6,2.2,'l2'],[1,[-11,12,-5],[-14,2,-8],2.6,2.2,'l3'],[1,[11,12,-5],[14,2,-8],2.6,2.2,'l4']],angry:1},
  // a beetle with a lamp on its tail
  beetle:{type:3,hp:46,atk:56,def:50,spd:50,turn:.95,moves:['bite','shock','flash','tackle'],bones:[
    [2,[0,14,-7],[0,16,2],11,10,'b'],[0,[0,12,-17],[0,11,-22],6.4,5,'t'],[3,[0,15,10],[0,14,14],7,5.6,'h'],[3,[-4,17,17],[-9,28,22],1.4,.8,'n1'],[3,[4,17,17],[9,28,22],1.4,.8,'n2'],[3,[-3,11,18],[-7,8,25],1.8,.7,'j1'],[3,[3,11,18],[7,8,25],1.8,.7,'j2'],...[[-1,6],[-1,-1],[-1,-9],[1,6],[1,-1],[1,-9]].flatMap(([s,z],i)=>[[3,[s*8,11,z],[s*17,13,z+2],1.6,1.3,'q'+i],[3,[s*17,13,z+2],[s*20,2,z+3],1.3,.9,'q'+i]])],eyes:[[-4.6,16.6,17.4],[4.6,16.6,17.4]],seam:1},
  // a sheep of cloud
  sheep:{type:0,hp:64,atk:38,def:50,spd:32,turn:.8,moves:['tackle','sing','nap','kick'],bones:[
    [0,[-7,19,-9],[-7,20,-8],8,8,'b'],[0,[7,19,-9],[7,20,-8],8,8,'b'],[0,[-7,19,3],[-7,20,4],8,8,'b'],[0,[7,19,3],[7,20,4],8,8,'b'],[0,[0,26,-9],[0,26,3],8.4,8.4,'b'],[0,[0,30,9],[0,31,10],6.4,6,'c'],[2,[0,24,13],[0,20,20],5.4,3.6,'h'],[2,[-5,26,12],[-12,23,11],2,1.4,'e1'],[2,[5,26,12],[12,23,11],2,1.4,'e2'],[3,[-7,11,4],[-7,2,5],2.2,2,'l1'],[3,[7,11,4],[7,2,5],2.2,2,'l2'],[3,[-7,11,-10],[-7,2,-10],2.2,2,'l3'],[3,[7,11,-10],[7,2,-10],2.2,2,'l4']],eyes:[[-3.8,25,17],[3.8,25,17]],curls:1},
  // a snail under half a moon
  snail:{type:2,hp:56,atk:42,def:62,spd:20,turn:.95,moves:['tackle','seed','vine','sing'],bones:[
    [0,[0,4,-17],[0,4,12],2.6,4.4,'b'],[0,[0,6,12],[0,18,16],4.2,4.6,'b'],[1,[0,19,-5],[0,20,-5],13,13,'s'],[0,[-3,22,17],[-6,33,20],1.4,1.1,'o1'],[0,[3,22,17],[6,33,20],1.4,1.1,'o2'],[0,[-6,34,20],[-6,34.4,20.4],2.6,2.4,'o1'],[0,[6,34,20],[6,34.4,20.4],2.6,2.4,'o2']],eyes:[[-6.4,34.4,22.2],[6.4,34.4,22.2]],spiral:1,mouth:[0,15.4,20.4,3]}}
export const GREY=['#f8f8f8','#a8a8a8','#585858','#080808']
const cache=new Map()
// 56 dots from the front, 28 from behind
export function critter(kind,back=false){
  const key=kind+back;if(cache.has(key))return cache.get(key)
  const K=KINDS[kind],N=back?28:56,scale=back?.62:1,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),yaw=back?Math.PI+K.turn*.7:K.turn,cy=Math.cos(yaw),sy=Math.sin(yaw),tilt=.16,ct=Math.cos(tilt),st=Math.sin(tilt)
  // to the screen: x to the right, y down, z towards the eye
  const see=([x,y,z])=>{const X=x*cy-z*sy,Z=x*sy+z*cy;return [N/2+X*scale,(back?N+3:53)-(y*ct-Z*st)*scale,(Z*ct+y*st)*scale]}
  const id=Array(N*N).fill(null),Z=new Float32Array(N*N).fill(-1e9),tone=new Uint8Array(N*N),lit=new Float32Array(N*N),L=[-.50,-.68,.54]
  const ball=(X,Y,D,r,grey,name,mark)=>{const R=Math.ceil(r)+1;for(let y=Math.max(0,Math.floor(Y-R));y<Math.min(N,Y+R);y++)for(let x=Math.max(0,Math.floor(X-R));x<Math.min(N,X+R);x++){const u=(x+.5-X)/r,v=(y+.5-Y)/r,q=1-u*u-v*v;if(q<=0)continue;const h=Math.sqrt(q),z=D+h*r,i=y*N+x;if(z<=Z[i])continue;Z[i]=z;id[i]=name;const d=u*L[0]+v*L[1]+h*L[2];lit[i]=d;tone[i]=Math.min(3,Math.max(0,grey+(d<(grey===0?-.12:.10)?1:0)+(grey===0&&d<-.55?1:0)-(grey===2&&d>.88||grey===1&&d>.80||grey===3&&d>.93?1:0)));if(mark){const m=mark(x+.5-X,y+.5-Y,h*r,r);if(m!=null)tone[i]=m}}}
  if(K.box){const [grey,[x0,y0,z0],[a,b,d],name]=K.box,s=.5/scale;for(const [ax,ay,az,n] of [[0,1,2,[0,0,1]],[0,1,2,[0,0,-1]],[2,1,0,[1,0,0]],[2,1,0,[-1,0,0]],[0,2,1,[0,1,0]]]){const H=[a,b,d];for(let u=-H[ax];u<=H[ax];u+=s)for(let v=-H[ay];v<=H[ay];v+=s){const q=[0,0,0];q[ax]=u;q[ay]=v;q[az]=n[az]*H[az];if(ax===0&&ay===1&&Math.abs(u)>a-1.6&&Math.abs(v)>b-1.6)continue;const [X,Y,D]=see([x0+q[0],y0+q[1],z0+q[2]]),x=Math.floor(X),y=Math.floor(Y),i=y*N+x;if(x<0||y<0||x>=N||y>=N||D<=Z[i])continue;Z[i]=D;id[i]=name+n.join();tone[i]=n[1]?0:n[2]?1:2
        if(K.pane&&n[2]===1){const [px,py,,pw,ph]=K.pane,e=Math.abs((u-px)/pw)**4+Math.abs((q[1]+y0-py)/ph)**4;if(e<1){id[i]='pane';tone[i]=3;const fx=(u-px),fy=q[1]+y0-py;for(const w of [-4,4])if(Math.abs(fx-w)<1.5&&fy>-1.6+(w<0?-1:1)*(fx-w)*-.9&&fy<2.6-(w<0?1:-1)*-(fx-w)*.0)tone[i]=0;if(Math.abs(fy+4)<.8&&Math.abs(fx)<4.4&&Math.floor(fx+9)%3)tone[i]=0}else if(u>8&&(Math.hypot(u-12,q[1]-4)<2.1||Math.hypot(u-12,q[1]+2.5)<2.1))tone[i]=3;else if(u>9&&q[1]<-6&&Math.floor(q[1]+20)%2)tone[i]=2}}}}
  for(const [grey,p,q,r0,r1,name] of K.bones){const n=Math.max(1,Math.ceil(Math.hypot(...p.map((v,i)=>v-q[i]))*scale/.8));for(let k=0;k<=n;k++){const t=k/n,w=p.map((v,i)=>v+(q[i]-v)*t),[X,Y,D]=see(w);let mark=null
      if(K.spiral&&name==='s')mark=(x,y,h,r)=>{const e=Math.hypot(x,y)/r,a=Math.atan2(y,x);const f=((e*2.6+a/6.283)%1+1)%1;return e<.96&&f<.20?3:null}
      if(K.curls&&name==='b')mark=(x,y,h,r)=>{const e=Math.hypot(x-1,y+1);return e>r*.34&&e<r*.34+.95&&x+y<r*.35?2:null}
      ball(X,Y,D,Math.max(.75,(r0+(r1-r0)*t)*scale),grey,name,mark)}}
  // lines: black where it ends, thinner on the lit side; a dark one where a part goes behind another
  const out=new Uint8Array(tone);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(!id[i])continue;let end=0,behind=false;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,j=Y*N+X;if(X<0||Y<0||X>=N||Y>=N){if(Y<N)end=2;continue}if(!id[j])end=Math.max(end,a+b<0?1:2);else if(id[j]!==id[i]&&Z[j]>Z[i]+1.4*scale)behind=true}
    if(end===2)out[i]=3;else if(end===1)out[i]=lit[i]>.62&&tone[i]===0&&(x*7+y*3)%9<4?2:3;else if(behind)out[i]=tone[i]>=2?3:lit[i]>.45?2:3}
  const put=(x,y,v)=>{x=Math.floor(x);y=Math.floor(y);if(x>=0&&y>=0&&x<N&&y<N)out[y*N+x]=v,id[y*N+x]||='x'}
  if(!back){
    for(const [k,e] of (K.eyes||[]).entries()){const [X,Y,D]=see(e),i=Math.floor(Y)*N+Math.floor(X);if(D<Z[i]-3.4)continue;const s=X<see(K.eyes[1-k])[0]?-1:1;
      // a lid, a pupil under it, one white dot; on a dark head a little more white
      const dark=tone[i]>=2;if(dark)for(const [x,y] of [[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]])put(X+x,Y+y,0);for(let x=-1;x<=1;x++)put(X+x,Y-1-(K.angry&&x===-s?-0:0)-(K.angry&&x===s?1:0),dark&&!K.box?0:3);if(K.angry)put(X-s,Y-1,dark?0:3);put(X,Y,3);put(X,Y+1,3);put(X-s,Y,dark?0:3);put(X+s,Y,0)}
    if(K.nose){const [X,Y]=see(K.nose);put(X,Y,3);put(X+1,Y,3);put(X,Y+1,3)}
    if(K.mouth){const [mx,my,mz,w]=K.mouth;for(let t=-1;t<=1;t+=.06){const [X,Y]=see([mx+t*w,my-(1-t*t)*2.2*(K.angry?-.4:1),mz-t*t*w*.35]);put(X,Y,3)}}
    if(K.spots)for(const p of [[-4,25,-4],[5,24,-8],[9,18,-6],[-9,17,2]]){const [X,Y]=see(p);for(const [a,b] of [[0,0],[1,0],[0,1],[1,1],[2,1]])if(id[(Math.floor(Y)+b)*N+Math.floor(X)+a]==='b')put(X+a,Y+b,2)}
  }
  if(K.seam)for(let t=-1;t<1;t+=.04){const [X,Y]=see([0,25.6-t*t*3,-7+t*9]);put(X,Y,3)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(id[y*N+x]){g.fillStyle=GREY[out[y*N+x]];g.fillRect(x,y,1,1)}
  cache.set(key,c);return c
}
