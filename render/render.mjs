// node render.mjs [samples] [scale] [shot...]  Writes ../public/shots/*.webp
// The shot "turn" is a film: ../public/shots/turn/00.webp and on. 80 samples are enough for it.
import { mkdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const [samples = 300, scale = 1, ...names] = process.argv.slice(2)
const FRAMES = { turn: 48 }
const out = new URL('../public/shots/', import.meta.url).pathname.replaceAll('%20', ' ')
mkdirSync(out, { recursive: true })
const js = (await build({ entryPoints: ['scene.js'], bundle: true, write: false, format: 'iife' })).outputFiles[0].text
const screens = Object.fromEntries(['home', 'daily', 'health', 'expenses', 'payments', 'reports'].map((n) => [n, 'data:image/webp;base64,' + readFileSync(`${out}../screens/${n}.webp`, 'base64')]))
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const name of names.length ? names : ['hero', 'money', 'daily', 'health']) {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text()))
  await page.setContent('<body></body>')
  await page.evaluate((s) => { window.screens = s }, screens)
  await page.addScriptTag({ content: js })
  const t = Date.now()
  page.setDefaultTimeout(0)
  const frames = FRAMES[name] ?? 1
  await page.evaluate(([n, s, k, f]) => window.shoot(n, s, k, f), [name, Number(samples), Number(scale), frames])
  if (frames > 1) mkdirSync(out + name, { recursive: true })
  for (let i = 0; i < frames; i++) {
    const url = await page.evaluate((i) => window.frame(i), i)
    const file = frames > 1 ? `${name}/${String(i).padStart(2, '0')}` : name
    await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: frames > 1 ? 80 : 90, alphaQuality: 95 }).toFile(`${out}${file}.webp`)
  }
  console.log(name, Math.round((Date.now() - t) / 1000) + 's')
  await page.close()
}
await browser.close()
