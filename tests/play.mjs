import { open } from './browser.mjs'
import assert from 'node:assert/strict'
const { page, browser } = await open(960, 540)
try {
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  await page.click('[data-id=enter]')
  await page.keyboard.down('w')
  await page.evaluate(() => game.step(0.24))
  await page.keyboard.up('w')
  const checks = await page.evaluate(() => {
    const {
      state: s,
      view,
      reset,
      p,
      press,
      keys,
      release,
      step,
      active,
      foes,
      echoes,
      settings,
      ground,
      height,
      energy,
      human,
      photoMode,
      player,
    } = game
    const results = []
    const check = (name, b) => results.push([name, !!b, [p.x, p.y, p.z].map(Math.round)])
    const tap = (k) => {
      press(k)
      release(k)
    }
    const place = (x, z) => {
      reset(x, Math.max(0, height(x, z)), z)
      step(0.05)
    }
    check('walk', p.z < -84.5)
    reset()
    tap('Space')
    step(0.23)
    tap('Space')
    step(0.23)
    tap('Space')
    step(0.16)
    check('triple jump', p.y > 169 && s.jumps === 3)
    reset()
    press('Space')
    step(1.23)
    release('Space')
    step(1.7)
    check('charged leap', p.y > 211 && p.y < 237)
    keys.add('KeyG')
    keys.add('KeyW')
    step(3)
    check('glide', s.glide && p.z < -140 && p.y > 185)
    keys.clear()
    press('Digit4')
    step(3)
    check('skyfall and landing', s.grounded && !s.slam && s.hp === 100)
    reset()
    press('Digit1')
    step(0.62)
    check(
      'vortex follows hand',
      energy.root.visible &&
        energy.root.position.distanceTo(human.hands[1].getWorldPosition(p.clone())) < 0.001,
    )
    release('Digit1')
    step(0.48)
    check('vortex dash', p.z < -94)
    reset()
    press('Digit3')
    step(0.3)
    check('thunderstep', p.z < -102 && s.stacks === 2)
    place(0, -547)
    keys.add('KeyW')
    keys.add('ShiftLeft')
    step(1.46)
    check('cross Veil', p.z < -560 && s.veil > 0)
    reset(-38, 5, -373)
    keys.add('KeyW')
    keys.add('KeyV')
    step(2.4)
    check('tower climb', p.y > 27)
    reset(0, 15, 24)
    keys.add('KeyW')
    keys.add('KeyV')
    step(2)
    check('Heartroot climb', p.y > 33)
    reset(175, 0, 197)
    keys.add('ShiftLeft')
    keys.add('KeyD')
    step(0.22)
    check('water run', s.grounded && p.y === 0)
    reset()
    game.followCamera(1 / 60)
    const startDistance = game.camera.position.distanceTo(p)
    view.zoom = 0.55
    view.yaw += 0.3
    game.followCamera(1 / 60)
    const zoomDistance = game.camera.position.distanceTo(p)
    check(
      'immediate camera turn and gradual zoom',
      Math.abs(game.camera.rotation.y + view.yaw) < 1e-6 &&
        zoomDistance < startDistance &&
        zoomDistance > startDistance * 0.85,
    )
    reset()
    press('Digit2')
    const clone = echoes[0].rig.root
    keys.add('KeyW')
    step(0.5)
    let smoothFollow = true
    for (let i = 0; i < 20; i++) {
      const z = clone.position.z
      step(1 / 60)
      const delta = z - clone.position.z
      smoothFollow &&= delta > 0.06 && delta < 0.2
    }
    check('continuous clone follow', smoothFollow)
    keys.clear()
    step(1)
    check(
      'clones settle on uneven ground',
      echoes.every((c) => c.pace < 0.01),
    )
    press('KeyE')
    const beforeDismiss = s.sol
    press('Digit2')
    check(
      'dismiss during cooldown keeps mount and energy',
      !echoes.length && !clone.visible && s.cool['2'] > 0 && s.sol === beforeDismiss && s.form === 2,
    )
    press('Digit2')
    check('dismiss preserves summon cooldown', !echoes.length)
    place(0, -630)
    press('Digit2')
    step(0.3)
    check('summon', echoes.length === 5 && active.length > 0)
    let targets = active.slice()
    step(3.2)
    check(
      'echo damage',
      targets.some((e) => e.hp < e.limit),
    )
    check(
      'enemy defeated',
      targets.some((e) => e.hp <= 0),
    )
    press('KeyT')
    check('dismiss', !echoes.length)
    place(119, 0)
    view.yaw = Math.PI / 2
    step(0.2)
    const dummy = active.find((e) => e.type === 5)
    press('Digit5')
    step(1)
    release('Digit5')
    step(0.2)
    check(
      'sunlance',
      active.some((e) => e.type === 5 && e.hp < e.limit),
    )
    press('Mouse0')
    step(0.55)
    press('Mouse2')
    step(0.45)
    check('melee', dummy && dummy.hp < dummy.limit)
    place(-108, 0)
    press('KeyQ')
    step(1)
    const idol = active.find((e) => e.type === 5 && e.p.x === -120)
    idol.hp = 1000
    press('Mouse0')
    step(0.25)
    check('robot winds up before dealing damage', idol.hp === 1000)
    step(0.15)
    check('robot slash connects', idol.hp === 839)
    step(0.4)
    press('Mouse0')
    check('robot reverses the second swing', s.combo === 1)
    step(0.8)
    check('one hit per slash', idol.hp === 678)
    press('Mouse2')
    step(0.5)
    check('overhead windup', idol.hp === 678)
    step(0.55)
    check('overhead impact hits once', idol.hp === 356)
    idol.hp = idol.limit
    place(782, 0)
    press('KeyQ')
    step(1)
    keys.add('KeyD')
    step(1)
    press('Mouse0')
    step(0.12)
    check('guardian', s.form === 1 && p.x > 791 && s.attack > 0)
    const boss = active.find((e) => e.type === 4)
    press('KeyR')
    step(0.84)
    release('KeyR')
    step(0.14)
    check('colossus takes damage', boss && boss.hp < boss.limit)
    photoMode()
    const pos = p.clone()
    step(0.5)
    check('photo freezes position', p.equals(pos) && view.photo)
    photoMode()
    press('KeyQ')
    step(0.2)
    check('revert', s.form === 0)
    press('KeyE')
    keys.add('ShiftLeft')
    keys.add('KeyD')
    step(1)
    tap('Space')
    step(0.5)
    press('KeyF')
    press('KeyR')
    step(0.5)
    release('KeyR')
    check('mount and leap', s.form === 2 && p.x > 817 && p.y > height(p.x, p.z) + 3)
    press('KeyE')
    step(0.12)
    check('dismount', s.form === 0)
    place(826, 1)
    s.hp = 2
    step(5)
    check('damage and respawn', p.z === -84 && s.hp === 100)
    settings.unlimited = true
    settings.free = true
    press('Digit2')
    step(0.3)
    press('Digit2')
    step(0.1)
    check('sandbox', s.sol === 100 && s.cool['2'] === 0)
    return results
  })
  for (const [name, ok, pos] of checks) console.log(ok ? 'PASS' : 'FAIL', name, pos)
  await page.keyboard.press('Escape')
  await page.click('#modal [data-id=options]')
  await page.locator('[data-setting=volume]').fill('0.2')
  await page.locator('[data-setting=quality]').fill('1')
  await page.click('[data-id=back]')
  await page.click('[data-id=resume]')
  await page.keyboard.press('h')
  assert(await page.locator('#hud').isHidden())
  await page.keyboard.press('h')
  assert(await page.locator('#hud').isVisible())
  await page.reload()
  await page.waitForFunction(() => window.game)
  assert.equal(await page.evaluate(() => game.settings.volume), 0.2)
  assert.equal(await page.evaluate(() => game.settings.quality), 1)
  assert.deepEqual(failures, [])
  assert.deepEqual(
    checks.filter((c) => !c[1]),
    [],
  )
} finally {
  await browser.close()
}
