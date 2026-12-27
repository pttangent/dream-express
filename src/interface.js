import {hintFor} from './interactionText.js'
import {formatVisits} from './visits.js'
import {t,localize,choose,language,languages} from './language.js'
import stories from './stories.json'
import route from '../route.json'
import {isOpen,nextOpen,FOYER,WAKE,STOPS,stop as at} from './curation.js'
import {notices} from './notices.js'
import {picture} from './qr.js'
import {carriage} from './carriages.js'
import {hands,keep} from './input.js'
import {write,brief,understand,merge,address} from './saveCode.js'
import {diary} from './diary.js'
const $=selector=>document.querySelector(selector)
const num=n=>String(n).padStart(2,'0')
const total=route.length
const clock=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+num(m):m)+':'+num(s%60)}
// what is not one of the ten: a carriage says itself what it is called
const OTHER={13:['失物招領處','Lost property','有些東西，過了很久，才有人回來拿。'],14:['工場','Workshop','有些東西做到一半。'],15:['待接車廂','Not coupled yet','窗邊有太陽。']}
const other=id=>{const c=carriage(id);return c?[c.title||'　','Carriage',c.text||'']:OTHER[id]}
const visited=new Set()
try{
  for(const n of JSON.parse(localStorage.dreamStations||localStorage.dream9||'[]'))
    if(Number.isInteger(n)&&n>0&&n<=total)visited.add(n)
}catch{}
export function save(url,name){
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
}
function ticketDownload(){
  const canvas=document.createElement('canvas')
  canvas.width=1420;canvas.height=730
  const g=canvas.getContext('2d')
  g.fillStyle='#f4efdf';g.fillRect(0,0,1420,730)
  const ink='#1c3544',seal='#b44335'
  g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(22,22,1376,686)
  function text(str,x,y,size,face='monospace',col=ink){
    g.font=size+'px '+face;g.fillStyle=col;g.fillText(str,x,y)
  }
  function line(x,y,x2,y2){
    g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()
  }
  text(language==='en'?t('夢遊列車'):'夢 遊 列 車',76,148,language==='en'?60:72,'"Songti TC",serif')
  if(language!=='en')text('D R E A M   E X P R E S S',82,207,22)
  text(t('月臺')+' → '+t('夢醒'),587,152,language==='en'?36:51,'"Songti TC",serif')
  text('ONE WAY   /   '+num(total)+' STOPS',595,207,20)
  line(75,254,1072,254)
  for(let i=0;i<total;i++){
    const name=t(route[STOPS[i]-1][1]),x=154+i%5*209,y=374+Math.floor(i/5)*171
    g.save();g.translate(x,y);g.rotate(Math.sin(i*6.982)*.28-.12)
    g.strokeStyle=seal;g.lineWidth=3.5;g.textAlign='center'
    for(const rad of [66,58]){g.beginPath();g.arc(0,0,rad,0,2*Math.PI);g.stroke()}
    text(num(i+1),0,-6,24,'monospace',seal)
    text(name,0,26,Math.min(25,Math.floor(98/(name.length*(language==='en'?.57:1)))),'"Songti TC",serif',seal)
    g.restore()
  }
  text(t('窗外有雲，車內無人。'),82,668,22,'"Songti TC",serif')
  text(new Date().toLocaleDateString('sv-SE'),905,668,21)
  g.setLineDash([9,8]);g.strokeStyle=ink;line(1121,22,1121,707)
  g.save();g.translate(1210,85);g.rotate(Math.PI/2)
  text('INTERIOR  /  DREAM LINE',0,0,23)
  text(t('全 線 集 章'),0,-58,36,'"Songti TC",serif')
  for(let i=0;i<112;i++){
    g.fillStyle=ink
    g.fillRect(5*i,-126,1+((i*19+37)%4),35+(i%3)*8)
  }
  g.restore()
  save(canvas.toDataURL('image/png'),t('夢遊列車')+'・'+t('夢醒票根')+'.png')
}
export function controls({visit,again,skip},sound,go,{may,held=()=>false,context}){
  const panel=$('#panel'),inside=$('#panel section')
  let id=0,toastTimer,refresh,currentToast
  const languageBar=$('#languages')
  function translate(){
    localize($('#hud'))
    $('#gyroHint').textContent='　'+t(hands.gyro?'轉動手機環視':'右上開啟陀螺儀')
    if(currentToast)renderToast()
    languageBar.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(language===languages[i])))
    document.title=(id?$('h1').textContent+' · ':'')+t('夢遊列車')
    nav.forEach((b,j)=>b.setAttribute('aria-label',num(j+1)+' '+t(route[STOPS[j]-1][1])))
    const visits=$('#visits')
    if(visits.dataset.total)formatVisits(visits,+visits.dataset.total)
    syncSwitches();fit()
  }
  document.addEventListener('dreamlanguage',()=>{
    translate()
    if(panel.open)refresh?.()
  })
  languageBar.onclick=e=>{
    if(!e.target.dataset.language)return
    choose(e.target.dataset.language)
    e.target.focus()
  }
  const nav=STOPS.map((n,j)=>{
    const [en,name]=route[n-1]
    const b=document.createElement('button')
    b.setAttribute('aria-label',num(j+1)+' '+name+' '+en)
    b.innerHTML='<i></i><span>'+num(j+1)+'</span><b>'+name+'</b>'
    b.onclick=()=>{if(may(n))visit(n)}
    if(!isOpen(n)){b.classList.add('locked');b.title='策展中'}
    $('nav').appendChild(b);return b
  })
  function renderToast(){
    const mode=document.body.dataset.input,pad=mode==='pad',label=$('#toast')
    const message=typeof currentToast==='function'?currentToast():t(hintFor(currentToast,mode))
    label.replaceChildren()
    const tokens=pad?/\b([ABXY]|RB|Start)\b/:/\b([0-9](?= 前往| again| で移動)|Esc|Space)\b/
    String(message).split(tokens).forEach((part,i)=>{
      if(i%2===0){label.append(part);return}
      const key=document.createElement('kbd')
      key.textContent=part
      if(pad&&part.length===1)key.className='face'
      label.append(key)
    })
    label.classList.add('show')
  }
  const toast=(message,stay=2000,state=false)=>{
    clearTimeout(toastTimer)
    $('#toast').classList.toggle('state',state)
    currentToast=message
    renderToast()
    toastTimer=setTimeout(hush,stay)
  }
  // the map shows the whole line, and leads to where one has been
  function map(){nav.forEach((b,k)=>{const there=may(STOPS[k]);b.classList.toggle('ahead',!there);b.setAttribute('aria-disabled',String(!there))})}
  let hintTimer
  function controls(temporary=false){
    clearTimeout(hintTimer)
    hintTimer=null
    const hint=$('#hint')
    hint.style.transitionDuration=temporary?'0.1s':''
    hint.style.opacity=1
    if(temporary)hintTimer=setTimeout(()=>quiet(true),2000)
  }
  function quiet(force=false){
    if(hintTimer&&!force)return
    clearTimeout(hintTimer)
    hintTimer=null
    $('#hint').style.opacity=0
  }
  function arrive(n){
    id=n
    const stop=route[id-1]
    if(stop){
      visited.add(id)
      try{localStorage.dreamStations=JSON.stringify([...visited])}catch{}
    }
    nav.forEach((b,k)=>{
      b.classList.toggle('visited',visited.has(STOPS[k]));b.classList.toggle('current',STOPS[k]===id)
      if(id===STOPS[k])b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
    })
    map()
    $('#home').disabled=true
    $('h1').textContent=stop?stop[1]:id===FOYER?'等待室':id===WAKE?'夢醒':other(id)?other(id)[0]:'夢遊列車'
    $('#number').textContent=stop?num(at(id))+'　/　'+stop[0]:id===FOYER?'Waiting car　/　00':id===WAKE?'End of the line':other(id)?other(id)[1]:'Platform　/　00'
    $('#count span').textContent=num(visited.size)+' / '+num(total)
    $('#go span').textContent=id===0?'上車':id===WAKE?'下車':nextOpen(id,1)==null?'策展中':'下一節'
    document.body.dataset.room=id
    if(id===5||id===FOYER)controls()
    translate()
    document.body.classList.add('ready')
  }
  function content(html){
    inside.innerHTML=html
    localize(inside)
    $('#close').setAttribute('aria-label',t('關閉'))
    if(!panel.open)panel.showModal()
    document.body.classList.add('reading')
    panel.scrollTop=0
  }
  // how to get about, for what one has in hand, and what of it can be set
  const table=l=>'<dl>'+l.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>'
  function guide(){
    const by=document.body.dataset.input,mouse=table([['W A S D','走路，按住 Shift 走快一點'],['滑鼠','點一下畫面後，移動就能環視'],['左鍵','點、拿起'],['右鍵','放下、關閉'],['Q','亮起可以碰的東西'],['R','回報問題'],['T','存檔'],['E','空間音效'],['M','開關聲音'],['F','全螢幕'],['1–0','按兩次，前往去過的車廂'],['Esc','沿途印章，放開滑鼠']])
    const pad=table([['左搖桿','走路，按下走快一點'],['右搖桿','環視'],['A','點、拿起'],['B','放下、返回'],['Y','亮起可以碰的東西'],['X','空間音效'],['LT','開關聲音'],['View','回報問題'],['LB','解說牌'],['RB','全螢幕'],['十字鍵','選車廂，A 前往，B 返回'],['Start','沿途印章']])
    const touch=table([['左下搖桿','走路'],['拖曳','環視，也可以點右上角改用轉動手機'],['點一下','點、拿起'],['右側光點','亮起可以碰的東西'],['耳機圖示','空間音效'],['票根','開關聲音']])
    return (by==='pad'?pad:by==='touch'?touch:mouse)+'<div class="set">'+(by==='mouse'?'<label for="setLock">滑鼠鎖定在畫面中</label><input id="setLock" type="checkbox"'+(hands.lock?' checked':'')+'>':'')+'<label for="setSpeed">環視快慢</label><input id="setSpeed" type="range" min=".4" max="2.2" step=".1" value="'+hands.speed+'">'+(by==='touch'?'':'<label for="setUp">上下相反</label><input id="setUp" type="checkbox"'+(hands.upside?' checked':'')+'>')+'</div>'
  }
  function settings(){const l=$('#setLock'),v=$('#setSpeed'),u=$('#setUp');if(l)l.onchange=()=>{hands.lock=l.checked;keep()};if(v)v.oninput=()=>{hands.speed=+v.value;keep()};if(u)u.onchange=()=>{hands.upside=u.checked;keep()}}
  function info(){refresh=info;describe();settings()}
  const told=lines=>'<div class="told">'+lines.map(s=>'<p>'+s+'</p>').join('')+'</div>'
  const since=()=>{try{return localStorage.dreamLast==='1'}catch{return false}}
  function describe(){
    const room=route[id-1],story=stories[id]||{name:other(id)?.[0],text:[other(id)?.[2]]}
    const name=room?room[1]:story.name,{text,note}=story
    const number=room?num(at(id)):id===WAKE?'END':'00'
    const sub=room?room[0]:id===FOYER?'Waiting car':id===WAKE?'Waking up':other(id)?other(id)[1]:'Platform'
    let html='<small>'+number+(language==='en'?'':'　/　'+sub)+'</small><h2>'+name+'</h2>'+told(text)
    // written underneath once there is nothing left to look at, and it stays
    if(story.after&&since())html+=told([story.after])
    if(note)html+='<p class="note">'+note+'</p>'
    if(id===2)html+='<p class="note">打開環境音，留心身後的腳步。</p>'
    if(id===5)html+='<p class="note">想返航時，按駕駛艙裡發亮的小房子門鈴。</p>'
    if(id===6||nextOpen(id,1)===6)html+='<hr><p>傷核涉及校園霸凌，可以跳過。</p>'+(id===6?'<p>臺灣反霸凌專線 1953（24 小時）</p>':'')+'<button id="pass">跳過傷核　→</button>'
    if(room)html+='<div class="motifs">'+room[3]+'</div><div class="swatches">'+room[4].map(col=>'<div><i style="background:'+col+'"></i>'+col.toUpperCase()+'</div>').join('')+'</div>'
    if(!id||id===FOYER)html+=['about','core','walk','stamps',...STOPS.every(isOpen)?[]:['soon'],'notice','credits'].map(k=>'<hr>'+block(notices[k],'h3')).join('')
    if(id!==WAKE)html+='<hr><h3>操作與設定</h3>'+guide()
    if(room&&!held())html+='<hr><button id="again">從月臺重新出發</button>'
    content(html)
    const anew=$('#again');if(anew)anew.onclick=()=>{panel.close();again()}
    const pass=$('#pass');if(pass)pass.onclick=()=>{panel.close();skip(6)}
  }
  const block=(n,tag)=>'<'+tag+'>'+n.title+'</'+tag+'>'+(n.lead?'<p class="lead">'+n.lead+'</p>':'')+(n.verse?'<p class="verse">'+n.verse.join('<br>')+'</p>':'')+(n.steps?'<dl>'+n.steps.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>':n.text.map(s=>'<p>'+s+'</p>').join(''))+(n.codes?'<div class="codes">'+n.codes.map(q=>'<a href="'+q.url+'" target="_blank" rel="noopener noreferrer">'+picture(q)+'<b>'+q.name+'</b><span>'+q.url.replace('https://','')+'</span></a>').join('')+'</div>':'')
  // Something printed in the waiting car, held up to be read
  function notice(key){
    if(key==='line')return ticket()
    refresh=()=>notice(key)
    const n=notices[key]
    content('<small>'+n.en+'</small>'+block(n,'h2')+(n.id?told(stories[n.id].text):''))
  }
  async function post(what){
    const res=await fetch('https://drmexp.aifree.win/report',{method:'POST',credentials:'omit',
      headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',body:JSON.stringify(what),signal:AbortSignal.timeout(15000)})
    if(res.status!==201&&res.status!==204)throw new Error('Report rejected')
  }
  // One window for whatever somebody wants to say. end: they have been all the way and are asked, once, how it was; it says so, and only what
  // they write goes along. Otherwise also where they stood and what they had just done
  const drafts={}
  let saying=null
  function report(end=false){
    const k=end?'end':'any';let d=drafts[k];if(!d||!end&&d.room!==id||d.sent&&(refresh!==saying||!panel.open))d=drafts[k]={room:id,controls:document.body.dataset.input||'mouse',message:'',status:'',context:end?{kind:'comment'}:context?.()}
    // written down at the moment it is asked for, not when it is sent
    else if(!end&&(!panel.open||refresh!==saying)&&!d.pending&&!d.request)d.context=context?.()
    const by=document.body.dataset.input,me=saying=()=>report(end)
    refresh=me
    content('<small id="reportRoom"></small><h2>回報</h2><form id="bugForm">'+
      '<label for="bugText">'+(end?'說說這趟的感受，幫助改進這班列車。':'發生了什麼？請寫下當時的操作。')+'</label>'+
      '<textarea id="bugText" required maxlength="1000" rows="5" aria-describedby="reportPrivacy"></textarea>'+
      (by==='pad'?'<p class="note">按 A 開始打字，按 B 結束。沒有鍵盤時，請打開 Windows 的螢幕小鍵盤。</p>':'')+
      '<p class="note" id="reportPrivacy">'+(end?'只會送出你寫的內容、語言和操作方式。請勿填寫個人資料。':'會附上你現在的位置、視線方向、最近的操作和瀏覽器型號，幫助找到問題。請勿填寫個人資料。')+'</p>'+
      (end?'<p class="note">'+(by==='mouse'?'之後遇到問題，隨時按 R 就能回報。':by==='pad'?'之後遇到問題，隨時按 View 鍵就能回報。':'之後遇到問題，可以從票根回報。')+'</p>':'')+
      '<output role="status"></output><div class="ticket-controls"><button type="button" id="reportBack">'+(end?d.sent?'關閉':'不用了':'返回票根')+'</button>'+
      '<button type="submit" id="reportSend">送出回報</button></div></form>')
    $('#reportRoom').textContent=$('h1').textContent
    const form=$('#bugForm'),field=$('#bugText'),send=$('#reportSend'),back=$('#reportBack')
    field.value=d.message;field.disabled=!!(d.pending||d.sent)
    send.hidden=!!d.sent;send.disabled=d.pending||!d.message.trim()
    form.querySelector('output').textContent=t(d.status)
    back.onclick=()=>{if(end)return panel.close();if(d.sent)delete drafts[k];ticket();$('#report').focus()}
    field.oninput=()=>{d.message=field.value;d.request=null;send.disabled=!d.message.trim()}
    form.onsubmit=async e=>{
      e.preventDefault()
      if(d.pending||d.sent||!d.message.trim())return
      d.pending=true;d.status='正在送出…';me()
      try{
        await post(d.request??={id:crypto.randomUUID(),room:d.room,controls:d.controls,language,message:d.message.trim(),context:d.context})
        d.sent=true;d.message='';d.request=null;d.status='已收到你的回報，謝謝。'
      }catch{d.status='暫時無法送出，請稍後重試。'}
      finally{
        d.pending=false
        if(drafts[k]===d&&panel.open&&refresh===saying)saying()
      }
    }
    if(d.sent||d.pending)back.focus({preventScroll:true})
    // it came by itself: whoever still holds a key down must not find it written in there, nor have a keyboard slide up
    else if(end&&by!=='pad'){panel.tabIndex=-1;panel.focus({preventScroll:true})}
    else field.focus({preventScroll:true})
  }
  // What this browser has kept of all the rides, and the same in a few signs, to go on with it somewhere else
  function record(){
    refresh=record
    const code=brief(),link=address(write()),{me}=diary,secs=STOPS.reduce((s,n)=>s+(me.rooms[n]||0),0)+(me.rooms[FOYER]||0)+(me.rooms[WAKE]||0)+(me.extra||0)
    const rows=[[FOYER,'等待室'],...STOPS.map(n=>[n,route[n-1][1]]),[WAKE,'夢醒']].filter(([n])=>me.rooms[n]>=1)
    content('<small>Dream Express</small><h2>存檔</h2>'+
      '<p>記錄只存在這個瀏覽器裡。在另一台裝置輸入這六個數字，就能接著走。不需要帳號。</p>'+
      '<div id="carry"><canvas id="saveQr" width="0" height="0"></canvas><div><output id="saveCode">'+code.slice(0,3)+' '+code.slice(3)+'</output><button id="copyCode">複製存檔碼</button><button id="copyLink">複製連結</button></div></div>'+
      '<form id="loadForm"><label for="loadCode">輸入存檔碼</label><input id="loadCode" autocomplete="off" inputmode="numeric" spellcheck="false" maxlength="200" placeholder="000 000"><button>讀取</button></form><p class="note">六位數帶走進度和總時間；掃描或用連結，連每一節的時間也會帶走。讀取時會和這裡的記錄合併，不會蓋掉。</p><output id="saveSaid" aria-live="polite"></output>'+
      '<hr><dl class="log"><dt>在車上的時間</dt><dd>'+clock(secs)+'</dd><dt>上車次數</dt><dd>'+(me.rides||0)+'</dd><dt>到達終點</dt><dd>'+(me.ends||0)+'</dd></dl>'+
      (rows.length?'<dl class="log rooms">'+rows.map(([n,name])=>'<dt>'+name+'</dt><dd>'+clock(me.rooms[n])+'</dd>').join('')+'</dl>':'')+
      '<hr><label class="share"><input type="checkbox" id="share"'+(diary.sharing?' checked':'')+'><span>匿名分享遊玩數據，幫助改進</span></label><p class="note">只有每節停留多久、門試了幾次、碰過什麼、從哪一節離開。沒有名字、帳號，也不記 IP。</p><button id="recordBack">返回票根</button>')
    const said=s=>$('#saveSaid').textContent=t(s)
    const copy=(what,ok)=>async()=>{try{await navigator.clipboard.writeText(what);said(ok)}catch{const r=document.createRange();r.selectNodeContents($('#saveCode'));getSelection().removeAllRanges();getSelection().addRange(r);said('請長按選取後複製')}}
    $('#copyCode').onclick=copy(code,'已複製存檔碼');$('#copyLink').onclick=copy(link,'已複製連結')
    $('#recordBack').onclick=()=>{ticket();$('#rides').focus()}
    $('#share').onchange=e=>{diary.sharing=e.target.checked}
    $('#loadForm').onsubmit=e=>{e.preventDefault();const m=understand($('#loadCode').value);if(!m)return said('存檔碼不對，請再檢查一次');try{merge(m)}catch{return said('這個瀏覽器不讓網頁存東西')}location.hash='#s='+write()}
    import('qrcode-generator').then(({default:make})=>{const c=$('#saveQr');if(!c)return;const q=make(0,'M');q.addData(link);q.make();const n=q.getModuleCount(),k=8;c.width=c.height=(n+8)*k;const g=c.getContext('2d');g.fillStyle='#fbf8ee';g.fillRect(0,0,c.width,c.width);g.fillStyle='#1f2a30';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*k,(y+4)*k,k,k)}).catch(()=>{})
  }
  // faint, and only when somebody has stood about for a while or a door will not give
  let was=false
  const stuck=on=>{if(on!==was){was=on;$('#stuck').classList.toggle('show',on)}}
  $('#stuckSave').onclick=()=>record()
  $('#stuckReport').onclick=()=>report()
  // One stop on the ticket: what is said there, its colours, and only then the way to it. Beside the list where there is
  // room for two columns, otherwise right under the line that was touched
  let stop=null;const broad=matchMedia('(min-width:640px) and (orientation:landscape)')
  function place(){const card=$('#stop'),list=$('#ledger');if(!card||!list)return;const rows=[...list.querySelectorAll('button')],j=rows.findIndex(b=>+b.dataset.n===stop);if(broad.matches||j<0)$('#ticketSide').append(card);else rows[Math.min(rows.length-1,j|1)].after(card)}
  function show(n,focus){
    const card=$('#stop');if(!card)return
    stop=n;const room=route[n-1],been=visited.has(n)||n===WAKE,ok=may(n),here=n===id
    inside.querySelectorAll('#ledger button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===n)))
    card.innerHTML='<small>'+(room?num(at(n))+(language==='en'?'':'　/　'+room[0]):'END')+'</small><h2>'+(room?room[1]:stories[n].name)+'</h2>'+(been?told(stories[n].text):'<p class="note">到過之後，這裡會有它的文字。</p>')+
      (room?'<div class="swatches">'+room[4].map(c=>'<div><i style="background:'+c+'"></i>'+c.toUpperCase()+'</div>').join('')+'</div>':'')+
      '<button id="visit"'+(ok&&!here?'':' disabled')+'>'+(here?'你在這裡':ok?'前往':'尚未抵達這節車廂')+'</button>'
    localize(card);card.hidden=false;place()
    $('#visit').onclick=()=>{if(!may(n)||n===id)return;panel.close();visit(n)}
    if(focus){if(document.body.dataset.input==='pad')$('#visit').focus({preventScroll:true});if(!broad.matches)card.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  }
  broad.addEventListener('change',()=>{if(panel.open&&refresh===ticket){if(broad.matches&&stop==null)show(first());else place()}})
  const first=()=>STOPS.includes(id)||id===WAKE?id:[...STOPS].reverse().find(n=>visited.has(n))??STOPS[0]
  function ticket(){
    const complete=visited.size===total,open=STOPS.filter(isOpen),left=open.filter(n=>!visited.has(n)).length,some=open.length<total
    const check=(id,label,key,pad)=>`<label>
      <input type="checkbox" id="${id}" aria-keyshortcuts="${key}">
      <kbd class="by-mouse" aria-hidden="true">${key}</kbd><kbd class="by-pad" aria-hidden="true">${pad}</kbd>
      <span>${label}</span></label>`
    const switches='<div class="ticket-controls">'+check('soundEnabled','聲音','M','LT')+
      check('spatial','空間音效','E','X')+check('screen','全螢幕','F','RB')+'</div><div class="pair"><button id="rides">存檔</button><button id="report">回報問題</button></div>'+
      '<div class="ticket-help"><span class="by-pad">左搖桿／十字鍵 選擇　<kbd>A</kbd> 確定　<kbd>B</kbd> 返回</span><output id="switchResult" aria-live="polite"></output></div>'
    if(refresh!==ticket||!panel.open)stop=null
    refresh=ticket
    content('<div class="ticket"><div class="ticketHead"><small>Dream Express　/　'+num(visited.size)+' OF '+num(total)+'</small><h2>'+(complete?'夢醒票根':'沿途印章')+'</h2><p>'+(complete?'全線十節，單程一夢。':some&&!left?'開放的車廂都到過了，其餘策展中。':(language==='en'?left+' / '+open.length+' stops remaining':language==='ja'?'残り '+left+' 駅':'還有 '+left+' 節未抵達。')+(some?t('其餘策展中。'):''))+'</p>'+switches+'</div><div class="ticketList"><div id="ledger">'+STOPS.map((n,j)=>'<button data-n="'+n+'" aria-pressed="false" class="'+(visited.has(n)?'done':'')+(isOpen(n)?'':' locked')+(may(n)?'':' ahead')+'"><b>'+num(j+1)+'</b>'+route[n-1][1]+(isOpen(n)?'':'<small>策展中</small>')+'</button>').join('')+(may(WAKE)?'<button data-n="'+WAKE+'" aria-pressed="false" class="done" id="end"><b>—</b>夢醒</button>':'')+'</div>'+(complete?'<div class="dreamt"><hr>'+told(stories.at(-1).text)+'</div><button id="save">下載票根　↓</button>':'')+'</div><div id="ticketSide"><div id="stop" hidden></div></div></div>')
    if(stop!=null)show(stop);else if(broad.matches)show(first())
    if(document.body.dataset.input==='pad')$('#soundEnabled').focus({preventScroll:true})
    $('#report').onclick=()=>report()
    $('#rides').onclick=record
    $('#soundEnabled').onchange=noise
    $('#spatial').onchange=spatial
    $('#screen').onchange=full
    $('#screen').disabled=!document.fullscreenEnabled
    syncSwitches()
    inside.querySelectorAll('#ledger button').forEach(b=>b.onclick=()=>show(+b.dataset.n,true))
    if(complete)$('#save').onclick=ticketDownload
  }
  $('#info').onclick=info;$('#count').onclick=ticket
  $('#previous').onclick=()=>go(-1)
  $('#go').onclick=()=>go(1)
  $('#close').onclick=()=>panel.close()
  panel.onclick=e=>{if(e.target===panel)panel.close()}
  panel.addEventListener('close',()=>document.body.classList.remove('reading'))
  // the line plan, one stop at a time: number keys and the cross of a controller
  const pick=j=>nav.forEach((b,k)=>b.classList.toggle('picked',k===j))
  const ask=(j,how,stay)=>{
    const n=STOPS[j],key=!isOpen(n)?'策展中':n===id?'就在這裡':may(n)?how:'還沒有到過'
    toast(()=>num(j+1)+' '+t(route[n-1][1])+'　'+t(key).replace('{key}',(j+1)%10),stay)
  }
  const hush=()=>{clearTimeout(toastTimer);currentToast=null;$('#toast').classList.remove('show')}
  const travel=j=>{const n=STOPS[j];if(n!==id&&isOpen(n)&&may(n))visit(n)}
  function syncSwitches(){
    const expanded=!!document.fullscreenElement
    $('#sound').setAttribute('aria-pressed',String(!!sound.spatial));$('#mute').setAttribute('aria-pressed',String(!sound.on))
    if($('#soundEnabled')){
      $('#soundEnabled').checked=sound.on
      $('#spatial').checked=sound.spatial
      $('#screen').checked=expanded
    }
    $('#fullscreen').setAttribute('aria-pressed',String(expanded))
    $('#fullscreen').setAttribute('aria-label',t(expanded?'退出全螢幕':'全螢幕'))
  }
  document.addEventListener('fullscreenchange',syncSwitches)
  function feedback(id,message){
    const button=panel.open&&$('#'+id)
    if(!button){toast(message);return}
    $('#switchResult').textContent=t(message)
  }
  function spatial(){
    sound.spatial=!sound.spatial
    try{localStorage.dreamSpatial=sound.spatial?'1':'0'}catch{}
    syncSwitches()
    if(!sound.on)return feedback('spatial',sound.spatial?'空間音效（目前靜音）':'一般立體聲（目前靜音）')
    feedback('spatial',sound.spatial?'空間音效已開啟，建議戴上耳機':'已切換成立體聲')
  }
  let change=0
  async function noise(){
    const request=++change
    const pending=setTimeout(()=>{
      if(request===change)feedback('soundEnabled','請點一下畫面以播放聲音')
    },900)
    try{
      const ready=sound.toggle()
      syncSwitches()
      try{localStorage.dreamMuted=sound.on?'0':'1'}catch{}
      await ready
      if(request===change)feedback('soundEnabled',sound.on?'聲音已開啟':'已靜音')
    }catch{
      syncSwitches()
      if(request===change)feedback('soundEnabled','無法開啟聲音，請檢查瀏覽器權限')
    }finally{clearTimeout(pending)}
  }
  syncSwitches()
  $('#sound').onclick=spatial;$('#mute').onclick=noise;$('#tell').onclick=()=>report()
  // Two more signs at the top, as far as there is room beside the line plan: first the sound, then the way to say what is wrong
  function fit(){
    const line=$('header nav'),tools=$('header .tools'),more=[$('#mute'),$('#tell')];for(const b of more)b.hidden=true
    const wide=line.offsetWidth,beside=()=>{const a=tools.getBoundingClientRect(),n=line.getBoundingClientRect();return a.left-(n.top<a.bottom-8&&n.bottom>a.top+8&&n.top<a.top+30&&innerWidth>760?n.right:$('#home').getBoundingClientRect().right)}
    for(const b of more){b.hidden=false;if(beside()<18||line.offsetWidth<wide-1){b.hidden=true;break}}
  }
  addEventListener('resize',fit);new MutationObserver(fit).observe(document.body,{attributes:true,attributeFilter:['data-input']});document.fonts?.ready.then(fit)
  if(!document.fullscreenEnabled)$('#fullscreen').hidden=true
  // Esc is for the stamps, also when the picture fills the screen
  async function full(){
    try{
      if(document.fullscreenElement){navigator.keyboard?.unlock?.();await document.exitFullscreen()}
      else{
        await document.documentElement.requestFullscreen()
        navigator.keyboard?.lock?.(['Escape']).catch(()=>{})
      }
      syncSwitches()
      feedback('screen',document.fullscreenElement?'已進入全螢幕':'已退出全螢幕')
    }catch{syncSwitches();feedback('screen','瀏覽器需要點一下全螢幕按鈕或按 F')}
  }
  $('#fullscreen').onclick=full
  // which of the two buttons lead anywhere just now
  const ways=(back,on)=>{$('#previous').hidden=!back;$('#go').hidden=!on}
  return{arrive,map,ways,ticket,report,record,stuck,info,notice,toast,panel,pick,ask,hush,travel,sound:noise,spatial,full,stops:STOPS.length,here:()=>STOPS.indexOf(id),quiet,controls}
}
