import {rolling,tinRobot,detail} from './toys.js'
import * as T from 'three'
import {objects, canvasMap} from './objects.js'

// Small, original toys for the nostalgia car.  They are deliberately built at
// real scale: the room remains the authority for furniture, walls and carpet.
const KEY = '__dreamcoreChildToys'
const TRACK = {x: .32, z: -.59, rx: .546, rz: .433}
const PLANE = {x: -1.08, y: 2.25, z: -.30, yaw: 1.13, roll: .055}
export const BUS = {x: -.282, y: .022, z: 1.295, yaw: -.45}
const COMIC = {x: -.87, y: .022, z: 1.27}
const ROBOT = {x: 2.278, y: .63, z: 1.231, yaw: -.915}
const TRACK_GAUGE = .088

function darken(hex, amount = .72) {
  const c = new T.Color(hex)
  c.multiplyScalar(amount)
  return c.getHex()
}

function cylinderEuler(direction) {
  const q = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0), new T.Vector3(...direction).normalize()
  )
  return new T.Euler().setFromQuaternion(q)
}

function between(batch, color, a, b, radius, finish = 'steel', segments = 10) {
  const pa = new T.Vector3(...a), pb = new T.Vector3(...b)
  const d = pb.clone().sub(pa)
  const mid = pa.clone().add(pb).multiplyScalar(.5)
  batch.solid(new T.CylinderGeometry(radius, radius, d.length(), segments), color,
    mid.toArray(), cylinderEuler(d.toArray()), finish)
}

// Keep the broad painted areas shared while adding a faint, world-locked
// breakup that survives the baked atlas. It is much cheaper than per-toy maps.
function toyFinish(material, key, amount = .006) {
  const prior = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    prior?.call(this, shader, renderer)
    shader.vertexShader = 'varying vec3 toyWorld;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n\ttoyWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'
    )
    const grain = `
      vec3 toyCoord = toyWorld;
      float toyGrain = sin(toyCoord.x * 28.7 + toyCoord.y * 17.9)
        * sin(toyCoord.z * 24.3 - toyCoord.x * 9.1);
      diffuseColor.rgb *= 1.0 + toyGrain * ${amount.toFixed(5)};
    `
    shader.fragmentShader = 'varying vec3 toyWorld;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>\n${grain}`
    )
  }
  material.customProgramCacheKey = () => `nostalgia-toy-${key}`
  return material
}

function setToyMaterials(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material) return
    const name = o.name || ''
    if (name.endsWith('wood')) {
      o.material = toyFinish(new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .48, metalness: .015,
        clearcoat: .18, clearcoatRoughness: .25, envMapIntensity: .72
      }), 'wood', .010)
    } else if (name.endsWith('steel')) {
      o.material = toyFinish(new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .28, metalness: .62,
        clearcoat: .34, clearcoatRoughness: .16, envMapIntensity: .82
      }), 'steel', .004)
    } else if (name.endsWith('paper')) {
      o.material = toyFinish(new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .76, metalness: 0,
        clearcoat: .03, clearcoatRoughness: .42, envMapIntensity: .46
      }), 'paper', .004)
    } else if (name.endsWith('paint')) {
      o.material = toyFinish(new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .31, metalness: .025,
        clearcoat: .48, clearcoatRoughness: .16, envMapIntensity: .78
      }), 'paint', .005)
    }
    o.castShadow = o.receiveShadow = true
  })
}

function addBiplane(batch) {
  batch.at([0, -.83, .035], [0, 0, PLANE.roll], 1, () => {
    // A tapered, warm varnished fuselage with a rounded nose and a dark
    // recessed pilot seat gives this tiny model the silhouette of a real
    // 1930s biplane rather than a pair of intersecting coloured boxes.
    batch.box(0x9d623b, 0, .010, -.015, .145, .125, .58, .034, 'wood')
    batch.bulb(0xc98d48, [0, -.004, .254], [.087, .067, .105], 'wood')
    batch.box(0xb83b36, 0, .018, .105, .150, .032, .145, .010, 'paint')
    batch.box(0xf1dfb6, 0, .024, .095, .154, .012, .032, .004, 'paint')
    batch.bulb(0x2e3332, [0, .074, -.062], [.052, .026, .064], 'paint')
    batch.box(0x704532, 0, .049, -.098, .052, .018, .060, .007, 'wood')

    // Broad upper and lower wings stay within the requested 1.13 m span.
    batch.box(0xe2b536, 0, .160, -.025, 1.13, .036, .245, .016, 'paint')
    batch.box(0xf0e7c7, 0, .140, -.025, 1.06, .010, .215, .006, 'paint')
    batch.box(0xc53b32, 0, -.082, -.015, .91, .034, .205, .014, 'paint')
    for (const sx of [-.35, .35]) {
      batch.box(0xc43c34, sx, .182, -.025, .066, .010, .255, .006, 'paint')
      batch.box(0xf5e7c7, sx * .78, .183, -.025, .026, .011, .255, .004, 'paint')
      batch.box(0xf0c64b, sx * .78, -.100, -.015, .060, .010, .215, .005, 'paint')
    }
    // Fine ribs and a centre roundel are shallow decals moulded into the wing.
    for (const sx of [-.47, -.23, .23, .47]) {
      batch.box(0xb93b35, sx, .183, -.025, .010, .009, .236, .003, 'paint')
    }
    batch.solid(new T.TorusGeometry(.043, .006, 6, 16), 0xb43a34, [0, .184, -.025], [Math.PI / 2, 0, 0], 'paint')

    // Tailplane and upright fin give the silhouette a period biplane profile.
    batch.box(0xe0b337, 0, .048, -.315, .43, .028, .16, .012, 'paint')
    batch.box(0xf0e2bc, 0, .064, -.315, .34, .010, .13, .004, 'paint')
    batch.box(0xc63d35, 0, .112, -.325, .034, .145, .13, .010, 'paint')
    batch.box(0xf0c64b, 0, .066, -.315, .22, .010, .03, .004, 'paint')

    // Four narrow braces are real metal members between the two wings.
    for (const sx of [-.35, .35]) for (const sz of [-.075, .075]) {
      between(batch, 0x7c5140, [sx, .137, sz], [sx * .86, -.061, sz], .006, 'steel', 7)
    }
    between(batch, 0x805442, [-.47, .160, -.025], [.47, .160, -.025], .005, 'steel', 7)

    // Radial engine star behind a glossy carved wooden propeller. The prop is
    // dropped slightly at the nose so the model has a convincing gentle bank.
    batch.cyl(0x6b4d39, 0, -.010, .355, .087, .087, .055, 'steel', [Math.PI / 2, 0, 0], 12)
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5
      between(batch, 0xd3ad4d, [0, -.010, .395], [Math.cos(a) * .066, -.010 + Math.sin(a) * .066, .395], .009, 'steel', 7)
    }
    between(batch, 0x8c5a35, [0, -.010, .382], [0, -.010, .452], .009, 'steel', 7)
    batch.bulb(0xe5b13f, [0, -.010, .432], [.040, .040, .022], 'paint')
    batch.bulb(0xd4a34a, [0, -.010, .478], [.021, .021, .017], 'wood')

    // Two small undercarriage wheels and their attached forks.
    for (const sx of [-.105, .105]) {
      between(batch, 0x6e4e3b, [sx, -.075, .075], [sx, -.127, .075], .006, 'steel', 7)
      batch.cyl(0x343637, sx, -.145, .075, .034, .034, .017, 'paint', [0, 0, Math.PI / 2], 12)
      batch.bulb(0xc0a45c, [sx, -.145, .087], [.011, .011, .007], 'steel')
    }

    // Threads are tied to the upper wing spars and terminate at y=3.08. Roll
    // compensation keeps both ceiling hooks level while the plane banks.
    const sr = Math.sin(PLANE.roll), cr = Math.cos(PLANE.roll)
    for (const sx of [-.39, .39]) {
      const topY = (.83 - sr * sx) / cr, wingY = .184
      batch.wire(0x7b6758, [[sx, topY, -.035], [sx, (.53 - sr * sx) / cr, -.035], [sx, wingY, -.035]], .0038, 'steel', 12, 5)
      batch.bulb(0x8d6a4c, [sx, topY, -.035], [.012, .009, .012], 'steel')
      batch.bulb(0xa47b58, [sx, wingY, -.035], [.010, .008, .010], 'steel')
    }
  })
}

// Both ceiling pins lie along the local X axis. The miniature can swing
// fore and aft without stretching a thread or sliding either pin.
function hangModel(parent,air){
  const {x,y,z,yaw,roll}=PLANE
  const pivot=new T.Group()
  pivot.position.set(x-.035*Math.sin(yaw),y+.83,z-.035*Math.cos(yaw))
  pivot.rotation.order='YXZ';pivot.rotation.y=yaw
  pivot.name='Suspended biplane'
  parent.add(pivot)
  const batch=objects(pivot,'Flying model')
  addBiplane(batch)
  batch.finish()
  const prop=new T.Group()
  prop.position.set(.01*Math.sin(roll),-.83-.01*Math.cos(roll),.495)
  pivot.add(prop)
  const blades=objects(prop,'Carved propeller')
  for (const a of [.24,.24+Math.PI/2])blades.bulb(0x825032,[0,0,0],[.02,.15,.009],'wood',[0,0,a])
  blades.finish()
  pivot.traverse(mesh=>{mesh.castShadow=false})
  let velocity=0,angle=0,rate=0
  return t=>{
    if(!air||air.reduced)return
    const dt=air.state.step
    const fan=air.sample(x,y,z)
    // Small draft at the canopy even with the fan turned off.
    const lift=-.0052-.0056*Math.sin(1.68*t)-.0031*Math.cos(2.83*t+.76)-.12*fan
    velocity+=dt*((lift-angle)*14.9-velocity*1.46)
    angle+=velocity*dt
    pivot.rotation.x=angle
    rate+=dt*((.32+.28*Math.sin(t*1.71)+fan*19.)-rate)*2.9
    prop.rotation.z=(prop.rotation.z+dt*rate)%(Math.PI*2)
  }
}

function ellipsePoints(rx, rz, y = .058, n = 64) {
  const points = []
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n
    points.push([TRACK.x + rx * Math.cos(a), y, TRACK.z + rz * Math.sin(a)])
  }
  points.push(points[0].slice())
  return points
}

function railPoints(side, y = .058, n = 64) {
  const points = []
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n
    const tx = -TRACK.rx * Math.sin(a), tz = TRACK.rz * Math.cos(a)
    const inv = 1 / Math.max(.001, Math.hypot(tx, tz))
    // Normal to the tangent in the floor plane. This keeps the two rail
    // centre-lines exactly TRACK_GAUGE apart around the whole oval.
    const nx = tz * inv, nz = -tx * inv
    points.push([
      TRACK.x + TRACK.rx * Math.cos(a) + nx * side * TRACK_GAUGE * .5,
      y,
      TRACK.z + TRACK.rz * Math.sin(a) + nz * side * TRACK_GAUGE * .5
    ])
  }
  points.push(points[0].slice())
  return points
}

function addTrack(batch) {
  // Two continuous wooden rails with an exact 8.8 cm toy gauge.
  batch.wire(0x70452d, railPoints(-1), .017, 'wood', 64, 7)
  batch.wire(0x70452d, railPoints(1), .017, 'wood', 64, 7)
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI * 2 / 18
    const px = TRACK.x + TRACK.rx * Math.cos(a)
    const pz = TRACK.z + TRACK.rz * Math.sin(a)
    const tx = -TRACK.rx * Math.sin(a), tz = TRACK.rz * Math.cos(a)
    const inv = 1 / Math.max(.001, Math.hypot(tx, tz))
    const nx = tz * inv, nz = -tx * inv
    const yaw = Math.atan2(-nz, nx)
    // Sleeper long axis is across both rails, not along the track tangent.
    batch.box(0x9a623c, px, .039, pz, .145, .025, .035, .006, 'wood', [0, yaw, 0])
    batch.box(0xc18a54, px, .058, pz, .096, .008, .014, .003, 'paint', [0, yaw, 0])
  }
  // A small brass join plate makes the oval read as assembled toy track.
  batch.solid(new T.TorusGeometry(.045, .006, 6, 16), 0xc49a4c,
    [TRACK.x + TRACK.rx, .061, TRACK.z], [Math.PI / 2, 0, 0], 'steel')
}

function addBus(batch) {
  batch.at([BUS.x, BUS.y, BUS.z], BUS.yaw, 1, () => {
    // 1:36 scale: 21 cm long, 11 cm wide and roughly 7 cm high including
    // wheels. The long side is turned diagonally to the camera.
    batch.box(0xe2b437, 0, .040, 0, .112, .052, .210, .012, 'paint')
    batch.box(0xf2cb4a, 0, .064, -.004, .104, .008, .198, .005, 'paint')
    batch.box(0xc64b36, 0, .026, .103, .100, .012, .016, .003, 'paint')
    // Six black inset windows: three along each long side.
    for (const sx of [-1, 1]) for (const wz of [-.063, 0, .063]) {
      batch.box(0x202c31, sx * .058, .060, wz, .006, .022, .042, .003, 'paint')
    }
    // Front windscreen, grille bars, and two tiny warm lamps are attached to
    // the nose so the miniature reads as a bus rather than a yellow box.
    batch.box(0x24343a, 0, .060, .107, .070, .022, .005, .002, 'paint')
    batch.box(0x323031, 0, .029, .111, .058, .016, .005, .002, 'steel')
    for (const sx of [-.020, 0, .020]) batch.box(0x9e8152, sx, .029, .115, .004, .012, .004, .001, 'steel')
    batch.bulb(0xffdfa0, [-.038, .039, .111], [.009, .009, .004], 'steel')
    batch.bulb(0xffdfa0, [.038, .039, .111], [.009, .009, .004], 'steel')
    for (const sx of [-1, 1]) {
      batch.box(0xc64136, sx * .060, .032, 0, .006, .010, .192, .002, 'paint')
      for (const sz of [-.066, .066]) {
        batch.cyl(0x242728, sx * .061, .014, sz, .014, .014, .009, 'paint', [0, 0, Math.PI / 2], 10)
        batch.bulb(0xd2a13d, [sx * .067, .014, sz], [.004, .004, .004], 'steel')
      }
    }
    batch.box(0xc84136, 0, .067, -.003, .042, .006, .024, .002, 'paint')
    batch.box(0xe9c95a, 0, .071, -.003, .026, .005, .015, .001, 'paint')
  })
}

function addRobot(batch) {
  batch.at([ROBOT.x, ROBOT.y, ROBOT.z], ROBOT.yaw, 1, () => detail(.7, () => tinRobot(batch)))
}

function makeTrainCar(parent, kind, color) {
  const car = new T.Group()
  car.name = `moving-${kind}`
  parent.add(car)
  const batch = objects(car, `Nostalgia ${kind}`)
  detail(.7, () => rolling(batch, kind, TRACK_GAUGE))
  batch.finish()
  return car
}

function addTrain(trainRoot) {
  const points = []
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI * 2 / 32
    points.push(new T.Vector3(TRACK.rx * Math.cos(a), 0, TRACK.rz * Math.sin(a)))
  }
  const curve = new T.CatmullRomCurve3(points, true, 'centripetal', .42)
  return {
    curve,
    cars: [
      {group: makeTrainCar(trainRoot, 'locomotive', 0xc54635), offset: 0},
      {group: makeTrainCar(trainRoot, 'carriage-gold', 0xe3a932), offset: -.051},
      {group: makeTrainCar(trainRoot, 'carriage-red', 0xb95a3d), offset: -.102}
    ]
  }
}

// A two-page spread out of the middle of somebody's flight: on the pad, the last three numbers, away, the coast going by,
// a planet with a ring, who is flying, down on the far side, and the way one walked. Four inks and dots, a little out of register.
function comicTexture() {
  return canvasMap(1024, 684, (g, w, h) => {
    const INK='#22242c',PAPER='#ecdcb4',R='#cf4a34',B='#2f6f9c',Y='#efb93a',D='#23304f',r=(i=>()=>(i=(i*16807)%2147483647)/2147483647)(77)
    const dots=(c,x0,y0,x1,y1,k)=>{g.fillStyle=c;for(let y=y0,j=0;y<y1;y+=6,j++)for(let x=x0+(j%2)*3;x<x1;x+=6){const q=k((x-x0)/(x1-x0),(y-y0)/(y1-y0));if(q>.05){g.beginPath();g.arc(x,y,2.9*Math.sqrt(Math.min(1,q)),0,6.3);g.fill()}}}
    const line=(p,k=3,c=INK,fill)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(fill){g.fillStyle=fill;g.save();g.translate(1.6,1);g.fill();g.restore()}g.strokeStyle=c;g.lineWidth=k;g.lineJoin=g.lineCap='round';if(k)g.stroke()}
    const ring=(x,y,q,fill,k=3)=>{g.beginPath();g.arc(x,y,q,0,6.3);if(fill){g.fillStyle=fill;g.fill()}if(k){g.strokeStyle=INK;g.lineWidth=k;g.stroke()}}
    const stars=(n,W,H)=>{for(let i=0;i<n;i++){g.fillStyle='#f6eccb';const q=.8+1.8*r()*r();g.beginPath();g.arc(W*r(),H*r(),q,0,6.3);g.fill()}}
    const ship=(x,y,a,k,flame)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);if(flame){line([[-11,40],[-20,74],[-7,62],[0,flame],[7,62],[20,74],[11,40]],3,INK,Y);line([[-6,42],[-8,58],[0,flame-22],[8,58],[6,42]],0,INK,R)}
      line([[-17,18],[-36,46],[-17,40]],3,INK,R);line([[17,18],[36,46],[17,40]],3,INK,R);g.beginPath();g.moveTo(0,-62);g.bezierCurveTo(24,-34,22,10,14,42);g.lineTo(-14,42);g.bezierCurveTo(-22,10,-24,-34,0,-62);g.fillStyle='#f4ead0';g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke()
      line([[0,-62],[13,-38],[-13,-38],[0,-62]],3,INK,R);ring(0,-14,8.5,B);g.fillStyle='#22242c55';g.fillRect(6,-30,7,66);g.restore()}
    const PANEL=[
      (W,H)=>{g.fillStyle=D;g.fillRect(0,0,W,H);stars(38,W,H*.7);ring(W*.78,H*.20,24,'#f2e2a8',0);line([[0,H*.84],[W,H*.80],[W,H],[0,H]],3,INK,'#7a4c3a');for(let i=0;i<8;i++)line([[W*.20,H*(.82-i*.075)],[W*.34,H*(.78-i*.075)]],2.4,R);line([[W*.20,H*.84],[W*.20,H*.22]],4,R);line([[W*.34,H*.84],[W*.34,H*.22]],4,R);ship(W*.55,H*.55,0,1.25)},
      (W,H)=>{for(let i=0;i<3;i++){g.fillStyle=[R,Y,B][i];g.fillRect(0,i*H/3,W,H/3+1);dots('#22242c40',0,i*H/3,W,(i+1)*H/3,(x,y)=>y*.8);g.save();g.translate(W/2,(i+.5)*H/3);g.rotate(-.07+i*.06);g.font='900 '+H*.30+'px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.strokeStyle=INK;g.strokeText(3-i,0,4);g.fillStyle='#fbf2d6';g.fillText(3-i,0,4);g.restore()}},
      (W,H)=>{g.fillStyle=Y;g.fillRect(0,0,W,H);for(let i=0;i<22;i++){const a=i/22*6.283;line([[W*.52,H*.5],[W*.52+500*Math.cos(a),H*.5+500*Math.sin(a)],[W*.52+500*Math.cos(a+.13),H*.5+500*Math.sin(a+.13)]],0,INK,'#e2762f')}ship(W*.52,H*.38,.10,1.35,118);for(let i=0;i<15;i++)ring(W*(.02+.07*i),H*(.90+.05*Math.sin(i*2.3)),24+13*r(),'#f4ead0',3);dots('#22242c50',0,H*.86,W,H,(x,y)=>y*.7)},
      (W,H)=>{g.fillStyle='#5a3a34';g.fillRect(0,0,W,H);g.save();g.beginPath();g.ellipse(W*.5,H*.47,W*.42,H*.38,0,0,6.3);g.fillStyle=D;g.fill();g.lineWidth=11;g.strokeStyle='#d8c89a';g.stroke();g.lineWidth=3;g.strokeStyle=INK;g.stroke();g.clip();stars(26,W,H*.5);ring(W*.40,H*1.15,W*.62,B);line([[W*.10,H*.72],[W*.26,H*.60],[W*.36,H*.66],[W*.48,H*.60],[W*.58,H*.74],[W*.44,H*.90],[W*.18,H*.92]],3,INK,'#6a9a5a');line([[W*.02,H*.62],[W*.30,H*.55],[W*.62,H*.60]],7,'#f4ead0');dots('#f4ead070',W*.5,H*.62,W,H,(x,y)=>.5*(1-x)*Math.min(1,y*3));g.restore();for(let i=0;i<10;i++){const a=i/10*6.283;ring(W*.5+W*.455*Math.cos(a),H*.47+H*.415*Math.sin(a),4,'#c9b98a',2)}},
      (W,H)=>{g.fillStyle=D;g.fillRect(0,0,W,H);stars(60,W,H);ring(W*.60,H*.46,H*.27,Y);dots(R,W*.60-H*.27,H*.19,W*.60+H*.27,H*.73,(x,y)=>Math.hypot(x-.5,y-.5)<.47?Math.max(0,x+y*.5-.55):0);g.save();g.translate(W*.60,H*.46);g.rotate(-.32);for(const [q,c] of [[1.9,'#f4ead0'],[1.62,R]]){g.beginPath();g.ellipse(0,0,H*.27*q,H*.27*q*.26,0,-.42,Math.PI+.42);g.lineWidth=9;g.strokeStyle=INK;g.stroke();g.lineWidth=5;g.strokeStyle=c;g.stroke()}g.restore();ship(W*.17,H*.74,1.05,.62,92)},
      (W,H)=>{g.fillStyle=R;g.fillRect(0,0,W,H);dots('#22242c48',0,0,W,H,(x,y)=>.9-1.1*y);line([[W*.02,H],[W*.12,H*.80],[W*.88,H*.80],[W*.98,H]],4,INK,'#f4ead0');ring(W*.5,H*.46,W*.40,'#f4ead0',4);g.save();ring(W*.5,H*.47,W*.30,D,4);g.clip();stars(22,W,H);ring(W*.40,H*.52,5,'#f4ead0',0);ring(W*.60,H*.52,5,'#f4ead0',0);g.beginPath();g.arc(W*.5,H*.555,W*.09,.35,2.8);g.lineWidth=4;g.strokeStyle='#f4ead0';g.stroke();line([[W*.24,H*.34],[W*.38,H*.24]],9,'#ffffff90');g.restore();line([[W*.06,H*.86],[W*.94,H*.86]],3)},
      (W,H)=>{g.fillStyle='#e8c98a';g.fillRect(0,0,W,H*.62);dots(R,0,0,W,H*.62,(x,y)=>y*.75);ring(W*.22,H*.22,16,'#f4ead0');line([[0,H*.62],[W*.2,H*.52],[W*.36,H*.60],[W*.62,H*.50],[W,H*.60],[W,H],[0,H]],3,INK,'#b9744a');for(const [x,y,q] of [[.18,.78,.10],[.82,.72,.08],[.60,.92,.12]]){g.beginPath();g.ellipse(W*x,H*y,W*q,W*q*.36,0,0,6.3);g.fillStyle='#8a5236';g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke()}ship(W*.48,H*.50,-.06,.98);line([[W*.36,H*.70],[W*.60,H*.70]],3)},
      (W,H)=>{g.fillStyle=B;g.fillRect(0,0,W,H*.40);dots('#23304f',0,0,W,H*.40,(x,y)=>1-y);ring(W*.76,H*.17,17,'#5fa0c8');line([[W*.69,H*.17],[W*.76,H*.12],[W*.82,H*.18]],2.4,'#f4ead0');line([[0,H*.42],[W,H*.36],[W,H],[0,H]],3,INK,'#d8b27a');for(let i=0;i<8;i++){const k=i/8,q=1-.72*k;g.save();g.translate(W*(.20+.42*k+(i%2?.045:-.045)*q),H*(.94-.50*k));g.rotate(.35);g.scale(q,q);g.beginPath();g.ellipse(0,0,8.5,17,0,0,6.3);g.fillStyle='#8a5a38';g.fill();for(let j=-2;j<3;j++)line([[-6,j*6],[6,j*6]],2,'#d8b27a');g.restore()}ship(W*.72,H*.36,0,.30)}]
    g.fillStyle=PAPER;g.fillRect(0,0,w,h)
    const rows=[[[.035,.215],[.262,.200]],[[.035,.160],[.207,.255]],[[.535,.215],[.762,.200]],[[.535,.190],[.737,.225]]]
    PANEL.forEach((f,i)=>{const [x,pw]=rows[Math.floor(i/2)][i%2],y=(Math.floor(i/2)%2)?.52:.045,W=pw*w,H=.435*h;g.save();g.translate(x*w,y*h);g.beginPath();g.rect(0,0,W,H);g.save();g.clip();f(W,H);g.restore();g.beginPath();g.rect(0,0,W,H);g.lineWidth=4;g.strokeStyle=INK;g.stroke();g.restore()})
    // cheap paper: gone yellow from the edges in, and dark down the fold
    const v=g.createLinearGradient(0,0,w,0);for(const [k,c] of [[0,'rgba(150,96,40,.30)'],[.06,'rgba(150,96,40,.08)'],[.46,'rgba(80,50,30,.05)'],[.5,'rgba(60,36,22,.50)'],[.54,'rgba(80,50,30,.05)'],[.94,'rgba(150,96,40,.08)'],[1,'rgba(150,96,40,.30)']])v.addColorStop(k,c);g.fillStyle=v;g.fillRect(0,0,w,h)
    for(let i=0;i<5200;i++){g.fillStyle=r()>.5?'rgba(255,246,214,.10)':'rgba(70,44,26,.09)';g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}
  })
}

function addComic(root, batch) {
  // A shallow raised cover lets the paper sit on the carpet without z-fighting.
  batch.at([COMIC.x, COMIC.y, COMIC.z], 0, 1, () => {
    batch.box(0x8e4e3d, 0, .002, 0, .56, .004, .38, .015, 'wood')
  })

  const nx = 6, nz = 4, half = .255, depth = .33
  const position = [], uv = [], index = []
  const addPage = side => {
    const base = position.length / 3
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz
      const x = side < 0 ? -half + u * half : u * half
      const z = (v - .5) * depth
      const y = .006 + .012 * Math.abs(x / half) + .005 * Math.sin(v * Math.PI) * (1 - Math.abs(x / half))
      position.push(x, y, z)
      uv.push(side < 0 ? .03 + u * .45 : .52 + u * .45, 1 - v)
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
      index.push(a, c, b, b, c, d)
    }
  }
  addPage(-1);addPage(1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index);geometry.computeVertexNormals()
  const texture = comicTexture()
  const material = new T.MeshPhysicalMaterial({
    map: texture, color: 0xffffff, roughness: .79, metalness: 0,
    clearcoat: .04, clearcoatRoughness: .42, side: T.DoubleSide,
    envMapIntensity: .38
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(COMIC.x, COMIC.y, COMIC.z)
  mesh.name = 'original-curved-period-comic'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
  return {geometry, material, texture}
}

export function childToys(scene, p, air) {
  if (!scene || typeof scene.add !== 'function' || (p && p.id !== undefined && p.id !== 5)) return () => {}
  const prior = scene.userData?.[KEY]
  if (prior?.tick) return prior.tick

  const root = new T.Group()
  root.name = 'nostalgia-child-toys'
  scene.add(root)
  const staticBatch = objects(root, 'Nostalgia child toys')
  const fly=hangModel(root,air)
  addTrack(staticBatch)

  addRobot(staticBatch)
  const comicResources = addComic(root, staticBatch)
  staticBatch.finish()

  const trainRoot = new T.Group()
  trainRoot.name = 'moving-miniature-steam-train'
  root.add(trainRoot)
  const train = addTrain(trainRoot)
  setToyMaterials(root)

  const tick = t => {
    fly(t)
    const phase = ((Number.isFinite(t) ? t : 0) * .038) % 1
    for (const car of train.cars) {
      const u = (phase + car.offset + 1) % 1
      const point = train.curve.getPointAt(u)
      const tangent = train.curve.getTangentAt(u).normalize()
      car.group.position.set(TRACK.x + point.x, 0, TRACK.z + point.z)
      car.group.rotation.y = Math.atan2(tangent.x, tangent.z)
    }
  }
  tick(0)
  tick.dispose = () => {
    root.removeFromParent()
    comicResources.geometry.dispose()
    comicResources.material.dispose()
    comicResources.texture.dispose()
  }
  if (scene.userData) scene.userData[KEY] = {root, tick}
  return tick
}

export default childToys
