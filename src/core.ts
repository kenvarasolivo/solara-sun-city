import * as T from 'three'
export const { sin, cos, hypot, abs, min, max, PI, atan2, sqrt, floor } = Math,
  tau = PI * 2
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  C = (c: T.ColorRepresentation) => new T.Color(c)
export const clamp = (n: number, l = 0, h = 1) => max(l, min(n, h)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
let seed = 4235
export const rnd = (a = 0, b = 1) =>
  mix(a, b, (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
export const pick = <U>(array: U[]) => array[floor(rnd(0, array.length))]
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.08, 5900)
export const canvas = document.querySelector<HTMLCanvasElement>('#world')!
export const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: import.meta.env.DEV,
})
export const settings = {
  sensitivity: 1,
  volume: 0.55,
  music: 0.48,
  quality: 2,
  resolution: 1,
  shadow: 2,
  density: 1,
  bloom: true,
  shake: true,
  invert: false,
  distance: 3400,
  unlimited: false,
  free: false,
  invincible: false,
  enemies: 1,
  crowd: 1,
  duration: 60,
  speed: 1,
  jump: 1,
  clones: 5,
}
try {
  Object.assign(settings, JSON.parse(localStorage.solara || '{}'))
} catch {}
export const time = { value: 0 },
  glow = { value: 1 },
  sun = V(0.415, 0.172, -1).normalize()
T.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
float k=1.-exp(-.00082*vFogDepth);
vec3 fc=mix(vec3(.65,.68,.76),vec3(1.,.79,.605),smoothstep(1000.,3600.,vFogDepth));
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,k);
#endif`
T.ShaderChunk.opaque_fragment = T.ShaderChunk.opaque_fragment.replace(
  'gl_FragColor =',
  `
#if defined(LAMBERT)
float edge=pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),3.);
outgoingLight+=vec3(.62,.27,.078)*edge*max(0.,normal.y+.44*normal.x);
#endif
gl_FragColor =`,
)
scene.fog = new T.FogExp2(0xfac19a, 0.00076)
export const lamp = new T.DirectionalLight(0xffdfa1, 2.4)
lamp.position.set(390, 590, -470)
lamp.castShadow = true
Object.assign(lamp.shadow.camera, {
  left: -490,
  right: 490,
  top: 490,
  bottom: -490,
  near: 1,
  far: 1700,
})
lamp.shadow.normalBias = 0.24
lamp.shadow.bias = -0.00022
scene.add(lamp, lamp.target, new T.HemisphereLight(0xffeddb, 0x939ad2, 1.32))
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
export function configure() {
  localStorage.solara = JSON.stringify(settings)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    min(devicePixelRatio, 1.4) * settings.resolution * [0.7, 0.87, 1][settings.quality],
  )
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = !!settings.shadow
  lamp.shadow.mapSize.setScalar(settings.shadow === 2 ? 4096 : 2048)
  lamp.shadow.map?.dispose()
  lamp.shadow.map = null
  renderer.shadowMap.needsUpdate = true
  glow.value = settings.bloom ? 1 : 0
}
configure()
addEventListener('resize', configure)
export const geo = {
  box: new T.BoxGeometry(),
  post: new T.CylinderGeometry(1, 1, 1, 10),
  round: new T.CylinderGeometry(1, 1, 1, 32),
  cone: new T.CylinderGeometry(0.13, 1, 1, 10),
  roof: new T.CylinderGeometry(0.34, 1, 1, 8),
  stone: new T.DodecahedronGeometry(1),
  leaf: new T.IcosahedronGeometry(1, 0),
  bush: new T.IcosahedronGeometry(1, 1),
  orb: new T.SphereGeometry(1, 16, 12),
  shard: new T.OctahedronGeometry(),
  ring: new T.TorusGeometry(1, 0.035, 6, 40),
  plane: new T.PlaneGeometry(),
}
export type Shape = keyof typeof geo
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const materials = new Map<string, T.Material>()
export function mat(color: string) {
  if (!materials.has(color))
    materials.set(
      color,
      color.startsWith('!')
        ? new T.MeshBasicMaterial({ color: color.slice(1) })
        : new T.MeshLambertMaterial({ color }),
    )
  return materials.get(color)!
}
export function shape(
  parent: T.Object3D,
  k: Shape | T.BufferGeometry,
  c: string | T.Material,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = w,
  d = w,
) {
  const m = new T.Mesh(typeof k === 'string' ? geo[k] : k, typeof c === 'string' ? mat(c) : c)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}
const up = V(0, 1, 0)
export function rod(
  parent: T.Object3D,
  a: T.Vector3,
  b: T.Vector3,
  r: number,
  c: string | T.Material,
  k: Shape = 'post',
) {
  const m = shape(
    parent,
    k,
    c,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    r,
    b.distanceTo(a),
    r,
  )
  m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
  return m
}
// Group static scenery by material, geometry and sector. The GPU culls individual sectors.
type Batch = {
  geo: T.BufferGeometry
  material: T.Material
  items: number[]
  colors: number[]
  x: number
  z: number
  kind: string
}
const batches = new Map<string, Batch>(),
  sectors: { mesh: T.InstancedMesh; b: Batch }[] = []
const plain = new T.MeshLambertMaterial(),
  bright = new T.MeshBasicMaterial(),
  leaves = new T.MeshLambertMaterial({ flatShading: true })
leaves.onBeforeCompile = (s) => {
  s.uniforms.t = time
  s.vertexShader =
    'uniform float t;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=0.038*sin(t*1.6+instanceMatrix[3].x+position.y*1.4);',
    )
}
const tmp = new T.Object3D()
export function put(
  k: Shape | T.BufferGeometry,
  c: string | T.Color,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  ry = 0,
  rz = 0,
  rx = 0,
  kind = '',
  q?: T.Quaternion,
) {
  const g = typeof k === 'string' ? geo[k] : k
  const light = typeof c === 'string' && c[0] === '!',
    material = light ? bright : kind === 'plant' ? leaves : plain
  const size = kind === 'detail' ? 145 : distant.has(g) && kind !== 'plant' ? 180 : 420,
    X = floor(x / size),
    Z = floor(z / size)
  const key = [g.id, material.uuid, X, Z, kind].join('/')
  if (!batches.has(key))
    batches.set(key, {
      geo: g,
      material,
      items: [],
      colors: [],
      x: (X + 0.5) * size,
      z: (Z + 0.5) * size,
      kind,
    })
  const b = batches.get(key)!
  tmp.position.set(x, y, z)
  tmp.scale.set(w, h, d)
  if (q) tmp.quaternion.copy(q)
  else tmp.rotation.set(rx, ry, rz, 'YXZ')
  tmp.updateMatrix()
  b.items.push(...tmp.matrix.elements)
  const col = typeof c === 'string' ? C(light ? c.slice(1) : c) : c
  b.colors.push(col.r, col.g, col.b)
}
export function line(a: T.Vector3, b: T.Vector3, w: number, c: string, k: Shape = 'post', kind = '') {
  put(
    k,
    c,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    w,
    a.distanceTo(b),
    w,
    0,
    0,
    0,
    kind,
    new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()),
  )
}
const distant = new Map<T.BufferGeometry, T.BufferGeometry>([
  [geo.post, new T.CylinderGeometry(1, 1, 1, 5)],
  [geo.round, new T.CylinderGeometry(1, 1, 1, 12)],
  [geo.orb, new T.SphereGeometry(1, 7, 5)],
  [geo.bush, geo.leaf],
  [geo.stone, geo.leaf],
])
export function bake() {
  for (const b of batches.values()) {
    const mesh = new T.InstancedMesh(b.geo, b.material, b.items.length / 16)
    mesh.instanceMatrix.array.set(b.items)
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(b.colors), 3)
    mesh.castShadow = b.material !== bright && b.kind !== 'detail' && hypot(b.x, b.z) < 900
    mesh.receiveShadow = b.material !== bright
    scene.add(mesh)
    sectors.push({ mesh, b })
    b.items = []
    b.colors = []
  }
  batches.clear()
}
export function cull() {
  for (const { mesh, b } of sectors) {
    const d = hypot(camera.position.x - b.x, camera.position.z - b.z)
    const low = distant.get(b.geo)
    if (low) {
      const cutoff = b.kind === 'plant' ? 420 : 170 + settings.quality * 36
      if (d > cutoff + 30) mesh.geometry = low
      else if (d < cutoff) mesh.geometry = b.geo
    }
    mesh.visible =
      d <
      (b.kind === 'detail'
        ? 260 + settings.quality * 55
        : b.kind === 'plant'
          ? min(1800, settings.distance) + 300
          : settings.distance + 350)
    if (b.kind === 'plant') mesh.count = floor(mesh.instanceMatrix.count * settings.density)
  }
}
export function haloTexture() {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d')!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of [
    [0, 1],
    [0.12, 0.65],
    [0.42, 0.16],
    [1, 0],
  ])
    grad.addColorStop(x, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(el)
}
export const soft = haloTexture()
export function halo(p: T.Object3D, c: string, size: number, x = 0, y = 0, z = 0) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: c,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  )
  s.scale.setScalar(size)
  s.position.set(x, y, z)
  p.add(s)
  return s
}
