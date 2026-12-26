import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {random} from './plan.js'
import {bookcases,tvUnit,desk,lowUnits,local} from './bedroomPlan.js'

// Paperback, fabric-bound book, game carton, VHS and cassette spines use a
// single, mipmapped print sheet. The covers, page blocks and sleeves have depth.
const colors=[0xe3b848,0xeee2c3,0xd7ba86,0x993b27,0x3b606a,0x203754,0x5b3930,0xba6e46,0x97342c,0x508092,0xc78045,0xc2b687,0x615766,0x1b2d48,0x58785c,0xa58052]
const names=['BOOK OF STARS','SKY RANGERS','MAKE IT FLY','OUTER SPACE','YOUNG EXPLORER','MOON BASE','THE COSMOS','SCIENCE LAB','DRAGON VALLEY','LIGHT & SOUND','THE INVISIBLE CITY','ROCKETS','LOST PLANET','OUR SOLAR SYSTEM','NIGHT SKY','AIRCRAFT']
const tapeNames=['Summer ’93','STS-78   6/20/96','Dad’s game','Camp  ’95','Birthday','Cartoons','July 7    landing','X-mas  ’92','Apollo 11','Space Camp','Snow days','The Moon','JUL 4','Race Day','Saturday','Holiday']
const hex=v=>'#'+v.toString(16).padStart(6,'0')
function spines(){
  return canvasMap(2048,3072,(g,w,h)=>{
    const r=random(412)
    for(let i=0;i<192;i++){
      const series=i>>4,j=i%16
      g.save();g.translate(i%4*512,Math.floor(i/4)*64)
      const light=Number('0x'+hex(colors[j]).slice(1,3))>179
      const paper=light?'#312522':'#f2d9a4'
      const c=hex(colors[j])
      if(series===2||series===3){
        g.fillStyle=series===2?'#262123':c;g.fillRect(0,0,512,64)
        g.fillStyle='#e7d7b6';g.fillRect(20,6,445,51)
        g.fillStyle=c;g.fillRect(28,9,27,45)
        g.fillStyle='#71422e';g.font='bold 17px monospace';g.fillText(series===2?'VHS':'A',62,39)
        g.fillStyle=j%3===0?'#91452c':'#2d3541';g.font='italic 35px "Bradley Hand",cursive'
        g.fillText(tapeNames[j],116,43,308)
        g.fillStyle=paper;g.fillRect(490,8,6,47)
      }else{
        g.fillStyle=c;g.fillRect(0,0,512,64)
        g.fillStyle=paper;g.fillRect(13,5,3,54);g.fillRect(22,5,2,54)
        g.fillStyle=hex(colors[(j+6)%16]);g.fillRect(36,4,62,56)
        g.fillStyle='#f9ecbd';g.font='bold 35px serif';g.fillText(['✷','✧','✦','◉'][j%4],50,44)
        g.fillStyle=paper;g.font=(series?'italic 900 37px sans-serif':'bold 34px Georgia, serif')
        const editions=['NIGHT FLIGHT','ATLAS OF THE ','FIRST ','MY ','GREAT ','POCKET ','ADVENTURES IN ','','PROJECT ','GUIDE TO ','']
        const topics=['MOON','MARS','GRAVITY','EXPLORERS','STARLIGHT','FLIGHT','ANIMALS','MAGNETS','ROBOTICS','ASTEROIDS','ROCKETS','DINOSAURS','ORIGAMI','ASTRONAUTS','ADVENTURE','THE SEA']
        const extra=i-64
        const title=i<32?names[(j+series*7)%16]:[topics[j]+'   Vol. '+(1+series),editions[series]+topics[(j+series*2)%16],['LAUNCH','AIR & SPACE','BOYS’ QUEST','STAR TRAIL','JUNIOR SCIENCE','SPACE PATROL','SKY LOG','THE ORBITER'][j%8]+'  '+(j+1)+' / '+(86+series),topics[j]+'   '+(1996-series)][series%4]
        if(series>=4)g.font=(j%2?'900 ':'italic bold ')+(j%3===1?41:33)+'px '+['Georgia','Arial','monospace'][series%3]
        g.fillText(title,111,44,313)
        g.fillRect(441,6,2,52)
        g.font='bold 23px serif';g.fillText(''+(1+Math.floor(r()*28)),457,41)
      }
      const gloss=g.createLinearGradient(0,0,0,64)
      for(const [a,c] of [[0,'#10080985'],[.17,'#ffffff22'],[.29,'#ffffff00'],[.86,'#130c0600'],[1,'#10080599']])gloss.addColorStop(a,c)
      g.fillStyle=gloss;g.fillRect(0,0,512,64)
      for(let j=0;j<64;j++){g.fillStyle=r()>.6?'#ffffff38':'#381b1228';g.fillRect(r()*512,r()*64,r()*4,1)}
      g.restore()
    }
  })
}
export function library(scene){
  const b=objects(scene,'Summer reading')
  const vertices=[],uvs=[],indices=[],normals=[]
  const v=new T.Vector3()
  function band(arr,pos,dim,col,rot,idx){
    const mtx=new T.Matrix4().makeRotationY(arr[3])
    mtx.setPosition(...arr.slice(0,3))
    mtx.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)).setPosition(...pos))
    const [w,h,d]=dim,side=col===1
    const k=vertices.length/3,tx=idx%4,ty=Math.floor(idx/4)
    const normal=new T.Vector3(0,0,1).transformDirection(mtx).toArray()
    for(const [u,p] of [[0,0],[1,0],[1,1],[0,1]]){
      v.set((u-.5)*w,(p-.5)*h,d/2+.0005).applyMatrix4(mtx)
      vertices.push(...v.toArray());normals.push(...normal)
      uvs.push((tx+.009+.982*(side?1-p:u))/4,1-(ty+.039+.922*(side?1-u:1-p))/48)
    }
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  let unique=0
  function book(base,x,y,z,w,h,d,idx,angle=0,lean=0){
    const a=idx%16,spine=idx<32?colors[a]:idx<48?0x352e2a:colors[a]
    const rot=[0,angle,lean,'YXZ']
    const tall=h>w
    const pos=[x,y,z]
    b.at(base.slice(0,3),base[3],1,()=>b.at(pos,rot,1,()=>{
      b.box(idx>=32?0x2d2925:0xcab998,0,0,0,w-.003,h-.003,d-.003,0,'fabric')
      b.box(spine,0,0,d/2-.006,w,h,.012,0,'paint')
      if(idx<32){
        for(const s of [-1,1])b.box(spine,tall?s*(w-.0017)/2:0,tall?0:s*(h-.0018)/2,0,tall?.0017:w,tall?h:.0018,d,0,'paint')
      }
    }))
    const serial=(unique++*43+11)%160
    band(base,pos,[w,h,d],tall?1:0,rot,idx>=32?idx:(serial<32?serial:serial+32))
  }
  arrangeBooks(book)
  for(const sign of [-1,1]){
    const z=2.641+sign*.04
    b.wire(0xa17945,[[-2.078,.517,z],[-2.043,.508,z],[-2.043,.399,z],[-2.078,.39,z]],.0069,'steel',11)
  }
  // Recessed and half-open drawers, cords and small turned handles.
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const gap=side>0&&j===2?.247:side<0&&j===3?.085:0
    b.at(desk.slice(0,3),desk[3],1,()=>{
      const x=side*.704,y=.18+.146*j,z=.41+gap
      b.wire(0xbc8a45,[[x-.052,y,z-.014],[x-.047,y-.014,z+.017],[x,y-.024,z+.019],[x+.047,y-.014,z+.017],[x+.052,y,z-.014]],.006,'steel',12)
      for(const k of [-1,1])b.bulb(0x8c5d33,[x+.052*k,y,z-.007],[.013,.013,.009],'steel')
    })
  }
  for(const [base,w,d,h] of [[tvUnit,1.567,.66,.249],[[-2.165,0,.844,Math.PI/2],2.258,.746,.495]]){
    b.at(base.slice(0,3),base[3],1,()=>{
      for(const j of [-1,0,1])for(const s of [-1,1]){
        if(j===0)continue
        const x=j*(w-.081)/4+.041*s
        b.wire(0x985f34,[[x,h+.061,d/2],[x,h+.054,d/2+.037],[x,h-.053,d/2+.037],[x,h-.061,d/2]],.0065,'steel',11)
      }
    })
  }
  b.finish()
  const g=new T.BufferGeometry()
  for(const [k,l,n] of [['position',vertices,3],['normal',normals,3],['uv',uvs,2]])g.setAttribute(k,new T.Float32BufferAttribute(l,n))
  g.setIndex(indices)
  const m=new T.MeshStandardMaterial({map:spines(),roughness:.531,metalness:.017})
  const labels=new T.Mesh(g,m)
  labels.name='Covers · old summer books and VHS';labels.receiveShadow=true;scene.add(labels)
}

// Shared with the headless shelf clearance check.
export function arrangeBooks(book){
  const r=random(516)
  function cluster(base,x0,x1,y,front,maxh,kind=0){
    // Pack the rotated bounding footprint, including both yaw and lean.
    // A tilted book rests on one corner rather than entering the board.
    let u=x0+.006,n=0
    const common=.66+r()*.17
    while(u<x1-.026){
      const w=kind===2?.029:.016+r()*.029
      const h=kind===2?.183:Math.min(maxh-.042,maxh*(common+.192*r()))
      const lean=r()<.138&&n>1?-.104-r()*.102:0
      const depth=kind===2?.107:.708*h
      const yaw=(r()-.5)*.049
      const width=Math.abs(Math.cos(yaw))*(w*Math.cos(lean)+h*Math.abs(Math.sin(lean)))+depth*Math.abs(Math.sin(yaw))
      const height=h*Math.cos(lean)+w*Math.abs(Math.sin(lean))
      if(u+width>x1-.005)break
      const z=front-depth/2-.017-r()*.051+(r()<.08?.013:0)
      const idx=16*kind+(Math.floor(r()*16)+n)%16
      book(base,u+width/2,y+height/2+.0006,z,w,h,depth,idx,yaw,lean)
      u+=width+.0018;n++
    }
  }
  function stack(base,x,y,z,count,sz=1,kind=1){
    const ceiling=bookcases.includes(base)?y+((base[5]-base[7])/Math.round((base[5]-base[7])/.354))-.043:Infinity
    for(let j=0;j<count;j++){
      const w=(kind===3?.111:kind===2?.19:.255+r()*.08)*sz
      const h=(kind===3?.018:kind===2?.027:.012+r()*.03)*sz
      if(y+h>ceiling)break
      const d=w*(kind===3?.621:kind===2?.565:.748)
      const i=Math.floor(r()*16)+16*kind
      let offX=x+(r()-.5)*w*.191,offZ=z+(r()-.5)*.055
      const yaw=(r()-.5)*.382
      const C=Math.cos(yaw),S=Math.abs(Math.sin(yaw))
      const rx=(w*C+d*S)*.5,rz=(d*C+w*S)*.5
      if(bookcases.includes(base)){
        const span=base[4]/2-.038
        const split=base[4]>1.8
        offX=T.MathUtils.clamp(offX,(split&&x>0?.023:-span)+rx,(split&&x<0?-.023:span)-rx)
        offZ=Math.max(offZ,rz-base[6]/2+.028)
      }
      book(base,offX,y+h/2,offZ,w,h,d,i,yaw)
      y+=h+.001
    }
    return y
  }
  for(const [idx,s] of bookcases.entries()){
    const [,,,,w,h,d,base]=s,y0=base+.014,count=Math.round((h-base)/.354),stride=(h-base)/count
    for(let j=0;j<count;j++){
      const y=y0+stride*j
      for(let k=0;k<(w>1.8?2:1);k++){
        const x0=-w*.5+.042+(k?w/2:0),x1=(w>1.8&&!k?0:w*.5)-.043
        // An open display for the globe and the old model rocket.
        if(!idx&&k===0){
          if(j===0){stack(s,-1.251,y,.007,5,1.011);stack(s,-.849,y,.009,4,1.12);cluster(s,-.617,-.541,y,d/2,stride*.978);continue}
          if(j===1){cluster(s,-1.40,-1.151,y,d/2,stride*.921,1);stack(s,-.19,y,.01,5,1.07);continue}
          if(j===2){stack(s,-1.267,y,.006,4,.831);cluster(s,-.742,-.239,y,d/2,stride*.868,0);continue}
          if(j===3){cluster(s,-.664,-.149,y,d/2,stride*.935,1);continue}
          if(j===4){stack(s,-.856,y,.017,6,.884);stack(s,-1.267,y,.027,4,.876);continue}
          if(j===5){cluster(s,-1.407,-.704,y,d/2,stride*.967,0);continue}
        }
        if(!idx&&k===1){
          if(j===2){cluster(s,x0,x1-1.159,y,d/2,stride*.876,0);continue}
          if(j===1){cluster(s,x0,.608,y,d/2,stride*.881,1);stack(s,1.254,y,.037,8,.961,2);continue}
          if(j===3){cluster(s,x0,.319,y,d/2,stride*.965,1);stack(s,.902,y,.037,4,.781);continue}
          if(j===4){stack(s,.317,y,.004,5,1.061);cluster(s,.711,1.403,y,d/2,stride*.88,1);continue}
          if(j===5){stack(s,.253,y,.006,7,1.012);stack(s,.917,y,.014,4,1.016);continue}
          if(j===0){cluster(s,x0,x1-.38,y,d/2,stride*.865,0);stack(s,x1-.202,y,.003,9,1.0,2);continue}
        }
        const leftover=idx===0||r()>.52?.32:0
        const end=x1-leftover
        if(j%3===2&&idx>0){
          stack(s,x0+.176,y,.007,Math.floor(3+r()*4),.775)
          cluster(s,x0+.35,x1,y,d/2,stride*.927,0);continue
        }
        cluster(s,x0,end,y,d/2,stride*.975,(j+idx)%2)
        if(leftover)stack(s,x1-.166,y,.011,Math.floor(3+r()*6),.691,j%2)
      }
    }
  }
  for(let j=0;j<12;j++){
    const a=j===7?-.102:0
    book(tvUnit,.073+.0326*j+(j===7?.010:j>7?.020:0),.477+Math.abs(a)*.01,.231+(j===4?.077:j===8?.061:.038*r()),.029,.184,.107,32+j,(r()-.5)*.054,a)
  }
  stack(tvUnit,.633,.385,.203,4,1,3)
  stack(tvUnit,-.646,.385,.211,3,.913,2)
  stack(tvUnit,-.672,.633,-.189,2,.965,3)
  stack([-1.907,.703,.698,1.387],0,0,0,7,1,3)
  stack([-2.148,.703,1.598,1.21],0,0,0,5,.839,0)
  stack([-2.105,.022,-3.357,1.38],0,0,0,3,.94,1)
  stack([-1.623,.022,-.190,.122],0,0,0,3,.92)
  stack([-1.754,.022,-2.884,.057],0,0,0,7,1.26)
  stack(desk,-.777,.766,-.272,6,.824)
  stack(desk,.772,.766,-.245,3,.767,0)
  book(desk,.702,.432,.503,.256,.026,.179,11,.061)
  book(desk,.684,.458,.507,.232,.025,.165,7,-.082)
  for(let j=0;j<lowUnits.length;j++){
    const base=lowUnits[j],y=base[5]
    // on the third one there is a piece of the moon now
    if(j===2)stack(base,-.691,y,-.032,5,.902,0);else if(j===1)stack(base,-base[4]*.348,y,-.071,5,.822,2)
    // and on the last one a television set
    if(j===1)cluster(base,-.276,.118,y,.16,.29,1);if(j===3)cluster(base,.262,.405,y,.12,.25,1)
  }
}
