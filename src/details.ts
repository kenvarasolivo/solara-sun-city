import * as T from 'three'
import {
  V,
  C,
  tau,
  PI,
  sin,
  cos,
  hypot,
  abs,
  floor,
  rnd,
  pick,
  scene,
  time,
  put,
  line,
  shape,
  group,
  camera,
  settings,
} from './core'
import { height } from './land'
import { route, routes } from './city'
// Scatter a repeatable understory around the camera. Each tile reuses its instance buffer.
const blade = new T.BufferGeometry()
blade.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      -0.13, 0, 0, 0.13, 0, 0, 0.45, 1, 0.05, -0.13, 0, 0.04, 0.13, 0, 0.04, -0.36, 0.74, -0.08, 0, 0,
      -0.13, 0, 0, 0.13, -0.11, 0.61, 0.54,
    ],
    3,
  ),
)
blade.setAttribute(
  'color',
  new T.Float32BufferAttribute(
    Array.from({ length: 9 }, (_, i) => (i % 3 === 2 ? [1, 1, 0.82] : [0.16, 0.33, 0.31])).flat(),
    3,
  ),
)
blade.computeVertexNormals()
const grassMat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
grassMat.onBeforeCompile = (s) => {
  s.uniforms.t = time
  s.vertexShader =
    'uniform float t;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
#include <begin_vertex>
transformed.x+=position.y*.22*sin(t*2.7+.3*instanceMatrix[3].x+.6*instanceMatrix[3].z);
transformed.y*=1.-smoothstep(27.,55.,distance(cameraPosition,instanceMatrix[3].xyz));`,
    )
}
const cells = new Map<string, T.InstancedMesh>(),
  pool: T.InstancedMesh[] = []
let last = '',
  quality = 0
function populate(i: number, j: number) {
  const mesh = pool.pop() || new T.InstancedMesh(blade, grassMat, 1380)
  let seed = (i * 37171 + j * 1999) | 0
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const dummy = new T.Object3D()
  let n = 0
  for (let k = 0; k < 1380 * settings.density; k++) {
    let x = (i + rand()) * 18,
      z = (j + rand()) * 18,
      y = height(x, z),
      r = hypot(x, z)
    if (
      y < 0.1 ||
      r < 100 ||
      (r < 560 && (abs(sin(Math.atan2(x, -z) * 6)) * r < 36 || routes.some((q) => abs(q - r) < 5)))
    )
      continue
    const h = (0.26 + rand() * 0.41) * (r > 560 ? 1.43 : 1)
    dummy.position.set(x, y - 0.04, z)
    dummy.scale.set(h, h, h)
    dummy.rotation.y = tau * rand()
    dummy.updateMatrix()
    mesh.setMatrixAt(n, dummy.matrix)
    let col =
      r > 560 && x < -390
        ? C('#a46fc2')
        : rand() < 0.044
          ? C(rand() < 0.6 ? '#ffb138' : '#fff79d')
          : C('#5c9b3b').lerp(C('#cccc46'), rand())
    mesh.setColorAt(n++, col)
  }
  mesh.count = n
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.frustumCulled = false
  scene.add(mesh)
  cells.set(i + ',' + j, mesh)
}
export function grass() {
  let i = floor(camera.position.x / 18),
    j = floor(camera.position.z / 18),
    active = camera.position.y - height(camera.position.x, camera.position.z) < 50
  let key = active ? i + ',' + j : '-'
  if (last === key && quality === settings.density) return
  last = key
  for (const [k, g] of cells) {
    let [x, z] = k.split(',').map(Number)
    if (abs(i - x) > 2 || abs(j - z) > 2 || !active || quality !== settings.density) {
      g.removeFromParent()
      pool.push(g)
      cells.delete(k)
    }
  }
  quality = settings.density
  if (active)
    for (let x = i - 2; x <= i + 2; x++)
      for (let z = j - 2; z <= j + 2; z++) if (!cells.has(x + ',' + z)) populate(x, z)
}
export function streetscape() {
  // Lanterns hang from braided cables over the market avenues.
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6
    for (let d of [285, 307, 323, 353, 377]) {
      const base = route(a, d),
        y = height(base.x, base.z)
      if (y < 4) continue
      let previous
      for (let i = -6; i <= 6; i++) {
        let p = base.clone().add(V(cos(a) * i, y + 5.4 + i * i * 0.028, sin(a) * i))
        if (previous) line(previous, p, 0.041, '#543528', 'post', 'detail')
        previous = p
        if (abs(i) === 6) {
          put('post', '#703e2d', p.x, p.y - 3.1, p.z, 0.12, 6.6, 0.12, 0, 0, 0, 'detail')
          put('cone', '#d78f36', p.x, p.y + 0.5, p.z, 0.32, 0.94, 0.32, 0, 0, 0, 'detail')
        } else if (i % 2 === 0) {
          put('post', '#382b31', p.x, p.y - 0.48, p.z, 0.23, 0.79, 0.23, 0, 0, 0, 'detail')
          put(
            'post',
            i % 4 ? '!#ff9249' : '!#ffe280',
            p.x,
            p.y - 0.53,
            p.z,
            0.31,
            0.52,
            0.31,
            0,
            0,
            0,
            'detail',
          )
        } else
          put(
            'box',
            pick(['#da4624', '#126468', '#ffb43e']),
            p.x,
            p.y - 0.53,
            p.z,
            0.68,
            1.05,
            0.05,
            -a,
            0,
            0.15,
            'detail',
          )
      }
    }
  }
  for (let i = 0; i < 2000; i++) {
    let a = rnd(0, tau),
      r = rnd(570, 1200),
      p = route(a, r),
      y = height(p.x, p.z)
    if (y < 2 || p.x > 350) continue
    for (let j = 0; j < 6; j++) {
      let b = j * 2.4,
        h = rnd(1, 3)
      put(
        'shard',
        pick(['#3f8241', '#89b33b', '#146a49']),
        p.x + sin(b) * h * 0.41,
        y + h * 0.54,
        p.z + cos(b) * h * 0.41,
        h * 0.32,
        h,
        h * 0.085,
        b,
        0,
        0.64,
        'detail',
      )
    }
  }
  // Small air ferries travel independently of the higher trains.
}
const pods = Array.from({ length: 24 }, () => {
  const g = group(scene)
  shape(g, 'orb', '#df9a43', 0, 0, 0, 2.52, 0.98, 1.37)
  shape(g, 'orb', '#153641', 0, 0.46, 0, 1.79, 0.93, 1.11)
  shape(g, 'ring', '!#81fff4', 0, -0.5, 0, 2.12, 1.41, 1).rotation.x = PI / 2
  return g
})
export function traffic(t: number) {
  pods.forEach((g, i) => {
    let a = i * 1.72 + t * (i % 2 ? 0.052 : -0.065)
    g.position.copy(route(a, i % 2 ? 312 : 445, 18 + sin(i + t) * 1.3))
    g.rotation.y = -a
  })
}
