import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const w=Number(process.env.W||1152)
try{
  const page=await browser.newPage({viewport:{width:w,height:Math.round(w*9/16)}})
  let error=false
  page.on('pageerror',e=>{console.log(e.stack);error=true})
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,1850))})
  let n=0
  for(let arg of process.argv.slice(2)){
    n++
    await page.goto('http://localhost:5177/preview.html?room='+arg)
    await page.waitForFunction(()=>document.title==='ready',{timeout:12000}).catch(()=>{})
    await page.screenshot({path:'.work/'+(process.env.PREFIX||'test')+n+'.png'})
    if(error)break
  }
}finally{await browser.close()}
