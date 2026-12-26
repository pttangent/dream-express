import {breath} from './turns.js'
import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {columbia} from './bedroomOrbiter.js'
import {landscape,seismometer} from './bedroomDiorama.js'
import {saturn} from './bedroomSaturn.js'
import {viking} from './bedroomViking.js'
import {eagle} from './bedroomEagle.js'
import {surfaceCrew} from './bedroomEVA.js'
import {rod} from './bedroomMetal.js'
import {local,moonTray,marsCart,moonRocket,shuttleKit} from './kitPlaces.js'

const cream=0xe9dec1,red=0xb03923,steel=0x868989,ink=0x272826,walnut=0x753e22,brass=0xc5a26a
const zFace=[Math.PI/2,0,0]
const frame=(b,q,fn)=>b.at(q.slice(0,3),q[3],1,fn)

export function flagMap(){
  return canvasMap(512,300,g=>{
    g.fillStyle='#e3dbbd';g.fillRect(0,0,512,300)
    g.fillStyle='#a52e23';for(let i=0;i<13;i+=2)g.fillRect(0,i*300/13,512,300/13)
    g.fillStyle='#273e5d';g.fillRect(0,0,210,7*300/13)
    g.fillStyle='#e9e2cf'
    for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++){
      const x=19+34*j+17*(i%2),y=13+i*16.8
      g.beginPath()
      for(let k=0;k<10;k++){
        const r=k%2?3:7,a=k*Math.PI/5
        g.lineTo(x+r*Math.sin(a),y-r*Math.cos(a))
      }
      g.closePath();g.fill()
    }
  })
}
function landingFlag(b,pos){
  b.at(pos,-.295,1,()=>{
    rod(b,0xe8e3d4,[0,-.003,0],[0,.153,0],.0016,'steel')
    rod(b,0xcdbf9a,[0,.151,0],[.087,.151,0],.0012,'steel')
    const g=new T.PlaneGeometry(.083,.049,34,18),p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const u=g.attributes.uv.getX(j),v=g.attributes.uv.getY(j)
      p.setXYZ(j,.002+u*.083,.101+v*.049-.0027*u*(1-v),u*(1-v)*(.0082*Math.sin(13*u-3*v)+.0041*Math.cos(34*u+2*v)))
    }
    g.computeVertexNormals()
    const o=b.add(g,new T.MeshStandardMaterial({name:'Cotton flag',map:flagMap(),side:T.DoubleSide,roughness:.823}))
    o.name='Sea of Tranquility · wire-supported flag'
    o.castShadow=o.receiveShadow=true
  })
}

// A few spoonfuls of tinted plaster, left relatively flat at the footpads.
// Craters are raised-rim bowls. The two sets of footprints lead to the flag.
function sandTable(b,mars){
  const w=mars?.728:1.018,d=mars?.468:.534
  b.box(walnut,0,.021,0,w,.042,d,.007,'wood')
  b.box(0x372b20,0,.044,0,w-.009,.007,d-.009,.003,'wood')
  for(const s of [-1,1]){
    b.box(0xa56739,s*(w/2-.007),.051,0,.014,.031,d-.004,.003,'wood')
    b.box(0x875333,0,.051,s*(d/2-.007),w-.027,.031,.014,.002,'wood')
  }
  landscape(b,mars,w,d)
  if(mars)return
  surfaceCrew(b,flagMap)
  landingFlag(b,[.285,.063,.023])
  // Early Apollo Scientific Experiments Package, canted reflector panel.
  b.at([-.341,.062,-.05],.531,.525,()=>{
    b.box(steel,0,.003,0,.046,.006,.033,.001,'steel')
    b.at([0,.016,.002],[-.451,0,0],1,()=>{
      b.box(cream,0,0,0,.043,.005,.032,.001)
      for(let j=0;j<10;j++)for(let i=0;i<10;i++)b.cyl(0x425166,(j-4.5)*.00388,.003,(i-4.5)*.00298,.00131,.00131,.001,'chrome',undefined,8)
    })
    for(const x of [-.014,.014])rod(b,steel,[x,0,0],[x,.022,-.012],.0017,'steel')
  })
  seismometer(b)
}

// Folded steel trolley. The lower shelves carry jars and an unfinished
// science fair model so the high shelf remains open for Viking's long arm.
function trolley(b){
  const teal=0x617a75
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*.371,z=sz*.216
    rod(b,steel,[x,-.67,z],[x,-.033,z],.012,'chrome')
    b.cyl(ink,x,-.68,z,.042,.042,.026,'rubber',zFace)
    b.cyl(steel,x,-.68,z,.024,.024,.028,'steel',zFace)
    b.box(teal,x,-.644,z,.03,.074,.037,.003,'enamel')
  }
  for(const y of [-.567,-.378,0]){
    b.box(teal,0,y-.015,0,.829,.03,.532,.007,'enamel')
    b.box(0x655d4d,0,y-.041,0,.784,.025,.501,.004,'wood')
    for(const s of [-1,1]){
      b.box(teal,0,y,s*.263,.819,.033,.007,.003,'enamel')
      b.box(teal,s*.409,y,0,.012,.034,.51,.003,'enamel')
    }
  }
  b.wire(steel,[[-.393,-.051,-.197],[-.431,.066,-.197],[-.452,.087,-.157],
    [-.452,.087,.157],[-.431,.066,.197],[-.393,-.051,.197]],.009,'chrome')
  for(let j=0;j<6;j++){
    const x=-.319+(j%3)*.064,z=-.074+Math.floor(j/3)*.076
    b.cyl(0x292720,x,-.329,z,.027,.027,.084,'polish')
    b.cyl([cream,0x385059,0xcb6951][j%3],x,-.334,z,.0274,.0274,.058,'paper')
    b.cyl(j%2?0x975038:0xaa8b53,x,-.281,z,.028,.028,.019,'steel')
  }
  for(let k=0;k<4;k++)b.at([.12,-.567+.031*k,.013],[-.027,.082*k-.158,0],1,()=>{
    b.box(0xcbba91,0,.015,0,.302,.028,.204,.002,'paper')
    b.box([ink,red,teal,ink][k],0,.015,.102,.3,.031,.006,.002,'paper')
    b.box(cream,0,.015,.106,.192,.019,.002,0,'paper')
  })
}

function serviceTower(b){
  // Painted balsa lattice, umbilical arms and etched railings. All dimensions
  // correspond to a 1:72 classroom kit, including its heavy plinth.
  b.box(0x4f3022,0,-.119,0,.908,.198,.581,.014,'wood')
  b.box(0x87502a,0,-.213,0,.94,.014,.598,.005,'wood')
  b.box(0x815033,0,-.027,0,.955,.054,.636,.007,'wood')
  for(const x of [-.216,.216]){
    b.box(0x694633,x,-.128,.299,.42,.15,.02,.004,'wood')
    b.box(brass,x,-.118,.312,.117,.042,.006,.002,'brass')
    b.box(cream,x,-.118,.316,.096,.023,.005,0,'paper')
    b.wire(0x925932,[[x-.051,-.111,.316],[x-.042,-.128,.331],[x+.042,-.128,.331],[x+.051,-.111,.316]],.0045,'brass',12)
  }
  b.box(0x514741,0,.041,0,.783,.082,.498,.009,'steel')
  for(let k=0;k<9;k++)b.box(ink,(k-4)*.079,.039,.25,.054,.046,.003,0,'rubber')
  for(const x of [-.22,.254])for(const z of [-.126,.154]){
    b.cyl(0x393a36,x,.089,z,.043,.043,.018,'steel')
  }
  b.cyl(0x656368,-.126,.1,.045,.116,.111,.036,'steel',undefined,40)
  // The little launch platform has an amber service light and a rail
  // around the open flame trench. Its conduits wrap behind the tower.
  for(let k=0;k<9;k++){
    const x=(k-4)*.079
    b.box(0x46474a,x,.039,.253,.045,.037,.003,0,'steel')
    b.box(k%3===0?0xffcb6b:0x392e21,x,.054,.255,.024,.006,.003,.0006,k%3===0?'lit':'paint')
    for(let i=-1;i<=1;i++)b.box(0x24231f,x,.034+i*.007,.255,.03,.002,.001,0,'rubber')
  }
  for(const s of [-1,1]){
    for(const k of [-1,1])rod(b,0xbb8b48,[s*.368,.082,k*.211],[s*.368,.112,k*.211],.0023,'paint',7)
    rod(b,0xdcaa53,[s*.368,.112,-.211],[s*.368,.112,.211],.0017,'paint',7)
    for(const v of [-1,1]){
      const x=-.126+s*.075,z=.045+v*.068
      b.box(0xa23d24,x,.13,z,.024,.052,.029,.002,'paint')
      rod(b,cream,[x,.155,z],[x-s*.024,.161,z-v*.021],.006,'paint',8)
    }
    b.wire(0x4f4542,[[s*.303,.082,-.126],[s*.303,.099,-.155],[s*.248,.106,-.192],[.201,.112,-.192]],.004,'rubber',26,6)
  }
  const red=0xb34529,rust=0x7a3225
  b.at([.169,.082,-.089],0,1,()=>{
    const w=.088,h=.129
    b.box(0x65291c,0,h*5.5,0,.056,11*h,.064,.001,'paint')
    for(const s of [-1,1]){
      for(const z of [-w,w])b.box(red,s*w,h*5.5,z,.012,h*11,.012,0,'enamel')
      for(let k=0;k<11;k++){
        const y=k*h+.009
        rod(b,red,[s*w,y,-w],[s*w,y+h-.011,w],.0032,'paint',7)
        rod(b,rust,[s*w,y,w],[s*w,y+h-.011,-w],.0027,'paint',7)
        rod(b,red,[-w,y,s*w],[w,y+h-.011,s*w],.0037,'paint',7)
        rod(b,rust,[w,y,s*w],[-w,y+h-.011,s*w],.0032,'paint',7)
      }
      rod(b,0xcd9b72,[.059,0,s*.056],[.059,1.42,s*.056],.008,'steel')
    }
    for(let k=0;k<=11;k++){
      const y=k*h+.006
      b.box(red,0,y,0,.201,.01,.202,0,'paint')
      if(k===11||k%3===0){
        for(const z of [-.096,.097])rod(b,cream,[-.096,y+.022,z],[.096,y+.022,z],.0016,'paint',6)
        for(const x of [-.096,.096])for(const z of [-.097,.097])rod(b,cream,[x,y,z],[x,y+.022,z],.0015,'paint',6)
      }
    }
    for(const y of [.319,.637,.859,1.038,1.188,1.332,1.385]){
      const x=y>1.30?-.238:y>1.?-.211:-.192
      const skin=y>1.31?.027:y>1.03?.046:.07
      b.wire(0xb9b7aa,[[x-.007,y,.138],[x-.019,y-.007,.132],[-.296+skin+.004,y-.006,.134],[-.296+skin,y,.134]],.0035,'rubber',15,7)
      rod(b,red,[-.086,y,.071],[x,y,.132],.007,'enamel',7)
      rod(b,red,[-.086,y+.045,.071],[x,y,.132],.0042,'enamel',7)
      b.box(cream,x,y,.132,.024,.026,.033,.002)
    }
    for(const s of [-1,1]){
      // Vertical feed pipes, diverging at the swing-arm platforms.
      rod(b,0xc4b497,[.031*s,.006,.103],[.031*s,1.421,.103],.0043,'aluminium',10)
      for(let k=0;k<11;k++){
        const y=.012+k*h
        b.box(rust,.031*s,y,.104,.015,.008,.012,.0008,'enamel')
        if(k%2===0&&s<0)b.box(0xffdf9c,-.056,y+.01,.094,.026,.007,.006,.001,'lit')
      }
    }
    for(let k=0;k<11;k++){
      const y=.016+k*h
      b.box(0xa09d92,.051,y+.043,-.046,.028,.086,.033,.002,'steel')
      for(const x of [-.081,-.067])rod(b,cream,[x,y,.096],[x,y+.107,.096],.0013,'paint',6)
      for(let j=0;j<9;j++)rod(b,cream,[-.081,y+.012*j,.096],[-.067,y+.012*j,.096],.001,'paint',6)
    }
    rod(b,cream,[0,1.425,0],[0,1.543,0],.009,'paint',10,.0055)
    rod(b,red,[-.211,1.491,0],[.125,1.491,0],.009,'paint',8)
    rod(b,red,[-.2,1.491,0],[0,1.531,0],.003,'paint')
    rod(b,red,[.125,1.491,0],[0,1.531,0],.003,'paint')
    b.box(red,.102,1.468,0,.047,.036,.038,.003)
  })
}

function kitStand(b){
  b.box(walnut,0,.019,0,.375,.038,.303,.005,'wood')
  b.box(0x9a8052,0,.041,0,.352,.008,.272,.0015,'brass')
  b.box(0x3e3832,0,.052,0,.314,.015,.242,.002,'paint')
  for(const x of [-.072,.072]){
    b.cyl(0xa9977d,x,.069,-.031,.025,.028,.021,'steel')
    b.cyl(ink,x,.080,-.031,.021,.02,.004,'paint')
  }
}
export async function missions(scene){
  const b=objects(scene,'Basement workshop')
  frame(b,moonTray,()=>sandTable(b,false))
  await breath()
  frame(b,marsCart,()=>{trolley(b);sandTable(b,true)})
  await breath()
  frame(b,moonRocket,()=>serviceTower(b))
  await breath()
  frame(b,shuttleKit,()=>kitStand(b))
  await breath()
  b.finish()
  const out={}
  for(const [name,base,x,y,z,roll] of [['Eagle',moonTray,-.042,.062,0,.125],['Viking',marsCart,-.022,.062,-.024,.241],['SaturnV',moonRocket,-.126,.118,.045,.218],['Columbia',shuttleKit,0,.082,.007,0]]){
    await breath()
    const root=({Eagle:eagle,Viking:viking,SaturnV:saturn,Columbia:columbia})[name]();root.position.set(...local(base,x,y,z));root.rotation.y=base[3]+roll;scene.add(root);out[name]=root}
  return out
}
