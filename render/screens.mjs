// node screens.mjs  Fits the app's screens to the shape of a present-day phone: ./screens -> ../public/screens
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const font = readFileSync('node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'base64')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
// The row where each screen may be cut and continued without tearing through text.
const cuts = { home: 1380, daily: 1380, health: 1380, expenses: 1380, payments: 1380, reports: 1349 }
for (const [name, cut] of Object.entries(cuts)) {
  const url = await page.evaluate(async ([src, font, cut, card]) => {
    const face = new FontFace('Fig', `url(data:font/woff2;base64,${font})`, { weight: '300 900' })
    document.fonts.add(await face.load())
    const img = new Image()
    img.src = src
    await img.decode()
    const W = 694, H = 1470, TOP = 78, SHIFT = 32
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d')
    x.drawImage(img, 3, TOP, W - 6, cut - TOP, 0, TOP + SHIFT, W, cut - TOP)
    // The rounded lower corners and the new strip below: the page's own colours, carried on.
    const at = (px, py) => { const [r, g, b] = x.getImageData(px, py, 1, 1).data; return `rgb(${r} ${g} ${b})` }
    const left = at(6, 1290), right = at(W - 7, 1290), middle = at(card ? 330 : 6, card ? cut + SHIFT - 6 : 1290), end = card ? middle : right
    const strip = x.createLinearGradient(0, 0, W, 0)
    for (const [o, c] of card ? [[0, left], [0.04, left], [0.042, middle], [0.958, end], [0.96, right], [1, right]] : [[0, left], [1, right]]) strip.addColorStop(o, c)
    x.fillStyle = strip
    x.fillRect(0, cut + SHIFT - 2, W, H)
    x.save()
    x.beginPath()
    x.rect(0, 1306, W, cut + SHIFT - 1306)
    x.clip()
    x.beginPath()
    x.rect(0, 1000, W, cut + SHIFT - 1000)
    x.roundRect(3, 1000, W - 6, cut + SHIFT - 1000, 104)
    x.fill('evenodd')
    x.restore()
    x.drawImage(img, 3, TOP, W - 6, 2, 0, 0, W, TOP + SHIFT + 1)
    // Status bar
    x.fillStyle = '#14203a'
    x.font = '600 27px Fig'
    x.textBaseline = 'middle'
    x.fillText('5:47', 52, 51)
    const y = 51
    for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(546 + i * 7.5, y + 10 - (7 + i * 4.4), 5, 7 + i * 4.4, 1.5); x.fill() }
    x.lineCap = 'round'
    x.strokeStyle = x.fillStyle
    x.lineWidth = 3.4
    for (const r of [7, 13, 19]) { x.beginPath(); x.arc(595, y + 9, r, -Math.PI * 0.75, -Math.PI * 0.25); x.stroke() }
    x.beginPath(); x.arc(595, y + 8, 2.6, 0, 7); x.fill()
    x.lineWidth = 2
    x.beginPath(); x.roundRect(622, y - 9, 34, 18, 5.5); x.stroke()
    x.beginPath(); x.roundRect(625.5, y - 5.5, 20, 11, 2.5); x.fill()
    x.beginPath(); x.roundRect(658, y - 3.5, 3, 7, 1.5); x.fill()
    // Gesture bar
    x.beginPath(); x.roundRect(W / 2 - 118, H - 19, 236, 7, 3.5); x.fill()
    return c.toDataURL('image/webp', 0.93)
  }, ['data:image/webp;base64,' + readFileSync(`screens/${name}.webp`, 'base64'), font, cut, ['expenses', 'payments', 'reports'].includes(name)])
  writeFileSync(`../public/screens/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'))
}
await browser.close()
