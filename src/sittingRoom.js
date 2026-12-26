import * as T from 'three'
import {objects} from './objects.js'
import {receiver} from './receivers.js'

const pendants=[2.45,-.285,-3.02,-5.755,-8.49,-11.225,-13.96]
const tx=1.27,tz=.25,yaw=-.49
export function sittingPlan(p){
  p.material('lampFrost',0xe1edf2,'plain',.26,0,[4.96,6.48,7.48])
  p.material('railOak',0x9e8360,'wood',.48)
  p.material('bakelite',0xcebd9e,'paint',.5)
  p.material('ironOxide',0x41382e,'steel',.36,.38)
  p.material('duck',0xd7d1aa,'paint',.51)
  p.material('hot',0xffefaf,'plain',.35,0,[6.95,3.78,1.19])
  for(let z of pendants){
    p.trim('lampFrost',[0,p.height-.115,z],[.365,.12,.365],{proxy:true})
    p.trim('sash',[0,p.height-.03,z],[.228,.059,.228])
  }
  const before=p.faces.length
  p.trim('bakelite',[0,.316,0],[1.114,.627,.732],{proxy:true})
  for(const f of p.faces.slice(before))for(const q of f.p){
    const [x,y,z]=q
    q[0]=tx+x*Math.cos(yaw)+z*Math.sin(yaw)
    q[2]=tz-x*Math.sin(yaw)+z*Math.cos(yaw)
  }
  receiver(p,tx,.647,tz,yaw,1.06,'blue',true)
  p.obstacles.push([.645,tz-.51,1.924,tz+.567],[.79,-6.56,2,-3.95])
  // The open partition leading to the old play area.
  for(let side of [-1,1]){
    const x=side*1.893
    p.box('sash',[x,1.571,-2.913],[.84,3.142,.397],{solid:true,charts:'XxZz'})
    p.trim('railOak',[x,.097,-2.913],[.91,.194,.449])
    p.trim('duck',[x,2.793,-2.913],[.962,.11,.522])
    p.trim('railOak',[x,2.861,-2.913],[1,.036,.56])
    for(let z of [-1.56,-8.32,-12.39]){
      p.trim('brass',[side*2.239,2.213,z],[.112,.289,.186])
      p.trim('hot',[side*2.142,2.237,z],[.135,.177,.123],{proxy:true})
    }
  }
  p.box('sash',[0,3.012,-2.913],[3.364,.33,.392],{charts:'Zyz'})
  p.trim('duck',[0,2.838,-2.913],[3.349,.049,.421])
}
export function sittingRoom(scene,p){
  const b=objects(scene,'Home video'),{at,box,cyl,wire,bulb,solid}=b
  const brass=0x8c7043,cream=0xc9b58d,black=0x222423
  const frost=new T.MeshStandardMaterial({emissive:new T.Color(3.55,5.58,7.14),color:0xb6dce8,roughness:.27})
  const amber=new T.MeshStandardMaterial({emissive:new T.Color(5.31,2.46,.73),color:0xffcd66,roughness:.31})
  const g=new T.SphereGeometry(1,28,16)
  for(let z of pendants){
    const y=p.height
    cyl(brass,0,y-.049,z,.205,.243,.081,'steel')
    cyl(0x49413b,0,y-.087,z,.249,.248,.022,'polish')
    cyl(0xb29e71,0,y-.11,z,.228,.213,.034,'steel')
    const m=new T.Mesh(g,frost)
    m.scale.set(.208,.115,.208);m.position.set(0,y-.101,z);scene.add(m)
  }
  for(let s of [-1,1]){
    for(let z of [-1.56,-8.32,-12.39]){
      const m=new T.Mesh(g,amber)
      m.position.set(2.124*s,2.233,z);m.scale.set(.073,.123,.073);scene.add(m)
      for(let j of [-1,1]){
        cyl(brass,s*2.124,2.239+.119*j,z,.054,.054,.035,'steel')
        wire(brass,[[s*2.182,2.119,z+j*.039],[s*2.068,2.13,z+j*.074],[s*2.032,2.226,z+j*.085],[s*2.071,2.31,z+j*.069],[s*2.115,2.357,z+j*.038]],.006,'steel',24)
      }
    }
  }
  at([tx,0,tz],yaw,1,()=>{
    box(0x443d31,0,.029,0,1.014,.058,.639,.007)
    box(cream,0,.225,0,1.07,.366,.72,.009)
    box(0x554e40,0,.45,-.04,1.04,.313,.586)
    for(let s of [-1,1]){
      box(cream,s*.511,.515,0,.051,.184,.713,.008)
      box(0xc4ab84,s*.424,.51,0,.114,.178,.719,.006)
      box(0xb39a76,s*.264,.235,.362,.519,.316,.04,.008)
      box(0x6b5639,s*.066,.282,.394,.017,.083,.026,.006,'steel')
    }
    box(0xcdbd9b,0,.611,0,1.123,.071,.772,.012)
    box(0xbca383,0,.409,0,1.073,.034,.724,.004)
    box(black,0,.491,.105,.699,.123,.477,.006)
    box(0x3b3730,0,.498,.35,.668,.093,.017)
    box(black,-.092,.506,.365,.32,.056,.009)
    box(0x050f0c,.169,.502,.363,.147,.057,.008)
    for(let i=0;i<5;i++)box(0x95d9b3,.119+.022*i,.506,.369,.012,.019,.002,0,'lit')
    for(let i=0;i<6;i++)box(0xa79e88,-.144+.038*i,.469,.37,.03,.009,.012)
    for(let side of [-1,1])for(let k=0;k<12;k++)box(0x776047,side*.426,.446+k*.011,.362,.061,.004,.002)
  })
  wire(0x2c2320,[[1.785,.87,.171],[1.99,.381,.068],[2.019,.022,.256],[1.983,.016,.752],[2.2,.024,1.184],[2.29,.242,1.231]],.009)
  const glow=new T.PointLight(0x66bfff,.199,2.5)
  glow.position.set(.979,1.044,.834);scene.add(glow)
  b.finish()
  return t=>{glow.intensity=.212+.028*Math.sin(t*3.4)}
}
