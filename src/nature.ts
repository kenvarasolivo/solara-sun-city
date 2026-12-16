import * as T from 'three'
import {
  V,
  sqrt,
  tau,
  PI,
  sin,
  cos,
  hypot,
  abs,
  max,
  rnd,
  pick,
  scene,
  time,
  put,
  line,
  shape,
  group,
  halo,
  camera,
  soft,
} from './core'
import { height, river, block, intersect } from './land'
import { house, route, routes } from './city'
const bark = '#653925',
  gold = '#ffbc34',
  greens = ['#1b6541', '#478939', '#93b83e', '#2f7946', '#165e4c'],
  amber = ['#ffaf17', '#f77913', '#ffcd38', '#ffdf59']
const falls: T.Vector3[] = []
function cascade(x: number, y: number, z: number, width: number) {
  const h = y - max(height(x, z), 0)
  const mat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { t: time, h: { value: h } },
    vertexShader:
      'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float t,h;void main(){float v=sin(p.x*117.+sin(p.x*56.)*3.+p.y*6.+t)*.1+sin(p.y*h*.35+p.x*82.+t*7.)*.1+.44;gl_FragColor=vec4(mix(vec3(.21,.76,.83),vec3(.98,1.,1.),v),.84+v*.14);}`,
  })
  shape(scene, new T.CylinderGeometry(width * 0.78, width, h, 16, 1, true), mat, x, y - h / 2, z)
  halo(scene, '#ccffff', width * 9, x, y - h + 2, z)
  falls.push(V(x, y - h, z))
}
export function tree(x: number, y: number, z: number, h: number, corrupt = false, lush = false) {
  let r = h * 0.24,
    c = corrupt ? pick(['#432865', '#774297', '#503568']) : pick(greens)
  put('cone', bark, x, y + h * 0.38, z, h * 0.076, h * 0.84, h * 0.076, 0, 0.06, 0, 'plant')
  put('leaf', c, x, y + h * 0.79, z, r * 1.35, r * 1.21, r * 1.24, rnd(0, 6), 0.2, 0, 'plant')
  if (h > 12) block(x, z, y, y + h * 0.68, h * 0.038)
  if (lush) {
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        p = V(x + cos(a) * r, y + h * (0.68 + j * 0.056), z + sin(a) * r)
      line(V(x, y + h * 0.4, z), p, h * 0.032, bark, 'cone', 'plant')
      put(
        'leaf',
        corrupt ? c : pick(greens),
        p.x,
        p.y,
        p.z,
        r * 0.94,
        r * 0.74,
        r * 0.93,
        a,
        0.21,
        0,
        'plant',
      )
      if (h > 19) put('post', '#406633', p.x, p.y - 4, p.z, 0.12, 11, 0.12, 0, 0, 0, 'detail')
    }
  }
}
function sacred() {
  for (let i = 0; i < 15; i++) {
    let a = (i * tau) / 15,
      to = route(a, rnd(60, 92), 9),
      base = route(a, 13, 48)
    line(base, to, 10, bark, 'cone')
    line(base.clone().add(V(0, 8, 0)), to.clone().add(V(0, 2, 0)), 0.56, '!#ffc838')
    let p = route(a, 16, 0)
    line(p, route(a + 0.5, 11, 330), rnd(6, 11), pick(['#8a4925', bark, '#4e3025']), 'post')
  }
  put('post', bark, 0, 160, 0, 19, 335, 19)
  block(0, 0, 0, 328, 23)
  for (let i = 0; i < 31; i++) {
    let a = i * 2.4 + 0.75,
      y = 100 + i * 7.9,
      r = rnd(63, 128)
    if (y < 210 && cos(a) > 0.63) continue
    let p = route(a, 15, y - 42)
    for (let j = 1; j <= 6; j++) {
      const q = route(a + 0.18 * sin(j), 15 + (r * j) / 6, y - 42 + sqrt(j) * 21)
      line(p, q, 12 - j * 1.32, bark)
      for (let k = 0; k < 5; k++) {
        let b = p.clone().lerp(q, k / 5)
        block(b.x, b.z, b.y - 7, b.y + 11 - j * 1.32, 12 - j * 1.32, true)
      }
      p = q
    }
    for (let j = 0; j < 30; j++) {
      let X = p.x + rnd(-31, 31),
        Z = p.z + rnd(-26, 26)
      put(
        'bush',
        pick(i % 4 ? amber : greens),
        X,
        p.y + rnd(-1, 15),
        Z,
        rnd(9, 24),
        rnd(5, 14),
        rnd(9, 21),
        a,
        0.25,
        0,
        'plant',
      )
      if (j % 3 === 0) put('post', '#60622b', X, p.y - 11, Z, 0.26, rnd(25, 46), 0.26)
    }
    if (i % 4 === 0) cascade(p.x, p.y, p.z, 3)
  }
  for (let i = 0; i <= 26; i++) {
    const a = i * 0.76 + 2,
      p = route(a, 31, 26 + i * 12)
    if (p.z < -12 && abs(p.y - 164) < 22) continue
    put('round', bark, p.x, p.y - 1, p.z, 13, 2, 13)
    put('round', gold, p.x, p.y - 0.33, p.z, 13.2, 0.46, 13.2)
    block(p.x, p.z, p.y - 2, p.y, 13, true)
    if (i % 4 === 0) house(p.x, p.y, p.z, 4, 1)
  }
  // The lookout limb has a broad moss-covered saddle with a walkable crest.
  for (let i = 0; i < 22; i++) {
    let z = -i * 4,
      y = 164 - max(0, 15 - i) * 1.8,
      r = 12 - i * 0.39
    put('bush', bark, 0, y - r, z, r, r, r * 1.55)
    put('bush', '#608338', 0, y - 1.42, z, r * 0.77, 1.51, 2.4, 0, 0, 0, '')
    block(0, z, y - r * 1.7, y, r * 0.76, true)
  }
  for (let i = 0; i < 3100; i++) {
    let x = rnd(-5, 5),
      z = rnd(-92, -59),
      d = abs(x),
      y = 164.07 - 0.048 * x * x - 0.065 * max(0, -88 - z) ** 2
    if ((hypot(x, z + 84) > 2.49 && z < -84) || z < -85.25 || d > 3) continue
    if (d > 1.55 || z > -82 || z < -86) {
      let h = rnd(0.07, 0.34)
      put(
        'shard',
        pick(['#62852b', '#c1cc3c', '#e1b92c', '#728d19']),
        x,
        y + h * 0.4,
        z,
        0.047,
        h,
        0.048,
        rnd(0, 6),
        rnd(-0.8, 0.8),
        0,
        'detail',
      )
      if (i % 9 === 1) put('leaf', pick(amber), x, y + h, z, 0.11, 0.08, 0.14, 0, 0.5, 0, 'detail')
    } else put('leaf', pick(amber), x, y + 0.027, z, 0.055, 0.018, 0.13, rnd(0, 6), 0.1, 0, 'detail')
  }
  for (let s of [-1, 1]) {
    let a = V(s * 4, 160, -80),
      b = V(s * 6, 166.4, -85),
      d = V(s * 3.7, 168.25, -88)
    line(a, b, 0.72, bark, 'cone')
    line(b, d, 0.23, bark, 'cone')
    for (let j = 0; j < 340; j++) {
      const p = b
        .clone()
        .lerp(d, rnd(-0.3, 1.45))
        .add(V(rnd(-1, 1), rnd(-0.52, 1.65), rnd(-2, 2)))
      put('leaf', pick(amber), p.x, p.y, p.z, 0.18, 0.066, 0.24, rnd(0, 6), rnd(-0.7, 0.7))
      if (j % 13 === 1) {
        const q = p.clone().add(V(0, -rnd(0.6, 2.7), 0))
        line(p, q, 0.017, bark)
        for (let k = 0; k < 12; k++)
          put('leaf', pick(amber), q.x, q.y + 0.12 * k, q.z, 0.053, 0.096, 0.018, 0, sin(k * 3) * 0.8)
      }
    }
  }
}
export function nature() {
  sacred()
  for (let i = 0; i < 5900; i++) {
    let a = rnd(0, tau),
      r = rnd(42, 554),
      p = route(a, r),
      { x, z } = p,
      y = height(x, z)
    if (
      river(x, z) < 4 ||
      abs(sin(a * 6)) * r < 44 ||
      routes.some((b) => abs(b - r) < 6) ||
      intersect(x, y + 2, z, 2)
    )
      continue
    if (r > 410 && r < 520 && i % 5) continue
    tree(x, y, z, rnd(6, 18), false, i % 3 === 0)
  }
  for (let i = 0; i < 12200; i++) {
    let a = rnd(0, tau),
      r = rnd(578, 1350),
      { x, z } = route(a, r),
      y = height(x, z)
    if (y < 1 || (x > 370 && r < 1040 && i % 8) || abs(sin(a * 6)) * r < 95) continue
    let h = rnd(14, 39)
    tree(x, y - 1, z, h, x < -390, i % 8 === 0 && r < 1100)
    if (i % 4 === 0) put('stone', '#536344', x + 5, y, z, 4, 5, 4, a)
    if (x < -390 && i % 8 === 0) put('shard', '!#cc66ff', x + 3, y + 3, z, 1.5, 6, 1.5, 0, 0.4)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12,
      r = i % 2 ? 1240 : 830,
      p = route(a, r),
      y = height(p.x, p.z)
    for (let j = -2; j < 3; j++) {
      let x = p.x + j * 10,
        z = p.z + 24,
        b = height(x, z)
      put('post', '#736958', x, b + 8, z, 3, 18, 3)
      block(x, z, b - 1, b + 17, 3)
      put('box', '#b59457', x, b + 17, z, 9, 2, 8)
    }
    if (i % 2) house(p.x, y, p.z, 10, 3, '#267474')
    else if (p.x > 370) {
      put('stone', '#695347', p.x, y + 22, p.z + 32, 11, 22, 10)
      put('stone', '#897561', p.x, y + 47, p.z + 32, 7, 9, 7)
    }
  }
  for (let i = 0; i < 7; i++) {
    let x = (i - 3) * 96 - 870,
      z = -1120 + sin(i) * 91,
      y = 495 + cos(i) * 42
    put('cone', '#746253', x, y - 41, z, 39, 82, 39, 0, PI)
    put('round', '#659540', x, y, z, 39, 4, 39)
    block(x, z, y - 8, y + 2, 39, true)
    house(x, y + 2, z, 8, 2)
    tree(x + 19, y, z, 32, false, true)
    cascade(x - 12, y + 2, z + 36, 4)
    if (i > 0) {
      let q = V(x - 96, 497 + cos(i - 1) * 42, -1120 + sin(i - 1) * 91)
      for (let j = 0; j < 34; j++) {
        const v = q.clone().lerp(V(x, y + 2, z), j / 34)
        put('post', bark, v.x, v.y - 0.6, v.z, 3, 1, 3)
        block(v.x, v.z, v.y - 1, v.y, 3, true)
      }
    }
  }
  for (let j = 0; j < 12; j++) {
    let p = route(((j + 0.23) * PI) / 6, 548),
      h = rnd(58, 126)
    for (let k = 0; k < 12; k++) {
      let a = (tau * k) / 12,
        x = p.x + cos(a) * 21,
        z = p.z + sin(a) * 21
      let l = h * (0.41 + 0.34 * (1 + sin(k * 2.35)) * 0.5)
      put('stone', '#6c6d50', x, l * 0.45, z, 13, l * 0.72, 12, a, 0.12)
      put('bush', '#577338', x, l * 1.04, z, 15, 7, 13, a)
    }
    put('stone', '#6c6450', p.x, 14, p.z, 33, h, 33)
    tree(p.x, 14 + h * 0.81, p.z, 17)
    cascade(p.x * 0.942, h * 0.81, p.z * 0.942, 4.2)
  }
}
// Local windblown gold motes and gliding swifts.
const motes = new T.BufferGeometry(),
  positions = new Float32Array(360 * 3)
for (let i = 0; i < positions.length; i++) positions[i] = rnd(-15, 15)
motes.setAttribute('position', new T.BufferAttribute(positions, 3))
const dust = new T.Points(
  motes,
  new T.PointsMaterial({
    color: '#fff49b',
    size: 0.18,
    map: soft,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
)
scene.add(dust)
const birds = Array.from({ length: 42 }, () => {
  const g = group(scene)
  for (let s of [-1, 1]) shape(g, 'shard', '#3e2a2a', s * 0.63, 0, 0, 0.88, 0.084, 0.29)
  return g
})
export function wind(t: number) {
  dust.position.copy(camera.position)
  dust.rotation.y = t * 0.053
  dust.position.y += sin(t * 0.57) * 2
  birds.forEach((g, i) => {
    let a = t * 0.098 + i * 0.85,
      r = 125 + sin(i * 31) * 26
    g.position.set(sin(a) * r, 169 + sin(i * 7) * 16 + cos(a * 3) * 4, cos(a) * r - 55)
    g.rotation.y = a + PI / 2
    g.children[0].rotation.z = 0.15 + 0.41 * sin(6 * t + i)
    g.children[1].rotation.z = -g.children[0].rotation.z
  })
}
