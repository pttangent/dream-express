import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {FAN,fanTilt} from './bedroomAir.js'
import {spun,rod,polishedParts} from './bedroomMetal.js'

const sage=0x52746e,teal=0x305957,ivory=0xe2d5b8,chrome=0xd1cec4,
  gold=0xb58a50,rubber=0x2c2925
const TAU=Math.PI*2,Z=[Math.PI/2,0,0]

// Curved sheet-metal blades have pitch and forward rake. Both faces turn
// with the actual shaft. Temporal samples cover a short mechanical shutter
// so a fast rotor does not appear to stop or spin in reverse at 30 FPS.
function blades(parent){
  const rotor=new T.Group();rotor.name='Fan · spun paddles';parent.add(rotor)
  rotor.position.z=.133
  const group=objects(rotor,'Fan paddles')
  const n=26,m=13
  for(let j=0;j<4;j++){
    const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const s=g.attributes.uv.getX(k),t=g.attributes.uv.getY(k)*2-1
      const chord=(.012+.063*Math.sin(.36+2.22*s))*Math.sqrt(1-.99*s**14)
      const r=.027+.173*s
      const theta=.08-.43*s**1.54
      const w=chord*t
      const pitch=.384-.164*s
      const x=r*Math.cos(theta)-w*Math.sin(theta)
      const y=r*Math.sin(theta)+w*Math.cos(theta)
      const z=pitch*w+.009*(1-t*t)*s-.003
      p.setXYZ(k,x,y,z)
    }
    g.computeVertexNormals()
    group.solid(g,0xc9d7be,[0,0,0],[0,0,j*TAU/4],'enamel')
  }
  group.finish();polishedParts(rotor)
  const vane=rotor.children[0]
  const copies=[]
  for(let j=-2;j<=2;j++){
    const curved=j===0?vane:vane.clone()
    if(j!==0){
      curved.material=vane.material.clone();rotor.add(curved)
      curved.userData.analytical=true
    }
    curved.material.transparent=true
    curved.material.depthWrite=false;curved.material.side=T.DoubleSide
    curved.material.forceSinglePass=true;curved.castShadow=false;curved.receiveShadow=true
    curved.renderOrder=2
    copies.push({curved,j})
  }
  return state=>{
    rotor.rotation.z=-state.rotor
    const a=T.MathUtils.smoothstep(state.power,.054,.65)
    for(const {curved,j} of copies){
      curved.rotation.z=.197*state.power*j
      curved.visible=!j||a>.002
      curved.material.opacity=j===0?1.-a*.43:a*(Math.abs(j)===1?.331:.225)
    }
  }
}

export function roomFan(scene,air){
  const root=new T.Group(),turn=new T.Group(),motor=new T.Group()
  root.name='Oscillating floor fan';root.position.set(...FAN)
  root.add(turn);turn.name='Fan · oscillating yoke';turn.add(motor);motor.name='Fan · head'
  motor.rotation.x=-fanTilt
  scene.add(root)
  const y=.022-FAN[1]
  const stand=objects(root,'Fan pedestal')
  // A weighted, stepped base, telescoping post and friction collar.
  spun(stand,rubber,[0,y,0],[[0,.0005],[.182,.0005],[.19,.003],[.19,.014],[0,.014]],'rubber')
  spun(stand,sage,[0,y,0],[[.185,.008],[.198,.012],[.199,.016],[.198,.023],[.191,.032],[.156,.043],[.073,.053],[.047,.066],[.044,.079],[.038,.083],[.036,.122],[.031,.123],[.028,.126],[.028,.621],[.022,.627],[0,.628]],'enamel')
  for(const [h,r] of [[.024,.198],[.115,.037],[.141,.028],[.637,.032]])stand.solid(new T.TorusGeometry(r,.0032,8,56),chrome,[0,y+h,0],[Math.PI*.5,0,0],'nickel')
  stand.cyl(teal,0,y+.619,0,.033,.033,.035,'enamel')
  stand.cyl(chrome,0,y+.775,0,.0185,.0185,.292,'nickel')
  stand.cyl(0x262222,0,-.124,0,.025,.023,.069,'ebonite')
  rod(stand,chrome,[-.017,y+.618,0],[-.043,y+.618,0],.005)
  stand.bulb(ivory,[-.044,y+.618,0],[.006,.012,.012],'enamel')
  const switches=[],keys=new T.Group();keys.name='Fan keys';keys.position.set(0,y+.746,0);keys.rotation.y=2.945;root.add(keys)
  stand.at([0,y+.746,0],2.945,1,()=>{
    // two halves of a moulded case round the post, with a collar at each end
    const half=(w,d,r)=>{const q=new T.Shape();q.moveTo(-w,-d+r);q.absarc(-w+r,-d+r,r,Math.PI,Math.PI*1.5);q.absarc(w-r,-d+r,r,Math.PI*1.5,TAU);q.absarc(w-r,d-r,r,0,Math.PI*.5);q.absarc(-w+r,d-r,r,Math.PI*.5,Math.PI);q.closePath();return q}
    const shell=(w,d,r,y0,y1,c,k)=>stand.solid(new T.ExtrudeGeometry(half(w,d,r),{depth:y1-y0,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelOffset:-.004,bevelSegments:4,curveSegments:10}).rotateX(-Math.PI/2),c,[0,y0,.006],[0,0,0],k)
    shell(.0355,.0300,.013,-.094,.094,teal,'enamel');for(const s of [-1,1]){spun(stand,teal,[0,0,0],s>0?[[.0290,.094],[.0275,.104],[.0235,.112],[.0205,.114]]:[[.0360,-.128],[.0360,-.112],[.0310,-.100],[.0290,-.094]],'enamel');stand.box(0x1c3432,s*.0356,0,.006,.0006,.186,.0010,0,'ebonite')}
    // the face: a frame, a dark channel sunk in it, a line of bright metal round that
    const fr=half(.0290,.0870,.008),slot=new T.Path();slot.moveTo(-.0205,-.0740);slot.lineTo(.0205,-.0740);slot.lineTo(.0205,.0740);slot.lineTo(-.0205,.0740);slot.closePath();fr.holes.push(slot)
    stand.solid(new T.ExtrudeGeometry(fr,{depth:.0050,bevelEnabled:true,bevelThickness:.0012,bevelSize:.0012,bevelOffset:-.0012,bevelSegments:3,curveSegments:8}),0xe4d8bd,[0,0,.0368],[0,0,0],'abs')
    stand.box(0x17191a,0,0,.0366,.0412,.1484,.0016,0,'ebonite');for(const s of [-1,1]){stand.box(chrome,s*.0211,0,.0434,.0012,.1504,.0010,.0003,'nickel');stand.box(chrome,0,s*.0746,.0434,.0434,.0012,.0010,.0003,'nickel')
      stand.at([0,s*.0815,.0430],[Math.PI/2,0,0],1,()=>{stand.cyl(chrome,0,.0004,0,.0026,.0028,.0014,'nickel',[0,0,0],18);stand.box(0x222222,0,.0011,0,.0040,.0003,.0006,0,'ebonite',[0,s*.7,0])})}
    for(const v of [-.0185,.0185,0])stand.box(0x26292a,0,v*2,.0385,.0410,.0011,.0050,0,'ebonite')
    // where the lead goes in, at the back
    stand.cyl(0x211f1d,.012,-.082,-.0265,.0058,.0070,.0140,'rubber',[Math.PI/2,0,0],18)
  })
  const legend=n=>canvasMap(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle=g.fillStyle=n?'#3a3b36':'#f3e6d6';g.lineWidth=11;g.textAlign='center';g.textBaseline='middle';if(n){g.font='bold 92px Arial, Helvetica, sans-serif';g.fillText(String(n),w/2,h/2+5)}else{g.beginPath();g.arc(w/2,h/2,33,0,TAU);g.stroke()}})
  for(let j=0;j<4;j++){
    // a key is a cap on a skirt: dished on top for a finger, its edges worn round
    const g=new T.BoxGeometry(.0392,.0338,.0230,18,16,6),q=g.attributes.position
    for(let i=0;i<q.count;i++){let X=q.getX(i),Y=q.getY(i),Z=q.getZ(i);const hx=.0196,hy=.0169,hz=.0115,r=.0026,cx=T.MathUtils.clamp(X,-hx+r,hx-r),cy=T.MathUtils.clamp(Y,-hy+r,hy-r),cz=Math.min(Z,hz-r),dx=X-cx,dy=Y-cy,dz=Z-cz,l=Math.hypot(dx,dy,Math.max(0,dz))
      if(l>1e-6&&dz>=0){const k=r/Math.max(l,1e-6);X=cx+dx*Math.min(1,k);Y=cy+dy*Math.min(1,k);Z=cz+dz*Math.min(1,k)}if(Z>hz-r-.0001)Z-=.0021*Math.max(0,1-(X/.0165)**2)*Math.max(0,1-(Y/.0140)**2)*1.2-(Y/hy)*.0008;q.setXYZ(i,X,Y,Z)}
    g.computeVertexNormals()
    const button=new T.Mesh(g,new T.MeshPhysicalMaterial({name:'abs',roughness:.34,color:j?0xe9ddc4:0xa92d1c,clearcoat:.18,clearcoatRoughness:.3}))
    button.name='Fan switch '+j;button.userData.controlIndex=j;button.position.y=.0555-.0370*j;button.receiveShadow=true;keys.add(button);switches.push(button)
    const print=new T.Mesh(new T.PlaneGeometry(.0150,.0150),new T.MeshStandardMaterial({name:'Key legend',map:legend(j),transparent:true,depthWrite:false,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}));print.position.set(0,-.001,.0099);print.name='Fan key legend';print.userData.controlIndex=j;button.add(print)
  }
  stand.finish();polishedParts(root)
  const mount=objects(turn,'Fan hinge')
  mount.cyl(sage,0,-.095,0,.026,.028,.072,'enamel')
  for(const s of [-1,1]){
    mount.wire(teal,[[0,-.088,0],[.044*s,-.081,0],[.078*s,-.056,0],[.078*s,0,0]],.009,'enamel',12)
    rod(mount,chrome,[.059*s,0,0],[.087*s,0,0],.012)
    mount.bulb(sage,[.083*s,0,0],[.008,.016,.016],'enamel')
  }
  mount.finish();polishedParts(turn)
  const head=objects(motor,'Fan housing')
  spun(head,sage,[0,0,0],[[0,-.146],[.028,-.144],[.048,-.136],[.063,-.12],[.071,-.091],
    [.071,.039],[.068,.056],[.06,.073],[.044,.078],[.021,.081],[0,.081]],'enamel',Z)
  for(let i=0;i<22;i++){
    const a=TAU*i/22
    head.at([0,0,0],[0,0,a],1,()=>{
      head.box(0x1b2926,0,.0709,-.063,.0065,.0018,.047,.0007,'ebonite')
      head.box(0x1c2825,0,.0709,-.005,.0065,.0018,.032,.0007,'ebonite')
    })
  }
  const clutch=new T.Group()
  clutch.name='Oscillation clutch'
  motor.add(clutch)
  const clutchKnob=objects(clutch,'Oscillation pin')
  clutchKnob.cyl(chrome,0,.082,-.087,.005,.005,.035,'chrome')
  clutchKnob.bulb(ivory,[0,.098,-.087],[.014,.0095,.014],'ebonite')
  clutchKnob.finish()
  for(const mesh of clutch.children)mesh.userData.controlIndex=4
  for(const z of [-.103,.041])head.solid(new T.TorusGeometry(.07,.0028,7,40),gold,[0,0,z],[0,0,0],'brass')
  rod(head,chrome,[0,0,.079],[0,0,.157],.012)
  spun(head,teal,[0,0,.131],[[.029,-.021],[.036,-.02],[.037,.009],[.028,.02],[0,.026]],'enamel',Z)
  // Bent guard spokes, close-spaced retaining rings and four spring catches.
  for(const [r,z,w] of [[.226,.123,.0041],[.226,.14,.0034],[.207,.182,.0022],[.174,.206,.0021],
      [.112,.216,.0018],[.151,.057,.0024],[.038,.219,.0028],[.062,.074,.0035]]){
    head.solid(new T.TorusGeometry(r,w,6,68),chrome,[0,0,z],[0,0,0],'nickel')
  }
  for(let i=0;i<40;i++){
    const angle=i*TAU/40
    head.at([0,0,0],[0,0,angle],1,()=>{
      head.wire(chrome,[[.036,0,.219],[.113,.003,.216],[.174,.003,.206],[.207,.002,.182],
        [.226,0,.141],[.226,0,.123]],.00173,'nickel',13,5)
      if(i%2===0)head.wire(chrome,[[.051,0,.069],[.147,0,.057],[.201,0,.068],[.226,0,.123]],.0016,'nickel',10,5)
      if(i%10===0)head.box(teal,.227,0,.132,.009,.021,.03,.004,'enamel')
    })
  }
  rod(head,ivory,[0,0,.214],[0,0,.228],.041,'enamel',48)
  head.solid(new T.TorusGeometry(.039,.0021,7,44),gold,[0,0,.228],[0,0,0],'brass')
  const label=canvasMap(256,256,(g,w,h)=>{
    g.fillStyle='#24514c';g.fillRect(0,0,w,h)
    g.translate(128,128);g.fillStyle='#f8ebc9';g.textAlign='center';g.font='italic bold 49px Georgia';g.fillText('Orbit',0,8)
    g.font='bold 16px monospace';g.fillText('AIR  •  12',0,42)
    g.strokeStyle='#e7c88a';g.lineWidth=3;g.beginPath();g.ellipse(0,0,96,47,-.36,0,TAU);g.stroke()
  })
  const coin=head.add(new T.CircleGeometry(.0375,42),new T.MeshStandardMaterial({map:label,roughness:.41}))
  coin.position.z=.229;coin.name='Fan badge';coin.receiveShadow=true
  head.finish();polishedParts(motor)
  motor.traverse(o=>{o.castShadow=false})
  turn.traverse(o=>{o.castShadow=false})
  const spin=blades(motor)
  const cord=objects(scene,'Floor fan power lead')
  cord.wire(0x514334,[[1.852,.048,-.689],[1.914,.03,-.754],[2.059,.026,-.666],[2.085,.026,-.519],
    [2.248,.026,-.512],[2.294,.026,-.733],[2.467,.026,-.837],[2.526,.0275,-.963],[2.566,.0275,-1.118],[2.581,.029,-1.18],[2.595,.045,-1.209],
    [2.65,.141,-1.219],[2.665,.317,-1.232]],.00345,'rubber',62)
  cord.box(0xe8d4b3,2.731,.344,-1.232,.016,.114,.078,.004,'paint')
  cord.box(0x483832,2.694,.318,-1.232,.059,.024,.035,.004,'rubber')
  cord.finish()
  function tick(){
    turn.rotation.y=air.state.yaw
    for(const [j,button] of switches.entries()){
      // the one that is down stays down; pressing another lets it up
      const z=air.state.setting===j?.0372:.0440;button.position.z+=(z-button.position.z)*Math.min(1,(air.state.step||1)*26)
    }
    clutch.position.y=air.state.sweeping?-.004:.007
    spin(air.state)
  }
  tick()
  return {root,tick,sweep:.232,press:air.adjust,state:air.state}
}
