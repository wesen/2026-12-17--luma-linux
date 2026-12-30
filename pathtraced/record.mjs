// Records a part of the walk, so that one can walk through it without the page: every plant, piece of land and thing that one can see from there.
//   node record.mjs --name bloom --from 2700 --to 3230 [--step 8]
// writes scenes/walk-NAME/walk.bin, in the messages of sender.js. Plants are thrown with the same dice each time, so a square never has to be recorded twice.
import { chromium } from '../worlds/node_modules/playwright-core/index.mjs'
import { createServer } from 'node:http'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync, writeSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { landsAt, skyAt, toWay, wayAt } from '../worlds/luma/valley.js'
const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = join(HERE, '../worlds/web'), given = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => s.trim().split(' '))), name = given.name ?? 'bloom', from = Number(given.from ?? 2700), to = Number(given.to ?? 3230), step = Number(given.step ?? 8)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' }, server = createServer((q, a) => { const file = join(WEB, normalize(new URL(q.url, 'http://x').pathname)); if (!file.startsWith(WEB) || !existsSync(file)) return a.writeHead(404).end(); try { a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) } catch { a.end() } })
// How strong the page's sun is where the light of a chapter was set (chapters.txt).
const SET = { hollow: 40, gorge: 142, pasture: 500, cathedral: 838, gardens: 1160, shallows: 1552, white: 1932, basin: 2200, dark: 2640, bloom: 3018, ladder: 3330, shore: 3500 }, powerAt = id => { const w = wayAt(SET[id]); return skyAt(toWay(w.x, w.z).part).sun[2].toFixed(4) }
if (given.light) { const dir = join(HERE, 'scenes', 'walk-' + name); writeFileSync(join(dir, 'walk.txt'), light()); process.exit() }          // --light yes: only walk.txt, without the page
function light() { return Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, i) => { const w = wayAt(from + 2 * i), { part } = toWay(w.x, w.z), l = landsAt(part); return [from + 2 * i, l.a.id, l.b.id, l.t.toFixed(4), skyAt(part).sun[2].toFixed(4), powerAt(l.a.id), powerAt(l.b.id)].join(' ') + '\n' }).join('') }
await new Promise(r => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ executablePath: join(HERE, '.deps/root/opt/google/chrome/chrome'), chromiumSandbox: false, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 960, height: 300 } }); page.on('pageerror', e => console.error('page:', e.message))
const order = JSON.parse(readFileSync(join(HERE, 'gen/numbers.json'))), dir = join(HERE, 'scenes', 'walk-' + name), begun = Date.now(); mkdirSync(dir, { recursive: true }); const out = openSync(join(dir, 'walk.new'), 'w'); let size = 0
const put = b => { writeSync(out, b); size += b.length }, say = (kind, ...v) => put(Buffer.concat([Buffer.from(new Uint32Array([kind, 4 * v.length]).buffer), Buffer.from(new Float32Array(v).buffer)]))
try {
  { const way = []; for (let m = from; m <= to; m += 2) { const w = wayAt(m); way.push(m, w.x, w.z) } const b = Buffer.from(new Float32Array([0, ...way]).buffer); b.writeUInt32LE(way.length / 3, 0); put(Buffer.from(new Uint32Array([7, b.length]).buffer)); put(b) }
  await page.goto(`http://127.0.0.1:${server.address().port}/long.html?ws=9&at=${from}`); await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, { timeout: 60000 }); await page.addScriptTag({ path: join(HERE, 'sender.js') })
  for (let m = from; m <= to; m += step) {
    const w = wayAt(m), on = wayAt(m + 14), turn = Math.atan2(w.x - on.x, w.z - on.z)
    const got = await page.evaluate(async ([x, z, turn]) => {
      const { T, pilot, land } = worlds, { stage } = land, rest = () => new Promise(r => requestAnimationFrame(r)); window.sender ??= new Sender(stage); pilot.place(x, z, turn, land.ground)
      for (let i = 0; i < 12; i++) await rest(); const { x: X, z: Z } = pilot.body; for (let i = 0; i < 400 && !(stage.grow(60, X, Z) && !stage.waiting); i++) if (i % 8 === 7) await rest(); if (stage.waiting) throw new Error('the world around ' + x + ', ' + z + ' did not get ready')
      for (let i = 0; i < 6; i++) await rest(); const p = pilot.head().position, eye = new T.Vector3().fromArray(p.toArray?.() ?? p); sender.world({ small: { side: 16, far: 44 }, middle: { side: 32, far: 95 }, large: { side: 64, far: 190 } }, stage.both.clone(), eye)
      const plain = v => v == null || typeof v === 'number' || typeof v === 'boolean' ? v : v.toArray ? v.toArray() : ArrayBuffer.isView(v) || Array.isArray(v) ? Array.from(v, plain) : null
      return { data: sender.take(), eye: eye.toArray(), water: stage.water.visible ? stage.water.position.y : -999, uniforms: Object.fromEntries(Object.entries(stage.U).map(([k, { value }]) => [k, plain(value)])) }
    }, [w.x, w.z, turn])
    const flat = [got.water, 0]; for (const [id, n, many] of order) for (let i = 0; i < (many || 1); i++) { const v = many ? got.uniforms[id]?.[i] : got.uniforms[id]; for (let k = 0; k < n; k++) flat.push(Number((n === 1 ? v : v?.[k]) ?? 0)) }
    put(Buffer.from(got.data, 'base64')); say(6, m, ...got.eye, ...flat); process.stdout.write(`\r${m} m, ${(size / 1e6).toFixed(0)} MB, ${((Date.now() - begun) / 1000).toFixed(0)} s `)
  }
  const { a, b } = landsAt(toWay(wayAt((from + to) / 2).x, wayAt((from + to) / 2).z).part); closeSync(out); writeFileSync(join(dir, 'walk.txt'), light()); renameSync(join(dir, 'walk.new'), join(dir, 'walk.bin')); console.log(`\n${dir}: ${from} to ${to} m, ${a.id} and ${b.id}`)
} finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); server.close() }
process.exit(0)
