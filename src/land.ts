import * as T from 'three'
import {
  V,
  C,
  camera,
  sin,
  hypot,
  abs,
  min,
  max,
  PI,
  floor,
  mix,
  smooth,
  rnd,
  scene,
  time,
  sun,
  glow,
  shape,
  halo,
} from './core'
export const R = 560,
  spawn = V(0, 164, -84)
export const radius = (p: T.Vector3) => hypot(p.x, p.z)
export function region(p: T.Vector3) {
  const r = radius(p)
  if (r < 100) return 'The Heartroot'
  if (r < 257) return 'Solar Crown'
  if (r < 408) return 'Living Village'
  if (r < 532) return 'Sunterraces'
  if (r < 572) return 'The Veil'
  if (p.y > 460 && p.z < -800) return 'Floating Sanctuary'
  if (r > 1090) return 'Broken Highlands'
  if (p.x < -390) return 'Corrupted Forest'
  if (p.x > 370) return 'Valley of Giants'
  return 'Emerald Wilds'
}
export function river(x: number, z: number, r = hypot(x, z)) {
  return min(
    abs(x - 66 - 43 * sin(z * 0.014) - 18 * sin(z * 0.021)) - 17 - 6 * sin(z * 0.034),
    abs(r - 263) - 12,
    abs(z - 80 - 32 * sin(x * 0.02)) - 12,
  )
}
function hash(x: number, z: number) {
  let n = Math.imul(x, 1836311903) ^ Math.imul(z, 2971215073)
  n = Math.imul(n ^ (n >>> 16), 2246822507)
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}
function noise(x: number, z: number) {
  let i = floor(x),
    j = floor(z),
    u = smooth(x - i),
    v = smooth(z - j)
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
// Interpolate the exact two triangles rendered for a terrain grid cell.
const tiles = new Map<
  number,
  { n: number; w: number; pos: T.BufferAttribute | T.InterleavedBufferAttribute }
>()
export function height(x: number, z: number) {
  const i = Math.round(x / 1200),
    j = Math.round(z / 1200),
    tile = tiles.get(i * 10 + j)
  if (!tile) return elevation(x, z)
  const { n, w, pos } = tile,
    u = ((x - i * w + w / 2) * n) / w,
    v = ((z - j * w + w / 2) * n) / w
  const a = min(n - 1, max(0, floor(u))),
    b = min(n - 1, max(0, floor(v))),
    k = b * (n + 1) + a,
    f = u - a,
    g = v - b
  const right = pos.getY(k + 1),
    below = pos.getY(k + n + 1)
  return f + g <= 1
    ? pos.getY(k) * (1 - f - g) + f * right + g * below
    : pos.getY(k + n + 2) * (f + g - 1) + (1 - f) * below + (1 - g) * right
}
function elevation(x: number, z: number) {
  const r = hypot(x, z),
    d = river(x, z, r)
  if (r < 560) {
    const h =
      5 +
      4 * smooth((245 - r) / 30) +
      6 * smooth((100 - r) / 24) +
      smooth((r - 398) / 15) * (3 + 3 * smooth((r - 452) / 9) + 4 * smooth((r - 495) / 9))
    return mix(-3, h, smooth((d + 4) / 16))
  }
  const m = smooth((r - 560) / 180),
    a = smooth((r - 1070) / 465)
  const h =
    15 +
    m *
      ((noise(x * 0.007, z * 0.007) * 52 + noise(x * 0.034, z * 0.034) * 9 - 14) *
        (x > 370 ? 0.35 : 1) +
        a *
          (42 +
            noise(x * 0.004, z * 0.004) * 255 +
            noise(x * 0.017, z * 0.017) * 80 +
            noise(x * 0.06, z * 0.06) * 24))
  return mix(-3, h, smooth((d + 4) / (16 + 45 * m)) + a * (1 - smooth((d + 4) / (16 + 45 * m))))
}
export type Block = { x: number; z: number; y: number; top: number; r: number; deck: boolean }
const grid = new Map<number, Block[]>()
const key = (x: number, z: number) => floor(x / 32) * 1024 + floor(z / 32)
export function block(x: number, z: number, y: number, top: number, r: number, deck = false) {
  const b = { x, z, y, top, r, deck }
  for (let i = x - r - 4; i < x + r + 36; i += 32)
    for (let j = z - r - 4; j < z + r + 36; j += 32) {
      const k = key(i, j)
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k)!.push(b)
    }
}
const none: Block[] = []
export const near = (x: number, z: number) => grid.get(key(x, z)) || none
export function ground(x: number, z: number, y = Infinity, tolerance = 0.65) {
  let h = max(0, height(x, z))
  for (const b of near(x, z))
    if (b.top <= y + tolerance && b.top > h && (x - b.x) ** 2 + (z - b.z) ** 2 <= b.r * b.r) h = b.top
  return h
}
export function intersect(x: number, y: number, z: number, r = 0.1, deck = false) {
  for (const b of near(x, z))
    if ((deck || !b.deck) && b.y < y && b.top > y && (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + r) ** 2)
      return b
}
export function ray(start: T.Vector3, dir: T.Vector3, dist: number, step = 0.8, refine = false) {
  function blocked(d: number) {
    const x = start.x + dir.x * d,
      z = start.z + dir.z * d,
      y = start.y + dir.y * d
    return y < height(x, z) || intersect(x, y, z, 0.1, true)
  }
  for (let low = 0; low < dist; low += step) {
    let high = min(dist, low + step)
    if (!refine && low + step > dist) break
    if (!blocked(high)) continue
    if (!refine) return low
    for (let i = 0; i < 5; i++) {
      const mid = (low + high) * 0.5
      if (blocked(mid)) high = mid
      else low = mid
    }
    return low
  }
  return dist
}
function terrain(x: number, z: number, width: number, n: number, far = false) {
  const g = new T.PlaneGeometry(width, width, n, n).rotateX(-PI / 2).translate(x, 0, z)
  const pos = g.attributes.position,
    cols = []
  for (let i = 0; i < pos.count; i++) {
    let X = pos.getX(i),
      Z = pos.getZ(i),
      r = hypot(X, Z),
      m = noise(X * 0.024, Z * 0.024),
      y = far
        ? smooth((r - 1700) / 600) * (150 + noise(X * 0.0018, Z * 0.0018) * 390 + m * 72) - 70
        : elevation(X, Z)
    pos.setY(i, y)
    let c = C(X < -390 && r > 570 ? '#22344a' : r < 554 ? '#467443' : '#174d3e').lerp(
      C(X < -390 && r > 570 ? '#71407b' : '#9db94b'),
      m * m,
    )
    if (y > 140) c.lerp(C('#675960'), smooth((y - 140) / 300) * 0.75)
    if (r < 99) c = C('#d9b987')
    if (!far && river(X, Z, r) < 5) c = C('#b5a370')
    c.multiplyScalar(rnd(0.83, 1.08))
    cols.push(c.r, c.g, c.b)
  }
  if (!far) tiles.set(x / 120 + z / 1200, { n, w: width, pos })
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  g.computeVertexNormals()
  // Share the height grid but let the renderer skip terrain outside the view.
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const span = far ? n : n > 200 ? n / 6 : n / 2
  const point = V()
  for (let row = 0; row < n; row += span) {
    for (let col = 0; col < n; col += span) {
      const patch = new T.BufferGeometry()
      for (const name in g.attributes) patch.setAttribute(name, g.attributes[name])
      const indices = []
      const bounds = new T.Box3()
      for (let j = row; j <= row + span; j++) {
        for (let i = col; i <= col + span; i++) {
          const index = j * (n + 1) + i
          bounds.expandByPoint(point.fromBufferAttribute(pos, index))
          if (j === row + span || i === col + span) continue
          const below = index + n + 1
          indices.push(index, below, index + 1, below, below + 1, index + 1)
        }
      }
      patch.setIndex(indices)
      patch.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
      const mesh = new T.Mesh(patch, material)
      mesh.receiveShadow = !far
      scene.add(mesh)
    }
  }
}
const glsl = `
uniform float t;
uniform vec3 sun;
uniform float bloom;
varying vec3 w;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.54;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(1.6,1.24,-1.24,1.6)*p;a*=.5;}return v;}
`
function shader(body: string) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { t: time, sun: { value: sun }, bloom: glow },
    vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: glsl + 'void main(){vec3 v=normalize(w-cameraPosition);' + body + '}',
  })
}
export function landscape() {
  terrain(0, 0, 1200, 384)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) if (i || j) terrain(i * 1200, j * 1200, 1200, 144)
  terrain(0, 0, 7500, 210, true)
  const glare = halo(scene, '#ffb74c', 1730)
  glare.material.depthTest = false
  glare.material.fog = false
  glare.renderOrder = 10
  const sky = shape(
    scene,
    new T.SphereGeometry(4800, 42, 24),
    shader(`
 float d=distance(v,sun);
 vec3 c=mix(vec3(1.,.72,.51),vec3(.195,.542,.735),smoothstep(-.05,.41,v.y));
 c=mix(c,vec3(1.,.686,.428),.57*exp(-d*2.7));
 vec2 p=v.xz*1.65/(max(.0,v.y)+.11)+vec2(t*.012,0);
 float a=fbm(p*vec2(.65,1.7));
 vec3 cloud=mix(vec3(.79,.65,.632),vec3(1.,.951,.846),smoothstep(.48,.69,a));
 c=mix(c,cloud,smoothstep(.43,.58,a)*smoothstep(.01,.13,v.y));
 c+=vec3(1.,.67,.31)*(.19*exp(-d*5.)+.21*exp(-d*19.)+bloom*.1*exp(-d*9.));
 c=mix(c,vec3(1.,1.,.925),1.-smoothstep(.035,.037,d));
 gl_FragColor=vec4(c,1.);
 `),
    0,
    0,
    0,
  )
  sky.material.depthWrite = false
  sky.renderOrder = -5
  sky.frustumCulled = false
  sky.onBeforeRender = () => {
    sky.position.copy(camera.position)
    sky.updateMatrixWorld()
    glare.position.copy(camera.position).addScaledVector(sun, 2300)
    glare.updateMatrixWorld()
    glare.material.opacity = glow.value * 0.51 * (0.25 + 0.75 * smooth(camera.position.y / 145))
  }
  const water = shape(
    scene,
    new T.PlaneGeometry(3680, 3680),
    shader(`
 vec2 p=w.xz*vec2(.58,2.4);
 float k=noise(p+vec2(t*.74,t*1.2))*.65+noise(p*.41-t*.67)*.35;
 float f=pow(1.-abs(v.y),3.);
 vec3 c=mix(vec3(.035,.495,.497),vec3(.46,.867,.78),k*.86);
 c=mix(c,vec3(1.,.864,.68),f*.84);
 float glint=pow(max(0.,dot(normalize(v.xz),normalize(sun.xz))),45.);
 c+=vec3(1.,.76,.36)*glint*(.16+1.4*smoothstep(.61,.8,k));
 c+=.36*smoothstep(.76,.9,k);
 gl_FragColor=vec4(mix(c,vec3(1.,.88,.75),smoothstep(220.,1250.,distance(cameraPosition,w))),1.);`),
    0,
    0,
    0,
  )
  water.rotation.x = -PI / 2
}
