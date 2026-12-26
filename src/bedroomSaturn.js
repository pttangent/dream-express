import * as T from 'three'
import {canvasMap} from './objects.js'
import {rod,spun} from './bedroomMetal.js'
import {bench,stencil,decalFlag,faceX,faceZ,badge,bell} from './bedroomKitBench.js'
import {random} from './plan.js'

// Apollo 11, AS-506. Model stations measured from the F-1 bell exits,
// not from the top of the display case. Distances in model mm.
const ivory=0xeee8dc,light=0xe1dccf,coal=0x222528,steel=0x858c89,alum=0xc3c1b8
const tau=2*Math.PI
const station=[
  // radius, height, depth of circumferential fluting
  [0,31],[70,31],[70.1,32],[70.1,35],[70,37,1.11],[70,116,1.11],[70,117],
  [70,242],[70,244,1.13],[70,334,1.13],[70,335],[70,528],[70,529,.96],
  [70,585,.96],[70,588],[70,590,1.29],[70,663,1.29],[70,666],
  [70,681,.82],[70,703,.82],[70,705],[70,883],[70,885,.96],[70,922,.96],[70,925],
  [69.5,927,1.3],[46.1,1008,1.13],[46.1,1011],[46.1,1013,1.01],
  [46.1,1048,1.01],[46.1,1049],[46.1,1138],[46.1,1140,1.02],[46.1,1177,1.02],
  [46.1,1179],[46.1,1204],[45.62,1206],[27,1320],[27,1322],[0,1322]
]
function roll(){
  // Full circumference as a single silk screen. The body is UV-unwrapped
  // by station height, so the taper and flutes cannot stretch the text.
  return canvasMap(1024,3072,(g,w,h)=>{
    const r=random(19061969)
    g.scale(w/440,h/1322)
    const field=(x,low,dx,dy,c)=>{g.fillStyle=c;g.fillRect(x,1322-low-dy,dx,dy)}
    const black='#1e2125',light='#eeeae0',red='#ae3029'
    field(0,0,440,1322,light)
    const stripe=(k,y,w,h,c=black)=>field(k*110,y,w,h,c)
    field(0,1175,440,27,black)
    for(let k=0;k<4;k++){
      stripe(k,31,55,212)
      stripe(k,535,55,127)
      for(const [x,low,dx,height,tint] of [[0,663,110,6,black],[0,670,110,4,light],[0,676,110,11,black],
        [0,915,110,4,black],[0,920,110,3,light],[0,923,110,5,black]]){
        field(k*110+x,low,dx,height,tint)
      }
      if(k%2===0)stripe(k,928,110,84)
      g.save()
      g.translate(k*110+63,1322-309);g.scale(.16,.16)
      decalFlag(g,236,124);g.restore()
      for(const [word,y,font,dy,x] of [['USA',209,32,29,82.5],['UNITED STATES',505,15,12.4,82.5],['UNITED STATES',863,14.8,12.4,82.5]]){
        g.fillStyle=red;g.textAlign='center'
        g.font='bold '+font+'px Arial,Helvetica,sans-serif'
        Array.from(word,(c,i)=>g.fillText(c,k*110+x,1322-y+i*dy))
      }
      // Tiny alignment markings, references to the kit's transfer sheet.
      for(const y of [231,339,519,698,872,1055,1133,1211]){
        field(k*110+3,y,4,4,black);field(k*110+5,y+2,1.98,1.98,light)
        g.fillStyle='#4e5050';g.font='2.6px monospace';g.textAlign='left'
        g.fillText('AS–506',k*110+8,1322-y-1)
      }
      if(k%2)field(k*110+27.1,706,.85,175,'#998d79')
    }
    for(const v of [30,39,110,116,170,241,245,293,332,336,434,489,529,588,665,702,734,822,884,914,1012,1047,1140,1177,1206,1317]){
      field(0,v,440,.47,'#999489')
      field(0,v+.57,440,.39,'#f5f0e8')
      for(let x=1;x<440;x+=3.9)field(x,v-1.7,.52,.59,'#948a7a')
    }
    for(let k=0;k<10600;k++){
      g.fillStyle='rgba(95,74,54,'+r()*.082+')'
      g.fillRect(r()*440,r()*1322,.18+r()*.99,.2+r()*2.2)
    }
  })
}
function stage(b){
  // Highlights on corrugated interstages come from actual radial folds.
  const pos=[],indices=[],uv=[],N=384
  for(const [k,[radius,y,depth=0]] of station.entries()){
    for(let i=0;i<=N;i++){
      const u=i/N,a=u*tau+.422,r=radius+depth*(i%4<2?1:.08)
      pos.push(r*Math.sin(a),y,r*Math.cos(a));uv.push(u,y/1322)
      if(!k||!i)continue
      const a1=pos.length/3-N-3,b1=a1+N+1
      indices.push(a1,a1+1,b1,a1+1,b1+1,b1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  const map=roll();map.name='AS-506 · roll pattern and ink transfers'
  const m=new T.MeshStandardMaterial({map,roughness:.369,metalness:.031,color:0xfbf7f1,shadowSide:T.DoubleSide})
  const shell=b.add(g,m)
  shell.name='Saturn V · lacquered stages';shell.castShadow=shell.receiveShadow=true
  // Circumferential separation rings, feed lines and cable tunnels.
  for(const [y,r,col] of [[115,71.8,light],[244,71.5,ivory],[335,71.3,ivory],[530,71.4,light],[587,71.7,steel],
    [668,71.7,light],[680,71.1,coal],[703,71.1,light],[884,71.5,light],[918,71.5,coal],
    [925,71.6,light],[1011,47.9,ivory],[1047,47.6,ivory],[1140,47.6,ivory],[1178,47.4,coal],[1199,47.1,coal]]){
    b.cyl(col,0,y,0,r,r,y===587?2.1:1.21,'paint',undefined,80)
  }
  for(let i=0;i<4;i++)b.at([0,0,0],.421+i*Math.PI/2,1,()=>{
    if(i%2===0){
      b.box(light,0,310,71,4.66,517,4,.8,'paint')
      for(const y of [79,245,317,441,521,566])b.box(steel,0,y,71.5,5,2.29,4,.48,'paint')
      b.box(light,0,782,70.8,4.88,224,3,.75)
    }
    b.box(steel,0,636,71,5,12,3,.72)
    b.box(ivory,0,901,71,8,25,4.52,1)
    b.box(0x1d252f,0,899,73.49,5.06,8,.56)
    b.cyl(ash,0,1188,46,3.6,3.6,4,'steel',faceZ)
    for(let k=0;k<6;k++){
      const y=1212+k*19,r=45.2-k*3.12
      b.box(light,0,y,r,1.8,15,1.82,.37,'paint',[-.161,0,0])
    }
  })
}
const ash=0x666b6e

function f1(b){
  // Five separate turned combustion chambers and brazed bell ribs.
  spun(b,0x716d67,[0,0,0],[[21,0],[22,0],[22,2],[21,3],[18,11],[14,17],[11,20],[9,29],[12,35],[0,36]],'steel',undefined,36)
  b.cyl(0x191d1f,0,1,0,20,20,1.6,'rubber')
  for(const [r,y] of [[21,2],[20.1,5.5],[18.7,9.8],[16.8,13.8],[14,17],[11.5,20]]){
    b.solid(new T.TorusGeometry(r,.91,5,22),y<12?steel:alum,[0,y,0],[Math.PI/2,0,0],'aluminium')
  }
  b.cyl(0xb7ac9c,0,25,0,11.6,10.9,6,'steel')
  b.wire(steel,[[0,31,14],[0,27,16],[0,23,16],[0,17,13]],1.6,'steel',7)
}
function fins(b){
  f1(b)
  for(let j=0;j<4;j++)b.at([0,0,0],.421+(j-.25)*Math.PI/2,1,()=>{
    b.at([0,0,46],0,1,()=>f1(b))
    // Scalloped outboard engine fairing, broad at the base.
    spun(b,ivory,[0,0,66],[[21,33],[26,33],[25,53],[19,71],[14,97],[7,120],[3,135],[0,142]],'paint',undefined,32,Math.PI,-Math.PI/2)
    b.at([0,0,0],[0,-Math.PI/2,0],1,()=>{
      badge(b,[[84,72],[77,104],[128,54],[127,43],[87,45]],2.6,alum,'skin',.55)
      b.label([100,64,2],[0,0,0],8,8,'fin'+j,stencil('ABCD'[j],'#242427','#e1dbd3'))
    })
    b.cyl(steel,0,35,74,14,14,1.8,'aluminium',faceZ)
    for(const x of [-24,24])b.box(steel,x,44,66,2,18,3,.4,'steel')
  })
}
function apolloStack(b){
  // Service module, radiator blocks and RCS pods.
  b.cyl(steel,0,1348,0,27.1,27.1,53,'skin',undefined,64)
  for(const [h,r,hgt,c] of [[1320,27.6,2,ash],[1341,27.5,5,alum],[1373,27.7,2,ivory],[1377,27.9,5,coal]]){
    b.cyl(c,0,h,0,r,r,hgt,'paint',undefined,56)
  }
  for(let i=0;i<4;i++)b.at([0,0,0],Math.PI*i/2,1,()=>{
    for(let j=0;j<8;j++)b.at([0,0,0],(j-3.5)*.122,1,()=>b.box(ivory,0,1334,27.34,2.86,18,1.12,.32))
    b.box(alum,0,1359,28,7,7,5,.77,'aluminium')
    for(const s of [-1,1]){
      bell(b,[s*3,1359,29],[s*8,1359,30],1.98,.71,0x5d5245)
      bell(b,[0,1359+2*s,29],[0,1359+7*s,30],1.98,.71,0x5d5245)
    }
    rod(b,ivory,[12,1326,23],[12,1369,23],1.54,'paint')
  })
  b.cyl(ivory,0,1397,0,5,27.7,36,'paint',undefined,64)
  b.cyl(light,0,1415,0,5,5,3,'paint')
  for(let s=0;s<4;s++)b.at([0,0,0],s*Math.PI/2+.44,1,()=>{
    b.cyl(ash,0,1397,16.4,3.6,3.6,1.66,'paint',[.988,0,0],20)
    b.cyl(0x263144,0,1397.4,16.94,2.79,2.79,1.4,'visor',[.988,0,0],20)
    // The truss straddles the cone and leaves the centre clear.
    rod(b,light,[12,1401,0],[5,1457,0],1.36,'paint')
    for(const [y,r,rr] of [[1405,11.4,9],[1422,9,7.31],[1438,7.31,5.36]]){
      rod(b,light,[r,y,0],[0,y,r],.89,'paint',9)
      rod(b,ivory,[r,y,0],[0,y+17,rr],.91,'paint',9)
    }
    bell(b,[4,1465,0],[11,1451,0],3.8,1.6,0x4f514d)
  })
  spun(b,ivory,[0,0,0],[[0,1455],[7.6,1455],[8.03,1459],[7.6,1524],[6.17,1530],[1.4,1539],[0,1540]],'paint',undefined,28)
  for(const y of [1458,1462,1509,1526])b.cyl(coal,0,y,0,8.21,8.21,y===1462?3:1.2,'paint')
  rod(b,silver,[0,1538,0],[0,1544,0],.92,'chrome',9)
}
const silver=0xb4b9be
export function saturn(){
  return bench('SaturnV',b=>{stage(b);fins(b);apolloStack(b)})
}
