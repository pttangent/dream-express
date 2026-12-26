import {readdirSync,statSync} from 'node:fs'
import {resolve} from 'node:path'

// The classroom discovers most of its textures only after decoding the model.
// Inventory the shipped files so downloads can overlap the walk down the aisle.
const root=resolve('public')
const classroom=['gi/6.bin','trauma/room.glb','draco/draco_decoder.wasm','draco/draco_wasm_wrapper.js',
  ...readdirSync(resolve(root,'trauma'),{recursive:true})
    .filter(f=>/\.(avif|webp|jpg|png)$/.test(f)).map(f=>'trauma/'+f.replaceAll('\\','/'))]
export default {define:{__CLASSROOM_FILES__:JSON.stringify(Object.fromEntries(
  classroom.map(file=>[file,statSync(resolve(root,file)).size])
))}}
