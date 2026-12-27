// URL=http://localhost:5190 node tools/words-walk.mjs : every line of the author's in stories.json is somewhere to be read, in every language. None may get lost
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {translations} from '../src/storyTranslations.js'
const U=process.env.URL||'http://localhost:5190',S=JSON.parse(readFileSync('src/stories.json','utf8')),all=[11,1,3,2,4,5,6,7,9,8,10,12],b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});let bad=0
const flat=s=>s.replace(/\s+/g,'')
await Promise.all(['zh-Hant','en','ja'].map(async l=>{const p=await b.newPage({viewport:{width:1280,height:720}});await p.addInitScript(([l,all])=>{localStorage.dreamLanguage=l;localStorage.dreamStations=JSON.stringify(all.slice(1,-1));localStorage.dreamRide=JSON.stringify({reached:all,done:all})},[l,all]);let seen=''
  const read=async()=>{seen+=await p.evaluate(()=>document.querySelector('#panel').textContent)}
  for(const room of [0,11,12]){await p.goto(U+'/?study&room='+room,{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.evaluate(()=>{const n=study.ui;(n.describe||n.info||(()=>document.querySelector('#about')?.click()))()});await p.waitForTimeout(200);await read();await p.evaluate(()=>study.ui.panel.close());if(room<12&&await p.evaluate(()=>{study.ui.ticket();const x=!!document.querySelector('#ledger [data-n="12"]');study.ui.panel.close();return x})){bad++;console.log('waking up is on the ticket too early',l,room)}}
  if(!await p.evaluate(()=>{study.ui.ticket();return !!document.querySelector('#ledger [data-n="12"]')})){bad++;console.log('LOST',l,'waking up is not on the ticket there')}await read();for(const n of all.slice(1)){await p.evaluate(n=>document.querySelector(`#ledger [data-n="${n}"]`)?.click(),n);await read()}
  S.forEach((s,i)=>s.text.forEach(t=>{const w=l==='zh-Hant'?t:translations[l][t];if(!w||!flat(seen).includes(flat(w))){bad++;console.log('LOST',l,i,w||t)}}));await p.close()}));await b.close();console.log(bad?bad+' lines are nowhere':'every line is there');process.exitCode=bad?1:0
