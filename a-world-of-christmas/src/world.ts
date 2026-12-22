import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lit, matte, basic, pool, screenHeight, uniforms, windows, tau, random } from './kit'
import { tree, treeLight, decorations } from './tree'
import { city } from './cities'
import { plaza, iceLight } from './plaza'
import { sky, snowfall } from './sky'

export function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.25, 220)
  const fog = (scene.fog = new T.FogExp2(0x465794, 0.0127))
  // Cut away the near side of the street as the camera orbits, never the snow underfoot.
  const clip = new T.Plane(new T.Vector3(0, 0, -1), 17)
  renderer.localClippingEnabled = true
  for (const material of [matte, basic, windows, lit]) material.clippingPlanes = [clip]
  const updateSky = sky(scene),
    updateSnow = snowfall(scene)
  const fill = new T.HemisphereLight(0xb3ceff, 0x776b9d, 1.53),
    key = new T.DirectionalLight(0xffefdf, 1.54)
  key.position.set(-12, 22, 10)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 0.1, far: 78 })
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.normalBias = 0.044
  key.shadow.bias = -0.00015
  key.shadow.radius = 3
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const treeGlow = new T.PointLight(0xffa644, 84, 14, 1.68)
  treeGlow.position.set(0, 5.7, 5.85)
  scene.add(fill, key, treeGlow)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.085
  controls.rotateSpeed = 0.48
  controls.minPolarAngle = 0.73
  controls.maxPolarAngle = Math.PI / 2 + 0.065
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let idle = 0,
    dragging = false,
    snow = 1,
    on = true,
    elapsed = 0,
    level = 15,
    power = 1,
    since = 10,
    active = 1
  const home = 30.25
  let pixelHeight = 0,
    compact = canvas.clientWidth / canvas.clientHeight < 0.82
  controls.addEventListener('start', () => {
    idle = 0
    dragging = true
  })
  controls.addEventListener('end', () => {
    idle = 0
    dragging = false
  })
  const pine = tree(),
    styles = [decorations(0), decorations(1), decorations(2)]
  const streets = new Map<number, ReturnType<typeof city>>()
  const plazas = new Map<number, ReturnType<typeof plaza>>()
  function environment(i: number) {
    const id = compact ? i + 3 : i
    if (!streets.has(id)) streets.set(id, city(i, compact))
    if (!plazas.has(i)) plazas.set(i, plaza(i))
    return { buildings: streets.get(id)!, square: plazas.get(i)! }
  }
  let { buildings, square } = environment(active)
  const berlinBlocks = new T.Group()
  berlinBlocks.visible = false
  let requestedBerlin = false
  scene.add(pine.group, styles[0], buildings.group, square.group, berlinBlocks)
  async function showBerlin(show: boolean) {
    berlinBlocks.visible = show
    if (!show || requestedBerlin) return
    requestedBerlin = true
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
      const { scene: blocks } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/pariser-platz.glb`)
      blocks.traverse((object) => {
        if (!(object instanceof T.Mesh)) return
        const materials: T.Material[] = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of materials) material.clippingPlanes = [clip]
      })
      berlinBlocks.add(blocks)
    } catch (error) {
      requestedBerlin = false
      console.warn('Pariser Platz buildings could not load; keeping the procedural Gate.', error)
    }
  }
  function reset() {
    idle = 0
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    camera.position.set(0, 9.3, home)
    controls.target.set(0, 6.27, 0)
    controls.update()
  }
  canvas.addEventListener('keydown', (e) => {
    const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    switch (e.key) {
      case 'ArrowLeft':
        offset.theta -= 0.09
        break
      case 'ArrowRight':
        offset.theta += 0.09
        break
      case 'ArrowUp':
        offset.phi -= 0.05
        break
      case 'ArrowDown':
        offset.phi += 0.05
        break
      case '=':
      case '+':
        offset.radius *= 0.92
        break
      case '-':
        offset.radius /= 0.92
        break
      case 'Home':
        reset()
        return
      default:
        return
    }
    e.preventDefault()
    idle = 0
    camera.position.setFromSpherical(offset).add(controls.target)
    controls.update()
  })
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3600000 / (w * h))))
    renderer.setSize(w, h, false)
    pixelHeight = canvas.height
    screenHeight(pixelHeight)
    camera.aspect = w / h
    const nextCompact = camera.aspect < 0.82
    if (compact !== nextCompact) {
      compact = nextCompact
      switchCity(active)
    }
    const twoRows = w <= 755 && h > 550
    const usable = twoRows ? Math.max(0.39, 1 - 310 / h) : Math.max(0.48, 1 - 218 / h)
    const fovForHeight = (2 * Math.atan(0.247 / usable) * 180) / Math.PI
    const fovForWidth = (2 * Math.atan(0.226 / camera.aspect) * 180) / Math.PI
    camera.fov = Math.max(twoRows ? 50 : 42, fovForHeight, fovForWidth)
    controls.minDistance = home * 0.53
    controls.maxDistance = home * 1.29
    camera.updateProjectionMatrix()
    reset()
  }
  resize()
  window.addEventListener('resize', resize)
  function switchCity(i: number) {
    scene.remove(buildings.group, square.group)
    active = i
    const next = environment(i)
    buildings = next.buildings
    square = next.square
    scene.add(buildings.group, square.group)
    showBerlin(i === 2)
    reset()
    renderer.shadowMap.needsUpdate = true
  }
  renderer.shadowMap.needsUpdate = true
  const lights = (value: boolean) => {
    on = value
    since = 0
    idle = 0
  }
  const style = (index: number) => {
    scene.remove(...styles)
    scene.add(styles[index])
    treeGlow.color.setHex([0xffae51, 0x67c7ff, 0xff8167][index])
  }
  const raycaster = new T.Raycaster(),
    cursor = new T.Vector2(),
    down = new T.Vector2()
  const rand = random(196)
  type Animation = (seconds: number) => void
  const animations = new Map<Animation, number>()
  function animate(seconds: number, fn: Animation) {
    const start = elapsed
    animations.set((t) => fn(Math.min(1, (t - start) / seconds)), start + seconds)
  }
  const confetti = new T.InstancedMesh(new T.BoxGeometry(0.074, 0.131, 0.039), new T.MeshBasicMaterial(), 220)
  confetti.frustumCulled = false
  confetti.visible = false
  scene.add(confetti)
  const parts = Array.from({ length: 220 }, (_, i) => {
    confetti.setColorAt(i, new T.Color([0xffd353, 0x70efff, 0xff6362, 0xffffee][i % 4]))
    return new T.Vector3((rand() - 0.5) * 5, 3 + rand() * 5, (rand() - 0.5) * 5)
  })
  function burst(p: T.Vector3, spread = 1) {
    const m = new T.Object3D()
    confetti.visible = true
    animate(1.67, (t) => {
      parts.forEach((v, i) => {
        m.position.copy(p).addScaledVector(v, t * spread)
        m.position.y -= 8 * t * t * spread
        m.rotation.set(i + t * 13, t * 19, i)
        m.scale.setScalar((1 - t) * 1.46)
        m.updateMatrix()
        confetti.setMatrixAt(i, m.matrix)
      })
      confetti.instanceMatrix.needsUpdate = true
      confetti.visible = t < 1
    })
  }
  const shooting = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: 0xffe693 }),
    64,
  )
  shooting.frustumCulled = false
  shooting.visible = false
  camera.add(shooting)
  scene.add(camera)
  function shoot() {
    const obj = new T.Object3D()
    shooting.visible = true
    animate(1.56, (t) => {
      for (let i = 0; i < 64; i++) {
        const f = t * 1.22 - i * 0.003
        obj.position.set((f - 0.5) * 15 * camera.aspect, 6.54 - f * 3.1, -19)
        obj.scale.setScalar(f < 0 || f > 1 ? 0 : i === 0 ? 0.139 : 0.058 * (1 - i / 64))
        obj.updateMatrix()
        shooting.setMatrixAt(i, obj.matrix)
      }
      shooting.instanceMatrix.needsUpdate = true
      shooting.visible = t < 1
    })
  }
  // Include the gaps between the star's points, especially for touch targets.
  const starTarget = new T.Sphere(pine.topper.position, 1.04)
  function hit(e: PointerEvent) {
    cursor.set((2 * e.clientX) / canvas.clientWidth - 1, 1 - (2 * e.clientY) / canvas.clientHeight)
    camera.updateMatrixWorld()
    raycaster.setFromCamera(cursor, camera)
    if (raycaster.ray.intersectsSphere(starTarget)) return pine.topper
    const targets = [square.man.group, ...square.gifts.map((g) => g.group)]
    const hit = raycaster.intersectObjects(targets, true)[0]
    if (!hit) return
    let obj: T.Object3D = hit.object
    while (obj.parent && !targets.includes(obj as T.Group)) obj = obj.parent
    if (obj.position.distanceTo(camera.position) > camera.position.length() + 0.4) return
    return obj
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging && e.pointerType === 'mouse') canvas.style.cursor = hit(e) ? 'pointer' : 'grab'
  })
  canvas.addEventListener('pointerdown', (e) => down.set(e.clientX, e.clientY))
  canvas.addEventListener('pointerup', (e) => {
    if (down.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 6) return
    const obj = hit(e)
    if (!obj) return
    if (obj === pine.topper) shoot()
    else if (obj === square.man.group) {
      const { group, wave } = square.man
      animate(1.36, (t) => {
        group.position.y = Math.max(0, Math.sin(t * tau)) * 0.6
        wave.rotation.z = Math.sin(t * tau * 3) * 0.65
      })
    } else {
      const gift = square.gifts.find((g) => g.group === obj)!
      burst(obj.position.clone().add(new T.Vector3(0, 1.22, 0)))
      animate(1.53, (t) => {
        const s = Math.sin(t * Math.PI)
        gift.top.position.y = 0.824 + s * 1.11
        gift.top.rotation.z = s * 0.62
      })
    }
  })
  canvas.addEventListener('dblclick', reset)
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.14, Math.max(0, (now - last) / 1000))
    last = now
    elapsed += dt
    since += dt
    idle += dt
    uniforms.time.value = elapsed
    const duration = reduced ? 0.28 : 4
    if (on) {
      const previousLevel = level
      level = Math.min(15, level + (dt * 21) / duration)
      power = Math.min(1, power + ((dt * 4) / duration) * Number(level > 12))
      if (level >= 13.3 && previousLevel < 13.3 && since < duration) {
        if (!reduced) burst(new T.Vector3(0, 10.6, 1), 2.1)
      }
    } else {
      level = Math.max(-1, level - dt * 31)
      power = Math.max(0, power - dt * 2.7)
    }
    treeLight(level, power)
    iceLight(power)
    uniforms.power.value = power
    lit.color.setScalar(0.14 + 0.86 * power)
    windows.color.setScalar(0.26 + 0.74 * power)
    treeGlow.intensity = Math.max(0, Math.min(1, level / 9)) * 35
    fill.intensity = 1.16 + power * 0.67
    key.intensity = 0.48 + 0.99 * power
    pool.opacity = 0.01 + 0.82 * power
    fog.color.set(0x465794).multiplyScalar(0.59 + 0.41 * power)
    controls.autoRotate = !reduced && !dragging && idle > 18
    controls.autoRotateSpeed = 0.18
    controls.update(dt)
    clip.normal.set(-camera.position.x, 0, -camera.position.z).normalize()
    camera.zoom = 1 + (reduced || !on ? 0 : 0.059 * Math.sin(Math.min(since / 4, 1) * Math.PI))
    camera.updateProjectionMatrix()
    pine.topper.rotation.y = controls.getAzimuthalAngle()
    for (const { group, x, z } of buildings.trees) group.visible = clip.normal.x * x + clip.normal.z * z > -13.5
    square.garlands.forEach((g, i) => {
      g.visible = clip.normal.z < 0.24 && clip.normal.x * (i === 0 ? -1 : 1) > -0.92
    })
    updateSnow(dt, pixelHeight, snow)
    updateSky(camera.position, active, compact)
    square.skate(reduced ? 0 : elapsed)
    for (const [fn, end] of animations) {
      fn(elapsed)
      if (elapsed >= end) animations.delete(fn)
    }
    renderer.render(scene, camera)
  })
  return { switchCity, lights, style, reset, snow: (mode: number) => (snow = mode) }
}
