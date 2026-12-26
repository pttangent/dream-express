import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {FURNITURE,WIDTH} from './webcorePlan.js'
import {AT} from './webcorePixel.js'
import {goods} from './webcoreGoods.js'

// What one could buy in the year 2000 and see into: translucent blue shells, chrome rims, no maker's name.
// Modelled in blender/webcore_y2k.py; heights here are the heights they have in life.
const NAMES=['phone','dog','head','shirt','jeans','violet','ivy-hang','ivy-wall']
const SHELL=new Set(['dog']),SOFT=new Set(['shirt','jeans','violet','ivy-hang','ivy-wall'])
export async function y2k(){
  const see=goods(),base=import.meta.env.BASE_URL,draco=new DRACOLoader().setDecoderPath(base+'draco/'),gltf=new GLTFLoader().setDRACOLoader(draco),all={}
  await Promise.all(NAMES.map(async n=>{const f=await gltf.loadAsync(base+'webcore/y2k/'+n+'.glb');all[n]=f.scene;f.scene.name=n;f.scene.traverse(m=>{if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;m.name=n;finish(m.material,n)})}));draco.dispose()
  return {see:await see,all,take(n){const q=all[n];if(!q)throw Error('No '+n);return q},geometry(n){let g;all[n].updateMatrixWorld(true);all[n].traverse(m=>{if(m.isMesh&&!g){g=m.geometry.clone().applyMatrix4(m.matrixWorld)}});return g},material(n){let k;all[n].traverse(m=>{if(m.isMesh)k??=m.material});return k}}
}
function finish(m,n){
  for(const k of ['map','normalMap','roughnessMap'])if(m[k])m[k].anisotropy=8
  m.metalness=n==='dog'?.75:n==='phone'?1:0
  if(n==='shirt')m.color.setScalar(1.3);if(SOFT.has(n)){m.side=T.DoubleSide;m.roughness=1;m.metalness=0}
  const least=SHELL.has(n)?.13:n==='phone'?.24:.5
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n roughnessFactor=max(roughnessFactor,${least.toFixed(2)});`)
    // light goes some way into coloured plastic and comes out again as colour; cloth and petals let a little through too
    if(SHELL.has(n))s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 b=diffuseColor.rgb;float k=smoothstep(.02,.35,b.b-b.r*1.15),e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=b*k*(.10+.16*e*e)+b*k*(reflectedLight.indirectDiffuse/max(b,vec3(.05)))*.55;}\n#include <opaque_fragment>`)
    if(SOFT.has(n))s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse*.30;\n#include <opaque_fragment>')}
  m.customProgramCacheKey=()=>'y2k '+[SHELL.has(n),SOFT.has(n),least]
}
// from the desk's own axes (it faces the room) into the carriage
const Y=.74,on=(lx,y,lz)=>[FURNITURE.desk[0]-lz,y,FURNITURE.desk[1]+lx],FACE=-Math.PI/2
export const COMPUTER={at:on(-.05,Y,-.075),yaw:FACE+.14},PHONE={at:on(.500,Y+.001,-.034),yaw:FACE+.10,pitch:-.38}
// a point on a thing, in the carriage
const of=({at,yaw,pitch=0},x,y,z)=>new T.Vector3(x,y,z).applyEuler(new T.Euler(pitch,yaw,0,'YXZ')).add(new T.Vector3(...at)).toArray()
export const SCREENS=[
  {page:'game-mines',at:of(COMPUTER,0,.236,.1655),yaw:COMPUTER.yaw,w:.262,h:.203,flush:true,bulge:.016},
  {page:'game-snake',at:of(PHONE,0,.0701,.0062),yaw:PHONE.yaw,pitch:PHONE.pitch,w:.0264,h:.0306,flush:true}]
// three more on the right wall, each in its window: [page, z, height, width]. The cards hang between the window and the first poster, where one sees them on the first step out of her room
export const GAMES=[['g-cards',2.44,1.52,.80],['g-pinball',-4.10,1.62,.82],['g-mines',-7.40,1.56,.86]].map(([page,z,y,w])=>({page,wall:WIDTH/2,at:[WIDTH/2-.115,y,z],yaw:-Math.PI/2,w,h:w*AT[page][3]/AT[page][2]}))
const HAND=[-1.77,.6114,6.30]
const desk=FURNITURE.desk[4],dresser=FURNITURE.dresser[4],rug=.034
export const SPREAD=[
  ['gamepad',2.43,desk,2.63,-1.48],
  ['floppy0',2.34,desk,3.42,-1.52],['floppy1',2.465,desk,3.43,-1.64],['floppy2',2.59,desk,3.415,-1.45],
  ['handheld',-1.03,rug,5.65,1.30],['cartridge',-.89,rug,5.54,1.78],['egg',-1.09,rug,5.88,1.05],
  ['player',-.82,rug,6.04,1.84],['tape',-.62,rug,5.96,1.22],
  ['camera',2.36,dresser,7.29,-1.36],['card',2.32,dresser,7.55,-1.78]
]
export function place(scene,set){
  {const o=set.take('phone'),q=PHONE;o.position.set(...q.at);o.rotation.set(q.pitch||0,q.yaw,0,'YXZ');scene.add(o)}
  const put=(n,p,yaw,ground,lit)=>{const o=set.see.make(n,ground,lit);o.position.set(...p);o.rotation.set(0,yaw,0,'YXZ');scene.add(o);return o}
  put('computer',COMPUTER.at,COMPUTER.yaw,Y,true)
  // the telephone by the bed is off the hook: one half on the night table, the other on the pillow
  const [x,z,,,h]=FURNITURE.night;put('phone-base',[x+.08,h,z],Math.PI/2+.2,h);put('phone-hand',HAND,.5,undefined)
}
