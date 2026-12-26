import {interactions} from './interactionText.js'
import {translations} from './storyTranslations.js'
const ui={
...interactions,
'空間音效（目前靜音）':['Spatial audio (muted)','空間音響（消音中）'],'一般立體聲（目前靜音）':['Stereo (muted)','ステレオ（消音中）'],
'空間音效':['Spatial audio','空間音響'],'空間音效已開啟，建議戴上耳機':['Spatial audio on. Best with headphones.','空間音響をオンにしました。ヘッドホン推奨です。'],'已切換成立體聲':['Switched to stereo.','ステレオに切り替えました。'],
'窗外有雲，車內無人。':['Clouds outside. An empty carriage.','窓の外には雲。車内には誰もいない。'],'全 線 集 章':['ALL STAMPS','全駅のスタンプ'],
'手機沒有允許使用動作感應':['Motion access denied.','モーションセンサーの使用が許可されていません。'],'這台裝置沒有陀螺儀':['Gyroscope unavailable.','ジャイロを利用できません。'],'轉動手機就能環視':['Tilt your phone to look around.','スマホを傾けて見回せます。'],
'請點一下畫面以播放聲音':['Tap the screen to enable audio.','画面をタップすると音が出ます。'],'無法開啟聲音，請檢查瀏覽器權限':['Check your browser’s audio permissions.','ブラウザの音声設定をご確認ください。'],'瀏覽器需要點一下全螢幕按鈕或按 F':['Click Full screen or press F.','全画面ボタンか F を押してください。'],
'網路連不上，請稍後再試一次':['Offline. Please try again later.','接続できません。しばらくしてからお試しください。'],'這節暫時無法載入，請再試一次':['Could not load this car. Please try again.','車両を読み込めません。もう一度お試しください。'],

'夢遊列車':['Dream Express','夢遊列車'],'移動':['Move','移動'],'環視':['Look','視点'],'互動':['Use','操作'],'放下':['Drop','置く'],'提示':['Hints','ヒント'],'票根':['Ticket','切符'],'路線':['Map','路線'],'開始環視':['Look around','見る'],'左鍵':['LMB','左ボタン'],'右鍵':['RMB','右ボタン'],
'左下移動　拖曳環視　點按互動':['Move · Drag to look · Tap','左下で移動　ドラッグで見回す　タップ'],'右上開啟陀螺儀':['Gyro ↗','右上でジャイロ'],'轉動手機環視':['Tilt to look','傾けて見回す'],'陀螺儀':['Gyro','ジャイロ'],
'聲音':['Sound','音声'],'耳機圖示':['Headphones','ヘッドホンアイコン'],'全螢幕':['Full screen','全画面'],'退出全螢幕':['Exit full screen','全画面を解除'],'沿途印章':['Your ticket','旅のスタンプ'],'夢醒票根':['Souvenir ticket','夢醒めの切符'],'全線十節，單程一夢。':['Ten stops. One dream.','十の駅、ひとつの夢。'],'下載票根　↓':['Save ticket ↓','切符を保存 ↓'],'左搖桿／十字鍵 選擇':['Stick / D-pad','スティック・十字キー'],'確定':['Select','決定'],'返回':['Back','戻る'],
'已進入全螢幕':['Full screen on','全画面にしました'],'已退出全螢幕':['Full screen off','全画面を解除しました'],'已靜音':['Muted','消音しました'],'聲音已開啟':['Sound on','音声をオンにしました'],'尚未抵達這節車廂':['You haven’t visited this car yet.','まだ訪れていない車両です。'],
'操作與設定':['Controls','操作と設定'],'色票':['Palette','色見本'],'從月臺重新出發':['Return to the platform','ホームから出直す'],'跳過傷核　→':['Skip Traumacore →','トラウマコアを飛ばす →'],
'傷核涉及校園霸凌，可以跳過。':['Traumacore depicts school bullying. You can skip this car.','トラウマコアはいじめを扱います。この車両は飛ばせます。'],
'臺灣反霸凌專線 1953（24 小時）':['Taiwan bullying helpline · 1953 (24 hours)','台湾のいじめ相談窓口 1953（24時間）'],
'想返航時，按駕駛艙裡發亮的小房子門鈴。':['To head home, ring the glowing doorbell in the little house on the dashboard.','帰りたくなったら、操縦席の小さな家で光る呼び鈴を押してください。'],
'打開環境音，留心身後的腳步。':['Turn on sound and listen for footsteps behind you.','環境音をつけて、背後の足音に耳を澄ませてください。'],
'向左看，沿走道到盡頭蓋章':['Turn left. Stamp your ticket at the end of the aisle.','左を向いて、通路の奥でスタンプを押してください。'],
'向左看，沿走道前往花核':['Turn left and follow the aisle to Bloomcore.','左を向いて、通路の先のブルームコアへ。'],
'點門蓋章，再向前走進花核':['Click the door to stamp your ticket, then walk ahead.','扉を押してスタンプをもらい、前へ進んでください。'],
'對準門按 A 蓋章，再向前走':['Aim at the door and press A to stamp, then walk ahead.','扉に向かって A でスタンプを押し、前へ進んでください。'],
'請在車廂盡頭的門左下方蓋章':['Stamp your ticket by the door at the end.','奥の扉の左下でスタンプを押してください。'],
'這一節有聲音，可以在票根開啟':['Turn sound on in your ticket.','切符から音声をオンにできます。'],
'就在這裡':['You are here','現在地'],'還沒有到過':['Not yet visited','未訪問'],'A 前往　B 返回':['A Go　B Back','A 移動　B 戻る'],
'車廂路線圖':['Route map','路線図'],'集章票根':['Ticket','切符'],'解說牌':['About this car','車両の案内'],'關閉':['Close','閉じる'],'累計到訪人次':['Total visits','訪問数'],'亮起可以碰的東西':['Highlight objects','触れられるものを照らす'],'已接上手把':['Controller connected','コントローラー接続済み'],
'上車':['Board','乗車'],'下車':['Exit','下車'],'下一節':['Next','次へ'],'上一節':['Previous','前へ']
}
export const languages=['zh-Hant','en','ja']
const requested=new URLSearchParams(globalThis.location?.search).get('lang')
let saved
try{saved=localStorage.dreamLanguage}catch{}
export let language=languages.find(l=>l===(requested||saved))||languages[0]
export function choose(l){
  if(!languages.includes(l))return
  language=l
  if(!globalThis.document)return
  document.documentElement.lang=l
  try{localStorage.dreamLanguage=l}catch{}
  if(globalThis.location?.href&&globalThis.history){
    const url=new URL(location.href);url.searchParams.set('lang',l);history.replaceState(null,'',url)
  }
  document.dispatchEvent(new Event('dreamlanguage'))
}
if(globalThis.document?.documentElement)document.documentElement.lang=language
export function t(key){
  if(language==='zh-Hant')return key
  return ui[key]?.[language==='en'?0:1]??translations[language]?.[key]??key
}
const originals=new WeakMap()
export function localize(root){
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(walk.nextNode()){
    const node=walk.currentNode,old=originals.get(node)
    const source=old?.out===node.data?old.source:node.data
    if(!source.trim())continue
    const out=source.replace(source.trim(),()=>t(source.trim()))
    originals.set(node,{source,out})
    if(out!==node.data)node.data=out
  }
  for(const el of root.querySelectorAll('[title],[aria-label]')){
    for(const attr of ['title','aria-label']){
      if(!el.hasAttribute(attr))continue
      const key=attr==='title'?'originalTitle':'originalLabel'
      el.dataset[key]??=el.getAttribute(attr)
      el.setAttribute(attr,t(el.dataset[key]))
    }
  }
}
