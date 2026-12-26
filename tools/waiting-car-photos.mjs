import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
// Photographs for the bills in the waiting car, taken in the carriages themselves. Run it again
// when one of them has changed:   node tools/waiting-car-photos.mjs
const SHOTS=[
  ['train',0,'-8.6,1.5,1.5','-1.6,1.75,-3.1'],
  [3,3,'.9,1.15,-6.2','-1.1,.05,-13'],
  [4,4,'','' ],
  [5,5,'',''],
  [6,6,'','']]
const host=process.env.URL||'http://localhost:5190',out='public/waiting-car/',only=process.argv.slice(2)
await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
await Promise.all(SHOTS.filter(q=>!only.length||only.includes(String(q[0]))).map(async([name,room,eye,to])=>{
  const page=await browser.newPage({viewport:{width:1030,height:728}});page.on('pageerror',e=>console.log(name,e.message))
  await page.goto(host+'/?room='+room+'&study&capture'+(eye?'&eye='+eye+'&to='+to:''));await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:30000});await page.waitForTimeout(1500)
  await page.screenshot({path:out+name+'.jpg',type:'jpeg',quality:78});await page.close()
}))
await browser.close()
