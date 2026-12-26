// node tools/webcore-goods.mjs : the see-through things of carriage 07 -> public/webcore/goods.bin
import fs from 'node:fs'
import all from './webcore/goods.js'
import {gzipSync} from 'node:zlib'
import {pack} from './webcore/kit.js'
const [raw,heads]=pack(all),bin=gzipSync(raw,{level:9});fs.writeFileSync('public/webcore/goods.bin',bin);console.log((bin.length/1024).toFixed(0)+' KB',heads.map(h=>`${h.name} ${h.solid?.i/3|0}+${h.shell?.i/3|0}`).join(', '))
