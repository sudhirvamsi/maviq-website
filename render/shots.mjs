// node shots.mjs  Still pictures of the scenes, for browsers without 3D: ../public/shots. Needs `npm run dev` running in the folder above.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

mkdirSync('../public/shots', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' })
await page.goto(process.argv[2] ?? 'http://localhost:5173/')
await page.waitForSelector('.awake', { state: 'attached' })
await page.addStyleTag({ content: 'body * { visibility: hidden !important } .world { visibility: visible !important }' })
for (const slot of (await page.$$('[data-slot]')).slice(0, -1)) {
  const name = await slot.evaluate((s) => { const b = (s.closest('[data-lake]') ?? s).getBoundingClientRect(); scrollTo(0, b.top + scrollY + b.height / 2 - innerHeight / 2); return s.dataset.slot })
  await page.waitForTimeout(1500)
  const place = await slot.evaluateHandle((s) => s.closest('[data-lake]') ?? s), b = await place.boundingBox(), y = Math.max(0, b.y)
  await sharp(await page.screenshot({ clip: { x: b.x, y, width: b.width, height: Math.min(900, b.y + b.height) - y } })).webp({ quality: 86 }).toFile(`../public/shots/${name}.webp`)
}
await browser.close()
