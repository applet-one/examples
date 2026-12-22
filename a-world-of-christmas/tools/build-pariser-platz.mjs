// Reads the local-metre CityGML surfaces from pariser-platz-surfaces.py on stdin.
import { readFileSync, writeFileSync } from 'node:fs'
import { ShapeUtils, Vector2, Vector3, Color } from 'three'

const buildings = JSON.parse(readFileSync(0, 'utf8'))
const stone = [0xaaa19b, 0xbeb39f, 0x9c9491, 0xb4a594, 0xc3b7ab]
const roof = [0x9295a5, 0xa2a8b8, 0xadb4c3]
const batches = new Map()
function vertex(color, p, n) {
  if (!batches.has(color)) batches.set(color, { positions: [], normals: [], indices: [], seen: new Map() })
  const { positions, normals, indices, seen } = batches.get(color)
  const position = p.toArray(), normal = n.toArray()
  const key = position.concat(normal).map(Math.fround).join(',')
  let index = seen.get(key)
  if (index === undefined) {
    index = positions.length / 3
    seen.set(key, index)
    positions.push(...position)
    normals.push(...normal)
  }
  indices.push(index)
}
function triangle(color, a, b, c, normal) {
  const cross = b.clone().sub(a).cross(c.clone().sub(a))
  if (cross.lengthSq() < 1e-10) return
  if (cross.dot(normal) < 0) [b, c] = [c, b]
  for (const p of [a, b, c]) vertex(color, p, normal)
}
function inside(x, y, ring) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
let seed = 41
function random() {
  return ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
for (const faces of Object.values(buildings)) {
  const wallColor = stone[Math.floor(random() * stone.length)]
  const roofColor = roof[Math.floor(random() * roof.length)]
  for (const [isRoof, outline, interiors] of faces) {
    const points = outline.map(p => new Vector3(...p))
    const holePoints = interiors.map(ring => ring.map(p => new Vector3(...p)))
    const n = new Vector3()
    for (let i = 0; i < points.length; i++) n.add(points[i].clone().cross(points[(i + 1) % points.length]))
    if (n.lengthSq() < 1e-10) continue
    n.normalize()
    if (isRoof && n.y < 0) n.negate()
    const u = Math.abs(n.y) < 0.99 ? new Vector3(n.z, 0, -n.x).normalize() : new Vector3(1, 0, 0)
    const v = n.clone().cross(u).normalize()
    const origin = points[0]
    const project = p => { const d = p.clone().sub(origin); return new Vector2(d.dot(u), d.dot(v)) }
    const outline2d = points.map(project), holes = holePoints.map(r => r.map(project))
    const positions = points.concat(...holePoints)
    for (const [a, b, c] of ShapeUtils.triangulateShape(outline2d, holes)) {
      triangle(isRoof ? roofColor : wallColor, positions[a], positions[b], positions[c], n)
    }
    // The survey has no windows. Add an illustrative, not surveyed, window rhythm
    // to the largest vertical façades, keeping each opening within its wall face.
    if (isRoof || Math.abs(n.y) > 0.025 || Math.max(...points.map(p => p.y)) < 4) continue
    const minX = Math.min(...outline2d.map(p => p.x)), maxX = Math.max(...outline2d.map(p => p.x))
    const minY = Math.min(...outline2d.map(p => p.y)), maxY = Math.max(...outline2d.map(p => p.y))
    if (maxX - minX < 3 || maxY - minY < 3.2) continue
    const cols = Math.max(1, Math.floor((maxX - minX) / 2.15))
    function quad(x, y, w, h, depth, color) {
      const corners = [[x-w,y-h], [x+w,y-h], [x+w,y+h], [x-w,y+h]]
      if (!corners.every(([a,b]) => inside(a, b, outline2d) && !holes.some(r => inside(a, b, r)))) return false
      const [a,b,c,d] = corners.map(([a,b]) => origin.clone().addScaledVector(u,a).addScaledVector(v,b).addScaledVector(n,depth))
      triangle(color, a,b,c,n)
      triangle(color, a,c,d,n)
      return true
    }
    for (let row = minY + 1.65; row < maxY - 0.88; row += 2.28) {
      for (let i = 0; i < cols; i++) {
        const x = minX + (i + 0.5) * (maxX - minX) / cols
        const lit = random() < 0.32
        if (quad(x, row, 0.55, 0.74, 0.024, 0x716969)) {
          quad(x, row + 0.02, 0.43, 0.62, 0.039, lit ? 0xf6b66e : 0x434b61)
          quad(x, row + 0.02, 0.027, 0.62, 0.05, 0x716969)
        }
      }
    }
  }
}
if (Object.keys(buildings).length < 8 || batches.size < 3) throw new Error('Unexpectedly empty Pariser Platz crop')

// A self-contained glTF 2.0 binary, one primitive per material.
const data = [], bufferViews = [], accessors = [], materials = [], primitives = []
let byteLength = 0
function accessor(values, includeBounds) {
  const bytes = Buffer.alloc(values.length * 4)
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  values.forEach((value, i) => {
    bytes.writeFloatLE(value, i * 4)
    const v = bytes.readFloatLE(i * 4), axis = i % 3
    min[axis] = Math.min(min[axis], v)
    max[axis] = Math.max(max[axis], v)
  })
  const bufferView = append(bytes, bytes.length, 34962)
  return accessors.push({ bufferView, componentType: 5126, count: values.length / 3, type: 'VEC3', ...(includeBounds ? { min, max } : {}) }) - 1
}
function append(bytes, length, target) {
  const view = bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: length, target }) - 1
  byteLength += bytes.length
  data.push(bytes)
  return view
}
function indexAccessor(indices, vertexCount) {
  const wide = vertexCount > 65535, stride = wide ? 4 : 2
  const length = indices.length * stride
  const bytes = Buffer.alloc(Math.ceil(length / 4) * 4)
  indices.forEach((value, i) => wide ? bytes.writeUInt32LE(value, i * stride) : bytes.writeUInt16LE(value, i * stride))
  const bufferView = append(bytes, length, 34963)
  return accessors.push({ bufferView, componentType: wide ? 5125 : 5123, count: indices.length, type: 'SCALAR' }) - 1
}
for (const [color, { positions, normals, indices }] of batches) {
  const rgb = new Color(color).toArray()
  const material = materials.push({
    pbrMetallicRoughness: { baseColorFactor: [...rgb, 1], metallicFactor: 0, roughnessFactor: 0.95 },
    ...(color === 0xf6b66e ? { emissiveFactor: rgb.map(x => x * 0.64) } : {}),
  }) - 1
  primitives.push({
    attributes: { POSITION: accessor(positions, true), NORMAL: accessor(normals, false) },
    indices: indexAccessor(indices, positions.length / 3), material,
  })
}
const gltf = {
  asset: { version: '2.0', generator: 'A World of Christmas / Berlin LoD2' },
  scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Pariser Platz' }],
  meshes: [{ primitives }], materials, accessors, bufferViews, buffers: [{ byteLength }],
}
const json = JSON.stringify(gltf)
const jsonChunk = Buffer.from(json.padEnd(Math.ceil(Buffer.byteLength(json) / 4) * 4))
const header = Buffer.alloc(20), binHeader = Buffer.alloc(8)
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(header.length + jsonChunk.length + binHeader.length + byteLength, 8)
header.writeUInt32LE(jsonChunk.length, 12)
header.write('JSON', 16)
binHeader.writeUInt32LE(byteLength, 0)
binHeader.write('BIN\0', 4)
const target = new URL('../public/models/pariser-platz.glb', import.meta.url)
writeFileSync(target, Buffer.concat([header, jsonChunk, binHeader, ...data]))
console.log(`Pariser Platz: ${Object.keys(buildings).length} buildings, ${Math.round(byteLength / 1024)} KiB of geometry`)
