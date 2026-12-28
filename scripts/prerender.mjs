// Writes the page's HTML into dist, so it can be read without JavaScript.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const { render } = await import('../.ssr/entry-server.js')
const page = readFileSync('dist/index.html', 'utf8')
if (!page.includes('<!--app-->')) throw new Error('Placeholder missing in dist/index.html')
writeFileSync('dist/index.html', page.replace('<!--app-->', () => render()))
rmSync('.ssr', { recursive: true })
