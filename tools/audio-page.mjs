import {readFile} from 'node:fs/promises'

// The production sound graph, without WebGL, network access or a server.
export async function audioPage(browser){
  const page=await browser.newPage()
  await page.route('http://localhost/**',async route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(path==='/webcore/latch.wav')return route.fulfill({contentType:'audio/wav',body:await readFile(new URL('../public'+path,import.meta.url))})
    if(!['/audio.js','/foley.js','/deviceAudio.js','/mix.js','/roomTone.js'].includes(path))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:(await readFile(new URL('../src'+path,import.meta.url),'utf8')).replaceAll('import.meta.env.BASE_URL',"'/'")})
  })
  await page.goto('http://localhost/')
  return page
}
