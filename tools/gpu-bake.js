// Runs in the browser. See gpu-bake.mjs.
const get=async(n,T=Float32Array)=>{const r=await fetch('/in/'+n);if(r.status!==200)return null;return new T(await r.arrayBuffer())}
const WGSL=`
struct Node{lo:vec3f,left:u32,hi:vec3f,count:u32}
struct Tri{a:vec3f,m:u32,e1:vec3f,kind:u32,e2:vec3f,pad:u32}
struct Corner{p:vec3f,first:u32,n:vec3f,count:u32}
struct Set{sun:vec3f,spp:u32,rgb:vec3f,base:u32,up:vec3f,batch:u32,side:vec3f,power:f32,down:vec3f,start:u32,glow:vec3f,grid:u32,origin:vec3f,ny:u32,size:vec3f,nz:u32,flat_:vec3f,domed:u32}
@group(0) @binding(0) var<storage,read> nodes:array<Node>;
@group(0) @binding(1) var<storage,read> tris:array<Tri>;
@group(0) @binding(2) var<storage,read> pigment:array<vec4f>;
@group(0) @binding(3) var<uniform> U:Set;
@group(0) @binding(4) var<storage,read_write> sum:array<vec4f>;
@group(0) @binding(5) var<storage,read> corners:array<Corner>;
@group(0) @binding(6) var<storage,read> around:array<vec4f>; // running area, two far corners as bits, spare
const PI=3.14159265;const EPS=.00055;
var<private> seed:u32;
fn rnd()->f32{seed=seed*747796405u+2891336453u;var w=((seed>>((seed>>28u)+4u))^seed)*277803737u;w=(w>>22u)^w;return f32(w>>8u)*(1./16777216.);}
struct Hit{t:f32,tri:u32,back:bool}
fn walk(o:vec3f,d:vec3f,any:bool)->Hit{
  var h=Hit(1e5,0xffffffffu,false);let inv=1./select(d,vec3f(1e-9),abs(d)<vec3f(1e-9));
  var stack:array<u32,48>;var sp=0;var at=0u;
  loop{
    let n=nodes[at];
    if(n.count>0u){
      for(var i=n.left;i<n.left+n.count;i++){
        let q=tris[i];let c=cross(d,q.e2);let det=dot(q.e1,c);if(abs(det)<1e-14){continue;}
        let k=1./det;let s=o-q.a;let u=dot(s,c)*k;if(u<0.||u>1.){continue;}
        let r=cross(s,q.e1);let v=dot(d,r)*k;if(v<0.||u+v>1.){continue;}
        let t=dot(q.e2,r)*k;if(t>EPS&&t<h.t){h.t=t;h.tri=i;h.back=det<0.;if(any){return h;}}
      }
      if(sp==0){break;}sp--;at=stack[sp];continue;
    }
    let l=nodes[n.left];let r=nodes[n.left+1u];
    let a0=(l.lo-o)*inv;let a1=(l.hi-o)*inv;let b0=(r.lo-o)*inv;let b1=(r.hi-o)*inv;
    let an=min(a0,a1);let af=max(a0,a1);let bn=min(b0,b1);let bf=max(b0,b1);
    let ta=max(max(an.x,an.y),max(an.z,0.));let tA=min(min(af.x,af.y),min(af.z,h.t));
    let tb=max(max(bn.x,bn.y),max(bn.z,0.));let tB=min(min(bf.x,bf.y),min(bf.z,h.t));
    let A=ta<=tA;let B=tb<=tB;
    if(A&&B){let first=ta<=tb;stack[sp]=select(n.left,n.left+1u,first);sp++;at=select(n.left+1u,n.left,first);}
    else if(A){at=n.left;}else if(B){at=n.left+1u;}
    else{if(sp==0){break;}sp--;at=stack[sp];}
  }
  return h;
}
fn sky(d:vec3f)->vec3f{
  if(U.domed==0u){return U.flat_;}
  let h=abs(d.y);let k=select(min(1.,h*4.),pow(h,.55),d.y>0.);
  return U.side*(1.-k)+select(U.down,U.up,d.y>0.)*k+U.glow*pow(max(0.,dot(d,U.sun)),U.power);
}
fn cosine(n:vec3f,phi:f32,u:f32)->vec3f{
  let t=normalize(cross(select(vec3f(0,0,1),vec3f(1,0,0),abs(n.x)<.77),n));let r=sqrt(u);
  return normalize(n*sqrt(max(0.,1.-u))+t*(r*cos(phi))+cross(n,t)*(r*sin(phi)));
}
struct Two{sky:vec3f,bounce:vec3f,good:f32}
fn trace(p0:vec3f,d0:vec3f,skipBack:bool)->Two{
  var out=Two(vec3f(0),vec3f(0),1.);var w=vec3f(1);var p=p0;var d=d0;
  for(var depth=0;depth<=5;depth++){
    let h=walk(p,d,false);
    if(h.tri==0xffffffffu){if(depth==0){out.sky=sky(d);}else{out.bounce+=w*sky(d);}break;}
    let q=tris[h.tri];
    // a corner behind a moulding sees only the hollow back of it
    if(depth==0&&skipBack&&q.kind==1u&&h.back){out.good=0.;return out;}
    if(depth==5){break;}
    var n=normalize(cross(q.e1,q.e2));if(dot(n,d)>0.){n=-n;}
    let c=pigment[q.m];w*=c.rgb;
    // a leaf lets a part of it through
    let through=c.a>0.&&rnd()<c.a;let at=p+d*h.t;
    if(c.a>0.){
      // the sun on either side of it
      let s=dot(n,U.sun);let e=select(-n,n,s>0.);let share=select(c.a,1.-c.a,s>0.);
      if(walk(at+e*EPS,U.sun,true).tri==0xffffffffu){out.bounce+=w*U.rgb*(abs(s)*share/PI);}
      if(through){n=-n;}p=at+n*EPS;
    }else{
      p=at+n*EPS;let s=dot(n,U.sun);
      if(s>0.&&walk(p,U.sun,true).tri==0xffffffffu){out.bounce+=w*U.rgb*(s/PI);}
    }
    if(depth>=1){let live=clamp(max(w.x,max(w.y,w.z))*2.,.12,.92);if(rnd()>live){break;}w/=live;}
    d=cosine(n,2.*PI*rnd(),rnd());
  }
  return out;
}
@compute @workgroup_size(64) fn stone(@builtin(global_invocation_id) g:vec3u){
  let i=g.x+U.base;if(i>=arrayLength(&corners)){return;}
  let c=corners[i];if(c.count==0u){return;}
  seed=i*0x9e3779b9u+99u;let shift=rnd();seed+=U.start*7919u;rnd();
  var a=vec3f(0);var b=vec3f(0);var good=0.;let total=around[c.first+c.count-1u].x;
  for(var s=U.start;s<U.start+U.batch;s++){
    let pick=rnd()*total;var k=c.first;loop{if(k+1u>=c.first+c.count||around[k].x>=pick){break;}k++;}
    let o=bitcast<vec2u>(around[k].yz);let e1=corners[o.x].p-c.p;let e2=corners[o.y].p-c.p;
    let p=c.p+e1*(.04+.30*rnd())+e2*(.04+.30*rnd())+c.n*.0012;
    let d=cosine(c.n,2.*PI*fract(shift+f32(s)*.618033989),(f32(s)+rnd())/f32(U.spp));
    let q=trace(p,d,true);a+=q.sky;b+=q.bounce;good+=q.good;
  }
  sum[2u*i]+=vec4f(a,good);sum[2u*i+1u]+=vec4f(b,0.);
}
@compute @workgroup_size(64) fn probe(@builtin(global_invocation_id) g:vec3u){
  let total=U.grid*U.ny*U.nz;let i=g.x+U.base;if(i>=total){return;}
  seed=i*0x9e3779b9u+123456u;let shift=rnd();seed+=U.start*7919u;rnd();
  let c=vec3f(vec3u(i%U.grid,(i/U.grid)%U.ny,i/U.grid/U.ny));let p=U.origin+U.size*(c+.5)/vec3f(vec3u(U.grid,U.ny,U.nz));
  for(var s=U.start;s<U.start+U.batch;s++){
    let z=2.*(f32(s)+rnd())/f32(U.spp)-1.;let r=sqrt(max(0.,1.-z*z));let f=2.*PI*fract(f32(s)*.618033989+shift);
    let d=vec3f(r*cos(f),r*sin(f),z);let q=trace(p,d,false);
    for(var k=0u;k<6u;k++){
      let ax=d[k/2u]*select(-1.,1.,(k&1u)==0u);let w=max(0.,ax)*4.;
      let j=2u*(i+k*total);sum[j]+=vec4f(q.sky*w,0.);sum[j+1u]+=vec4f(q.bounce*w,0.);
    }
  }
}`
// Binned by surface area. Triangles come out in the order the leaves want them.
function tree(P,n){
  const N=n,lo=new Float32Array(N*3),hi=new Float32Array(N*3),c=new Float32Array(N*3),idx=new Uint32Array(N)
  for(let i=0;i<N;i++){idx[i]=i;for(let k=0;k<3;k++){const a=P[9*i+k],b=P[9*i+3+k],d=P[9*i+6+k];lo[3*i+k]=Math.min(a,b,d);hi[3*i+k]=Math.max(a,b,d);c[3*i+k]=(lo[3*i+k]+hi[3*i+k])/2}}
  const F=new Float32Array(2*N*8+16),I=new Uint32Array(F.buffer);let used=2
  const B=16,todo=[[0,0,N]],bl=new Float32Array(B*3),bh=new Float32Array(B*3),bn=new Uint32Array(B),ra=new Float32Array(B),area=(a,b,o)=>{const x=b[o]-a[o],y=b[o+1]-a[o+1],z=b[o+2]-a[o+2];return x<0?0:x*y+y*z+z*x}
  const pl=new Float32Array(3),ph=new Float32Array(3)
  while(todo.length){
    const [at,s,e]=todo.pop(),o=at*8;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;const cl=[1e9,1e9,1e9],ch=[-1e9,-1e9,-1e9]
    for(let i=s;i<e;i++){const j=3*idx[i];if(lo[j]<x0)x0=lo[j];if(lo[j+1]<y0)y0=lo[j+1];if(lo[j+2]<z0)z0=lo[j+2];if(hi[j]>x1)x1=hi[j];if(hi[j+1]>y1)y1=hi[j+1];if(hi[j+2]>z1)z1=hi[j+2];for(let k=0;k<3;k++){const v=c[j+k];if(v<cl[k])cl[k]=v;if(v>ch[k])ch[k]=v}}
    F[o]=x0-1e-5;F[o+1]=y0-1e-5;F[o+2]=z0-1e-5;F[o+4]=x1+1e-5;F[o+5]=y1+1e-5;F[o+6]=z1+1e-5
    const count=e-s;let best=1e30,ax=-1,cut=0
    if(count>3)for(let k=0;k<3;k++){
      const w=ch[k]-cl[k];if(w<1e-7)continue;bl.fill(1e9);bh.fill(-1e9);bn.fill(0)
      for(let i=s;i<e;i++){const j=3*idx[i],b=Math.min(B-1,(c[j+k]-cl[k])/w*B|0)*3;bn[b/3]++;for(let m=0;m<3;m++){if(lo[j+m]<bl[b+m])bl[b+m]=lo[j+m];if(hi[j+m]>bh[b+m])bh[b+m]=hi[j+m]}}
      pl.fill(1e9);ph.fill(-1e9);let q=0
      for(let b=B-1;b>0;b--){for(let m=0;m<3;m++){pl[m]=Math.min(pl[m],bl[3*b+m]);ph[m]=Math.max(ph[m],bh[3*b+m])}q+=bn[b];ra[b]=q?area(pl,ph,0)*q:0}
      pl.fill(1e9);ph.fill(-1e9);q=0
      for(let b=0;b<B-1;b++){for(let m=0;m<3;m++){pl[m]=Math.min(pl[m],bl[3*b+m]);ph[m]=Math.max(ph[m],bh[3*b+m])}q+=bn[b];if(!q||q===count)continue;const v=area(pl,ph,0)*q+ra[b+1];if(v<best){best=v;ax=k;cut=b+1}}
    }
    const whole=((x1-x0)*(y1-y0)+(y1-y0)*(z1-z0)+(z1-z0)*(x1-x0))*(count-1.2)
    if(count<=3||(ax<0||best>=whole)&&count<=8){I[o+3]=s;I[o+7]=count;continue}
    let i=s,j=e-1
    if(ax>=0){const w=ch[ax]-cl[ax];while(i<=j){if(Math.min(B-1,(c[3*idx[i]+ax]-cl[ax])/w*B|0)<cut)i++;else{const t=idx[i];idx[i]=idx[j];idx[j--]=t}}}
    if(i===s||i===e)i=(s+e)>>1
    I[o+3]=used;I[o+7]=0;todo.push([used,s,i],[used+1,i,e]);used+=2
  }
  return {nodes:F.slice(0,used*8),order:idx}
}
const luma=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
export async function bake(spp){
  const mesh=await get('mesh'),tri=await get('tri',Uint8Array),veil=await get('veil'),domeText=await fetch('/in/dome').then(r=>r.status===200?r.text():null)
  if(mesh.length!==20)throw Error('This room has faces of its own; bake it with bake.cpp')
  const [,,nx,ny,nz,ox,oy,oz,sx,sy,sz,ux,uy,uz,r,g,b,kx,ky,kz]=mesh
  const buf=tri.buffer,head=new Float32Array(buf,0,3),[NV,NT,NM]=head,colour=new Float32Array(buf,12,NM*3),V=new Float32Array(buf,12+NM*12,NV*6),K=new Int32Array(buf,12+NM*12+NV*24,NT*4)
  // the veil: leaves that stand in the way of light but are not lit here. Nine numbers to a triangle, after albedo and what goes through
  const NL=veil?(veil.length-4)/9:0,all=NT+NL,P=new Float32Array(all*9)
  for(let i=0;i<NT;i++)for(let k=0;k<3;k++)for(let m=0;m<3;m++)P[9*i+3*k+m]=V[6*K[4*i+k]+m]
  if(NL)P.set(veil.subarray(4),NT*9)
  const pig=new Float32Array((NM+1)*4);for(let i=0;i<NM;i++)pig.set(colour.subarray(3*i,3*i+3),4*i);if(NL)pig.set(veil.subarray(0,4),4*NM)
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}),L=adapter.limits
  const dev=await adapter.requestDevice({requiredLimits:{maxStorageBufferBindingSize:L.maxStorageBufferBindingSize,maxBufferSize:L.maxBufferSize}})
  dev.lost.then(e=>{if(e.reason!=='destroyed')console.log('ERR the card gave up: '+e.message)})
  const store=(a,extra=0)=>{const q=dev.createBuffer({size:Math.max(32,a.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC|extra});dev.queue.writeBuffer(q,0,a);return q}
  const plant=list=>{ // these triangles, in a tree
    const n=list.length,t=performance.now(),Q=new Float32Array(n*9);for(let i=0;i<n;i++)Q.set(P.subarray(9*list[i],9*list[i]+9),9*i)
    const {nodes,order}=tree(Q,n),T=new Float32Array(n*12),U=new Uint32Array(T.buffer)
    for(let i=0;i<n;i++){const j=list[order[i]],o=12*i,a=9*j;for(let m=0;m<3;m++){T[o+m]=P[a+m];T[o+4+m]=P[a+3+m]-P[a+m];T[o+8+m]=P[a+6+m]-P[a+m]}U[o+3]=j<NT?K[4*j+3]:NM;U[o+7]=j<NT?1:2}
    console.log(n+' triangles in '+nodes.length/8+' boxes, '+(performance.now()-t|0)+' ms');return [store(nodes),store(T)]}
  // around every corner, its faces
  const cnt=new Uint32Array(NV+1);for(let i=0;i<NT;i++)for(let k=0;k<3;k++)cnt[K[4*i+k]+1]++;for(let i=0;i<NV;i++)cnt[i+1]+=cnt[i]
  const fill=cnt.slice(),near=new Uint32Array(NT*3);for(let i=0;i<NT;i++)for(let k=0;k<3;k++)near[fill[K[4*i+k]]++]=i
  const C=new Float32Array(NV*8),CU=new Uint32Array(C.buffer),A=new Float32Array(NT*12),AU=new Uint32Array(A.buffer)
  for(let v=0;v<NV;v++){
    C.set(V.subarray(6*v,6*v+3),8*v);C.set(V.subarray(6*v+3,6*v+6),8*v+4);CU[8*v+3]=cnt[v];CU[8*v+7]=cnt[v+1]-cnt[v];let run=0
    for(let q=cnt[v];q<cnt[v+1];q++){const i=near[q],a=K[4*i],b=K[4*i+1],c=K[4*i+2],e=[0,1,2].map(m=>V[6*b+m]-V[6*a+m]),f=[0,1,2].map(m=>V[6*c+m]-V[6*a+m])
      run+=Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]);A[4*q]=run;AU[4*q+1]=a===v?b:a;AU[4*q+2]=c===v?b:c}
  }
  const code=dev.createShaderModule({code:WGSL}),info=await code.getCompilationInfo();for(const m of info.messages)if(m.type==='error')throw Error(m.lineNum+': '+m.message)
  const dome=domeText?.trim().split(/\s+/).map(Number),uni=dev.createBuffer({size:160,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),uf=new Float32Array(40),uu=new Uint32Array(uf.buffer)
  uf.set([ux,uy,uz],0);uu[3]=spp;uf.set([r,g,b],4);if(dome){uf.set(dome.slice(0,3),8);uf.set(dome.slice(3,6),12);uf[15]=dome[12];uf.set(dome.slice(6,9),16);uf.set(dome.slice(9,12),20)}
  uu[23]=nx;uf.set([ox,oy,oz],24);uu[27]=ny;uf.set([sx,sy,sz],28);uu[31]=nz;uf.set([kx,ky,kz],32);uu[35]=dome?1:0
  const pb=store(pig),cb=store(C),ab=store(A)
  async function run(entry,count,cells,[nb,tb]){
    const t=performance.now(),sum=dev.createBuffer({size:cells*32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const pipe=await dev.createComputePipelineAsync({layout:'auto',compute:{module:code,entryPoint:entry}}),mine=[[0,nb],[1,tb],[2,pb],[3,uni],[4,sum]];if(entry==='stone')mine.push([5,cb],[6,ab])
    const group=dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:mine.map(([binding,buffer])=>({binding,resource:{buffer}}))})
    // small helpings: the screen has to be drawn in between
    const piece=entry==='stone'?65536:8192,step=16
    for(let s=0;s<spp;s+=step){for(let from=0;from<count;from+=piece){uu[7]=from;uu[11]=Math.min(step,spp-s);uu[19]=s;dev.queue.writeBuffer(uni,0,uf);const e=dev.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(pipe);c.setBindGroup(0,group);c.dispatchWorkgroups(Math.ceil(Math.min(piece,count-from)/64));c.end();dev.queue.submit([e.finish()])}await dev.queue.onSubmittedWorkDone()}
    const back=dev.createBuffer({size:cells*32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),e=dev.createCommandEncoder();e.copyBufferToBuffer(sum,0,back,0,cells*32);dev.queue.submit([e.finish()]);await back.mapAsync(GPUMapMode.READ)
    const a=new Float32Array(back.getMappedRange().slice(0));back.destroy();sum.destroy();console.log(entry+': '+count+' places, '+spp+' rays each, '+((performance.now()-t)/1000).toFixed(1)+' s');return a
  }
  const encode=list=>{const o=new Uint8Array(list.reduce((s,l)=>s+l.length,0));let at=0;for(const l of list)for(let i=0;i<l.length;i++)o[at++]=Math.round(255*Math.sqrt(Math.sqrt(Math.min(1,Math.max(0,l[i]*.25)))));return o}
  const send=(n,a)=>fetch('/out/'+n,{method:'POST',body:a})
  // --- probes: leaves shade themselves in their own way, so the air is measured without them
  const hollow=new Set((await fetch('/in/hollow').then(r=>r.status===200?r.text():'')).split(' ').filter(Boolean).map(Number)),every=Array.from({length:all},(_,i)=>i)
  const bare=plant(every.filter(i=>i<NT&&!hollow.has(K[4*i+3]))),cells=nx*ny*nz,pr=await run('probe',cells,cells*6,bare),ps=new Float32Array(cells*18),pq=new Float32Array(cells*18)
  for(let i=0;i<cells*6;i++)for(let m=0;m<3;m++){ps[3*i+m]=pr[8*i+m]/spp;pq[3*i+m]=pr[8*i+4+m]/spp}
  // A place inside a wall takes after the free ones round it
  const solid=await get('buried')
  if(solid){
    const p={probeMin:[ox,oy,oz],probeSize:[sx,sy,sz],grid:[nx,ny,nz]},free=new Uint8Array(cells).fill(1)
    for(let i=0;i<cells;i++){const c=[i%nx,Math.floor(i/nx)%ny,Math.floor(i/nx/ny)].map((v,k)=>p.probeMin[k]+p.probeSize[k]*(v+.5)/p.grid[k]);for(let b=0;b<solid.length;b+=6)if([0,1,2].every(k=>c[k]>solid[b+k]-.03&&c[k]<solid[b+3+k]+.03))free[i]=0}
    for(let pass=0;pass<4;pass++){const was=free.slice();for(let i=0;i<cells;i++)if(!was[i]){
      const x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/nx/ny),l=[];if(x)l.push(i-1);if(x<nx-1)l.push(i+1);if(y)l.push(i-nx);if(y<ny-1)l.push(i+nx);if(z)l.push(i-nx*ny);if(z<nz-1)l.push(i+nx*ny)
      const ok=l.filter(j=>was[j]);if(!ok.length)continue
      for(const v of [ps,pq])for(let m=0;m<18;m++){const at=j=>3*(Math.floor(m/3)*cells+j)+m%3;v[at(i)]=ok.reduce((q,j)=>q+v[at(j)],0)/ok.length}
      free[i]=1}}
  }
  await send('volume',encode([ps,pq]))
  // --- stone
  const full=NL||hollow.size?plant(every):bare,st=await run('stone',NV,NV,full)
  let S=new Float32Array(NV*6);const trust=new Float32Array(NV)
  for(let v=0;v<NV;v++){const good=st[8*v+3],k=1/Math.max(1,good);trust[v]=good/spp;for(let m=0;m<3;m++){S[6*v+m]=st[8*v+m]*k;S[6*v+3+m]=st[8*v+4+m]*k}}
  const nd=(a,b)=>V[6*a+3]*V[6*b+3]+V[6*a+4]*V[6*b+4]+V[6*a+5]*V[6*b+5]
  const each=(v,f)=>{for(let q=cnt[v];q<cnt[v+1];q++){const i=near[q];for(let k=0;k<3;k++)f(K[4*i+k])}}
  // Covered corners are given what the free ones next to them have.
  for(let pass=0;pass<6;pass++){const was=trust.slice(),old=S.slice();for(let v=0;v<NV;v++)if(was[v]<.55){let w=0;const a=[0,0,0,0,0,0];each(v,j=>{if(was[j]>=.55){const k=Math.max(0,nd(v,j))**4;w+=k;for(let m=0;m<6;m++)a[m]+=old[6*j+m]*k}});if(w>.01){for(let m=0;m<6;m++)S[6*v+m]=a[m]/w;trust[v]=.6}}}
  // Pieces that meet share their light along the seam.
  const twins=[],box=new Map();for(let v=0;v<NV;v++){const k=Math.round(V[6*v]*1000)+','+Math.round(V[6*v+1]*1000)+','+Math.round(V[6*v+2]*1000);const l=box.get(k);if(l)l.push(v);else box.set(k,[v])}
  for(let left of box.values())while(left.length>1){const same=[],rest=[];for(const j of left)(j===left[0]||nd(left[0],j)>.95?same:rest).push(j);if(same.length>1)twins.push(same);left=rest}
  const join=()=>{for(const t of twins)for(let m=0;m<6;m++){let a=0;for(const i of t)a+=S[6*i+m];a/=t.length;for(const i of t)S[6*i+m]=a}}
  join()
  const bright=(a,v)=>luma(a,6*v)+luma(a,6*v+3)
  for(let pass=0;pass<3;pass++){const old=S.slice();for(let v=0;v<NV;v++){let w=2;const a=[0,1,2,3,4,5].map(m=>old[6*v+m]*2),l=bright(old,v);each(v,j=>{if(j===v)return;const d=(bright(old,j)-l)/(.03+.09*l),k=.5*Math.max(0,nd(v,j))**24*Math.exp(-.5*d*d);w+=k;for(let m=0;m<6;m++)a[m]+=old[6*j+m]*k});for(let m=0;m<6;m++)S[6*v+m]=a[m]/w}join()}
  const a=new Float32Array(NV*3),c=new Float32Array(NV*3);for(let v=0;v<NV;v++)for(let m=0;m<3;m++){a[3*v+m]=S[6*v+m];c[3*v+m]=S[6*v+3+m]}
  await send('stone',encode([a,c]))
}
