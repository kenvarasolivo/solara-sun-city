import * as T from 'three'
import {
  V,
  tau,
  PI,
  sin,
  cos,
  min,
  max,
  rnd,
  abs,
  hypot,
  atan2,
  scene,
  time,
  group,
  clamp,
  smooth,
  mix,
  settings,
  camera,
} from './core'
import { ground, height, near, intersect, R, radius, ray, spawn, river } from './land'
import { route, barrier } from './city'
import { breakRelics } from './camps'
import { hero } from './hero'
import { sovereign, amaru, contactPhase } from './summons'
import { beam, burst, ring, shadow, seal, vortex, red, yellow, cyan, updateFX } from './effects'
import { tone, sound } from './audio'
import {
  active,
  closest,
  clearView,
  brains,
  alive,
  hurt,
  summon,
  echoes,
  dismiss,
  type Enemy,
} from './life'
export const player = group(scene),
  p = player.position,
  human = hero(player),
  giant = sovereign(player),
  mount = amaru(player),
  energy = vortex(),
  shade = shadow(scene)
energy.root.visible = mount.root.visible = giant.root.visible = false
p.copy(spawn)
export const keys = new Set<string>(),
  down = (k: string) => keys.has(k)
export const view = { yaw: 0, pitch: 0.34, zoom: 1, photo: false, snap: true }
export const state = {
  hp: 100,
  sol: 100,
  form: 0,
  formTime: 0,
  combo: 0,
  attack: 0,
  charge: 0,
  power: 0,
  jumpTime: 0,
  jumpBuffer: 0,
  coyote: 0.12,
  jumps: 0,
  flip: 0,
  land: 0,
  grounded: true,
  glide: false,
  slide: false,
  climb: false,
  slam: 0,
  step: 0,
  dodge: 0,
  dash: 0,
  dashPower: 0,
  shield: 0,
  roar: 0,
  damage: 0,
  peace: 5,
  shake: 0,
  hitstop: 0,
  parry: 0,
  death: 0,
  veil: 0,
  stacks: 3,
  regen: 0,
  lock: undefined as Enemy | undefined,
  cool: {} as Record<string, number>,
}
const s = state,
  v = V(),
  dashDir = V(),
  forward = () => V(sin(view.yaw), 0, -cos(view.yaw)),
  right = () => V(cos(view.yaw), 0, sin(view.yaw))
let foot = 0,
  chain = 0,
  swing = 0.31,
  heavySwing = false,
  lastR = 0,
  follow = 5.8,
  cameraHeight = 0,
  cameraLift = 0,
  cameraZoom = 5.8
export const direction = () =>
  forward()
    .multiplyScalar(+down('KeyW') - +down('KeyS'))
    .addScaledVector(right(), +down('KeyD') - +down('KeyA'))
    .normalize()
const facing = () => V(-sin(player.rotation.y), 0, -cos(player.rotation.y))
export const size = () => (s.form === 1 ? 10 : s.form === 2 ? 4 : 1)
export const eyes = () => p.clone().add(V(0, s.form === 2 ? 9 : 1.41 * size(), 0))
function use(key: string, cost: number, delay: number) {
  if ((s.cool[key] > 0 && !settings.free) || (s.sol < cost && !settings.unlimited)) return false
  if (!settings.unlimited) s.sol -= cost
  s.cool[key] = settings.free ? 0 : delay
  return true
}
function shock(n: number) {
  s.shake = max(s.shake, n)
  tone(177, 29, 0.54, 0.32, 'triangle')
}
export function form(next: number) {
  if (s.form === next) next = 0
  if (next && !use(next === 1 ? 'Q' : 'E', next === 1 ? 18 : 8, 0.6)) return
  s.form = next
  s.attack = chain = 0
  s.formTime = 0
  s.charge = s.power = s.slam = s.dash = 0
  if (next) {
    seal(p, 6 * next)
    burst(p, 12, cyan, 46)
    shock(0.41)
    tone(44, next === 2 ? 123 : 510, 1.3, 0.28, 'sawtooth')
  } else burst(p, 5)
}
export function reset(x = spawn.x, y = spawn.y, z = spawn.z) {
  p.set(x, y, z)
  player.rotation.y = 0
  player.visible = true
  v.setScalar(0)
  chain = 0
  dismiss()
  keys.clear()
  Object.assign(view, { yaw: 0, pitch: 0.36, zoom: 1, snap: true, photo: false })
  Object.assign(s, {
    grounded: true,
    jumps: 0,
    jumpTime: 0,
    jumpBuffer: 0,
    form: 0,
    formTime: 0,
    charge: 0,
    power: 0,
    hp: 100,
    sol: 100,
    cool: {},
    stacks: 3,
    death: 0,
    peace: 5,
    lock: undefined,
    damage: 0,
    slam: 0,
    dash: 0,
    dodge: 0,
    climb: false,
    glide: false,
    flip: 0,
    land: 0,
    attack: 0,
    roar: 0,
  })
  lastR = radius(p)
}
function jump(power = 0) {
  v.y = (s.form === 1 ? 41 : s.form === 2 ? 32 : 17 + power * 44) * settings.jump
  if (s.climb) {
    v.addScaledVector(facing(), -13)
    s.climb = false
  }
  s.jumps++
  s.coyote = s.jumpTime = s.jumpBuffer = 0
  s.grounded = false
  if (s.jumps > 1) s.flip = 0.47
  burst(p, 1.25 + power * 4, cyan, 10)
  tone(190, 670, 0.23, 0.105)
}
function area(center: T.Vector3, r: number, n: number, lift = 0) {
  breakRelics(center, r)
  let count = 0
  for (const e of active)
    if (
      alive(e) &&
      center.distanceTo(e.p) < r + e.scale &&
      clearView(center, e.p, s.form ? size() : 1)
    ) {
      hurt(e, n, e.p.clone().sub(center), lift)
      count++
    }
  if (count) {
    s.hitstop = 0.038
    s.shake = 0.13
    tone(114, 39, 0.32, 0.32, 'triangle')
  }
  return count
}
function attack(heavy = false) {
  if (s.attack > 0.08 || s.charge) return
  s.combo = heavy ? 4 : chain > 0 ? (s.combo + 1) % 5 : 0
  heavySwing = heavy
  swing = s.form === 1 ? (heavy ? 0.94 : 0.71) : heavy ? 0.57 : 0.33
  chain = s.form === 1 ? swing + 0.32 : 0.79
  s.attack = swing
  const scale = size(),
    target = s.lock || closest(p, scale * 4.8)
  if (target) {
    const dir = target.p.clone().sub(p)
    player.rotation.y = atan2(-dir.x, -dir.z)
  }
  if (s.form === 1) return
  meleeImpact(heavy)
}
function meleeImpact(heavy: boolean) {
  const dir = facing(),
    scale = size()
  if (s.form === 2 && heavy) {
    burst(p, 15, cyan, 16)
    area(p, 16, 128, 12)
  }
  v.addScaledVector(dir, s.form === 2 ? 21 : 8)
  const o = p.clone().addScaledVector(dir, scale * 1.44),
    n = s.form === 1 ? 161 : s.form === 2 ? 84 : 22
  area(o, scale * (heavy ? 2.54 : 1.94), n * (heavy ? 2 : 1), heavy ? 14 : s.combo === 4 ? 8 : 0)
  const overhead = s.form === 1 && heavy
  ring(o.clone().add(V(0, overhead ? 0.5 : scale, 0)), scale * 1.61, s.form ? cyan : yellow, 0.23)
  if (overhead) burst(o, 7, cyan, 14)
  tone(233, 54, 0.22, 0.21, 'triangle')
}
function strike() {
  if (!s.charge) return
  const pow = s.power,
    c = s.charge
  s.charge = s.power = 0
  const target = s.lock || closest(p, c === 1 ? 32 : 118, forward())
  const origin = energy.root.visible ? energy.root.position.clone() : eyes()
  const aim = target
    ? target.p
        .clone()
        .add(V(0, target.scale, 0))
        .sub(origin)
        .normalize()
    : forward().multiplyScalar(cos(view.pitch)).setY(-sin(view.pitch))
  if (c === 6) {
    const end = p.clone().addScaledVector(forward(), 16)
    area(end, 29 + pow * 24, 255 + pow * 390, 22)
    seal(end, 27)
    burst(end, 45, cyan, 52)
    shock(1)
    for (let i = 0; i < 12; i++) {
      let q = end.clone().add(route((tau * i) / 12, 26, 0))
      beam(q, q.clone().add(V(0, 68, 0)), yellow, 1.14, 0.44)
    }
  } else if (c === 1) {
    dashDir.copy(target ? target.p.clone().sub(p).normalize() : aim)
    s.dashPower = 0.51 + pow
    s.dash = min(25 + pow * 11, target ? p.distanceTo(target.p) : 42) / 120 + 0.001
  } else {
    let len = ray(origin, aim, target ? origin.distanceTo(target.p) : 130, 0.56),
      end = origin.clone().addScaledVector(aim, len)
    const r = (0.32 + pow * 0.61) * size()
    beam(origin, end, yellow, r, 0.35)
    beam(origin, end, '!#ffffff', r * 0.68, 0.4)
    for (let i = 1; i < 6; i++) ring(origin.clone().lerp(end, i / 6), r * 3, cyan, 0.32)
    area(
      end.clone().addScaledVector(aim, -0.6),
      5 + pow * 8 + size(),
      (55 + pow * 82) * Math.sqrt(size()),
      8,
    )
    burst(end, 7 + pow * 5, yellow, 29)
    shock(0.18)
  }
}
export function press(k: string) {
  if (s.death > 0) return
  if (k === 'Space') {
    if (s.grounded || s.coyote > 0) s.jumpTime = 0.001
    else if (s.climb || s.jumps < 3) jump()
    else s.jumpBuffer = 0.14
  }
  if (k === 'KeyQ') form(1)
  if (k === 'KeyE') form(2)
  if (k === 'KeyT') {
    dismiss()
    if (s.form) form(0)
  }
  if (k === 'Mouse0' || k === 'Mouse2') attack(k === 'Mouse2')
  if (k === 'Mouse1') s.lock = s.lock ? undefined : closest(p, 86)
  if (k === 'KeyF') {
    if (s.form === 2 && use('F', 4, 2)) {
      s.roar = 0.83
      area(p, 24, 80, 10)
      burst(p, 22)
      tone(83, 31, 0.94, 0.33, 'sawtooth')
    } else s.parry = 0.23
  }
  if (k === 'KeyC' && s.dodge <= 0) {
    s.dodge = 0.29
    dashDir.copy(direction().length() ? direction() : forward())
    s.flip = 0.47
  }
  if (k === 'Digit2' && echoes.length) dismiss()
  else if (k === 'Digit2' && use('2', 17, 2)) {
    summon(p)
    tone(367, 910, 0.52)
  }
  if (k === 'Digit3' && (s.stacks || settings.free) && use('3', 5, 0.14)) {
    dashDir.copy(direction().length() ? direction() : forward())
    s.dash = 0.166
    s.dashPower = 0
    if (!settings.free) s.stacks--
    tone(1124, 72, 0.19, 0.175, 'triangle')
    burst(p, 3, cyan)
  }
  if (k === 'Digit4' && use('4', 9, 0.85)) {
    s.slam = p.y + 1
    if (s.grounded) slam()
  }
  if ((k === 'Digit1' || k === 'Digit5' || k === 'KeyR') && !s.charge) {
    let c = k === 'Digit1' ? 1 : k === 'KeyR' && s.form === 1 ? 6 : 5
    if (use(String(c), c === 6 ? 13 : c === 1 ? 11 : 8, c === 6 ? 3 : 0.55)) {
      s.charge = c
      s.power = 0
      if (!s.lock) player.rotation.y = -view.yaw
    }
  }
}
export function release(k: string) {
  if (k === 'Space' && s.jumpTime > 0) {
    if (s.grounded || s.coyote > 0) jump(clamp((s.jumpTime - 0.17) / 0.94))
    s.jumpTime = 0
  }
  if (k === 'Digit' + s.charge || (k === 'KeyR' && s.charge !== 1)) strike()
}
function slam() {
  let strength = min(24, Math.sqrt(abs(s.slam - p.y)) * 1.6) + size() * 5
  area(p, strength, 90 + strength * 4, 14)
  burst(p, strength, yellow, 43)
  shock(0.53)
  for (let j = 0; j < 12; j++) {
    let v = route((j * PI) / 6, strength * 0.54, 0.18)
    beam(p.clone().add(V(0, 0.14, 0)), p.clone().add(v), yellow, 0.077, 0.69)
  }
  s.slam = 0
}
function damage(n: number, e?: Enemy) {
  if (settings.invincible || s.dodge > 0 || s.dash > 0 || s.death > 0) return
  if (down('KeyF') && s.form !== 2) {
    if (s.parry > 0 && e) {
      hurt(e, 97, e.p.clone().sub(p), 10)
      tone(800, 1220)
      burst(p, 4, cyan)
    }
    return
  }
  s.hp -= n / (s.form === 1 ? 4 : s.form === 2 ? 2 : 1)
  s.damage = 0.52
  s.peace = 0
  shock(0.29)
  if (s.hp <= 0) {
    s.death = 0.88
    burst(p, 5, red)
  }
}
function movement(dt: number) {
  const input = direction(),
    wish = input.clone(),
    sprint = down('ShiftLeft') || down('ShiftRight'),
    ctrl = down('ControlLeft') || down('ControlRight')
  let speed =
    (s.form === 1 ? (sprint ? 27 : 13) : s.form === 2 ? (sprint ? 34 : 14) : sprint ? 19 : 7) *
    settings.speed
  s.glide = !s.grounded && down('KeyG') && !ctrl && !s.slam
  s.slide = s.grounded && ctrl
  if (s.glide) {
    if (!wish.length()) wish.copy(forward())
    speed = 26 * settings.speed
  }
  if (s.slide) {
    if (!wish.length()) wish.copy(facing())
    speed = 14
  }
  if (s.lock && (!alive(s.lock) || s.lock.p.distanceTo(p) > 92)) s.lock = undefined
  if (s.lock) {
    let dir = s.lock.p.clone().sub(p)
    view.yaw = atan2(dir.x, -dir.z)
    player.rotation.y = -view.yaw
  } else if (wish.lengthSq() && s.attack <= 0) {
    const diff = atan2(-wish.x, -wish.z) - player.rotation.y
    player.rotation.y += atan2(sin(diff), cos(diff)) * min(1, dt * 17)
  }
  let f = min(1, dt * (s.grounded ? 15 : s.glide ? 6 : 5))
  v.x = mix(v.x, wish.x * speed, f)
  v.z = mix(v.z, wish.z * speed, f)
  if (s.dodge > 0) {
    v.copy(dashDir).multiplyScalar(23)
  } else if (s.dash > 0) v.copy(dashDir).multiplyScalar(120)
  else if (s.slam) v.y = -126
  else if (ctrl && !s.grounded) v.y = max(-95, v.y - 142 * dt)
  else if (s.glide) v.y = mix(v.y, -3.6, dt * 5)
  else v.y = max(-72, v.y - 32 * dt)
  if (s.jumpTime) {
    s.jumpTime += dt
    if (s.jumpTime > 0.2 && Math.random() < dt * 11) ring(p, 1.8, cyan)
  }
  let old = p.clone(),
    q = p.clone().addScaledVector(v, dt),
    ceiling = p.y + max(0.73, dt * speed * 1.67)
  s.climb = false
  for (const b of near(q.x, q.z)) {
    if (b.deck || b.y > p.y + 1.25 || b.top <= ceiling) continue
    let x = q.x - b.x,
      z = q.z - b.z,
      l = hypot(x, z) || 0.01
    if (l > b.r + 0.36) continue
    if ((down('KeyV') || (sprint && input.length() > 0)) && s.dash <= 0 && !s.slam) {
      s.climb = true
      s.jumps = 0
      v.y = 17
      player.rotation.y = atan2(x, z)
      q.y = old.y + dt * v.y
      if (b.top - q.y < 1.6) {
        q.y = b.top + 0.08
        q.x -= (x / l) * 0.89
        q.z -= (z / l) * 0.89
        v.y = 0
        continue
      }
    }
    q.x = b.x + (x / l) * (b.r + 0.36)
    q.z = b.z + (z / l) * (b.r + 0.36)
    if (s.dash > 0) s.dash = 0.0001
  }
  if (down('KeyV') && !s.climb && !s.slam) {
    const test = q.clone().addScaledVector(facing(), 2.46),
      b = intersect(test.x, q.y + 1, test.z)
    if (b) {
      s.climb = true
      v.y = 17
      q.y = p.y + dt * 17
      const a = atan2(p.x - b.x, p.z - b.z)
      q.x = b.x + sin(a) * (b.r + 0.36)
      q.z = b.z + cos(a) * (b.r + 0.36)
    }
  }
  if (radius(q) > 1690) {
    const r = 1690 / radius(q)
    q.x *= r
    q.z *= r
  }
  p.copy(q)
  const h = ground(p.x, p.z, max(old.y, p.y), 0.72),
    surface = h === 0 && !sprint && !s.form ? -0.61 : h
  const was = s.grounded
  s.grounded = p.y <= surface + 0.07 || (was && v.y <= 0 && p.y - surface < 0.92)
  if (s.grounded) {
    p.y = surface
    s.coyote = 0.13
    s.jumps = 0
    s.glide = false
    if (!was && v.y < -26) {
      burst(p, 4 + size(), h === 0 ? cyan : yellow)
      s.land = 0.36
      tone(123, 44)
    }
    if (s.slam) slam()
    v.y = 0
    if (s.jumpBuffer > 0) jump()
  } else if (was && s.coyote <= 0) s.jumps = max(1, s.jumps)
  if (s.dash > 0) {
    beam(
      old.add(V(0, 1, 0)),
      p.clone().add(V(0, 1, 0)),
      Math.random() < 0.5 ? cyan : yellow,
      0.29,
      0.26,
    )
    if ((s.dash -= dt) <= 0) {
      v.multiplyScalar(0.06)
      if (s.dashPower) {
        area(p, 7 + s.dashPower * 4, 143 * s.dashPower, 16)
        burst(p, 10 * s.dashPower, cyan, 33)
        shock(0.47)
      } else burst(p, 2, cyan)
    }
  }
  let pace = hypot(v.x, v.z)
  if (s.grounded && pace > 2 && (foot -= dt) <= 0) {
    foot = s.form === 1 ? 0.49 : s.form === 2 ? 0.26 : sprint ? 0.19 : 0.31
    tone(h === 0 ? 340 : s.form ? 88 : 132, 37, 0.143, s.form ? 0.24 : 0.067, 'triangle')
    if (s.form || h === 0 || sprint)
      burst(p.clone().setY(h + 0.1), s.form ? size() * 0.69 : 1.13, h === 0 ? cyan : yellow, 5)
  }
  const crossed = lastR > R !== radius(p) > R
  if (lastR && crossed) {
    ;(barrier.material as T.ShaderMaterial).uniforms.pulse.value = time.value
    s.veil = 1
    tone(122, 1030, 0.69)
    seal(p, 4)
  }
  lastR = radius(p)
  return pace
}
export function pose(t: number, pace = 0) {
  const u = smooth(s.formTime / 0.79),
    riding = s.form === 2,
    large = s.form === 1
  const mode = {
    move: clamp(pace / (s.form ? 24 : 13)),
    air: !s.grounded,
    glide: s.glide,
    ride: riding,
    attack: clamp(s.attack / swing),
    combo: s.combo,
    charge: s.charge,
    block: riding ? s.roar > 0 : down('KeyF'),
    slide: s.slide,
    climb: s.climb,
    dive: down('ControlLeft') && !s.grounded,
    flip: s.form ? 0 : s.flip > 0 ? s.flip / 0.47 : s.land > 0 ? s.land / 0.36 : 0,
  }
  giant.root.visible = large
  mount.root.visible = riding
  human.root.visible = s.dash <= 0
  if (large) {
    giant.root.scale.setScalar(max(0.01, u))
    giant.animate(t, mode, heavySwing)
  }
  if (riding) {
    mount.root.scale.setScalar(max(0.01, u))
    mount.animate(t, mode)
  }
  human.root.position.set(
    0,
    large ? 15.6 * u : riding ? (mount.body.position.y + 2.68) * u : 0,
    large ? 3.86 * u : riding ? 0.61 * u : 0,
  )
  human.animate(t, mode)
  energy.root.visible = !!s.charge
  if (s.charge) {
    const origin = (riding ? mount.mouth : human.hands[1]).getWorldPosition(V())
    if (large) origin.copy(V(6, 14, -7).applyQuaternion(player.quaternion).add(p))
    energy.update(origin, (0.28 + 0.47 * s.power) * (large ? 7 : riding ? 4 : 1))
  }
  shade.position.copy(p)
  shade.position.y = ground(p.x, p.z, p.y) + 0.24
  shade.scale.set(3.82 * size(), 2.73 * size(), 1)
  shade.visible = p.y - shade.position.y < 4
}
export function tick(dt: number, renderPose: boolean) {
  if (s.hitstop > 0) {
    s.hitstop -= dt
    return
  }
  time.value += dt
  if (s.death > 0) {
    if ((s.death -= dt) <= 0) reset()
    return
  }
  const previousAttack = s.attack
  for (let k of [
    'attack',
    'dodge',
    'flip',
    'land',
    'jumpBuffer',
    'coyote',
    'parry',
    'damage',
    'roar',
    'shake',
    'veil',
  ] as const)
    s[k] = max(0, s[k] - dt)
  for (const k in s.cool) s.cool[k] = max(0, s.cool[k] - dt)
  chain -= dt
  s.peace += dt
  s.formTime += dt
  if (s.peace > 4) s.hp = min(100, s.hp + dt * 7)
  if (s.charge) s.power = clamp(s.power + dt * 0.88)
  if (settings.unlimited) s.sol = 100
  else if (s.form === 1) {
    s.sol = max(0, s.sol - (dt * 82) / settings.duration)
    if (!s.sol) form(0)
  } else if (!s.charge) s.sol = min(100, s.sol + dt * 9)
  if (s.stacks < 3 && (s.regen += dt) > 1.16) {
    s.stacks++
    s.regen = 0
  }
  const pace = movement(dt)
  const contact = swing * (1 - contactPhase(heavySwing))
  if (s.form === 1 && previousAttack > contact && s.attack <= contact) {
    meleeImpact(heavySwing)
    // Keep the contact pose on screen even when hitstop interrupts a substep.
    if (!renderPose && s.hitstop > 0) pose(time.value, pace)
  }
  const fight = brains(dt, p, damage, renderPose)
  updateFX(dt)
  if (renderPose) pose(time.value, pace)
  sound(dt, radius(p) > R, fight, pace, s.charge ? s.power + 0.01 : 0, p.y, river(p.x, p.z))
  if (!Number.isFinite(p.lengthSq()) || p.y < -12) reset()
}
export function photo(dt: number) {
  const d = direction(),
    up = +down('Space') - +down('ControlLeft')
  camera.position.addScaledVector(d, dt * (down('ShiftLeft') ? 115 : 22))
  camera.position.y += dt * up * 28
  camera.rotation.set(-view.pitch, -view.yaw, 0, 'YXZ')
}
export function followCamera(dt: number) {
  const formScale = s.form ? smooth(s.formTime / 0.74) : 0
  const targetHeight = p.y + mix(1.38, s.form === 1 ? 13 : 8, formScale)
  const damp = (from: number, to: number, rate: number) =>
    view.snap ? to : mix(from, to, 1 - Math.exp(-dt * rate))
  cameraHeight = s.grounded
    ? clamp(damp(cameraHeight, targetHeight, 20), targetHeight - 0.45, targetHeight + 0.45)
    : targetHeight
  const aim = V(p.x, cameraHeight, p.z)
  const speed = clamp(hypot(v.x, v.z) / 24)
  const distance = mix(5.74, s.form === 1 ? 42 : 34, formScale)
  cameraZoom = damp(cameraZoom, distance * (1 + 0.22 * speed) * view.zoom, 12)
  const boom = (pitch: number) =>
    forward()
      .multiplyScalar(-cos(pitch))
      .setY(sin(pitch))
      .addScaledVector(right(), min(0.09, 0.46 / cameraZoom))
      .normalize()
  let dir = boom(view.pitch)
  let limit = ray(aim, dir, cameraZoom, 0.22, true)
  // Ease toward a steeper angle in tight spaces without switching camera modes.
  const lift = formScale * smooth((0.72 - limit / cameraZoom) / 0.42) * max(0, 1.24 - view.pitch)
  cameraLift = damp(cameraLift, lift, 9)
  const pitch = min(1.52, view.pitch + cameraLift)
  if (cameraLift > 0.001) {
    dir = boom(pitch)
    limit = ray(aim, dir, cameraZoom, 0.22, true)
  }
  follow = min(limit, damp(follow, limit, 10))
  camera.position.copy(aim).addScaledVector(dir, max(0.08, follow))
  camera.rotation.set(-pitch, -view.yaw, 0, 'YXZ')
  camera.position.y = max(camera.position.y, height(camera.position.x, camera.position.z) + 0.18)
  if (settings.shake && s.shake > 0) camera.position.x += rnd(-0.17, 0.17) * s.shake
  camera.fov = damp(camera.fov, 56 + speed * 8, 6)
  camera.updateProjectionMatrix()
  view.snap = false
}
