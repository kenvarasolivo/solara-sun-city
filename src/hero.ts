import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { C, tau, PI, sin, cos, max, rnd, shape, group } from './core'
const gold = '#f5b64a',
  ink = '#17193d',
  ivory = '#ffefd6',
  cloth = '#2b3462',
  skin = '#713a26',
  hair = '#1d1020',
  fire = '#ff8b16',
  gem = '!#67ffea'
function mantle(p: T.Group, len: number, width: number, colour: string) {
  const g = new T.PlaneGeometry(width, len, 2, 16),
    m = shape(p, g, new T.MeshLambertMaterial({ color: colour, side: T.DoubleSide }), 0, 0, 0)
  m.frustumCulled = false
  return (t: number, speed: number, side: number) => {
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      let u = Math.floor(i / 3) / 16,
        v = ((i % 3) - 1) * width * 0.5
      a.setXYZ(
        i,
        side * u * len * (0.72 + 0.1 * sin(t * 2 + u * 5)) + v * 0.36,
        -0.22 * u + 0.26 * sin(t * 3 - 6 * u) * u + v + 0.22 * u * speed,
        0.08 + u * len * (0.53 + 0.25 * speed) + 0.16 * sin(u * 6 - t * 2) * u + abs2(v) * 2,
      )
    }
    a.needsUpdate = true
    g.computeVertexNormals()
  }
}
const abs2 = (v: number) => v * v
export type Pose = {
  move?: number
  air?: boolean
  glide?: boolean
  climb?: boolean
  ride?: boolean
  attack?: number
  combo?: number
  charge?: number
  block?: boolean
  flip?: number
  slide?: boolean
  dive?: boolean
}
// Each joint moves independently. Share its rigid, tinted geometry across the legion.
const heroMaterial = new T.MeshLambertMaterial({ vertexColors: true })
const echoParts = new Map<string, T.BufferGeometry>()
const echoMaterial = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.79 })
function batchJoint(joint: T.Group, echo: boolean, path = 'root') {
  const parts: T.Mesh[] = []
  joint.children.forEach((child, i) => {
    if (child instanceof T.Group) batchJoint(child, echo, path + '/' + i)
    else if (child instanceof T.Mesh) {
      if (!echo && !(child.material instanceof T.MeshLambertMaterial)) return
      if (child.geometry instanceof T.PlaneGeometry) {
        if (!echo) return
        const tint = child.material.color.clone().lerp(C('#22eaff'), 0.43)
        // The scarf vertices are animated.
        child.material = new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.79 })
      } else parts.push(child)
    }
  })
  if (!parts.length) return
  let geometry = echo ? echoParts.get(path) : undefined
  if (!geometry) {
    geometry = mergeGeometries(
      parts.map((part) => {
        part.updateMatrix()
        const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()
        g.applyMatrix4(part.matrix)
        const tint = (part.material as T.MeshBasicMaterial).color.clone()
        if (echo) tint.lerp(C('#22eaff'), 0.43)
        const colors = new Float32Array(g.attributes.position.count * 3)
        for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
        return g.setAttribute('color', new T.BufferAttribute(colors, 3))
      }),
    )
    if (echo) echoParts.set(path, geometry)
  }
  joint.remove(...parts)
  joint.add(new T.Mesh(geometry, echo ? echoMaterial : heroMaterial))
}
export function hero(parent: T.Object3D, echo = false) {
  const root = group(parent),
    body = group(root, 0, 0.98),
    chest = group(body),
    head = group(chest, 0, 0.78)
  shape(chest, 'post', ink, 0, 0.24, 0, 0.196, 0.53, 0.144)
  shape(chest, 'orb', cloth, 0, 0.45, 0, 0.292, 0.315, 0.171)
  shape(chest, 'post', skin, 0, 0.652, 0, 0.09, 0.16, 0.09)
  shape(head, 'orb', skin, 0, 0.044, -0.015, 0.15, 0.201, 0.154)
  shape(head, 'orb', hair, 0, 0.112, 0.027, 0.175, 0.203, 0.171)
  for (let i = 0; i < 20; i++) {
    let a = (i * tau) / 20,
      x = 0.156 * sin(a),
      z = 0.15 * cos(a)
    shape(head, 'orb', hair, x, 0.18, z + 0.018, 0.057, 0.118, 0.053).rotation.x = 0.45
    if (z > -0.05) {
      let l = rnd(0.16, 0.33)
      shape(head, 'post', hair, x, 0.1 - l / 2, z + 0.059, 0.035, l, 0.035)
      shape(head, 'post', gold, x, 0.125 - l, z + 0.059, 0.037, 0.052, 0.037)
    }
  }
  for (let i = 0; i < 9; i++)
    shape(
      head,
      'orb',
      hair,
      sin(i * 2.4) * 0.078,
      0.327 + sin(i) * 0.047,
      0.096 + cos(i * 2.4) * 0.095,
      0.092,
      0.103,
      0.096,
    )
  shape(head, 'post', gold, 0, 0.26, 0.092, 0.137, 0.064, 0.125)
  shape(head, 'post', gold, 0, 0.116, 0, 0.179, 0.037, 0.193)
  shape(head, 'shard', gem, 0, 0.113, -0.199, 0.045, 0.077, 0.022)
  for (let s of [-1, 1]) {
    shape(head, 'orb', echo ? gem : '!#ffd45e', s * 0.065, 0.046, -0.158, 0.032, 0.011, 0.014)
    shape(head, 'ring', gold, s * 0.16, -0.043, 0.002, 0.041, 0.067, 0.041)
    shape(chest, 'box', gold, s * 0.106, 0.447, 0.146, 0.069, 0.48, 0.034).rotation.z = -s * 0.6
  }
  shape(chest, 'orb', fire, 0, 0.628, 0, 0.295, 0.116, 0.248)
  shape(chest, 'orb', gold, 0, 0.674, 0, 0.276, 0.082, 0.23)
  const scarf = mantle(group(chest, 0.061, 0.638, 0.166), 1.46, 0.21, fire),
    trim = mantle(group(chest, 0.055, 0.59, 0.18), 1.14, 0.085, gold)
  shape(chest, 'ring', gold, 0, 0.411, 0.182, 0.113)
  shape(chest, 'shard', gem, 0, 0.412, 0.192, 0.041, 0.09, 0.024)
  shape(body, 'post', fire, 0, 0.078, 0, 0.226, 0.173, 0.181)
  shape(body, 'post', gold, 0, 0.088, 0, 0.236, 0.05, 0.19)
  const arms: T.Group[] = [],
    legs: T.Group[] = [],
    hands: T.Group[] = [],
    wings: T.Group[] = []
  for (let s of [-1, 1]) {
    const leg = group(body, s * 0.132),
      shin = group(leg, 0, -0.453),
      arm = group(chest, s * 0.31, 0.515),
      fore = group(arm, 0, -0.335)
    legs.push(leg)
    arms.push(arm)
    shape(leg, 'orb', ink, 0, -0.22, 0, 0.144, 0.303, 0.151)
    shape(shin, 'post', cloth, 0, -0.194, 0, 0.097, 0.403, 0.096)
    shape(shin, 'orb', ink, 0, -0.38, -0.045, 0.108, 0.13, 0.162)
    for (let i = 0; i < 3; i++)
      shape(shin, 'post', i === 1 ? ivory : gold, 0, -0.115 - i * 0.081, 0, 0.105, 0.043, 0.105)
    shape(shin, 'orb', hair, 0, -0.472, -0.054, 0.111, 0.063, 0.193)
    shape(arm, 'orb', cloth, 0, -0.134, 0, 0.124, 0.234, 0.13)
    shape(arm, 'orb', ivory, 0, 0.022, 0, 0.164, 0.132, 0.179)
    for (let i = 0; i < 2; i++)
      shape(arm, 'post', gold, 0, -0.02 - i * 0.085, 0, 0.158 - i * 0.018, 0.051, 0.172 - i * 0.018)
    shape(fore, 'post', skin, 0, -0.128, 0, 0.084, 0.331, 0.089)
    shape(fore, 'post', ivory, 0, -0.168, 0, 0.092, 0.194, 0.099)
    for (let i = 0; i < 2; i++) shape(fore, 'post', gold, 0, -0.071 - i * 0.18, 0, 0.098, 0.052, 0.105)
    shape(fore, 'orb', skin, 0, -0.355, -0.01, 0.079, 0.114, 0.087)
    hands.push(group(fore, 0, -0.45, -0.04))
    const flap = group(body, s * 0.135, 0.031, 0.13)
    shape(flap, 'box', cloth, 0, -0.336, 0, 0.243, 0.68, 0.056)
    shape(flap, 'box', gold, 0, -0.638, 0, 0.255, 0.049, 0.061)
    shape(flap, 'shard', gold, 0, -0.409, 0.037, 0.051, 0.196, 0.024)
    flap.rotation.z = s * 0.21
    const wing = group(chest, s * 0.24, 0.44, 0.183)
    wings.push(wing)
    if (echo) continue
    for (let i = 0; i < 9; i++) {
      let m = shape(
        wing,
        'shard',
        new T.MeshBasicMaterial({
          color: i % 2 ? '#64fff6' : '#fff197',
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
        s * (1.55 - i * 0.109),
        0.38 - i * 0.092,
        i * 0.3,
        1.52 - i * 0.083,
        0.084,
        0.246,
      )
      m.rotation.y = -s * i * 0.103
      m.rotation.z = 0.24 * s
    }
  }
  batchJoint(root, echo)
  function animate(t: number, p: Pose) {
    let v = p.move || 0,
      a = sin(t * (p.climb ? 12 : 10)),
      hit = sin((p.attack || 0) * PI),
      combo = p.combo || 0
    body.position.y = 0.98 + sin(3 * t) * 0.014 + v * Math.abs(a) * 0.068 - (p.slide ? 0.43 : 0)
    body.rotation.x = (p.flip || 0) * tau - (p.glide || p.dive ? 1.14 : p.slide ? 0.62 : 0.33 * v)
    chest.rotation.y = 0.17 * a * v + hit * (combo % 2 ? 1 : -1) * 0.84
    head.rotation.x = 0.16 * v + sin(t * 1.6) * 0.04
    arms.forEach((arm, i) => {
      let s = i * 2 - 1,
        k = a * s,
        leg = legs[i],
        swing = hit * (combo % 2 === i ? 1 : 0)
      arm.rotation.z = s * (p.glide ? 1.39 : p.ride ? 0.48 : 0.16 + v * 0.14)
      arm.rotation.x = p.climb
        ? 1.92 + k
        : p.block
          ? 0.92
          : p.charge && (i === 1 || p.charge === 5)
            ? 1.05
            : p.air
              ? -0.34
              : v > 0.85
                ? -0.89 + k * 0.22
                : -k * v
      arm.children[0].rotation.x = p.block ? 1.63 : p.charge ? 0.72 : 0.24 + v * 0.58
      if (swing) {
        arm.rotation.x += swing * 1.6
        arm.children[0].rotation.x *= 1 - swing
      }
      leg.rotation.z = s * (p.ride ? 1.14 : 0.079)
      leg.rotation.x = p.ride
        ? 0.9
        : p.slide
          ? i
            ? 1.64
            : 0.23
          : p.air
            ? i
              ? 0.87
              : -0.28
            : k * v * 0.91 + v * 0.28
      leg.children[0].rotation.x = p.ride
        ? -0.92
        : p.air
          ? i
            ? -1.17
            : -0.61
          : -max(0, sin(t * 10 + 1.4) * s) * v * 1.31
      if (combo >= 2) leg.rotation.x += swing * 1.76
      wings[i].visible = !!p.glide
      wings[i].rotation.z = s * 0.091 * sin(t * 3)
    })
    for (const f of body.children)
      if (f instanceof T.Group && f.position.z === 0.13)
        f.rotation.x = -0.24 - 0.57 * v + sin(t * 4 + f.position.x) * 0.1
    scarf(t, v, 1)
    trim(t + 0.2, v, 1)
  }
  return { root, body, hands, animate }
}
