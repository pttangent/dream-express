// node tools/webcore-bake.mjs [samples] [--blocks] : light for carriage 07.
// --blocks first asks the page itself (dev server on 5177, or HOST) for everything that stands in the room, as coloured blocks.
// The lightmap is traced with the blocks in place, the probes without them: a probe inside a chair is a black hole.
import fs from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
import {planFor} from '../src/rooms.js'
import {V,ORIGIN} from '../src/webcoreVoxel.js'
const FILE='tools/webcore/blocks.json',args=process.argv.slice(2),spp=args.find(a=>/^\d+$/.test(a))||'1024'
if(args.includes('--blocks')){
  const {chromium}=await import('playwright'),b=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.platform==='darwin'?'metal':'d3d11')+'','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log('page:',e.message))
  await p.goto((process.env.HOST||'http://localhost:5177/')+'?room=7&study&capture&voxels&time=20');await p.waitForSelector('body[data-drawn]',{state:'attached',timeout:90000});await p.waitForFunction(()=>window.webcoreVoxels,null,{timeout:60000})
  const list=await p.evaluate(async()=>{const {boxes}=await import('/src/webcoreVoxel.js');return boxes(window.webcoreVoxels)});const bits=await p.evaluate(()=>{const o=window.webcoreVoxels.occ,q=new Uint8Array(Math.ceil(o.length/8));for(let i=0;i<o.length;i++)if(o[i])q[i>>3]|=1<<(i&7);let s='';for(const v of q)s+=String.fromCharCode(v);return btoa(s)});fs.writeFileSync('public/webcore/blocks.bin',Buffer.from(bits,'base64'));await b.close()
  fs.writeFileSync(FILE,'['+list.map(q=>JSON.stringify(q.map(v=>+v.toFixed(3)))).join(',\n')+']');console.log(list.length,'boxes',(fs.statSync(FILE).size/1024).toFixed(0)+' KB,',list.filter(q=>q[9]+q[10]+q[11]>0).length,'of them give light')
}
execFileSync('node',['tools/export.mjs','7'],{stdio:'inherit'})
const base=fs.readFileSync('.work/7.mesh'),out=[],D=[[0,1,2],[1,2,0],[2,0,1]]
for(const [x,y,z,w,h,d,r,g,b,er,eg,eb] of JSON.parse(fs.readFileSync(FILE))){
  const lo=[x,y,z].map((v,i)=>v*V+ORIGIN[i]+.004),hi=[x+w,y+h,z+d].map((v,i)=>v*V+ORIGIN[i]-.004)
  for(const [n,u,v] of D)for(const s of [1,-1]){const at=(a,b)=>{const p=[0,0,0];p[n]=s>0?hi[n]:lo[n];p[u]=a?hi[u]:lo[u];p[v]=b?hi[v]:lo[v];return p},q=s>0?[at(0,0),at(1,0),at(1,1),at(0,1)]:[at(0,0),at(0,1),at(1,1),at(1,0)],nn=[0,0,0];nn[n]=s
    out.push(...q.flat(),...nn,r,g,b,er*2,eg*2,eb*2,0,0,0,0,1)}
}
fs.writeFileSync('.work/7b.mesh',Buffer.concat([base,Buffer.from(new Float32Array(out).buffer)]))
const run=(m,o,n)=>{const r=spawnSync(process.env.BAKE||'.work/bake',[m,o,n],{encoding:'utf8'});if(r.status)throw Error(r.stderr);console.log(r.stderr.trim().split('\n').at(-1))}
run('.work/7b.mesh','.work/7b.bin',spp);run('.work/7.mesh','.work/7a.bin',String(Math.min(256,+spp)))
const p=planFor(7),cut=p.atlasWidth*p.atlasHeight*6;fs.writeFileSync('public/gi/7.bin',Buffer.concat([fs.readFileSync('.work/7b.bin').subarray(0,cut),fs.readFileSync('.work/7a.bin').subarray(cut)]))
