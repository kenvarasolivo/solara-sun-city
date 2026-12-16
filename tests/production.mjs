import { open } from './browser.mjs'
import assert from 'node:assert/strict'
const { page, browser } = await open(1920, 1080, true)
try {
  await page.waitForSelector('button[data-id="enter"]')
  const sample = () =>
    page.evaluate(async () => {
      const gl = document.querySelector('#world').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      let frames = 0,
        start = performance.now()
      while (frames < 100) {
        await new Promise((r) => requestAnimationFrame(r))
        frames++
      }
      return {
        gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        fps: Math.round((100000 / (performance.now() - start)) * 10) / 10,
      }
    })
  console.log('Title screen', await sample())
  await page.click('[data-id=enter]', { timeout: 60000 })
  await page.keyboard.press('Space')
  await page.keyboard.down('w')
  await page.waitForTimeout(1000)
  await page.keyboard.up('w')
  await page.keyboard.press('q')
  await page.waitForFunction(
    () => document.querySelector('#status').textContent.includes('Sovereign'),
    null,
    { timeout: 60000 },
  )
  assert(await page.locator('#hud').isVisible())
  console.log('Sovereign', await sample())
  await page.keyboard.press('p')
  assert(await page.locator('#hud').isHidden())
  await page.keyboard.press('p')
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-id=resume]')
  await page.click('[data-id=home]')
  assert(await page.locator('#menu').isVisible())
  console.log('Production smoke passed')
} finally {
  await browser.close()
}
