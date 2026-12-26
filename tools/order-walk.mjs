import {chromium} from 'playwright'
import assert from 'node:assert/strict'
// From one carriage to the next and back again: the order is that of the line, not that of the numbers in the files.
const host=process.env.URL||'http://localhost:5190',angle=process.platform==='darwin'?'metal':process.platform==='win32'?'d3d11':'gl'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle='+angle,'--ignore-gpu-blocklist']}),page=await browser.newPage({viewport:{width:1100,height:640}}),problems=[]
page.on('pageerror',e=>problems.push(e.stack.slice(0,500)))
await page.goto(host+'/?study&free&room=1');await page.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000})
const now=async()=>{await page.waitForFunction(()=>!study.moving,null,{timeout:45000});return page.evaluate(()=>[document.querySelector('h1').textContent,document.querySelector('#number').textContent.slice(0,2),document.querySelector('nav .current').innerText.trim().slice(0,2)].join(' '))}
const seen=[await now()],go=async id=>{const h=await page.locator('h1').innerText();await page.click(id);await page.waitForFunction(h=>document.querySelector('h1').textContent!==h,h,{timeout:45000});seen.push(await now())}
await go('#go');await go('#go');await go('#go');await go('#previous');await go('#previous')
console.log(seen.join(' → '));assert.deepEqual(seen,['花核 01 01','池核 02 02','雲核 03 03','童核 04 04','雲核 03 03','池核 02 02'])
await page.click('#count');const stamps=await page.locator('#ledger button').allInnerTexts(),line=stamps.map(s=>s.trim().split(/\s+/).slice(0,2).join(' '));console.log(stamps.map(s=>s.replace(/\s+/g,' ')).join(' | '));
// the whole line, the locked ones too
assert.deepEqual(line,['01 花核','02 池核','03 雲核','04 童核','05 懷舊核','06 傷核','07 網核','08 怪核','09 類比核','10 閾限核','— 夢醒'])
await page.locator('#ledger button').nth(1).click().catch(()=>{});console.log(problems.length?problems.join('\n'):'no complaints');await browser.close();process.exit(problems.length?1:0)
