import {readFileSync,writeFileSync} from 'node:fs'
const source=p=>readFileSync('tools/sound-atlas/'+p,'utf8')
const site='.work/atlas/site/',library=JSON.parse(readFileSync('.work/atlas/library.json'))
if(library.tracks.length!==200||new Set(library.tracks.map(c=>c.id)).size!==200)throw Error('catalogue')
const app=source('index.html').replace('/*STYLE*/',()=>source('style.css')).replace('/*SCRIPT*/',()=>source('player.js'))
function compose(offline){
  const data='const library='+JSON.stringify(library)+';'+(offline?'const offline='+JSON.stringify(offline)+';':'')
  return app.replace('/*DATA*/',()=>data)
}
writeFileSync(site+'index.html',compose(null))
if(process.argv.includes('--offline')){
 const local=Object.fromEntries(Object.keys(library.packages).map(n=>[n,readFileSync(site+n).toString('base64')]))
 writeFileSync('Dream-Express-Sound-Atlas.html',compose(local))
}
