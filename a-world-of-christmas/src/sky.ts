import * as T from 'three'
import { random, soft, tau } from './kit'

export function sky(scene: T.Scene) {
  const dome = new T.Mesh(
    new T.SphereGeometry(160, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
    void main(){
      float h=normalize(dir).y;
      vec3 col=mix(vec3(.84,.52,.57),vec3(.23,.27,.54),smoothstep(-.05,.17,h));
      col=mix(col,vec3(.034,.076,.212),smoothstep(.085,.35,h));
      col=mix(col,vec3(.011,.026,.097),smoothstep(.32,.68,h));
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  dome.renderOrder = -2
  scene.add(dome)
  const rand = random(4567),
    p = []
  for (let i = 0; i < 3200; i++) {
    const a = rand() * tau
    p.push(83 * Math.sin(a), 6 + rand() * 53, 83 * Math.cos(a))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const stars = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xe1e6ff,
      map: soft,
      size: 0.305,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      fog: false,
    }),
  )
  const moon = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: 0xffe6c6,
      fog: false,
      blending: T.AdditiveBlending,
      opacity: 0.35,
      depthWrite: false,
    }),
  )
  moon.scale.setScalar(18)
  const orb = new T.Mesh(
    new T.SphereGeometry(1.86, 40, 20),
    new T.MeshBasicMaterial({ color: 0xfff3cf, fog: false }),
  )
  scene.add(stars, moon, orb)
  return (pos: T.Vector3, city: number, compact: boolean) => {
    dome.position.copy(pos)
    stars.position.copy(pos)
    moon.position.set(city === 2 ? -13.9 : compact ? 9 : 13.9, 12.85, -88).add(pos)
    orb.position.copy(moon.position)
  }
}
export function snowfall(scene: T.Scene) {
  const rand = random(9881),
    count = 12500
  const geo = new T.BufferGeometry(),
    data = new Float32Array(count * 3)
  for (let i = 0; i < data.length; i += 3) {
    data[i] = rand() * 70 - 35
    data[i + 1] = rand() * 34
    data[i + 2] = rand() * 70 - 35
  }
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, pixels: { value: 1 }, wind: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,pixels,wind; varying float opacity;
      void main(){
        float phase=position.x*27.+position.z;
        vec3 p=position;
        p.y=mod(p.y-time*(.84+.25*sin(phase)),34.);
        p.x=mod(p.x+sin(phase+time*.65)*.54+time*.22+wind+35.,70.)-35.;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float size=(.094+.056*sin(phase*14.))*pixels/max(.2,-mv.z);
        gl_PointSize=clamp(size,1.,pixels*.024);
        opacity=smoothstep(1.2,6.,-mv.z)*(.71+.24*cos(phase))*(1.-smoothstep(27.,60.,-mv.z));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying float opacity;
      void main(){float a=1.-smoothstep(.21,.5,distance(gl_PointCoord,vec2(.5))); gl_FragColor=vec4(.94,.97,1.,a*opacity);}`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 5
  scene.add(points)
  return (dt: number, height: number, mode: number) => {
    geo.setDrawRange(0, [0, 4050, count][mode])
    mat.uniforms.pixels.value = height
    mat.uniforms.time.value += dt * (mode === 2 ? 3 : 1)
    mat.uniforms.wind.value += dt * (mode === 2 ? 1.82 : 0)
  }
}
