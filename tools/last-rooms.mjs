import {chromium} from 'playwright'
import {createServer} from 'vite'
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,existsSync,readFileSync,renameSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {STOPS,FOYER,WAKE,isOpen} from '../src/curation.js'
import {PARTS} from '../src/lastLine.js'
import {carriages,carriage} from '../src/carriages.js'
// The last carriage shows every room one came through once more, as a cut through itself: what one sees at right
// angles to the way, all round, place after place. These are pictures, taken here. When a room has changed, or
// another one is opened, they have to be taken again.
//   node tools/last-rooms.mjs 5 6        take these again (public/last/room-N.webp and room-N-far.webp; wants Python with numpy, scipy, Pillow)
//   node tools/last-rooms.mjs --host http://localhost:5235/ 9     from another copy of the project, whose server lends study.draw and study.T
//        --rows 6144 --places 1201 --out .work/try/     finer or coarser than usual (4096 all round, 801 on the way), to compare
//   node tools/last-rooms.mjs a-name      of a carriage in carriages/, into its own folder: passage.webp and passage-far.webp
//   node tools/last-rooms.mjs --check    is there a cut of every open room, in the order of the train, and is it of the room as it now is
// room: [z, x] from place to place the way one goes through it; exposure; height of the floor one stands on
const ROOMS={1:{way:[[3,0],[-18,0]],ev:1.58},2:{way:[[3,0],[-14,0]],ev:.66},3:{way:[[3,0],[-18,0]],ev:1.3},4:{way:[[3,0],[-14,0]],ev:1,floor:.55},5:{way:[[3,0],[-14,0]],ev:1.084},6:{way:[[3,0],[-11.8,0]],ev:1.34},
  7:{way:[[8.2,0],[-14.6,0]],ev:1.3},
  // past the chair, along the wall behind the heap, and back to the middle
  8:{way:[[3.2,0],[2.4,-.4],[1.2,-1.2],[-.4,-3.02],[-6.9,-3.02],[-8.4,-2.7],[-10.2,-1.4],[-12,0],[-13.9,0]]},
  // round the first blue wall, across behind it, along the other side, through the wall that cannot be passed standing up, and over the grass to the red door
  9:{way:[[3.4,0],[1.4,.35],[.45,1.65],[-3.05,1.65],[-3.95,-1.75],[-6.5,-1.75],[-8.4,-.3],[-9.6,.1],[-16.4,0]]},
  10:{way:[[3.3,0],[-20.4,0]]}}
for(const c of carriages)ROOMS[c.number]={way:c.way??[[3.3,0],[4.7-c.length,0]]}
// a picture of the same room taken twice differs by about 1 to 3, another furnishing by 8 (water, clouds, things that move)
const SAME=5,root=fileURLToPath(new URL('..',import.meta.url)),out=root+'.work/last-rooms/';mkdirSync(out,{recursive:true})
const args=process.argv.slice(2),check=args.includes('--check'),after=k=>args.includes(k)?args[args.indexOf(k)+1]:null,ROWS=+(after('--rows')||4096),PLACES=+(after('--places')||801),asked=args.filter((a,i)=>!a.startsWith('--')&&!args[i-1]?.match(/^--(host|rows|places|out)$/)&&(/^\d+$/.test(a)||carriage(a))).map(a=>carriage(a)?.number??Number(a))
const open=STOPS.filter(n=>n&&n!==FOYER&&n!==WAKE&&isOpen(n)),line=PARTS.filter(p=>p.kind===2).map(p=>p.room).reverse();let bad=0
const fail=t=>{bad++;console.log('FAIL '+t)}
for(const n of open){if(!line.includes(n))fail('room '+n+' is open, and the last carriage goes past without it (ROOMS in src/lastLine.js)');for(const f of ['','-far'])if(!existsSync(root+`public/last/room-${n}${f}.webp`))fail(`public/last/room-${n}${f}.webp is missing`);if(!ROOMS[n])fail('room '+n+' has no line in ROOMS of this tool')}
{const a=line.filter(n=>open.includes(n));if(a.join()!==open.filter(n=>a.includes(n)).join())fail('the order there is '+a.join(' ')+', the train has '+open.join(' '))}
if(!bad)console.log('ok   every open room is on the line, in its order: '+open.join(' '))
const from=after('--host'),rooms=(asked.length?asked:open).filter(n=>ROOMS[n]&&(from||isOpen(n)||carriage(n)))
// the project's own pages, only that the tool may draw by itself
const server=from?null:await createServer({root,logLevel:'error',cacheDir:root+'.work/last-rooms/vite',server:{port:5223,hmr:false,watch:null},plugins:[{name:'lend',enforce:'pre',transform(c,id){if(id.replace(/\\/g,'/').endsWith('/main.js')&&c.includes('window.study={'))return c.replace('window.study={','window.study={draw,T,')}}]})
await server?.listen();const host=from||server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'),'--ignore-gpu-blocklist']})
async function scan(id,places,H){
  const {way,ev=null,floor:FL=0}=ROOMS[id],p=await browser.newPage({viewport:{width:640,height:480}});p.on('pageerror',e=>fail(id+' '+e.message.slice(0,200)))
  await p.goto(host+'?study&capture&room='+id,{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:80000});await p.waitForTimeout(1500)
  try{return await p.evaluate(async({way,N,ev,H,FL})=>{
  const {draw,T,renderer:R,current:w}=study,gl=R.getContext(),W=48,Q=H/4,where=z=>{const i=Math.max(0,way.findLastIndex((q,i)=>i<way.length-1&&q[0]>=z)),a=way[i],b=way[i+1],k=(z-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k};R.setAnimationLoop(null);R.setPixelRatio(1);R.setSize(W,Q*2,false)
  const p=w.p;p.vignette=0;p.grain=0;const cam=new T.PerspectiveCamera(90,W/(Q*2),.03,160);cam.rotation.order='YXZ'
  const depth=new T.WebGLRenderTarget(W,Q*2,{depthTexture:new T.DepthTexture(W,Q*2,T.FloatType)}),flat=new T.WebGLRenderTarget(1,Q*2,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),S=new T.Scene(),fc=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const m=new T.ShaderMaterial({uniforms:{d:{value:depth.depthTexture}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D d;void main(){float z=texelFetch(d,ivec2(${W/2},int(gl_FragCoord.y)),0).r;gl_FragColor=vec4(.03*160./(160.-z*(160.-.03)),0.,0.,1.);}`,depthTest:false,depthWrite:false});S.add(new T.Mesh(new T.PlaneGeometry(2,2),m))
  const col=new Uint8Array(N*H*3),far=new Float32Array(N*H),floor=[],px=new Uint8Array(4*Q*2),dz=new Float32Array(4*Q*2)
  const dirs=[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0]],ups=[[0,1,0],[-1,0,0],[0,-1,0],[1,0,0]]   // round from the right, over the top
  const look=(k,x,y,z)=>{cam.position.set(x,y,z);const f=new T.Vector3(...dirs[k]),u=new T.Vector3(...ups[k]),r=f.clone().cross(u);cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r,u,f.clone().negate()));cam.updateMatrixWorld(true)}
  const far_=()=>{const t=R.getRenderTarget();R.setRenderTarget(depth);R.render(w.scene,cam);R.setRenderTarget(flat);R.render(S,fc);R.readRenderTargetPixels(flat,0,0,1,Q*2,dz);R.setRenderTarget(t)}
  // who walks there sees to both sides at once: plants are only drawn where somebody looks
  let clock=30;const walker=new T.PerspectiveCamera(170,20,.03,160);walker.rotation.order='YXZ'
  for(let i=0;i<N;i++){const z=way[0][0]+(way.at(-1)[0]-way[0][0])*i/(N-1),ax=where(z);let y=1.55;walker.position.set(ax,y,z);clock+=1.6/N;w.tick(clock,walker,false)
    look(3,ax,2.0,z);far_();const fl=2.0-dz[Q];floor.push(fl);y=FL+1.5
    for(let k=0;k<4;k++){look(k,ax,y,z);far_();draw(w,cam,.016,0,clock,ev??p.exposure,null);R.setRenderTarget(null);gl.readPixels(W/2,0,1,Q*2,gl.RGBA,gl.UNSIGNED_BYTE,px)
      for(let j=0;j<Q;j++){const a=(j+.5)/Q*Math.PI/2-Math.PI/4,s=(Math.tan(a)*.5+.5)*Q*2-.5,s0=Math.max(0,Math.min(Q*2-1,Math.floor(s))),s1=Math.min(Q*2-1,s0+1),f=Math.max(0,s-s0),row=(k*Q+j-Q/2+H)%H,at=(row*N+i);for(let c=0;c<3;c++)col[at*3+c]=px[s0*4+c]*(1-f)+px[s1*4+c]*f;far[at]=dz[Math.round(Math.min(Q*2-1,Math.max(0,s)))*4]/Math.cos(a)}}
    if(i%40===39)await new Promise(r=>setTimeout(r))}
  const s=u=>{let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)};return {N,H,floor,col:s(col),far:s(new Uint8Array(far.buffer))}},{way,N:places,ev:ev,H,FL})}finally{await p.close()}
}
// the light and dark of a small picture; compared with what is there, it says whether this is still the same room
const small=async(src,places,H)=>{const p=await browser.newPage();try{return Buffer.from(await p.evaluate(async([src,w,h])=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,w,h);const d=g.getImageData(0,0,w,h).data,o=[];for(let k=0;k<d.length;k+=4)o.push(d[k],d[k+1],d[k+2]);return o},[src,places,H]))}finally{await p.close()}}
const soft=(a,w,h)=>{const B=16,W=Math.floor(w/B),V=Math.floor(h/B),o=new Float64Array(W*V*3);for(let y=0;y<V*B;y++)for(let x=0;x<W*B;x++)for(let c=0;c<3;c++)o[((y/B|0)*W+(x/B|0))*3+c]+=a[(y*w+x)*3+c]/B/B;return o}
const lanes=[...rooms],one=async()=>{for(let id;(id=lanes.shift())!=null;){const t=Date.now(),places=check?241:PLACES*2,H=check?1024:ROWS*2   // twice as fine, and laid together two by two
 
  try{const r=await scan(id,places,H),col=Buffer.from(r.col,'base64')
    if(check){const was=await small('data:image/webp;base64,'+readFileSync(root+`public/last/room-${id}.webp`).toString('base64'),places,H),a=soft(col,places,H),b=soft(was,places,H);let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);s/=a.length;s<=SAME?console.log(`ok   room ${id} looks as it does there (${s.toFixed(1)})`):fail(`room ${id} has changed since its cut was taken (${s.toFixed(1)}): node tools/last-rooms.mjs ${id}`)}
    else{writeFileSync(out+id+'.col',col);writeFileSync(out+id+'.far',Buffer.from(r.far,'base64'));writeFileSync(out+id+'.json',JSON.stringify({N:r.N,H:r.H}));const q=spawnSync(process.env.PYTHON||'python',[root+'tools/last-rooms.py',carriage(id)?'carriages/'+carriage(id).folder+'/':after('--out')||'public/last/',String(id)],{cwd:root,encoding:'utf8'});if(!q.status&&carriage(id))for(const f of ['','-far'])renameSync(root+`carriages/${carriage(id).folder}/room-${id}${f}.webp`,root+`carriages/${carriage(id).folder}/passage${f}.webp`);if(q.status)fail(id+' '+q.stderr.slice(-400));else console.log(`ok   room ${id} taken again, ${((Date.now()-t)/1000).toFixed(0)} s`)}
  }catch(e){fail('room '+id+' '+e.message.slice(0,300))}}}
await Promise.all(check?[one(),one(),one()]:[one(),one()]);await browser.close();await server?.close();process.exit(bad?1:0)
