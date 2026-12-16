import * as T from 'three'
import { V, tau, PI, sin, cos, min, rnd, scene, time, group, shape, halo, geo, mat, soft } from './core'
export const cyan = '!#77fff6',
  yellow = '!#ffdd60',
  red = '!#ff5169'
const fx: { mesh: T.Mesh; t: number; d: number; v: T.Vector3; expand: number; scale: T.Vector3 }[] = [],
  pool: T.Mesh[] = []
function add(m: T.Mesh, d: number, v = V(), expand = 0) {
  fx.push({ mesh: m, d, t: 0, v, expand, scale: m.scale.clone() })
}
function piece(k: keyof typeof geo, c: string, p: T.Vector3, w: number, h = w, d = w) {
  const m = pool.pop() || new T.Mesh(geo[k], mat(c))
  m.geometry = geo[k]
  m.material = mat(c)
  m.position.copy(p)
  m.scale.set(w, h, d)
  m.rotation.set(0, 0, 0)
  scene.add(m)
  return m
}
export function ring(p: T.Vector3, size: number, c = yellow, d = 0.46) {
  const m = piece('ring', c, p, 0.15, 0.15, 0.07)
  m.rotation.x = -PI / 2
  add(m, d, V(0, 0.27, 0), size)
}
export function beam(p: T.Vector3, q: T.Vector3, c = cyan, r = 0.19, d = 0.19) {
  const v = q.clone().sub(p),
    l = v.length(),
    m = piece('post', c, p.clone().lerp(q, 0.5), r, l, r)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  add(m, d)
}
export function burst(p: T.Vector3, size = 3, c = yellow, n = 19) {
  ring(p, size, c)
  for (let i = 0; i < n; i++) {
    let a = (tau * i) / n,
      v = V(sin(a), rnd(0.1, 1.4), cos(a)).multiplyScalar(size * rnd(0.54, 2.3)),
      u = min(0.52, size * 0.043)
    const m = piece(i % 3 ? 'shard' : 'stone', i % 3 ? c : '#af6943', p, u, u * 2, u)
    m.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().normalize())
    add(m, rnd(0.27, 0.67), v)
  }
}
export function seal(p: T.Vector3, size: number) {
  for (let j = 0; j < 3; j++) ring(p, size * (1 + j * 0.21), j === 1 ? cyan : yellow, 1.2)
  for (let i = 0; i < 16; i++) {
    let a = (i * tau) / 16,
      q = p.clone().add(V(sin(a) * size, 0.15, cos(a) * size))
    add(piece('shard', i % 2 ? cyan : yellow, q, 0.21, 1, 0.21), 1.25, V(0, rnd(4, 17), 0))
  }
}
export function updateFX(dt: number) {
  for (let i = fx.length - 1; i >= 0; i--) {
    let f = fx[i],
      m = f.mesh,
      k = (f.t += dt) / f.d
    if (k >= 1) {
      m.removeFromParent()
      pool.push(m)
      fx.splice(i, 1)
      continue
    }
    m.position.addScaledVector(f.v, dt)
    if (f.expand) m.scale.setScalar(0.17 + f.expand * (1 - (1 - k) ** 3)).z = (1 - k) * f.expand * 0.54
    else {
      m.scale.copy(f.scale).multiplyScalar(1 - k * k)
      f.v.y -= dt * 10
    }
  }
}
export function vortex() {
  let root = group(scene),
    lamp = new T.PointLight(0x54faff, 6, 6)
  root.add(lamp)
  shape(root, 'orb', '!#ffffed', 0, 0, 0, 0.53)
  halo(root, '#41faff', 5.7)
  let loops = Array.from({ length: 13 }, (_, i) => {
    const orbit = group(root)
    shape(orbit, 'ring', i % 3 ? cyan : yellow, 0, 0, 0, 0.68 + i * 0.034)
    shape(orbit, 'shard', '!#ffffff', 0.82 + i * 0.036, 0, 0, 0.073, 0.19, 0.09)
    return orbit
  })
  return {
    root,
    update(p: T.Vector3, s: number) {
      root.position.copy(p)
      root.scale.setScalar(s)
      loops.forEach((g, i) =>
        g.rotation.set(i * 0.65 + time.value * 4, time.value * 5 + i * 1.26, time.value * 7 + i * 0.47),
      )
    },
  }
}
export function shadow(parent: T.Object3D) {
  const m = shape(
    parent,
    'plane',
    new T.MeshBasicMaterial({
      map: soft,
      color: '#0b0615',
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    0,
    0.08,
    0,
    2.6,
    1.92,
    1,
  )
  m.rotation.x = -PI / 2
  return m
}
