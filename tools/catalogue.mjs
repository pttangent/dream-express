// The catalogue of everything that can be used again: docs/assets/README.md, catalogue.json, index.html and thumbs/.
//   node tools/catalogue.mjs                 everything
//   node tools/catalogue.mjs --room 4        one room            --only stove,kettle   a few
//   node tools/catalogue.mjs --write         only the pages again, from catalogue.json (line numbers are looked up)
//   node tools/catalogue.mjs --glb stove     one thing as a .glb  (--out file; the default is stove.glb here)
//   node tools/catalogue.mjs --survey 5 Boyhood .02   what lies where in a room, to write a new entry with
// It opens the exhibition in Chrome (HOST=http://…, or a server of its own) and photographs things out of their rooms.
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {ROOMS,MATERIALS,SOUNDS,KINDS,LICENCES} from './catalogue/objects.mjs'

const root=fileURLToPath(new URL('../',import.meta.url)),out=root+'docs/assets/',args=process.argv.slice(2)
const opt=n=>{const i=args.indexOf('--'+n);return i<0?undefined:args[i+1]?.startsWith('--')||args[i+1]===undefined?true:args[i+1]}
const things=ROOMS.flatMap(r=>r.list.map(([id,name,kind,at,pick,more={}])=>{
  const e={id,name,kind,at,pick,room:r.id,...Object.fromEntries(['light','needs','data','src','use'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]])),...more};return e}))
const swatches=MATERIALS.map(([id,name,look,at,data,src,where,use])=>({id,name,look,at,data,src,where,use}))
{const seen=new Set();for(const e of [...things,...swatches]){if(seen.has(e.id))throw new Error('two called '+e.id);seen.add(e.id)}for(const e of things)if(!KINDS.includes(e.kind))throw new Error(e.id+': no such kind '+e.kind)}

// where it is written: the line that holds the words after #
const files=new Map(),lines=f=>{if(!files.has(f))files.set(f,readFileSync(root+f,'utf8').split('\n'));return files.get(f)}
function place(at){const [f,...w]=at.split('#'),words=w.join('#'),l=lines(f);let i=l.findIndex(x=>x.includes(words));if(i<0){console.warn('not found:',at);i=0}
  const fn=words.match(/(?:function|const|def|class) (\w+)/)?.[1];return {file:f,line:i+1,...(fn&&{name:fn,exported:l[i].trimStart().startsWith('export')})}}

let server,browser
async function page(room=10){
  let host=process.env.HOST
  if(!host){if(!server){const {createServer}=await import('vite');server=await createServer({root,cacheDir:tmpdir()+'/catalogue-vite',logLevel:'error',server:{port:0,hmr:false,watch:null}});await server.listen()}host=server.resolvedUrls.local[0]}
  browser??=await chromium.launch({channel:'chrome',args:['--use-angle='+(process.env.ANGLE??(process.platform==='win32'?'d3d11':'metal')),'--ignore-gpu-blocklist']})
  const p=await browser.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('page:',e.message))
  const r=ROOMS.find(q=>q.id===room),aside=r?.closed||r?.raw
  await p.goto(host.replace(/\/$/,'')+'/?study&capture&dpr=1&room='+(aside?10:room));await p.waitForSelector('body[data-drawn=true]',{timeout:180000,state:'attached'})
  await p.evaluate(async([room,closed,raw])=>{window.cat=await import('/tools/catalogue/page.js');await cat.open(room,closed,raw)},[room,!!r?.closed,!!r?.raw]);return p
}
const end=async()=>{await browser?.close();await server?.close()}

if(opt('survey')!==undefined){
  const i=args.indexOf('--survey'),[room,of='.',gap='.02',box]=args.slice(i+1),p=await page(+room)
  console.log((await p.evaluate(([of,gap,box])=>cat.survey(of,gap,box),[of,+gap,box?.split(',').map(Number)])).join('\n'));await end()
}else if(opt('glb')){
  const id=opt('glb'),e=things.find(x=>x.id===id);if(!e){console.log('有這些：'+things.map(x=>x.id).join(' '));process.exit(1)}
  const p=await page(e.room),r=await p.evaluate(e=>cat.glb(e),e);if(r.error)throw new Error(r.error)
  const to=opt('out')??id+'.glb';writeFileSync(to,Buffer.from(r.data,'base64'));console.log(to,(r.data.length*.75/1024).toFixed(0)+' kB',r.size.join(' × ')+' m',r.triangles+' triangles');await end()
}else{
  mkdirSync(out+'thumbs',{recursive:true})
  const old=existsSync(out+'catalogue.json')?JSON.parse(readFileSync(out+'catalogue.json','utf8')):{objects:[],materials:[]},had=new Map([...old.objects,...old.materials].map(x=>[x.id,x]))
  if(!opt('write')){
    const only=opt('only')?.split(','),room=opt('room'),want=e=>only?only.includes(e.id):room===undefined||e.room===+room
    for(const r of ROOMS){
      const l=things.filter(e=>e.room===r.id&&want(e));if(!l.length)continue
      const p=await page(r.id)
      for(const e of l){
        const s=await p.evaluate(e=>cat.photograph(e).catch(x=>({error:x.message})),e);if(s.error){console.log('  ✗',e.id,s.error);continue}
        writeFileSync(out+'thumbs/'+e.id+'.webp',Buffer.from(s.picture.split(',')[1],'base64'))
        had.set(e.id,{size:s.size,triangles:s.triangles,materials:s.materials});console.log(String(r.id).padStart(2),e.id.padEnd(22),s.size.join('×'),s.triangles,s.parts,s.materials.join(', ').slice(0,60))
      }
      await p.close()
    }
    const l=swatches.filter(e=>only?only.includes(e.id):room===undefined)
    if(l.length){const p=await page(10);for(const e of l){const s=await p.evaluate(e=>cat.swatch(e).catch(x=>({error:x.message})),e.look);if(s.error){console.log('  ✗',e.id,s.error);continue}
      writeFileSync(out+'thumbs/'+e.id+'.webp',Buffer.from(s.picture.split(',')[1],'base64'));had.set(e.id,{})}await p.close()}
    await end()
  }
  write(had)
}

function write(had){
  const licence=s=>LICENCES[s]??s,pick=(o,l)=>Object.fromEntries(l.filter(k=>o[k]!==undefined&&o[k]!=='').map(k=>[k,o[k]]))
  const objects=things.filter(e=>had.has(e.id)).map(e=>{const m=had.get(e.id),w=place(e.at);return {id:e.id,name:e.name,kind:e.kind,room:e.room,thumb:'thumbs/'+e.id+'.webp',size:m.size,triangles:m.triangles,materials:m.materials,code:w,...pick(e,['data','needs','light','use']),glb:'node tools/catalogue.mjs --glb '+e.id,licence:licence(e.src??'own')}})
  const materials=swatches.filter(e=>had.has(e.id)).map(e=>({id:e.id,name:e.name,thumb:'thumbs/'+e.id+'.webp',seen:e.where,code:place(e.at),...pick(e,['data','use']),licence:licence(e.src)}))
  const sounds=SOUNDS.map(([id,name,fn,parts,where,use])=>({id,name,parts,seen:where,code:{...place('src/audio.js#'+(fn==='car'?'const car=':'  function '+fn+'(')),name:fn},use,licence:licence('own')}))
  const missing=[...things,...swatches].filter(e=>!had.has(e.id)).map(e=>e.id);if(missing.length)console.log('no picture yet:',missing.length>12?missing.length:missing.join(' '))
  const rooms=ROOMS.map(r=>({id:r.id,name:r.name}))
  const all={note:'由 tools/catalogue.mjs 產生，不要手改。清單在 tools/catalogue/objects.mjs。size 是公尺：長、高、深。',rooms,kinds:KINDS,objects,materials,sounds}
  writeFileSync(out+'catalogue.json',JSON.stringify(all,null,1)+'\n')
  const ids=new Set([...objects,...materials].map(x=>x.id+'.webp'));for(const f of readdirSync(out+'thumbs'))if(!ids.has(f))rmSync(out+'thumbs/'+f)
  const cm=s=>s.every(v=>v<1.2)?s.map(v=>+(v*100).toFixed(v<.1?1:0)).join(' × ')+' cm':s.map(v=>+v.toFixed(2)).join(' × ')+' m'
  const where=c=>`[\`${c.file.replace(/^src\//,'')}:${c.line}\`](../../${c.file}#L${c.line})${c.name?`<br>\`${c.name}\`${c.exported===false?'（沒有匯出）':''}`:''}`
  const n=v=>v.toLocaleString('en-US')
  let t=`# 資產目錄

這本目錄列出列車裡可以再拿去用的東西：${objects.length} 件物件、${materials.length} 種材質、${sounds.length} 組聲音。每一件都是從車廂裡單獨取出來、放在灰底上拍的，左下角的橫線是比例尺。

想用找的，用瀏覽器打開 [\`index.html\`](index.html)，可以搜尋和篩選。給程式讀的是 [\`catalogue.json\`](catalogue.json)。

## 怎麼拿來用

**一、匯出成 .glb。** 想放進 Blender 或別的專案，最快是這樣：

\`\`\`bash
node tools/catalogue.mjs --glb stove            # 存成 stove.glb
node tools/catalogue.mjs --glb stove --out /tmp/a.glb
\`\`\`

東西會站在原點、單位是公尺。形狀、顏色、貼圖都在；用著色器畫的磨損、織紋、木紋不會跟著走，要自己補。花草和玻璃的 .glb 只有形狀和底色。

**二、在這個專案裡直接呼叫。** 看「在哪裡」那一欄的檔案和函式。標「沒有匯出」的要先加 \`export\`。多數小東西是用 \`src/objects.js\` 的 \`objects()\` 收成少數幾個 mesh，函式收的是 \`batch\`：

\`\`\`js
import {objects} from './objects.js'
import {dieCast} from './toys.js'
const b=objects(scene,'我的車');dieCast(b,[0,0,0],0xc0392b,1,0,1);b.finish()
\`\`\`

**光要注意。** 每一件都寫了它的光是哪一種：

- **讀房間的光場**：材質要經過 \`decorate(material,gi)\`。搬到別的房間，給那個房間的 \`gi\` 就好。
- **烤好的光**（每個角、頂點、或光照圖）：光是照原來的位置算的，換地方就不對。要重烤，或用 .glb 拿形狀。
- **不用烤的光**：直接放就好。

## 依種類找

`
  for(const k of KINDS){const l=objects.filter(o=>o.kind===k);if(l.length)t+=`**${k}**（${l.length}）：${l.map(o=>`[${o.name}](#${o.id})`).join('、')}\n\n`}
  t+='## 依車廂找\n\n'+ROOMS.map(r=>{const c=objects.filter(o=>o.room===r.id).length;return `[${r.name}](#room-${r.id})（${c}）`}).join(' · ')+' · [材質](#materials)（'+materials.length+'） · [聲音](#sounds)（'+sounds.length+'）\n\n'
  for(const r of ROOMS){
    const l=objects.filter(o=>o.room===r.id);if(!l.length)continue
    const same=k=>{const c={};for(const o of l)c[o[k]??'']=(c[o[k]??'']??0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0]},light=same('light'),needs=same('needs'),lic=same('licence')
    t+=`<a id="room-${r.id}"></a>\n\n### ${r.name}\n\n除非另外寫明：光是「${light}」；需要 ${needs||'—'}；授權是「${lic}」。${r.file?`想法見 [docs/${r.file}](../${r.file}/)。`:''}\n\n| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |\n|---|---|---|--:|---|---|\n`
    for(const o of l){const e=[o.data&&`資料：\`${o.data}\``,(o.light??'')!==light&&`光：${o.light}`,(o.needs??'')!==needs&&o.needs&&`需要：${o.needs}`,o.licence!==lic&&o.licence,o.use&&`\`${o.use.replace(/\|/g,'\\|')}\``].filter(Boolean).join('<br>')
      t+=`| <a id="${o.id}"></a><img src="${o.thumb}" width="130" alt="${o.name}"> | **${o.name}**<br>\`${o.id}\` | ${cm(o.size)} | ${n(o.triangles)} | ${where(o.code)} | ${e} |\n`}
    t+='\n'
  }
  t+=`<a id="materials"></a>\n\n## 材質\n\n球和板是同一種材質。\`aged()\` 的材質會照形狀自己加磨損、灰和指印，不需要貼圖。\n\n| 樣子 | 名稱 | 用在 | 在哪裡 | 檔案 | 授權 |\n|---|---|---|---|---|---|\n`
  for(const m of materials)t+=`| <img src="${m.thumb}" width="110" alt="${m.name}"> | **${m.name}**<br>\`${m.id}\`${m.use?`<br>\`${m.use}\``:''} | ${m.seen} | ${where(m.code)} | ${m.data?`\`${m.data}\``:'—'} | ${m.licence} |\n`
  t+=`\n<a id="sounds"></a>\n\n## 聲音\n\n遊戲以 Web Audio 即時合成聲音。從 [audio.js](../../src/audio.js) 建立引擎時，需一併保留同目錄的 mix.js、roomTone.js、foley.js 和 deviceAudio.js。詳見[混音與試聽指南](../sounds.md)。\n\n| 名稱 | 有哪些 | 用在 | 在哪裡 | 呼叫 |\n|---|---|---|---|---|\n`
  for(const s of sounds)t+=`| **${s.name}** | ${s.parts||'—'} | ${s.seen} | ${where(s.code)} | \`${s.use}\` |\n`
  t+=`\n## 授權\n\n程式是 MIT。造型、貼圖和文字是 [CC BY-NC 4.0](../../LICENSE-CONTENT)：可以分享和改作，要寫出處，不能商用。用到別人素材的都寫在那一件的備註裡；行星圖（Solar System Scope，CC BY 4.0）公開使用時一定要標示。

## 更新這本目錄

加了新東西，就在 [\`tools/catalogue/objects.mjs\`](../../tools/catalogue/objects.mjs) 加一行，再跑：

\`\`\`bash
node tools/catalogue.mjs --only 新東西的代號
node tools/catalogue.mjs --survey 4 merry      # 不知道它在哪，先看房間裡有什麼
\`\`\`

這一頁、\`catalogue.json\`、\`index.html\` 和縮圖都是產生出來的，不要手改。
`
  writeFileSync(out+'README.md',t)
  writeFileSync(out+'index.html',readFileSync(root+'tools/catalogue/index.html','utf8').replace('/*DATA*/null',()=>JSON.stringify({rooms,kinds:KINDS,objects,materials,sounds}).replace(/</g,'\\u003c')))
  const size=readdirSync(out+'thumbs').reduce((s,f)=>s+statSync(out+'thumbs/'+f).size,0);console.log(`${objects.length} objects, ${materials.length} materials, ${sounds.length} sounds; thumbs ${(size/1048576).toFixed(2)} MB`)
}
