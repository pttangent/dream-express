import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import path from 'node:path'
const output=process.argv[2]??'public/bedroom/weaves'
const run=promisify(execFile)
await mkdir(output,{recursive:true})
const fetchFile=async url=>(await run('curl',['--retry','3','-fsSL','-A','DreamCore-Train/local scene study',url],{encoding:'buffer',maxBuffer:12e6})).stdout
const scans={cotton_jersey:['nor_gl','Rough'],rough_linen:['nor_gl','Rough','AO'],wool_boucle:['nor_gl','Rough','AO'],poly_wool_herringbone:['nor_gl','Rough'],terry_cloth:['nor_gl','AO'],brown_leather:['nor_gl','Rough'],white_plaster_02:['nor_gl']}
const manifest={}
for(const [name,channels] of Object.entries(scans)){
  manifest[name]={credit:'https://polyhaven.com/a/'+name,license:'CC0',maps:{}}
  const data=JSON.parse(await fetchFile('https://api.polyhaven.com/files/'+name))
  for(const key of channels){
    const file=data[key]?.['1k']?.jpg
    if(!file)continue
    const filepath=path.join(output,path.basename(file.url))
    let img=await readFile(filepath).catch(()=>null)
    if(!img||img.length!==file.size){
      img=await fetchFile(file.url)
      if(img.length!==file.size)throw new Error('Short file '+file.url)
      await writeFile(filepath,img)
    }
    manifest[name].maps[key]=file.url
    console.log(name,key,img.length)
  }
}
await writeFile(path.join(output,'credit.json'),JSON.stringify(manifest,null,2))
