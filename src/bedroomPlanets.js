import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {skyMobile} from './kitPlaces.js'
import {picture} from './download.js'
import {random} from './plan.js'
import {rod,spun} from './bedroomMetal.js'

const gold=0xe1b363,oxidised=0x997246,silk=0x988367
const tau=Math.PI*2

export async function maps(){
  const files=['earth_daymap','earth_clouds','jupiter','mars','moon','sun','saturn']
  const maps=Object.fromEntries(await Promise.all(files.map(async k=>{
    const m=new T.Texture(await picture('bedroom/planets/'+k+'.avif'));m.needsUpdate=true
    m.name='Planet lithograph · '+k;m.colorSpace=T.SRGBColorSpace
    m.anisotropy=4;m.wrapS=T.RepeatWrapping
    return [k,m]
  })))
  maps.earth=canvasMap(1024,512,(g,w,h)=>{
    g.drawImage(maps.earth_daymap.image,0,0,w,h)
    g.globalCompositeOperation='screen';g.globalAlpha=.816
    g.drawImage(maps.earth_clouds.image,0,0,w,h)
  })
  maps.earth.name='Blue marble · lithograph'
  maps.earth_clouds.dispose();maps.earth_daymap.dispose()
  return maps
}

// A printed acetate disc held in a routed equatorial slot. Its grain runs
// around the ring. Gaps cut right through the sheet, visible from both sides.
function rings(parent,r){
  const mat=new T.MeshPhysicalMaterial({
    name:'Printed celluloid · B and A rings',side:T.DoubleSide,
    map:canvasMap(8,1024,(g,w,h)=>{
      const rand=random(941)
      for(let y=0;y<h;y++){
        const u=y/h,k=.06*rand()+.016*Math.sin(u*118)+.062*Math.cos(u*29)
        const l=(u<.13?.5+u*2:u<.663?.81+.055*Math.sin(u*10):u<.70?.346:u<.94?.624:.732)+k
        g.fillStyle='rgb('+l*255+','+l*216+','+l*149+')'
        g.fillRect(0,y,w,1)
      }
    }),roughness:.43,clearcoat:.22,clearcoatRoughness:.31
  })
  for(const [a,b] of [[1.15,1.286],[1.306,1.917],[1.961,2.176],[2.196,2.256]]){
    const g=new T.RingGeometry(r*a,r*b,96,1)
    const {position:p,uv}=g.attributes
    for(let j=0;j<p.count;j++)uv.setXY(j,.5,(Math.hypot(p.getX(j),p.getY(j))/r-1.15)/1.106)
    g.rotateX(-Math.PI/2)
    const hoop=new T.Mesh(g,mat)
    hoop.receiveShadow=true;hoop.name='Saturn · cut acetate'
    parent.add(hoop)
  }
}

function sphere(parent,tex,k,r,angle,tilt,spin){
  const colours={neptune:0x6995c7,venus:0xe3af68,uranus:0x89c9cc,mercury:0xa09181,pluto:0xc5ab98}
  const mat=new T.MeshPhysicalMaterial({
    name:'Hand lacquered paper · '+k,
    color:colours[k]??0xfff6e5,roughness:k==='earth'?.405:.511,metalness:0,clearcoat:.32,
    clearcoatRoughness:.266,envMapIntensity:1.19,map:tex[k]??null
  })
  // Slightly sun-bleached ink on warm paper. The paper seam is just wide
  // enough to catch a sidelight at the opening between two hemispheres.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 shellPos;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nshellPos=normalize(position);')
    shader.fragmentShader='varying vec3 shellPos;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float seam=abs(shellPos.y),pixel=max(fwidth(shellPos.y),.0001);
        float crease=1.-smoothstep(.004-pixel,.004+pixel,seam);
        diffuseColor.rgb=(diffuseColor.rgb*1.18+vec3(.009,.007,.005))*(1.-.17*crease);
      `)
  }
  const node=new T.Group()
  parent.add(node);node.rotation.set(angle,0,tilt)
  const globe=new T.Mesh(new T.SphereGeometry(r,r>.079?48:28,r>.079?28:18),mat)
  node.add(globe);globe.name='Painted globe · '+k
  globe.rotation.y=spin;globe.receiveShadow=true
  if(k==='saturn')rings(node,r)
  return globe
}

export function mobile(scene,air,tex){
  const up=new T.Group(),hub=new T.Group()
  up.name='Suspended planets · wire and dowels'
  up.position.set(...skyMobile);up.userData.freelyMoving=true
  scene.add(up);up.add(hub)
  const ceiling=objects(up,'Swivel')
  spun(ceiling,oxidised,[0,0,0],[[0,-.036],[.01,-.036],[.011,-.021],[.033,-.014],[.038,-.011],[.038,-.002],[0,-.002]])
  rod(ceiling,gold,[0,-.035,0],[0,-.237,0],.0031,'brass')
  ceiling.cyl(oxidised,0,-.221,0,.009,.009,.048,'brass')
  ceiling.finish()
  const b=objects(hub,'Bent piano wire')
  hub.position.y=-.245
  b.bulb(gold,[0,0,0],.042,'brass')
  b.cyl(oxidised,0,-.042,0,.015,.012,.031,'brass')
  // Each hanging point lies on one of three bent wire bows. Short swivels
  // prevent the threads from winding up as the assembly yaws in a draft.
  const arms=[
    // [x,y,z] coordinates relative to the swivel below the ceiling rose.
    [[-1.027,-.183,.184],[-.573,-.051,.101],[0,0,0],[.538,-.069,-.093],[1.422,-.243,-.216]],
    [[-.497,-.241,-.595],[-.248,-.11,-.272],[0,-.024,0],[1.187,-.207,.384],[1.388,-.311,.496]],
    [[-.212,-.187,.491],[0,-.041,0],[.942,-.143,-.492],[1.245,-.243,-.613]]
  ]
  for(const [i,row] of arms.entries())b.wire(i===0?gold:0xe3be72,row,i===0?.0051:.0037,'brass',52)
  const worlds=[
    // bow, station, overall drop from hub to centre, name, radius, x tilt, z tilt, initial spin
    [0,0,.533,'jupiter',.182,-.092,-.163,1.27,'木星。爸爸先把這一顆掛上去，整根銅線都歪了。'],
    [0,1,.562,'mercury',.045,.124,.277,.672,'水星。用掉媽媽最後一顆木珠了。'],
    [0,3,.436,'saturn',.136,.077,.32,3.52,'土星環是從爸爸的透明投影片剪下來的。'],
    [0,4, .523,'neptune',.073,.32,.183,2.34,'海王星。藍漆快乾了。'],
    [1,0,.505,'venus',.079,-.214,-.32,2.36,'金星。晚飯前就能看到。'],
    [1,3,.817,'earth',.091,.064,.409,2.93,'地球。在這裡，連我們家的湖都找不到。'],
    [1,4,.454,'pluto',.031,.27,.22,1.62,'冥王星。第九顆差點忘了掛。'],
    [2,0,.455,'sun',.072,.03,-.058,2.553,'太陽。用的是那罐剩下的機翼黃。'],
    [2,2,.712,'mars',.074,.163,.29,2.13,'火星。這裡有沒有能讓飛機起飛的地方？'],
    [2,3,.436,'uranus',.063,.4,1.63,4.47,'天王星。這顆是躺著轉的。']
  ]
  const strings=[]
  for(const [i,[k,j,drop,key,r,rx,rz,spin]] of worlds.entries()){
    const hook=arms[k][j],shaft=new T.Group()
    hub.add(shaft);shaft.position.set(...hook)
    shaft.name='Crimp · '+key
    const d=drop+hook[1]
    b.bulb(oxidised,hook,.008,'brass')
    const w=objects(shaft,'Silk and ferrule')
    rod(w,silk,[0,0,0],[0,-d+r+.007,0],.00116,'brass',6)
    w.bulb(gold,[0,-d+r+.008,0],.006,'brass')
    w.cyl(oxidised,0,-d+r+.003,0,.005,.011,.009,'brass')
    w.finish()
    const axis=new T.Group()
    axis.position.y=-d;shaft.add(axis)
    const globe=sphere(axis,tex,key,r,rx,rz,spin)
    axis.traverse(o=>{o.userData.controlIndex=i})
    strings.push({shaft,globe,spin,d,r:r+.004,wide:key==='saturn'?r*2.26:r,at:new T.Vector3(),was:new T.Vector3(),omega:Math.sqrt(9.81/d),x:0,z:0,u:0,v:0})
  }
  b.finish()
  up.traverse(o=>{o.castShadow=false})
  let turn=0,velocity=0
  function tick(t){
    const {step:dt,breeze=1,weight=1}=air.state
    if(!dt||air.reduced)return
    const phase=t+skyMobile[2]*.341
    const cross=.73*Math.sin(phase*1.186+.68)+.54*Math.cos(phase*.697-.42)
    const draft=(.43+.38*cross)*breeze
    velocity+=(draft*.088-.465*turn-.427*velocity)*dt
    turn=T.MathUtils.clamp(turn+velocity*dt,-.227,.422);hub.rotation.y=turn-.118
    for(const [i,a] of strings.entries()){
      const pressure=(draft+.145*Math.cos(t*3.67+i))*breeze
      const k=a.omega*a.omega*weight,rub=.12+.88*weight
      a.u+=(.32*pressure*rub-.34*velocity-1.36*rub*a.u-k*a.x)*dt
      a.v+=(.48*pressure*rub+.21*velocity-1.42*rub*a.v-k*a.z)*dt
      a.x+=dt*a.u;a.z+=dt*a.v
      // without a weight there is nothing to hold a thread straight
      for(const [q,w] of [['x','u'],['z','v']])if(Math.abs(a[q])>1.15){a[q]=Math.sign(a[q])*1.15;a[w]*=-.45}
      a.shaft.rotation.set(a.x,0,-a.z)
      a.globe.rotation.y=a.spin+.21*Math.sin(phase*.963+i)*breeze-turn
    }
  }
  // they knock against one another, and against what comes by
  const D=new T.Vector3(),blow=(a,x,z)=>{const c=Math.cos(hub.rotation.y),s=Math.sin(hub.rotation.y);a.v-=(x*c-z*s)/a.d;a.u-=(x*s+z*c)/a.d}
  function meet(dt,dist){
    up.updateMatrixWorld();for(const a of strings){a.was.copy(a.at);a.globe.getWorldPosition(a.at);if(dist&&dist(a.at.x,a.at.y,a.at.z)<Math.min(.115,a.r+.02)){a.u*=-.5;a.v*=-.5;a.x*=.985;a.z*=.985}}
    for(let i=0;i<strings.length;i++)for(let j=i+1;j<strings.length;j++){const a=strings[i],b=strings[j];D.copy(b.at).sub(a.at);const l=D.length(),R=Math.max(a.wide+b.r,b.wide+a.r)+.012;if(l>R||l<.001)continue;const k=(R-l)*9*dt+.02;D.divideScalar(l);blow(a,-D.x*k,-D.z*k);blow(b,D.x*k,D.z*k)}
  }
  return {root:up,meet,solids:()=>strings.map(a=>({p:a.at,r:a.wide+.01,v:null,hit:(n,J)=>blow(a,-n.x*J*3,-n.z*J*3)})),maxRange:3.68,sweep:.74,tick,
    press(i=0){
      const a=strings[i]||strings[0]
      velocity=.137;a.u=.29;a.v=-.362
      return {tone:'page',message:worlds[i]?.[8]??'爸爸幫我把太陽系掛了起來。'}
    }}
}
