import {chromium} from 'playwright'
// Looks at carriage 03 from several places at once.
//   node tools/pool-look.mjs 'name|eye x,y,z|to x,y,z|ms|code' ...
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const w=+(process.env.W||1280),h=+(process.env.H||720),m=process.env.MOBILE==='1',host=process.env.URL||'http://localhost:5183'
const seen=new Set(),say=s=>{if(!seen.has(s)){seen.add(s);console.log(s)}}
const queue=process.argv.slice(2)
async function worker(){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:m,isMobile:m})
  page.on('pageerror',e=>say('ERR '+e.stack.slice(0,900)))
  page.on('console',x=>{if(['error','warning'].includes(x.type()))say(x.text().slice(0,1500))})
  while(queue.length){
    const [name,eye,to,ms='900',code]=queue.shift().split('|')
    await page.goto(host+'/?capture&room=3&study'+(eye?'&eye='+eye+'&to='+to:''))
    await page.waitForSelector('body[data-drawn=true]',{timeout:20000,state:'attached'}).catch(()=>say('not drawn '+name))
    if(code)say(name+' '+JSON.stringify(await page.evaluate(code)))
    await page.waitForTimeout(+ms)
    await page.screenshot({path:'.work/poolcore/'+name+'.png'})
  }
  await page.close()
}
await Promise.all(Array.from({length:Math.min(3,queue.length)},worker))
await browser.close()
