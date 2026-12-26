import * as T from 'three'
import {rod,spun} from './bedroomMetal.js'
import {bench,badge,blanket,bell,dish,ferrule,fastener,stencil,decalFlag,faceX,faceZ,mix} from './bedroomKitBench.js'

// Viking 1 on Chryse Planitia. Scratch-built deployment pose. The floor
// tripod, cut-corner deck and folded wind screens share a common centre.
// References include JPL diagrams and KSC images 73PC-630 and 75P-110.
const enamel=0xede7d9,linen=0xddd9c4,silver=0xb8bbb9,lavender=0x9b9ba1,brass=0xc0a66a
const charcoal=0x3f403d,black=0x1d2125,teal=0x6a8578,gold=0xdca858
const fix=[0,0,0]
function undercarriage(b){
  for(let j=0;j<3;j++)b.at([0,0,0],Math.PI+j*2*Math.PI/3,1,()=>{
    // One shock tube and a bifurcated stay per foot.
    const foot=[0,0,158],bottom=[0,9,158],top=[0,105,92]
    spun(b,linen,foot,[[0,.18],[13,.18],[17,3.1],[18,5],[17,6],[15,5],[10,3],[0,3]],'paint',fix,32)
    b.cyl(0x79614f,0,1.23,158,14,13.6,1.05,'paint')
    b.cyl(silver,0,5.1,158,7,9,5,'aluminium',undefined,16)
    b.cyl(charcoal,0,9,158,5,5,10,'steel',faceX,12)
    rod(b,silver,bottom,top,3.28,'chrome')
    rod(b,enamel,mix(bottom,top,.45),top,6.6,'paint',20,6.85)
    ferrule(b,bottom,top,7.23,lavender,'aluminium',[.46,.506,.842,.948])
    ferrule(b,bottom,top,7.39,0x745b45,'paint',[.542,.895])
    b.cyl(0xdec7a2,0,104,92,6,6,22,'steel',faceX,16)
    b.box(aged,0,99,82,24,19,19,1.2,'skin')
    for(const s of [-1,1]){
      const anchor=[s*41,48,66]
      rod(b,silver,[s*3,10,156],anchor,3.12,'aluminium',12,3.94)
      rod(b,black,[s*3.3,10,156],[s*7.8,15,143],3.68,'steel',10)
      rod(b,aged,top,[s*29,73,68],2.38,'aluminium',10)
      b.box(aged,s*41,51,68,9,13,11,1,'aluminium')
      fastener(b,silver,[9*s,104,92],[13*s,104,92],3.3)
    }
    // A compact set of descent nozzles between each pair of supports.
    b.at([0,0,0],Math.PI/3,1,()=>{
      b.box(0xa99e83,0,66,74,37,33,17,2,'skin')
      b.cyl(black,0,45,76,15,11.4,23,'steel')
      b.cyl(brass,0,41.5,76,14,14,3.38,'foil')
      for(let k=0;k<9;k++){
        const a=2*Math.PI*k/9,x=9.8*Math.cos(a),z=76+9.8*Math.sin(a)
        bell(b,[x,36,z],[x*1.25,26,z],2.94,1.59,0x777872)
      }
      b.cyl(black,0,80,80,8,8,16,'steel',undefined,16)
    })
  })
}
const aged=0x99958c

function cameras(b){
  for(const s of [-1,1]){
    const x=s*39
    // Tall cylindrical scanning cameras with recessed slit and shroud.
    spun(b,linen,[x,96,53],[[0,0],[15,0],[14,7],[13,13],[9,19],[9,40],[8.5,41],[0,41]],'paint',fix,28)
    b.cyl(aged,x,103,53,15,15,2.85,'skin',undefined,28)
    b.cyl(enamel,x,138,53,9,9,2.2,'paint')
    b.cyl(charcoal,x,124,53,9.4,9.4,11,'ebonite',undefined,32)
    b.at([x,124,53],s*.384-.194,1,()=>{
      b.cyl(enamel,0,0,0,9.62,9.62,10.71,'paint',undefined,32)
      b.box(black,0,0,9.36,6,8,1.33,.54,'rubber')
      b.box(0x264156,0,.35,10.17,3.11,5.33,.62,.27,'visor')
      b.box(silver,0,4.61,10.32,7.1,1.6,3.74,0,'aluminium')
    })
    b.wire(0x9c8063,[[x+9,105,53],[x+16,101,51],[x+22,98,46],[x+16,84,50]],1.13,'foil',11)
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3
      b.cyl(silver,x+14*Math.cos(a),99,53+14*Math.sin(a),1.09,1.09,3.96,'steel',undefined,6)
    }
  }
  // Meteorology boom and pair of slender fork sensors.
  rod(b,black,[78,85,-36],[104,136,-39],3.52,'steel',12)
  rod(b,aged,[104,136,-39],[139,198,-44],1.41,'aluminium',10)
  b.bulb(silver,[104,136,-39],5.2,'aluminium')
  b.wire(0x8a552c,[[72,91,-28],[109,132,-36],[129,177,-41],[140,194,-43]],.94,'foil',13,6)
  b.box(pearl,138,197,-44,11,6,6,.8,'skin')
  for(const x of [133,144])rod(b,black,[x,198,-44],[x+3,206,-44],.76,'steel',6)
  // S-band high-gain antenna with a gimbal and a real concave dish.
  b.cyl(enamel,-32,103,-56,10,15,19,'paint',undefined,18)
  rod(b,linen,[-32,107,-56],[-32,181,-56],4.18,'skin')
  b.cyl(black,-32,172,-56,6.16,6.16,7,'steel')
  b.cyl(aged,-32,181,-56,7,7,21,'aluminium',faceX)
  b.wire(charcoal,[[-37,112,-54],[-41,154,-52],[-40,171,-48],[-34,178,-52]],1,'rubber',16)
  dish(b,[-32,187,-49],[-.363,.678,.925],40.4,0xe6e0d3,0xc2c0b6,.294)
  b.cyl(enamel,18,131,-59,1.67,1.82,75,'paint')
  b.cyl(aged,18,104,-59,4.7,6.1,20,'skin')
  b.cyl(charcoal,18,167,-59,2,2,5,'steel')
}
const pearl=0xe5e4d7

function decks(b){
  const cut=[[-92,-38],[-48,-82],[48,-82],[92,-38],[92,46],[51,81],[-51,81],[-92,46]]
  b.at([0,71,0],[-Math.PI/2,0,0],1,()=>badge(b,cut,46,0x9d927f,'skin',1.65))
  for(const y of [48,94])b.at([0,y,0],[-Math.PI/2,0,0],1,()=>badge(b,cut,3.6,silver,'skin',.58))
  for(let i=0;i<cut.length;i++){
    const p=cut[i],q=cut[(i+1)%cut.length]
    const count=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/10)
    for(let k=0;k<count;k++){
      const [x,z]=mix(p,q,k/count)
      b.cyl(aged,x*.951,96.3,-z*.951,1.29,1.29,1.29,'steel',undefined,6)
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*19
    b.box(i%2?linen:enamel,x,71,84,17,39,5,.81,'paint')
    b.box(charcoal,x,57,87,11,4,.81,0,'steel')
  }
  b.box(black,-9,77,87,34,19,1,.35,'paint')
  b.label([-9,77,87.81],fix,32,17,'flag',decalFlag)
  b.label([21,81,86.95],fix,15,7,'v1',stencil('VIKING 1','#dad4bf','#333e43'))
  // Insulated instruments and ribbon leads on the back of the cabinet.
  for(let i=0;i<4;i++){
    const x=-54+i*27
    b.box(i%2?0x645842:silver,x,102,-17,23,12,46,1.24,'skin')
    blanket(b,[x,108.05,-17],[-Math.PI/2,0,0],22,44,i%2?0xb69c72:0xbebeb1,i+121,'foil',.495)
    for(const t of [0,1])b.wire(t?0xca9446:black,[[x-4,104,2],[x-2,109,12+t*3],[x-13,103,14+t*4],[x-13,98,34]],.97,'foil',10,6)
  }
  b.box(pearl,12,109,32,34,21,20,1,'paint')
  b.label([12,111,42.2],fix,22,9,'sample',stencil('SAMPLE','#3d403f','#ededda'))
  for(let i=0;i<5;i++)b.cyl(black,3+i*5,121,32,1.74,1.74,4,'rubber',undefined,10)
  for(const s of [-1,1]){
    // Sloping folded covers over two RTGs. Light can pass through the
    // open ends, where the circular jacket and foil plumbing are visible.
    b.at([91*s,90,-6],0,1,()=>{
      b.cyl(black,0,0,0,27,27,98,'steel',faceZ,32)
      for(const z of [-45,-36,-21,4,29,44])b.cyl(silver,0,0,z,29.2,29.2,3.72,'aluminium',faceZ,32)
      for(const d of [-1,1]){
        b.bulb(0xb7aa88,[0,0,d*48],[24,23,12],'foil')
        b.cyl(silver,0,0,d*59,9,9,4,'aluminium',faceZ,20)
        b.cyl(charcoal,0,0,d*61,5,5,2,'ebonite',faceZ,12)
        b.wire(0xcb9753,[[0,0,d*63],[-6,-7,d*65],[-24,-15,d*61],[-45*s,-6,d*50]],1.5,'foil',13,8)
      }
      const section=[[-36,0],[-29,27],[-16,35],[12,35],[28,26],[37,6]]
      for(let j=0;j<section.length-1;j++){
        const [x,y]=section[j],[xx,yy]=section[j+1],k=Math.atan2(yy-y,xx-x)
        b.at([(x+xx)/2,(y+yy)/2,0],[0,0,k],1,()=>{
          const w=Math.hypot(xx-x,yy-y)+.58
          b.box(j===3?linen:enamel,0,0,0,w,1.85,105,.56,'paint')
          for(const z of [-47,47]){
            b.box(aged,0,-1,z,w,2.1,2.7,0,'skin')
            b.cyl(silver,0,1,z,1.15,1.15,1.15,'steel',undefined,6)
          }
          b.box(pearl,0,.51,7,w,1.42,2.1,.227,'paint')
        })
      }
      for(const z of [-37,32]){
        rod(b,aged,[32*s,5,z],[10*s,-29,z],1.73,'aluminium')
        rod(b,silver,[10*s,-28,z],[-15*s,-32,z],2.8,'steel')
      }
    })
  }
}
function sampler(b){
  // A deployed, three-tape sample arm with a hinged scoop at its end.
  const pivot=[68,117,62],tip=[194,14,148]
  b.box(aged,66,101,64,24,24,27,1,'skin')
  b.cyl(black,...pivot,12,12,25,'steel',faceZ,20)
  b.cyl(alum,68,117,76,8,8,4,'aluminium',faceZ,12)
  rod(b,black,pivot,tip,3,'steel')
  for(const [x,y,z] of [[-3,-3,0],[1,5,3],[3,0,-4]]){
    const a=pivot.map((v,i)=>v+[x,y,z][i]),d=tip.map((v,i)=>v+[x,y,z][i]*.673)
    rod(b,0xbcb6a9,a,d,1.71,'aluminium',10)
  }
  ferrule(b,pivot,tip,6.94,charcoal,'steel',[.077,.16,.934])
  b.cyl(brass,...tip,6,6,16,'brass',faceZ)
  b.at([202,7,154],-.569,1,()=>{
    b.box(aged,0,-4.1,0,23,2.5,18,.89,'aluminium')
    for(const z of [-8,8])b.box(aged,-3,1,z,17,9,1.3,.44,'steel')
    b.box(black,-9,.6,0,3,9.5,16,0,'rubber')
    for(let i=-2;i<=2;i++)b.box(0x79543c,13,-5,i*3.5,6,1.89,2.41,.3,'paint')
  })
}
const alum=0xbdbbb2
export function viking(){
  return bench('Viking',b=>{undercarriage(b);decks(b);cameras(b);sampler(b)})
}
