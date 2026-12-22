import * as T from 'three'

export const tau = Math.PI * 2
export type V = [number, number, number]
export type Color = T.ColorRepresentation
export const snow = 0xecf5ff,
  gold = 0xf6ac39,
  iron = 0x182338,
  red = 0xce1835
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function canvas(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export const soft = canvas(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'white')
  g.addColorStop(0.55, '#ffffff74')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
})
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8),
  pebble = new T.IcosahedronGeometry(1, 0)
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const tubes = new Map<string, T.BufferGeometry>()
const shadow = new T.MeshBasicMaterial({
  map: soft,
  transparent: true,
  depthWrite: false,
  opacity: 0.72,
  color: 0x273264,
})
export const pool = new T.MeshBasicMaterial({
  map: soft,
  transparent: true,
  depthWrite: false,
  opacity: 0.62,
  color: 0xffcb76,
})
export const matte = new T.MeshLambertMaterial()
export const shiny = new T.MeshPhongMaterial({ shininess: 30, specular: 0xffe6c6 })
export const basic = new T.MeshBasicMaterial()
export const windows = new T.MeshBasicMaterial()
export const lit = new T.MeshBasicMaterial()
export const uniforms = {
  time: { value: 0 },
  power: { value: 1 },
  level: { value: 16 },
  screenHeight: { value: 1 },
}

// Soft light reflected off the square and uplighting on the surrounding facades.
matte.onBeforeCompile = (shader) => {
  shader.uniforms.power = uniforms.power
  shader.vertexShader =
    'varying vec3 worldPos;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
    worldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`,
    )
  shader.fragmentShader =
    'uniform float power; varying vec3 worldPos;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float r=length(worldPos.xz);
    float rim=1.-smoothstep(0.,2.8,worldPos.y);
    float facade=smoothstep(12.,18.,r)*(1.-smoothstep(2.,11.,worldPos.y));
    float reflected=rim*(1.-smoothstep(5.,9.,r));
    outgoingLight+=power*diffuseColor.rgb*vec3(1.,.41,.11)*(.88*facade+.87*reflected);
    #include <opaque_fragment>`,
    )
}

// One draw per geometry/material pair, even for thousands of tiny facade details.
export class Kit {
  group = new T.Group()
  private batches = new Map<T.BufferGeometry, Map<T.Material, { matrix: T.Matrix4; color: T.Color }[]>>()
  private lights: number[] = []
  castShadow = true
  private basis = new T.Matrix4()
  private transform(p: V, s: V, r: V | T.Quaternion) {
    const q = r instanceof T.Quaternion ? r : new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ'))
    return new T.Matrix4().compose(new T.Vector3(...p), q, new T.Vector3(...s)).premultiply(this.basis)
  }
  at(p: V, angle: number, fn: () => void, scale = 1) {
    const prev = this.basis
    this.basis = this.transform(p, [scale, scale, scale], [0, angle, 0])
    fn()
    this.basis = prev
  }
  shape(g: T.BufferGeometry, p: V, s: V, c: Color, m: T.Material = matte, r: V | T.Quaternion = [0, 0, 0]) {
    if (!this.batches.has(g)) this.batches.set(g, new Map())
    const materials = this.batches.get(g)!
    if (!materials.has(m)) materials.set(m, [])
    materials.get(m)!.push({ matrix: this.transform(p, s, r), color: new T.Color(c) })
  }
  box(p: V, size: V, c: Color, r: V = [0, 0, 0], m: T.Material = matte) {
    this.shape(cube, p, size, c, m, r)
  }
  ball(p: V, size: V | number, c: Color, m: T.Material = matte, r: V = [0, 0, 0]) {
    this.shape(sphere, p, typeof size === 'number' ? [size, size, size] : size, c, m, r)
  }
  dot(p: V, rad: number, c: Color, m: T.Material = basic) {
    this.shape(pebble, p, [rad, rad, rad], c, m)
  }
  cyl(
    p: V,
    radius: number,
    height: number,
    c: Color,
    top = 1,
    n = 12,
    m: T.Material = matte,
    r: V | T.Quaternion = [0, 0, 0],
  ) {
    const key = `${top}:${n}`
    if (!tubes.has(key)) tubes.set(key, new T.CylinderGeometry(top, 1, 1, n))
    this.shape(tubes.get(key)!, p, [radius, height, radius], c, m, r)
  }
  line(a: V, b: V, width: number, c: Color, m: T.Material = matte, n = 6) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const len = v.length()
    if (len < 0.0001) return
    this.cyl(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      width,
      len,
      c,
      1,
      n,
      m,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()),
    )
  }
  shade(x: number, z: number, w: number, d = w, y = 0.016, light = false) {
    this.shape(plane, [x, y, z], [w, 1, d], 0xffffff, light ? pool : shadow)
  }
  // mode 0: always visible, 1: city lights, 2: tree, 3: starburst
  glow(p: V, diameter: number, color: Color = 0xff952c, intensity = 0.65, mode = 1) {
    const point = new T.Vector3(...p).applyMatrix4(this.basis),
      c = new T.Color(color)
    this.lights.push(point.x, point.y, point.z, c.r, c.g, c.b, diameter, intensity, mode)
  }
  finish() {
    this.batches.forEach((materials, g) =>
      materials.forEach((list, m) => {
        const mesh = new T.InstancedMesh(g, m, list.length)
        list.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, color)
        })
        mesh.receiveShadow = m === matte
        mesh.castShadow = this.castShadow && m === matte && list.length < 1600
        this.group.add(mesh)
      }),
    )
    this.batches.clear()
    if (this.lights.length) {
      const geo = new T.BufferGeometry()
      const buffer = new T.InterleavedBuffer(new Float32Array(this.lights), 9)
      for (const [i, name] of ['position', 'tint', 'data'].entries())
        geo.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 3, i * 3))
      this.group.add(new T.Points(geo, glowShader))
      this.lights = []
    }
    return this.group
  }
}
const glowShader = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  uniforms,
  vertexShader: `uniform float screenHeight; attribute vec3 data,tint;
    uniform float time, power, level;
    varying vec4 vColor; varying float star;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position,1.);
      float phase = dot(position,vec3(43.1,73.6,18.3));
      float flicker = 0.79+0.21*sin(phase + time*2.7);
      float brightness = data.z<0.5 ? 1. : (data.z<1.5 ? power : smoothstep(position.y-.45,position.y+.35,level));
      if(dot(normalize(cameraPosition.xz),position.xz)>17.)brightness=0.;
      star=step(2.5,data.z);
      vColor=vec4(tint,brightness*data.y*flicker);
      mv.z+=min(.3,data.x*.095);
      gl_PointSize=max(1.,data.x*projectionMatrix[1][1]*.5*screenHeight/-mv.z);
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: `varying vec4 vColor; varying float star;
    void main(){
      vec2 uv=abs(gl_PointCoord*2.-1.);
      float f=max(0.,1.-length(uv));
      float alpha=f*f*f*f;
      if(star>.5) alpha+=pow(max(0.,1.-min(uv.x,uv.y)*17.),3.)*f*f*1.65;
      gl_FragColor=vec4(vColor.rgb,alpha*vColor.a);
      #include <colorspace_fragment>
    }`,
})
export function screenHeight(height: number) {
  uniforms.screenHeight.value = height
}
