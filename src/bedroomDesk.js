import {crumple} from './toys.js'
import * as T from 'three'
import {objects} from './objects.js'
import {mousePos} from './bedroomPlan.js'
import {random} from './plan.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const steel=0xaaa28c,wood=0x975b30,brass=0xbd9254,rubber=0x27231f,cream=0xe7d8b7,lacquer=0x314b40
function rod(b,c,a,d,r,finish='steel',n=12){
  const x=new T.Vector3(...a),y=new T.Vector3(...d),delta=y.clone().sub(x)
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize())
  b.solid(new T.CylinderGeometry(r,r,delta.length(),n),c,x.lerp(y,.5).toArray(),new T.Euler().setFromQuaternion(q),finish)
}
function chair(b){
  // Lifting one leg of the bent ply back exposes the small fixing rivets.
  b.at([1.296,.022,-2.136],1.918,1,()=>{
    for(const s of [-1,1]){
      for(const a of [-1,1]){
        const toe=[s*.207,.012,.219*a]
        rod(b,steel,toe,[s*.173,.436,a*.157],.011,'chrome')
        b.cyl(rubber,toe[0],.013,toe[2],.015,.016,.024,'vinyl',undefined,12)
        b.bulb(steel,[s*.173,.397,.159*a],.014,'steel')
      }
      b.wire(steel,[[s*.174,.409,.165],[s*.174,.399,.024],[s*.174,.401,-.138],[s*.174,.425,-.184],[s*.174,.491,-.201],[s*.174,.815,-.245]],.011,'chrome',23)
      b.bulb(steel,[s*.174,.817,-.245],.011,'chrome')
      for(const y of [.701,.812]){
        b.cyl(0xb8a077,s*.173,y,-.202,.009,.009,.05,'steel',[Math.PI/2,0,0])
        b.bulb(0xb89561,[s*.173,y,-.174],[.009,.009,.004],'steel')
      }
    }
    for(const z of [-.128,.168])rod(b,steel,[-.18,.389,z],[.18,.389,z],.011,'chrome')
    const seat=new RoundedBoxGeometry(.43,.027,.415,4,.013)
    const back=new RoundedBoxGeometry(.445,.189,.029,4,.014)
    for(const g of [seat,back]){
      const P=g.attributes.position
      for(let i=0;i<P.count;i++){
        const x=P.getX(i)
        if(g===back)P.setZ(i,P.getZ(i)+x*x*.741-P.getY(i)*.116)
        else P.setY(i,P.getY(i)+x*x*.273+P.getZ(i)*.029)
      }
      g.computeVertexNormals()
    }
    b.solid(seat,wood,[0,.424,.012],[0,0,0],'polish')
    b.solid(back,0xa76739,[0,.753,-.223],[0,0,0],'polish')
  })
}
function stationery(b){
  const rng=random(434)
  b.at([1.875,.768,-1.867],-.764,1,()=>{
    b.cyl(0x346078,0,.064,0,.053,.047,.126,'polish')
    b.cyl(0x283443,0,.128,0,.048,.048,.002,'paint')
    b.solid(new T.TorusGeometry(.052,.0027,6,28),cream,[0,.129,0],[Math.PI*.5,0,0],'polish')
    b.solid(new T.TorusGeometry(.036,.007,9,22),0x3b7894,[.054,.064,0],[0,0,0],'polish')
    for(let j=0;j<15;j++){
      const a=j*2.4,s=.035+rng()*.051
      const x=Math.cos(a)*s,z=Math.sin(a)*s,h=.158+rng()*.097
      const c=[0xe8b342,0xcb572b,0xb63421,0xe5c86b,0x184467,0x719673,0x2e2922][j%7]
      rod(b,c,[0,.065,0],[x,h,z],.0046,'paint',6)
      rod(b,0xd6ad6d,[x,h,z],[x*1.086,h+.012,z*1.086],.0031,'paint',6)
      b.bulb(0x302821,[x*1.086,h+.013,z*1.086],.0024,'paint')
    }
    for(let j=0;j<6;j++){
      const a=j*1.047
      b.box(cream,Math.cos(a)*.05,.065,Math.sin(a)*.05,.007,.023,.006,0,'paint',[0,-a,.32])
    }
  })
  // Crumpled engineering paper left beside the drawer.
  for(let i=0;i<4;i++){
    crumple(b,.050,611+i*37,0xe6dcc6,[[1.474,.062,-1.149],[1.648,.060,-1.263],[1.945,.803,-1.428],[1.518,.061,-1.022]][i],[i*.52,.712*i,0])
  }
}
function technology(b){
  // Mechanical two-button mouse and the arc of its tether.
  b.at(mousePos.slice(0,3),mousePos[3],1,()=>{
    b.box(0x28465a,0,.002,0,.184,.004,.19,.002,'fabric')
    b.bulb(0x807a66,[0,.01,0],[.034,.009,.054],'paint')
    b.bulb(0xd0c2ac,[0,.018,.006],[.035,.019,.051],'paint')
    for(const s of [-1,1])b.box(cream,.015*s,.03,-.022,.027,.011,.046,.005,'paint',[.169,0,0])
  })
  const disks=[[2.227,-1.958,.029,0x22324a],[2.232,-1.955,-.261,0x3a4541],[1.836,-3.12,.18,0x345077]]
  for(const [i,[x,z,a,c]] of disks.entries()){
    b.at([x,.768+(i===1?.005:0),z],a,1,()=>{
      b.box(c,0,.003,0,.092,.004,.093,.0015)
      b.box(steel,.003,.005,-.034,.041,.001,.025,.0003,'steel')
      b.box(cream,0,.005,.017,.075,.001,.048,.0004,'fabric')
      b.box(0xb83924,0,.0056,.028,.072,.0004,.006)
      for(let j=0;j<4;j++)b.box(0x5d604f,0,.0056,.006+.004*j,.05,.0006,.001)
    })
  }
  for(const [a,x,z] of [[-.183,1.81,-1.72],[1.362,1.775,-1.577],[1.251,1.818,-1.574]]){
    b.at([x,.7787,z],a,1,()=>{
      rod(b,0xe3a637,[-.089,0,0],[.075,0,0],.0041,'paint',6)
      rod(b,0xdfb896,[.075,0,0],[.088,0,0],.003,'paint',6)
      rod(b,0xe68b7f,[-.094,0,0],[-.086,0,0],.0041,'vinyl',6)
    })
  }
}
function kit(b){
  // Unfinished snap-together two-stage moon rocket. The painted nose cone
  // and three loose fins lie next to the remaining sprue on the plans.
  b.at([1.984,.7766,-1.558],-1.37,1,()=>{
    b.cyl(ivory,0,.021,0,.022,.022,.226,'paint',[0,0,Math.PI/2],20)
    for(const [x,c] of [[-.085,wine],[-.058,navy],[.076,wine],[.092,wine]])b.cyl(c,x,.021,0,.0222,.0222,.009,'paint',[0,0,Math.PI/2],20)
    b.cyl(steel,.111,.021,0,.016,.02,.022,'steel',[0,0,Math.PI/2])
    b.cyl(wine,-.073,.017,.061,.017,.001,.053,'polish',[0,0,-Math.PI/2])
    for(const x of [-.033,.003,.038])b.box(0x434f5c,x,.003,.062,.021,.004,.041,0,'paint',[0,.17,0])
    for(const [x,z] of [[-.064,-.069],[.019,-.069],[.074,-.069]])b.box(ivory,x,.002,z,.031,.004,.016)
    for(const s of [-1,1])rod(b,ivory,[-.106,.003,-.071+s*.023],[.1,.003,-.071+s*.023],.0016,'paint',6)
    for(const x of [-.106,.1,-.064,.019,.074])rod(b,ivory,[x,.003,-.095],[x,.003,-.047],.0016,'paint',6)
  })
  b.at([2.112,.765,-1.442],0,1,()=>{
    b.cyl(0xe4d8bd,0,.039,0,.025,.026,.078,'paint')
    b.cyl(0xe09227,0,.094,0,.005,.017,.046,'polish')
    b.cyl(wine,0,.043,0,.0255,.0255,.033,'paint')
  })
}
const ivory=0xf3e2c6,wine=0xa62721,navy=0x274663
export function homework(scene){
  const b=objects(scene,'School desk · a rocket in progress')
  chair(b);stationery(b);technology(b);kit(b)
  b.finish()
}
