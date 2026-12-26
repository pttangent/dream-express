import * as T from 'three'
import {WIDTH,HEIGHT,BACK,FRONT} from './webcorePlan.js'

// The room once more, in blocks of 7.5 cm: what is solid, what colour it is, what it gives off.
// The browser walks light through these blocks for everything that moves (webcoreLight.js),
// and tools/webcore-bake.mjs hands the same blocks to the path tracer.
export const V=.075,SIZE=[Math.round(WIDTH/V),Math.round(HEIGHT/V),Math.round((BACK-FRONT)/V)],ORIGIN=[-WIDTH/2,0,FRONT]
export function voxelize(roots,skip){
  const [X,Y,Z]=SIZE,n=X*Y*Z,occ=new Uint8Array(n),sum=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3(),M=new T.Matrix4(),I=new T.Matrix4(),ca=new T.Color(),ci=new T.Color()
  const mark=(col,emi,hard)=>{const i=Math.floor((q.x-ORIGIN[0])/V),j=Math.floor((q.y-ORIGIN[1])/V),k=Math.floor((q.z-ORIGIN[2])/V);if(i<0||j<0||k<0||i>=X||j>=Y||k>=Z)return
    const at=(k*Y+j)*X+i;if(hard)occ[at]=255;let s=sum.get(at);if(!s)sum.set(at,s=[0,0,0,0,0,0,0,0]);for(let m=0;m<3;m++){s[m]+=col[m];s[m+3]+=emi[m]}s[6]++;if(hard)s[7]++}
  const mesh=o=>{
    const m=[o.material].flat()[0],g=o.geometry,P=g.attributes.position,C=m.vertexColors&&g.attributes.color,L=g.attributes.lit,ix=g.index,N=(ix||P).count,basic=m.isMeshBasicMaterial,one=o.isInstancedMesh?o.count:1
    for(let e=0;e<one;e++){
      M.copy(o.matrixWorld);ci.setRGB(1,1,1);if(o.isInstancedMesh){o.getMatrixAt(e,I);M.multiply(I);if(o.instanceColor)o.getColorAt(e,ci)}
      if(Math.abs(M.determinant())<1e-9)continue
      for(let t=0;t<N;t+=3){const [i,j,k]=[0,1,2].map(d=>ix?ix.getX(t+d):t+d);a.fromBufferAttribute(P,i).applyMatrix4(M);b.fromBufferAttribute(P,j).applyMatrix4(M);c.fromBufferAttribute(P,k).applyMatrix4(M)
        ca.copy(m.color).multiply(ci);if(C){ca.r*=C.getX(i);ca.g*=C.getY(i);ca.b*=C.getZ(i)}
        const lit=basic?1:L?L.getX(i):0,k0=m.emissive?m.emissiveIntensity:0,col=[ca.r,ca.g,ca.b],emi=col.map((v,d)=>v*lit+(k0?m.emissive[['r','g','b'][d]]*k0:0)),hard=!basic
        const S=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/(V*.55)))
        if(S===1){q.copy(a).add(b).add(c).divideScalar(3);mark(col,emi,hard);continue}
        for(let u=0;u<=S;u++)for(let v=0;v<=S-u;v++){q.copy(a).multiplyScalar(1-(u+v)/S).addScaledVector(b,u/S).addScaledVector(c,v/S);mark(col,emi,hard)}}
    }}
  for(const r of roots){r.updateMatrixWorld(true);r.traverseVisible(o=>{if(o.isMesh&&!skip(o))mesh(o)})}
  return {occ,sum}
}
// blocks of one colour joined into boxes: [x,y,z,w,h,d, colour, light]
export function boxes({sum}){
  const [X,Y]=SIZE,key=new Map(),done=new Set(),out=[]
  for(const [at,s] of sum){const v=s.slice(0,6).map(q=>q/s[6]);key.set(at,v.map((q,i)=>i<3?Math.round(q*8)/8:Math.round(q*6)/6).join()+(s[7]?'':'~'))}
  for(const at of [...key.keys()].sort((a,b)=>a-b)){if(done.has(at))continue;const k=key.get(at),x=at%X,y=Math.floor(at/X)%Y,z=Math.floor(at/X/Y);let w=1,h=1,d=1
    const ok=(i,j,l)=>{const q=(l*Y+j)*X+i;return i<X&&j<Y&&key.get(q)===k&&!done.has(q)}
    while(ok(x+w,y,z))w++;for(;;h++){let g=1;for(let i=0;i<w;i++)g&=ok(x+i,y+h,z);if(!g)break}for(;;d++){let g=1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)g&=ok(x+i,y+j,z+d);if(!g)break}
    for(let l=0;l<d;l++)for(let j=0;j<h;j++)for(let i=0;i<w;i++)done.add(((z+l)*Y+y+j)*X+x+i)
    out.push([x,y,z,w,h,d,...k.replace('~','').split(',').map(Number)])}
  return out
}
