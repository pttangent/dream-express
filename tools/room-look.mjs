import {chromium} from 'playwright'
// Looks at any carriage from several places at once.
//   ROOM=2 OUT=.work/sky node tools/room-look.mjs 'name|eye x,y,z|to x,y,z|ms|code' ...
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const {ROOM='2',OUT='.work/sky',W=1280,H=720,MOBILE,URL:host='http://localhost:5183',EXTRA='',JOBS=2}=process.env
const m=MOBILE==='1',seen=new Set(),say=s=>{if(!seen.has(s)){seen.add(s);console.log(s)}}
const queue=process.argv.slice(2)
async function worker(){
  const page=await browser.newPage({viewport:{width:+W,height:+H},hasTouch:m,isMobile:m})
  page.on('pageerror',e=>say('ERR '+e.stack.slice(0,900)))
  page.on('console',x=>{if(['error','warning'].includes(x.type()))say(x.text().slice(0,1900))})
  while(queue.length){
    const [name,eye,to,ms='900',code]=queue.shift().split('|')
    await page.goto(host+'/?capture&room='+ROOM+'&study'+EXTRA+(eye?'&eye='+eye+'&to='+to:''))
    await page.waitForSelector('body[data-drawn=true]',{timeout:45000,state:'attached'}).catch(()=>say('not drawn '+name))
    if(code)say(name+' '+JSON.stringify(await page.evaluate(code)))
    await page.waitForTimeout(+ms)
    await page.screenshot({path:OUT+'/'+name+'.png'})
  }
  await page.close()
}
await Promise.all(Array.from({length:Math.min(+JOBS,queue.length)},worker))
await browser.close()
