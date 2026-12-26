(()=>{
'use strict'
const {tracks,line,packages}=library
const $=id=>document.getElementById(id)
const pad=(n,k=2)=>String(n).padStart(k,'0')
const stamp=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const time=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))+'.'+Math.floor((s%1)*10+.00001)
const byId=id=>tracks.find(q=>q.id===id)
const roomName=id=>line.find(v=>v[0]===id)[1]
const stationNumber=id=>id===0?'00':id===11?'候':id===12?'終':pad(line.findIndex(v=>v[0]===id)-1)
const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>'
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v))
const intro={
  0:'留意爐火劈啪的方位，再聽轉身時水壺聲的位置。',1:'鞋跟在月臺落下，接著是較輕的鞋底摩擦。',
  11:'先聽印章壓下，再聽抬手時短促的回彈。',18:'木板有短短的空腔共鳴。接著可比較鬆土和花叢。',
  23:'細小的水點打在硬木上。下一項可以聽泥土如何吸收高頻。',24:'水落進鬆土後，細碎的高頻很快消失。',
  32:'從乾磁磚走進水中，聽腳下推開的水和兩側池壁的回聲。',38:'左前方有人攤開衣料、翻折，再把衣角拍平。',
  41:'鞋跟在石面敲響後，另一雙腳以不同的步幅跟上。',42:'自己的腳步停了，注意身後偏左的赤腳聲。',
  43:'鞋跟先落在左前方，鞋底隨後貼地。',44:'右後方的腳掌帶著水，沒有鞋跟那一下硬響。',
  51:'先聽身體落入球堆的悶響，再聽塑膠球依次彈開。',63:'聽者轉身時，注意扇葉的風切如何掠過耳側。',
  67:'調諧雜訊退去後，左邊的收音機會傳出報時訊號。',82:'小物從左側落下，留意最先到達的撞擊聲。',83:'較重的物件落在右側，低頻比上一項更明顯。',
  89:'膠帶、紙板與滑動聲依次出現在身後偏右。',95:'原本的房間聲逐漸抽離，請維持原來的音量。',
  102:'一滴水落在左前方，對照下一項的右前方。',103:'同一間教室，這次水滴落在右前方。',
  117:'斷電後只留極低的室內底聲。這一項 A、B 相同，無須調大音量。',
  121:'腳步停下後，聽水泥牆留下的反射如何消散。',129:'停下腳步，車輪和電流聲也隨之消退。',
  '11-cross':'車窗沒入雲中時，高頻先被遮住，出雲後逐步恢復。',
  '1-flowers':'先聽腳下的土壤，再辨認左右兩側擦過腿邊的花葉。',
  '1-soil':'鬆土吸收了鞋跟的衝擊。可比較花叢多出的細碎葉聲。',
  '3-shallow':'淺水裡仍能聽見腳底碰到池底。','3-deep':'腳下的水變深，低頻推水聲拉長，鞋底的硬響退去。',
  '3-run':'步幅加快，每次抬腳都帶起一串更密的水珠。','3-wet':'留意走上磁磚後，鞋底的水聲如何一腳比一腳輕。',
  '7-player':'隨身聽在左前方，海浪之間偶爾傳來鳥鳴。','7-chime':'風鈴在陽臺左上方，注意清脆的直達聲和後面的反射。',
  '9-path':'小徑上的葉片已經倒伏，足底更多是土壤的悶響。','9-grass':'腳跟壓低草葉，腳尖離地後再聽葉片彈回來。','9-pressed':'折返時只剩部分草葉回彈，與茂密草地比較。','9-marble':'鞋跟短而明亮，石面會把高頻反射回來。'
}
const hints={環境:'先聽左右兩側的細節，再比較中央的低頻和整體空間寬度。',物件:'留意物件出聲的位置，以及聲響結束後留下的反射。',腳步:'聽左右腳交替落地，再留意腳尖離地時的摩擦聲。',敘事:'留意聲音在事件前後如何靠近、遠離或淡出。',提示:'短聲可按「A → B」完整比較，留意起音與尾聲的距離。',碰撞:'同一材質先後落在兩側，注意硬度、音高和撞擊後的衰減。'}
let cue=byId(location.hash.slice(1))||byId('32'),room=cue.room,kind='全部',results=[],mode=1
let ac,out,decoded,ready,active=false,request=0,sources=[],started=0,offset=0,repeat=false,auto=false,raw=false,revision=0
const cache=new Map(),images=[]
const status=text=>{$('status').textContent=text}
function pack(index){
  const name='room-'+index+'.bin'
  if(cache.has(name))return cache.get(name)
  const pending=(async()=>{
    let buffer
    if(typeof offline!=='undefined'){
      const s=atob(offline[name]),b=new Uint8Array(s.length)
      for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)
      buffer=b.buffer
    }else{
      const res=await fetch(name)
      if(!res.ok)throw Error('讀取失敗 '+res.status)
      buffer=await res.arrayBuffer()
    }
    if(buffer.byteLength!==packages[name])throw Error('檔案不完整')
    return buffer
  })()
  cache.set(name,pending)
  if(cache.size>5)cache.delete(cache.keys().next().value)
  pending.catch(()=>cache.delete(name))
  return pending
}
async function bytes([i,off,size]){
  const d=await pack(i)
  return d.slice(off,off+size)
}
function illustration(){
  const v=++revision,c=cue
  const src=raw?c.original:c.photo
  $('source').hidden=!c.original
  $('source').textContent=raw?(c.actual?'← 遊戲近景':'← 試聽畫面'):'原片定格　'+(c.original?stamp(c.sec):'')
  $('source').title=raw?'返回試聽畫面':'切換至原片完整定格'
  $('source').setAttribute('aria-pressed',String(raw))
  document.querySelector('figure').classList.toggle('original',raw)
  const img=$('frame')
  img.alt=c.cn+' · '+c.name+(raw?'（原片定格）':c.actual?'（遊戲補拍）':'（原片節錄）')
  img.src='data:image/webp;base64,'+c.thumb
  bytes(src).then(d=>{
    if(v!==revision)return
    const url=URL.createObjectURL(new Blob([d],{type:'image/webp'}))
    images.push(url)
    if(images.length>3)URL.revokeObjectURL(images.shift())
    img.src=url
    $('zoom').querySelector('img').src=url
  }).catch(()=>{if(v===revision)status('未能載入，按播放重試')})
}
function context(){
  if(!ac){
    ac=new AudioContext()
    out=ac.createGain()
    out.gain.value=Number($('loud').value)/100
    out.connect(ac.destination)
  }
  if(ac.state!=='running')return ac.resume()
}
function getSound(){
  if(!ready){
    const c=cue
    ready=bytes(c.audio).then(async d=>{
      const data=await ac.decodeAudioData(d)
      if(data.numberOfChannels!==2||data.duration<2*c.duration-.025)throw Error('音訊長度不符')
      return data
    })
  }
  return ready
}
const pos=()=>active?Math.min(cue.duration,Math.max(0,ac.currentTime-started)):offset
function stop(){
  offset=pos()
  active=false;request++
  for(const {node,g}of sources){
    node.onended=null
    g.gain.cancelScheduledValues(ac.currentTime)
    g.gain.setTargetAtTime(0,ac.currentTime,.003)
    try{node.stop(ac.currentTime+.018)}catch{}
  }
  sources=[]
  controls()
}
function controls(){
  document.body.classList.toggle('playing',active)
  const name=active?'pause':'play'
  for(const id of ['toggle','center']){
    $(id).innerHTML=icon(name)
    $(id).setAttribute('aria-label',active?'暫停':'播放')
  }
  pressed('a',mode===0);pressed('b',mode===1);pressed('repeat',repeat);pressed('compare',auto)
  status(active?(auto?(mode?'第二遍 · 空間音效':'第一遍 · 一般立體聲'):mode?'B　空間音效':'A　一般立體聲'):offset>=cue.duration?'播放完畢':offset?'已暫停':'')
  progress()
}
async function play(from=0){
  stop()
  const rev=request,c=cue
  offset=from>=c.duration-.02?0:Math.max(0,from)
  try{
    const resume=context()
    status('正在載入…')
    await resume
    if(rev!==request)return
    const data=await getSound()
    if(rev!==request)return
    decoded=data
    const when=ac.currentTime+.02
    started=when-offset
    // Both sources reference one decoded file and run on one audio clock.
    sources=[0,1].map(j=>{
      const node=ac.createBufferSource(),g=ac.createGain()
      node.buffer=decoded
      g.gain.value=j===mode?1:0
      node.connect(g).connect(out)
      node.start(when,j*c.duration+offset,c.duration-offset)
      return {node,g}
    })
    active=true
    sources[0].node.onended=()=>{
      if(rev!==request)return
      active=false;sources=[];offset=c.duration
      if(auto&&mode===0){mode=1;play();return}
      if(repeat){if(auto)mode=0;play();return}
      auto=false;controls()
    }
    controls()
    function tick(){if(active&&rev===request){progress();requestAnimationFrame(tick)}}
    requestAnimationFrame(tick)
  }catch(e){
    if(rev!==request)return
    ready=null
    stop()
    status('播放失敗，點播放重試')
    console.error(e)
  }
}
function toggle(){if(active){stop()}else{play(offset)}}
function changeMode(to){
  auto=false
  if(!active){mode=to;controls();play(offset);return}
  mode=to
  const t=ac.currentTime
  for(const [i,{g}]of sources.entries()){
    const a=g.gain
    if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t)
    else{const v=a.value;a.cancelScheduledValues(t);a.setValueAtTime(v,t)}
    a.linearRampToValueAtTime(mode===i?1:0,t+.022)
  }
  controls()
}
const canvas=document.querySelector('#wave canvas'),ctx=canvas.getContext('2d'),slider=$('wave').querySelector('input')
function progress(){
  const t=pos(),k=t/cue.duration
  slider.value=k*1000
  $('elapsed').textContent=time(t)
  const b=cue.bars,d=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  const n=Math.min(b.length,Math.floor(w/3.6))
  for(let i=0;i<n;i++){
    let v=0
    for(let j=Math.floor(i*b.length/n);j<Math.floor((i+1)*b.length/n);j++)v=Math.max(v,b[j])
    const y=Math.max(2,v*.0097*h),x=w*i/n
    ctx.fillStyle=i/n<=k?'#f2cd91':'#829c9b'
    ctx.fillRect(x,(h-y)/2,Math.max(1.4,w/n*.56),y)
  }
  ctx.fillStyle='#f8e6c4';ctx.fillRect(Math.min(w-2,k*w),0,2,h)
}
function show(){
  $('room').innerHTML=stationNumber(cue.room)+'　'+cue.cn+' <span>'+cue.en+'</span>'
  $('number').textContent=pad(cue.order,3)+' / '+tracks.length
  $('type').textContent=cue.kind+'　·　'+(cue.actual?'遊戲補拍':'原片節錄')+(cue.original?'　／　'+(cue.real?'場景實錄':'音效示範'):'')
  $('title').textContent=cue.name
  $('duration').textContent=time(cue.duration)
  $('listen').textContent=intro[cue.id]||hints[cue.kind]
  raw=false
  illustration()
  controls()
  for(const el of $('list').querySelectorAll('button[data-id]'))el.setAttribute('aria-current',String(cue.id===el.dataset.id))
  $('prev').disabled=$('forward').disabled=results.length<2
}
function select(c,start=false){
  if(!c)return
  stop();offset=0;ready=decoded=null;cue=c;auto=false
  try{history.replaceState(null,'','#'+cue.id)}catch{}
  show()
  const selected=$('list').querySelector('[aria-current=true]')
  if(selected){
    const box=selected.parentNode,a=selected.getBoundingClientRect(),b=box.getBoundingClientRect()
    if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=a.top-b.top-40
  }
  if(start)play()
}
function skip(d){if(results.length>1)select(results[(results.indexOf(cue)+d+results.length)%results.length],true)}
const categories=['全部','環境','腳步','物件','碰撞','提示','敘事']
function browse(reset=false){
  const q=$('query').value.toLowerCase().trim(),all=q||room===null
  const matches=tracks.filter(c=>(all||c.room===room)&&q.split(/\s+/).every(word=>
    [c.name,c.cn,c.en,c.kind,c.key,pad(c.order,3),c.frame!=null?stamp(c.sec):''].join(' ').toLowerCase().includes(word)))
  results=matches.filter(c=>kind==='全部'||c.kind===kind)
  $('route').querySelectorAll('button').forEach(el=>el.setAttribute('aria-current',String(el.dataset.room===(all?'all':String(room)))))
  $('categories').innerHTML=categories.filter(k=>k==='全部'||k===kind||matches.some(c=>c.kind===k)).map(k=>
    '<button data-filter="'+k+'" aria-pressed="'+(k===kind)+'">'+k+'</button>').join('')
  $('listTitle').textContent=q?'搜尋結果':room===null?'全部音效':roomName(room)+'音效'
  $('count').textContent=results.length+' 項'
  $('list').innerHTML=results.length?results.map(c=>
   '<button data-id="'+c.id+'" aria-current="'+(cue.id===c.id)+'"><img alt="" src="data:image/webp;base64,'+c.thumb+'"><span><strong>'+c.name+'</strong><small>'+c.cn+' · '+c.kind+'</small></span><small>'+c.duration.toFixed(1)+'s</small></button>').join(''):
   '<div class="empty">找不到符合的音效<button class="clear">清除篩選</button></div>'
  $('list').scrollTop=0
  $('prev').disabled=$('forward').disabled=results.length<2
  if(reset&&results.length)select(results[0])
}
$('route').innerHTML='<button data-room="all">'+icon('bars')+'全部音效<small>'+tracks.length+'</small></button>'+
 line.map(([id,name])=>'<button data-room="'+id+'"><small>'+stationNumber(id)+'</small>'+name+'<small>'+tracks.filter(c=>c.room===id).length+'</small></button>').join('')
function goTo(id){
  room=id;kind='全部';$('query').value='';browse(true)
  const current=$('route').querySelector('[aria-current=true]')
  if(current&&innerWidth<=960)current.scrollIntoView({inline:'nearest',block:'nearest'})
}
$('route').onclick=e=>{const el=e.target.closest('button');if(el)goTo(el.dataset.room==='all'?null:Number(el.dataset.room))}
$('query').oninput=()=>{kind='全部';browse()}
$('categories').onclick=e=>{const k=e.target.dataset.filter;if(k){kind=k;browse()}}
$('list').onclick=e=>{
  const el=e.target.closest('button')
  if(!el)return
  if(!el.dataset.id)return goTo(null)
  select(byId(el.dataset.id),true)
  if(innerWidth<=785)$('deck').scrollIntoView({block:'start'})
}
$('a').onclick=()=>changeMode(0);$('b').onclick=()=>changeMode(1)
$('compare').onclick=()=>{if(auto){auto=false;controls();return}mode=0;auto=true;play()}
$('repeat').onclick=()=>{repeat=!repeat;controls()}
$('replay').onclick=()=>play()
$('toggle').onclick=$('center').onclick=toggle
$('prev').onclick=()=>skip(-1);$('forward').onclick=()=>skip(1)
$('loud').oninput=()=>{if(out)out.gain.setTargetAtTime($('loud').value/100,ac.currentTime,.012)}
let resume=false
slider.oninput=()=>{
  const t=slider.value/1000*cue.duration
  if(active){resume=true;stop()}
  offset=t;progress()
}
slider.onchange=()=>{if(resume)play(offset);resume=false}
$('view').onclick=()=>{
 const zoom=$('zoom')
 zoom.querySelector('img').src=$('frame').src
 zoom.querySelector('img').alt=$('frame').alt
 zoom.querySelector('p').textContent=cue.cn+' · '+cue.name+(raw?'　原片 '+time(cue.sec):'')
 zoom.showModal()
}
$('source').onclick=()=>{raw=!raw;illustration()}
$('guide').onclick=()=>$('about').showModal()
for(const d of document.querySelectorAll('dialog'))d.onclick=e=>{if(e.target===d)d.close()}
window.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||e.target.type==='search')return
  if(e.target.type==='range'&&e.code.startsWith('Arrow'))return
  const actions={Space:toggle,KeyE:()=>changeMode(1-mode),KeyA:()=>changeMode(0),KeyB:()=>changeMode(1),ArrowLeft:()=>skip(-1),ArrowRight:()=>skip(1)}
  if(actions[e.code]){e.preventDefault();actions[e.code]()}
})
let polling=false
function padWatch(){
  if(polling)return
  polling=true
  let was=false
  const poll=()=>{
    const g=Array.from(navigator.getGamepads?.()||[]).find(q=>q?.connected)
    if(!g){polling=false;return}
    const down=g.buttons[2]?.pressed
    if(down&&!was&&!document.querySelector('dialog[open]'))changeMode(1-mode)
    was=down;requestAnimationFrame(poll)
  }
  poll()
}
addEventListener('gamepadconnected',padWatch)
try{padWatch()}catch{}
addEventListener('resize',progress)
browse()
select(cue)
if(innerWidth<=960)$('route').querySelector('[aria-current=true]')?.scrollIntoView({inline:'nearest',block:'nearest'})
})()
