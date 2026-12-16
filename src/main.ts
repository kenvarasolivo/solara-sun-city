import {
  V,
  clamp,
  sin,
  scene,
  camera,
  renderer,
  time,
  cull,
  bake,
  settings,
  canvas,
  configure,
} from './core'
import { landscape, spawn, ground, height, region } from './land'
import { nature, wind } from './nature'
import { city, transit } from './city'
import { startSound, tone, sound } from './audio'
import { get, show, panel, soundIcon } from './ui'
import { camps, respawnRelics } from './camps'
import { grass, streetscape, traffic } from './details'
import { hud } from './hud'
import { village, active, echoes, foes } from './life'
import {
  player,
  human,
  energy,
  shade,
  state,
  view,
  p,
  keys,
  press,
  release,
  pose,
  tick,
  reset,
  photo,
  followCamera,
} from './game'
landscape()
city()
nature()
streetscape()
camps()
bake()
const photoReleased = new Set<string>()
let playing = false,
  hidden = false,
  guide = 0,
  photoSave = { yaw: 0, pitch: 0, fov: 55 },
  manual = false
function refresh() {
  get('hud').hidden = !playing || hidden || !!panel || view.photo
  get('menu').hidden = playing || !!panel
  if (get('hud').hidden) get('damage').style.opacity = '0'
}
function lock() {
  if (!document.pointerLockElement && !manual)
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {}
}
function enter() {
  if (!playing) {
    reset()
    view.pitch = 0.275
    view.yaw = 0.18
    player.rotation.y = -0.18
    guide = localStorage.visited ? 0 : 8
    localStorage.visited = '1'
    hidden = false
  }
  playing = true
  show()
  refresh()
  startSound()
  lock()
}
function pause() {
  if (!playing || panel) return
  show('pause')
  keys.clear()
  state.charge = state.power = state.jumpTime = 0
  refresh()
  document.exitPointerLock()
  sound(0, false, false, 0, 0)
}
function back() {
  if (panel === 'pause') enter()
  else {
    show(playing ? 'pause' : '')
    refresh()
  }
}
function photoMode() {
  if (view.photo) {
    Object.assign(view, { yaw: photoSave.yaw, pitch: photoSave.pitch, photo: false, snap: true })
    camera.fov = photoSave.fov
    camera.updateProjectionMatrix()
    player.visible = shade.visible = true
    for (const key of photoReleased) release(key)
    photoReleased.clear()
  } else {
    photoSave = { yaw: view.yaw, pitch: view.pitch, fov: camera.fov }
    view.photo = true
    photoReleased.clear()
    keys.clear()
    sound(0, false, false, 0, 0)
  }
  refresh()
}
document.addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest('button')?.dataset.id
  if (!id) return
  if (id === 'enter' || id === 'resume') enter()
  else if (id === 'back') back()
  else if (id === 'respawn') {
    reset()
    enter()
  } else if (id === 'home') {
    playing = false
    reset()
    show()
    document.exitPointerLock()
    refresh()
  } else if (id === 'sound') {
    settings.volume = settings.volume ? 0 : 0.55
    soundIcon()
    startSound()
    configure()
    tone(470, 660)
  } else if (id === 'full') {
    ;(document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => {})
  } else {
    show(id)
    refresh()
  }
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && !manual) pause()
})
addEventListener('blur', () => {
  if (!manual) pause()
})
addEventListener('keydown', (e) => {
  let k = e.code
  if (k === 'Escape' && !e.repeat) {
    if (panel) back()
    else pause()
    return
  }
  if (!playing || panel) return
  if (!['F5', 'F11', 'F12'].includes(k)) e.preventDefault()
  if (e.repeat) return
  keys.add(k)
  if (k === 'KeyP') {
    photoMode()
    return
  }
  if (k === 'KeyH') {
    guide = 0
    if (view.photo) {
      player.visible = !player.visible
      shade.visible = player.visible
    } else hidden = !hidden
    refresh()
    return
  }
  if (!view.photo) press(k)
})
addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (playing && !panel) {
    if (view.photo) photoReleased.add(e.code)
    else release(e.code)
  }
})
canvas.onmousedown = (e) => {
  if (playing && !panel && !view.photo) {
    lock()
    press('Mouse' + e.button)
  }
}
canvas.oncontextmenu = (e) => e.preventDefault()
addEventListener('mousemove', (e) => {
  if (!playing || panel || (!document.pointerLockElement && !e.buttons)) return
  view.yaw += e.movementX * 0.00235 * settings.sensitivity
  view.pitch = clamp(
    view.pitch + e.movementY * 0.00235 * settings.sensitivity * (settings.invert ? -1 : 1),
    -1.42,
    1.52,
  )
})
addEventListener(
  'wheel',
  (e) => {
    if (!playing || panel) return
    e.preventDefault()
    if (view.photo) {
      camera.fov = clamp(camera.fov + e.deltaY * 0.04, 18, 98)
      camera.updateProjectionMatrix()
    } else view.zoom = clamp(view.zoom + e.deltaY * 0.001, 0.51, 2.82)
  },
  { passive: false },
)
function simulate(dt: number) {
  if (panel) return
  if (!playing) {
    time.value += dt
    pose(time.value)
    let a = clamp((camera.aspect - 1.77) * 0.95, -0.8, 1.72)
    camera.position.copy(spawn).add(V(-3.36 - a, 2.76, 4.4))
    camera.rotation.set(-0.17, -0.31 + 0.007 * sin(time.value * 0.19), 0, 'YXZ')
    camera.fov = 54
    camera.updateProjectionMatrix()
  } else if (view.photo) photo(dt)
  else {
    let steps = Math.ceil(dt * 72)
    for (let i = 0; i < steps; i++) tick(dt / steps, i === steps - 1)
    followCamera(dt)
    guide -= dt
    get('guide').hidden = guide <= 0
    if (!hidden) hud()
    village(p, !!state.form || echoes.length > 0)
  }
  wind(time.value)
  traffic(time.value)
  transit(time.value)
}
function draw() {
  respawnRelics(camera.position)
  grass()
  cull()
  renderer.render(scene, camera)
}
let last = performance.now()
function render(t: number) {
  const dt = clamp((t - last) / 1000, 0.001, 0.1)
  last = t
  if (!manual) {
    simulate(dt)
    draw()
  }
  requestAnimationFrame(render)
}
if (import.meta.env.DEV) {
  manual = location.search.includes('test')
  Object.assign(window, {
    game: {
      p,
      keys,
      state,
      view,
      player,
      human,
      energy,
      echoes,
      active,
      foes,
      camera,
      settings,
      region,
      reset,
      press,
      release,
      ground,
      height,
      enter,
      draw,
      pose,
      simulate,
      photoMode,
      followCamera,
      step: (seconds: number) => {
        for (let i = 0; i < Math.round(seconds * 60); i++) simulate(1 / 60)
      },
      info: renderer.info.render,
    },
  })
}
simulate(0.016)
draw()
requestAnimationFrame(render)
