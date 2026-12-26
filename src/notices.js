import route from '../route.json'
import {isOpen,STOPS,stop} from './curation.js'
import {CODES} from './qr.js'
// What is printed in the waiting car, and what the page shows when somebody wants to read it
// properly. One text for both.
const num=n=>String(n).padStart(2,'0'),places=STOPS.map(id=>{const [en,name,line]=route[id-1];return {id,no:stop(id),en,name,line}})
// What she wrote down one evening. She was not writing a poem.
export const SHEET=['今天只掃了一半','那朵白的還在','我繞過去','','水燒開了','坐下來才看見','椅腳邊也有','','明天再說吧']
export const shut=()=>places.filter(q=>!isOpen(q.id))
export const notices={
  about:{en:'Dream Express',title:'夢遊列車',lead:'一列可以步行參觀的夢核展覽列車。',text:['每一節車廂，是一種網路美學「核」的場景。','車廂之間沒有連續劇情。故事由你自己拼，拼不出來也沒關係。']},
  core:{en:'What is a -core?',title:'什麼是「核」',lead:'網路上，人們替一種氣氛取名字的方法。',text:['把氣氛相近的畫面收在一起，在後面加上 -core，它就有了名字：Poolcore、Kidcore、Dreamcore。','那些地方多半沒有人。沒去過的人，也常常覺得自己來過。']},
  walk:{en:'How to visit',title:'參觀方式',lead:'慢慢走。每節車廂盡頭都有一扇門。',steps:[['走','桌機按 W A S D。手機用左下的搖桿。'],['看','拖曳畫面環視。看得到的東西，有些可以碰。'],['換節','過門用走的。推不開的時候，看看門的附近。走過的會記住，之後可以從路線圖直接進去。'],['坐','等待室的座位可以坐。點一下坐下，走一步就站起來。']]},
  stamps:{en:'Stamps',title:'沿途集章',lead:'每到一節，票根上多一枚印章。',text:['十枚都蓋滿，可以把「夢醒票根」存下來帶走。','點右上角的票根，看還差哪幾節。']},
  soon:{en:'In preparation',title:'策展中',lead:'列車目前開到懷舊核。後面幾節還在準備，門暫時上鎖。',get text(){return shut().map(q=>num(q.no)+'　'+q.name+'　'+q.en)}},
  notice:{en:'Please note',title:'觀展提示',lead:'有幾件事，先說在前面。',text:[...isOpen(6)?['傷核涉及校園霸凌。沒有血腥或自傷的畫面。']:[],'有些車廂比較暗，或有失真的聲響。','戴上耳機，點右上角的耳機圖示比較空間音效。想靜音時，打開票根取消勾選「聲音」。',...isOpen(6)?['不想看傷核，可以從解說牌跳過它。']:[],'會匿名記下每節停留多久、門試了幾次，用來改進這班車。票根的「存檔」裡可以關掉。']},
  // in carriage 01, on the table: a sheet between the pages, in pencil
  sheet:{en:'Pencil on paper',title:'夾在書裡的一張紙',lead:'',verse:SHEET,text:[]},
  credits:{en:'Imprint',title:'製作與授權',lead:'策展、設計　pttangent',text:['程式碼　MIT','作品內容　CC BY-NC 4.0','可以分享與改作，請標註出處，不作商業使用。','© 2026'],codes:CODES},
}
for(const q of places)notices['room'+q.id]={en:num(q.no)+'　/　'+q.en,title:q.name,lead:q.line,text:[],id:q.id}
