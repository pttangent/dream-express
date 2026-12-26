import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {stationPlan} from '../src/stationPlan.js'
import {foyerPlan} from '../src/foyerPlan.js'
import {surfaceNormal} from '../src/plan.js'
// Light for the platform and the waiting car.   SPP=1024 node tools/platform-bake.mjs 0 11
//   0.bin       the clouds as they are on screen, and the sun after its first bounce
//   0-lamp.bin  the lamp alone, everything it does, in one layer, so that it can be switched off
const spp=process.env.SPP||'1024',exe='.work/bake'+(process.platform==='win32'?'.exe':'')
fs.mkdirSync('.work',{recursive:true});fs.mkdirSync('public/gi',{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const ids=(process.argv.length>2?process.argv.slice(2):['0']).map(Number)
async function clouds(ids){
  const server=await createServer({server:{port:5189},logLevel:'error'});await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
  const page=await browser.newPage();page.on('pageerror',e=>console.log(e.message))
  await page.goto('http://localhost:5189/?room=6&study&capture');await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:30000})
  for(const id of ids){
    const {W,H,out}=await page.evaluate(async id=>(await import('/tools/platform-sky.js')).capture(study.renderer,id),id)
    fs.writeFileSync('.work/'+id+'.sky',Buffer.concat([Buffer.from(new Int32Array([W,H]).buffer),Buffer.from(new Float32Array(out).buffer)]))
    const mean=(a,b)=>[0,1,2].map(c=>{let s=0,n=0;for(let k=a*W;k<b*W;k++){s+=out[k*3+c];n++}return +(s/n).toFixed(2)})
    console.log(id+' sky  overhead',mean(0,8),' horizon',mean(12,16),' clouds',mean(18,32))
  }
  await browser.close();await server.close()
}
const old=ids.filter(id=>!fs.existsSync('.work/'+id+'.sky')||process.env.CLOUDS!=='0')
if(old.length)await clouds(old)
function mesh(p,name,day){
  const v=[p.atlasWidth,p.atlasHeight,...p.grid,...p.probeMin,...p.probeSize,...p.sun,...(day?p.sunRGB:[0,0,0]),...(day?p.sky:[0,0,0])]
  for(const f of p.faces){const m=p.materials[f.mat];v.push(...f.p.flat(),...surfaceNormal(f.p),...m.albedo.map(c=>c*(1-m.metal)),...(day===!!m.always?m.emission:[0,0,0]),...(f.chart||[0,0,0,0]),Number(f.trace))}
  if(v.some(q=>!Number.isFinite(q)))throw Error('Invalid face')
  fs.writeFileSync('.work/'+name+'.mesh',Buffer.from(new Float32Array(v).buffer))
}
const bake=(name,env)=>new Promise((ok,no)=>{const c=spawn(exe,['.work/'+name+'.mesh','.work/'+name+'.bin',spp],{env:{...process.env,...env}});c.stderr.on('data',d=>process.stdout.write(d));c.on('error',no);c.on('close',n=>n?no(Error(name+' exit '+n)):ok())})
const done=(id,p)=>{const n=p.atlasWidth*p.atlasHeight*3+p.grid[0]*p.grid[1]*p.grid[2]*18;console.log(id+'  '+p.faces.length+' faces  atlas '+p.atlasWidth+'×'+p.atlasHeight+'  '+((id?2:3)*n/1e6).toFixed(2)+' MB')}
if(ids.includes(11)){
  const p=foyerPlan();mesh(p,'11',true);await bake('11',{SKY:'.work/11.sky'});fs.copyFileSync('.work/11.bin','public/gi/11.bin');done(11,p)
}
if(ids.includes(0)){
  const p=stationPlan();mesh(p,'0',true);mesh(p,'0-lamp',false)
  await Promise.all([bake('0',{SKY:'.work/0.sky'}),bake('0-lamp',{LAMP_LIMIT:'4'})])
  fs.copyFileSync('.work/0.bin','public/gi/0.bin')
  // what it lights and what that lights in turn go out together
  const two=fs.readFileSync('.work/0-lamp.bin'),lm=p.atlasWidth*p.atlasHeight*3,vol=p.grid[0]*p.grid[1]*p.grid[2]*18
  if(two.length!==2*(lm+vol))throw Error('Unexpected size')
  const one=Buffer.alloc(lm+vol),L=b=>(b/255)**4
  for(let i=0;i<lm;i++)one[i]=Math.round(255*Math.min(1,L(two[i])+L(two[i+lm]))**.25)
  for(let i=0;i<vol;i++)one[lm+i]=Math.round(255*Math.min(1,L(two[2*lm+i])+L(two[2*lm+vol+i]))**.25)
  fs.writeFileSync('public/gi/0-lamp.bin',one);done(0,p)
}
