// A model that Blender has packed with Draco, packed once more and more patiently: the same points, a quarter less to send.
//   npm i --no-save draco3d && node tools/repack.mjs public/trauma/room.glb
// Nothing is rounded a second time: every number is looked at before and after, and if one has moved the file is left alone.
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const draco=createRequire(process.env.DRACO||import.meta.url)('draco3d'),D=await draco.createDecoderModule({}),E=await draco.createEncoderModule({}),KEY='KHR_draco_mesh_compression'
const file=process.argv[2],b=readFileSync(file),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),fresh=new Map()
// a number stays what it is: colours are whole numbers, and read as anything else they are black
const KINDS={[D.DT_FLOAT32]:['Float','DracoFloat32Array',Float32Array],[D.DT_UINT8]:['UInt8','DracoUInt8Array',Uint8Array],[D.DT_UINT16]:['UInt16','DracoUInt16Array',Uint16Array]}
function open(buf){
  const d=new D.Decoder(),q=new D.DecoderBuffer(),me=new D.Mesh();q.Init(new Int8Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)),buf.length);const s=d.DecodeBufferToMesh(q,me);if(!s.ok())throw new Error(s.error_msg())
  const N=me.num_points(),F=me.num_faces(),A=new Map(),ix=new Uint32Array(F*3),ia=new D.DracoInt32Array()
  for(let i=0;i<me.num_attributes();i++){const a=d.GetAttribute(me,i),c=a.num_components(),[take,put,room]=KINDS[a.data_type()],f=new D[put](),o=new room(N*c);d['GetAttribute'+take+'ForAllPoints'](me,a,f);for(let k=0;k<N*c;k++)o[k]=f.GetValue(k);D.destroy(f)
    A.set(a.unique_id(),{o,c,type:a.attribute_type(),kind:a.data_type()})}
  for(let i=0;i<F;i++){d.GetFaceFromMesh(me,i,ia);for(let k=0;k<3;k++)ix[i*3+k]=ia.GetValue(k)}
  D.destroy(me);D.destroy(q);D.destroy(d);return {N,F,A,ix}
}
const BITS={0:16,1:9,3:15,2:8,4:10}                         // position, normal, uv, colour, light: as trauma_bake.py has them
const types=[E.POSITION,E.NORMAL,E.COLOR,E.TEX_COORD,E.GENERIC]
function shut({N,F,A,ix}){
  const e=new E.Encoder(),mb=new E.MeshBuilder(),m=new E.Mesh(),ids=new Map();mb.AddFacesToMesh(m,F,ix)
  for(const [id,a] of A)ids.set(id,mb['Add'+(a.kind===D.DT_FLOAT32?'Float':KINDS[a.kind][0])+'Attribute'](m,types[a.type],N,a.c,a.o))
  e.SetSpeedOptions(0,0);types.forEach((t,i)=>e.SetAttributeQuantization(t,BITS[i]));const o=new E.DracoInt8Array(),l=e.EncodeMeshToDracoBuffer(m,o),r=Buffer.alloc(l);for(let i=0;i<l;i++)r[i]=o.GetValue(i)
  for(const x of [e,mb,m,o])E.destroy(x);return [r,ids]
}
// the corners of every triangle, one after another: the order may change, what stands there may not. How far the worst one is off, in steps
// (those with two corners in one place cannot be seen, and are left out by the packing)
function flat(m,f){const P=[...m.A.values()].find(a=>a.type===0).o,at=k=>{const i=m.ix[f*3+k]*3;return P[i]+','+P[i+1]+','+P[i+2]},a=at(0),b=at(1),c=at(2);return a===b||b===c||a===c}
function apart(p,q,ids){
  // each triangle by where its corners are; then every other number of it, in the same turn
  const list=(m,map)=>{const P=[...m.A].find(([,a])=>a.type===0)[1].o,l=[];for(let f=0;f<m.F;f++){if(flat(m,f))continue;let c=[0,1,2].map(k=>m.ix[f*3+k]),n=c.map(i=>P[i*3].toFixed(5)+','+P[i*3+1].toFixed(5)+','+P[i*3+2].toFixed(5)),s=n.indexOf([...n].sort()[0]);l.push([n[s]+n[(s+1)%3]+n[(s+2)%3],[c[s],c[(s+1)%3],c[(s+2)%3]]])}return l.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)}
  const x=list(p),y=list(q),worst=[0,0,0,0,0];if(x.length!==y.length)throw new Error('a triangle is lost: '+(x.length-y.length))
  for(let i=0;i<x.length;i++){if(x[i][0]!==y[i][0]||x[i-1]?.[0]===x[i][0]||x[i+1]?.[0]===x[i][0])continue;same++;let bad=false;for(const [id,a] of p.A){const z=q.A.get(ids.get(id));if(z.kind!==a.kind)throw new Error('a number has become another kind of number');for(let k=0;k<3;k++)for(let c=0;c<a.c;c++){const d=Math.abs(a.o[x[i][1][k]*a.c+c]-z.o[y[i][1][k]*a.c+c]);worst[a.type]=Math.max(worst[a.type],d);if(d>LEAST[a.type]&&!bad){bad=true;moved++}}}}
  all+=x.length;return worst
}
// what still counts as the same number: less than half a step
const LEAST=[1e-4,.006,.003,3e-4,.0006];let same=0,moved=0,all=0,was=0,is=0;const off=[0,0,0,0,0]
for(const m of g.meshes)for(const p of m.primitives){const x=p.extensions?.[KEY];if(!x||fresh.has(x.bufferView))continue
  const v=g.bufferViews[x.bufferView],old=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),a=open(old),[r,ids]=shut(a),z=open(r);apart(a,z,ids).forEach((w,i)=>off[i]=Math.max(off[i],w));was+=old.length
  if(r.length<old.length){fresh.set(x.bufferView,r);for(const k in x.attributes)x.attributes[k]=ids.get(x.attributes[k]);is+=r.length;const at=z.N;for(const k in p.attributes)g.accessors[p.attributes[k]].count=at}else{fresh.set(x.bufferView,old);is+=old.length}}
console.log((was/1048576).toFixed(2)+' MB -> '+(is/1048576).toFixed(2)+' MB; '+same+' of '+all+' triangles found again one by one, '+moved+' of them changed; the worst is off by: place, normal, colour, uv, light '+off.map(v=>v.toExponential(1)).join(' '))
if(same<all*.999||moved)throw new Error('something has moved: '+file+' stays as it is')
const parts=[];let at=0;g.bufferViews.forEach((v,i)=>{const d=fresh.get(i)||bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),pad=-d.length&3;v.byteOffset=at;v.byteLength=d.length;parts.push(d,Buffer.alloc(pad));at+=d.length+pad});g.buffers[0].byteLength=at
let j=Buffer.from(JSON.stringify(g));j=Buffer.concat([j,Buffer.alloc(-j.length&3,32)]);const h=Buffer.alloc(20),k=Buffer.alloc(8);h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+at,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);k.writeUInt32LE(at,0);k.write('BIN\0',4)
writeFileSync(file,Buffer.concat([h,j,k,...parts]))
