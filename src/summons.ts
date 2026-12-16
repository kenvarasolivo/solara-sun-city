import * as T from 'three'
import { V, max, PI, cos, sin, group, shape, rod, halo } from './core'
import type { Pose } from './hero'
const gold = '!#ffcb56',
  ivory = '#fff1cc',
  ink = '#242059',
  jade = '!#61fff7',
  amber = '#ffad25'
export function sovereign(parent: T.Object3D) {
  const root = group(parent),
    body = group(root, 0, 11),
    chest = group(body, 0, 4),
    head = group(chest, 0, 6)
  const aura = new T.MeshPhongMaterial({
    color: '#4754ff',
    emissive: '#160990',
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
  shape(chest, 'orb', aura, 0, 1, 0, 5.6, 5.9, 3.3)
  shape(chest, 'post', ink, 0, -1, 0, 3.3, 6, 2.4)
  for (let i = 0; i < 4; i++)
    shape(chest, 'post', i % 2 ? gold : ink, 0, -3 + i * 0.7, 0, 3.65, 0.45, 2.9)
  shape(head, 'stone', ink, 0, 0.7, 0, 2.36, 2.89, 2.27)
  shape(head, 'shard', '#e0a239', 0, 1, -1.8, 2.35, 3.1, 0.97)
  shape(head, 'ring', gold, 0, 1, 1.9, 5.14)
  const wheel = group(head, 0, 1, 2.16)
  for (let i = 0; i < 20; i++) {
    let a = (i * PI) / 10
    shape(
      wheel,
      'shard',
      i % 2 ? jade : gold,
      6.1 * sin(a),
      6.1 * cos(a),
      0,
      0.41,
      i % 2 ? 0.85 : 1.75,
      0.41,
    ).rotation.z = -a
  }
  for (let z of [-1, 1]) {
    shape(chest, 'ring', gold, 0, 1.86, z * 3.35, 2.5)
    shape(chest, 'ring', jade, 0, 1.86, z * 3.38, 1.84)
  }
  let arms: T.Group[] = [],
    legs: T.Group[] = []
  for (let s of [-1, 1]) {
    shape(head, 'shard', jade, s * 0.87, 1.34, -2.61, 0.98, 0.28, 0.3).rotation.z = s * 0.28
    shape(head, 'shard', gold, s * 2.03, 2, 0, 0.84, 3.6, 0.9).rotation.z = -s * 0.39
    shape(chest, 'shard', gold, s * 3.45, 2, 0, 0.67, 4.87, 3.1).rotation.z = -s * 0.54
    const arm = group(chest, s * 5.87, 3),
      elbow = group(arm, 0, -4),
      leg = group(body, s * 2.39),
      shin = group(leg, 0, -5.27)
    arms.push(arm)
    legs.push(leg)
    for (let [joint, len] of [
      [arm, 4],
      [elbow, 4.7],
      [leg, 5.27],
      [shin, 5],
    ] as const) {
      shape(joint, 'orb', aura, 0, -len * 0.44, 0, 1.92, len * 0.79, 1.93)
      shape(joint, 'post', ink, 0, -len * 0.51, 0, 2.01, len * 0.56, 2.04)
      for (let j of [0.22, 0.74]) shape(joint, 'post', gold, 0, -len * j, 0, 2.1, 0.26, 2.14)
      shape(joint, 'shard', jade, 0, -len * 0.48, 2, 0.61, 1.41, 0.32)
    }
    for (let j = 0; j < 3; j++) {
      shape(
        arm,
        'stone',
        j === 1 ? gold : ink,
        s * j * 0.53,
        1.5 - j,
        0,
        3.7 - j * 0.42,
        1.28,
        3.7,
      ).rotation.z = -s * 0.36
      shape(
        body,
        'shard',
        j === 0 ? gold : aura,
        s * (3.25 + j * 0.82),
        -2,
        j * 0.43,
        1,
        6.4,
        1.8,
      ).rotation.z = s * 0.32
    }
    shape(shin, 'stone', ink, 0, -4.47, -1, 2.2, 1.73, 3.6)
    shape(elbow, 'stone', aura, 0, -5, 0, 2.18, 2.4, 2.1)
    if (s === 1) {
      rod(elbow, V(0, -5, 4), V(0, -5, -5), 0.44, gold)
      for (let i = 0; i < 9; i++) {
        let p = (a: number) => V(0.034 * a * a, -5 + 0.06 * a * a, -4 - a * 1.94)
        rod(elbow, p(i), p(i + 1), 1.22 - i * 0.112, jade)
        rod(elbow, p(i).add(V(0, -0.96, 0)), p(i + 1).add(V(0, -0.96, 0)), 0.22, gold)
      }
    } else shape(elbow, 'ring', jade, 0, -4, -1, 4.32)
  }
  const shield = shape(
    root,
    'orb',
    new T.MeshBasicMaterial({ color: '#47ecff', wireframe: true, transparent: true, opacity: 0.27 }),
    0,
    13,
    0,
    17,
  )
  return {
    root,
    chest,
    animate(t: number, p: Pose) {
      let v = p.move || 0,
        h = sin(PI * (p.attack || 0))
      chest.rotation.y = -h * 1.68 + 0.21 * sin(t * 4) * v
      body.position.y = 11 + sin(t * 3) * 0.31 + Math.abs(sin(t * 4)) * 0.84 * v
      wheel.rotation.z = t * 0.34
      shield.visible = !!p.block
      arms.forEach((g, i) => {
        let s = i * 2 - 1,
          k = s * sin(t * 4) * v
        g.rotation.x = p.block ? 1.2 : -k * 0.56 + (i ? h * 1.38 : 0)
        g.rotation.z = s * (0.25 + h * 0.65)
        g.children[0].rotation.x = 0.42
        legs[i].rotation.x = p.air ? (i ? 0.87 : -0.32) : k * 0.72
        legs[i].children[0].rotation.x = -Math.max(0, k) * 0.81
      })
    },
  }
}
export function amaru(parent: T.Object3D) {
  const root = group(parent),
    body = group(root, 0, 6.2),
    neck = group(body, 0, 0.86, -4),
    head = group(neck, 0, 1.87, -2.35)
  shape(body, 'orb', amber, 0, 0.04, 0, 2.91, 2.49, 6.53)
  shape(body, 'orb', ivory, 0, -0.67, -1, 2.54, 2.33, 5.51)
  shape(body, 'orb', ink, 0, 1.7, 0.3, 2.63, 1.16, 2.7)
  shape(body, 'ring', gold, 0, 0.31, 1.8, 2.94)
  shape(body, 'orb', '#aa4030', 0, 2.58, 0.65, 1.83, 0.88, 1.88)
  shape(body, 'orb', gold, 0, 2.94, 0.65, 1.69, 0.55, 1.73)
  shape(neck, 'orb', ivory, 0, 0.52, -0.72, 3.06, 3.61, 3.45)
  shape(head, 'orb', ivory, 0, 0, 0, 2.17, 2.29, 2.28)
  shape(head, 'orb', ivory, 0, -0.59, -1.96, 1.25, 1.1, 1.83)
  shape(head, 'orb', ink, 0, -0.42, -3.56, 0.84, 0.57, 0.53)
  const jaw = group(head, 0, -1.09, -1.04)
  shape(jaw, 'orb', ivory, 0, -0.53, -1.12, 1.03, 0.54, 1.38)
  const mouth = group(jaw, 0, 0, -3.76)
  shape(head, 'shard', ink, 0, 1, -1.92, 1.24, 2.16, 0.65)
  shape(head, 'shard', jade, 0, 1, -2.54, 0.48, 1.12, 0.25)
  const legs: T.Group[] = [],
    tails: T.Group[][] = []
  for (let s of [-1, 1]) {
    shape(head, 'cone', amber, s * 1.78, 2.05, 0.5, 1.15, 3.63, 0.88).rotation.z = -s * 0.36
    shape(head, 'shard', ink, s * 1.87, 2.14, -0.11, 0.63, 1.5, 0.51).rotation.z = -s * 0.36
    shape(head, 'orb', ink, s * 1.21, 0.26, -1.72, 0.8, 0.44, 0.33).rotation.z = s * 0.36
    shape(head, 'orb', jade, s * 1.21, 0.29, -2, 0.44, 0.25, 0.26)
    halo(head, '#6fffff', 1.8, s * 1.24, 0.31, -2.16)
    for (let k = 0; k < 3; k++)
      shape(
        head,
        'shard',
        jade,
        s * (1.71 + k * 0.12),
        -0.26 - k * 0.22,
        -1.34 + k * 0.24,
        0.44,
        0.083,
        0.32,
      ).rotation.z = s * 0.48
    for (let i = 0; i < 6; i++) {
      let p = (j: number) => V(s * (0.82 + j * 0.55), 1.87 + j * 0.64, 0.21 + j * 0.66)
      rod(head, p(i), p(i + 1), 0.29 - i * 0.032, gold)
      if (i % 2) rod(head, p(i), p(i).add(V(0.21 * s, 1.91, -0.37)), 0.24, gold, 'cone')
    }
    for (let j = 0; j < 13; j++) {
      let a = j * 0.24
      shape(
        neck,
        'shard',
        j % 3 === 0 ? gold : j % 3 === 1 ? amber : ivory,
        s * sin(a) * 3.1,
        cos(a) * 3.34,
        0.9,
        0.91,
        1.02,
        3.07,
      ).rotation.set(-cos(a) * 0.59, s * sin(a) * 0.48, 0)
    }
    for (let i of [-1, 1]) {
      let g = group(body, s * 1.87, 0.31, i * 3.99),
        knee = group(g, 0, -2.8, -i * 0.69),
        ankle = group(knee, 0, -2, i * 0.79)
      legs.push(g)
      shape(g, 'orb', amber, 0, -0.71, 0, 1.43, 2.84, 1.98)
      shape(g, 'orb', ink, s * 0.54, 0.47, 0, 1.12, 1.74, 1.75)
      shape(g, 'shard', jade, s * 1.64, 0.32, 0, 0.28, 1.25, 0.78)
      rod(knee, V(), V(0, -2, i * 0.79), 0.85, ivory)
      shape(ankle, 'post', ivory, 0, -0.41, 0, 0.72, 1.74, 0.72)
      shape(ankle, 'post', gold, 0, -0.76, 0, 0.81, 0.47, 0.81)
      shape(ankle, 'orb', ivory, 0, -1.12, -0.56, 1.11, 0.68, 1.52)
      for (let j = -1; j < 2; j++) shape(ankle, 'shard', gold, j * 0.52, -1.18, -1.77, 0.23, 0.27, 0.68)
    }
  }
  for (let i = -4; i <= 4; i++) {
    let chain: T.Group[] = [],
      last = group(body, i * 0.36, 0.76, 4.87)
    for (let j = 0; j < 8; j++) {
      let node = group(last, 0, 0, j ? 1.87 : 0),
        r = 0.62 + 0.72 * sin((j * PI) / 7)
      shape(node, 'orb', j >= 6 ? ivory : j === 5 ? gold : amber, 0, 0, 0.94, r, r, 2.18)
      if (j === 7) shape(node, 'cone', ivory, 0, 0, 3, 0.6, 2.67, 0.6).rotation.x = PI / 2
      if (j === 5 || j === 2) shape(node, 'ring', jade, 0, 0, 1.1, r * 1.02)
      last = node
      chain.push(node)
    }
    tails.push(chain)
  }
  return {
    root,
    body,
    mouth,
    animate(t: number, p: Pose) {
      let v = p.move || 0,
        h = sin((p.attack || 0) * PI),
        a = t * (v > 0.83 ? 11 : 7)
      body.position.y = 6.2 + sin(t * 2) * 0.13 + v * 0.45 * sin(a * 2)
      body.rotation.z = 0.046 * sin(a) * v
      body.rotation.y = p.combo === 4 ? h * 1.4 : 0
      neck.rotation.x = sin(t * 2) * 0.05 + (p.block ? 0.51 : 0) - h * 0.44
      jaw.rotation.x = p.block || p.charge ? 0.55 : 0.13 + 0.12 * h
      legs.forEach((g, i) => {
        let k = sin(a + i * 2.87 + (i > 1 ? PI : 0))
        g.rotation.x = p.air ? (i % 2 ? -0.74 : 1.05) : k * 0.78 * v + (i === 0 ? h : 0)
        g.children[0].rotation.x = (i % 2 ? -1 : 1) * max(0, k) * 0.76 * v
      })
      tails.forEach((chain, i) =>
        chain.forEach((g, j) => {
          const s = i - 4
          g.rotation.y = j === 0 ? s * 0.337 : 0.049 * sin(t * 2 - j * 0.54 + i)
          g.rotation.x =
            j === 0 ? -0.27 - 0.48 * cos(i * 2) : 0.115 * sin(t * 2 - j * 0.56 + i * 0.69) + 0.046 * v
        }),
      )
    },
  }
}
