// node tools/language-test.mjs [optional SHOTS directory via env]
// Exercise the real DOM and styles without building every 3D world for each locale.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('..',import.meta.url))
const sizes=[[320,568],[360,780],[390,844],[430,932],[568,320],[768,1024],[820,390],[1024,768],[1152,680],[1280,720],[1440,900]]
const langs=['zh-Hant','en','ja']
const out=process.env.SHOTS
if(out)mkdirSync(out,{recursive:true})
const server=await createServer({root,server:{host:'127.0.0.1',port:5262,hmr:false},logLevel:'error'})
let browser
const issues=[]

function inspect({lang,width}){
  const errors=[]
  const el=selector=>document.querySelector(selector)
  const bounds=selector=>{
    if(selector!=='#hint')return el(selector).getBoundingClientRect()
    // The hint's children can be scaled independently of the container.
    const range=document.createRange()
    range.selectNodeContents(el(selector))
    return range.getBoundingClientRect()
  }
  const overlaps=(a,b)=>a.left+1<b.right&&a.right>b.left+1&&a.top+1<b.bottom&&a.bottom>b.top+1
  for(const input of ['mouse','pad','touch']){
    document.body.dataset.input=input
    document.body.classList.toggle('locked',input==='mouse')
    const fail=(id,reason)=>errors.push([lang,width,input,id,reason])
    function checkPanel(id){
      const panel=el('#panel')
      const section=el('#panel section')
      if(!panel.open||!section.innerText.trim())fail(id,'missing panel')
      if(panel.scrollWidth>panel.clientWidth+1)fail(id,'panel overflow')
      const untranslated=lang==='en'?/[\u4e00-\u9fff]/:lang==='ja'?/[廂覽點關啟說擇這裡臺腦們]/:null
      if(untranslated?.test(section.innerText))fail(id,'possible untranslated text')
      const close=bounds('#close')
      for(const node of section.querySelectorAll('small,h2,p,label,h3,button,dt,dd,.motifs,.swatches')){
        const text=node.innerText.slice(0,28)
        if(node.scrollWidth>node.clientWidth+2&&node.clientWidth>0)fail(id,'overflow '+text)
        const range=document.createRange()
        range.selectNodeContents(node)
        if([...range.getClientRects()].some(box=>overlaps(box,close)))fail(id,'close button overlaps '+text)
      }
      panel.close()
    }
    for(const id of window.line){
      ui.arrive(id)
      for(const selector of ['#home','.tools','nav','#info','#hint','h1','#number']){
        const rect=bounds(selector)
        if(rect.width&&(rect.left<-.5||rect.right>innerWidth+.5||rect.top<-.5||rect.bottom>innerHeight+.5))
          fail(id,'off screen '+selector+' '+[rect.left,rect.right,rect.top,rect.bottom].map(Math.round))
      }
      for(const [a,b] of [['#home','nav'],['.tools','nav'],['#home','.tools'],['#hint','h1'],['#hint','#info'],['#info','h1']]){
        if(overlaps(bounds(a),bounds(b)))fail(id,a+' overlaps '+b)
      }
      ui.info()
      checkPanel(id)
    }
    ui.ticket()
    checkPanel('ticket')
    if(input==='mouse')for(const key of window.noticeKeys){
      ui.notice(key)
      checkPanel(key)
    }
  }
  return errors
}

try{
  await server.listen()
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
  const page=await browser.newPage()
  page.on('pageerror',e=>issues.push(['Page error',e.message]))
  await page.route('**/main.js*',r=>r.fulfill({contentType:'application/javascript',body:`
    import {controls} from '/src/interface.js'
    import {notices} from '/src/notices.js'
    import {LINE} from '/src/curation.js'
    import {language,t} from '/src/language.js'
    import {translations} from '/src/storyTranslations.js'
    import stories from '/src/stories.json'
    import route from '/route.json'
    window.line=LINE
    window.noticeKeys=Object.keys(notices)
    const signText=Object.values(notices).flatMap(n=>[n.title,n.lead,...(n.text||[]),...(n.verse||[]),...(n.codes||[]).map(q=>q.name),...(n.steps||[]).flat()])
    const sources=[...stories.flatMap(s=>[s.name,...s.text,s.note,s.after].filter(Boolean)),...route.flatMap(row=>row.slice(1,4)),...signText]
    window.missing=language==='zh-Hant'?[]:sources.filter(s=>/[\\u4e00-\\u9fff]/.test(s)&&!translations[language][s]&&t(s)===s)
    document.body.dataset.input='mouse'
    window.ui=controls({visit(){},again(){},skip(){}},{on:false},()=>{},{may:()=>true})
    ui.arrive(1)
    const visits=document.querySelector('#visits')
    visits.hidden=false
    visits.textContent=language==='en'?'12,345 visits':language==='ja'?'12,345 回':'12,345 人次'
  `}))
  for(const lang of langs){
    await page.goto(server.resolvedUrls.local[0]+'?study&room=1&lang='+lang)
    await page.waitForFunction(()=>!!window.ui,null,{timeout:10000})
    const missing=await page.evaluate(()=>window.missing)
    if(missing.length)issues.push([lang,'Missing translations',...missing])
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      issues.push(...await page.evaluate(inspect,{lang,width}))
      if(out&&[320,390,768,1280].includes(width)){
        await page.evaluate(()=>{document.body.dataset.input='touch';ui.arrive(5);ui.info()})
        await page.screenshot({path:join(out,lang+width+'-story.png')})
        await page.evaluate(()=>{ui.panel.close();document.body.dataset.input='pad';ui.ticket()})
        await page.screenshot({path:join(out,lang+width+'-ticket.png')})
        await page.evaluate(()=>ui.panel.close())
        await page.screenshot({path:join(out,lang+width+'-hud.png')})
      }
    }
  }
}finally{
  await browser?.close()
  await server.close()
}
if(issues.length){
  for(const line of new Set(issues.map(row=>row.join(' '))))console.error(line)
  process.exitCode=1
}else console.log('✓ All introductions, notices and tickets in '+langs.join(', ')+' at '+sizes.length+' sizes with mouse, gamepad and touch')
