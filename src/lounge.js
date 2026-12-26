import * as T from 'three'
import {objects,canvasMap} from './objects.js'

// Nostalgia room furniture lives in this module so the room shell can stay
// deliberately spare.  Coordinates are metres in the same Y-up train space as
// Plan: the camera starts at z=3.35 and looks towards the door at z=-15.
const FLOOR_Y=.012
const SIDEBAR=[-1.32,.50,.52]
const SOFA=[-1.42,.47,-2.55]

function obstacle(p,x0,z0,x1,z1){
  if(!p?.obstacles)return
  p.obstacles.push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)])
}

function addMesh(parent,geometry,material,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1],name=''){
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(...pos);mesh.rotation.set(...rot);mesh.scale.set(...scale)
  mesh.castShadow=mesh.receiveShadow=true
  if(name)mesh.name=name
  parent.add(mesh)
  return mesh
}

function standard(color,options={}){
  return new T.MeshStandardMaterial({color,roughness:.78,metalness:.02,...options})
}

function roundedBox(w,h,d,r=0.03){
  // RoundedBoxGeometry is imported indirectly by objects.js.  A bevelled
  // rectangular prism here is less expensive and still gives the soft, used
  // 1990s furniture silhouette when the bevel is represented by edge strips.
  return new T.BoxGeometry(w,h,d)
}

function carpetPattern(){
  const tex=canvasMap(768,768,(g,w,h)=>{
    g.fillStyle='#214637';g.fillRect(0,0,w,h)
    // Subtle, uneven thread flecks keep the green from reading as a flat
    // videogame plane underneath the much stronger flower clusters.
    let seed=918273
    const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    for(let i=0;i<3000;i++){
      const x=rnd()*w,y=rnd()*h
      g.fillStyle=rnd()<.5?'rgba(65,105,76,.24)':'rgba(12,34,25,.22)'
      g.fillRect(x,y,1+rnd()*2,1+rnd()*2)
    }
    const petals=['#d89182','#d8ae79','#e1c07c','#c86f74','#e9d1a2','#b77477']
    const leaves=['#6d966b','#86a876','#527d5a','#9aa864']
    for(let row=0;row<18;row++)for(let col=0;col<18;col++){
      const x=20+col*43+(row%2)*11+(rnd()-.5)*19
      const y=18+row*43+(rnd()-.5)*17
      const scale=.65+rnd()*.55
      const n=3+Math.floor(rnd()*3)
      for(let k=0;k<n;k++){
        const a=k*Math.PI*2/n+(rnd()-.5)*.35
        const px=x+Math.cos(a)*8*scale,py=y+Math.sin(a)*8*scale
        g.save();g.translate(px,py);g.rotate(a+.5)
        g.fillStyle=petals[Math.floor(rnd()*petals.length)]
        g.beginPath();g.ellipse(0,0,5.2*scale,2.8*scale,0,0,Math.PI*2);g.fill();g.restore()
      }
      g.fillStyle='#e6cf9b';g.beginPath();g.arc(x,y,2.3*scale,0,Math.PI*2);g.fill()
      // Two tiny leaves make each motif read as a flower rather than random
      // pink pixels when the room is viewed from a distance.
      for(let k=0;k<2;k++){
        const a=(k?1:-1)*(.55+rnd()*.25)
        g.save();g.translate(x+Math.cos(a)*12*scale,y+Math.sin(a)*12*scale);g.rotate(a)
        g.fillStyle=leaves[Math.floor(rnd()*leaves.length)]
        g.beginPath();g.ellipse(0,0,6*scale,2.5*scale,0,0,Math.PI*2);g.fill();g.restore()
      }
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=8
  return tex
}

function mapCarpet(scene,p){
  if(!scene?.traverse)return false
  let mapped=false
  scene.traverse(o=>{
    if(!o.isMesh||o.name!=='carpet'||!o.geometry?.attributes?.position)return
    const m=Array.isArray(o.material)?o.material[0]:o.material
    if(!m)return
    const pos=o.geometry.attributes.position
    const local=new Float32Array(pos.count*2)
    const xmin=-(p?.width||4.64)*.5,xmax=-xmin
    const zmin=p?.front??-15,zmax=p?.back??4
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i)
      // A deliberate over-scale gives the dense micro-flower repeat seen in
      // the reference instead of a few large decorative blooms.
      local[i*2]=((x-xmin)/Math.max(.001,xmax-xmin))*3.35
      local[i*2+1]=((z-zmin)/Math.max(.001,zmax-zmin))*15.1
    }
    // Preserve architecture's atlas uv (the baked transport shader samples it)
    // and put only the visible floral map on Three's native secondary channel.
    // Texture.channel=1 resolves to the uv1 attribute in Three r187.
    o.geometry.setAttribute('uv1',new T.BufferAttribute(local,2))
    m.map=carpetPattern();m.map.channel=1;m.color.set(0xffffff);m.roughness=.96;m.metalness=0
    m.needsUpdate=true;m.userData.carpetMap=m.map
    mapped=true
  })
  return mapped
}

function addSideboard(root,b){
  const {box,cyl,bulb,wire}=b
  // Recede and soften the foreground mass so the aisle remains visible from
  // the starting camera, while keeping the lamp/plants in the reference's
  // left-hand foreground composition.
  b.at([-.16,-.01,-.08],0,.92,()=>{
  // Worn pink laminate cabinet with a slightly mismatched top and brass pulls.
  box(0xd98b9b,-1.32,.49,.52,1.20,.83,.60,.045,'paint')
  box(0xf1b0b0,-1.32,.945,.52,1.32,.105,.68,.025,'paint')
  box(0xaf6578,-1.32,.115,.52,1.12,.08,.55,.018,'paint')
  // Two front-facing doors/drawers and their little brass pulls are visible
  // from the camera, unlike a side-only divider treatment.
  for(const x of [-1.63,-1.01]){
    box(0xc67886,x,.47,.836,.54,.62,.026,.009,'paint')
    box(0xe2a1a8,x,.73,.855,.040,.040,.034,.008,'paint')
    cyl(0xa87951,x,.70,.873,.018,.018,.032,'steel',[Math.PI/2,0,0],12)
  }
  // Four short legs keep the cabinet from becoming a solid wall-like block.
  for(const x of [-1.81,-.83])for(const z of [.30,.74])
    box(0x76503d,x,.075,z,.095,.19,.095,.016,'wood')
  // The lamp's shade and neck are separate so the bulb glow reads through
  // the shade edge rather than as a flat yellow polygon.
  cyl(0xffd48c,-1.30,1.36,.52,.18,.37,.48,'lit',[0,0,0],24)
  cyl(0x6f4c38,-1.30,1.10,.52,.028,.028,.22,'steel',[0,0,0],12)
  bulb(0xffe9a8,[-1.30,1.30,.52],.075,'lit')
  box(0xb77b5b,-1.30,1.55,.52,.13,.055,.13,.018,'wood')

  // A late-afternoon plant in a terracotta pot, with a smaller trailing plant
  // and a hand-arranged daisy bunch beside it.
  plant(root,b,-1.72,1.00,.56,.53,0x2e694b,0xb65848)
  plant(root,b,-.98,.98,.56,.39,0x3f7851,0xa95b4b)
  for(let i=0;i<7;i++){
    const x=-1.01+(i%3)*.12+(i>3?.03:0),z=.39+(i%2)*.08
    const y=1.13+(i%3)*.035
    wire(0x47774e,[[x,.97,z],[x+(i%2?.035:-.03),1.07,z+.01],[x+(i%2?.05:-.04),y,z]],.011,'fabric',12,5)
    flower(b,[x+(i%2?.05:-.04),y,z],i%2?0xf2d272:0xf0c6a3,.032)
  }
  // Cup of blunt wax crayons: intentionally crooked and child-sized.
  cyl(0xd8d0a8,-.79,1.12,.45,.115,.115,.22,'paint',[0,0,0],18)
  cyl(0x9e7b50,-.79,1.235,.45,.09,.09,.022,'wood',[0,0,0],18)
  const crayonCols=[0xd65a55,0x4c83a4,0x6da164,0xe5b94d,0xa56ba2]
  for(let i=0;i<5;i++){
    const a=(i-2)*.13
    cyl(crayonCols[i],-.79+Math.sin(a)*.02,1.34,.45+Math.cos(a)*.02,.014,.014,.27,'paint',[a,0,(i-2)*.025],10)
    bulb(crayonCols[i],[-.79+Math.sin(a)*.02,1.485,.45+Math.cos(a)*.02],.015,'paint')
  }
  })

  // A low daisy pot sits on the floor just forward of the cabinet, echoing the
  // yellow flower cluster in the reference and giving the left foreground a
  // grounded counterweight to the tall lamp.
  cyl(0xa84e43,-1.88,.14,.94,.16,.21,.25,'paint',[0,0,0],18)
  cyl(0x6f452f,-1.88,.275,.94,.115,.13,.035,'wood',[0,0,0],16)
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9, ex=-1.88+Math.cos(a)*(.11+.035*(i%3)), ez=.94+Math.sin(a)*(.11+.035*(i%2))
    const ey=.31+.11*(i%4)
    wire(0x47774e,[[-1.88,.285,.94],[-1.88+(ex+1.88)*.45,.39, .94+(ez-.94)*.45],[ex,ey,ez]],.009,'fabric',12,5)
    flower(b,[ex,ey,ez],i%3?0xf0cf61:0xe9b94f,.046)
  }
}

function plant(root,b,x,y,z,height,leafColor,potColor){
  const {cyl,bulb,wire}=b
  cyl(potColor,x,y+.08,z,.13,.16,.17,'paint',[0,0,0],16)
  cyl(0x65422f,x,y+.18,z,.09,.11,.055,'wood',[0,0,0],16)
  const top=y+.20+height
  const greens=[leafColor,0x4a8152,0x5f915a,0x789b61,0x356c49]
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9+.25
    const level=.26+(i%5)*.14
    const lean=.055+level*.13+(i%2)*.022
    const ex=x+Math.cos(a)*lean,ez=z+Math.sin(a)*lean,ey=y+.20+height*level
    wire(0x3d6948,[[x,y+.19,z],[x+(ex-x)*.44,y+.22+height*level*.46,z+(ez-z)*.44],[ex,ey,ez]],.010,'fabric',14,5)
    // Narrow, staggered leaves with different heights and roll angles avoid
    // the old six-disc silhouette and read as a real houseplant at a glance.
    bulb(greens[i%greens.length],[ex,ey,ez],[.105-(i%3)*.012,.032+(i%2)*.009,.058+(i%2)*.011],'fabric',[0,a+.4,(i%2?.34:-.27)])
  }
  bulb(0x6b8e52,[x,top+.015,z],.055,'fabric')
}

function flower(b,pos,color,size=.04){
  const {bulb}=b
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5
    bulb(color,[pos[0]+Math.cos(a)*size*.62,pos[1],pos[2]+Math.sin(a)*size*.62],[size*.46,size*.24,size*.46],'fabric',[0,a,0])
  }
  bulb(0xe8b456,[pos[0],pos[1]+.008,pos[2]],size*.22,'paint')
}

function sofa(root,b){
  const {box,bulb}=b
  const x=-1.42,z=-2.55
  // Sofa faces the aisle (+X), leaving the centre line and the slide clear.
  box(0x6d5144,x,.34,z,.76,.27,1.48,.05,'fabric')
  box(0x7e5d4c,x-.02,.54,z,.69,.20,1.29,.055,'fabric')
  box(0x634b42,x-.30,.95,z,.19,.78,1.48,.05,'fabric')
  box(0x714f45,x-.02,.83,z- .66,.70,.55,.17,.045,'fabric')
  box(0x714f45,x-.02,.83,z+ .66,.70,.55,.17,.045,'fabric')
  // Two sagging cushions break the model's symmetry and make the sofa look
  // occupied by years of use without adding a person.
  bulb(0x9b6958,[x-.04,.69,z-.32],[.26,.10,.31],'fabric',[.06,-.10,.10])
  bulb(0x81705b,[x-.04,.70,z+.31],[.26,.10,.31],'fabric',[-.04,.12,-.08])
  // Frayed piping along the front edge.
  for(const zz of [z-.52,z,z+.52])bulb(0xb47c59,[x-.38,.68,zz],.022,'paint')
}

function blanket(root){
  const mat=standard(0xb56b38,{roughness:.92})
  const w=1.52,d=.94,nx=12,nz=8
  const verts=[],uv=[],idx=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/nz
    const x=.23+(u-.5)*w
    const z=.20+(v-.5)*d
    const edge=Math.min(u,1-u,v,1-v)
    const fold=Math.sin(u*19+v*3.7)*.028+Math.sin(v*22-u*4.1)*.021+Math.sin((u+v)*11)*.017
    const ridge=Math.exp(-Math.pow((u-.62)*5.2,2))*Math.sin(v*12)*.056
    // Keep every fold a few millimetres above the carpet face (y=.021). The
    // low points remain visible, but never z-fight with the floral surface or
    // acquire black underside triangles.
    const lift=Math.max(.026,.036+Math.max(0,Math.min(1,edge*8))*fold+ridge)
    verts.push(x,lift,z);uv.push(u,v)
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d0=c+1
    idx.push(a,c,b,b,c,d0)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=addMesh(root,g,mat,[0,0,.0],[0,0,0],[1,1,1],'rumpled amber blanket')
  // A darker hem and a single rolled corner provide the readable silhouette
  // from the camera's eye height.
  const hem=standard(0x87502f,{roughness:.96})
  addMesh(root,new T.TorusGeometry(.16,.018,6,18),hem,[.87,.052,.54],[Math.PI/2,0,0],[2.2,.8,1.0],'blanket rolled hem')
  return m
}

function wallFrame(b,side,y,z,w=.50,h=.62,accent=0xc1865a){
  const {box}=b,x=side*2.185
  box(0x5e4030,x,y,z,.058,h+.12,w+.12,.018,'wood')
  box(0xd9b98e,x-side*.035,y,z,.026,h,w,.006,'paint')
  box(accent,x-side*.056,y,z,.018,h-.09,w-.09,.003,'paint')
  box(0xf0d6aa,x-side*.068,y+.07,z-.04,.01,.05,w-.20,.002,'paint')
}

function wallDetails(root,b){
  const {box,bulb,cyl,wire}=b
  // Frames occupy the masonry bays between windows; none is placed over a
  // real aperture. The distant pair also gives the room a lived-in endpoint.
  wallFrame(b,-1,1.65,-8.82,.47,.62,0xc98272)
  wallFrame(b,1,1.65,-8.82,.47,.62,0x73938a)
  wallFrame(b,-1,1.53,-14.10,.42,.56,0xd5a75d)
  wallFrame(b,1,1.53,-14.10,.42,.56,0x8f6f78)
  // Small brass pendants / sconces are sparse and low-power, like old hallway
  // night lights. They sit in wall gaps rather than competing with the ceiling.
  for(const side of [-1,1])for(const z of [-3.72,-10.02]){
    const x=side*2.12
    cyl(0x9c6a3e,x,1.91,z,.07,.07,.042,'steel',[0,0,Math.PI/2],16)
    bulb(0xffc878,[x+side*.045,1.89,z],.065,'lit')
    box(0xb47a44,x+side*.035,1.89,z,.025,.20,.14,.01,'steel')
  }
  // A framed needlepoint and a trailing wall plant at the far end make the
  // architecture read as a home rather than a decorated empty corridor.
  const x=-1.76,z=-12.65
  box(0x80553e,x,1.48,z,.08,.54,.82,.012,'wood')
  for(let i=0;i<5;i++){
    const xx=x-.01, yy=1.30+i*.09
    box([0xb16b60,0xd09d70,0x6f8f72,0xb77a86,0x8b9b6b][i],xx,yy,z,.02,.055,.66,.003,'fabric')
  }
  for(let i=0;i<3;i++)wire(0x527652,[[1.95,1.46+i*.07,-12.35],[2.03,1.38-i*.06,-12.53],[2.08,1.22-i*.12,-12.68]],.012,'fabric',16,5)
}

function planGlow(p){
  if(!p?.material)return
  if(!p.materials?.lampGlow)p.material('lampGlow',0xffb35d,'plain',.24,0,[9.5,4.4,1.35])
  // Proxy solids are included in the light bake but omitted by architecture's
  // runtime construct(), leaving the real lamp meshes to lounge(scene,p).
  const before=p.faces?.length||0
  p.box('lampGlow',[-1.30,1.32,.52],[.32,.32,.22],{proxy:true})
  // Keep this metadata available to a host that wants to inspect the source of
  // the warm contribution while debugging a bake.
  if(p.extras&&!p.extras.some(e=>e.kind==='lounge-lamp'))p.extras.push({kind:'lounge-lamp',faces:before})
}

/**
 * Add the floor treatment and collision rectangles. Call before p.finish().
 * Existing wood/tile floor remains underneath the carpet so its perimeter and
 * baked geometry stay valid, while this top face receives the new atlas light.
 */
export function loungePlan(p){
  if(!p)return p
  if(!p.materials?.carpet)p.material('carpet',0x214637,'carpet',.95,0)
  // A thin box with only its top face gives the carpet a valid +Y bake face and
  // keeps it just above the shell floor without introducing a collision solid.
  p.box('carpet',[0,FLOOR_Y,-5.5],[Math.min(4.58,p.width-.06),.018,18.92],{show:'Y',charts:'Y'})
  planGlow(p)
  obstacle(p,-2.02,.02,-.70,.98) // pink sideboard
  obstacle(p,-1.84,-3.66,-.84,-1.98) // old sofa
  return p
}

/**
 * Build lounge furnishings after architecture/receivers have been constructed.
 * Returns a world-tick callback for the same contract as other prop modules.
 */
export function lounge(scene,p){
  if(!scene||typeof scene.add!=='function')return ()=>{}
  const root=new T.Group();root.name='nostalgia-lounge-furnishings';scene.add(root)
  const b=objects(root,'Nostalgia lounge')
  addSideboard(root,b)
  sofa(root,b)
  wallDetails(root,b)
  b.finish()
  blanket(root)

  // Ensure the floral map is installed on the actual constructed Plan face;
  // this preserves the baked atlas light while giving the carpet local UVs.
  mapCarpet(scene,p)

  // Real lights are intentionally strongest in the foreground and fall off
  // before the slide/door, matching the reference's warm-to-dark depth.
  const lamp=new T.PointLight(0xffa45e,1.45,3.8,2.0)
  lamp.position.set(-1.36,1.20,.44);lamp.castShadow=true;lamp.shadow.mapSize.set(512,512);lamp.shadow.bias=-.0002
  root.add(lamp)
  for(const [x,z] of [[-2.04,-3.72],[2.04,-3.72],[-2.04,-10.02],[2.04,-10.02]]){
    const light=new T.PointLight(0xffb26c,.13,1.4,2)
    light.position.set(x,1.91,z);root.add(light)
  }

  return ()=>{}
}

export default lounge
