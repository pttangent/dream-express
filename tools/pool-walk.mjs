import {chromium} from 'playwright'
// Walks the length of carriage 03 as a visitor would, and writes down what the duck did.
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
// Two visitors at once: one walks on and on, one keeps stopping and also runs.
async function visit(name,steps){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)))
  await page.goto((process.env.URL||'http://localhost:5183')+'/?capture&room=3&study')
  await page.waitForSelector('body[data-drawn=true]',{state:'attached'})
  await page.evaluate(()=>{study.player.position.x=.1;study.player.lookAt(.1,.9,-20)})
  const out=[];let n=0
  for(const [keys,ms] of steps){
    for(const k of keys)await page.keyboard.down(k)
    for(let t=0;t<ms;t+=600){
      await page.waitForTimeout(600)
      const r=await page.evaluate(()=>{const s=study.current.live,p=study.player.position;return [p.z,p.y,s.toy.z,s.toy.x,Math.hypot(p.x-s.toy.x,p.z-s.toy.z),s.lead.free]})
      out.push((keys.join('+')||'still').padEnd(16)+' z '+r[0].toFixed(2)+' eye '+r[1].toFixed(2)+' duck '+r[2].toFixed(2)+' '+r[3].toFixed(2)+' gap '+r[4].toFixed(2)+(r[5]?' free':''))
      if(process.env.SHOTS&&out.length%5===4)await page.screenshot({path:'.work/poolcore/'+name+n+++'.png'})
    }
    for(const k of keys)await page.keyboard.up(k)
  }
  await page.close();return name+'\n'+out.join('\n')
}
const W=['KeyW'],R=['KeyW','ShiftLeft'],_=[]
console.log((await Promise.all([visit('steady',[[W,21000]]),visit('halting',[[W,3600],[_,1800],[W,1800],[_,7200],[W,1800],[_,1200],[R,2400],[_,1200],[R,2400]])])).join('\n\n'))
await browser.close()
