import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
// Looks at the platform from several places at once.
//   node tools/platform-look.mjs 'name|eye x,y,z|to x,y,z|WxH|code' ...
// Without a list it takes the views that decide the sizes: first sight, phone, door, coming home, out of the hut, lunch, the driver's end, the way ahead, the cars behind.
const VIEWS=[
  'start|||1600x900','phone|||390x844','tablet|||820x1180',
  'door|-1.5,1.55,.35|.7,1.25,-3.2|1600x900','home|.36,1.55,-.86|-1.42,1.0,2.7|1600x900','hut|-2.3,1.6,3|.6,1.35,-2.6|1600x900','lunch|-1.62,1.3,2.8|-.90,.50,3.46|1600x900',
  'front|-7.6,1.55,1.2|-3.2,1.45,-3.4|1600x900','ahead|-9,1.55,.6|-60,1,-6|1600x900','rear|3,1.55,1.9|22,1.9,-2.6|1600x900']
const host=process.env.URL||'http://localhost:5190',out='.work/platform/'
await mkdir(out,{recursive:true})
const angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']})
const seen=new Set(),say=s=>{if(!seen.has(s)){seen.add(s);console.log(s)}}
const queue=process.argv.length>2?process.argv.slice(2):VIEWS
async function worker(){
  while(queue.length){
    const [name,eye,to,size='1280x720',code]=queue.shift().split('|'),[width,height]=size.split('x').map(Number),touch=width<height
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
    let broken;const fail=new Promise(done=>{broken=done})
    page.on('pageerror',e=>{say('ERR '+name+' '+(e.stack||e.message).slice(0,900));broken()})
    page.on('console',x=>{if(['error','warning'].includes(x.type())){say(x.type()+' '+x.text().slice(0,1600));if(x.type()==='error')broken()}})
    await page.goto(host+'/?room='+(process.env.ROOM||0)+'&study'+(process.env.HUD?'':'&capture')+(eye?'&eye='+eye+'&to='+to:''))
    const drawn=await Promise.race([page.waitForSelector('body[data-drawn=true]',{timeout:15000,state:'attached'}).catch(()=>null),fail])
    if(!drawn){say('not drawn '+name);queue.length=0;process.exitCode=1;await page.close();return}
    if(code)say(name+' '+JSON.stringify(await page.evaluate(code)))
    await page.waitForTimeout(700)
    await page.screenshot({path:out+name+'.png'})
    await page.close()
  }
}
await Promise.all(Array.from({length:Math.min(3,queue.length)},worker))
await browser.close()
