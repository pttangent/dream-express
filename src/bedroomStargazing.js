import * as T from 'three'
import {objects} from './objects.js'

const telescope={x:1.90,z:-10.414,floor:.022}
const stack={x:2.19,y:.825,z:-5.322}
const glider={x:1.181,y:.63,z:.384}

const V=(x,y,z)=>new T.Vector3(x,y,z)
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
const norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
function axisY(direction){
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(...direction).normalize())
  const e=new T.Euler().setFromQuaternion(q);return [e.x,e.y,e.z]
}
function axisZ(direction){
  const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...direction).normalize())
  const e=new T.Euler().setFromQuaternion(q);return [e.x,e.y,e.z]
}
function prism(points,depth){
  const n=points.length,position=[],normal=[],index=[]
  const area=points.reduce((s,p,i)=>{const q=points[(i+1)%n];return s+p[0]*q[1]-q[0]*p[1]},0)
  const order=[...Array(n).keys()]
  for(const i of order){position.push(points[i][0],depth/2,points[i][1]);normal.push(0,1,0)}
  for(const i of order){position.push(points[i][0],-depth/2,points[i][1]);normal.push(0,-1,0)}
  for(let i=1;i<n-1;i++)index.push(order[0],area>0?order[i+1]:order[i],area>0?order[i]:order[i+1])
  for(let i=1;i<n-1;i++)index.push(n+order[0],n+(area>0?order[i]:order[i+1]),n+(area>0?order[i+1]:order[i]))
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=order[i],c=order[j],dx=points[c][0]-points[a][0],dz=points[c][1]-points[a][1],l=Math.hypot(dx,dz)||1
    const k=position.length/3,nx=dz/l,nz=-dx/l
    position.push(points[a][0],depth/2,points[a][1],points[c][0],depth/2,points[c][1],
      points[c][0],-depth/2,points[c][1],points[a][0],-depth/2,points[a][1])
    normal.push(nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz);index.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setIndex(index);return g
}
function styleBatches(scene){
  const settings={paint:[.38,.03],steel:[.31,.68],polish:[.24,.45],wood:[.45,.02],vinyl:[.48,.04]}
  for(const [key,[roughness,metalness]] of Object.entries(settings)){
    const mesh=scene.getObjectByName('Stargazing collectible '+key)
    if(mesh?.material?.isMeshStandardMaterial){
      mesh.material.roughness=roughness;mesh.material.metalness=metalness;mesh.material.name='stargazing-'+key
    }
  }
}
function addTelescope(b){
  const white=0xe9e4d8,aluminium=0xb6b8b3,black=0x25272a,aged=0x383330
  const brass=0x9a6b3b,blue=0x3f82b5,wood=0x765039,z=telescope.z
  const dir=norm([.88,.475,0]),side=norm([-dir[1],dir[0],0])
  const mount=[telescope.x,1.065,z],tube=[2.10,1.365,z],along=d=>axisY(d)
  const at=(center,distance)=>add(center,mul(dir,distance))
  b.cyl(aged,mount[0],1.035,mount[2],.052,.058,.16,'vinyl')
  b.cyl(aluminium,mount[0],1.119,mount[2],.094,.094,.018,'steel')
  b.cyl(black,mount[0],1.145,mount[2],.041,.041,.032,'vinyl')
  b.cyl(brass,mount[0]-.067,1.126,mount[2]+.012,.012,.012,.038,'polish',[0,0,Math.PI/2],12)
  b.cyl(white,tube[0],tube[1],tube[2],.039,.041,.59,'paint',along(dir),24)
  b.cyl(aged,...at(tube,.30),.055,.055,.035,'vinyl',along(dir),20)
  b.cyl(black,...at(tube,.326),.041,.041,.012,'polish',along(dir),20)
  b.cyl(blue,...at(tube,.337),.036,.036,.007,'lit',along(dir),20)
  b.solid(new T.TorusGeometry(.049,.006,7,20),black,at(tube,.315),axisZ(dir),'vinyl')
  b.cyl(aged,...at(tube,-.30),.048,.048,.024,'vinyl',along(dir),20)
  b.cyl(white,...at(tube,-.36),.031,.031,.11,'paint',along(dir),20)
  b.cyl(black,...at(tube,-.425),.024,.024,.026,'vinyl',along(dir),16)
  b.cyl(black,...at(tube,-.462),.015,.015,.046,'vinyl',along(dir),16)
  b.solid(new T.TorusGeometry(.029,.005,7,16),brass,at(tube,-.372),axisZ(dir),'polish')
  const gearCenter=add(at(tube,-.372),mul(side,.041))
  b.cyl(aged,...gearCenter,.018,.018,.034,'vinyl',axisY(side),14)
  b.solid(new T.TorusGeometry(.022,.005,8,16),brass,add(gearCenter,mul(side,.022)),axisZ(side),'polish')
  const knob=add(gearCenter,mul(side,.040));b.cyl(brass,...knob,.015,.015,.011,'polish',axisY(side),14)
  const sight=add(tube,[0,.082,0])
  b.cyl(black,...sight,.012,.012,.15,'vinyl',along(dir),16)
  b.cyl(blue,...add(sight,mul(dir,.081)),.006,.006,.006,'lit',along(dir),12)
  b.wire(aluminium,[[sight[0]-.024,sight[1]-.035,z],[sight[0]-.024,sight[1]-.005,z]],.006,'steel',8,6)
  b.wire(aluminium,[[sight[0]+.024,sight[1]-.035,z],[sight[0]+.024,sight[1]-.005,z]],.006,'steel',8,6)
  const shaft=add(mount,mul(dir,-.17))
  b.cyl(aluminium,...shaft,.011,.011,.34,'steel',along(dir),12)
  b.cyl(aged,...add(shaft,mul(dir,-.15)),.037,.037,.082,'vinyl',along(dir),18)
  b.solid(new T.TorusGeometry(.039,.006,7,16),brass,add(shaft,mul(dir,-.105)),axisZ(dir),'polish')
  const hub=[telescope.x,.985,z],lower=[telescope.x,.82,z]
  const feet=[[1.56,.045,z-.25],[2.25,.045,z-.21],[1.93,.045,z+.32]]
  const mids=[[1.70,.50,z-.14],[2.10,.50,z-.12],[1.92,.50,z+.17]]
  for(let i=0;i<3;i++){
    b.wire(aluminium,[hub,mids[i],feet[i]],.014,'steel',18,7)
    b.wire(wood,[mids[i],feet[i]],.019,'wood',12,7)
    const leg=norm([feet[i][0]-mids[i][0],feet[i][1]-mids[i][1],feet[i][2]-mids[i][2]])
    b.solid(new T.TorusGeometry(.022,.005,6,12),black,mids[i],axisZ(leg),'vinyl')
    b.cyl(black,...feet[i],.031,.026,.022,'vinyl')
    b.cyl(aluminium,...add(feet[i],[0,.014,0]),.019,.019,.015,'steel')
    b.wire(black,[lower,mids[i]],.008,'vinyl',10,6)
  }
  b.cyl(black,...hub,.042,.042,.035,'vinyl')
  const tray=[telescope.x,.57,z]
  b.solid(prism([[-.245,-.13],[.245,-.13],[0,.255]],.018),aluminium,tray,[0,0,0],'steel')
  const tri=[add(tray,[-.245,0,-.13]),add(tray,[.245,0,-.13]),add(tray,[0,0,.255])]
  for(let i=0;i<3;i++)b.wire(black,[tri[i],tri[(i+1)%3]],.006,'vinyl',8,5)
  for(const [x,zoff] of [[-.14,-.03],[.05,-.01]])b.cyl(brass,telescope.x+x,.595,z+zoff,.014,.014,.012,'polish')
}

function addStack(b){
  const white=0xf0eee5,orange=0xd67431,dark=0x292a2b,blue=0x2e5c87,wood=0x6b4229,brass=0xa47648
  const x=stack.x,y=stack.y,z=stack.z
  b.box(wood,x,y+.018,z,.26,.036,.21,.008,'wood')
  b.box(brass,x,y+.041,z,.16,.008,.12,.003,'polish')
  b.cyl(dark,x,y+.049,z,.034,.034,.012,'vinyl')
  b.cyl(orange,x,y+.222,z,.034,.030,.344,'paint',undefined,20)
  for(const yy of [y+.095,y+.305])b.cyl(white,x,yy,z,.036,.036,.013,'paint')
  for(const sx of [-.062,.062]){
    b.cyl(white,x+sx,y+.219,z,.020,.020,.34,'paint',undefined,16)
    b.cyl(orange,x+sx,y+.072,z,.022,.022,.018,'paint',undefined,16)
    b.cyl(dark,x+sx,y+.054,z,.015,.015,.022,'vinyl',undefined,14)
    b.solid(new T.ConeGeometry(.021,.068,16),white,[x+sx,y+.423,z],[0,0,0],'paint')
    b.solid(new T.TorusGeometry(.021,.004,6,14),dark,[x+sx,y+.355,z],[Math.PI/2,0,0],'vinyl')
  }
  const oz=z+.064
  b.cyl(white,x,y+.211,oz,.017,.013,.28,'paint',undefined,18)
  b.solid(new T.ConeGeometry(.019,.075,16),white,[x,y+.388,oz],[0,0,0],'paint')
  b.solid(prism([[-.018,-.018],[-.105,.015],[-.083,.088],[0,.044]],.012),white,[x,y+.205,oz],[0,0,0],'paint')
  b.solid(prism([[.018,-.018],[.105,.015],[.083,.088],[0,.044]],.012),white,[x,y+.205,oz],[0,0,0],'paint')
  b.box(white,x,y+.305,oz-.008,.014,.095,.05,.002,'paint')
  b.box(dark,x,y+.318,oz+.021,.021,.023,.006,.002,'vinyl')
  for(const yy of [y+.118,y+.132,y+.146])b.cyl(dark,x,yy,oz-.015,.009,.009,.018,'vinyl')
  for(const yy of [y+.205,y+.225])b.box(blue,x,yy,oz+.018,.012,.012,.004,.001,'polish')
  for(const sx of [-.04,.04])b.wire(dark,[[x+sx,y+.08,z],[x+sx*.4,y+.18,oz]],.004,'vinyl',8,5)
  for(const sx of [-.013,0,.013])b.cyl(dark,x+sx,y+.055,oz-.005,.008,.008,.02,'vinyl')
}
function addGlider(b){
  const white=0xf0eee5,orange=0xd67431,dark=0x292a2b,blue=0x2e5c87,wood=0x6b4229
  const x=glider.x,y=glider.y,z=glider.z
  const bodyY=y+.13
  b.box(wood,x,y+.012,z,.082,.024,.064,.004,'wood')
  b.cyl(dark,x,y+.076,z,.009,.009,.106,'vinyl')
  b.cyl(white,x,bodyY,z,.013,.011,.15,'paint',axisZ([0,0,1]),16)
  b.solid(new T.ConeGeometry(.014,.038,14),white,[x,bodyY,z+.094],[Math.PI/2,0,0],'paint')
  b.solid(prism([[-.006,-.045],[-.086,-.018],[-.072,.037],[0,.016]],.008),white,[x,bodyY,z],[0,0,0],'paint')
  b.solid(prism([[.006,-.045],[.086,-.018],[.072,.037],[0,.016]],.008),white,[x,bodyY,z],[0,0,0],'paint')
  b.box(dark,x,bodyY+.018,z-.025,.010,.046,.028,.001,'vinyl')
  b.box(blue,x,bodyY+.005,z+.064,.012,.008,.004,.001,'polish')
  b.box(orange,x,bodyY-.007,z-.058,.032,.012,.008,.002,'paint')
  b.cyl(dark,x,bodyY-.018,z-.073,.006,.006,.014,'vinyl',undefined,12)
}
export function stargazing(scene,p){
  const b=objects(scene,'Stargazing collectible')
  b.finish()
}

