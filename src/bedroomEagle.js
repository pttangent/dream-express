import * as T from 'three'
import {rod,spun} from './bedroomMetal.js'
import {bench,badge,blanket,bell,dish,ferrule,fastener,stencil,decalFlag,faceX,faceZ,mix} from './bedroomKitBench.js'

// Tranquility Base. A ~1:22 school diorama model with foil over a dark
// octagonal core, a separate cabin, equipment bay and asymmetrical tanks.
const pearl=0xc9cdc7,alum=0xc3c5c2,gray=0x838887,ivory=0xede7d1,aged=0x96968c
const carbon=0x262727,ash=0x4a4b46,black=0x181a1b
const amber=0xf2af46,tape=0xd18b32,honey=0xdb892e,bronze=0x9a5f2b
const fix=[0,0,0],pi=Math.PI

function leg(b,index){
  const front=index===0
  // Shallow dished pad, annular lip, joint and shock-absorbing strut.
  const foot=[0,0,196]
  spun(b,amber,foot,[[0,0],[14,0],[20,3],[20.5,5],[20.5,6],[19,6],[18,4.8],[10,3],[0,3]],'foil',fix,32)
  b.cyl(aged,0,4,196,8,10,2,'steel',undefined,16)
  b.bulb(0x635948,[0,8,196],[6,6,6],'steel')
  const low=[0,9,196],top=[0,134,102]
  rod(b,alum,low,top,3.6,'aluminium',18)
  rod(b,amber,mix(low,top,.154),top,5.6,'foil',20,7.9)
  rod(b,0x322d28,mix(low,top,.68),top,7.5,'foil',20,8)
  ferrule(b,low,top,6.52,honey,'foil',[.17,.274,.41,.484,.636])
  ferrule(b,low,top,8.28,gray,'aluminium',[.715,.934])
  for(const s of [-1,1]){
    const node=mix(low,top,.39),a=[37*s,61,91],p=[37*s,118,92]
    rod(b,carbon,node,a,2.62,'ebonite')
    rod(b,honey,mix(node,a,.19),mix(node,a,.71),3.16,'foil')
    rod(b,ash,node,p,1.72,'skin',10)
    rod(b,black,a,top,2.1,'skin',10)
    rod(b,aged,[0,122,101],p,1.4,'aluminium',8)
    b.cyl(gray,s*5,57.7,159.5,5,5,5,'steel',faceX,12)
  }
  if(!front){
    // Three folded surface sensors. No probe under the ladder.
    b.wire(alum,[[0,7,198],[12,4,204],[31,.82,206],[48,1.12,191]],.61,'aluminium',9,6)
    return
  }
  // The ladder is fixed to the leg. Nine rungs and two formed returns.
  for(const s of [-1,1]){
    rod(b,alum,[s*12,32,190],[s*12,148,111],1.44,'aluminium')
    b.wire(aged,[[s*12,148,111],[s*13,155,106],[s*14,157,96]],1.48,'steel',8,8)
    for(const t of [.19,.78]){
      const foot=mix([s*12,32,190],[s*12,148,111],t)
      rod(b,gray,foot,[0,foot[1],foot[2]-11],1.25,'steel',9)
    }
  }
  for(let i=0;i<9;i++){
    const [x,y,z]=mix([12,32,190],[12,148,111],i/8.6)
    rod(b,i%2?0xc0b69a:0xd4c8ac,[-x,y,z],[x,y,z],1.17,'aluminium')
  }
  b.box(aged,0,153,104,42,3,25,.88,'aluminium')
  for(let k=-5;k<=5;k++)b.box(alum,k*3.51,155,104,1.08,.8,24,0,'aluminium')
  for(const s of [-1,1]){
    b.wire(0xd9d2b6,[[21*s,153,115],[24*s,163,114],[30*s,179,101],[34*s,181,85]],1.17,'aluminium',16)
    rod(b,aged,[20*s,153,104],[22*s,125,88],1.3,'steel')
  }
}

function platform(b){
  // The engine stops well above the ground and remains hollow underneath.
  spun(b,ash,[0,0,0],[[32,19],[34,20],[34.4,23],[33.1,24],[29,37],[22,46],[19,55],[18,68],[0,68]],'skin',fix,44)
  for(const y of [22,28,33])b.cyl(black,0,y,0,34-(y-22)*.32,34-(y-22)*.32,1.4,'steel')
  b.cyl(carbon,0,17.9,0,33.2,33.2,1,'ebonite')
  // Apothem 92.0, corner radius 99.6, side length 76.2.
  for(const [y,h,c,r] of [[59,6,honey,98],[92,62,bronze,99],[137,28,black,98.8],[153,4,gray,98]]){
    b.cyl(c,0,y,0,r,r,h,'skin',[0,pi/8,0],8)
  }
  for(let k=0;k<8;k++)b.at([0,0,0],k*pi/4,1,()=>{
    blanket(b,[0,92,92.3],0,76.4,63,k%3===0?amber:0xe19834,110+k,'foil',1.48)
    blanket(b,[0,136.8,92.1],0,76,26.5,k%2?0x242527:0x323332,54+k,'foil',.854)
    b.box(tape,37.6,106.2,92.3,1.65,91,1.7,0,'foil')
    for(const y of [61,120,150])b.box(y<140?amber:ash,0,y,93,76.5,2.2,2.3,.45,'foil')
    if(k%2===0){
      b.box(ash,0,134,94,27,31,6,1,'skin')
      b.cyl(aged,0,133,101,8,8,25,'steel',faceX)
      leg(b,k)
    }else{
      if(k===1||k===7){
        const flag=k===1
        // A small smooth transfer panel, proud of the crinkled wrap.
        b.box(bronze,0,92,94.8,43,25,2.9,.59,'foil')
        b.label([0,92,96.44],fix,40,22,flag?'flag':'country',flag?decalFlag:stencil('UNITED STATES','#edead7','#272826'))
      }
      b.box(honey,-18,134,94.9,28,14,1.6,.32,'foil')
      b.label([-18,134,95.9],fix,22,9,'stow',stencil('PULL','#dccc9d','#3e3329','RELEASE'))
      rod(b,gray,[17,124,96],[17,145,96],1.05,'steel',8)
      b.wire(carbon,[[28,61,94],[30,93,97],[26,119,95],[17,136,97]],.857,'rubber',15,5)
    }
  })
}


// The cockpit uses a series of cut plates of different gauges. Separate
// window gaskets recess the dark glass relative to the outer silver lip.
function cabin(b){
  b.box(carbon,-4,218,-41,128,106,89,4,'skin')
  b.box(0x62645d,-2,217,-85,126,93,25,3,'skin')
  for(const s of [-1,1]){
    b.box(pearl,s*32-3,221,-98,61,81,4,1.2,'skin')
    for(let k=0;k<5;k++)b.box(ash,s*32-3,239-k*4.7,-100,43,2.3,1,0,'skin')
    b.box(black,s*32-3,184,-100,62,27,1.5,.43,'foil')
    b.box(aged,s*64-2,221,-40,5,89,68,.8,'aluminium')
  }
  // Forward pressure shell and the two laterally mounted bays.
  const shell=[[-60,-22],[-55,34],[-31,61],[25,61],[56,28],[59,-27],[37,-59],[-35,-59]]
  b.at([0,221,38],0,1,()=>badge(b,shell,92,0xb8bbb5,'skin',1.94))
  for(const s of [-1,1]){
    const w=s<0?46:39,y=s<0?208:225
    b.at([s*65,y,14],0,1,()=>{
      const shape=[[-.46*w,-36],[-.54*w,7],[-.4*w,27],[.12*w,36],[.51*w,21],[.55*w,-16],[.21*w,-36]]
      badge(b,shape,88,s<0?0x9a9e98:0xbbbbb4,'skin',.99)
      b.at([0,0,45],0,.96,()=>badge(b,shape,.9,s<0?0x686d68:0xaaaaa3,'skin',.665))
      b.box(ash,0,-9,46.8,.91*w,1,1,0,'skin')
      for(let l=0;l<4;l++)b.cyl(black,(l-1.5)*w/4,-6,47,1,1,.8,'steel',faceZ,8)
      b.box(0x292b29,23*s,-6,5,3,41,63,.6,'foil')
    })
    b.at([s*43,221,82],s*.65,1,()=>{
      b.box(0xc2c5bf,0,-2,0,26,39,6,.9,'skin')
      b.box(black,0,13,3,27,14,2.1,.56,'foil')
      b.box(ash,0,-15,3.3,26,2.7,.96,.14,'skin')
      for(const x of [-9,9])b.cyl(ash,x,-12,4.2,.88,.88,.6,'steel',faceZ,8)
    })
  }
  b.box(ash,0,188,85,69,55,5,.94,'foil')
  b.box(pearl,0,187,87.9,51,50,5,1.25,'skin')
  b.box(black,0,187,90.8,46,44,1.5,.8,'ebonite')
  b.box(0xbfc4be,0,187,92,43.4,41.5,2,.75,'skin')
  b.box(0xd5d5c8,0,187,93.17,38.3,36.7,1,.86,'skin')
  for(const s of [-1,1]){
    b.box(aged,-23.8,187+13*s,93,5.3,7,4,.72,'aluminium')
    b.cyl(ash,18,187+15*s,1+93,1.32,1.32,.9,'steel',faceZ,6)
    b.box(ash,0,187+15*s,94,28,.46,.36,0,'steel')
    b.cyl(0xdfbe67,s*31,190,91,2,2,6,'brass',faceZ,12)
  }
  rod(b,black,[7,187,95],[17,191,95],1.42,'rubber')
  b.label([0,199,93.998],fix,9,4,'hatch',stencil('OPEN','#8f3024','#fff0cb'))
  b.box(carbon,0,219,85,70,14,8,1.37,'foil')
  for(const s of [-1,1]){
    b.at([s*27,246,88.8],[.36,.428*s,0],1,()=>{
      const pts=[[-15*s,19],[20*s,13],[-11*s,-20]]
      badge(b,pts,6,0xd9d6c3,'skin',1.1)
      b.at([0,0,3.46],0,.938,()=>badge(b,pts,1.56,black,'rubber',.55))
      b.at([-.64*s,.77,4.5],0,.814,()=>badge(b,pts,1.16,0x1e2d3c,'visor',.26))
      for(const [x,y] of pts)b.cyl(aged,x*.96,y*.96,4.42,.72,.72,1.55,'steel',faceZ,8)
      rod(b,gray,[18*s,11,4.5],[-11*s,-19,4.5],.73,'aluminium')
    })
    b.at([s*38,269,77],[.476,.37*s,0],1,()=>{
      b.box(s>0?ash:alum,0,0,0,25,15,6,1,'skin')
    })
  }
  b.at([0,248,97],[.176,0,0],1,()=>{
    badge(b,[[-13,-24],[-7,27],[8,27],[12,-24]],16,aged,'skin',.8)
    b.cyl(black,0,7,9,4.9,4.9,3,'rubber',faceZ)
    b.cyl(alum,0,7,11,3,3,2,'aluminium',faceZ)
    for(let i=-1;i<=1;i++)b.box(carbon,0,-11+4*i,8.3,13,1,.7,0,'steel')
  })
  // Quads, gold-and-black shields and braces tucked below the nozzles.
  for(const s of [-1,1])for(const d of [-1,1]){
    const x=82*s,z=d>0?65:-64
    rod(b,gray,[49*s,214,z*.42],[x,223,z],7,'skin')
    b.box(ash,x,223,z,19,16,16,.95,'foil')
    for(const dir of [[0,1,0],[0,-1,0],[s,0,0],[0,0,d]]){
      const pt=k=>[x+dir[0]*k,223+dir[1]*k,z+dir[2]*k]
      bell(b,pt(7),pt(22.7),4.5,1.9,0x866542,'brass')
    }
    b.at([x-4*s,170,z-5*d],[d*.12,0,-s*.14],1,()=>{
      b.box(ash,0,0,0,53,3.2,46,.75,'foil')
      blanket(b,[0,1.83,0],[-Math.PI/2,0,0],52,45,0x33322e,18,'foil',.48)
      b.box(amber,0,-1.55,0,52,1.85,46,0,'foil')
    })
    for(const q of [-1,1]){
      rod(b,aged,[x+q*15,168,z+7*d],[s*57,193,z*.79],1.35,'aluminium',9)
      rod(b,carbon,[x+q*15,166,z+7*d],[s*59,154,z*.79],1.39,'steel',8)
    }
  }
  for(const [r,y,h,c] of [[32,282,8,carbon],[29,286,5,alum],[25,291,6,gray],[24,294,2,pearl],[20,295,1,black]])b.cyl(c,0,y,-7,r,r,h,'skin',undefined,40)
  b.cyl(ash,0,276,71,8,8,19,'skin')
  rod(b,aged,[0,281,71],[0,306,71],2,'aluminium')
  dish(b,[0,306,71],[.339,.256,.989],20.4,0xe2dfca,0x918f82,.249)
  rod(b,aged,[-48,262,-12],[-75,282,-19],2,'aluminium')
  dish(b,[-75,282,-19],[-.74,.777,.6],18,pearl,aged,.25)
  for(const s of [-1,1]){
    const z=s>0?20:-47
    rod(b,aged,[43*s,254,z],[43*s,310,z],1.15,'aluminium',8)
    b.bulb(ivory,[43*s,311,z],1.89)
    for(let j=0;j<3;j++)rod(b,aged,[43*s,287+5*j,z],[s*(66-j*4),292+j*5,z],.55,'steel',6)
  }
}
export function eagle(){
  return bench('Eagle',b=>{platform(b);cabin(b)})
}
