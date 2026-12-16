import { settings, clamp, sin } from './core'
let ctx: AudioContext,
  output: GainNode,
  wind: GainNode,
  track: GainNode,
  drone: OscillatorNode,
  buzz: GainNode
let beat = 0,
  timer = 0
export function startSound() {
  if (!ctx) {
    ctx = new AudioContext()
    output = ctx.createGain()
    output.connect(ctx.destination)
    track = ctx.createGain()
    track.connect(output)
    wind = ctx.createGain()
    wind.gain.value = 0.01
    wind.connect(output)
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
      data = buf.getChannelData(0)
    for (let i = 1; i < data.length; i++) data[i] = data[i - 1] * 0.969 + (Math.random() - 0.5) * 0.11
    const n = ctx.createBufferSource()
    n.buffer = buf
    n.loop = true
    n.connect(wind)
    n.start()
    drone = ctx.createOscillator()
    buzz = ctx.createGain()
    buzz.gain.value = 0
    drone.connect(buzz)
    buzz.connect(output)
    drone.start()
  }
  output.gain.value = settings.volume
  ctx.resume().catch(() => {})
}
export function tone(
  f: number,
  end: number,
  d = 0.34,
  v = 0.19,
  type: OscillatorType = 'sine',
  pan = 0,
  music = false,
) {
  if (!ctx) return
  const t = ctx.currentTime,
    o = ctx.createOscillator(),
    g = ctx.createGain(),
    p = ctx.createStereoPanner()
  p.pan.value = clamp(pan, -1, 1)
  o.type = type
  o.frequency.value = f
  o.frequency.exponentialRampToValueAtTime(end, t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(v, t + Math.min(0.046, d * 0.17))
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g)
  g.connect(p)
  p.connect(music ? track : output)
  o.start()
  o.stop(t + d)
}
export function sound(
  dt: number,
  wild: boolean,
  fight: boolean,
  speed: number,
  charge: number,
  altitude = 0,
  bank = 100,
) {
  if (!ctx) return
  let now = ctx.currentTime
  output.gain.setTargetAtTime(settings.volume, now, 0.08)
  track.gain.setTargetAtTime(settings.music, now, 0.5)
  wind.gain.setTargetAtTime(
    0.028 +
      speed * 0.004 +
      (wild ? 0.047 : 0) +
      clamp(altitude / 300) * 0.12 +
      clamp((26 - bank - altitude) / 26) * 0.28,
    now,
    0.27,
  )
  drone.frequency.setTargetAtTime(165 + charge * 308, now, 0.1)
  buzz.gain.setTargetAtTime(charge ? 0.08 : 0, now, 0.08)
  if ((timer -= dt) > 0) return
  timer = fight ? 0.32 : wild ? 0.79 : 1.04
  let f = (wild ? 130.81 : 164.81) * [1, 1.5, 2, 2.25, 1.5, 1.25, 2, 3, 2.5, 2, 1.5, 1.25][beat % 12]
  if (beat % 4 === 0) tone(f / 2, f / 2, 5, 0.18, 'sine', 0, true)
  tone(f, f * 1.001, 2.3, 0.12, 'triangle', sin(beat) * 0.6, true)
  tone(f * 2, f * 2, 3, 0.06, 'sine', 0, true)
  if (!wild && beat % 8 === 0) {
    for (let i = 0; i < 4; i++)
      tone(659 * (1 + i), 658 * (1 + i), 3.7 - i * 0.59, 0.043 / (i + 1), 'sine', -0.4)
  }
  if (fight) tone(118, 34, 0.28, 0.34, 'triangle', 0, true)
  else if (beat % 7 === 1) tone(wild ? 970 : 1650, 2420, 0.22, 0.036, 'sine', sin(beat))
  beat++
}
