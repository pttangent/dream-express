import {sneaker,detail} from './toys.js'
import * as T from 'three'
import {objects} from './objects.js'

// Personal effects for the 1996 nostalgia room.  All positions are world
// metres and sit on the existing carpet; this module adds no collision proxy.
const KEY = '__dreamcoreBedroomBelongings'
const RUG_Y = .022
const BAG = {x: 1.063, z: -1.421, yaw: -1.05, roll: 0}
const SHOE_FRONT = {x: -.92, z: .715, yaw: .34}
const SHOE_BED = {x: -1.39, z: -.742, yaw: 0}
const SOCKS = {x: -.725, z: .193}

function cylinderEuler(direction) {
  const q = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0), new T.Vector3(...direction).normalize()
  )
  return new T.Euler().setFromQuaternion(q)
}

function between(batch, color, a, b, radius, finish = 'steel', segments = 9) {
  const pa = new T.Vector3(...a), pb = new T.Vector3(...b)
  const d = pb.clone().sub(pa)
  const mid = pa.clone().add(pb).multiplyScalar(.5)
  batch.solid(new T.CylinderGeometry(radius, radius, d.length(), segments), color,
    mid.toArray(), cylinderEuler(d.toArray()), finish)
}

function setBelongingMaterials(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material) return
    const name = o.name || ''
    if (name.endsWith('canvas')) {
      o.material = new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .88, metalness: .005,
        clearcoat: .08, clearcoatRoughness: .34, envMapIntensity: .56
      })
    } else if (name.endsWith('fabric')) {
      o.material = new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .94, metalness: 0,
        clearcoat: .015, clearcoatRoughness: .55, envMapIntensity: .38
      })
    } else if (name.endsWith('steel')) {
      o.material = new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .30, metalness: .63,
        clearcoat: .32, clearcoatRoughness: .18, envMapIntensity: .74
      })
    } else if (name.endsWith('paint')) {
      o.material = new T.MeshPhysicalMaterial({
        vertexColors: true, color: 0xffffff, roughness: .39, metalness: .018,
        clearcoat: .30, clearcoatRoughness: .20, envMapIntensity: .68
      })
    }
    o.castShadow = o.receiveShadow = true
  })
}

function addStar(batch, color, pos, radius = .037) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5
    const r = i % 2 ? radius * .42 : radius
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    if (!i) shape.moveTo(x, y); else shape.lineTo(x, y)
  }
  shape.closePath()
  batch.solid(new T.ShapeGeometry(shape), color, pos, [0, 0, 0], 'paint')
}

function addBackpack(batch) {
  batch.at([BAG.x, RUG_Y, BAG.z], [0, BAG.yaw, BAG.roll], 1, () => {
    // A rounded, slightly overstuffed navy shell gives the bag its slouch;
    // overlapping side pads are shallow canvas dents, not hard armour plates.
    batch.box(0x1e304d, 0, .230, 0, .38, .46, .18, .052, 'canvas')
    batch.bulb(0x263b5b, [-.155, .215, .074], [.050, .145, .024], 'canvas')
    batch.bulb(0x172b48, [.145, .285, .078], [.044, .110, .022], 'canvas')
    batch.box(0x263b58, 0, .385, .101, .31, .125, .025, .032, 'canvas')
    batch.box(0x1a2944, 0, .167, .105, .255, .105, .028, .022, 'canvas')

    // Tan piping follows the front edges and keeps the fabric construction
    // legible in the warm room light.
    const pipe = 0xb88955
    batch.wire(pipe, [
      [-.158, .048, .101], [.158, .048, .101], [.165, .390, .101],
      [-.145, .432, .101], [-.158, .048, .101]
    ], .006, 'canvas', 16, 5)
    batch.wire(pipe, [[-.145, .382, .116], [.145, .382, .116]], .005, 'canvas', 12, 5)
    // Soft shoulder straps disappear behind the body, with a loose lower loop.
    for (const sx of [-.115, .115]) {
      batch.wire(0x9f774f, [[sx, .050, -.098], [sx * 1.07, .205, -.105], [sx * .94, .405, -.087]], .016, 'canvas', 14, 5)
    }
    batch.wire(0x9f774f, [[-.10, .045, -.106], [-.025, .025, -.119], [.070, .052, -.108]], .012, 'canvas', 12, 5)

    // Brass zipper, pull tab, and a small original yellow rocket/star patch.
    batch.wire(0xc69a4c, [[-.137, .394, .119], [.137, .394, .119]], .0045, 'steel', 12, 5)
    batch.bulb(0xd8ad59, [.082, .382, .123], [.012, .009, .006], 'steel')
    batch.wire(0xd8ad59, [[.082, .375, .123], [.098, .350, .124], [.090, .335, .123]], .0035, 'steel', 9, 4)
    addStar(batch, 0xf1c43f, [-.080, .280, .123], .040)
    batch.box(0xe5c13e, .005, .270, .126, .018, .055, .008, .003, 'paint')
    batch.box(0xf5dfa4, .005, .307, .126, .008, .018, .008, .002, 'paint')
    batch.box(0xe45d3d, .005, .243, .126, .012, .018, .008, .002, 'paint')
  })
}

function addShoe(batch, spec, lying = false, untied = false) {
  const y = lying ? RUG_Y + .058 : RUG_Y
  batch.at([spec.x, y, spec.z], spec.yaw, 1, () => {
    const build = () => detail(.7, () => sneaker(batch, {side: lying ? 1 : -1, canvas: 0xa8352f, patch: 0x283a59, line: 0x9b2f2a, loose: untied}))
    if (lying) batch.at([0, -.0165, 0], [0, 0, Math.PI / 2 - .06], 1, build)
    else build()
  })
}

function addSocks(batch) {
  const cream = 0xe6dcc4, red = 0xb64945, navy = 0x283a59
  const first = [
    [SOCKS.x - .105, .057, SOCKS.z - .022], [SOCKS.x - .025, .058, SOCKS.z - .030],
    [SOCKS.x + .052, .067, SOCKS.z - .010], [SOCKS.x + .088, .086, SOCKS.z + .035],
    [SOCKS.x + .078, .113, SOCKS.z + .078], [SOCKS.x + .045, .137, SOCKS.z + .108]
  ]
  const second = [
    [SOCKS.x + .132, .057, SOCKS.z - .060], [SOCKS.x + .190, .060, SOCKS.z - .015],
    [SOCKS.x + .172, .070, SOCKS.z + .050], [SOCKS.x + .132, .092, SOCKS.z + .082],
    [SOCKS.x + .124, .119, SOCKS.z + .122], [SOCKS.x + .154, .145, SOCKS.z + .151]
  ]
  for (const [points, bands] of [[first, [2, 3]], [second, [3, 4]]]) {
    batch.wire(cream, points, .027, 'fabric', 16, 6)
    for (const [i, color] of bands.map((v, k) => [v, k ? navy : red])) {
      batch.wire(color, points.slice(i, i + 2), .0285, 'fabric', 7, 6)
    }
    const end = points.at(-1)
    batch.wire(cream, [points.at(-2), end, [end[0] - .012, end[1] + .012, end[2] + .008]], .026, 'fabric', 8, 6)
  }
}

export function bedroomBelongings(scene, p) {
  if (!scene || typeof scene.add !== 'function' || (p && p.id !== undefined && p.id !== 5)) return () => {}
  const prior = scene.userData?.[KEY]
  if (prior?.tick) return prior.tick

  const root = new T.Group()
  root.name = 'nostalgia-bedroom-belongings'
  scene.add(root)
  const batch = objects(root, 'Bedroom belongings')
  addBackpack(batch)
  addShoe(batch, SHOE_FRONT, false, true)
  addShoe(batch, SHOE_BED, true, false)
  addSocks(batch)
  batch.finish()
  setBelongingMaterials(root)

  const tick = () => {}
  tick.dispose = () => root.removeFromParent()
  if (scene.userData) scene.userData[KEY] = {root, tick}
  return tick
}

export default bedroomBelongings
