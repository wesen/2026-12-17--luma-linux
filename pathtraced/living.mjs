// The living part of a walk: opens the page in a browser that nobody sees, and hands on what it says (life.js). glasses.cpp starts this and ends it again.
//   standard input: where the visitor is, one line each time: x y z of the head, its turn, and the direction in which it looks.   standard output: the messages of life.js
import { chromium } from '../worlds/node_modules/playwright-core/index.mjs'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = join(HERE, '../worlds/web'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' }, at = Number(process.argv[2] ?? 40), begun = Date.now(); let spot = [], over = false
const server = createServer((q, a) => {
  if (q.method === 'POST') { const all = []; q.on('data', b => all.push(b)); q.on('end', () => { if (!over) process.stdout.write(Buffer.concat(all)); a.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(over ? null : spot)) }); return }
  const file = join(WEB, normalize(new URL(q.url, 'http://x').pathname)); if (!file.startsWith(WEB) || !existsSync(file)) return a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
}); await new Promise(r => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ executablePath: join(HERE, '.deps/root/opt/google/chrome/chrome'), chromiumSandbox: false, handleSIGINT: false, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] })
const end = async why => { if (over) return; over = true; if (why) console.error('living: ' + why); await Promise.race([browser.close(), new Promise(r => setTimeout(r, 2000))]); process.exit(why ? 1 : 0) }
process.stdout.on('error', () => end()); process.on('SIGTERM', () => end()); process.on('SIGINT', () => {}); createInterface({ input: process.stdin }).on('line', l => { const v = l.split(' ').map(Number); if (v.length === 7 && v.every(Number.isFinite)) spot = v }).on('close', () => end())
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 100 } }); page.on('pageerror', e => console.error('living:', e.message)); page.on('crash', () => end('the page has crashed'))
  await page.goto(`http://127.0.0.1:${server.address().port}/long.html?ws=9&at=${at}`); await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, { timeout: 90000 }); for (const f of ['sender.js', 'life.js']) await page.addScriptTag({ path: join(HERE, f) })
  while (spot.length < 7 && !over) await new Promise(r => setTimeout(r, 50)); console.error(`the animals are awake after ${((Date.now() - begun) / 1000).toFixed(1)} s`); if (process.env.LIVING_SAY) setTimeout(() => page.evaluate(() => window.sizesOf().join('; ')).then(t => t && console.error('large animals here: ' + t), () => {}), 2500)
  if (process.env.LIVING_SAY) setInterval(() => page.evaluate(() => { const { wick, tall, phase } = worlds.land.story, p = worlds.land.stage.held_.position; return `phase ${phase}, Wick ${(wick.x - p.x).toFixed(1)} ${(wick.z - p.z).toFixed(1)} from the visitor, ready ${wick.ready}, awake: ${[...worlds.land.stage.places.values()].filter(q => q.awake && !q.hidden).map(q => q.name).join(', ')}, ${worlds.land.moment.swarm} sparks` }).then(s => console.error('living: ' + s), () => {}), 4000)          // for whoever wants to know what the page thinks
  await page.evaluate(([s, a]) => live(s, a), [spot, '/moved']); await end()
} catch (e) { await end(over ? '' : e.message) }
