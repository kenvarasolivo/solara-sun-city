import * as T from 'three'
import {
  V,
  tau,
  PI,
  sin,
  cos,
  abs,
  min,
  max,
  rnd,
  pick,
  scene,
  time,
  put,
  line,
  shape,
  group,
} from './core'
import { height, river, block, R } from './land'
const ivory = '#ffe4b2',
  gold = '#ecaa43',
  wood = '#793f2a',
  teal = '#144457',
  stone = '#c28c57',
  light = '!#ffdf78'
export const route = (a: number, r: number, y = 0) => V(sin(a) * r, y, -cos(a) * r)
export const routes = [87, 155, 234, 312, 380, 445, 526]
export const stalls: T.Vector3[] = [],
  trains: T.Group[] = [],
  rotors: T.Group[] = []
const roofs = ['#c55328', '#ec9333', '#22766f', '#903423', '#294961', '#dc6936']
const roofG = new T.LatheGeometry(
  [
    [0, -0.18],
    [1, -0.18],
    [1, 0.02],
    [0.85, 0.06],
    [0.55, 0.38],
    [0.28, 0.84],
    [0.16, 1],
    [0, 1],
  ].map(([x, y]) => new T.Vector2(x, y)),
  12,
)
function deck(x: number, y: number, z: number, r: number, c = ivory) {
  put('round', c, x, y - 0.45, z, r, 0.9, r)
  block(x, z, y - 1, y, r, true)
}
export function house(
  x: number,
  y: number,
  z: number,
  r: number,
  floors: number,
  roof = pick(roofs),
  detail = true,
) {
  const top = y + floors * 3.65
  put('post', wood, x, y - 1, z, r, 2, r)
  for (let f = 0; f < floors; f++) {
    const b = y + f * 3.65
    put('post', pick([ivory, '#ffca85', '#e8a872', '#fbeaCC']), x, b + 1.6, z, r, 3.55, r)
    put('post', wood, x, b + 0.36, z, r * 1.04, 0.57, r * 1.04)
    put('post', teal, x, b + 2, z, r * 1.01, 1.38, r * 1.01)
    put('post', gold, x, b + 1.3, z, r * 1.028, 0.13, r * 1.028)
    if (detail)
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10,
          X = x + sin(a) * r,
          Z = z + cos(a) * r
        put('box', wood, X, b + 1.7, Z, 0.32, 3.45, 0.38, a, 0, 0, 'detail')
        if (j % 2 === 0)
          put(
            'box',
            j === 0 ? wood : light,
            X + 0.13 * sin(a),
            b + 1.8,
            Z + 0.13 * cos(a),
            j === 0 ? 1.8 : 0.2,
            j === 0 ? 3.5 : 1.04,
            0.28,
            a,
            0,
            0,
            'detail',
          )
      }
    if (detail)
      for (let s of [-1, 1]) {
        put('box', wood, x, b + 1.49, z + s * r, 0.18, 2.93, 1.08, 0, 0, 0, 'detail')
        put('orb', light, x + s * 1.42, b + 2.36, z + r * 0.99, 0.28, 0.44, 0.28, 0, 0, 0, 'detail')
      }
    put(roofG, roof, x, b + 3.46, z, r * 1.28, f === floors - 1 ? r * 0.53 : 1.48, r * 1.28)
    put('post', gold, x, b + 3.27, z, r * 1.29, 0.19, r * 1.29)
  }
  put('cone', gold, x, top + 0.51 * r, z, 0.61, 2, 0.61)
  block(x, z, y - 2, top + 0.08, r * 1.06)
  for (let i = 1; i <= 5; i++)
    block(x, z, top - 0.12, top + r * 0.092 * i, r * (0.79 - 0.112 * i), true)
}
function tower(x: number, z: number, r: number, h: number, type: number) {
  if (x > 15 && x < 65 && z < -92 && z > -245) h = min(h, 105)
  const base = height(x, z),
    color = pick([ivory, '#c67840', '#edf1db', '#e4ba80']),
    glass = pick([teal, '#286576', '#406e79', '#346761'])
  const n = type === 1 ? 10 : 6
  // A tapering shaft with recessed glass, projecting ribs and habitable sky gardens.
  for (let i = 0; i < 5; i++) {
    let y = base + (i * h) / 5,
      s = r * (1 - 0.09 * i + (type === 2 ? 0.1 * sin(i * 1.6) : 0))
    put('round', glass, x, y + h * 0.1, z, s, h / 5 + 0.1, s)
    block(x, z, y - 2, y + h / 5, s)
    const count = Math.ceil(h / 18)
    for (let j = 0; j < count; j++) {
      let Y = y + ((j + 0.1) * h) / (5 * count)
      put('post', j % 3 === 0 ? gold : color, x, Y, z, s * 1.05, 0.44, s * 1.05)
    }
    for (let j = 0; j < n; j++) {
      let a = (j * tau) / n + type * 0.32
      let w = s * (type === 0 ? 0.34 : 0.145)
      put('box', color, x + sin(a) * s, y + h * 0.1, z + cos(a) * s, w, h * 0.205, w * 0.6, a)
      put(
        'box',
        j % 2 ? gold : light,
        x + sin(a) * (s + w * 0.31),
        y + h * 0.1,
        z + cos(a) * (s + w * 0.31),
        w * 0.15,
        h * 0.2,
        0.2,
        a,
      )
    }
    if (type === 1 || i % 2 === 0) {
      let S = s * (i === 0 ? 1.48 : 1.25)
      put('round', color, x, y + 0.9, z, S, 2, S)
      put('round', gold, x, y + 2, z, S + 0.1, 0.44, S + 0.1)
      for (let j = 0; j < 18; j++) {
        let a = (j * tau) / 18
        put(
          'leaf',
          pick(['#567d34', '#91ac42', '#426a39']),
          x + sin(a) * S * 0.91,
          y + 2.6,
          z + cos(a) * S * 0.91,
          rnd(1, 3),
          rnd(0.7, 2.4),
          rnd(1, 3),
          a,
        )
      }
    }
  }
  for (let j = 0; j < n; j++) {
    let a = (j * tau) / n + type * 0.32
    let X = x + sin(a) * r,
      Z = z + cos(a) * r
    let end = V(x + sin(a) * r * 0.69, base + h * (type === 0 ? 0.81 : 0.47), z + cos(a) * r * 0.69)
    line(V(x + sin(a) * r * 1.41, base, z + cos(a) * r * 1.41), end, r * 0.165, color, 'cone')
    for (let j = 0; j < 4; j++) {
      put('shard', j % 2 ? gold : light, X, base + 6 + j * 3.1, Z, r * 0.12, 1.98, 0.61, a)
    }
  }
  const y = base + h
  for (let j = 1; j <= 6; j++)
    block(x, z, y - 0.1, y + r * j * (type === 2 ? 0.37 : 0.147), r * (0.73 - j * 0.086), true)
  deck(x, y + 0.8, z, r * 0.8)
  put('round', gold, x, y, z, r * 0.89, 0.84, r * 0.89)
  if (type === 0) {
    put('orb', gold, x, y + 0.8, z, r * 0.74, r * 0.89, r * 0.74)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      put(
        'cone',
        ivory,
        x + sin(a) * r * 0.69,
        y + r * 0.48,
        z + cos(a) * r * 0.69,
        r * 0.17,
        r * 1.32,
        r * 0.17,
      )
    }
  } else if (type === 1) put(roofG, gold, x, y + 1, z, r, r * 0.75, r)
  else {
    for (let j = 0; j < 3; j++)
      put(
        'cone',
        color,
        x + (j - 1) * r * 0.38,
        y + r * (j === 1 ? 1.2 : 0.67),
        z,
        r * 0.33,
        r * (j === 1 ? 2.45 : 1.52),
        r * 0.33,
      )
  }
  put('cone', gold, x, y + r * 1.25, z, 0.85, r * 2.7, 0.85)
  put('orb', light, x, y + r * 2.56, z, 0.84)
}
function stall(x: number, y: number, z: number, a: number) {
  const c = pick(roofs),
    p = V(x, y, z),
    pos = (u: number, v: number, h: number) =>
      p.clone().add(V(u * cos(a) + v * sin(a), h, v * cos(a) - u * sin(a)))
  stalls.push(p)
  const part = (
    u: number,
    v: number,
    h: number,
    w: number,
    l: number,
    d: number,
    col: string,
    rot = 0,
  ) => {
    let pt = pos(u, v, h)
    put('box', col, pt.x, pt.y, pt.z, w, l, d, a, 0, rot, 'detail')
  }
  part(0, 0, 0.52, 4, 1.04, 1.66, wood)
  part(0, 0, 1.08, 4.4, 0.15, 1.82, stone)
  for (let s of [-1, 1]) part(s * 1.93, 0, 1.61, 0.14, 3.22, 0.14, wood)
  for (let i = -3; i <= 3; i++) {
    part(i * 0.67, 0, 3, 0.674, 0.19, 3, i % 2 ? c : ivory, 0.23)
    part(i * 0.67, 1.42, 2.42, 0.674, 0.51, 0.1, i % 2 ? c : ivory)
    const pt = pos(i * 0.54, 0, 1.25)
    put(
      'stone',
      pick(['#fd6722', '#b1d127', gold]),
      pt.x,
      pt.y,
      pt.z,
      0.38,
      0.28,
      0.47,
      0,
      0,
      0,
      'detail',
    )
  }
}
function road(points: T.Vector3[], width: number, c: string, rail = false) {
  const verts: number[] = [],
    idx: number[] = [],
    uv: number[] = []
  let length = 0
  points.forEach((v, i) => {
    if (i) length += v.distanceTo(points[i - 1])
    const side = points[min(points.length - 1, i + 1)]
      .clone()
      .sub(points[max(0, i - 1)])
      .cross(V(0, 1, 0))
      .normalize()
      .multiplyScalar(width / 2)
    for (let s of [-1, 1]) {
      const p = v.clone().addScaledVector(side, s)
      verts.push(p.x, p.y, p.z)
      uv.push(s < 0 ? 0 : 1, length)
      if (i && rail) line(points[i - 1].clone().addScaledVector(side, s), p, 0.26, gold)
    }
    if (i) {
      let j = i * 2
      idx.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const paving = new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })
  if (!rail)
    paving.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec2 tile;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntile=uv;')
      shader.fragmentShader =
        'varying vec2 tile;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 float side=abs(tile.x-.5)*2.;
 vec2 f=vec2(tile.x*10.,tile.y*1.1);f.x+=.5*mod(floor(f.y),2.);
 float o=fract(86.21*sin(dot(floor(f),vec2(4.14,15.2))));
 vec2 lines=abs(fract(f)-.5);
 float gap=smoothstep(.467,.494,max(lines.x,lines.y));
 float fade=1.-smoothstep(.028,.12,fwidth(tile.x)+fwidth(tile.y));
 diffuseColor.rgb*=1.+fade*(o*.17-.08-gap*.23);
 if(side>.81)diffuseColor.rgb*=vec3(.58,.47,.42);
 if(abs(side-.8)<.015||abs(side-.94)<.018)diffuseColor.rgb=vec3(1.,.66,.25);
 `,
        )
    }
  let m = new T.Mesh(g, paving)
  m.receiveShadow = true
  scene.add(m)
}
function street(ps: T.Vector3[], width: number) {
  for (let p of ps) {
    const h = height(p.x, p.z)
    p.y = max(h, 5) + (width === 11 ? 0.23 : 0.17)
    if (h < 5) block(p.x, p.z, 4.5, 5.19, width * 0.53, true)
  }
  road(ps, width, '#d7ad79')
}
export function city() {
  for (let r of routes)
    street(
      Array.from({ length: 481 }, (_, i) => route((i * tau) / 480, r)),
      r === 312 ? 13 : 8,
    )
  for (let j = 0; j < 12; j++)
    street(
      Array.from({ length: 183 }, (_, i) => route((j * PI) / 6, 32 + i * 3)),
      11,
    )
  for (let [r, n] of [
    [120, 12],
    [198, 24],
    [290, 72],
    [337, 84],
    [364, 96],
    [405, 84],
    [480, 36],
  ]) {
    for (let i = 0; i < n; i++) {
      let a = ((i + 0.5) * tau) / n,
        p = route(a, r + rnd(-3, 3)),
        { x, z } = p,
        y = height(x, z)
      if (river(x, z) < (r < 250 ? 24 : 15) || abs(sin(a * 6)) * r < 73) continue
      if (r < 250) {
        // Break the inner skyline with open parks and paired monuments.
        if (i % 5 === 3 || (abs(x) < 26 && z < 0)) continue
        tower(
          x,
          z,
          rnd(9.7, 15),
          r === 120 ? rnd(56, 116) : i % 4 === 0 ? rnd(167, 212) : rnd(78, 157),
          i % 3,
        )
      } else house(x, y, z, rnd(4.4, 7.4), pick([1, 2, 2, 3, 4]), pick(roofs), r < 400)
    }
  }
  for (const [x, z, r, h, k] of [
    [-176, -255, 19, 183, 0],
    [-124, -347, 15, 113, 2],
    [-82, -302, 19, 148, 1],
    [-38, -392, 13, 91, 0],
    [4, -347, 17, 173, 2],
    [49, -304, 12, 111, 1],
    [142, -308, 16, 134, 0],
    [187, -364, 14, 169, 1],
    [193, -264, 21, 202, 2],
    [226, -236, 14, 109, 0],
    [256, -183, 22, 157, 1],
  ])
    tower(x, z, r, h, k)
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6
    for (let i = 0; i < 6; i++)
      for (let s of [-1, 1]) {
        let b = a + s * 0.028,
          { x, z } = route(b, 284 + i * 7)
        if (river(x, z) > 9) stall(x, height(x, z), z, b - (s * PI) / 2)
      }
    for (let r of [74, 146, 304, 378, 525]) {
      let p = route(a + 0.046, r),
        y = height(p.x, p.z)
      put('post', wood, p.x, y + 3, p.z, 0.16, 6, 0.16)
      put('orb', light, p.x, y + 5.9, p.z, 0.61, 0.92, 0.61)
      put('box', pick(roofs), p.x, y + 3.8, p.z, 1.3, 3, 0.13, -a)
    }
  }
  for (let i = 0; i < 180; i++) {
    let a = (i * tau) / 180,
      { x, z } = route(a, R)
    if (i % 15 && river(x, z) > 2) {
      put('box', '#b98b59', x, 25, z, 20.2, 25, 9, -a)
      put('box', gold, x, 37, z, 20.3, 1.1, 10, -a)
      for (let j = -1; j < 2; j++) block(x + j * 6 * cos(a), z + j * 6 * sin(a), 12, 37.55, 5)
    } else {
      put('box', gold, x, 39, z, 23, 2, 11, -a)
      block(x, z, 38, 40, 9, true)
    }
    if (i % 15 === 1 || i % 15 === 14 || i % 15 === 7) {
      put('post', ivory, x, 34, z, 8, 45, 8)
      block(x, z, 9, 57, 8)
      put(roofG, teal, x, 57, z, 10, 9, 10)
      put('orb', light, x, 66, z, 1.6)
    }
  }
  for (let r of [170, 362]) {
    let y = r === 170 ? 61 : 31
    road(
      Array.from({ length: 181 }, (_, i) => route((i * tau) / 180, r, y)),
      4,
      teal,
      true,
    )
    for (let i = 0; i < 36; i++) {
      const { x, z } = route(((i + 0.5) * tau) / 36, r)
      put('post', ivory, x, y * 0.5, z, 1.1, y, 1.1)
      put('post', gold, x, y - 1, z, 2.5, 2, 2.5)
    }
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) {
        let t = group(scene)
        t.userData = { r, y: y + 2, a: (j * PI) / 2 + (k * 14) / r }
        trains.push(t)
        shape(t, 'orb', ivory, 0, 0, 0, 7, 1.85, 2)
        shape(t, 'orb', teal, 0, 0.1, 0, 7.04, 1.35, 2.07)
        shape(t, 'box', light, 0, -0.8, 0, 11, 0.16, 3.85)
      }
  }
  // Terraced beds, sun collectors and wind pumps.
  for (let i = 0; i < 96; i++) {
    let a = ((i + 0.5) * tau) / 96
    for (let r of [426, 469, 508]) {
      let { x, z } = route(a, r),
        y = height(x, z)
      if (river(x, z) < 23) continue
      let c = pick(['#cad843', '#7fbc37', '#e8a440', '#629946'])
      put('box', '#56482e', x, y - 0.45, z, 25, 1, 21, -a)
      for (let j = -4; j <= 4; j++) {
        let p = route(a, r + j * 2.3)
        put('box', c, p.x, y + 0.32, p.z, 24, 0.75, 1.65, -a)
      }
      if (i % 9 === 1) {
        put('post', ivory, x, y + 7, z, 0.48, 14, 0.48)
        let g = group(scene, x, y + 14, z)
        rotors.push(g)
        for (let j = 0; j < 3; j++) {
          let b = group(g)
          b.rotation.z = (j * tau) / 3
          shape(b, 'cone', ivory, 0, 3.3, 0, 0.62, 6.6, 0.38)
        }
      } else if (i % 3 === 1) put('box', teal, x, y + 2, z, 7, 0.38, 4, -a, 0, 0.3)
    }
  }
  for (let i = 0; i < 10; i++) {
    const { x, z } = route((i * tau) / 10, 54)
    deck(x, 15.7, z, 9)
    put('post', '#41c6ba', x, 15.86, z, 7.7, 0.36, 7.7)
    put('cone', gold, x, 20, z, 2, 9, 2)
    put('shard', light, x, 25, z, 1.6, 3, 1.6)
  }
}
export const barrier = shape(
  scene,
  new T.CylinderGeometry(R, R, 420, 192, 1, true),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { t: time, pulse: { value: -10 } },
    vertexShader:
      'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform float t,pulse;void main(){float d=distance(w,cameraPosition);float k=sin(w.y*.38+t+sin(w.x*.25+w.z*.21+t));float a=(.068+.11*pow(abs(k),15.)+.38*exp(-abs(d-(t-pulse)*68.)*.12))*(1.-smoothstep(20.,134.,d));gl_FragColor=vec4(.42,1.,.92,a);}`,
  }),
  0,
  200,
  0,
)
export function transit(t: number) {
  for (let m of trains) {
    const { r, y, a } = m.userData,
      b = a + t * (r === 170 ? 0.113 : -0.077)
    m.position.copy(route(b, r, y))
    m.rotation.y = -b
  }
  rotors.forEach((m) => (m.rotation.z = t * 1.4))
}
