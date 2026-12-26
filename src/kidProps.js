import {hangClouds,cloudCoating} from './mouldedClouds.js'
import * as T from 'three'
import {objects} from './objects.js'
import {merry,RIDE} from './merry.js'
import {shoes} from './shoes.js'
import {RACK} from './pitPhysics.js'

// Kidcore props intentionally live in their own module.  The room shell,
// ball sea, slide, lamps and padded walls are owned elsewhere; this file only
// supplies the small play-centre objects that sit in the gaps between them.
// Coordinates are world metres, with the same y-up, -Z aisle as Plan.

const KEY = '__dreamcoreKidProps'
const ROOM_HALF = 2.32
const CEILING = 3.72

const TUBE_POINTS = [
  [-1.43, 2.53, -6.42],
  [-1.39, 2.59, -7.26],
  [-1.27, 2.67, -8.28],
  [-1.10, 2.70, -9.28],
  [-0.98, 2.65, -10.25],
  [-0.91, 2.60, -11.16]
]

// where along the overhead tube it is closed to the eye: see addOverheadTube
export const JUNCTION = [.385, .545], MOUTH = [.905, 1]
export const NET_FRONT = {x: -1.30, y: .42, z: -8.93, w: 1.02, d: .70, h: 1.38}
// Keep the straight centre walk-through clear.  These two distant toys sit in
// the left lane; their outermost geometry ends at x≈-.64, leaving the 0.216 m
// player radius clear of the [-.42,+.42] aisle even at the obstacle edge.
const SPIRAL = {x: -.90, z: -9.73}
export const CASTLE = {x: 1.38, z: -13.17, w: 1.10, d: .82, h: 1.62, y: .38}

function darken(hex, amount = .74) {
  const c = new T.Color(hex)
  c.multiplyScalar(amount)
  return c.getHex()
}

function addPlanMaterial(p, name, hex, kind = 'paint', rough = .5, metal = 0) {
  if (p?.materials && !p.materials[name] && typeof p.material === 'function') {
    p.material(name, hex, kind, rough, metal)
  }
}

function obstacle(p, x0, z0, x1, z1) {
  if (!p?.obstacles) return
  const a = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]
  const found = p.obstacles.some(o => Math.abs(o[0] - a[0]) < .01 && Math.abs(o[1] - a[1]) < .01 && Math.abs(o[2] - a[2]) < .01 && Math.abs(o[3] - a[3]) < .01)
  if (!found) p.obstacles.push(a)
}

function cylinderEuler(direction) {
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...direction).normalize())
  return new T.Euler().setFromQuaternion(q)
}

// A very small amount of spatial breakup keeps the large shared batches from
// reading as flat swatches.  This is deliberately a shader nudge, not a
// painted highlight: the real ceiling and probe still provide the reflections.
function microFinish(material, key, amount = .006) {
  const prior = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    prior?.call(this, shader, renderer)
    // decorate() supplies dWorld for every lit prop.
    if(key==='tube')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float sideFresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
      diffuseColor.a=.256+.48*sideFresnel;
      outgoingLight=totalDiffuse+totalSpecular/diffuseColor.a;
      #include <opaque_fragment>
    `)
    const grain = `
      vec3 kidcoreCoord = dWorld;
      float kidcoreGrain = sin(kidcoreCoord.x * 31.7 + kidcoreCoord.y * 19.3)
        * sin(kidcoreCoord.z * 23.1 - kidcoreCoord.x * 7.9);
      diffuseColor.rgb *= 1.0 + kidcoreGrain * ${amount.toFixed(5)};
    `
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>\n${grain}`
    )
  }
  material.customProgramCacheKey = () => `kidcore-${key}`
  return material
}

function between(batch, color, a, b, radius, finish = 'polish', segments = 12) {
  const pa = new T.Vector3(...a), pb = new T.Vector3(...b)
  const dir = pb.clone().sub(pa)
  const mid = pa.clone().add(pb).multiplyScalar(.5)
  batch.solid(new T.CylinderGeometry(radius, radius, dir.length(), segments), color, mid.toArray(), cylinderEuler(dir), finish)
}

function setBatchMaterials(group) {
  group.traverse(o => {
    if (!o.isMesh || !o.material) return
    const name = o.name || ''
    if (name.includes('cloud sculptures')) {
      o.material=cloudCoating()
      o.castShadow = o.receiveShadow = true
      return
    }
    if (name.endsWith('fabric')) {
      o.material = new T.MeshStandardMaterial({
        vertexColors: true,
        color: 0xffffff,
        roughness: .86,
        metalness: 0,
        transparent: true,
        opacity: .72,
        depthWrite: false,
        side: T.DoubleSide
      })
      o.castShadow = false
      o.receiveShadow = true
      return
    }
    if (name.endsWith('polish')) {
      o.material = microFinish(new T.MeshPhysicalMaterial({
        vertexColors: true,
        color: 0xffffff,
        roughness: .22,
        metalness: .055,
        clearcoat: .62,
        clearcoatRoughness: .12,
        envMapIntensity: 1.08
      }), 'polish', .0035)
      o.castShadow = o.receiveShadow = true
    }
  })
}

// Things in this room give a little when somebody is on them. `code` moves a vertex of a batch
// that is already in room coordinates; the light and the shadow follow by themselves.
function flex(material, key, uniforms, head, code) {
  const prior = material.onBeforeCompile, old = material.customProgramCacheKey()
  material.onBeforeCompile = function (shader, renderer) {
    prior?.call(this, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = head + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code)
  }
  material.customProgramCacheKey = () => old + '-flex-' + key
}
const TUBE_HEAD = 'uniform vec4 uCrawl;uniform float uSwing;\n'
const TUBE_FLEX = `
  float off=(position.z-uCrawl.x)/.40,under=exp(-off*off);
  float hang=sin(3.14159*clamp((-6.42-position.z)/4.74,0.,1.));
  transformed.y-=uCrawl.y*under;
  transformed.x+=uCrawl.z*under+uSwing*(.35+.65*hang);`
const NET_HEAD = 'uniform vec4 uDents[4];uniform float uBillow;\n'
const NET_FLEX = `
  vec2 at=vec2((position.x-(${(NET_FRONT.x-NET_FRONT.w/2).toFixed(3)}))/${NET_FRONT.w.toFixed(3)},(position.y-${NET_FRONT.y.toFixed(3)})/${NET_FRONT.h.toFixed(3)});
  if(position.z>${(NET_FRONT.z+NET_FRONT.d/2-.09).toFixed(3)}){
    // tied all round: the rope gives in the middle and not at the rail
    vec2 e=smoothstep(vec2(0.),vec2(.17),at)*(1.-smoothstep(vec2(.83),vec2(1.),at));
    float give=e.x*e.y,deep=0.;
    for(int i=0;i<4;i++){vec2 d=(position.xy-uDents[i].xy)/uDents[i].w;deep+=uDents[i].z*exp(-dot(d,d));}
    transformed.z-=give*(deep+uBillow);
    transformed.y-=give*(.42*deep);
  }else if(position.x>${(NET_FRONT.x+NET_FRONT.w/2-.09).toFixed(3)}){
    float v=clamp((${(NET_FRONT.z+NET_FRONT.d/2).toFixed(3)}-position.z)/${NET_FRONT.d.toFixed(3)},0.,1.);
    transformed.x+=.7*uBillow*sin(3.14159*v)*sin(3.14159*clamp(at.y,0.,1.));
  }`

function addOverheadTube(root, batch) {
  const points = TUBE_POINTS.map(p => new T.Vector3(...p))
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal', .42)
  const geometry = new T.TubeGeometry(curve, 64, .335, 20, false)
  const material = microFinish(new T.MeshPhysicalMaterial({
    color: 0xf0c7d0,
    roughness: .14,
    metalness: .025,
    clearcoat: .86,
    clearcoatRoughness: .075,
    transparent: true,
    opacity: .46,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 1.08
  }), 'tube', .0045)
  const tube = new T.Mesh(geometry, material)
  tube.name = 'kidcore-overhead-curved-play-tube'
  tube.castShadow = false
  tube.receiveShadow = true
  tube.renderOrder = 2
  root.add(tube)
  const hoops = objects(root, 'Kidcore tube hoops')

  // Bright ABS hoops break up the glaze and make the curved tunnel legible at
  // the target camera distance.  They are merged into the polish batch.
  const ribGeo = new T.TorusGeometry(.335, .024, 8, 24)
  const ribColours = [0xffd14f, 0xe895ae, 0x8bcbd9, 0xf0a965]
  const ribCount = 12
  for (let i = 0; i < ribCount; i++) {
    const t = .06 + i * .88 / (ribCount - 1)
    const pos = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t).normalize()
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), tangent))
    const rib = ribColours[i % ribColours.length]
    hoops.solid(ribGeo.clone(), rib, pos.toArray(), e, 'polish')
  }
  ribGeo.dispose()

  // The wide ribs are only the coloured skin.  A recessed elastomer gasket at
  // each service join and a small set of socket-head screws make the tube read
  // as joined HDPE sections instead of a row of floating rings.
  const gasketGeo = new T.TorusGeometry(.309, .013, 8, 24)
  const collarGeo = new T.TorusGeometry(.334, .014, 8, 24)
  for (const t of [.11, .89]) {
    const pos = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t).normalize()
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), tangent))
    hoops.solid(gasketGeo.clone(), 0x9a617e, pos.toArray(), e, 'polish')
    hoops.solid(collarGeo.clone(), 0xf0b7c7, pos.toArray(), e, 'polish')

    let side = new T.Vector3(0, 1, 0).cross(tangent)
    if (side.lengthSq() < .0001) side.set(1, 0, 0)
    side.normalize()
    const up = tangent.clone().cross(side).normalize()
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const radial = side.clone().multiplyScalar(a).add(up.clone().multiplyScalar(b)).normalize()
      const screwPos = pos.clone().addScaledVector(radial, .342)
      hoops.solid(new T.CylinderGeometry(.014, .014, .010, 8), 0xb27c91,
        screwPos.toArray(), cylinderEuler(radial.toArray()), 'polish')
    }
  }
  gasketGeo.dispose()
  collarGeo.dispose()

  // Two lengths of it are moulded in one colour and cannot be seen into: the junction one climbs in at,
  // over the net, and the mouth. What rolls in the tube comes out of the first and goes away by the second.
  for (const [a, b, colour] of [[...JUNCTION, 0xf0a965], [...MOUTH, 0xffd14f]]) {
    const part = new T.CatmullRomCurve3(Array.from({length: 9}, (_, i) => curve.getPointAt(a + (b - a) * i / 8)))
    hoops.solid(new T.TubeGeometry(part, 26, .3445, 40, false), colour, [0, 0, 0], [0, 0, 0], 'polish')
    const inner = new T.TubeGeometry(part, 26, .3235, 40, false), order = inner.index.array
    for (let i = 0; i < order.length; i += 3) { const k = order[i]; order[i] = order[i + 1]; order[i + 1] = k }
    const N = inner.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1
    hoops.solid(inner, darken(colour, .55), [0, 0, 0], [0, 0, 0], 'polish')
    for (const t of [a, b]) {
      const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), curve.getTangentAt(t).normalize()))
      hoops.solid(new T.TorusGeometry(.335, .0185, 14, 48), darken(colour, .90), curve.getPointAt(t).toArray(), e, 'polish')
    }
  }

  // Three darker paired collars are the visible joinery on the long bend;
  // they stay within the existing rib envelope and share the polished batch.
  const joinGeo = new T.TorusGeometry(.329, .009, 8, 24)
  for (const t of [.30, .52, .74]) {
    const pos = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t).normalize()
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), tangent))
    hoops.solid(joinGeo.clone(), 0xa56681, pos.toArray(), e, 'polish')
  }
  joinGeo.dispose()

  hoops.finish()

  // The tunnel hangs from three warm padded feet; the feet are visible beneath
  // the net and keep the installation grounded without blocking the aisle.
  const feet = [
    [-1.76, -6.68, 2.38],
    [-1.60, -8.80, 2.48],
    [-0.72, -10.76, 2.35]
  ]
  for (const [x, z, yTop] of feet) {
    batch.cyl(0xe6aa81, x, (yTop + .035) * .5, z, .045, .045, yTop - .035, 'polish', [0, 0, 0], 12)
    batch.box(0xf1ca8d, x, .064, z, .21, .075, .25, .028, 'polish')
  }
  return curve
}

// A taut, woven safety net with a gentle bow. Alternate the rope depth
// at each knot. Both crossing threads are sampled on the same surface.
function webbing(batch,spec,angle,width,colour){
  const {x,y,z,h,w,d}=spec
  const left=angle!==0
  const base=left?[x+(angle>0?w:-w)/2,0,z]:[x,0,z+d/2]
  batch.at(base,angle,1,()=>{
    const nx=Math.ceil(width/.061),ny=Math.ceil((h-.123)/.062)
    function point(i,j,over){
      const u=i/nx,v=j/ny
      const load=.043*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
      return [width*(u-.5)+.006*Math.sin(j*.27)*Math.sin(u*3.14),
        y+.064+v*(h-.066)-.21*load,load+.005+.003*over*((i+j)%2?1:-1)]
    }
    for(let i=1;i<nx;i++)batch.wire(colour,Array.from({length:ny+1},(_,j)=>point(i,j,1)),.0037,'fabric',ny,4)
    for(let j=1;j<ny;j++)batch.wire(colour,Array.from({length:nx+1},(_,i)=>point(i,j,-1)),.0036,'fabric',nx,4)
    for(let k=0;k<=nx;k+=2){
      for(const h0 of [y+.064,y+h]){
        batch.solid(new T.TorusGeometry(.028,.004,5,11),colour,[width*(k/nx-.5),h0,0],[0,Math.PI*.5,0],'fabric')
      }
    }
  })
}

function paddedDeck(batch,spec,tint){
  const {x,y,z,w,d}=spec
  const height=y-.012
  batch.box(0x5d818f,x,.065,z,w+.076,.101,d+.076,.027,'polish')
  batch.box(tint,x,height*.5+.072,z,w+.068,height-.045,d+.068,.046,'polish')
  batch.box(0xffd370,x,y+.027,z,w+.078,.075,d+.086,.032,'polish')
  batch.box(0x88c4bc,x,y+.061,z,w-.012,.032,d-.012,.014,'polish')
  for(const s of [-1,1]){
    batch.box(0xf8bc83,x+s*(w*.5+.034),y-.056,z,.013,.013,d-.044,.005,'polish')
    batch.box(0xf8bc83,x,y-.056,z+s*(d*.5+.034),w-.044,.013,.013,.005,'polish')
  }
}

function addSafetyNet(root, batch, spec, netColor = 0xf0e3d1) {
  const {x, y, z, w, d, h} = spec
  const yTop = y + h
  const x0 = x - w / 2, x1 = x + w / 2
  const z0 = z - d / 2, z1 = z + d / 2
  const frame = [0xf4ba79, 0xe99bb0, 0xf2d059, 0x92cdd8]
  for (const [i, px] of [x0, x1].entries()) {
    batch.cyl(frame[i], px, (y + yTop) * .5, z0, .035, .035, h, 'polish', [0, 0, 0], 12)
    batch.cyl(frame[i + 2], px, (y + yTop) * .5, z1, .035, .035, h, 'polish', [0, 0, 0], 12)
  }
  for (const yy of [y + .06, yTop]) {
    batch.cyl(0xf1ce80, x, yy, z0, .022, .022, w, 'polish', [0, 0, Math.PI / 2], 10)
    batch.cyl(0xf1ce80, x, yy, z1, .022, .022, w, 'polish', [0, 0, Math.PI / 2], 10)
    batch.cyl(0xe6a0af, x0, yy, z, .022, .022, d, 'polish', [Math.PI / 2, 0, 0], 10)
    batch.cyl(0xe6a0af, x1, yy, z, .022, .022, d, 'polish', [Math.PI / 2, 0, 0], 10)
  }

  paddedDeck(batch,spec,0xde6980)
  const rope=objects(root,'Kidcore climbing net')
  webbing(rope,spec,0,w,netColor)
  webbing(rope,spec,Math.PI/2,d,netColor)
  rope.finish()
  // A short row of padded steps connects the raised platform to the tube.
  for(let j=0;j<4;j++){
    const sx=x-.223+j*.127
    batch.box([0xe9634f,0xffbf48,0x8dddb0,0x8a9ed7][j],sx,y+.138+.166*j,z-.029*j,.487,.18,.39,.041,'polish')
  }
}

function addClimbingSpiral(batch) {
  const {x, z} = SPIRAL
  batch.cyl(0xe58e83, x, .213, z, .171, .182, .39, 'polish')
  between(batch, 0xf1c84f, [x, .38, z], [x, 1.92, z], .028, 'polish', 10)
  batch.cyl(0xe9b1a0, x, .40, z, .20, .20, .08, 'polish', [0, 0, 0], 16)
  batch.solid(new T.TorusGeometry(.17, .012, 8, 24), 0xd88983, [x, .445, z], [Math.PI / 2, 0, 0], 'polish')
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    batch.bulb(0xb77872, [x + Math.cos(a) * .145, .478, z + Math.sin(a) * .145], [.014, .010, .014], 'polish')
  }
  const points = []
  const turns = 1.52
  for (let i = 0; i <= 44; i++) {
    const q = i / 44
    const a = q * Math.PI * 2 * turns + .24
    const r = .190 - q * .026
    points.push([x + Math.cos(a) * r, .46 + q * 1.31, z + Math.sin(a) * r])
  }
  batch.wire(0xd94f59, points, .043, 'polish', 52, 8)
  // The golden wear stripe follows the handrail's radial normal, rather than
  // a fixed world-Z offset, so it stays seated on the red extrusion through
  // the whole turn and never appears as a detached second cable.
  batch.wire(0xffc34d, points.map(p => {
    const dx = p[0] - x, dz = p[2] - z
    const inv = 1 / Math.max(.0001, Math.hypot(dx, dz))
    return [p[0] + dx * inv * .008, p[1], p[2] + dz * inv * .008]
  }), .010, 'polish', 52, 5)
  // Both ends are socketed into the centre pole.  This tiny pair of returns
  // makes the spiral read as a supported climbing rail, not a floating helix.
  between(batch, 0xd94f59, points[0], [x, .45, z], .043, 'polish', 10)
  between(batch, 0xd94f59, points.at(-1), [x, 1.90, z], .043, 'polish', 10)
  for (const yy of [.90, 1.46]) {
    batch.solid(new T.TorusGeometry(.037, .007, 8, 20), 0xe9b1a0, [x, yy, z], [Math.PI / 2, 0, 0], 'polish')
  }
}

function addCastle(batch) {
  const {x, z, w, d, h, y} = CASTLE
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
  const posts = [0xf1bd66, 0xe69bb0, 0x8ac8d5, 0xf0c455]
  for (const [i, px] of [x0, x1].entries()) {
    batch.cyl(posts[i], px, y + h * .5, z0, .031, .031, h, 'polish', [0, 0, 0], 12)
    batch.cyl(posts[i + 2], px, y + h * .5, z1, .031, .031, h, 'polish', [0, 0, 0], 12)
  }
  for (const yy of [y + .05, y + h]) {
    batch.cyl(0xe8b263, x, yy, z0, .020, .020, w, 'polish', [0, 0, Math.PI / 2], 10)
    batch.cyl(0xe8b263, x, yy, z1, .020, .020, w, 'polish', [0, 0, Math.PI / 2], 10)
    batch.cyl(0xe39aac, x0, yy, z, .020, .020, d, 'polish', [Math.PI / 2, 0, 0], 10)
    batch.cyl(0xe39aac, x1, yy, z, .020, .020, d, 'polish', [Math.PI / 2, 0, 0], 10)
  }
  paddedDeck(batch,CASTLE,0x6198bd)
  webbing(batch,CASTLE,-Math.PI/2,d,0xf2dace)
  // Moulded panels surrounding an arched crawl-through opening.
  const frame=new T.Shape()
  frame.moveTo(-w/2,0);frame.lineTo(-.28,0);frame.lineTo(-.28,.586)
  frame.absarc(0,.586,.28,Math.PI,0,true)
  frame.lineTo(.28,0);frame.lineTo(w/2,0);frame.lineTo(w/2,h-.03)
  frame.lineTo(-w/2,h-.03);frame.closePath()
  for(const sign of [-1,1]){
    const hole=new T.Path()
    hole.absarc(sign*.216,1.234,.147,0,Math.PI*2,true)
    frame.holes.push(hole)
  }
  const facade=new T.ExtrudeGeometry(frame,{depth:.047,bevelEnabled:true,bevelThickness:.014,bevelSize:.013,bevelSegments:3,curveSegments:26})
  batch.solid(facade,0xffc459,[x,y+.02,z1-.048],[0,0,0],'polish')
  for(const sign of [-1,1]){
    batch.solid(new T.TorusGeometry(.151,.021,9,42),0xf38f87,[x+sign*.216,y+1.254,z1+.009],[0,0,0],'polish')
    for(let k=0;k<4;k++)batch.box(0xffd887,x+sign*.41,y+.19+k*.211,z1+.009,.187,.052,.027,.013,'polish')
  }
  const arch=[[x-.282,y+.05,z1],[x-.282,y+.432,z1]]
  for(let j=0;j<=24;j++)arch.push([x-.282*Math.cos(Math.PI*j/24),y+.606+.282*Math.sin(Math.PI*j/24),z1])
  arch.push([x+.282,y+.432,z1],[x+.282,y+.05,z1])
  batch.wire(0xe7777a,arch,.032,'polish',52,10)
  batch.box(0x70b8bb,x,y+.48,z0,w,.84,.053,.026,'polish')
  batch.box(0x8acaab,x1,y+.48,z,.052,.84,d,.024,'polish')
  // Soft corner sleeves distribute the load into the floor and upper rails;
  // they are deliberately centred on the existing posts rather than added as
  // detached decorative caps.
  for (const [i, px] of [x0, x1].entries()) for (const pz of [z0, z1]) {
    batch.cyl(darken(posts[i + (pz === z1 ? 2 : 0)], .86), px, y + .055, pz,
      .055, .055, .11, 'polish', [0, 0, 0], 12)
    batch.cyl(darken(posts[i + (pz === z1 ? 2 : 0)], .90), px, y + h - .045, pz,
      .048, .048, .09, 'polish', [0, 0, 0], 12)
  }
  const roof = new T.ConeGeometry(.72, .26, 4, 1, false)
  batch.solid(roof, 0xe8a1b3, [x, y + h + .13, z], [0, Math.PI / 4, 0], 'polish')
  const apex = [x, y + h + .26, z]
  const roofCorners = [
    [x - .49, y + h + .015, z - .49], [x + .49, y + h + .015, z - .49],
    [x + .49, y + h + .015, z + .49], [x - .49, y + h + .015, z + .49]
  ]
  for (let i = 0; i < roofCorners.length; i++) {
    const a = roofCorners[i], b = roofCorners[(i + 1) % roofCorners.length]
    between(batch, 0xc97b91, a, b, .010, 'polish', 8)
    between(batch, 0xd5879c, apex, a, .008, 'polish', 8)
  }
  batch.bulb(0xffd260, [x, y + h + .30, z], [.065, .065, .065], 'polish')
  batch.solid(new T.TorusGeometry(.065, .010, 8, 20), 0xc8838d, [x, y + h + .295, z], [Math.PI / 2, 0, 0], 'polish')
}

function buildProps(scene) {
  const root = new T.Group()
  root.name = 'kidcore-play-centre-small-props'
  scene.add(root)

  // Cloud bodies are kept in a dedicated vertex-colour batch so their physical
  // clearcoat can differ from the painted play equipment.
  const clouds = objects(root, 'Kidcore cloud sculptures')
  const batch = objects(root, 'Kidcore equipment')
  hangClouds(clouds,batch)
  clouds.finish()
  const curve = addOverheadTube(root, batch)
  addSafetyNet(root, batch, NET_FRONT)
  addClimbingSpiral(batch)
  const ride = merry(root, batch)
  const pairs = shoes(root)
  addCastle(batch)
  batch.finish()
  setBatchMaterials(root)
  const crawl = {uCrawl: {value: new T.Vector4(0, 0, 0, 0)}, uSwing: {value: 0}}
  const net = {uDents: {value: Array.from({length: 4}, () => new T.Vector4(0, 0, 0, .1))}, uBillow: {value: 0}}
  root.traverse(o => {
    if (o.name === 'kidcore-overhead-curved-play-tube' || o.name.startsWith('Kidcore tube hoops')) flex(o.material, 'tube', crawl, TUBE_HEAD, TUBE_FLEX)
    if (o.name.startsWith('Kidcore climbing net')) flex(o.material, 'net', net, NET_HEAD, NET_FLEX)
    // the sun is drawn once in here, so what moves must not leave a shadow behind
    if (/^(Merry|red shoes|blue shoes)/.test(o.name)) o.castShadow = false
  })
  return {root, curve, ride, shoes: pairs, crawl, net}
}

/** Add only the Kidcore props omitted from the architectural shell. What can move is handed back to whoever moves it. */
export function kidProps(scene, p) {
  if (!scene || typeof scene.add !== 'function' || (p && p.id !== undefined && p.id !== 4)) return null
  return scene.userData[KEY] ??= buildProps(scene)
}

/**
 * Add low-cost, opaque GI/collision proxies for the static props.  The visible
 * curved meshes are never represented in the Plan; all proxy mutations live in
 * this function so the render and bake remain independently editable.
 */
export function kidPropsPlan(p) {
  if (!p || (p.id !== undefined && p.id !== 4) || typeof p.trim !== 'function' || p.__kidPropsPlan) return p
  p.__kidPropsPlan = true

  addPlanMaterial(p, 'kidTube', 0xd995a9, 'paint', .42)
  addPlanMaterial(p, 'kidFrame', 0xe6b467, 'paint', .42)
  addPlanMaterial(p, 'kidNet', 0xe5d7c9, 'fabric', .88)
  addPlanMaterial(p, 'kidCarousel', 0xe79aa5, 'paint', .45)

  // A few short boxes approximate the elevated curved tube's diffuse shadow;
  // they are deliberately not solid obstacles because the tunnel is overhead.
  for (let i = 1; i < TUBE_POINTS.length; i++) {
    const a = TUBE_POINTS[i - 1], b = TUBE_POINTS[i]
    p.trim('kidTube', [(a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5], [.74, .70, Math.abs(a[2] - b[2]) + .30], {proxy: true})
  }
  // Tube feet are grounded, so their narrow proxies participate in both light
  // transport and navigation.
  for (const [x, z, yTop] of [
    [-1.76, -6.68, 2.38], [-1.60, -8.80, 2.48], [-0.72, -10.76, 2.35]
  ]) {
    p.trim('kidFrame', [x, yTop * .5, z], [.10, yTop, .10], {proxy: true})
    obstacle(p, x - .11, z - .11, x + .11, z + .11)
  }

  // Safety net: a low horizontal mass gives the bake a readable left-side
  // occlusion, while the obstacle is only as wide as the real frame.
  for(const {x,z,w,d,y} of [NET_FRONT,CASTLE])p.trim('kidFrame',[x,y/2,z],[w,y,d],{proxy:true})
  p.trim('kidTube',[NET_FRONT.x,.813,NET_FRONT.z],[.576,.59,.41],{proxy:true})
  obstacle(p, NET_FRONT.x - NET_FRONT.w * .5 - .06, NET_FRONT.z - NET_FRONT.d * .5 - .06,
    NET_FRONT.x + NET_FRONT.w * .5 + .06, NET_FRONT.z + NET_FRONT.d * .5 + .06)

  // Spiral climbing pole.
  p.trim('kidFrame', [SPIRAL.x, 1.14, SPIRAL.z], [.42, 1.46, .42], {proxy: true})
  obstacle(p, SPIRAL.x - .23, SPIRAL.z - .23, SPIRAL.x + .23, SPIRAL.z + .23)

  // Distant carousel, left of centre. The proxies are the ones in the bake; the seats go out past them.
  const CAROUSEL = RIDE
  p.trim('kidCarousel', [CAROUSEL.x, .43, CAROUSEL.z], [.82, .22, .82], {proxy: true})
  p.trim('kidCarousel', [CAROUSEL.x, 1.16, CAROUSEL.z], [.18, 1.40, .18], {proxy: true})
  p.trim('kidCarousel', [CAROUSEL.x, 1.79, CAROUSEL.z], [.98, .28, .98], {proxy: true})
  obstacle(p, CAROUSEL.x - .66, CAROUSEL.z - .66, CAROUSEL.x + .66, CAROUSEL.z + .66)
  for (const [z0, z1] of RACK.spans) obstacle(p, -2.32, z0, -2.32 + RACK.depth, z1)

  // Far-right netted castle and its compact collision footprint.
  // No solid proxy at the facade itself: probes beside it sampled the
  // slab's interior and painted a dark band across the playhouse front.
  p.trim('kidFrame', [CASTLE.x, CASTLE.y + CASTLE.h + .13, CASTLE.z], [.96, .26, .96], {proxy: true})
  obstacle(p, CASTLE.x - CASTLE.w * .5 - .07, CASTLE.z - CASTLE.d * .5 - .07,
    CASTLE.x + CASTLE.w * .5 + .07, CASTLE.z + CASTLE.d * .5 + .07)
  return p
}

export default kidProps
