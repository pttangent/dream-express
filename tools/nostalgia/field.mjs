// The room as a field of distances: how far it is from here to the nearest solid thing. node tools/nostalgia/field.mjs
// (run it again whenever a piece of furniture is moved)
import {createRequire} from 'node:module'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const HOST=process.env.HOST||'http://localhost:5214/'
const H=.03,O=[-2.76,0,-15.03],N=[185,104,645],R=.12,WORK=8
if(!isMainThread){
  const {tris,z0,z1}=workerData,t=new Float32Array(tris),nz=z1-z0,out=new Float32Array(N[0]*N[1]*nz).fill(R*R)
  for(let i=0;i<t.length;i+=9){
    const ax=t[i],ay=t[i+1],az=t[i+2],bx=t[i+3],by=t[i+4],bz=t[i+5],cx=t[i+6],cy=t[i+7],cz=t[i+8]
    const k0=Math.max(z0,Math.ceil((Math.min(az,bz,cz)-R-O[2])/H)),k1=Math.min(z1-1,Math.floor((Math.max(az,bz,cz)+R-O[2])/H));if(k0>k1)continue
    const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-R-O[0])/H)),i1=Math.min(N[0]-1,Math.floor((Math.max(ax,bx,cx)+R-O[0])/H)),j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-R-O[1])/H)),j1=Math.min(N[1]-1,Math.floor((Math.max(ay,by,cy)+R-O[1])/H))
    const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az
    for(let k=k0;k<=k1;k++){const z=O[2]+k*H;for(let j=j0;j<=j1;j++){const y=O[1]+j*H;for(let m=i0;m<=i1;m++){const x=O[0]+m*H,o=((k-z0)*N[1]+j)*N[0]+m
      // nearest point of a triangle (Ericson)
      let qx,qy,qz;const apx=x-ax,apy=y-ay,apz=z-az,d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz
      if(d1<=0&&d2<=0){qx=ax;qy=ay;qz=az}else{const bpx=x-bx,bpy=y-by,bpz=z-bz,d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz
        if(d3>=0&&d4<=d3){qx=bx;qy=by;qz=bz}else{const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);qx=ax+v*abx;qy=ay+v*aby;qz=az+v*abz}else{const cpx=x-cx,cpy=y-cy,cpz=z-cz,d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz
          if(d6>=0&&d5<=d6){qx=cx;qy=cy;qz=cz}else{const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);qx=ax+w*acx;qy=ay+w*acy;qz=az+w*acz}else{const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);qx=bx+w*(cx-bx);qy=by+w*(cy-by);qz=bz+w*(cz-bz)}else{const s=va+vb+vc;if(!(Math.abs(s)>1e-20)){qx=ax;qy=ay;qz=az}else{const v=vb/s,w=vc/s;qx=ax+abx*v+acx*w;qy=ay+aby*v+acy*w;qz=az+abz*v+acz*w}}}}}}}
      const e=(x-qx)**2+(y-qy)**2+(z-qz)**2;if(e<out[o])out[o]=e}}}}
  parentPort.postMessage(out.buffer,[out.buffer])
}else{
  const t0=Date.now(),{chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)))
  await p.goto(HOST+'?study&capture&room=5',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.waitForTimeout(500);await p.addScriptTag({content:readFileSync(new URL('geo.js',import.meta.url),'utf8')})
  const n=await p.evaluate(()=>{const L=GEO.collect().filter(o=>!/^~|^PLANETS|Ribbon|Suspended biplane/.test(o.k)&&o.b[0]<2.9&&o.b[3]>-2.9&&o.b[5]>-15.2&&o.b[2]<4.5),s=L.reduce((a,o)=>a+o.t.length,0),t=new Float32Array(s);let i=0;for(const o of L){t.set(o.t,i);i+=o.t.length}window.T_=new Uint8Array(t.buffer);return T_.length})
  const parts=[],S=12e6;for(let i=0;i<n;i+=S)parts.push(Buffer.from(await p.evaluate(([i,S])=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob([T_.subarray(i,i+S)]))}),[i,S]),'base64'));await b.close()
  const all=Buffer.concat(parts),sh=new SharedArrayBuffer(all.length);new Uint8Array(sh).set(all);console.log((n/36e6).toFixed(2)+' M triangles',((Date.now()-t0)/1000).toFixed(0)+' s')
  const cut=Array.from({length:WORK+1},(_,i)=>Math.round(N[2]*i/WORK)),d=new Float32Array(N[0]*N[1]*N[2])
  await Promise.all(cut.slice(0,-1).map((z0,i)=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{tris:sh,z0,z1:cut[i+1]}});w.on('message',m=>{d.set(new Float32Array(m),z0*N[0]*N[1]);ok()});w.on('error',no)})))
  for(let i=0;i<d.length;i++)d[i]=Math.sqrt(d[i])
  // what the air of the room cannot get to is solid
  const seen=new Uint8Array(d.length),q=new Int32Array(d.length),at=(x,y,z)=>(Math.round((z-O[2])/H)*N[1]+Math.round((y-O[1])/H))*N[0]+Math.round((x-O[0])/H);let h=0,e=0;for(const s of [at(.4,1.2,-4),at(.2,1.4,-13)])if(!seen[s]){seen[s]=1;q[e++]=s}
  const step=[1,-1,N[0],-N[0],N[0]*N[1],-N[0]*N[1]];while(h<e){const c=q[h++],x=c%N[0],y=Math.floor(c/N[0])%N[1],z=Math.floor(c/(N[0]*N[1]));for(let k=0;k<6;k++){if(k===0&&x===N[0]-1||k===1&&!x||k===2&&y===N[1]-1||k===3&&!y||k===4&&z===N[2]-1||k===5&&!z)continue;const m=c+step[k];if(!seen[m]&&d[m]>.0165){seen[m]=1;q[e++]=m}}}
  const o=new Uint8Array(d.length);let inside=0;for(let z=0;z<N[2];z++)for(let y=0;y<N[1];y++)for(let x=0;x<N[0];x++){const i=(z*N[1]+y)*N[0]+x;let ok=seen[i];if(!ok)near:for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b,Z=z+c;if(X>=0&&Y>=0&&Z>=0&&X<N[0]&&Y<N[1]&&Z<N[2]&&seen[(Z*N[1]+Y)*N[0]+X]){ok=1;break near}}if(ok)o[i]=Math.min(255,Math.round(d[i]/R*255));else inside++}
  const z=gzipSync(o,{level:9});writeFileSync(new URL('../../public/bedroom/room.field',import.meta.url),z);console.log('air',(e/d.length*100).toFixed(0)+'%, solid',(inside/d.length*100).toFixed(0)+'%, file',(z.length/1e6).toFixed(2)+' MB',((Date.now()-t0)/1000).toFixed(0)+' s')
}
