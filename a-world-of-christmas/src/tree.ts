import * as T from 'three'
import { Kit, type V, type Color, tau, gold, snow, basic, matte, shiny, random, uniforms } from './kit'

// A curved bough, broad near the trunk with a downturned, pointed tip.
function bough(start: number, lift: number, thickness: number) {
  const pos: number[] = [],
    idx: number[] = []
  for (let i = 0; i <= 6; i++) {
    const u = start + ((1 - start) * i) / 6
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9,
        width = Math.pow(1 - u, 0.62) * (0.76 + u)
      pos.push(
        Math.cos(a) * width,
        lift + Math.sin(a) * thickness * width + 1.35 * (1 - u) ** 1.65 + 0.14 * u ** 9,
        u,
      )
      if (i) {
        const k = i * 9 + j,
          next = i * 9 + ((j + 1) % 9)
        idx.push(k - 9, next - 9, k, k, next - 9, next)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
const foliage = bough(0, 0, 0.57),
  frosting = bough(0.29, 0.265, 0.44)
export function fir(k: Kit, x: number, z: number, h: number, lit = false) {
  const rand = random(355 + Math.floor(h * 12))
  k.at(
    [x, 0, z],
    0,
    () => {
      k.shade(0, 0, 3.8, 2.4)
      k.cyl([0, 0.6, 0], 0.15, 1.2, 0x44333b)
      for (let j = 0; j < 5; j++) {
        const r = 1.38 - j * 0.216,
          y = 0.5 + j * 0.82,
          h = 1.92 - j * 0.1
        k.cyl([0, y + h / 2, 0], r, h, j % 2 ? 0x0e544c : 0x0b403e, 0, 10)
        k.cyl([0, y + h / 2 + 0.24, 0], r * 0.81, h - 0.38, snow, 0, 10)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * tau + j,
            p: V = [Math.sin(a) * r * 0.59, y + 0.59 + rand() * 0.11, Math.cos(a) * r * 0.59]
          k.ball(p, [r * 0.286, 0.18, r * 0.37], snow, matte, [0.58, a, 0])
          if (lit && rand() > 0.15) {
            const b: V = [p[0] * 1.61, y + 0.14 + rand() * 0.12, p[2] * 1.61]
            k.dot(b, 0.051, 0xffef99, bulbs)
            k.glow(b, 0.74, 0xff840d, 1.14)
          }
        }
      }
    },
    h / 6,
  )
}
function starGeometry() {
  const p: number[] = []
  const tip = (i: number) => [
    Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.46 : 1),
    Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.46 : 1),
    0,
  ]
  for (let i = 0; i < 10; i++) p.push(...tip(i + 1), ...tip(i), 0, 0, 0.32, ...tip(i), ...tip(i + 1), 0, 0, -0.32)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
export const star = starGeometry()
const bulbs = new T.MeshBasicMaterial()
const starMat = new T.MeshPhongMaterial({ color: 0xffc246, specular: 0xfff0a2, shininess: 7 })
const fairy = new T.MeshBasicMaterial()
fairy.onBeforeCompile = (shader) => {
  shader.uniforms.level = uniforms.level
  shader.vertexShader =
    'uniform float level; varying float brightness;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    brightness=smoothstep(instanceMatrix[3].y-.5,instanceMatrix[3].y+.25,level);`,
    )
  shader.fragmentShader =
    'varying float brightness;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= mix(.035,1.,brightness);',
    )
}
export function treeLight(level: number, power: number) {
  uniforms.level.value = level
  starMat.emissive.setRGB(1, 0.36, 0.025).multiplyScalar(T.MathUtils.smoothstep(level, 12.3, 13.4))
  bulbs.color.setScalar(0.1 + 0.9 * power)
}
export const palettes = [
  {
    name: 'Classic',
    balls: [0xd40824, 0xffb11e, 0xb80021, 0xffdb69],
    lamps: [0xffe786, 0xfff6bd, 0xffec94],
    glow: [0xff8a0d, 0xffad29, 0xff8313],
  },
  {
    name: 'Frost',
    balls: [0x329eff, 0xd5f3ff, 0x2662da, 0xc0ddff],
    lamps: [0xbbffff, 0xc4e4ff, 0xffffff],
    glow: [0x42caff, 0x527bff, 0x98ebff],
  },
  {
    name: 'Festive',
    balls: [0xf01c42, 0xffc720, 0x239dfd, 0xe84094],
    lamps: [0xff4646, 0xfff384, 0x63eaff, 0xff7cdd, 0x60ffb0],
    glow: [0xff0000, 0xffb315, 0x006aff, 0xff00a0, 0x00ff74],
  },
]
export function tree() {
  const k = new Kit(),
    rand = random(96432)
  k.shade(0, 0, 13, 11)
  k.cyl([0, 0.84, 0], 0.47, 1.68, 0x39252b)
  for (let j = 0; j < 12; j++) {
    const r = 4.47 - 0.329 * j,
      y = 1.16 + j * 0.916,
      h = 1.47 - 0.046 * j,
      n = 26 - j
    k.cyl([0, y + h, 0], r * 0.97, 2.48 * h, 0x05322e, 0, 24)
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + rand() * 0.32)) / n + j * 2.39
      const reach = r * (0.958 + 0.136 * rand()),
        width = (r * 5.25) / n
      const c = [0x09533d, 0x126b48, 0x074737, 0x1a6640, 0x08523b][Math.floor(rand() * 5)]
      const p: V = [0, y + rand() * 0.41 - 0.19, 0],
        rot: V = [0.005 + rand() * 0.066, a, 0]
      k.shape(foliage, p, [width, h, reach], c, matte, rot)
      if (rand() > 0.45) k.shape(frosting, p, [width * 0.87, h * 0.876, reach * 0.986], 0xc7dff5, matte, rot)
      for (const s of [-1, 1]) {
        const b = a + s * 0.109,
          len = reach * (0.88 + 0.12 * rand())
        k.shape(foliage, [0, p[1] + 0.28, 0], [width * 0.52, h * 0.76, len], c, matte, [rot[0], b, 0])
      }
    }
  }
  k.cyl([0, 12.06, 0], 0.56, 1.75, 0x0b533f, 0)
  k.cyl([0, 12.7, 0], 0.062, 1.3, gold)
  const crown = new Kit()
  crown.shape(star, [0, 0, 0], [0.94, 0.94, 0.94], 0xffffff, starMat)
  for (let j = 0; j < 10; j++) {
    const corner = (i: number): V => [
      Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.432 : 0.94),
      Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.432 : 0.94),
      0,
    ]
    crown.line(corner(j), corner(j + 1), 0.027, 0xfff6b8, fairy)
  }
  k.glow([0, 13.36, 0], 7.1, 0xff9318, 1.15, 2)
  k.glow([0, 13.36, 0.1], 4.6, 0xffd555, 1.5, 3)
  const group = k.finish(),
    topper = crown.finish()
  topper.position.y = 13.36
  group.add(topper)
  return { group, topper }
}
export function decorations(index: number) {
  const k = new Kit(),
    rand = random(7646),
    palette = palettes[index]
  const pos = (angle: number, y: number, offset = 0): V => {
    const r = 4.82 - 0.347 * y + offset
    return [r * Math.sin(angle), y, r * Math.cos(angle)]
  }
  for (let j = 0; j < 9; j++) {
    const y = 1.7 + j * 1.275,
      n = 9 - Math.floor(j * 0.66),
      count = n * 16
    let prev: V | undefined
    for (let i = 0; i <= count; i++) {
      const a = (i * tau) / count + 0.43 * j,
        height = y - (0.36 - j * 0.016) * Math.cos(n * (a - 0.43 * j)) + 0.09 * Math.sin(3 * a + j)
      const p = pos(a, height, 0.018)
      if (prev) k.line(prev, p, 0.03, index === 1 ? 0xc6f4ff : 0xf5a639)
      prev = p
      if (i % 2 === 0) k.dot(p, 0.045, index === 1 ? snow : gold, shiny)
      const b = pos(a, height + 0.096, 0.108)
      const m = Math.floor(rand() * palette.lamps.length)
      if (i % 2 === 0) {
        k.dot(b, 0.05 + rand() * 0.024, palette.lamps[m], fairy)
        k.glow(b, 0.69 + rand() * 0.28, palette.glow[m], 0.64, rand() > 0.92 ? 3 : 2)
      }
      if (i % 8 === 0 && i !== count) {
        const ball = pos(a, height - 0.26, 0.17),
          size = (0.18 + rand() * 0.1) * (1 - j * 0.04)
        const c = palette.balls[(i / 8 + j) % 4]
        k.ball(ball, size, c, shiny)
        k.cyl([ball[0], ball[1] + size, ball[2]], size * 0.32, 0.085, gold)
        k.dot([ball[0] - size * 0.33, ball[1] + size * 0.53, ball[2] + size * 0.74], size * 0.166, 0xfff4db, basic)
      }
    }
  }
  for (let i = 0; i < 860; i++) {
    const a = rand() * tau,
      y = 1.04 + 12 * (1 - Math.sqrt(rand())),
      p = pos(a, y, -0.36 + rand() * 0.48)
    const m = Math.floor(rand() * palette.lamps.length)
    k.dot(p, 0.039 + rand() * 0.032, palette.lamps[m], fairy)
    const glint = rand() > 0.935
    k.glow(p, glint ? 1.46 : 0.56 + rand() * 0.32, palette.glow[m], glint ? 0.89 : 0.66, glint ? 3 : 2)
  }
  return k.finish()
}
