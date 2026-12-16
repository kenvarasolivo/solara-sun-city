import { open } from './browser.mjs'
let { page, browser } = await open(1280, 720)
try {
  await page.evaluate(() => (localStorage.visited = '1'))
  for (let name of 'menu spawn panorama village crown terraces veil jungle peak glide vortex legion melee sovereign amaru colossus photo'.split(
    ' ',
  )) {
    if (name === 'spawn') await page.click('[data-id=enter]')
    if (process.argv.length > 2 && !process.argv.includes(name)) continue
    console.log(name)
    await page.evaluate((name) => {
      let {
        state: s,
        view,
        p,
        camera,
        reset,
        step,
        simulate,
        draw,
        keys,
        press,
        ground,
        height,
        photoMode,
        followCamera,
        settings,
        active,
      } = game
      function place(x, z, y = height(x, z), yaw = 0, pitch = 0.23) {
        reset(x, y, z)
        view.yaw = yaw
        game.player.rotation.y = -yaw
        view.pitch = pitch
        step(0.15)
      }
      settings.invincible = true
      settings.unlimited = true
      if (view.photo) photoMode()
      if (name !== 'menu' && name !== 'spawn') reset()
      if (name === 'menu') simulate(1)
      if (name === 'spawn') step(0.2)
      if (name === 'village') place(0, 302, 5, Math.PI, 0.17)
      if (name === 'crown') place(0, 160, 9, Math.PI + 0.52, -0.29)
      if (name === 'terraces') place(0, 437, 8, Math.PI, 0.16)
      if (name === 'veil') place(0, -542)
      if (name === 'jungle') place(165, -689)
      if (name === 'peak') {
        let x = 0,
          z = 1400
        for (let i = -290; i < 290; i += 4)
          for (let j = 1350; j < 1600; j += 4)
            if (height(i, j) > height(x, z)) {
              x = i
              z = j
            }
        place(x, z, undefined, 0.12, 0.27)
      }
      if (name === 'glide') {
        place(3, -100, 161, 0.28, 0.48)
        keys.add('KeyG')
        step(1.7)
      }
      if (name === 'vortex') {
        place(0, 311, 5, Math.PI, 0.18)
        press('Digit1')
        step(1)
        view.yaw += 1.04
        step(0.02)
      }
      if (name === 'legion') {
        place(0, 311, 5, Math.PI, 0.27)
        press('Digit2')
        view.zoom = 2
        step(1.2)
      }
      if (name === 'melee') {
        place(0, -630)
        step(0.6)
        press('Mouse0')
        step(0.14)
      }
      if (name === 'sovereign' || name === 'amaru' || name === 'colossus') {
        place(
          name === 'colossus' ? 792 : name === 'amaru' ? 952 : 718,
          name === 'amaru' ? -91 : -7,
          undefined,
          Math.PI / 2,
          0.27,
        )
        press(name === 'amaru' ? 'KeyE' : 'KeyQ')
        step(1.23)
        view.yaw += name === 'colossus' ? 0.68 : name === 'amaru' ? 1.23 : 2.79
        if (name === 'amaru') {
          view.pitch = 0.43
          view.zoom = 1.19
        }
        if (name === 'colossus') {
          step(0.13)
          press('Mouse0')
          step(0.32)
        }
        step(0.17)
      }
      if (name === 'panorama' || name === 'photo') {
        place(0, 311, 5, Math.PI, 0.17)
        photoMode()
        if (name === 'panorama') {
          camera.position.set(0, 1020, 760)
          view.pitch = 0.92
          view.yaw = 0
          camera.fov = 65
          camera.updateProjectionMatrix()
        } else {
          camera.position.set(-360, 190, 503)
          view.pitch = 0.06
          view.yaw = 0.58
        }
        simulate(0.016)
      }
      draw()
    }, name)
    await page.screenshot({ path: 'screenshots/' + name + '.jpg', quality: 92, timeout: 60000 })
  }
} finally {
  await browser.close()
}
