// The measurements of room 06, for Blender and the water map. One source: traumaPlan.js
import {writeFileSync} from 'node:fs'
import * as P from '../src/traumaPlan.js'
const p=P.traumaPlan(),N=165,zs=Array.from({length:N+1},(_,k)=>P.BACK+(P.FRONT-P.BACK)*k/N)
writeFileSync(process.argv[2],JSON.stringify({...Object.fromEntries(Object.entries(P).filter(([,v])=>typeof v!=='function')),zs,lid:zs.map(P.ceiling),
  tones:Object.fromEntries(Object.keys(P.TONES).map(k=>[k,zs.map(z=>P.tone(k,z))])),sun:p.sun,sunRGB:p.sunRGB,sky:p.sky,cloud:p.cloudColor,
  frost:p.materials.frost.emission,neon:p.materials.neon.emission,optic:p.materials.optic.emission,door:[p.doorWidth,p.doorHeight]}))
