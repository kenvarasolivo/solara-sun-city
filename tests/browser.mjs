import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
export async function open(w = 1280, h = 720, prod = false) {
  const dir = process.env.LOCALAPPDATA + '/ms-playwright/'
  const file = existsSync(dir)
    ? dir +
      readdirSync(dir)
        .filter((x) => x.startsWith('chromium_headless_shell-'))
        .sort()
        .pop() +
      '/chrome-headless-shell-win64/chrome-headless-shell.exe'
    : ''
  const desktop = existsSync(dir)
    ? dir +
      readdirSync(dir)
        .filter((x) => x.startsWith('chromium-'))
        .sort()
        .pop() +
      '/chrome-win64/chrome.exe'
    : ''
  const browser = await chromium.launch({
    executablePath: existsSync(desktop) ? desktop : existsSync(file) ? file : undefined,
    args: ['--enable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.on('console', (m) => console.log(m.text().slice(0, 350)))
  page.on('pageerror', (m) => console.error(m.stack))
  await page.goto(process.env.URL || 'http://localhost:' + (prod ? '4173' : '5173/?test'))
  await page.waitForTimeout(2000)
  return { browser, page }
}
