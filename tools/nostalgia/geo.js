// in the page: every solid thing as triangles, by owner; and where two of them run through each other
window.GEO=(()=>{
  const skipName=/beam|Drifting|Cloud|Stars|dust|halo|glow$|Phosphor|String|Suspended thread|Paper strip|Loose pencil|crayon|Ship print|Ship stars|Ship dials|marks$|decal|Tape label|badge/i
  function owners(){
    const L=study.current.live,m=new Map();for(const [i,e] of L.drift.list.entries())m.set(e.obj,'~'+e.obj.name+'#'+i)
    m.set(L.ship.root,'SHIP');m.set(L.box.root,'TOYBOX');for(const k of ['rocket','SaturnV','Columbia'])m.set(L.kits[k],k);m.set(L.kits.planets.root,'PLANETS')
    study.current.scene.traverse(o=>{if(/^(Spare tape|Oscillating floor fan|Christmas 1994|Telescope)/.test(o.name))m.set(o,o.name.toUpperCase());if(o.userData.audit)m.set(o,o.userData.audit)})
    const g=L.gear;for(const k of Object.keys(g.spec||{})){}
    return m}
  function collect(){
    const own=owners(),S=study.current.scene;S.updateMatrixWorld(true);const out=new Map()
    const vis=(o)=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}
    S.traverse(o=>{if(!o.isMesh||!vis(o)||skipName.test(o.name)||[o.material].flat().every(m=>m.isShaderMaterial||m.opacity<.05))return
      let label=null;for(let q=o;q&&q!==S;q=q.parent)if(own.has(q)){label=own.get(q);break}
      const g=o.geometry,P=g.attributes.position,I=g.index?.array,n=I?I.length:P.count,put=(M,lab)=>{const e=M.elements,t=new Float32Array(n*3);for(let i=0;i<n;i++){const j=I?I[i]:i,x=P.getX(j),y=P.getY(j),z=P.getZ(j);t[3*i]=e[0]*x+e[4]*y+e[8]*z+e[12];t[3*i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];t[3*i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}if(!out.has(lab))out.set(lab,[]);out.get(lab).push(t)}
      const base=label||(o.name||'(no name)')+'|'+o.id
      if(o.isInstancedMesh){const M=o.matrixWorld.clone(),K=o.matrixWorld.clone();for(let i=0;i<o.count;i++){o.getMatrixAt(i,K);if(Math.abs(K.determinant())<1e-12)continue;put(M.clone().multiply(K),label||base+'['+i+']')}}else put(o.matrixWorld,base)})
    const list=[];for(const [k,a] of out){const n=a.reduce((s,t)=>s+t.length,0),t=new Float32Array(n);let i=0;for(const q of a){t.set(q,i);i+=q.length}const b=[9,9,9,-9,-9,-99];b[5]=-99;b[2]=99;for(let j=0;j<n;j+=3)for(let d=0;d<3;d++){b[d]=Math.min(b[d],t[j+d]);b[d+3]=Math.max(b[d+3],t[j+d])}list.push({k,t,b})}return list}
  // things, not batches: what is of one make and touches is one thing
  const make=k=>k.replace(/\|\d+(\[\d+\])?$/,'').replace(/[ _]?•?_?(ABS|Aluminium|Bakelite|Rubber|Enamel|Wood)$/,'').replace(/ (paint|polish|steel|chrome|fabric|vinyl|wood|brass|enamel|ebonite|rubber|nickel|canvas|cotton|abs|paper|skin|foil|tin|lit|aluminium|bakelite|plush|visor)$/,'').replace(/ · (card|edge|tape|masking|foil|)$/,'')
  function things(){
    const by=new Map();for(const o of collect()){const m=/^[~@]|^[A-Z ·0-9]+$|^(rocket|SaturnV|Columbia)$/.test(o.k)?o.k:make(o.k);if(!by.has(m))by.set(m,[]);by.get(m).push(o.t)}
    const out=[];for(const [k,a] of by){const n=a.reduce((s,t)=>s+t.length,0),t=new Float32Array(n);let i=0;for(const q of a){t.set(q,i);i+=q.length}
      const whole=/^[~@]|^[A-Z ·0-9]+$|^(rocket|SaturnV|Columbia|skyPaper|carpet|plaster|cornice|sill|frame|stain|oak|walnut|hush|blind)$/.test(k),nt=n/9,up=new Int32Array(nt).map((_,i)=>i),find=x=>{while(up[x]!==x)x=up[x]=up[up[x]];return x}
      if(!whole){const C=.004,cell=new Map();for(let j=0;j<nt;j++){const p=j*9,L=Math.max(Math.hypot(t[p+3]-t[p],t[p+4]-t[p+1],t[p+5]-t[p+2]),Math.hypot(t[p+6]-t[p],t[p+7]-t[p+1],t[p+8]-t[p+2])),m=Math.min(24,Math.max(1,Math.ceil(L/C)));for(let u=0;u<=m;u++)for(let v=0;v<=m-u;v++){const f=u/m,g=v/m,x=Math.floor((t[p]+(t[p+3]-t[p])*f+(t[p+6]-t[p])*g+5)/C),y=Math.floor((t[p+1]+(t[p+4]-t[p+1])*f+(t[p+7]-t[p+1])*g+1)/C),z=Math.floor((t[p+2]+(t[p+5]-t[p+2])*f+(t[p+8]-t[p+2])*g+20)/C),key=(x*4096+y)*8192+z,o=cell.get(key);if(o===undefined)cell.set(key,j);else{const A=find(o),B=find(j);if(A!==B)up[B]=A}}}}
      const g=new Map();for(let j=0;j<nt;j++){const r=whole?0:find(j);if(!g.has(r))g.set(r,[]);g.get(r).push(j)}let c=0;for(const l of g.values()){const u=new Float32Array(l.length*9);l.forEach((j,i)=>u.set(t.subarray(j*9,j*9+9),i*9));const b=[99,99,99,-99,-99,-99];for(let j=0;j<u.length;j+=3)for(let d=0;d<3;d++){b[d]=Math.min(b[d],u[j+d]);b[d+3]=Math.max(b[d+3],u[j+d])}out.push({k:k+(whole?'':'/'+c++),t:u,b})}}
    return out}
  // what hangs on nothing: from the floor and the walls along everything that touches (3 mm)
  function adrift(){
    const L=things(),shell=/^(carpet|skyPaper|plaster|cornice|sill|frame|stain|oak|walnut|hush|blind)$/,seen=new Set(),q=[],near=(A,B)=>{for(let d=0;d<3;d++)if(A.b[d]>B.b[d+3]+.0085||B.b[d]>A.b[d+3]+.0085)return false;return true}
    const touch=(A,B)=>{if(pair(A,B))return true;for(let d=0;d<3;d++)for(const s of [-.008,.008,-.003,.003]){const t=A.t.slice();for(let i=d;i<t.length;i+=3)t[i]+=s;const b=A.b.slice();b[d]+=s;b[d+3]+=s;if(pair({t,b},B))return true}return false}
    L.forEach((o,i)=>{if(shell.test(o.k)){seen.add(i);q.push(i)}});while(q.length){const i=q.shift();for(let j=0;j<L.length;j++)if(!seen.has(j)&&near(L[i],L[j])&&(L[j].t.length<L[i].t.length?touch(L[j],L[i]):touch(L[i],L[j]))){seen.add(j);q.push(j)}}
    return {n:L.length,r:L.filter((o,i)=>!seen.has(i)).map(o=>({a:o.k,b:'nothing',n:o.t.length/9,size:[0,1,2].map(d=>Math.round(1000*(o.b[d+3]-o.b[d]))),at:[0,1,2].map(d=>+((o.b[d]+o.b[d+3])/2).toFixed(3))}))}}
  function every(){const L=things(),r=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i],B=L[j];if(A.k.split('/')[0]===B.k.split('/')[0])continue;const h=pair(A,B);if(h)r.push({a:A.k,b:B.k,...h})}return {n:L.length,r}}
  // edge of one through the face of the other
  function cross(a,i,b,j,out){let hit=0;for(let s=0;s<2;s++){const A=s?b:a,B=s?a:b,p=s?j:i,q=s?i:j
    const e1x=B[q+3]-B[q],e1y=B[q+4]-B[q+1],e1z=B[q+5]-B[q+2],e2x=B[q+6]-B[q],e2y=B[q+7]-B[q+1],e2z=B[q+8]-B[q+2]
    for(let k=0;k<3;k++){const u=p+3*k,v=p+3*((k+1)%3),dx=A[v]-A[u],dy=A[v+1]-A[u+1],dz=A[v+2]-A[u+2],hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<1e-13)continue;const f=1/det,sx=A[u]-B[q],sy=A[u+1]-B[q+1],sz=A[u+2]-B[q+2],U=f*(sx*hx+sy*hy+sz*hz);if(U<0||U>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,W=f*(dx*qx+dy*qy+dz*qz);if(W<0||U+W>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t<0||t>1)continue;out.push(A[u]+t*dx,A[u+1]+t*dy,A[u+2]+t*dz);hit=1}}return hit}
  const tb=(t,i,e)=>{for(let d=0;d<3;d++){e[d]=Math.min(t[i+d],t[i+3+d],t[i+6+d]);e[d+3]=Math.max(t[i+d],t[i+3+d],t[i+6+d])}}
  function pair(A,B){
    const lo=[0,1,2].map(d=>Math.max(A.b[d],B.b[d])-1e-4),hi=[3,4,5].map(d=>Math.min(A.b[d],B.b[d])+1e-4);if(lo.some((v,d)=>v>hi[d]))return null
    const e=[0,0,0,0,0,0],pick=T=>{const r=[];for(let i=0;i<T.t.length;i+=9){tb(T.t,i,e);if(e[0]<=hi[0]&&e[3]>=lo[0]&&e[1]<=hi[1]&&e[4]>=lo[1]&&e[2]<=hi[2]&&e[5]>=lo[2])r.push(i)}return r},a=pick(A);if(!a.length)return null;const c=pick(B);if(!c.length)return null
    const C=Math.max(.012,Math.max(...hi.map((v,d)=>v-lo[d]))/40),grid=new Map(),key=(x,y,z)=>x*4000000+y*2000+z,cl=(v,d)=>Math.floor((Math.min(Math.max(v,lo[d]),hi[d])-lo[d])/C)
    for(const i of c){tb(B.t,i,e);const n=[0,1,2].map(d=>[cl(e[d],d),cl(e[d+3],d)]);for(let x=n[0][0];x<=n[0][1];x++)for(let y=n[1][0];y<=n[1][1];y++)for(let z=n[2][0];z<=n[2][1];z++){const k=key(x,y,z);let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(i)}}
    const pts=[],f=[0,0,0,0,0,0];for(const i of a){tb(A.t,i,e);const seen=new Set(),n=[0,1,2].map(d=>[cl(e[d],d),cl(e[d+3],d)]);for(let x=n[0][0];x<=n[0][1];x++)for(let y=n[1][0];y<=n[1][1];y++)for(let z=n[2][0];z<=n[2][1];z++)for(const j of grid.get(key(x,y,z))||[]){if(seen.has(j))continue;seen.add(j);tb(B.t,j,f);if(e[0]>f[3]||e[3]<f[0]||e[1]>f[4]||e[4]<f[1]||e[2]>f[5]||e[5]<f[2])continue;cross(A.t,i,B.t,j,pts)}if(pts.length>60000)break}
    if(!pts.length)return null;const b=[99,99,99,-99,-99,-99];for(let i=0;i<pts.length;i+=3)for(let d=0;d<3;d++){b[d]=Math.min(b[d],pts[i+d]);b[d+3]=Math.max(b[d+3],pts[i+d])}
    const size=[0,1,2].map(d=>Math.round(1000*(b[d+3]-b[d])));return {n:pts.length/3,size,at:[0,1,2].map(d=>+((b[d]+b[d+3])/2).toFixed(3))}}
  // A: which owners to test; against everything
  function audit(test,ignore=()=>false){const L=collect(),A=L.filter(o=>test.test(o.k)),r=[],done=new Set();for(const a of A)for(const b of L){if(a===b||done.has(b.k)||ignore(a.k,b.k))continue;const h=pair(a,b);if(h)r.push([a.k,b.k,h])
      }return r.map(([a,b,h])=>({a,b,...h}))}
  return {collect,pair,audit,owners,things,every,adrift}
})()
