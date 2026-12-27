import * as T from 'three'
// Cloth that hangs. A net of points: each has weight, is held to its neighbours, and is pushed by the air only where it stands
// against it. What one sees is laid over that net, so a towel, a shirt and a pair of jeans are all moved by the same thing.
const STEP=1/60,IRON=.985
const fr=v=>v-Math.floor(v)
// One carriage wind for all of it: it comes along the train, in gusts that travel, and turns a little to either side.
export function gust(t,y,z,out){
  const slow=.62+.30*Math.sin(t*.47)+.22*Math.sin(t*1.13+1.7),a=t*3.1-z*2.6,b=t*5.3-z*4.9+y*2.3
  out[0]=slow*(1.15*Math.sin(a)+.62*Math.sin(b+1.3)+.35*Math.sin(t*8.7-z*9.+y*5.));out[1]=.25*Math.sin(a*.8+y*3.);out[2]=2.0*slow+.5*Math.sin(b);return out}
// at: where the top edge runs [x,y,z of its middle]; w along the carriage, h down. held(i,j): is that point held, and where
export function cloth({at,w,h,n,m,held,weight=1,stiff=.35,cut=null,slack=1,x0=0,start=null,solid=null}){
  const N=(n+1)*(m+1),P=new Float32Array(N*3),Q=new Float32Array(N*3),NORM=new Float32Array(N*3),free=new Uint8Array(N).fill(1),id=(i,j)=>j*(n+1)+i,dw=w/n,dh=h/m,pin=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const k=id(i,j)*3;P[k]=at[0]+x0+.012*Math.sin(i*1.7+j*.31)*Math.min(1,j/4);P[k+1]=at[1]-j*dh;P[k+2]=at[2]+(i/n-.5)*w;if(start)P.set(start(i,j),k);if(held(i,j)){free[id(i,j)]=0;pin.push([k,P[k],P[k+1],P[k+2]])}}
  Q.set(P)
  const A=[],R=[],S=[];const tie=(a,b,l,s)=>{A.push(a*3,b*3);R.push(l);S.push(s)},mid=cut?(n-1)/2:-1,apart=(i,j)=>cut&&j>cut&&i===mid
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    if(i<n&&!apart(i,j))tie(id(i,j),id(i+1,j),dw*(j?1:slack),1)
    if(j<m)tie(id(i,j),id(i,j+1),dh,1)
    if(i<n&&j<m&&!apart(i,j+1)){const d=Math.hypot(dw,dh);tie(id(i,j),id(i+1,j+1),d,.55);tie(id(i+1,j),id(i,j+1),d,.55)}
    if(i+2<=n&&!apart(i,j)&&!apart(i+1,j))tie(id(i,j),id(i+2,j),dw*2,-stiff*.35)
    if(j+2<=m)tie(id(i,j),id(i,j+2),dh*2,-stiff)}
  const pairs=new Uint16Array(A),rest=new Float32Array(R),strong=new Float32Array(S),air=[0,0,0]
  function normals(){for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){let i0=i?i-1:i,i1=i<n?i+1:i;if(cut&&j>cut){if(i===mid)i1=i;if(i===mid+1)i0=i}const a=id(i0,j)*3,b=id(i1,j)*3,c=id(i,j<m?j+1:j)*3,d=id(i,j?j-1:j)*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[c],vy=P[d+1]-P[c+1],vz=P[d+2]-P[c+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1,k=id(i,j)*3;NORM[k]=x/l;NORM[k+1]=y/l;NORM[k+2]=z/l}}
  function step(t,rounds,k=1){
    normals();const dt2=STEP*STEP
    for(let i=0;i<N;i++){if(!free[i])continue;const q=i*3,vx=(P[q]-Q[q])*IRON,vy=(P[q+1]-Q[q+1])*IRON,vz=(P[q+2]-Q[q+2])*IRON
      gust(t,P[q+1],P[q+2],air);const rx=air[0]*k-vx/STEP,ry=air[1]*k-vy/STEP,rz=air[2]*k-vz/STEP,f=(rx*NORM[q]+ry*NORM[q+1]+rz*NORM[q+2])*3.4/weight,e=.42/weight
      Q[q]=P[q];Q[q+1]=P[q+1];Q[q+2]=P[q+2]
      P[q]+=vx+(NORM[q]*f+rx*e)*dt2;P[q+1]+=vy+(NORM[q+1]*f+ry*e-9.81)*dt2;P[q+2]+=vz+(NORM[q+2]*f+rz*e)*dt2}
    for(let r=0;r<rounds;r++)for(let c=0,e=rest.length;c<e;c++){const a=pairs[c*2],b=pairs[c*2+1],x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6;let s=strong[c]
      // folds stay round: two apart may come closer, but not all the way
      if(s<0){if(l>=rest[c]*.96)continue;s=-s*.5}
      const g=(l-rest[c]*(strong[c]<0?.96:1))/l*s,fa=free[a/3],fb=free[b/3],u=fa+fb;if(!u)continue;const ga=g*fa/u,gb=g*fb/u
      P[a]+=x*ga;P[a+1]+=y*ga;P[a+2]+=z*ga;P[b]-=x*gb;P[b+1]-=y*gb;P[b+2]-=z*gb}
    if(solid)for(let i=0;i<N;i++)if(free[i])solid(P,Q,i*3)
  }
  const swing=(dx,dz)=>{for(const [k,x,y,z] of pin){const d=at[1]+.03-y;P[k]=Q[k]=x+dx*d;P[k+2]=Q[k+2]=z+dz*d}}
  // where on the net a point of the picture belongs: (u,v) in 0..1, d in front of it
  function dress(geo,place,flip=1){
    const a=geo.attributes.position,b=geo.attributes.normal,c=a.count,at4=new Uint16Array(c*4),wt=new Float32Array(c*4),off=new Float32Array(c*5),q=new T.Vector3(),o=new T.Vector3()
    const old=b.normalized&&!(b.array instanceof Float32Array);if(old){const f=new Float32Array(c*3);for(let i=0;i<c;i++){f[i*3]=b.getX(i);f[i*3+1]=b.getY(i);f[i*3+2]=b.getZ(i)}geo.setAttribute('normal',new T.BufferAttribute(f,3))}
    if(!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute){const f=new Float32Array(c*3);for(let i=0;i<c;i++){f[i*3]=a.getX(i);f[i*3+1]=a.getY(i);f[i*3+2]=a.getZ(i)}geo.setAttribute('position',new T.BufferAttribute(f,3))}
    const PP=geo.attributes.position,NN=geo.attributes.normal
    for(let i=0;i<c;i++){q.fromBufferAttribute(PP,i);o.fromBufferAttribute(NN,i);const [u,v,d]=place(q);let x=u*n,y=v*m,I=Math.max(0,Math.min(n-1,Math.floor(x))),J=Math.max(0,Math.min(m-1,Math.floor(y)));if(cut&&I===mid&&J>=cut)I=x<mid+.5?mid-1:mid+1
      const s=x-I,t=y-J;at4.set([id(I,J)*3,id(I+1,J)*3,id(I,J+1)*3,id(I+1,J+1)*3],i*4);wt.set([(1-s)*(1-t),s*(1-t),(1-s)*t,s*t],i*4);off.set([d,o.x,o.y,o.z,0],i*5)}
    PP.setUsage(T.DynamicDrawUsage);NN.setUsage(T.DynamicDrawUsage)
    return ()=>{normals();const p=PP.array,r=NN.array
      for(let i=0;i<c;i++){const g=i*4,a0=at4[g],a1=at4[g+1],a2=at4[g+2],a3=at4[g+3],w0=wt[g],w1=wt[g+1],w2=wt[g+2],w3=wt[g+3],e=i*5,d=off[e],nx=NORM[a0]*w0+NORM[a1]*w1+NORM[a2]*w2+NORM[a3]*w3,ny=NORM[a0+1]*w0+NORM[a1+1]*w1+NORM[a2+1]*w2+NORM[a3+1]*w3,nz=NORM[a0+2]*w0+NORM[a1+2]*w1+NORM[a2+2]*w2+NORM[a3+2]*w3
        p[i*3]=P[a0]*w0+P[a1]*w1+P[a2]*w2+P[a3]*w3+nx*d;p[i*3+1]=P[a0+1]*w0+P[a1+1]*w1+P[a2+1]*w2+P[a3+1]*w3+ny*d;p[i*3+2]=P[a0+2]*w0+P[a1+2]*w1+P[a2+2]*w2+P[a3+2]*w3+nz*d
        // along, up, and out of the net here
        let ux=P[a1]-P[a0],uy=P[a1+1]-P[a0+1],uz=P[a1+2]-P[a0+2],l=Math.sqrt(ux*ux+uy*uy+uz*uz)||1;ux/=l;uy/=l;uz/=l;const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux,ox=off[e+1],oy=off[e+2],oz=off[e+3]
        r[i*3]=ux*ox+vx*oy+nx*oz;r[i*3+1]=uy*ox+vy*oy+ny*oz;r[i*3+2]=uz*ox+vz*oy+nz*oz}
      PP.needsUpdate=NN.needsUpdate=true}
  }
  return {step,dress,swing,P}
}
// a scarf: ribs of stitches, wool of more than one colour spun together, two dark lines before each end
export function knit(ground,line){
  const c=document.createElement('canvas'),W=384,H=1024,b=document.createElement('canvas');c.width=b.width=W;c.height=b.height=H;const g=c.getContext('2d'),k=b.getContext('2d');let s=4211;const r=()=>(s=s*16807%2147483647)/2147483647
  g.fillStyle=ground;g.fillRect(0,0,W,H);k.fillStyle='#303030';k.fillRect(0,0,W,H);g.lineCap=k.lineCap='round'
  const X=12,Y=8;for(let y=-Y;y<H+Y;y+=Y)for(let x=0;x<W;x+=X){const back=(x/X)%4===3,far=Math.min(y,H-y),dark=far>70&&far<92||far>112&&far<124,l=r(),w=r()*1.2-.6
    for(const e of [-1,1]){const p=q=>{q.beginPath();q.moveTo(x+X/2+e*4.4+w,y);q.lineTo(x+X/2+e*.8+w,y+Y*.95);q.stroke()}
      g.lineWidth=4.3;g.strokeStyle=dark?line:l>.72?'rgba(214,208,224,.55)':l<.24?'rgba(70,62,92,.50)':'rgba(255,255,255,.10)';p(g);k.lineWidth=4.2;k.strokeStyle=back?'#4a4a4a':'#a8a8a8';p(k);k.lineWidth=1.6;k.strokeStyle=back?'#5c5c5c':'#e0e0e0';p(k)}
    if(back){g.fillStyle='rgba(30,24,48,.34)';g.fillRect(x,y,X,Y)}}
  // loose hairs
  for(let i=0;i<2600;i++){const x=r()*W,y=r()*H,a=r()*6.3;g.strokeStyle=r()<.6?'rgba(235,230,244,.20)':'rgba(50,44,70,.20)';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+6*Math.cos(a),y+6*Math.sin(a),x+11*Math.cos(a+.7),y+11*Math.sin(a+.7));g.stroke()}
  const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.colorSpace=T.SRGBColorSpace;map.anisotropy=bump.anisotropy=8;return {map,bump}
}
// a towel: loops, a woven band above each hem, and stripes in it
export function terry(ground,band,seed=1){
  const c=document.createElement('canvas'),W=512,H=768;c.width=W;c.height=H;const g=c.getContext('2d'),b=document.createElement('canvas');b.width=W;b.height=H;const k=b.getContext('2d')
  g.fillStyle=ground;g.fillRect(0,0,W,H);k.fillStyle='#808080';k.fillRect(0,0,W,H);let s=seed*7919+1;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<52000;i++){const x=r()*W,y=r()*H,l=r();g.fillStyle=l>.5?`rgba(255,255,255,${.10+.10*r()})`:`rgba(40,46,60,${.05+.08*r()})`;g.fillRect(x,y,1.6,2.6);k.fillStyle=l>.5?`rgba(255,255,255,${.35*r()})`:`rgba(0,0,0,${.42*r()})`;k.fillRect(x,y,2,3)}
  // washed often: not one colour any more
  for(let i=0;i<26;i++){const x=r()*W,y=r()*H,R=50+r()*120,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,`rgba(${r()<.5?'120,110,90':'255,255,255'},.07)`);q.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}
  for(const y of [H-118,56]){k.fillStyle='#606060';k.fillRect(0,y,W,58);g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,y,W,58);for(const [o,h] of [[8,5],[18,20],[43,5]]){g.fillStyle=band;g.globalAlpha=.86;g.fillRect(0,y+o,W,h);g.globalAlpha=1;for(let x=0;x<W;x+=4){k.fillStyle=x%8?'#7a7a7a':'#525252';k.fillRect(x,y+o,4,h)}}}
  for(const y of [0,H-13]){g.fillStyle='rgba(60,60,70,.14)';g.fillRect(0,y,W,13);k.fillStyle='#9a9a9a';k.fillRect(0,y,W,13);g.fillStyle='rgba(50,50,60,.30)';for(let x=0;x<W;x+=9)g.fillRect(x,y+(y?1:10),5,1.6)}
  for(const x of [0,W-7]){g.fillStyle='rgba(60,60,70,.12)';g.fillRect(x,0,7,H);k.fillStyle='#a4a4a4';k.fillRect(x,0,7,H)}
  const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.colorSpace=T.SRGBColorSpace;map.anisotropy=bump.anisotropy=8;return {map,bump}
}
