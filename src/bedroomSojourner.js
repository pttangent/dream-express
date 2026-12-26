// 1:2 home-built Pathfinder rover. Match the proportions of JPL's 1996
// integration photo, down to the offsets between the rocker and bogie pins.
// Axle along X, camera pair facing +Z. Baseboard in metres, body in cm.
import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {rod,spun} from './bedroomMetal.js'
import {picture} from './download.js'
import {roverBoard,local} from './kitPlaces.js'
import {random} from './plan.js'

const ivory=0xf8e8c3,alu=0xd0cbc0,ink=0x212024,gold=0xefbb47,copper=0xb36b1d,black=0x1b1814
const blue=0x152443,red=0xbb3624,wheelR=6.39
const axis=[0,0,-Math.PI/2],cross=[Math.PI/2,0,0]
const frame=(b,base,fn)=>b.at(base.slice(0,3),base[3],1,fn)

function spoke(b){
  // Machined shallow dish, rolled lip, motor hub and grip strips. The
  // suspension fixes to the inside of each stub axle.
  spun(b,alu,[0,0,0],[[0,-3.4],[5.91,-3.4],[6.13,-3.26],[6.13,3.2],
    [6.21,3.3],[6.11,3.49],[5.78,3.49],[5.57,3.11],[4.36,2.47],[3.2,2.34],[2.94,2.52],
    [2.79,3.2],[2.49,3.41],[1.58,3.42],[1.4,3.6],[0,3.6]],'aluminium',axis,36)
  b.solid(new T.CylinderGeometry(6.19,6.19,6.35,36,1,true),ink,[0,0,0],axis,'ebonite')
  // The cover is an annulus so that the concave hub remains open.
  for(let j=0;j<32;j++)b.at([0,0,0],[j*Math.PI/16,0,0],1,()=>{
    b.box(0x373435,0,6.261,0,6.22,.241,.221,0,'rubber')
  })
  for(let j=0;j<5;j++)b.at([0,0,0],[2*Math.PI*j/5,0,0],1,()=>{
    b.cyl(0x393636,3.46,1.939,0,.331,.331,.22,'steel',axis,8)
    b.cyl(0x635a4d,3.289,5.58,0,.126,.126,.33,'steel',axis,6)
  })
  b.cyl(0x79684b,3.62,0,0,.531,.531,.207,'steel',axis,8)
  b.box(copper,2.698,-4.19,0,.27,1.056,1.955,0,'brass')
}

function wheels(root){
  // A wheel is instanced once per hub. The matrix combines the rolling
  // phase with the correct outboard facing, including the left wheel set.
  const sample=new T.Group(),b=objects(sample,'Spare wheel')
  spoke(b);b.finish()
  const axle=new T.Group(),copies=[]
  root.add(axle)
  for(const obj of sample.children){
    const m=new T.InstancedMesh(obj.geometry,obj.material,6)
    m.name='Knurled wheel '+obj.name.split(' ').pop()
    m.receiveShadow=true
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(m);copies.push(m)
  }
  const hubs=[]
  for(const s of [-1,1])for(const z of [-22.6,-1.21,22.73])hubs.push([s*20.439,wheelR,z,s])
  const spin=travel=>{
    for(const [i,[x,y,z,s]] of hubs.entries()){
      axle.position.set(x,y,z)
      axle.rotation.set(travel*(s<0?.969:1)/(.005*wheelR),s<0?Math.PI:0,0)
      axle.updateMatrix()
      for(const o of copies)o.setMatrixAt(i,axle.matrix)
    }
    for(const o of copies)o.instanceMatrix.needsUpdate=true
  }
  spin(0)
  return spin
}

function solarDeck(b){
  const outline=[[-17.9,-28.42],[-17.9,-26.4],[-20.4,-26.4],[-20.4,-15.2],[-18.6,-14.44],[-18.6,22.8],
    [-15.7,22.8],[-15.7,27.96],[14.4,27.96],[14.4,26.32],[18.9,26.32],[18.9,-16.96],[20.4,-18.26],[20.4,-26.46],[16.3,-26.46],[16.3,-28.42]]
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
  const base=new T.ExtrudeGeometry(shape,{depth:1.19,bevelEnabled:false})
  base.rotateX(-Math.PI/2);b.solid(base,0x8c7d6c,[0,28.58,0],undefined,'aluminium')
  const map=canvasMap(768,1024,(g,w,h)=>{
    const rng=random(3826)
    g.fillStyle='#b6b09a';g.fillRect(0,0,w,h)
    for(let z=0;z<16;z++){
      for(let x=0;x<12;x++){
        const u=x*64,v=z*64
        g.fillStyle=['#27364c','#14243c','#1d2b43','#142844','#253754'][Math.floor(rng()*5)]
        g.fillRect(u+.85,v+.85,62.3,62.3)
        g.fillStyle='#a7b7d646'
        for(let i=0;i<13;i++)g.fillRect(u+3.2+i*4.83,v+2,.77,60)
        g.fillStyle='#968979';g.fillRect(u+30.5,v+3,1.65,58)
        g.fillStyle='#e0e1dc';g.fillRect(u+29,v-.9,5,4)
      }
    }
    for(let j=1;j<16;j+=6){
      g.fillStyle='#c4a263';g.fillRect(0,63.98*j-1,w,2.6)
    }
  })
  const g=new T.ShapeGeometry(shape),p=g.attributes.position
  for(let k=0;k<p.count;k++)g.attributes.uv.setXY(k,.5+p.getX(k)/41,.5+p.getY(k)/57)
  g.rotateX(-Math.PI/2);g.translate(0,29.797,0)
  const cells=b.add(g,new T.MeshPhysicalMaterial({name:'Photovoltaic cover glass',map,
    metalness:.19,roughness:.21,clearcoat:.46,clearcoatRoughness:.153,envMapIntensity:1.41}))
  cells.receiveShadow=true;cells.name='Sojourner · photovoltaic deck'
  for(let k=0;k<outline.length;k++){
    const a=outline[k],c=outline[(k+1)%outline.length]
    rod(b,k%3===2?ivory:alu,[a[0],29.49,a[1]],[c[0],29.49,c[1]],.228,'steel',6)
    if(Math.hypot(c[0]-a[0],c[1]-a[1])<8)continue
    for(const t of [.13,.356,.671,.85]){
      const x=a[0]+t*(c[0]-a[0]),z=a[1]+t*(c[1]-a[1])
      b.box(t>.8?copper:ink,x,29.07,z,a[0]===c[0]?.48:1.06,1.316,a[1]===c[1]?.48:1.06,0,'paint')
    }
  }
}
function rocker(b,s){
  const x=15.96*s
  const points=[[-22.6,6.39],[-22.6,15.6],[-18.31,16.13],[-11.8,19.203],[-1.21,15.63],[-1.21,6.39]]
  const lever=[[-11.8,19.203],[-5.7,23.2],[-2.41,23.9],[4.7,20.06],[12.24,15.31],[21.307,15.31],[22.73,13.5],[22.73,6.39]]
  for(const [m,chain] of [points,lever].entries()){
    const k=x+1.043*m*s
    for(let j=1;j<chain.length;j++){
      const [az,ay]=chain[j-1],[cz,cy]=chain[j]
      const span=Math.hypot(az-cz,ay-cy)
      b.box(alu,k,(ay+cy)*.5,(az+cz)*.5,1.027,1.738,span+.54,0,'aluminium',[-Math.atan2(cy-ay,cz-az),0,0])
      for(let q=1;q<span-.658;q+=1.46){
        const z=az+(cz-az)*q/span,y=ay+(cy-ay)*q/span
        b.cyl(0x45392d,k+.533*s,y,z,.433,.433,.067,'steel',axis,10)
      }
    }
    b.wire(copper,chain.map(([z,y])=>[k-.74*s,y+.814,z+.1]),.154,'brass',24,5)
  }
  for(const [z,y] of [[-11.8,19.2],[-2.41,23.9],[-22.6,15.21],[-1.21,15.63],[22.73,13.54]]){
    b.cyl(ink,x-.456*s,y,z,1.632,1.632,4.51,'ebonite',axis,16)
    b.cyl(alu,x+1.919*s,y,z,.746,.746,.521,'aluminium',axis,8)
  }
  for(const z of [-22.6,-1.21,22.73]){
    b.cyl(ink,x-.947*s,wheelR,z,1.664,1.664,3.903,'ebonite',axis)
    b.cyl(alu,x-2.52*s,wheelR,z,1.153,1.153,1.257,'aluminium',axis)
    if(z===-1.21)continue
    b.cyl(alu,x,15.684,z,1.309,1.309,1.857,'aluminium')
    b.cyl(black,x,16.812,z,1.08,1.08,.545,'rubber')
    b.wire(black,[[x-1.042*s,16.6,z],[x-1.51*s,12.548,z-1.3],[x-1.91*s,7.36,z-1.84],
      [x-2.533*s,6.39,z]],.237,'rubber',18,5)
  }
}

function rover(group){
  const b=objects(group,'Six wheels')
  // Warm electronics box, foil insulation, bulkhead and electronic housings.
  b.box(gold,0,20.63,0,26.389,13.116,37.115,.757,'brass')
  b.box(ink,0,13.825,0,26.516,.74,36.62,.223,'ebonite')
  b.box(alu,0,27.811,0,26.78,1.576,36.703,.487,'aluminium')
  for(const s of [-1,1]){
    rocker(b,s)
    b.box(0xffd881,13.278*s,20.721,0,.32,12.157,35.44,.143,'brass')
    for(const y of [15.278,25.936])rod(b,copper,[13.522*s,y,-17.84],[13.522*s,y,17.826],.224,'brass',6)
    b.box(black,s*9.41,18.841,20.443,5.315,5.445,4.697,.288,'ebonite')
    b.box(alu,s*9.41,18.841,22.97,4.613,4.753,.423,.175,'aluminium')
    b.cyl(ink,s*9.41,18.841,23.648,1.78,1.88,1.37,'ebonite',cross)
    b.cyl(0x3d647a,s*9.41,18.841,24.353,1.457,1.457,.144,'chrome',cross)
    b.wire(0x433c2f,[[s*10,21,19],[s*13.628,22.669,19.34],[s*13.76,26.753,15],
      [s*13.79,23.675,-2.41],[s*12.998,22.45,-11.14]],.359,'rubber')
    b.wire(copper,[[s*8.831,20.851,20],[s*13.871,20.321,20.32],[s*14.318,25,18.7],[s*13.31,24.63,7]],.231,'brass')
    for(const z of [-22,22])rod(b,alu,[s*12,26.002,z*.71],[s*17.235,28.736,z],.39,'aluminium')
  }
  // Front hazard sensors and the stowed APXS head at the rear.
  b.box(ink,0,18.41,19.468,17.37,2.477,2.245,0,'ebonite')
  for(let j=-2;j<=2;j++)b.cyl(0x8f2d19,j*3.29,18.509,20.816,.671,.671,.737,'polish',cross)
  b.box(ink,0,22.027,-19.709,8.22,5.46,3.85,.417,'paint')
  for(const s of [-1,1]){
    rod(b,alu,[s*3.4,21.4,-20],[s*2.85,18.723,-28.611],.684,'aluminium')
    rod(b,alu,[s*3.222,24.522,-20],[s*2.85,23.235,-28.927],.618,'aluminium')
  }
  b.cyl(0x26201c,0,21.1,-28.141,4.259,4.19,5.41,'ebonite',cross)
  b.cyl(alu,0,21.1,-31.998,3.926,3.926,2.279,'aluminium',cross)
  b.cyl(ink,0,21.1,-33.341,1.93,1.913,.532,'ebonite',cross)
  solarDeck(b)
  // The UHF whip is deployed on the model. A small flex harness returns
  // under the chamfer in the solar deck.
  b.box(gold,-16.07,28.016,24.643,3.286,1.202,5.349,0,'brass')
  b.wire(alu,[[-16.713,28.387,24.646],[-16.411,32.185,24.621],[-17.172,36.247,23.994],
    [-17.398,40.511,24.107]],.194,'aluminium')
  rod(b,alu,[-17.398,40.511,24.107],[-17.74,66.231,24.26],.162,'aluminium',8,.092)
  b.cyl(ink,-17.4,40.273,24.107,.448,.449,1.98,'rubber',undefined,10)
  b.bulb(ivory,[-17.74,66.231,24.26],.332,'paint')
  b.finish()
  group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}})
  return wheels(group)
}


// On the floor Dad has put down an offcut of birch plywood so the wheels
// can turn without jamming. All six contacts travel with the moving chassis.
function testBench(parent,ref){
  const b=objects(parent,'Run number three')
  frame(b,roverBoard,()=>{
    b.box(0xcd9354,0,.005,0,.699,.010,.814,.002,'wood')
    const grain=canvasMap(862,981,(g,w,h)=>{
      const rand=random(672)
      g.fillStyle='#ad824f';g.fillRect(0,0,w,h)
      for(let j=0;j<3600;j++){
        const x=rand()*w,y=rand()*h
        g.strokeStyle=rand()>.5?'#532a1919':'#e7c69e28';g.lineWidth=rand()*1.5;g.beginPath()
        g.moveTo(x,y);g.bezierCurveTo(x+2,y-40,x-1,y-69,x+2,y-rand()*154);g.stroke()
      }
      for(let k=0;k<3;k++)for(const side of [-1,1]){
        const start=270+side*127+rand()*18
        g.strokeStyle='#312e2a20';g.lineWidth=rand()*12+3;g.beginPath()
        g.moveTo(start,114);g.quadraticCurveTo(start-9,716,start+28+k*21,946);g.stroke()
      }
      g.font='23px monospace';g.fillStyle='#584639'
      for(let i=0;i<=38;i++){
        g.fillRect(0,34+24*i,i%5?19:29,2)
        if(i%5===0)g.fillText(2*i,36,42+24*i)
      }
      g.fillStyle='#212d4166';g.fillRect(250,50,2,879)
      g.fillStyle='#efd89b';g.fillRect(50,809,417,39)
      for(let j=0;j<8;j++)g.fillRect(54+j*48,81,29,9)
      g.fillStyle='#3d3634';g.font='31px Bradley Hand, cursive'
      g.fillText('FINISH',326,841)
      g.fillStyle='#344460';g.fillText('test 3',525,811)
      g.strokeStyle='#973728';g.lineWidth=6;g.beginPath()
      g.moveTo(252,617);g.lineTo(288,691);g.lineTo(345,768)
      g.lineTo(335,714);g.moveTo(345,768);g.lineTo(293,755);g.stroke()
    })
    const tile=b.add(new T.PlaneGeometry(.693,.811).rotateX(-Math.PI/2).translate(0,.0103,0),
      new T.MeshStandardMaterial({map:grain,roughness:.685}))
    tile.name='Course · tire marks';tile.receiveShadow=true
    b.at([.208,.0104,-.206],-.104,1,()=>{
      b.box(0x292f42,0,.012,0,.198,.024,.273,.003,'paper')
      b.box(0xead1a2,0,.026,0,.195,.005,.268,.001,'paper')
      const map=canvasMap(558,728,(g,w,h)=>{
        g.fillStyle='#e5d5ad';g.fillRect(0,0,w,h)
        g.drawImage(ref.image,37,26,484,605)
        g.font='bold 36px Georgia,serif';g.fillStyle='#463526';g.fillText('SOJOURNER',30,683)
        g.font='22px monospace';g.fillText('MARS   /   JPL',338,681)
        g.strokeStyle='#973c22';g.lineWidth=6;g.beginPath();g.ellipse(394,559,66,62,-.3,0,6.3);g.stroke()
      })
      const page=b.add(new T.PlaneGeometry(.188,.252).rotateX(-Math.PI/2).translate(0,.02895,0),
        new T.MeshStandardMaterial({map,roughness:.612}))
      page.name='Photocopy · rover assembly';page.receiveShadow=true
    })
    b.at([.186,.017,.075],.232,1,()=>{
      b.cyl(0xd4a148,0,0,0,.005,.005,.145,'enamel',cross,6)
      b.cyl(0xc9beb2,0,0,-.077,.0053,.0053,.012,'steel',cross,12)
      b.cyl(0xa25f53,0,0,-.088,.005,.005,.011,'rubber',cross,12)
      b.cyl(0xeed6a6,0,0,.081,.001,.005,.019,'wood',cross,6)
      b.cyl(0x2c2a23,0,0,.091,0,.0014,.004,'steel',cross,6)
    })
    for(const [x,z] of [[.122,.041],[.132,.067],[.22,.196],[.153,.173]]){
      b.solid(new T.TorusGeometry(.0071,.00148,6,14),alu,[x,.012,z],cross,'steel')
    }
    b.at([.262,.011,.154],.076,1,()=>{
      b.box(0x1c2023,0,.009,0,.062,.018,.101,.003,'ebonite')
      for(const s of [-1,1]){
        const y=.016
        b.cyl(copper,s*.015,y,.026,.012,.012,.026,'brass',cross)
        b.cyl(0x393a3d,s*.015,y,-.013,.012,.012,.052,'polish',cross)
      }
      for(const s of [-1,1])b.wire(s<0?red:ink,[[s*.015,.016,-.05],[.035,.009,-.076],[.052,.003,-.09+s*.018],[.039,.003,-.131+s*.012]],.0015,'rubber',12,5)
    })
  })
  b.finish();ref.dispose()
}

function groundShadows(group){
  const map=canvasMap(512,512,(g,w,h)=>{
    g.fillStyle='#100b07'
    function shadow(x,z,sx,sz,alpha){
      g.save();g.translate(w*(.5+x/61),h*(.5+z/81))
      g.scale(w*sx/61,h*sz/81)
      const k=g.createRadialGradient(0,0,0,0,0,1)
      k.addColorStop(0,'rgba(28,16,8,'+alpha+')');k.addColorStop(.5,'rgba(28,16,8,'+alpha*.71+')');k.addColorStop(1,'rgba(28,16,8,0)')
      g.fillStyle=k;g.fillRect(-1,-1,2,2);g.restore()
    }
    shadow(0,0,30,40,.62)
    for(const s of [-1,1])for(const z of [-22.6,-1.21,22.73]){
      shadow(20.439*s,z,8.82,9.62,.63);shadow(20.439*s,z,5,4,.86)
    }
  })
  const obj=new T.Mesh(new T.PlaneGeometry(61,81).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  obj.name='Rolling contact';obj.position.y=.072;obj.raycast=()=>{};group.add(obj)
}
export async function pathfinder(scene,air){
  const ref=new T.Texture(await picture('bedroom/missions/sojourner.jpg'));ref.needsUpdate=true
  testBench(scene,ref)
  const root=new T.Group()
  root.name='Pathfinder · test 3';root.userData.freelyMoving=true
  scene.add(root);root.scale.setScalar(.005)
  const wheelTravel=rover(root)
  groundShadows(root)
  let phase=-1
  function place(d){
    const R=1.294,steer=d/R
    root.position.set(...local(roverBoard,-.142+R*(1-Math.cos(steer)),.0104,-.171+R*Math.sin(steer)))
    root.rotation.y=roverBoard[3]+steer
    wheelTravel(d)
    root.userData.travel=d
  }
  place(0)
  function tick(){
    if(phase<0)return
    phase+=air.state.step
    const d=T.MathUtils.smoothstep(phase,0,2.41)-T.MathUtils.smoothstep(phase,3.26,5.84)
    place(d*.316)
    if(phase>5.84)phase=-1
  }
  return {root,tick,sweep:.45,maxRange:3.02,
    press(){
      if(phase<0&&!air.reduced)phase=0
      return {message:'試跑第三次，還是會左偏。爸爸說週日一起調。',tone:'switch'}
    }
  }
}
