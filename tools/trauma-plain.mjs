// The soft models without meshopt, for a Blender that cannot read it: node tools/trauma-plain.mjs blender/trauma_soft .work/soft
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {MeshoptDecoder as M} from 'three/addons/libs/meshopt_decoder.module.js'
const [from,to]=process.argv.slice(2);await M.ready;mkdirSync(to,{recursive:true})
for(const f of readdirSync(from).filter(f=>f.endsWith('.glb'))){
  const b=readFileSync(`${from}/${f}`),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),out=[];let at=0
  j.bufferViews=j.bufferViews.map(v=>{
    const {extensions,...w}=v,e=extensions?.EXT_meshopt_compression;let d
    if(e){d=new Uint8Array(e.count*e.byteStride);M.decodeGltfBuffer(d,e.count,e.byteStride,bin.subarray(e.byteOffset??0,(e.byteOffset??0)+e.byteLength),e.mode,e.filter)}
    else d=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)
    const q={...w,buffer:0,byteOffset:at,byteLength:d.length},pad=(4-d.length%4)%4;out.push(Buffer.from(d),Buffer.alloc(pad));at+=d.length+pad;return q
  })
  j.buffers=[{byteLength:at}];for(const k of ['extensionsUsed','extensionsRequired'])if(j[k]){j[k]=j[k].filter(e=>e!=='EXT_meshopt_compression');if(!j[k].length)delete j[k]}
  let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const B=Buffer.concat(out),h=Buffer.alloc(20),g=Buffer.alloc(8)
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+B.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);g.writeUInt32LE(B.length);g.write('BIN\0',4)
  writeFileSync(`${to}/${f}`,Buffer.concat([h,s,g,B]))
}
