import { PI, cos, sin, tau, V, camera, settings, clamp } from './core'
import { region, height } from './land'
import { get } from './ui'
import { state as s, p, view } from './game'
import { active, kinds, echoes, alive } from './life'
const ctx = (get('map') as HTMLCanvasElement).getContext('2d')!
const chart = document.createElement('canvas')
chart.width = chart.height = 640
const map = chart.getContext('2d')!
map.fillStyle = '#153038'
map.fillRect(0, 0, 640, 640)
for (let i = 0; i < 640; i += 2)
  for (let j = 0; j < 640; j += 2) {
    let x = (i - 320) * 5.5,
      z = (j - 320) * 5.5,
      r = Math.hypot(x, z)
    map.fillStyle =
      height(x, z) <= 0
        ? '#40a7af'
        : r < 560
          ? '#566451'
          : x < -390
            ? '#3b2b52'
            : r > 1100
              ? '#575551'
              : '#1c483f'
    map.fillRect(i, j, 2, 2)
  }
for (let r of [87, 155, 234, 312, 380, 445, 526, 560]) {
  map.beginPath()
  map.arc(320, 320, r / 5.5, 0, tau)
  map.strokeStyle = r === 560 ? '#fff5b4' : '#d7c386'
  map.stroke()
}
for (let i = 0; i < 12; i++) {
  map.beginPath()
  map.moveTo(320, 320)
  map.lineTo(320 + sin((i * PI) / 6) * 101, 320 + cos((i * PI) / 6) * 101)
  map.stroke()
}
export function hud() {
  get('region').textContent = region(p)
  get('hp').style.width = s.hp + '%'
  get('sol').style.width = s.sol + '%'
  get('status').textContent =
    s.form === 1
      ? 'Astral Sovereign · ' +
        (settings.unlimited ? '∞' : Math.ceil((s.sol * settings.duration) / 82) + 's')
      : s.form === 2
        ? 'Amaru · Mounted'
        : echoes.length
          ? 'Echo Legion · ' + echoes.filter((c) => c.hp > 0).length + ' [2] Dismiss'
          : ''
  get('damage').style.opacity = String(s.damage)
  get('hint').textContent =
    s.jumpTime > 0.17
      ? 'Sun leap · ' + Math.floor(clamp((s.jumpTime - 0.17) / 0.94) * 100) + '%'
      : s.charge
        ? (s.charge === 1
            ? 'Solar Vortex'
            : s.charge === 6
              ? 'Eclipse'
              : s.form === 2
                ? 'Solar blast'
                : 'Sunlance') +
          ' · ' +
          Math.floor(s.power * 100) +
          '%'
        : s.climb
          ? 'Climbing'
          : s.glide
            ? 'Gliding'
            : s.veil
              ? region(p)
              : s.death
                ? 'Returning to the Heartroot'
                : ''
  get('reticle').hidden = !(s.charge || s.lock)
  for (const i of '12345QE') {
    const el = get('a' + i),
      cd = i === '2' && echoes.length ? 0 : s.cool[i] || 0
    el.style.opacity = !settings.free && cd > 0 ? '.48' : '1'
    el.querySelector('b')!.textContent =
      cd && !settings.free ? cd.toFixed(1) : i === '3' ? '3 ×' + s.stacks : i
  }
  camera.updateMatrixWorld()
  let labels = ''
  ctx.fillStyle = '#132437'
  ctx.fillRect(0, 0, 240, 240)
  ctx.drawImage(chart, 320 + (p.x - 275) / 5.5, 320 + (p.z - 275) / 5.5, 100, 100, 0, 0, 240, 240)
  for (let e of active)
    if (alive(e)) {
      ctx.fillStyle = e.type === 5 ? '#ffee9d' : '#ff6551'
      ctx.beginPath()
      ctx.arc(120 + (e.p.x - p.x) * 0.436, 120 + (e.p.z - p.z) * 0.436, 4, 0, tau)
      ctx.fill()
      if (p.distanceTo(e.p) > 43 + e.scale * 2) continue
      let pt = e.p
        .clone()
        .add(V(0, 2.44 * e.scale, 0))
        .project(camera)
      if (pt.z < 1 && pt.z > 0 && Math.abs(pt.x) < 1 && Math.abs(pt.y) < 1)
        labels +=
          '<span style="left:' +
          (pt.x + 1) * 50 +
          '%;top:' +
          (1 - pt.y) * 50 +
          '%">' +
          (e === s.lock ? '◇ ' : '') +
          kinds[e.type] +
          ' · ' +
          Math.ceil(e.hp) +
          '</span>'
    }
  ctx.save()
  ctx.translate(120, 120)
  ctx.rotate(view.yaw)
  ctx.beginPath()
  ctx.moveTo(0, -17)
  ctx.lineTo(10, 11)
  ctx.lineTo(0, 6)
  ctx.lineTo(-10, 11)
  ctx.closePath()
  ctx.fillStyle = '#fff5bd'
  ctx.fill()
  ctx.restore()
  get('enemy').innerHTML = labels
}
