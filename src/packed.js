// Files that were made smaller for the way (tools/shrink.py) say so in their first four letters. They hold the same
// numbers as before, only written down so that little is left to say: of a picture or a volume how far each point is from
// what its neighbours lead one to expect, of a list how far each entry is from the last one.
//   'slim' · length of what follows · {size, parts:[[kind, how many, ...]]} · deflate of all parts one behind the other
//   ['raw', bytes]   ['list', entries, bytes to an entry, green]   ['grid', x, y, z, channels, green]
//   ['fixed', entries, [least], [step]]    numbers with a point, kept as 16 bits each
//   ['noise', x, y, z, cells, channel]     not a part of its own: added to a channel of the volume just before it. The
//                                          last channel of the clouds is a noise that can be worked out again
// It runs beside the page and not in it: src/download.js starts it as a worker.
const MAGIC=0x6d696c73
export const slim=b=>b.byteLength>8&&new DataView(b).getUint32(0,true)===MAGIC
export async function unpacked(buffer){
  const n=new DataView(buffer).getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n)))
  const src=new Uint8Array(await new Response(new Blob([new Uint8Array(buffer,8+n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  return expand(src,head).buffer
}
export function expand(src,{size,parts}){
  const out=new Uint8Array(size);let at=0,o=0
  for(const [kind,...q] of parts){
    if(kind==='raw'){out.set(src.subarray(at,at+q[0]),o);at+=q[0];o+=q[0]}
    else if(kind==='list'){
      const [n,w,green]=q;for(let c=0;c<w;c++){let p=0;for(let k=0,j=o+c;k<n;k++,j+=w)out[j]=p=p+src[at++]&255}
      if(green)apart(out,o,n,w);o+=n*w
    }else if(kind==='grid'){
      const [x,y,z,c,green]=q;for(let k=0;k<c;k++,at+=x*y*z)grid(src,at,out,o+k,x,y,z,c)
      if(green)apart(out,o,x*y*z,c);o+=x*y*z*c
    }else if(kind==='fixed'){
      const [n,least,step]=q,w=least.length,f=new DataView(out.buffer)
      for(let c=0;c<w;c++){let p=0;const lo=at,hi=at+n;at+=2*n;for(let k=0,j=o+4*c;k<n;k++,j+=4*w){p=p+src[lo+k]+(src[hi+k]<<8)&65535;f.setFloat32(j,least[c]+p*step[c],true)}}
      o+=4*n*w
    }else if(kind==='noise')noise(out,o,...q)
    else throw new Error('不認得的壓縮方式 '+kind)
  }
  return out
}
// red and blue were kept as what they are away from green
function apart(out,o,n,w){for(let k=0,j=o;k<n;k++,j+=w){const g=out[j+1]-128;out[j]+=g;out[j+2]+=g}}
// Left + above + behind, less what was counted twice, and never outside those three
function grid(src,at,out,o,x,y,z,c){
  const X=c,Y=x*c,Z=x*y*c
  for(let k=0;k<z;k++)for(let j=0;j<y;j++){
    let p=o+k*Z+j*Y,left=0
    const dy=j?Y:0,dz=k?Z:0
    if(dy&&dz){
      let b=0,d=0,f=0                                  // the three corners behind the last point
      for(let i=0;i<x;i++,p+=X){
        const u=out[p-Y],v=out[p-Z],w=out[p-Y-Z];let e=left+u+v-b-d-w+f
        const lo=left<u?left<v?left:v:u<v?u:v,hi=left>u?left>v?left:v:u>v?u:v
        e=e<lo?lo:e>hi?hi:e;left=out[p]=e+src[at++]&255;b=u;d=v;f=w
      }
    }else if(dy||dz){
      const S=dy||dz;let b=0
      for(let i=0;i<x;i++,p+=X){const u=out[p-S],lo=left<u?left:u,hi=left>u?left:u;let e=left+u-b;e=e<lo?lo:e>hi?hi:e;left=out[p]=e+src[at++]&255;b=u}
    }else for(let i=0;i<x;i++,p+=X)left=out[p]=left+src[at++]&255
  }
}
// The same steps in the same order as noise() in tools/weather.cpp and tools/shrink.py. Where one of them rounded
// another way, the file has the difference
function noise(out,o,X,Y,Z,N,channel){
  o-=X*Y*Z*4-channel
  const mix=(a,b,r)=>a+r*(b-a),H=N+2,ROW=H*X,rows=new Float64Array(N*ROW)
  const hash=(x,y,z)=>{let a=Math.imul(x,1973)+Math.imul(y,9277)+Math.imul(z,26699)+0xf89124aa>>>0;a=Math.imul(a^a>>>16,0x45d9f3b)>>>0;a=Math.imul(a^a>>>16,0x45d9f3b)>>>0;return ((a^a>>>16)>>>8)/16777216}
  const along=n=>Array.from({length:n},(_,k)=>{const t=k*(N/n),i=Math.floor(t),f=t-i;return [i,f*f*(3-2*f)]}),A=along(X),B=along(Y),C=along(Z)
  for(let z=0;z<N;z++)for(let y=0;y<H;y++){const h=Array.from({length:N+1},(_,x)=>hash(x%N,y,z));for(let x=0;x<X;x++){const [i,u]=A[x];rows[z*ROW+y*X+x]=mix(h[i],h[i+1],u)}}
  for(let z=0;z<Z;z++){const [k,w]=C[z],a=k*ROW,b=(k+1)%N*ROW
    for(let y=0;y<Y;y++){const [j,v]=B[y];let p=j*X;for(let x=0;x<X;x++,p++,o+=4)out[o]+=Math.floor(255*mix(mix(rows[a+p],rows[a+p+X],v),mix(rows[b+p],rows[b+p+X],v),w)+.5)}}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)onmessage=async({data:[id,b]})=>{
  try{const r=await unpacked(b);postMessage([id,r],[r])}catch(e){postMessage([id,null,e.message])}
}
