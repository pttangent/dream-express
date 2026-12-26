import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:5386/'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1360,height:815}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,180)))
 p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,145))})
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>document.querySelector('#frame')?.src.startsWith('blob:'))
 console.log('ready',p.url())
 if(process.env.CHECK_ALL){
 const res=await p.evaluate(async()=>{
    const ac=new AudioContext({sampleRate:48000}),seen=new Set(),bad=[],same=[]
    let audio=0,photos=0
    const local=typeof offline!=='undefined'
    for(const [name,size] of Object.entries(library.packages)){
      const pack=local?Uint8Array.from(atob(offline[name]),s=>s.charCodeAt(0)).buffer:await (await fetch(name)).arrayBuffer()
      if(pack.byteLength!==size)throw Error('pack '+name)
      for(const c of library.tracks.filter(q=>'room-'+q.photo[0]+'.bin'===name)){
        const read=([i,x,n])=>pack.slice(x,x+n)
        if(seen.has(c.id))throw Error('duplicate')
        seen.add(c.id)
        for(const span of [c.photo,c.original].filter(Boolean)){
          const q=await createImageBitmap(new Blob([read(span)],{type:'image/webp'}))
          if(q.width<900||q.height<500)bad.push(c.id+' image')
          q.close();photos++
        }
        const d=await ac.decodeAudioData(read(c.audio))
        if(d.numberOfChannels!==2||Math.abs(d.duration-c.duration*2)>.08)bad.push(c.id+' length')
        const n=c.duration*ac.sampleRate
        let a=0,b=0,diff=0
        for(const samples of [d.getChannelData(0),d.getChannelData(1)])for(let i=0;i<n;i+=4){
          a+=samples[i]**2;b+=samples[n+i]**2;diff+=(samples[i]-samples[n+i])**2
        }
        if(!(a>0&&b>0))bad.push(c.id+' silent')
        if(diff===0)same.push(c.id)
        audio++
      }
    }
    await ac.close()
    return {audio,photos,bad,same}
 })
 console.log('validated',res)
 assert.equal(res.audio,200);assert.equal(res.photos,330);assert.deepEqual(res.bad,[])
 }
 const mode=()=>p.locator('#b').getAttribute('aria-pressed')
 const playing=()=>p.waitForFunction(()=>document.body.classList.contains('playing'))
 await p.click('#toggle');await playing();await p.waitForTimeout(420)
 const elapsed=()=>p.locator('#wave input').inputValue().then(Number)
 const start=await elapsed()
 await p.keyboard.press('e')
 assert.equal(await mode(),'false')
 assert.ok(await elapsed()>=start&&start>0)
 await p.click('#b');assert.equal(await mode(),'true')
 await p.click('#toggle')
 const t=await elapsed();await p.waitForTimeout(120);assert.equal(t,await elapsed())
 await p.click('#source');assert.equal(await p.locator('#source').getAttribute('aria-pressed'),'true')
 await p.click('#view');assert.equal(await p.locator('#zoom').isVisible(),true);await p.keyboard.press('Escape')
 await p.click('#source')
 await p.click('#route [data-room="all"]')
 assert.equal(await p.locator('#list button').count(),200)
 await p.fill('#query','花叢')
 assert.equal(await p.locator('#list button[data-id="1-flowers"]').count(),1)
 await p.click('#list [data-id="1-flowers"]');await playing()
 await p.click('#compare')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('第一遍'))
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('第二遍'))
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('播放完畢'))
 await p.click('#route [data-room="7"]')
 await p.click('#categories [data-filter="碰撞"]')
 assert.equal(await p.locator('#list button[data-id]').count(),11)
 await p.click('#list button[data-id="7-steel"]')
 await playing()
 await p.click('#repeat')
 await p.waitForTimeout(2640);assert.ok(await elapsed()<550)
 await p.keyboard.press('ArrowRight');await playing()
 assert.ok(p.url().endsWith('#7-chrome'))
 await p.click('#guide');assert.ok(await p.locator('#about').isVisible())
 await p.keyboard.press('Escape')
 console.log('controls, A/B sequence, waveform, loop, stills, search OK')
 assert.deepEqual(errors,[])
}finally{await b.close()}
