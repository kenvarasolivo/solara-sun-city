import '@fontsource/cinzel/latin-500.css'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/outfit/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './style.css'
import { settings, configure } from './core'
const paths: Record<string, string> = {
  play: 'M3 12l9-10 9 10-9 10zM8 12l4-5 4 5-4 5zM1 12h6m10 0h6',
  controls: 'M8 5h8q4 0 5 5l1 7q-1 5-6-1H8q-5 6-6 1l1-7q1-5 5-5zM6 11h5M8.5 8.5v5M15 12h.2M18 10h.2',
  settings:
    'M9 4l1-2h4l1 2 2 1 3-.1 2 4-2 2v2l2 2-2 4-3-.1-2 1-1 2h-4l-1-2-2-1-3 .1-2-4 2-2v-2L2 9l2-4 3 .1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  '1': 'M5 7C15-4 27 13 16 19S-3 10 8 7s12 11 4 9-2-8 1-5',
  '2': 'M12 2l4 4-4 5-4-5zM3 21l2-7 7-1 7 1 2 7M3 6l3 3-3 3m18-6-3 3 3 3',
  '3': 'M15 1L4 14h7l-2 9 11-14h-7z',
  '4': 'M2 19h20M6 5l6 10 6-10M12 2v9M2 13l4 3m16-3-4 3',
  '5': 'M2 22L20 4M12 5l10-3-3 10M5 10l9 9',
  Q: 'M2 5l6 6 4-9 4 9 6-6-4 13H6zM8 21h8',
  E: 'M3 2l6 5h6l6-5-2 10 2 4-9 6-9-6 2-4zM7 12l3 2m4 0 3-2',
}
export const icon = (k: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`
const sigil = `<svg viewBox="-110 -45 220 90" fill="none" stroke="currentColor"><circle r="19"/><circle r="15"/><path fill="currentColor" d="M0-12L4-4 11 0 4 4 0 12 -4 4 -11 0 -4-4Z"/>${Array.from({ length: 32 }, (_, i) => `<path fill="currentColor" stroke="none" transform="rotate(${i * 11.25})" d="M-1.6 -21 L0 -${i % 4 ? (i % 2 ? 26 : 33) : 44}L1.6 -21Z"/>`).join('')}<path d="M-105 0h61M44 0h61M-55-3l3 3-3 3-3-3zM55-3l3 3-3 3-3-3z"/></svg>`
export const get = (id: string) => document.getElementById(id)!
export const controls = [
  ['WASD · Shift', 'Move · Sprint'],
  ['Mouse · Wheel', 'Look · Zoom'],
  ['Space', 'Jump up to three times'],
  ['Hold Space', 'Release for super jump'],
  ['Ctrl · C', 'Slide or dive · Dodge'],
  ['V · Hold G', 'Climb · Glide'],
  ['LMB · RMB', 'Combo · Heavy strike'],
  ['F · MMB', 'Guard / parry · Lock on'],
  ['Hold 1', 'Solar Vortex'],
  ['2', 'Summon / dismiss clones'],
  ['3 · 4', 'Thunderstep · Skyfall Palm'],
  ['Hold 5', 'Sunlance'],
  ['Q · E', 'Sovereign · Amaru'],
  ['R · T', 'Special · Dismiss summons'],
  ['P · H · Esc', 'Photo · HUD · Pause'],
  ['Photo mode', 'WASD · Space/Ctrl · Wheel · H'],
]
const btn = (id: string, label: string, k = '', prime = false) =>
  `<button data-id="${id}" class="${prime ? 'primary' : ''}">${k ? icon(k) : ''}<span>${label}</span></button>`
get('ui').innerHTML = `
<div id="menu"><main><div class="sigil">${sigil}</div><h1>SOLARA</h1><h2>Village of the Sun</h2><p>A sanctuary within. A wilderness beyond.</p>
<nav>${btn('enter', 'Enter World', 'play', true)}${btn('controls', 'Controls', 'controls')}${btn('options', 'Settings', 'settings')}</nav></main>
<footer><button data-id="sound" id="sound" aria-label="Toggle sound"></button><button data-id="full" aria-label="Fullscreen">${icon('full')}</button></footer></div>
<div id="hud" hidden><section><strong id="region"></strong><div class="bar"><i id="hp"></i></div><div class="bar"><i id="sol"></i></div><div id="status"></div></section>
<canvas id="map" width="240" height="240"></canvas><div id="enemy"></div><div id="reticle">+</div><div id="skills">${['1', '2', '3', '4', '5', 'Q', 'E'].map((k) => `<div id="a${k}">${icon(k)}<b>${k}</b></div>`).join('')}</div>
<div id="hint"></div><div id="guide" hidden>WASD &nbsp; Move　 ·　 Space &nbsp; Jump　 ·　 Hold G &nbsp; Glide　 ·　 Esc &nbsp; Menu　 ·　 H &nbsp; Hide</div></div><div id="damage"></div>
<div id="modal" hidden></div>`
export function soundIcon() {
  get('sound').innerHTML = icon(settings.volume ? 'sound' : 'mute')
}
soundIcon()
const sliders: Record<string, [string, number?, number?, number?]> = {
  sensitivity: ['Mouse sensitivity', 0.25, 2.5, 0.05],
  invert: ['Invert vertical look'],
  shake: ['Camera shake'],
  volume: ['Master volume', 0, 1, 0.05],
  music: ['Music volume', 0, 1, 0.05],
  quality: ['Graphics quality', 0, 2, 1],
  resolution: ['Resolution scale', 0.5, 1.25, 0.05],
  shadow: ['Shadow quality', 0, 2, 1],
  density: ['Vegetation density', 0.25, 1, 0.05],
  distance: ['Render distance', 900, 4000, 100],
  bloom: ['Sun bloom'],
  unlimited: ['Unlimited SOL'],
  free: ['Disable cooldowns'],
  invincible: ['Invincibility'],
  enemies: ['Enemy density', 0.25, 2, 0.25],
  crowd: ['Civilian density', 0.25, 2, 0.25],
  duration: ['Sovereign duration (s)', 20, 300, 10],
  speed: ['Movement speed', 0.5, 2, 0.1],
  jump: ['Jump strength', 0.7, 2, 0.1],
  clones: ['Echo count', 4, 10, 1],
}
export let panel = ''
export function show(name = '') {
  panel = name
  let el = get('modal')
  el.hidden = !name
  if (!name) return
  let opts = Object.entries(sliders).slice(
    name === 'sandbox' ? 11 : 0,
    name === 'sandbox' ? undefined : 11,
  )
  el.innerHTML =
    `<article><h3>${({ pause: 'Paused', controls: 'Controls', options: 'Settings', sandbox: 'Sandbox' } as Record<string, string>)[name]}</h3>` +
    (name === 'pause'
      ? `<nav>${btn('resume', 'Resume', 'play', true)}${btn('controls', 'Controls', 'controls')}${btn('options', 'Settings', 'settings')}${btn('sandbox', 'Sandbox')}${btn('respawn', 'Return to shrine')}${btn('home', 'Main menu')}</nav>`
      : (name === 'controls'
          ? `<div class="keys">${controls.map(([k, l]) => `<label><em>${k}</em>${l}</label>`).join('')}</div>`
          : opts
              .map(([k, [label, lo, hi, step]]) => {
                const val = settings[k as keyof typeof settings]
                return `<label>${label}<input data-setting="${k}" type="${step ? 'range' : 'checkbox'}" ${step ? `value="${val}" min="${lo}" max="${hi}" step="${step}"` : val ? 'checked' : ''}><output>${step ? val : ''}</output></label>`
              })
              .join('')) + btn('back', 'Back')) +
    '</article>'
  el.querySelectorAll('input').forEach(
    (input) =>
      (input.oninput = () => {
        let k = input.dataset.setting!,
          v = input.type === 'checkbox' ? input.checked : +input.value
        Object.assign(settings, { [k]: v })
        if (typeof v === 'number') input.nextElementSibling!.textContent = String(v)
        soundIcon()
        configure()
      }),
  )
}
