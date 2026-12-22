import * as T from 'three'
import { Kit, type V, gold, snow, iron, lit, shiny, random, tau, canvas } from './kit'

const limestone = 0xb9a894, pale = 0xd1c2ad, trim = 0xa79887, recess = 0x45495b
const glass = [0x434c64, 0x51596b, 0x5f6575, 0xa68a75, 0xe9b88c, 0xffd5a5]

function block(k: Kit, rand: () => number, x: number, z: number, bottom: number, h: number, w: number, d: number, base = false) {
  k.at([x, bottom, z], 0, () => {
    k.box([0, h / 2, 0], [w, h, d], limestone)
    k.box([0, h - 0.13, 0], [w + 0.21, 0.26, d + 0.21], pale)
    k.box([0, h + 0.04, 0], [w + 0.25, 0.09, d + 0.25], snow)
    for (let side = 0; side < 4; side++) {
      k.at([0, 0, 0], side * tau / 4, () => {
        const span = side % 2 ? d : w, face = (side % 2 ? w : d) / 2
        const bays = Math.max(2, Math.round((span - 0.55) / 1.07)), step = (span - 0.56) / bays
        const sill = base ? 3.9 : 0.47
        for (let j = 0; j < bays; j++) {
          const u = (j + 0.5 - bays / 2) * step
          k.box([u, (h + sill) / 2 - 0.14, face + 0.017], [step * 0.63, h - sill - 0.28, 0.039], trim)
          k.box([u + step / 2, (h + sill) / 2 - 0.1, face + 0.055], [0.12, h - sill - 0.2, 0.12], pale)
          for (let y = sill + 0.48; y < h - 0.52; y += 0.88) {
            const color = glass[Math.floor(rand() * glass.length)]
            k.box([u, y, face + 0.044], [step * 0.57, 0.63, 0.031], color, [0, 0, 0], color >= glass[4] ? lit : undefined)
            if (j % 2 === 0) k.box([u, y, face + 0.067], [0.045, 0.63, 0.029], trim)
          }
          if (base) {
            k.box([u, 1.66, face + 0.075], [step * 0.66, 2.65, 0.17], recess)
            k.box([u, 1.53, face + 0.166], [step * 0.48, 2.13, 0.035], j % 3 ? 0xf6be81 : 0x63586b, [0, 0, 0], j % 3 ? lit : undefined)
            k.box([u, 1.91, face + 0.2], [step * 0.57, 0.09, 0.065], iron)
          }
        }
        if (base) for (const y of [0.25, 3.14, 3.69]) {
          k.box([0, y, face + 0.108], [span, 0.14, 0.23], pale)
        }
      })
    }
  })
}

const entranceSign = new T.MeshBasicMaterial({
  map: canvas(512, 96, (ctx) => {
    ctx.fillStyle = '#373247'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#b89763'
    ctx.strokeRect(4, 4, 504, 88)
    ctx.fillStyle = '#e8d2a4'
    ctx.font = '32px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('30  ROCKEFELLER  PLAZA', 256, 49)
  }),
})
const signPanel = new T.PlaneGeometry(1, 1)

export function rockefeller(k: Kit) {
  const rand = random(30)
  // The broad entrance plinth faces the tree. Each upper slab steps back in
  // depth as well as width, so the crown reads from the front and in orbit.
  const towerX = 1.6
  block(k, rand, towerX, -36.5, 0, 8.15, 20.4, 21, true)
  block(k, rand, towerX, -41.0, 8.1, 5.85, 16.4, 19.0)
  block(k, rand, towerX, -42.1, 13.9, 4.35, 13.6, 18.0)
  block(k, rand, towerX, -43.6, 18.2, 7.7, 10.1, 16.4)
  block(k, rand, towerX, -45.15, 25.85, 2.65, 7.5, 13.15)
  block(k, rand, towerX, -46.4, 28.45, 1.2, 4.9, 10.4)
  k.at([towerX, 0, -25.86], 0, () => {
    k.box([0, 2.9, 0.27], [5.9, 5.8, 0.57], pale)
    k.box([0, 4.63, 0.58], [4.6, 1.75, 0.17], 0x605565)
    for (let i = -3; i <= 3; i++) {
      k.line([i * 0.55, 4.57 - Math.abs(i) * 0.16, 0.72], [i * 0.38, 5.06, 0.72], 0.075, 0xd1ad76)
    }
    k.shape(signPanel, [0, 3.58, 0.68], [4.5, 0.64, 1], 0xffffff, entranceSign)
    for (const x of [-1.4, 0, 1.4]) {
      k.box([x, 1.66, 0.59], [1.27, 2.78, 0.12], 0x2d293b)
      k.box([x, 1.66, 0.67], [1.08, 2.45, 0.055], 0xffc48a, [0, 0, 0], lit)
      k.box([x, 1.66, 0.72], [0.085, 2.45, 0.045], iron)
    }
    k.glow([0, 1.65, 0.82], 7.5, 0xff9f3c, 0.7)
  })
  // Lower blocks define the narrow plaza without putting a ring of towers
  // around the rink. The offset wings keep their silhouettes distinct.
  for (const side of [-1, 1]) {
    const x = side * 22, z = side < 0 ? -19.3 : -23.1
    block(k, rand, x, z, 0, 11.7, 13.2, 19, true)
    block(k, rand, x + side * 0.6, z - 1.1, 11.65, 3.1, 11.5, 15.3)
    block(k, rand, side * 31, z - 6, 0, 18, 8.8, 16, true)
  }
}

const zodiac = new T.TorusGeometry(1.34, 0.057, 6, 48)
const gilding = 0xeeb449, highlight = 0xffce68
// A small hand-built interpretation rather than a scan of the sculpture.
export function prometheus(k: Kit, x: number, z: number) {
  k.at([x, -0.22, z], 0, () => {
    k.box([0, 0.69, -0.55], [5.65, 2.56, 0.42], 0x806076)
    for (const x of [-2.15, 2.15]) k.box([x, 0.8, -0.32], [0.026, 2.28, 0.018], 0x96778b)
    k.box([0, 1.99, -0.55], [5.79, 0.13, 0.57], 0xc3a3a2)
    k.box([0, -0.22, 0.03], [4.25, 0.67, 0.73], 0x765567)
    k.shape(zodiac, [0, 1.0, -0.17], [1.14, 0.8, 0.8], gilding, shiny, [0, 0.15, -0.25])
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12
      const x = 1.52 * Math.cos(a), y = 1.07 * Math.sin(a)
      k.ball([x * 0.97 + y * 0.24, 1 - x * 0.24 + y * 0.97, -0.02 - x * 0.15], 0.073, highlight, shiny)
    }
    const hip: V = [-0.48, 0.84, 0.25], shoulder: V = [0.43, 1.29, 0.34]
    k.ball([-0.02, 1.07, 0.31], [0.69, 0.26, 0.235], gilding, shiny, [0, 0, 0.45])
    k.ball(hip, [0.31, 0.23, 0.25], gilding, shiny)
    k.ball([0.63, 1.32, 0.38], [0.24, 0.21, 0.21], highlight, shiny)
    k.ball([0.59, 1.4, 0.29], [0.25, 0.18, 0.17], gilding, shiny)
    k.ball([0.8, 1.3, 0.45], [0.095, 0.055, 0.07], highlight, shiny)
    for (const [a, b, c, r] of [
      [shoulder, [0.89, 0.95, 0.59], [1.23, 0.71, 0.51], 0.13],
      [[0.33, 1.34, 0.27], [0.55, 1.72, 0.35], [0.94, 1.88, 0.35], 0.12],
      [hip, [-0.72, 0.35, 0.48], [-1.39, 0.27, 0.37], 0.16],
      [hip, [-1.0, 0.69, 0.09], [-1.3, 0.43, 0.08], 0.14],
    ] as [V, V, V, number][]) {
      k.line(a, b, r, gilding, shiny, 9)
      k.ball(b, r, gilding, shiny)
      k.line(b, c, r * 0.76, gilding, shiny, 9)
      k.ball(c, r * 0.85, highlight, shiny)
    }
    for (const [x, y, a] of [[0.96, 1.99, 0.2], [1.07, 2.08, -0.38], [0.89, 2.05, 0.45]]) {
      k.ball([x, y, 0.35], [0.058, 0.18, 0.052], gold, lit, [0, 0, a])
    }
    k.glow([0, 0.68, 0.73], 3.4, 0xffb655, 0.36)
  }, 0.9)
}
