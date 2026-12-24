// Serves the library and opens it in Chrome on the real graphics chip.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname, join, normalize, resolve} from 'node:path'
import {chromium} from 'playwright-core'

export const root = resolve(import.meta.dirname, '..')
const TYPES = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css'}

/** old: another copy of the library to compare with, as a folder that holds lib/ and vendor/. */
export async function open({old, width = 1200, height = 750} = {}) {
  const places = {'/old/': old && resolve(old) + '/', '/': root + '/'}
  const server = createServer(async (q, a) => {
    const path = normalize(decodeURIComponent(q.url.split('?')[0]))
    if (path === '/') return a.writeHead(200, {'content-type': 'text/html'}).end('<!doctype html><title>Bench</title><link rel="icon" href="data:,">')
    const at = Object.keys(places).find(p => places[p] && path.startsWith(p))
    try { const body = await readFile(join(places[at], path.slice(at.length))); a.writeHead(200, {'content-type': TYPES[extname(path)] ?? 'application/octet-stream'}).end(body) } catch { a.writeHead(404).end() }
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
  const page = await browser.newPage({viewport: {width, height}}), wrong = []
  page.on('pageerror', e => wrong.push(e.message.slice(0, 400)))
  page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) wrong.push(m.text().slice(0, 600)) })
  const url = `http://127.0.0.1:${server.address().port}/`
  await page.goto(url)
  await page.evaluate(async () => { window.bench = await import('/test/bench.js') })
  return {page, wrong, url, async close() { server.close(); await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]) }}
}
