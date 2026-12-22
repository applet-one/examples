import * as T from 'three'
import {
  Kit,
  type V,
  type Color,
  matte,
  basic,
  windows,
  lit,
  snow,
  iron,
  red,
  gold,
  canvas,
  tau,
  random,
} from './kit'
import { fir, star } from './tree'
import { rockefeller } from './rockefeller'

export const cities = ['London', 'New York', 'Berlin']
export const locations = ['Trafalgar Square', 'Rockefeller Center', 'Pariser Platz']
const stone = 0x9b9aba,
  light = 0xded7c7,
  bronze = 0x365364
const triangle = new T.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2)
const paneColors = [0xffbc68, 0xff9637, 0xffdc9e, 0xffce7d, 0xc96d45]
// One pane texture across all the windows. The cool lintel and bright bottom edge
// break up the grid of the towers without separate geometry for every mullion.
windows.map = canvas(128, 128, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0, '#705a63')
  g.addColorStop(0.15, '#ffd9b6')
  g.addColorStop(0.5, '#fff6e2')
  g.addColorStop(1, '#ffefe9')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  c.fillStyle = '#37243b7a'
  c.fillRect(0, 39, 128, 6)
  c.fillRect(61, 0, 6, 128)
})
const clock = new T.MeshBasicMaterial({
  map: canvas(256, 256, (ctx) => {
    ctx.translate(128, 128)
    ctx.fillStyle = '#ffe9a9'
    ctx.fillRect(-128, -128, 256, 256)
    ctx.fillStyle = '#42332f'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 30px serif'
    for (const n of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      ctx.fillText(n, 0, -94)
      ctx.rotate(tau / 12)
    }
    ctx.rotate(-0.94)
    ctx.fillRect(-5, -67, 10, 75)
    ctx.rotate(1.7)
    ctx.fillRect(-4, -88, 8, 99)
  }),
})
const dial = new T.CircleGeometry(1, 40)
function colonnade(k: Kit, n: number, spacing: number, h: number, z: number, r = 0.41, c: Color = light) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * spacing
    k.cyl([x, h / 2, z], r, h, c, 0.83)
    for (const y of [0.23, h - 0.25]) {
      k.box([x, y, z], [r * 2.7, 0.34, r * 2.7], c)
      k.cyl([x, y < 1 ? 0.56 : h - 0.56, z], r * 1.3, 0.24, c)
    }
    k.shade(x, z, 3)
    k.shade(x, z + 0.6, 2.4, 2.4, 0.03, true)
    k.glow([x, 1, z + 0.6], 4, 0xff9834, 0.6)
  }
}
function roof(k: Kit, w: number, y: number, d: number, c: Color = light) {
  k.box([0, y, 0], [w, 0.44, d], c)
  k.box([0, y + 0.28, 0], [w + 0.14, 0.14, d + 0.1], snow)
}
function downtown(k: Kit, ny: boolean) {
  const rand = random(3611)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 48; i++) {
      const a = (tau * (i + j * 0.5)) / 48,
        r = 55 + j * 31,
        w = 6 + rand() * 5
      const h = (ny ? 7 + rand() * 12 : 5 + rand() * 7) * (1 + j * 0.35)
      k.at([r * Math.sin(a), 0, -r * Math.cos(a)], -a, () => {
        k.box([0, h / 2, 0], [w, h, 6], rand() > 0.5 ? 0x35395a : 0x474266)
        k.box([0, h + 0.5, 0], [w * 0.67, 1, 4], 0x504666)
        if (rand() > 0.66) k.cyl([0, h + 1.6, 0], 0.09, 3, iron)
        for (let x = -w / 2 + 0.5; x < w / 2; x += 0.96)
          for (let y = 5; y < h - 0.8; y += 1.38) {
            if (rand() < 0.39)
              k.box([x, y, 3.015], [0.42, 0.61, 0.04], rand() > 0.6 ? 0xffbe80 : 0x979bc5, [0, 0, 0], windows)
          }
      })
    }
}
function terrace(k: Kit, w: number, h: number, berlin: boolean, seed: number) {
  const rand = random(seed),
    c = [0xc4a082, 0x926354, 0xabb1bf, 0xaf8e85, 0xbdad9f][seed % 5],
    cols = Math.floor(w / 1.92)
  k.box([0, h / 2, 0], [w, h, 6], c)
  roof(k, w + 0.25, h, 6.6)
  roof(k, w + 0.1, 4, 6.25)
  k.box([0, h + 1.2, 0], [w - 0.1, 2.4, 5.6], iron)
  for (const s of [-1, 1]) k.box([0, h + 1.46, 1.71 * s], [w + 0.24, 0.21, 4.4], snow, [s * 0.62, 0, 0])
  for (let j = 0; j < cols; j++) {
    const x = ((j + 0.5) / cols - 0.5) * w
    for (let y = 2; y < h - 1; y += 3.11) {
      const top = y > 3
      k.box([x, y, 3.02], [1.41, top ? 2.16 : 3.34, 0.27], top ? stone : iron)
      k.box(
        [x, y, 3.17],
        [1.19, top ? 1.86 : 2.79, 0.075],
        rand() > 0.23 ? paneColors[Math.floor(rand() * 5)] : 0x414460,
        [0, 0, 0],
        windows,
      )
      k.box([x, y, 3.22], [0.073, top ? 2 : 2.9, 0.08], iron)
      k.box([x, y + 0.26, 3.22], [1.29, 0.08, 0.08], iron)
      if (top) k.box([x, y - 1.11, 3.21], [1.64, 0.15, 0.41], snow)
      else k.glow([x, y, 3.44], 5, 0xff8c32, 0.41)
    }
    if (j % 2 === 0) {
      k.box([x, h + 1.42, 2.63], [1.4, 1.7, 1.12], iron)
      k.box([x, h + 1.44, 3.2], [1, 1.34, 0.03], 0xffb965, [0, 0, 0], windows)
      k.box([x, h + 2.32, 2.63], [1.56, 0.2, 1.39], snow)
    }
  }
  for (const s of [-1, 1]) k.box([s * (w * 0.44), h + 2.6, 0], [1, 2.4, 1.4], c)
  if (berlin) k.shape(triangle, [0, h + 0.89, 3.1], [w * 0.58, 2.1, 0.64], c)
}
function london(k: Kit, compact: boolean) {
  k.at(
    compact ? [-9.35, 0, -25] : [-15.2, 0, -21.5],
    0.32,
    () => {
      k.box([0, 8, 0], [5.3, 16, 5.3], 0xf1ad52)
      for (let j = 0; j < 4; j++)
        k.at([0, 0, 0], (j * Math.PI) / 2, () => {
          for (let i = -2; i <= 2; i++) {
            k.box([i, 6, 2.66], [0.5, 10, 0.12], 0x47343a)
            k.box([i + 0.45, 6, 2.72], [0.17, 10.2, 0.22], light)
            k.box([i, 8.29, 2.74], [0.16, 4.18, 0.06], 0xffac47, [0, 0, 0], lit)
          }
          k.box([0, 13.35, 2.66], [4.36, 4.36, 0.1], iron)
          k.shape(dial, [0, 13.35, 2.75], [2, 2, 1], 0xffffff, clock)
          k.glow([0, 13.4, 2.85], 7, 0xffbd5a, 0.42, 0)
          k.cyl([2.4, 17.4, 2.4], 0.31, 3, bronze, 0, 4)
        })
      for (const y of [10.8, 15.9, 16.54, 20]) roof(k, y === 20 ? 3 : 5.74, y, y === 20 ? 3 : 5.74)
      for (const [y, r, h, t] of [
        [17.86, 4.04, 2.65, 0.42],
        [19.65, 1.6, 1.5, 1],
        [21.84, 2.17, 3.7, 0],
      ])
        k.cyl([0, y, 0], r, h, bronze, t, 4, matte, [0, 0.785, 0])
      k.cyl([0, 23.84, 0], 0.07, 1.67, gold)
    },
    compact ? 0.91 : 0.81,
  )
  k.at([1, 0, -24], 0, () => {
    k.box([0, 4, 0], [26, 8, 6], stone)
    roof(k, 27, 8, 7.5)
    colonnade(k, 8, 2.2, 8, 6)
    k.box([0, 8.29, 5], [18, 0.85, 4], light)
    k.shape(triangle, [0, 9.55, 7], [10, 2.3, 0.65], light)
    k.cyl([0, 10, 0], 3.7, 4, light)
    k.ball([0, 12, 0], [3.82, 3.11, 3.82], bronze)
    for (let i = -6; i <= 6; i++) {
      k.box([i * 2, 4, 3.11], [1.16, 4, 0.28], bronze)
      k.box([i * 2, 4.34, 3.27], [0.88, 2.6, 0.1], 0xffb74d, [0, 0, 0], windows)
      k.glow([i * 2, 4.23, 3.6], 4, 0xff9834, 0.62)
    }
  })
  k.at([compact ? 6.86 : 11, 0, -9], 0, () => {
    k.box([0, 1.3, 0], [3.4, 2.6, 3.4], stone)
    k.cyl([0, 8, 0], 0.71, 11, light, 0.7)
    for (const y of [2.67, 3.1, 13.52]) k.cyl([0, y, 0], 1.04, 0.45, stone)
    k.box([0, 13.88, 0], [2.5, 0.4, 2.5], light)
    k.cyl([0, 14.9, 0], 0.45, 1.82, bronze, 0.67)
    k.ball([0, 16.01, 0], 0.31, bronze)
    k.ball([0, 16.24, 0], [0.55, 0.18, 0.27], bronze)
    k.line([0.2, 15.7, 0], [0.68, 14.87, 0.07], 0.165, bronze)
    k.line([0.64, 15, 0], [0.71, 14.04, -0.11], 0.06, bronze)
    k.box([0, 2.33, 0], [3.67, 0.2, 3.67], light)
    for (const s of [-1, 1]) {
      k.cyl([s * 0.214, 14.31, 0], 0.14, 0.85, bronze)
      k.ball([s * 1.1, 0.64, 2], [0.52, 0.62, 0.81], bronze)
      k.ball([s * 1.1, 1.27, 2.6], 0.52, bronze)
      k.ball([s * 1.1, 1.23, 2.99], [0.38, 0.33, 0.32], bronze)
      for (const sign of [-1, 1]) {
        k.ball([s * 1.1 + sign * 0.29, 1.71, 2.71], 0.14, bronze)
        k.ball([s * 1.1 + sign * 0.23, 0.47, 2.9], [0.16, 0.22, 0.52], bronze)
      }
    }
  })
  // Double-decker, including both decks, destination blind, headlamps and wheels.
  k.at([compact ? -8.35 : -10, 0, -2], -0.29, () => {
    k.shade(0, 0, 11, 4)
    k.box([0, 2.12, 0], [7.8, 3.35, 2.72], red)
    k.box([0, 3.84, 0], [7.79, 0.13, 2.68], snow)
    k.box([3.95, 0.49, 0], [0.1, 0.2, 2.81], iron)
    k.box([3.96, 2.47, 0], [0.1, 0.52, 2.51], iron)
    k.box([3.29, 1.41, 1.41], [1.03, 1.92, 0.1], iron)
    for (const x of [3.04, 3.52]) k.box([x, 1.71, 1.48], [0.35, 0.98, 0.04], 0xffc674, [0, 0, 0], windows)
    k.box([-0.68, 2.43, 1.39], [4.72, 0.59, 0.041], 0xffead1)
    const route = new T.MeshBasicMaterial({
      map: canvas(512, 64, (c) => {
        c.fillStyle = '#ffebc5'
        c.fillRect(0, 0, 512, 64)
        c.fillStyle = '#711532'
        c.font = 'bold 44px sans-serif'
        c.textAlign = 'center'
        c.fillText('15  •  Trafalgar Square', 256, 48)
      }),
    })
    k.shape(new T.PlaneGeometry(), [-0.68, 2.43, 1.427], [4.72, 0.59, 1], 0xffffff, route)
    for (const s of [-1, 1]) {
      for (const y of [1.71, 3.17]) {
        for (let i = -3; i <= 3; i++)
          k.box([i * 1.08, y, s * 1.374], [0.93, 0.84, 0.05], i % 3 ? 0xf9a653 : 0x544053, [0, 0, 0], windows)
        k.box([s * 3.916, y, 0], [0.04, 0.83, 2.51], 0x222944)
      }
      for (const x of [-2.58, 2.58])
        for (const r of [0.58, 0.31, 0.16])
          k.cyl(
            [x, 0.62, s * (1.55 - r * 0.21)],
            r,
            0.23,
            r === 0.58 ? iron : r === 0.31 ? stone : red,
            1,
            14,
            matte,
            [Math.PI / 2, 0, 0],
          )
      k.box([0, 2.4, s * 1.38], [7.74, 0.092, 0.03], gold)
      k.box([0, 0.66, s * 1.38], [7.74, 0.096, 0.03], iron)
      k.ball([3.95, 0.87, s * 1], 0.16, 0xffe883, basic)
      k.glow([4.01, 0.87, s], 1.9, 0xffb726, 0.86, 0)
    }
  })
}
function berlin(k: Kit) {
  // Matches the Gate footprint omitted from the bundled Berlin LoD2 crop.
  k.at([4.5, 0, -20.8], 0.16, () => {
    for (const z of [-2, 1.9]) colonnade(k, 6, 3.89, 9.25, z, 0.67, 0xffda9b)
    for (let i = 0; i < 6; i++) k.box([(i - 2.5) * 3.89, 4.57, 0], [0.79, 9.14, 3.6], 0xd79257)
    k.box([0, 10.39, 0], [21.94, 2.4, 5.7], 0xe8c288)
    roof(k, 22.64, 9.27, 6.5)
    roof(k, 22.71, 11.67, 6.6)
    for (let x = -10; x <= 10; x += 0.62) k.box([x, 10.78, 2.9], [0.16, 0.94, 0.13], 0x986344)
    k.box([0, 12.41, 0], [13, 1.18, 5.71], light)
    roof(k, 13.24, 13.05, 6)
    for (let i = -6; i <= 6; i++) k.cyl([i, 12.33, 2.89], 0.21, 0.86, 0xc0ad8e, 0.6)
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 3.89
      k.glow([x, 6.1, 3], 8.3, 0xffa029, 0.59)
      k.glow([x, 9.84, 3.1], 5.28, 0xff981e, 0.64)
    }
    for (const x of [-2.08, -0.73, 0.73, 2.08]) {
      k.ball([x, 14.62, 0.6], [0.51, 0.64, 1.18], bronze)
      const head = x + Math.sign(x) * 0.27
      k.line([x, 14.68, 1.2], [head, 15.67, 1.49], 0.32, bronze)
      k.ball([head, 15.64, 1.74], [0.33, 0.36, 0.53], bronze)
      k.ball([head, 15.45, 2.07], [0.28, 0.25, 0.32], bronze)
      for (const s of [-1, 1]) {
        k.cyl([head + s * 0.15, 16.05, 1.6], 0.095, 0.43, bronze, 0)
        k.line([x + s * 0.21, 14.53, 0.81], [x + s * 0.32, 13.26, 1.13], 0.115, bronze)
      }
    }
    k.cyl([0, 15, -0.7], 0.52, 3.8, bronze, 0.56)
    k.ball([0, 17, -0.7], 0.37, bronze)
    k.cyl([0.61, 16, 0], 0.083, 4.4, bronze)
    for (const s of [-1, 1])
      k.ball([0.61 + s * 0.64, 18.05, 0], [0.76, 0.24, 0.28], bronze, matte, [0, 0, s * 0.42])
  })
}
function stall(k: Kit, x: number, z: number, angle: number, n: number) {
  k.at([x, 0, z], angle, () => {
    k.shade(0, 0, 8, 6)
    k.box([0, 1.4, -1.2], [5, 2.8, 0.14], 0x783c27)
    k.box([0, 1.53, -1.11], [4.61, 2.3, 0.1], 0xfda435, [0, 0, 0], windows)
    for (let j = 0; j < 5; j++) k.box([0, 0.15 + j * 0.24, 1], [5, 0.21, 0.33], 0x9c4929)
    k.box([0, 1.25, 1], [5.4, 0.15, 0.68], 0x622932)
    for (const s of [-1, 1]) {
      k.box([s * 2.28, 1.62, 1], [0.24, 3.24, 0.24], 0x783719)
      k.box([s * 1.43, 3.71, 0], [3.33, 0.32, 3.9], 0x693026, [0, 0, -s * 0.44])
      k.box([s * 1.43, 3.93, 0], [3.37, 0.2, 4.01], snow, [0, 0, -s * 0.44])
      for (let i = 0; i < 11; i++) {
        const p: V = [s * i * 0.277, 4.09 - i * 0.129, 1.99]
        k.ball(p, 0.089, 0xffe28d, lit)
        k.glow(p, 0.89, 0xff7f08, 1.06)
      }
    }
    k.shape(star, [0, 3.46, 1.96], [0.47, 0.47, 0.47], gold, lit)
    k.box([0, 2.84, 0.96], [5.14, 0.19, 0.39], 0x2d5535)
    for (let i = -4; i <= 4; i++) {
      k.cyl([i * 0.51, 2.524, 1.12], 0.013, 0.55, gold)
      k.ball([i * 0.51, 2.28 + Math.abs(i % 2) * 0.23, 1.12], 0.132, i % 2 ? red : gold, matte)
    }
    k.cyl([0.32, 1.55, -0.33], 0.34, 0.83, 0x245746)
    k.ball([0.32, 2.03, -0.33], 0.233, 0xf5a782)
    k.cyl([0.32, 2.33, -0.33], 0.25, 0.36, red, 0.29)
    k.cyl([0.32, 2.19, -0.33], 0.26, 0.09, snow)
    k.glow([0, 2.16, 1.21], 6, 0xff8516, 0.65)
    k.shade(0, 2, 7, 5, 0.029, true)
    for (let i = -6; i <= 6; i++)
      k.ball([i * 0.32, 1.53, 1], [0.14, 0.19, 0.16], [red, gold, iron, snow][(i + 8 + n) % 4])
  })
}
function flag(k: Kit, x: number, z: number, side: number) {
  k.at([x, 0, z], 0.41 * side, () => {
    k.cyl([0, 3.2, 0], 0.043, 6.4, light)
    k.ball([0, 6.48, 0], 0.105, gold)
    for (let i = 0; i < 9; i++) k.box([side * 0.866, 6.24 - i * 0.12, 0], [1.76, 0.121, 0.046], i % 2 ? snow : red)
    k.box([side * 0.39, 6.02, 0], [0.78, 0.57, 0.07], 0x1e397a)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++)
        for (const face of [-1, 1]) k.dot([side * (0.097 + i * 0.19), 5.84 + j * 0.18, face * 0.041], 0.036, snow)
  })
}
export function city(index: number, compact: boolean) {
  const k = new Kit(),
    rand = random(79),
    ny = index === 1
  k.castShadow = false
  if (index !== 2) downtown(k, ny)
  if (ny) {
    rockefeller(k)
    for (const s of [-1, 1])
      for (const z of [-8.9, -3.1, 2.65]) flag(k, s * 12.35, z, s)
  } else if (index === 0) london(k, compact)
  else {
    berlin(k)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        stall(k, s * ((compact ? 7.2 : 8.7) + i * 5), -2 + i * 3, -s * (0.22 + i * 0.22), i)
    return { group: k.finish(), trees: [] }
  }
  if (!ny) {
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) * tau) / 18
      if (Math.cos(a) > 0.79) continue
      k.at([30 * Math.sin(a), 0, -30 * Math.cos(a)], -a, () => terrace(k, 10.3, 10 + Math.floor(rand() * 2) * 3.1, false, i))
    }
    for (const s of [-1, 1]) k.at([s * 20, 0, -28], -s * 0.28, () => terrace(k, 11, 10, false, 8))
  }
  const trees = []
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28,
      r = 18.9 + rand() * 2.2
    if (Math.cos(a) < -0.54 || (Math.cos(a) > 0.6 && !ny)) continue
    const part = new Kit()
    part.castShadow = false
    const x = r * Math.sin(a),
      z = -r * Math.cos(a)
    fir(part, x, z, 4 + rand() * 5, i % 3 !== 0)
    const group = part.finish()
    k.group.add(group)
    trees.push({ group, x, z })
  }
  return { group: k.finish(), trees }
}
