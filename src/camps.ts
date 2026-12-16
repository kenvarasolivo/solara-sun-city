import * as T from 'three'
import { tau, scene, time, put, group, shape } from './core'
import { height } from './land'
import { route } from './city'
import { burst, red } from './effects'
const relics: { g: T.Group; restore: number }[] = []
export function camps() {
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    for (let r of [634, 1070]) {
      let q = route(a, r + 12)
      q.y = height(q.x, q.z)
      if (q.y < 0) continue
      for (let j = 0; j < 3; j++) {
        let b = a + (j * tau) / 3,
          h = route(b, 11).add(q)
        h.y = height(h.x, h.z)
        if (h.y < 0) continue
        put('roof', '#532344', h.x, h.y + 1.6, h.z, 3.8, 3.6, 3.8, b)
        put('post', '#cf614a', h.x, h.y + 2.9, h.z, 1.96, 0.21, 1.96, b)
        put('cone', '#522731', h.x, h.y + 4, h.z, 0.16, 4.2, 0.16)
        put('box', '#c73747', h.x + 0.81, h.y + 5, h.z, 1.76, 0.86, 0.06)
      }
      const g = group(scene, q.x, q.y, q.z)
      shape(g, 'post', '#422542', 0, 0.54, 0, 1.8, 1.24, 1.8)
      for (let j of [-1, 0, 1])
        shape(g, 'shard', red, j * 0.88, 1.88, 0, 0.54, j ? 1.52 : 2.33, 0.54).rotation.z = j * -0.36
      relics.push({ g, restore: 0 })
    }
  }
}
export function breakRelics(p: T.Vector3, r: number) {
  for (const prop of relics)
    if (!prop.restore && prop.g.position.distanceTo(p) < r + 1.8) {
      prop.restore = time.value + 34
      prop.g.visible = false
      burst(prop.g.position, 6, red, 25)
    }
}
export function respawnRelics(p: T.Vector3) {
  for (const prop of relics) {
    if (prop.restore < time.value) prop.restore = 0
    prop.g.visible = !prop.restore && p.distanceToSquared(prop.g.position) < 49000
  }
}
