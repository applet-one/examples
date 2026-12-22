import * as T from 'three'
import { Kit, type V, type Color, gold, snow, red, iron, lit, matte, shiny, random, tau, canvas } from './kit'
import { fir } from './tree'
import { prometheus } from './rockefeller'

function bow(k: Kit, x: number, y: number, z: number, c: Color) {
  for (const s of [-1, 1]) {
    k.ball([x + s * 0.21, y, z], [0.26, 0.164, 0.1], c, matte, [0, 0, s * 0.38])
    k.box([x + s * 0.15, y - 0.24, z], [0.15, 0.59, 0.056], c, [0, 0, s * 0.37])
  }
  k.ball([x, y, z + 0.03], 0.129, c)
}
function lantern(k: Kit, y: number) {
  k.cyl([0, y, 0], 0.25, 1.08, 0xffdb77, 1.47, 6, lit)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau,
      x = Math.sin(a),
      z = Math.cos(a)
    k.line([x * 0.25, y - 0.54, z * 0.25], [x * 0.38, y + 0.54, z * 0.38], 0.032, iron)
  }
  k.cyl([0, y + 0.54, 0], 0.46, 0.11, iron)
  k.cyl([0, y - 0.54, 0], 0.34, 0.16, iron, 0.88)
  k.cyl([0, y + 0.79, 0], 0.5, 0.42, iron, 0.12, 6)
  k.cyl([0, y + 0.86, 0], 0.46, 0.38, snow, 0.12, 6)
  k.ball([0, y + 1.12, 0], 0.112, gold)
  k.glow([0, y, 0], 5, 0xff8c2f, 0.85)
  k.glow([0, y, 0.32], 1.7, 0xffcd48, 0.96)
}
function lamp(k: Kit, x: number, z: number, h: number) {
  k.at([x, 0, z], 0, () => {
    k.shade(0, 0, 8, 7, 0.026, true)
    k.shade(0, 0, 1.5, 1.4, 0.03)
    k.cyl([0, h * 0.48, 0], 0.122, h * 0.96, iron, 0.68)
    k.cyl([0, 0.66, 0], 0.232, 1.25, iron, 0.68)
    for (const y of [0.11, 0.24, 1.24, h - 1.11, h - 0.72]) k.cyl([0, y, 0], y < 0.3 ? 0.34 : 0.195, 0.113, iron)
    for (const y of [1.32, h - 1.02]) k.cyl([0, y, 0], 0.164, 0.07, gold)
    lantern(k, h)
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * tau,
        p: V = [0.498 * Math.sin(a), h - 1.91 + 0.51 * Math.cos(a), 0.105]
      k.ball(p, 0.167, i % 2 ? 0x0e5039 : 0x155f42)
      if (i % 2 === 0) {
        p[2] = 0.253
        k.ball(p, 0.072, i % 4 ? red : gold, shiny)
      }
    }
    bow(k, 0, h - 2.34, 0.33, red)
  })
}
function string(k: Kit, a: V, b: V, sag: number, n: number) {
  let prev = a
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      p: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * t * (1 - t) * 4, a[2] + (b[2] - a[2]) * t]
    k.line(prev, p, 0.025, iron)
    prev = p
    const q: V = [p[0], p[1] - 0.119, p[2]]
    k.line(p, q, 0.038, iron)
    k.ball(q, 0.104, 0xffe994, lit)
    k.glow(q, 1.27, 0xff9325, 1)
  }
}
function guest(k: Kit, x: number, z: number, a: number, c: Color, hat: Color, h: number, skate = false) {
  k.at(
    [x, skate ? 0.058 : 0, z],
    a,
    () => {
      k.shade(0, 0, 1.23, 0.74)
      k.cyl([0, 0.74, 0], 0.293, 0.66, c, 0.72)
      k.ball([0, 1.21, 0], 0.237, hat === red ? 0xb76f50 : 0xf0af86)
      k.ball([0, 1.385, 0], [0.254, 0.226, 0.255], hat)
      k.cyl([0, 1.328, 0], 0.266, 0.12, hat)
      k.ball([0, 1.61, 0], 0.095, snow)
      if (skate) k.box([0.02, 1.05, -0.51], [0.16, 0.093, 0.78], hat, [0.18, 0, 0])
      k.cyl([0, 1.047, 0], 0.256, 0.14, hat)
      k.box([0.153, 0.897, 0.215], [0.14, 0.36, 0.069], hat, [0, 0, 0.24])
      for (const s of [-1, 1]) {
        const foot: V = [s * 0.125, skate && s === 1 ? 0.26 : 0.117, skate ? -s * 0.38 : 0.0]
        k.line([s * 0.12, 0.57, 0], foot, 0.093, iron)
        k.ball(foot, [0.12, 0.1, 0.176], iron)
        const hand: V = [s * (skate ? 0.662 : 0.32), skate ? 0.94 + s * 0.13 : 0.597, 0.14]
        k.line([s * 0.162, 0.94, 0], hand, 0.094, c)
        k.ball(hand, 0.102, hat)
        k.ball([s * 0.092, 1.212, 0.213], 0.028, iron)
      }
    },
    h,
  )
}
function gift(i: number, x: number, z: number, angle: number, scale: number) {
  const base = new Kit(),
    lid = new Kit(),
    c = [red, 0x1b8c81, 0xffb028, 0x901235, 0x4278bb][i % 5],
    ribbon = [gold, snow, red, gold, gold][i % 5]
  base.shade(0, 0, 2.1, 1.8)
  base.box([0, 0.39, 0], [1, 0.78, 1], c)
  base.box([0, 0.41, 0], [1.013, 0.82, 0.16], ribbon)
  base.box([0, 0.41, 0], [0.16, 0.82, 1.013], ribbon)
  lid.box([0, 0, 0], [1.06, 0.21, 1.06], c)
  lid.box([0, 0, 0], [1.07, 0.23, 0.17], ribbon)
  lid.box([0, 0, 0], [0.17, 0.23, 1.07], ribbon)
  for (const s of [-1, 1]) lid.ball([s * 0.132, 0.195, 0], [0.17, 0.085, 0.081], ribbon, shiny, [0, 0, s * 0.4])
  const group = base.finish(),
    top = lid.finish()
  top.position.y = 0.824
  group.add(top)
  group.position.set(x, 0, z)
  group.rotation.y = angle
  group.scale.setScalar(scale)
  return { group, top }
}
function snowman() {
  const body = new Kit(),
    arm = new Kit()
  body.ball([0, 0.68, 0], [0.75, 0.79, 0.72], snow)
  body.ball([0, 1.5, 0], 0.566, snow)
  body.ball([0, 2.21, 0], 0.483, snow)
  body.cyl([0, 2.612, 0], 0.556, 0.096, iron)
  body.cyl([0, 2.88, 0], 0.36, 0.51, iron)
  body.cyl([0, 2.733, 0], 0.368, 0.13, red)
  body.cyl([0, 3.151, 0], 0.36, 0.069, snow)
  for (const s of [-1, 1]) body.ball([s * 0.183, 2.294, 0.429], 0.063, iron)
  body.cyl([0, 2.212, 0.606], 0.083, 0.372, 0xff7926, 0, 9, matte, [1.52, 0, 0])
  body.cyl([0, 1.89, 0], 0.5, 0.21, red)
  body.box([0.266, 1.64, 0.473], [0.22, 0.7, 0.109], red, [0, 0, 0.22])
  body.ball([0, 1.548, 0.566], 0.068, iron)
  body.ball([0, 1.255, 0.513], 0.067, iron)
  body.line([0.417, 1.526, 0], [1.051, 1.78, 0], 0.054, 0x533527)
  arm.line([0, 0, 0], [-0.673, 0.517, 0], 0.057, 0x533527)
  arm.line([-0.436, 0.34, 0], [-0.44, 0.621, 0], 0.041, 0x533527)
  const group = body.finish(),
    wave = arm.finish()
  wave.position.set(-0.42, 1.52, 0)
  group.add(wave)
  group.position.set(-7.23, 0, 6.35)
  group.rotation.y = 0.35
  group.scale.setScalar(0.85)
  return { group, wave }
}
const iceTex = canvas(1024, 1024, (ctx) => {
  const rand = random(132),
    g = ctx.createRadialGradient(512, 512, 0, 512, 512, 512)
  g.addColorStop(0, '#4272ad')
  g.addColorStop(1, '#93b7e0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1024, 1024)
  ctx.strokeStyle = '#e2f6ff5e'
  for (let i = 0; i < 350; i++) {
    ctx.beginPath()
    ctx.arc(rand() * 1024, rand() * 1024, rand() * 380, rand() * tau, rand() * tau)
    ctx.lineWidth = rand() * 1
    ctx.stroke()
  }
  for (const [u, w] of [
    [0.5, 0.36],
    [0.05, 0.08],
    [0.95, 0.08],
  ]) {
    const hue = ctx.createRadialGradient(1024 * u, 60, 0, 1024 * u, 60, 320)
    hue.addColorStop(0, '#ffb054bf')
    hue.addColorStop(1, '#ec904a00')
    ctx.fillStyle = hue
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 1700; i++) {
      const x = (rand() - 0.5) * (rand() * 1024 * w + 8),
        y = rand() * 830
      ctx.fillStyle = `rgba(255,204,120,${0.65 * rand()})`
      ctx.fillRect(1024 * u + x, y, 5 + rand() * 26, 1 + rand() * 6)
    }
  }
})
const ice = new T.MeshBasicMaterial({ map: iceTex })
const rinkWidth = 19.8, rinkLength = 14.8, rinkZ = 13.25, rinkY = -0.62
const rinkOutline = new T.Shape()
{
  const w = rinkWidth / 2, h = rinkLength / 2, r = 1.65
  rinkOutline.moveTo(-w + r, -h)
  rinkOutline.lineTo(w - r, -h)
  rinkOutline.quadraticCurveTo(w, -h, w, -h + r)
  rinkOutline.lineTo(w, h - r)
  rinkOutline.quadraticCurveTo(w, h, w - r, h)
  rinkOutline.lineTo(-w + r, h)
  rinkOutline.quadraticCurveTo(-w, h, -w, h - r)
  rinkOutline.lineTo(-w, -h + r)
  rinkOutline.quadraticCurveTo(-w, -h, -w + r, -h)
}
const rink = new T.ShapeGeometry(rinkOutline, 8)
{
  const uv = rink.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / rinkWidth + 0.5, uv.getY(i) / rinkLength + 0.5)
  rink.rotateX(-Math.PI / 2)
}
function rinkGround() {
  const outside = new T.Shape().moveTo(-115, -115).lineTo(115, -115).lineTo(115, 115).lineTo(-115, 115).closePath()
  outside.holes.push(new T.Path(rinkOutline.getPoints(8).map(p => new T.Vector2(p.x, p.y - rinkZ))))
  return new T.ShapeGeometry(outside)
}
function lowerPlaza(k: Kit) {
  k.shape(rink, [0, rinkY, rinkZ], [1, 1, 1], 0xffffff, ice)
  const edge = rinkOutline.getPoints(8)
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i], x = (a.x + b.x) / 2, z = rinkZ - (a.y + b.y) / 2
    const length = a.distanceTo(b), angle: V = [0, Math.atan2(b.y - a.y, b.x - a.x), 0]
    k.box([x, rinkY / 2, z], [length + 0.035, -rinkY + 0.06, 0.17], 0x7d687e, angle)
    k.box([x, 0.018, z], [length + 0.05, 0.115, 0.25], snow, angle)
  }
  prometheus(k, 0, rinkZ - rinkLength / 2 + 0.58)
}
export function plaza(index: number) {
  const k = new Kit(),
    rand = random(108),
    ny = index === 1
  const ground = new T.Mesh(ny ? rinkGround() : new T.PlaneGeometry(230, 230), new T.MeshLambertMaterial({ color: 0xb8cffa }))
  const skaters: T.Group[] = []
  const garlands: T.Group[] = []
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  k.group.add(ground)
  for (let i = 0; i < 240; i++) {
    const a = rand() * tau,
      r = 13 + rand() * 15
    if (ny && Math.cos(a) > 0.61) continue
    k.ball([r * Math.sin(a), 0, r * Math.cos(a)], [1 + rand() * 3, 0.25 + rand() * 0.63, 1 + rand()], snow)
  }
  if (ny) {
    lowerPlaza(k)
    for (const [coat, hat, h] of [
      [0xe73945, snow, 0.91],
      [0x296e99, 0xfdb129, 1.02],
      [0xb3163e, red, 0.79],
    ]) {
      const skater = new Kit()
      guest(skater, 0, 0, 0, coat, hat, h, true)
      skater.castShadow = false
      const group = skater.finish()
      skaters.push(group)
      k.group.add(group)
    }
  }
  for (const s of [-1, 1]) {
    lamp(k, 10.15 * s, 7.53, 5.51)
    lamp(k, 6.61 * s, -4, 4.64)
    lamp(k, 13 * s, -8.6, 4.91)
    fir(k, s * 13.9, 6.37, 8.73, true)
    fir(k, s * 11.82, 5.45, 5.68)
    fir(k, s * 5.82, -6, 5.7, true)
    fir(k, s * 8, -10.07, 7, true)
    const strings = new Kit()
    string(strings, [s * 19, 13.16, 7.8], [s * 6.4, 8.76, -11.82], 2.42, 26)
    strings.cyl([s * 6.4, 4.4, -11.82], 0.078, 8.8, iron)
    string(strings, [s * 6.4, 8.76, -11.82], [0, 8.4, -15], 1.36, 12)
    const garland = strings.finish()
    garlands.push(garland)
    k.group.add(garland)
    for (let i = 0; i < 18; i++) {
      const x = 10 + rand() * 5,
        z = rand() * 3.24 + 5.33
      k.ball([s * x, 0, z], [0.66 + rand(), 0.22 + rand() * 0.46, 0.89], snow)
    }
    for (let i = 0; i < 6; i++) {
      const x = rand() * 6 + 5.75,
        z = rand() * 3.2 + 1.04
      guest(
        k,
        s * x,
        z,
        -s * (0.87 + rand()),
        [0x98304b, 0x374268, 0x127570, 0xd18d42, 0x275394, 0xcc2031][i],
        i % 2 ? red : snow,
        0.77 + rand() * 0.38,
      )
    }
    if (!ny && s < 0) {
      guest(k, -3.7, 7.64, 0.35, red, 0xfbc44a, 0.87)
      guest(k, -4.68, 7.69, -0.61, iron, snow, 1.19)
    }
    if (!ny && s > 0) {
      guest(k, 5.89, 6.1, -0.7, 0x5278af, red, 1.03)
      guest(k, 4.86, 7.16, -2, 0x236163, gold, 1.08)
    }
  }
  k.shade(-7.23, 6.35, 3, 1.97)
  k.shade(0, 0, 16, 15, 0.031, true)
  for (let i = 0; i < 130; i++) {
    const x = rand() * 22 - 11,
      z = rand() * 9.31
    if (ny && z > 6) continue
    k.dot([x, 0.049, z], 0.021 + rand() * 0.019, snow)
  }
  const gifts = []
  for (let i = 0; i < 28; i++) {
    const a = i < 22 ? (i / 22) * tau : (i - 24.5) * 0.331,
      r = i < 22 ? 4.04 + rand() * 0.5 : 5.09,
      scale = i < 22 ? 0.74 + rand() * 0.49 : 0.48 + rand() * 0.26
    const g = gift(i, Math.sin(a) * r, Math.cos(a) * r, a + 0.74 * rand() - 0.31, scale)
    k.group.add(g.group)
    gifts.push(g)
  }
  const man = snowman()
  k.group.add(man.group)
  function skate(t: number) {
    skaters.forEach((g, i) => {
      const phase = t * [0.132, -0.105, -0.121][i] + [-0.68, 0.56, 0.98][i]
      const x = Math.sin(phase),
        z = Math.cos(phase)
      g.position.set(x * (8 - i * 0.8), rinkY, rinkZ - z * (5.87 - i * 0.84))
      g.rotation.y = Math.atan2(z, x) + (i ? Math.PI : 0)
      g.rotation.z = Math.sin(t * 3 + i) * 0.086
    })
  }
  return { group: k.finish(), man, gifts, skate, garlands }
}
export function iceLight(power: number) {
  ice.color.setScalar(0.49 + 0.51 * power)
}
