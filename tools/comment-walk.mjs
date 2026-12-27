// URL=http://localhost:5190 node tools/comment-walk.mjs : off the train at the end, and asked how it was. Once, and never while something else is open. Nothing is really sent
import {chromium} from 'playwright'
const U=process.env.URL||'http://localhost:5190',O=process.env.OUT||'.work',b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});let bad=0
const ok=(n,v,m='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,m)}
const walk=async(name,opt,language,pad)=>{
  const c=await b.newContext(opt),p=await c.newPage(),sent=[];let fails=true
  p.on('pageerror',e=>ok(name+' page',false,e.message));await p.route('**/report',r=>{sent.push(r.request().postDataJSON());return fails?r.fulfill({status:500}):r.fulfill({status:201,headers:{'Access-Control-Allow-Origin':'*'}})});await p.route('**/visits',r=>r.fulfill({json:{total:1}}))
  await p.addInitScript(([l,pad])=>{if(l)localStorage.dreamLanguage=l;if(pad){window.G={connected:true,id:'x',index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[G]}},[language,pad])
  await p.goto(U+'/?study&room=12'+(language?'&lang='+language:''),{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000})
  const open=()=>p.evaluate(()=>study.ui.panel.open&&!!document.querySelector('#bugForm')),press=async i=>{await p.evaluate(i=>{G.buttons[i].pressed=true},i);await p.waitForTimeout(120);await p.evaluate(i=>{G.buttons[i].pressed=false},i);await p.waitForTimeout(250)}
  if(pad)await press(4);await p.waitForTimeout(300);if(await p.evaluate(()=>study.ui.panel.open))await p.evaluate(()=>study.ui.panel.close())
  await p.evaluate(()=>study.jump(0));await p.waitForFunction(()=>study.current.p.id===0&&!study.moving,null,{timeout:40000})
  await p.waitForFunction(()=>study.ui.panel.open,null,{timeout:1500}).catch(()=>{});ok(name+': asks as the eyes open',await open());await p.waitForTimeout(300);await p.screenshot({path:O+`/comment-${name}.png`})
  if(pad){await press(1);ok(name+': B puts it away',!await open())}
  else{
    ok(name+': empty cannot be sent',await p.isDisabled('#reportSend'));await p.fill('#bugText','很喜歡');await p.click('#reportSend');await p.waitForTimeout(500);ok(name+': what fails to go keeps the words',await p.inputValue('#bugText')==='很喜歡')
    fails=false;await p.click('#reportSend');await p.waitForTimeout(500);ok(name+': sent',sent.length===2&&sent[0].id===sent[1].id&&sent[1].context.kind==='comment'&&!sent[1].context.eye,JSON.stringify(sent[1]));await p.screenshot({path:O+`/comment-${name}-sent.png`});await p.click('#reportBack');ok(name+': closes',!await open())}
  ok(name+': kept that it has asked',await p.evaluate(()=>localStorage.dreamAsked)==='1')
  if(name==='mouse'){await p.evaluate(()=>study.jump(12,true));await p.waitForFunction(()=>study.current.p.id===12&&!study.moving,null,{timeout:30000});await p.evaluate(()=>study.jump(0));await p.waitForFunction(()=>study.current.p.id===0&&!study.moving,null,{timeout:30000});await p.waitForTimeout(5500);ok('a second time it does not ask',!await open())}
  await c.close()
}
await Promise.all([walk('mouse',{viewport:{width:1100,height:700}}),walk('touch',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2},'ja'),walk('pad',{viewport:{width:1100,height:700}},'en',true)]);await b.close();process.exitCode=bad?1:0
