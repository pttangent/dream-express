// FFMPEG=... node tools/sound-atlas/pack.mjs
// Keep the notebook self-contained. Small room packs avoid downloading the
// whole journey on the first play. All MP3s contain A then B at 48 kHz.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {cues,line} from './catalog.mjs'
const root='.work/atlas/',out=root+'site/',ffmpeg=process.env.FFMPEG||'ffmpeg'
for(const name of ['site','frames','covers'])fs.mkdirSync(root+name,{recursive:true})
const packages={}
let parts=[],total=0,index=0
function flush(){
  if(!parts.length)return
  const bin=Buffer.concat(parts)
  const key='room-'+index+'.bin'
  fs.writeFileSync(out+key,bin)
  packages[key]=bin.length
  index++;parts=[];total=0
}
function put(data){
  const span=[index,total,data.length]
  parts.push(data);total+=data.length;return span
}
function convert(input,output,filter,quality,time){
  if(fs.existsSync(output)&&fs.statSync(output).mtimeMs>fs.statSync(input).mtimeMs)return
  execFileSync(ffmpeg,['-loglevel','error','-y',...(time?['-ss',String(time)]:[]),'-i',input,'-an','-frames:v','1','-vf',filter,'-c:v','libwebp','-quality',String(quality),output])
}
const full=[]
for(const [room,cn,en] of line){
  for(const c of cues.filter(c=>c.room===room)){
    const {id,key,duration,frame}=c
    const base=root+'audio/'+id,metrics=JSON.parse(fs.readFileSync(base+'.json'))
    const file=typeof id==='number'?room+'-'+id:id
    const shot=root+'shots/'+file+'.jpg',cover=root+'covers/'+file+'.webp'
    const actual=fs.existsSync(shot)
    let original=null
    if(frame!=null){
      const old=root+'frames/old-'+String(id).padStart(3,'0')+'.webp'
      convert('Dream-Express-Sound-Demo.mp4',old,'scale=960:540',79,frame/30)
      original=fs.readFileSync(old)
    }
    if(actual)convert(shot,cover,'scale=960:540',80)
    else if(original)convert('Dream-Express-Sound-Demo.mp4',cover,'crop=960:540:160:0',79,frame/30)
    else throw Error('Missing scene '+id)
    const small=root+'covers/'+file+'-sm.webp'
    convert(cover,small,'scale=112:64',61)
    const audio=fs.readFileSync(base+'.mp3')
    if(total+audio.length>3000000)flush()
    full.push({...c,id:String(id),actual,cn,en,order:full.length+1,
      thumb:fs.readFileSync(small).toString('base64'),bars:metrics.bars,
      photo:put(fs.readFileSync(cover)),original:original?put(original):null,audio:put(audio)})
  }
  flush()
}
fs.writeFileSync(root+'library.json',JSON.stringify({line,tracks:full,packages}))
console.log(full.length,full.filter(c=>c.original).length,full.filter(c=>c.actual).length,packages)
