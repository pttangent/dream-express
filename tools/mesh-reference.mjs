#!/usr/bin/env node
/*
 * Export the room-4-only visible Three.js meshes for the offline Cycles
 * reference.  The room Plan contains deliberately cheap GI/collision proxies
 * for the same objects; this file exports the real meshes instead so the
 * reference renderer can omit those proxies without changing browser code.
 */
import fs from 'node:fs'
import * as T from 'three'
import {planFor} from '../src/rooms.js'
import {chute} from '../src/chute.js'
import {kidProps} from '../src/kidProps.js'
import {foamShell} from '../src/foam.js'
import {mallWindows} from '../src/mallWindows.js'
import {mallCeiling} from '../src/mallCeiling.js'

const id = Number(process.argv[2] || 4)
if (id !== 4) throw new Error('mesh-reference.mjs only exports room 4')

const destination = process.argv[3] || `.work/${id}-visible.json`
const scene = new T.Scene()
const plan = planFor(id)

// Keep this list explicit: these are the source modules that own room-4
// visible detail, while architecture.js continues to be represented by the
// ordinary room Plan JSON.
chute(scene)
kidProps(scene, plan)
mallCeiling(scene, plan)
const doors=[new T.Group(),new T.Group()]
scene.add(...doors)
mallWindows(scene,plan,doors)
foamShell(scene)
scene.updateMatrixWorld(true)

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback
const array = (attribute, count, width) => {
  if (!attribute) return null
  const values = []
  for (let i = 0; i < count; i++) {
    for (let c = 0; c < width; c++) values.push(finite(attribute.getComponent(i, c)))
  }
  return values
}

function materialData(material) {
  const color = material?.color || new T.Color(0xffffff)
  const emissive = material?.emissive || new T.Color(0x000000)
  const intensity = finite(material?.emissiveIntensity, 1)
  return {
    name: String(material?.name || 'visible surface'),
    color: [finite(color.r, 1), finite(color.g, 1), finite(color.b, 1)],
    roughness: Math.max(0, Math.min(1, finite(material?.roughness, 0.5))),
    metalness: Math.max(0, Math.min(1, finite(material?.metalness, 0))),
    opacity: Math.max(0, Math.min(1, finite(material?.opacity, 1))),
    transparent: Boolean(material?.transparent),
    emission: [
      Math.max(0, finite(emissive.r) * intensity),
      Math.max(0, finite(emissive.g) * intensity),
      Math.max(0, finite(emissive.b) * intensity)
    ]
  }
}

function exportMesh(object, matrix=object.matrixWorld, dye=null) {
  const geometry = object.geometry
  const position = geometry?.attributes?.position
  if (!position || position.count < 3) return null
  const normal = geometry.attributes.normal
  const color = geometry.attributes.color
  const point = new T.Vector3()
  const normalVector = new T.Vector3()
  const normalMatrix = new T.Matrix3().getNormalMatrix(matrix)
  const positions = []
  const normals = []
  const colors = color ? [] : null
  for (let i = 0; i < position.count; i++) {
    point.set(position.getX(i), position.getY(i), position.getZ(i)).applyMatrix4(matrix)
    positions.push(finite(point.x), finite(point.y), finite(point.z))
    if (normal) {
      normalVector.set(normal.getX(i), normal.getY(i), normal.getZ(i))
        .applyMatrix3(normalMatrix).normalize()
      normals.push(finite(normalVector.x), finite(normalVector.y), finite(normalVector.z))
    }
    if (color) colors.push(
      Math.max(0, finite(color.getX(i))*(dye?.r??1)),
      Math.max(0, finite(color.getY(i))*(dye?.g??1)),
      Math.max(0, finite(color.getZ(i))*(dye?.b??1))
    )
  }
  const geometryIndex = geometry.index
  const index = geometryIndex
    ? Array.from(geometryIndex.array, value => Number(value))
    : Array.from({length: position.count}, (_, i) => i)
  const material = Array.isArray(object.material) ? object.material[0] : object.material
  return {
    name: String(object.name || 'room-4 visible mesh'),
    positions,
    normals: normals.length ? normals : null,
    colors,
    index,
    material: materialData(material)
  }
}

const meshes = []
scene.traverse(object => {
  if (!object.isMesh) return
  if(object.isInstancedMesh){
    const basis=new T.Matrix4(),dye=new T.Color()
    for(let i=0;i<object.count;i++){
      object.getMatrixAt(i,basis)
      if(object.instanceColor)object.getColorAt(i,dye)
      const mesh=exportMesh(object,basis.premultiply(object.matrixWorld),dye)
      if(mesh)meshes.push(mesh)
    }
    return
  }
  const mesh = exportMesh(object)
  if (mesh) meshes.push(mesh)
})
if (!meshes.length) throw new Error('No visible room-4 meshes were produced')

fs.mkdirSync('.work', {recursive: true})
fs.writeFileSync(destination, JSON.stringify({version: 1, id, frame: 'y-up', meshes}))
let vertices = 0
let triangles = 0
for (const mesh of meshes) {
  vertices += mesh.positions.length / 3
  triangles += mesh.index.length / 3
}
console.log(`room ${id} visible meshes: ${meshes.length} meshes, ${vertices} vertices, ${triangles} triangles -> ${destination}`)
