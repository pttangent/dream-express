// what the corner set is showing, two moments of each part, and what a frame costs
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import {mkdirSync} from 'node:fs'
const HOST=process.env.HOST||'http://localhost:5214/',SHOTS=process.env.SHOTS||'.work/nostalgia'
mkdirSync(SHOTS,{recursive:true})
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch({channel:'chrome'}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)))
await p.goto(HOST+'src/skyShow.js',{waitUntil:'commit'})
const [cost,u]=await p.evaluate(async()=>{const {skyShow}=await import('/src/skyShow.js'),c=document.createElement('canvas'),o=document.createElement('canvas');c.width=288;c.height=216;o.width=288*6;o.height=216*3;const g=c.getContext('2d'),q=o.getContext('2d');skyShow(g,0);await new Promise(r=>setTimeout(r,1500));const cost=[];for(let i=0;i<6;i++){for(const [j,u] of [2.6,5.2,8.3].entries()){skyShow(g,i*10+u);q.drawImage(c,i*288,j*216)}const t=performance.now();for(let k=0;k<40;k++)skyShow(g,i*10+3+k/17);g.getImageData(0,0,1,1);cost.push(((performance.now()-t)/40).toFixed(2))}return [cost,o.toDataURL('image/jpeg',.9)]})
console.log('ms a frame',cost.join(' '));writeFileSync(SHOTS+'/sky.jpg',Buffer.from(u.split(',')[1],'base64'));await b.close()
