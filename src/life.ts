import * as T from 'three'
import {
  V,
  tau,
  PI,
  sin,
  min,
  max,
  rnd,
  pick,
  abs,
  hypot,
  atan2,
  scene,
  time,
  group,
  shape,
  clamp,
  settings,
} from './core'
import { ground, height, intersect, R, radius, ray } from './land'
import { route, routes, stalls } from './city'
import { hero } from './hero'
import { beam, burst, shadow, red, yellow } from './effects'
import { tone } from './audio'
export const kinds = ['Rogue', 'Sentinel', 'Spirit hunter', 'Fang', 'Ancient colossus', 'Training idol']
const arms = (p: T.Group, s: number, c: string) => {
  let a = group(p, s * 0.34, 1.44)
  shape(a, 'orb', c, 0, -0.27, 0, 0.115, 0.39, 0.111)
  return a
}
function puppet(type: number) {
  const root = group(scene),
    body = group(root),
    villager = type < 0,
    beast = type === 3,
    heavy = type === 4 || type === 1
  const skin = villager ? pick(['#713926', '#5a2e22', '#bc7441', '#d68f58']) : '#292043',
    c = villager
      ? pick(['#de5941', '#efb432', '#16a198', '#f78737', '#5d4fb8', '#fff3bf'])
      : ['#a32336', '#443462', '#831490', '#4b2f48', '#422651', '#875430'][type],
    accent = villager ? '#fadc86' : red
  const limbs: T.Group[] = []
  shape(body, 'orb', c, 0, beast ? 0.78 : 1.18, 0, heavy ? 0.53 : 0.35, 0.51, beast ? 0.88 : 0.26)
  shape(body, 'stone', skin, 0, beast ? 1 : 1.79, beast ? -0.69 : 0, 0.237, 0.28, 0.234)
  if (!beast) {
    shape(body, 'cone', c, 0, 0.95, 0, 0.44, 0.67, 0.38)
    shape(body, 'post', accent, 0, 1.16, 0, 0.35, 0.094, 0.28)
    if (villager)
      shape(
        body,
        'cone',
        pick(['#d39b41', '#372030', '#da5a2d']),
        0,
        1.984,
        0,
        rnd(0.28, 0.55),
        0.28,
        0.38,
      )
    else {
      shape(body, 'box', red, 0, 1.83, -0.215, 0.31, 0.053, 0.055)
      shape(body, 'shard', accent, 0, 1.4, -0.31, 0.119, 0.23, 0.09)
    }
  }
  for (let s of [-1, 1]) {
    let g = group(body, s * 0.147, beast ? 0.79 : 0.84, beast ? 0.47 : 0)
    shape(g, 'post', skin, 0, -0.384, 0, 0.118, 0.81, 0.128)
    limbs.push(g)
    if (beast) {
      g = group(body, s * 0.21, 0.78, -0.44)
      shape(g, 'post', c, 0, -0.37, 0, 0.14, 0.82, 0.16)
      shape(body, 'shard', red, s * 0.13, 1.06, -0.88, 0.063, 0.045, 0.066)
      shape(body, 'cone', skin, s * 0.14, 1.23, -0.68, 0.125, 0.32, 0.14)
    } else g = arms(body, s, c)
    limbs.push(g)
    if (heavy) {
      shape(g, 'stone', c, s * 0.27, -0.32, 0, 0.31, 0.69, 0.36)
      shape(g, 'post', accent, s * 0.27, -0.55, 0, 0.34, 0.1, 0.36)
      shape(body, 'cone', accent, s * 0.21, 2.1, 0, 0.083, 0.46, 0.1).rotation.z = -s * 0.32
    }
    if (type === 2 && s === 1) shape(body, 'ring', red, 0, 1.6, 0.32, 0.58)
  }
  shadow(root)
  const warning = shape(root, 'ring', red, 0, 0.15, 0, 1.73)
  warning.rotation.x = PI / 2
  warning.visible = false
  return {
    root,
    animate(move: number, attack: number, stun: number) {
      warning.visible = !villager && attack > 0.05
      body.rotation.x = stun > 0 ? 0.48 : attack * 0.29
      body.position.y = abs(sin(time.value * 9)) * move * 0.052
      limbs.forEach(
        (g, i) =>
          (g.rotation.x =
            sin(time.value * 9) * move * (i === 0 || i === 3 ? 0.67 : -0.67) +
            (i % 2 ? attack * 1.52 : 0)),
      )
    },
  }
}
export const civilians = Array.from({ length: 44 }, () => puppet(-1))
const locals = Array.from({ length: 1450 }, (_, i) => ({
  r: pick(routes),
  a: rnd(0, tau),
  speed: rnd(0.004, 0.012) * pick([-1, 1]),
  offset: rnd(-2, 2),
  size: rnd(0.73, 1.12),
  idle: i % 5 === 0,
}))
export function village(p: T.Vector3, extra: boolean) {
  let n = 0,
    r = radius(p)
  if (r < 581 && p.y < 78)
    for (let i = 0; i < locals.length && n < 22 * settings.crowd; i++) {
      let l = locals[i],
        a = l.a + (l.idle ? 0 : time.value * l.speed),
        b = route(a, l.r + l.offset)
      if (i < stalls.length) b.copy(stalls[i]).add(V(-2, 0, 1))
      if (hypot(p.x - b.x, p.z - b.z) > 57) continue
      b.y = max(5, height(b.x, b.z)) + 0.22
      let v = civilians[n++],
        d = b.distanceTo(p),
        moving = !l.idle && i >= stalls.length
      if (d < (extra ? 12 : 2.1))
        b.addScaledVector(b.clone().sub(p).setY(0).normalize(), (extra ? 12 : 2.1) - d)
      v.root.position.copy(b)
      v.root.scale.setScalar(l.size)
      v.root.visible = true
      v.root.rotation.y = d < 5 ? atan2(b.x - p.x, b.z - p.z) : -a - (Math.sign(l.speed) * PI) / 2
      v.animate(
        moving ? 1 : 0,
        extra && d < 19 ? 0.88 : l.idle ? 0.3 + 0.22 * sin(time.value * 3 + i) : 0,
        0,
      )
    }
  for (; n < civilians.length; n++) civilians[n].root.visible = false
}
function enemy(type: number, p: T.Vector3) {
  const scale = [1.11, 2.46, 1.05, 1.61, 10.6, 1.26][type],
    hp = [74, 220, 63, 82, 1350, 160][type]
  p.y = max(0, height(p.x, p.z))
  return {
    p,
    home: p.clone(),
    type,
    scale,
    hp,
    limit: hp,
    stun: 0,
    cd: rnd(0.4, 1.3),
    wind: 0,
    dead: 0,
    v: V(),
    rig: null as ReturnType<typeof puppet> | null,
  }
}
export type Enemy = ReturnType<typeof enemy>
export const foes: Enemy[] = [],
  active: Enemy[] = []
for (let i = 0; i < 36; i++)
  for (let r of [634, 822, 1070, 1320]) {
    let a = (i * tau) / 36
    for (let j = 0; j < 6; j++) {
      const pos = route(a + j * 0.014, r + j * 4)
      if (height(pos.x, pos.z) < 0) continue
      foes.push(enemy(j === 0 && ((i % 3 === 0 && r >= 822) || pos.x > 460) ? 4 : (i + j) % 4, pos))
    }
  }
for (let j of [-1, 1]) for (let i = 0; i < 4; i++) foes.push(enemy(5, V(j * (120 + i * 5), 0, 0)))
const cache = Array.from({ length: 6 }, () => [] as ReturnType<typeof puppet>[])
const bolts: { p: T.Vector3; v: T.Vector3; life: number }[] = []
export const alive = (e: Enemy) => e.hp > 0
export function clearView(a: T.Vector3, b: T.Vector3, lift = 1) {
  const v = b.clone().sub(a),
    d = v.length()
  return ray(a.clone().add(V(0, lift, 0)), v.normalize(), d, 0.86) >= d - 0.86
}
export function closest(p: T.Vector3, dist: number, look?: T.Vector3) {
  let target: Enemy | undefined,
    best = Infinity
  for (const e of active) {
    if (!alive(e)) continue
    let delta = e.p.clone().sub(p),
      d = delta.length() - e.scale,
      side = look ? delta.normalize().dot(look) : 1
    if (side < 0.1 || d > dist || !clearView(p, e.p)) continue
    let score = d * (2 - side) + 8 * (1 - side)
    if (score < best) {
      best = score
      target = e
    }
  }
  return target
}
export function hurt(e: Enemy, n: number, dir: T.Vector3, lift = 0) {
  if (!alive(e)) return
  e.hp -= n
  e.stun = n >= 55 ? 0.56 : 0.26
  e.wind = 0
  if (e.type !== 5)
    e.v
      .copy(dir)
      .normalize()
      .multiplyScalar(min(28, n * 0.37) / Math.sqrt(e.scale)).y = lift
  burst(e.p.clone().add(V(0, e.scale, 0)), e.scale * 1.7, e.hp <= 0 ? red : yellow, 10)
  if (e.hp <= 0) {
    e.dead = e.type === 5 ? 5 : 34
    tone(123, 31, 0.46, 0.21, 'triangle')
  }
}
export const echoes: {
  rig: ReturnType<typeof hero>
  cd: number
  hp: number
  dodge: number
  pace: number
}[] = []
const reserve: ReturnType<typeof hero>[] = []
export function dismiss() {
  for (let { rig } of echoes) {
    rig.root.visible = false
    rig.root.removeFromParent()
    reserve.push(rig)
  }
  echoes.length = 0
}
export function summon(p: T.Vector3) {
  dismiss()
  for (let i = 0; i < settings.clones; i++) {
    const rig = reserve.pop() || hero(scene, true)
    rig.root.visible = true
    if (!rig.root.parent) scene.add(rig.root)
    rig.root.rotation.y = 0
    rig.root.position.copy(p).add(route((i * tau) / settings.clones, 2.9))
    echoes.push({ rig, cd: 0, hp: 72, dodge: 0, pace: 0 })
    burst(rig.root.position, 2.8)
  }
}
export function brains(
  dt: number,
  p: T.Vector3,
  hit: (n: number, e?: Enemy) => void,
  renderPose: boolean,
) {
  active.length = 0
  let danger = false
  for (let i = 0; i < foes.length; i++) {
    const e = foes[i],
      { type, scale: s } = e,
      d = e.p.distanceTo(p)
    if (e.dead > 0) {
      e.dead -= dt
      if (e.dead <= 0) {
        e.hp = e.limit
        e.p.copy(e.home)
        e.v.setScalar(0)
      }
    }
    if (e.dead > 0 || d > 142 || (type < 4 && i % 6 >= 3 * settings.enemies)) {
      if (e.rig) {
        e.rig.root.visible = false
        cache[type].push(e.rig)
        e.rig = null
      }
      continue
    }
    active.push(e)
    e.rig ??= cache[type].pop() || puppet(type)
    const rig = e.rig
    rig.root.visible = true
    rig.root.scale.setScalar(s)
    let target = p,
      ally: (typeof echoes)[number] | undefined
    for (const c of echoes)
      if (c.hp > 0 && c.rig.root.position.distanceTo(e.p) < target.distanceTo(e.p)) {
        target = c.rig.root.position
        ally = c
      }
    let delta = target.clone().sub(e.p),
      dist = delta.length(),
      range = type === 2 ? 34 : s * 1.63 + 1.6
    let aggro = type !== 5 && radius(target) > R && dist < 56 + s * 3
    if (aggro) danger = true
    let dir = (aggro ? delta : e.home.clone().sub(e.p)).setY(0),
      walk = 0
    e.stun -= dt
    e.cd -= dt
    if (e.stun <= 0 && type !== 5) {
      if (dir.lengthSq() > 0.01) rig.root.rotation.y = atan2(-dir.x, -dir.z)
      if (e.wind > 0) {
        if ((e.wind -= dt) <= 0 && aggro && dist < range + 1.6 && clearView(e.p, target)) {
          if (type === 2)
            bolts.push({
              p: e.p.clone().add(V(0, 1.38, 0)),
              v: delta.normalize().multiplyScalar(23),
              life: 2,
            })
          else {
            if (ally) {
              if (ally.dodge <= 0) ally.hp -= 17
            } else hit(type === 4 ? 33 : type === 1 ? 19 : 10, e)
            burst(e.p, s * 1.72, red, 8)
          }
        }
      } else if (aggro && dist < range && e.cd <= 0) {
        if (type === 3) e.v.copy(dir).normalize().multiplyScalar(5).setY(6)
        e.wind = type === 4 ? 1.08 : 0.52
        e.cd = type === 4 ? 3.4 : 1.76
      } else if (dir.length() > (aggro ? range * 0.76 : 2) || (type === 2 && aggro && dist < 10)) {
        dir.normalize()
        if (type === 2 && aggro && dist < 10) dir.negate()
        else if (aggro) dir.applyAxisAngle(V(0, 1, 0), sin(i + time.value) * 0.37)
        let q = e.p.clone().addScaledVector(dir, dt * (type === 3 ? 10 : 5.7 + s * 0.6))
        if (radius(q) <= R + 1 || intersect(q.x, q.y + 1, q.z, 0.45))
          q.copy(e.p).addScaledVector(V(dir.z, 0, -dir.x), dt * 4)
        if (radius(q) > R + 1 && !intersect(q.x, q.y + 1, q.z, 0.45)) e.p.copy(q)
        walk = 1
      }
    }
    let prev = e.p.clone()
    e.p.addScaledVector(e.v, dt)
    if (type !== 5 && (radius(e.p) < R || intersect(e.p.x, e.p.y + 1, e.p.z, 0.1))) e.p.copy(prev)
    e.v.x *= 1 - 6 * dt
    e.v.z *= 1 - 6 * dt
    e.v.y -= 28 * dt
    const floor = max(0, height(e.p.x, e.p.z))
    if (e.p.y <= floor) {
      e.p.y = floor
      e.v.y = 0
    }
    rig.root.position.copy(e.p)
    if (renderPose) rig.animate(walk, min(1, e.wind * 2), e.stun)
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i],
      old = b.p.clone()
    b.p.addScaledVector(b.v, dt)
    beam(old, b.p, red, 0.16, 0.13)
    const struck = b.p.distanceTo(p) < 2
    if (
      struck ||
      b.p.y < height(b.p.x, b.p.z) ||
      b.life <= 0 ||
      radius(b.p) < R ||
      intersect(b.p.x, b.p.y, b.p.z)
    ) {
      if (struck && radius(p) > R) hit(8)
      bolts.splice(i, 1)
    } else b.life -= dt
  }
  echoes.forEach((c, i) => {
    let root = c.rig.root,
      q = root.position
    if (c.hp <= 0) {
      root.visible = false
      return
    }
    const e = closest(q, 37),
      dest = e ? e.p : p.clone().add(route((i * tau) / echoes.length, 3.8))
    if (p.distanceTo(q) > 64) {
      q.copy(p)
      burst(q, 2)
    }
    const v = dest.clone().sub(q),
      d = v.length()
    c.cd -= dt
    c.dodge -= dt
    if (e && e.wind > 0 && e.wind < 0.24 && c.dodge < -2) c.dodge = 0.32
    const reach = e ? 1.6 + e.scale : 0
    const travel =
      c.dodge > 0
        ? -12 * dt
        : e
          ? min(14 * dt, max(0, d - reach + 0.03))
          : min(42 * dt, d * (1 - Math.exp(-14 * dt)))
    if (d > 0.001) q.addScaledVector(v, travel / d)
    const horizontal = hypot(v.x, v.z)
    if (horizontal > 0.04) {
      const turn = atan2(-v.x, -v.z) - root.rotation.y
      root.rotation.y += atan2(sin(turn), Math.cos(turn)) * (1 - Math.exp(-18 * dt))
    }
    if (e && d <= reach && c.dodge <= 0 && c.cd <= 0) {
      hurt(e, 17, v)
      c.cd = 0.63
    }
    q.y = max(q.y, ground(q.x, q.z, q.y, 1))
    const stride = d > 0.001 ? (abs(travel) * horizontal) / d : 0
    c.pace += (min(0.84, stride / (dt * 10)) - c.pace) * (1 - Math.exp(-16 * dt))
    if (renderPose)
      c.rig.animate(time.value + i, { move: c.pace, attack: clamp(c.cd / 0.54), combo: i % 5 })
  })
  if (echoes.length && echoes.every((c) => c.hp <= 0)) dismiss()
  return danger
}
