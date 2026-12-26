import fs from 'node:fs'
import {pigments} from '../src/pitFinish.js'
import {planFor} from '../src/rooms.js'
import {carriage} from '../src/carriages.js'
import {surfaceNormal} from '../src/plan.js'

for(const asked of process.argv.slice(2)){
  const car=carriage(asked)??carriage(Number(asked)),id=car?car.number:Number(asked),p=car?(await car.open()).plan(id,car):planFor(id)
  const values=[p.atlasWidth,p.atlasHeight,...p.grid,...p.probeMin,...p.probeSize,...p.sun,...p.sunRGB,...p.sky]
  let pixels=0
  for(const f of p.faces){
    const m=p.materials[f.mat]
    values.push(...f.p.flat(),...surfaceNormal(f.p),...m.albedo.map(c=>c*(1-m.metal)),...m.emission,
      ...(f.chart||[0,0,0,0]),Number(f.trace))
    if(f.chart)pixels+=f.chart[2]*f.chart[3]
  }
  if(values.some(v=>!Number.isFinite(v))) throw Error('Invalid face in '+id)
  fs.mkdirSync('.work',{recursive:true})
  fs.writeFileSync('.work/'+id+'.json',JSON.stringify(p))
  fs.writeFileSync('.work/'+id+'.mesh',Buffer.from(new Float32Array(values).buffer))
  // Carved stone goes along as triangles; its light comes back corner by corner.
  for(const e of ['tri','dome','veil','hollow','buried'])fs.rmSync('.work/'+id+'.'+e,{force:true})
  if(p.mason){
    const parts=Object.entries(p.mason.parts),nv=parts.reduce((s,[,q])=>s+q.p.length/3,0),nt=parts.reduce((s,[,q])=>s+q.i.length/3,0)
    const f=new Float32Array(3+parts.length*3+nv*6),k=new Int32Array(nt*4)
    f.set([nv,nt,parts.length]);let a=3,b=3+parts.length*3,c=0,base=0
    parts.forEach(([name,q],m)=>{
      const s=p.materials[name];if(!s)throw Error('Unspecified stone '+name)
      f.set(s.bakeAlbedo||s.albedo,a);a+=3
      for(let i=0;i<q.p.length;i+=3){f.set([q.p[i],q.p[i+1],q.p[i+2],q.n[i],q.n[i+1],q.n[i+2]],b);b+=6}
      for(let i=0;i<q.i.length;i+=3){k.set([q.i[i]+base,q.i[i+1]+base,q.i[i+2]+base,m],c);c+=4}
      base+=q.p.length/3
    })
    if(f.some(v=>!Number.isFinite(v)))throw Error('Invalid stone in '+id)
    fs.writeFileSync('.work/'+id+'.tri',Buffer.concat([Buffer.from(f.buffer),Buffer.from(k.buffer)]))
    console.log(id,'stone',nv+' corners',nt+' triangles')
  }
  // rooms with leaves in them, and things the air is measured without
  if(id===9)fs.writeFileSync('.work/9.veil',Buffer.from((await import('../src/weird.js')).veil().buffer))
  if(p.hollow)fs.writeFileSync('.work/'+id+'.hollow',p.hollow.map(n=>Object.keys(p.mason.parts).indexOf(n)).join(' '))
  if(p.buried)fs.writeFileSync('.work/'+id+'.buried',Buffer.from(new Float32Array(p.buried.flat()).buffer))
  if(p.dome)fs.writeFileSync('.work/'+id+'.dome',[...p.dome.up,...p.dome.side,...p.dome.down,...p.dome.glow,p.dome.power].join(' '))
  if(id===4){
    const spheres=fs.readFileSync('public/gi/balls.bin')
    if(spheres.byteLength%16)throw new Error('Corrupted sphere array')
    const colors=pigments(spheres.byteLength/16)
    fs.writeFileSync('.work/pit.geom',Buffer.concat([spheres,Buffer.from(colors.buffer)]))
  }
  console.log(id,p.faces.length+' faces',pixels+' texels',p.atlasWidth+'×'+p.atlasHeight,p.grid.join('×')+' probes')
}
