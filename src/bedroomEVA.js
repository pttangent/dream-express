// Tiny painted, unidentifiable EVA figures and the first lunar TV camera.
// Suit dimensions are modelled in millimetres, then reduced with the LM.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {rod,axis} from './bedroomMetal.js'

const hemp=0xfff2d9,white=0xf8f3dd,mist=0xe4dcc9,grey=0x9d9685,boot=0x6b7278
const steel=0x9e9b93,ink=0x202525,brass=0xcf9144,wine=0xa83927,blue=0x2c5486
const across=[Math.PI/2,0,0]

// Cloth concertinas at the elbows and knees. Each limb has a slightly
// different phase. Shape the outer folds, not just the colour on a tube.
function sleeve(b,from,to,r1,r2,phase){
  const span=Math.hypot(...to.map((x,i)=>x-from[i]))
  const mid=to.map((x,i)=>(x+from[i])/2),a=axis(from,to)
  const g=new T.CylinderGeometry(r2,r1,span,16,18)
  const p=g.attributes.position,t=g.attributes.uv
  for(let k=0;k<17*19;k++){
    const y=t.getY(k),q=t.getX(k)*Math.PI*2
    const puffs=(Math.sin(y*29+phase+Math.sin(q+phase)*1.84)+.47*Math.cos(q*3+y*41))*7
    const f=1+(puffs*Math.sin(y*Math.PI)+.041*r2*Math.cos(2*q+phase))/r2
    p.setXYZ(k,p.getX(k)*f,p.getY(k)+4.4*Math.sin(q+phase),p.getZ(k)*f)
  }
  g.computeVertexNormals();b.solid(g,hemp,mid,a,'cotton')
}

function mitten(b,p,angle,s){
  b.at(p,[angle,0,s*.296],1,()=>{
    b.cyl(blue,0,21,0,76,69,26,'enamel')
    b.cyl(steel,0,8,0,69,70,10,'steel')
    b.bulb(white,[0,-31,0],[68,73,73])
    b.bulb(grey,[-30*s,-49,53],[29,47,44],'rubber')
    for(let j=0;j<4;j++)b.bulb(0x969791,[(j-1.5)*25,-86,18],[17,46-j*2,29],'rubber',[.44,.1,.14*s])
  })
}

function suit(b,flag,photo){
  const angle=photo?.134:-.085
  for(const s of [-1,1]){
    const x=s*(photo?168:201),z=photo?47*s:-83*s
    b.at([x,0,z],.193*s,1,()=>{
      b.box(0x41464b,0,17,57,173,34,324,10,'rubber')
      b.box(boot,0,66,55,177,92,314,32,'rubber')
      for(let j=0;j<9;j++)b.box(0x797e80,0,45,j*33-77,179,13,16,0,'rubber')
      b.bulb(boot,[0,107,13],[91,72,125],'rubber')
      b.cyl(mist,0,161,0,100,91,124,'cotton')
      b.cyl(boot,0,208,0,106,105,17,'rubber')
    })
    const knee=[x*.913,523,z*.831+48],hip=[s*121,913,0]
    sleeve(b,[x,201,z],knee,96,103,s+1)
    b.bulb(hemp,knee,[106,97,108],'cotton')
    sleeve(b,knee,hip,105,122,s+2)
    b.box(mist,x*.837,681,z*.71+109,133,126,57,14,'cotton',[-.146,0,s*.1])
    b.box(0xd6c7b4,x*.837,743,z*.71+137,129,27,13,3,'cotton')
  }
  b.at([0,839,0],[angle,.032,0],1,()=>{
    const suit=new RoundedBoxGeometry(502,616,389,3,108)
    const p=suit.attributes.position
    for(let i=0;i<p.count;i++){
      const [x,y,z]=[p.getX(i),p.getY(i),p.getZ(i)]
      p.setXYZ(i,x*(1+.027*Math.sin(y*.05+x*.01)),y,z*(1+.034*Math.sin(y*.047+x*.02)))
    }
    suit.computeVertexNormals();b.solid(suit,white,[0,283,0],undefined,'cotton')
    // Rectangular life-support pack with oxygen purge system on top.
    b.box(hemp,0,372,-291,479,673,257,46,'cotton')
    b.box(mist,0,673,-301,465,24,237,6)
    b.box(white,0,751,-284,454,141,237,24,'cotton')
    b.box(grey,0,408,-426,343,252,14,3,'paint')
    b.box(white,0,411,-437,302,212,9,1,'cotton')
    b.box(white,0,568,-421,303,81,9,2)
    b.cyl(steel,174,898,-293,4,5,249,'steel',undefined,8)
    for(const s of [-1,1]){
      b.box(mist,s*133,436,183,42,322,27,5,'cotton',[0,0,-.16*s])
      b.box(grey,s*129,466,202,42,32,21,0,'steel')
      for(let j=0;j<2;j++){
        const x=s*(j?161:86),y=232-j*70
        b.cyl(j?blue:wine,x,y,211,34,34,59,'enamel',across,12)
        b.cyl(0xc8c2b5,x,y,247,28,30,22,'steel',across,12)
        b.wire(j?0xd6c9b5:0xb9b6a9,[[x,y,256],[s*170,y-94,306],[s*(302+j*18),y-183,201],
          [s*(313+j*18),y-159,-65],[s*240,y-31,-239]],12,'rubber',16,6)
      }
    }
    // Controls, chest camera, restraint webbing and the wrist checklist.
    b.box(white,0,422,231,235,144,103,10)
    b.box(ink,0,399,279,168,72,16,3,'ebonite')
    for(const s of [-1,0,1])b.bulb(s===0?0xb92a19:0x9a9e9a,[45*s,398,291],12,'enamel')
    b.box(steel,0,302,244,124,103,122,8,'aluminium')
    b.cyl(ink,0,298,343,48,50,89,'ebonite',across)
    b.cyl(0x425a66,0,298,391,34,34,9,'chrome',across)
    b.cyl(0xaba795,0,579,0,197,211,61,'steel')
    b.cyl(hemp,0,612,0,219,197,37,'cotton')
    // EV visor assembly. The gold dome sits inside the white outer rim.
    b.at([0,778,24],[.112,photo?-.33:.251,0],1,()=>{
      b.bulb(white,[0,0,0],[198,197,218],'paint')
      b.bulb(0x302521,[0,-12,92],[187,164,158],'rubber')
      b.bulb(0xf5af35,[0,-15,109],[177,154,159],'brass')
      b.bulb(mist,[0,133,72],[162,63,143],'paint')
      for(const s of [-1,1]){
        b.bulb(white,[179*s,0,29],[46,100,85])
        b.cyl(grey,213*s,-7,42,39,39,24,'paint',[0,0,Math.PI/2],14)
      }
    })
    for(const s of [-1,1]){
      const arched=s>0&&!photo
      const a=[s*245,485,0],elbow=[s*(photo?340:378),arched?339:201,photo?112:52]
      const hand=photo?[s*168,241,339]:arched?[464,229,284]:[-422,-57,142]
      b.bulb(hemp,a,[138,131,147],'cotton')
      sleeve(b,a,elbow,121,96,3+s)
      b.bulb(mist,elbow,98,'cotton')
      sleeve(b,elbow,hand,95,73,7+s)
      mitten(b,hand,photo?-1.246:arched?-.692:-.264,s)
      if(s<0){
        const arm=b.add(new T.PlaneGeometry(91,59).rotateY(-1.025).rotateZ(-.314).translate(-375,434,72),flag)
        arm.name='EVA · shoulder patch';arm.receiveShadow=true
      }
    }
  })
}

export function surfaceCrew(b,flagMap){
  const flag=new T.MeshStandardMaterial({name:'Sewn flag patch',map:flagMap(),roughness:.8})
  b.at([.229,.062,.061],-.753,.0000463,()=>suit(b,flag,false))
  b.at([-.211,.062,.151],1.146,.0000463,()=>suit(b,flag,true))
  b.at([.414,.062,-.099],-1.107,1,()=>{
    // Camera on the tripod, cabled back to the LM.
    for(let j=0;j<3;j++){
      const theta=2*Math.PI*j/3
      rod(b,steel,[Math.sin(theta)*.023,0,Math.cos(theta)*.023],[0,.049,0],.00077,'aluminium',8)
    }
    b.box(hemp,0,.055,0,.009,.008,.016,.0006,'paint')
    b.cyl(ink,0,.055,.009,.0028,.003,.005,'ebonite',across)
  })
  b.wire(0x514840,[[.414,.117,-.105],[.428,.080,-.113],[.396,.067,-.132],[.294,.063,-.139],[.219,.063,-.141],[.126,.063,-.125],[.063,.107,-.037]],.00063,'rubber',30)
}

