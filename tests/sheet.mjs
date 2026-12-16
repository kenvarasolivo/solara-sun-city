import { chromium } from 'playwright'
import { readdirSync, existsSync } from 'node:fs'
const dir = process.env.LOCALAPPDATA + '/ms-playwright/'
const file = existsSync(dir)
  ? dir +
    readdirSync(dir)
      .filter((x) => x.startsWith('chromium_headless_shell-'))
      .sort()
      .pop() +
    '/chrome-headless-shell-win64/chrome-headless-shell.exe'
  : ''
const browser = await chromium.launch({ executablePath: existsSync(file) ? file : undefined })
const page = await browser.newPage({ viewport: { width: 1440, height: 1620 } })
await page.setContent(
  '<style>body{margin:0}img{width:480px;display:inline-block;vertical-align:top}</style>' +
    readdirSync('screenshots')
      .filter((x) => x.endsWith('jpg'))
      .map((x) => '<img src="http://localhost:5173/screenshots/' + x + '">')
      .join(''),
)
await page.screenshot({ path: '.qa/sheet.jpg', quality: 90 })
await browser.close()
