import * as T from 'three'
import {model,kept,picture} from './download.js'

// What stands about in the hut, down to the rust. Modelled by Tripo from pictures made for it, and
// brought from five million triangles each to a few thousand by tools/slim.py. They stay for as long
// as the page is open: the platform is where one comes back to.
const NAMES=['stove','kettle','coal','seat','bento','onigiri','flask','cup','clock','broom']
const had={}
export const one=file=>(had[file]??=kept(async()=>{
  let o;(await model(file)).scene.traverse(q=>{if(q.isMesh)o=q})
  o.updateWorldMatrix(true,false)
  // the small numbers of the file as real ones, where they belong
  const {position:P,normal:N,uv:U}=o.geometry.attributes,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2),v=new T.Vector3()
  for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).toArray(p,i*3);v.fromBufferAttribute(N,i).normalize().toArray(q,i*3);u[2*i]=U.getX(i);u[2*i+1]=U.getY(i)}
  const {map,normalMap,roughnessMap}=o.material;for(const t of [map,normalMap,roughnessMap]){t.channel=1;t.anisotropy=8;t.userData.permanent=true}
  return {p,q,u,index:Array.from(o.geometry.index.array),map,normalMap,roughnessMap}
}))()
const dial=kept(async()=>{const t=new T.Texture(await picture('platform/dial.webp'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.channel=1;t.userData.permanent=true;t.needsUpdate=true;return t})
export const belongings=()=>Promise.all([...NAMES.map(async name=>[name,await one('platform/'+name+'.glb')]),dial().then(t=>['dial',t])]).then(Object.fromEntries)

// uv is where the baked light of a flat panel would be found; -1 says to ask the volume instead
export function thing(k){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(k.p.slice(),3));g.setAttribute('normal',new T.BufferAttribute(k.q.slice(),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(k.u.length).fill(-1),2));g.setAttribute('uv1',new T.BufferAttribute(k.u,2));g.setIndex(k.index);return g
}
export const skin=(name,k,extra={})=>{
  const m=new T.MeshStandardMaterial({name,map:k.map,normalMap:k.normalMap,roughnessMap:k.roughnessMap,metalnessMap:k.roughnessMap,aoMap:k.roughnessMap,roughness:1,metalness:1,...extra})
  m.normalScale.set(1,-1);return m
}

// How high something lies at every place, seen from above: what a cloth can fall on
export function relief(g,[x0,x1],[z0,z1],step=.0025){
  const w=Math.ceil((x1-x0)/step)+1,d=Math.ceil((z1-z0)/step)+1,H=new Float32Array(w*d).fill(-9),P=g.attributes.position,I=g.index.array,c=(v,a,b)=>Math.min(b,Math.max(a,v))
  for(let t=0;t<I.length;t+=3){
    const q=[0,1,2].map(k=>[(P.getX(I[t+k])-x0)/step,P.getY(I[t+k]),(P.getZ(I[t+k])-z0)/step]),[a,b,e]=q,D=(b[0]-a[0])*(e[2]-a[2])-(e[0]-a[0])*(b[2]-a[2])
    if(Math.abs(D)<1e-9)continue
    const lo=k=>Math.ceil(Math.min(a[k],b[k],e[k])),hi=k=>Math.floor(Math.max(a[k],b[k],e[k]))
    for(let i=c(lo(0),0,w);i<=c(hi(0),-1,w-1);i++)for(let j=c(lo(2),0,d);j<=c(hi(2),-1,d-1);j++){
      const u=((i-a[0])*(e[2]-a[2])-(e[0]-a[0])*(j-a[2]))/D,v=((b[0]-a[0])*(j-a[2])-(i-a[0])*(b[2]-a[2]))/D
      if(u>=-1e-3&&v>=-1e-3&&u+v<=1.001)H[j*w+i]=Math.max(H[j*w+i],a[1]+u*(b[1]-a[1])+v*(e[1]-a[1]))
    }
  }
  // a finger's breadth further than it really goes, falling away: nothing hangs from a knife's edge
  for(let k=0;k<6;k++){const G=H.slice();for(let j=1;j<d-1;j++)for(let i=1;i<w-1;i++)if(G[j*w+i]<-8){let b=-9;for(const q of [-1,1,-w,w])b=Math.max(b,G[j*w+i+q]);if(b>-8)H[j*w+i]=b-.0004*(k+1)*(k+1)}}
  return (x,z)=>{
    const u=(x-x0)/step,v=(z-z0)/step,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=w-1||j>=d-1)return -9
    const f=u-i,g=v-j,a=H[j*w+i],b=H[j*w+i+1],c=H[j*w+w+i],e=H[j*w+w+i+1];return Math.min(a,b,c,e)<-8?Math.max(a,b,c,e):(a*(1-f)+b*f)*(1-g)+(c*(1-f)+e*f)*g
  }
}

// A cloth let go of a hand's breadth above whatever is there, until it lies still. It is made of points
// that keep their distance from one another; a little too much of it has been put down, hence the folds.
// flat(x,z) says where something heavy will stand on it.
export function drape({n=38,half,at:[cx,cz],turn,top,flat,rnd,steps=130,rounds=6}){
  const m=n+1,X=new Float32Array(m*m*3),O=new Float32Array(m*m*3),L=2*half/n,links=[],id=(i,j)=>i*m+j,c=Math.cos(turn),s=Math.sin(turn)
  let start=0;for(let i=0;i<9;i++)for(let j=0;j<9;j++){const p=(i/4-1)*half,q=(j/4-1)*half;start=Math.max(start,top(cx+p*c-q*s,cz+p*s+q*c))}
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){
    const p=(i/n*2-1)*half*.93,q=(j/n*2-1)*half*.93,k=id(i,j)*3;X[k]=cx+p*c-q*s;X[k+2]=cz+p*s+q*c;X[k+1]=start+.012+.010*rnd()+.012*Math.sin(p*38+q*17)*Math.sin(q*31-p*9)
    if(i<n)links.push([id(i,j),id(i+1,j),L,1]);if(j<n)links.push([id(i,j),id(i,j+1),L,1])
    if(i<n&&j<n)links.push([id(i,j),id(i+1,j+1),L*Math.SQRT2,.55],[id(i+1,j),id(i,j+1),L*Math.SQRT2,.55])
    if(i<n-1)links.push([id(i,j),id(i+2,j),2*L,.10]);if(j<n-1)links.push([id(i,j),id(i,j+2),2*L,.10])
  }
  O.set(X)
  const A=Int32Array.from(links,q=>q[0]*3),B=Int32Array.from(links,q=>q[1]*3),R=Float32Array.from(links,q=>q[2]),K=Float32Array.from(links,q=>q[3]),dt=1/75,g=9.8*dt*dt
  for(let t=0;t<steps;t++){
    for(let k=0;k<X.length;k+=3){for(let a=0;a<3;a++){const v=(X[k+a]-O[k+a])*.965;O[k+a]=X[k+a];X[k+a]+=v}X[k+1]-=g}
    for(let r=0;r<rounds;r++){
      for(let l=0;l<A.length;l++){const a=A[l],b=B[l],x=X[b]-X[a],y=X[b+1]-X[a+1],z=X[b+2]-X[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-9,e=(d-R[l])/d*.5*K[l];X[a]+=x*e;X[a+1]+=y*e;X[a+2]+=z*e;X[b]-=x*e;X[b+1]-=y*e;X[b+2]-=z*e}
      for(let k=0;k<X.length;k+=3){
        const h=top(X[k],X[k+2])+.0042;if(h<0)continue
        if(X[k+1]<h){if(h-X[k+1]<.05){X[k+1]=h;X[k]+=(O[k]-X[k])*.6;X[k+2]+=(O[k+2]-X[k+2])*.6}}
        else if(t>steps*.5&&flat(X[k],X[k+2]))X[k+1]+=(h-X[k+1])*.5
      }
    }
  }
  const I=[],U=[];for(let i=0;i<m;i++)for(let j=0;j<m;j++)U.push((i-n/2)*L,(j-n/2)*L)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=id(i,j),b=a+m;I.push(a,a+1,b,b,a+1,b+1)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(X,3));G.setAttribute('uv1',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();return G
}
