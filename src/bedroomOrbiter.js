import * as T from 'three'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
import {rod,spun} from './bedroomMetal.js'
import {bench,stencil,decalFlag,badge,bell,faceX,faceZ} from './bedroomKitBench.js'

// OV-102 / STS-78. Millimetres on the boy's 1:90 model.
// The hull is lofted along +Y with the open sky above +Z. A single 2:1
// development joins on the hidden belly so the glazing wraps around the nose.
const ivory=0xeeeae1,carbon=0x212327,warm=0xe3ddd1,grey=0xa29e96,steel=0x646a70,orange=0xbc5822
const pi=Math.PI,fix=[0,0,0]
const profile=[
  // station, half width, dorsal rise about centre, centre
  [68,27,20,12],[83,32,23,13],[99,32,25,13],[119,31,27,13],[137,30,29,13],
  [179,30,29,13],[285,30,29,13],[337,30,29,13],[352,30,29,13],[362,29.6,29,13],
  [379,29.2,29,13],[390,28.7,28.2,12.4],[398,28.1,26,10.8],[406,27.4,23.7,8.6],
  [414,26.8,20.1,5.2],[423,25,18.6,3.6],[433,21.5,17,2.7],[442,16.8,14,2.6],
  [449,10.3,10.4,3.2],[453,5.3,6,3.5],[454.3,.2,.25,3.5]
]
function fairingMap(){
  return canvasMap(1024,2048,(g,w,h)=>{
    const dark='#222329',r=random(78)
    g.scale(w/200,h/460);g.translate(100,460)
    const rect=(x,y,l,d,c)=>{g.fillStyle=c;g.fillRect(x,-y-d,l,d)}
    const poly=(coords,c)=>{
      g.fillStyle=c;g.beginPath()
      for(const [x,y] of coords)g.lineTo(x,-y)
      g.closePath();g.fill()
    }
    rect(-100,0,200,460,'#f4f0e6')
    for(const s of [-1,1]){
      g.save();g.scale(s,1)
      poly([[57,59],[57,300],[47,347],[43,381],[47,413],[33,433],[23,444],[0,448],[0,460],[100,460],[100,59]],dark)
      rect(30.7,120,.48,227,'#4b4941')
      for(let j=0;j<11;j++){
        const y=131+j*18.79
        rect(30.2,y,1.65,4.15,dark)
        rect(29.8,y,2.23,.47,'#554e44')
        rect(0,y+9,31,.31,'#b2aa98')
      }
      for(let k=0;k<4;k++){
        rect(39+k*1.72,162,.96,8,'#585753')
        rect(39+k*1.72,321,.96,9.3,'#585753')
      }
      rect(4.75,369,5.8,10.94,'#242428')
      rect(6,371,3.44,7.72,'#303c42')
      // Six forward windscreens and the grey gasket against the white tiles.
      const glass=[[[1.1,397],[13.2,396],[14.1,405.1],[2.1,408.7]],
        [[14.8,395.6],[26.5,392.9],[28.7,402],[15.4,405]],
        [[28,392],[38,388],[39.6,396],[30,401]]]
      for(const pane of glass){
        const cx=pane.reduce((s,p)=>s+p[0],0)*.25,y=pane.reduce((s,p)=>s+p[1],0)*.25
        const grow=f=>pane.map(([x,h])=>[cx+(x-cx)*f,y+(h-y)*f])
        poly(grow(1.28),'#202328')
        poly(pane,'#53595a')
        poly(grow(.832),'#172a37')
      }
      for(const [x,y] of [[23,433],[27,429],[13,439],[9,435]]){
        g.beginPath();g.ellipse(x,-y,2,1.36,.332,0,pi*2);g.fillStyle=dark;g.fill()
      }
      g.restore()
      // The crew cabin carries the name. No later blue roundel.
      g.save();g.translate(41*s,-230);g.rotate(s*pi*.5)
      g.fillStyle=dark;g.textAlign='center';g.font='bold 8.6px Arial,Helvetica,sans-serif'
      g.fillText('United States',0,3.2,72)
      if(s>0){g.translate(-51,-5);g.scale(.078,.078);decalFlag(g,244,118)}
      else {g.translate(38,-5);g.scale(.078,.078);decalFlag(g,244,118)}
      g.restore()
      g.save();g.translate(38*s,-368);g.rotate(s*pi*.5)
      g.fillStyle=dark;g.font='bold 5.8px Arial';g.textAlign='center';g.fillText('Columbia',0,2.1,28)
      g.restore()
    }
    rect(-.515,141,1.03,201,'#343333')
    rect(-31,341,62,.82,'#534b41')
    rect(-32,139,64,.89,'#4d4843')
    // Blankets on the doors, finer ceramic tiles by the nose.
    for(let j=0;j<142;j++){
      const y=66+2.86*j
      for(let k=0;k<61;k++){
        const x=-100+(k+.5*(j%2))*3.39
        if(Math.abs(x)<30&&y<339&&y>141&&k%2)continue
        rect(x,y,3.28,2.79,'rgba(82,72,58,'+r()*.087+')')
      }
    }
  })
}

function loft(b){
  const pos=[],uv=[],index=[],N=64
  for(const [k,[y,rx,rz,z]] of profile.entries()){
    for(let j=0;j<=N;j++){
      const angle=(j/N-.5)*2*pi
      const x=rx*Math.sin(angle),cos=Math.cos(angle)
      // A round payload-bay roof and a flatter black belly.
      pos.push(x,y,z+rz*(cos>0?cos:Math.max(-.82,cos*1.11)))
      uv.push(j/N,y/460)
      if(j===0||k===0)continue
      const a=(k-1)*(N+1)+j-1,p=a+N+1
      index.push(a,a+1,p,a+1,p+1,p)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  g.computeVertexNormals()
  const map=fairingMap();map.name='Columbia · cockpit, blankets and name'
  const mat=new T.MeshStandardMaterial({map,roughness:.441,metalness:.028})
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float glass=step(.008,diffuseColor.b-diffuseColor.r);
      roughnessFactor=mix(.446,.129,glass);
    `)
  }
  const m=b.add(g,mat)
  m.name='Columbia · orbiter skin';m.castShadow=m.receiveShadow=true
}

function liftingSurfaces(b){
  for(const s of [-1,1]){
    const outline=[[17,85],[57,85],[129.2,102],[131.25,117],[123,135],[65,213],[56,227],[51,253],[44,285],[36,301],[22,317]]
    const inset=[[22,89],[56,89],[124,105],[125,115],[117,133],[60,209],[53,226],[47,251],[39,283],[29,296],[23,300]]
    const side=pts=>pts.map(([x,y])=>[s*x,y])
    b.at([0,0,-2.54],0,1,()=>badge(b,side(outline),7.57,carbon,'paint',1.03))
    b.at([0,0,1.41],0,1,()=>badge(b,side(inset),1.13,ivory,'paint',.47))
    b.label([s*80,135,2.62],fix,53,29,s===1?'USA':'flag',s===1?stencil('USA','#eee9dd','#151719'):decalFlag)
    b.box(0xd8d3c8,33*s,183,3,6,142,3,1.32,'paint',[0,0,-s*.012])
    // The elevons have a narrow hinge gap and marked hinge blocks.
    rod(b,carbon,[34*s,102,2.44],[125*s,116,2.44],.63,'paint',6)
    for(const k of [43,58,80,94,118]){
      const y=102+(k-34)*.154
      b.box(steel,k*s,y,2.72,3.7,1.74,1,.16,'paint',[0,0,.151*s])
    }
    rod(b,steel,[85*s,97,2.32],[83*s,109,2.32],.45,'steel',6)
    // OMS pods over the two wing roots, pointed forebody and aft vents.
    b.at([s*27,0,24],[0,0,.059*s],1,()=>{
      spun(b,warm,[0,0,0],[[0,66],[12,66],[13.6,69],[13.96,108],[13.72,122],[11,139],[8,153],[5,163],[0,173]],'paint',fix,24)
      b.cyl(carbon,0,68,0,12.4,12.4,5,'paint')
      bell(b,[0,68,0],[3*s,53,3],7.24,3.9,steel)
      for(let j=0;j<4;j++){
        const x=j%2*5-2.5,y=76+6*Math.floor(j/2)
        b.cyl(carbon,x,y,13.79,1.91,2,.65,'paint',faceZ,10)
      }
    })
  }
  b.at([0,0,0],[0,-pi/2,0],1,()=>{
    const tail=[[24,86],[55,71],[100,46],[106,78],[58,137],[39,156],[24,174]]
    badge(b,tail,5.1,carbon,'paint',.82)
    for(const s of [-1,1])b.at([0,0,2.76*s],0,1,()=>{
      badge(b,[[33,93],[95,54],[100,77],[54,132],[36,152]],1.12,warm,'paint',.45)
      rod(b,coal,[86,60,1.05*s],[43,122,1.05*s],.59,'paint',7)
    })
  })
  // Rigid aft plate and the three SSMEs.
  b.box(carbon,0,68,11,54,7,42,2,'paint')
  for(const [x,z] of [[-13,1],[13,1],[0,23]]){
    bell(b,[x,69,z],[x*1.25,41,z],12.62,5.16,0x666d72)
    for(let i=0;i<5;i++){
      const r=11.9-i*.84
      b.solid(new T.TorusGeometry(r,.63,5,20),0x939b9f,[x*(1.222-i*.031),44+i*3.65,z],[pi/2,0,0],'steel')
    }
  }
}
const coal=0x302f2c
function boosterPair(b){
  for(const s of [-1,1])b.at([s*72,0,-38],0,1,()=>{
    bell(b,[0,46,0],[0,0,0],19.1,9.2,0x524c49)
    spun(b,ivory,fix,[[22,13],[28,14],[28.5,17],[26,36],[21,46],[20.6,55],[20.6,449],[20.2,460],
      [18.6,469],[9,491],[4.5,500],[2.1,503],[0,504]],'paint',fix,40)
    for(const [y,r,h,c] of [[16,28.8,4,carbon],[33,26.94,2,grey],[48,21.6,3,carbon],[58,21.1,2,alum],
      [137,21,1.6,coal],[141,21.3,3.2,ivory],[145,21,1.4,coal],[233,21,1.6,coal],[237,21.3,3.2,warm],[241,21,1.4,coal],
      [330,21,1.6,coal],[334,21.3,3.2,warm],[338,21,1.4,coal],[416,21.2,1.3,steel],
      [424,21.2,4,carbon],[441,21.17,1.4,steel],[454,21.06,2.5,carbon],[466,19.7,1,grey]]){
      b.cyl(c,0,y,0,r,r,h,'paint',undefined,40)
    }
    b.box(warm,s*18.14,239,9.43,3,385,4,.65)
    for(const y of [42,354,415]){
      rod(b,ash,[-20*s,y,0],[-35*s,y,-9],4.76,'skin')
      rod(b,grey,[-17*s,y+10,8],[-34*s,y,-7],2.64,'aluminium')
    }
    for(let j=0;j<4;j++)b.at(fix,pi*j*.5+.265,1,()=>{
      b.box(black,0,19,25,6,5,12,.45,'steel')
      b.box(ash,0,3.5,21,5,9,6,.6,'aluminium')
    })
  })
}
const ash=0x75695f,alum=0xb2ada9,black=0x161c20


function tank(b){
  const tan=0xcb6d34
  b.at([0,0,-60],0,1,()=>{
    const profile=[[0,101],[11,102],[29,109],[38,117],[43,128],[46.5,143],[46.5,497],[45.9,517],
      [44,532],[40,549],[35,562],[28,578],[20,593],[10,609],[4.63,615],[0,618]]
    const geom=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),60)
    const colours=[],p=geom.attributes.position,r=random(6403)
    for(let j=0;j<p.count;j++){
      const y=p.getY(j),mult=.945+.096*r()
      const c=new T.Color(y>494?tan:orange).multiplyScalar(mult)
      colours.push(c.r,c.g,c.b)
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.829,metalness:0})
    const m=b.add(geom,mat);m.name='ET · sprayed foam';m.castShadow=m.receiveShadow=true
    for(const y of [137,205,278,355,377,416,494,514])b.cyl(0xb4612d,0,y,0,y<500?46.93:46.42,y<500?46.93:46.42,1.45,'paint',undefined,60)
    for(let k=0;k<60;k++)b.at(fix,k*pi/30,1,()=>{
      b.box(0xb3612c,0,395,46.56,1.26,37,1.21,0)
    })
    b.cyl(alum,0,620,0,1.11,1.92,8,'chrome')
    for(const s of [-1,1]){
      b.wire(s===1?0xd87b3c:0xb9652e,[[s*18,124,36],[s*24,159,41],[s*24,353,41],[s*26,383,41],[s*23,410,39]],s===1?3.1:1.7,'paint',24,9)
      for(const y of [129,347]){
        rod(b,tan,[s*19,y,39],[s*15,y+17,56],3.47,'paint')
        rod(b,tan,[s*16,y+31,36],[s*15,y+17,56],2.65,'paint')
      }
    }
  })
}
// on its own, on the way home
export function orbiterAlone(){return bench('Orbiter',b=>{loft(b);liftingSurfaces(b)})}
export function columbia(){
  return bench('Columbia',b=>{tank(b);boosterPair(b);loft(b);liftingSurfaces(b)})
}
