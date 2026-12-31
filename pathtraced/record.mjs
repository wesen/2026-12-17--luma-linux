// Records the walk, so that one can go through it without the page: every plant, piece of land and thing that one can see from any place where one may stand.
//   node record.mjs [--from 0 --to 3670] [--parts 6]
// writes scenes/walk/*.bin, in the messages of sender.js. Several browsers work at the same time, each at its own part. Plants are thrown with the same dice each time, so a square is the same no matter who comes by, and stream.hpp takes the first one.
import { chromium } from '../worlds/node_modules/playwright-core/index.mjs'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LENGTH, beyond, landsAt, planned, skyAt, toWay, wayAt, wideAt } from '../worlds/luma/valley.js'
const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = join(HERE, '../worlds/web'), given = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => s.trim().split(' '))), from = Number(given.from ?? 0), to = Number(given.to ?? LENGTH), parts = Number(given.parts ?? 6), dir = join(HERE, 'scenes', given.name ?? 'walk'), begun = Date.now(), seconds = () => ((Date.now() - begun) / 1000).toFixed(0) + ' s'
// How strong the page's sun is where the light of a chapter was set (chapters.txt).
const SET = { hollow: 40, gorge: 142, pasture: 500, cathedral: 838, gardens: 1160, shallows: 1552, white: 1932, basin: 2200, dark: 2640, bloom: 3018, ladder: 3330, shore: 3500 }, powerAt = id => { const w = wayAt(SET[id]); return skyAt(toWay(w.x, w.z).part).sun[2].toFixed(4) }
const light = () => Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, i) => { const w = wayAt(from + 2 * i), { part } = toWay(w.x, w.z), l = landsAt(part); return [from + 2 * i, l.a.id, l.b.id, l.t.toFixed(4), skyAt(part).sun[2].toFixed(4), powerAt(l.a.id), powerAt(l.b.id)].join(' ') }).join('\n') + '\n'
// Where the keys N and B go: a place in every chapter from which one sees something at once.
const STOPS = { hollow: 6, gorge: 142, pasture: 440, cathedral: 800, gardens: 1172, shallows: 1500, white: 1820, basin: 2275, dark: 2700, bloom: 2866, ladder: 3260, shore: 3610 }
mkdirSync(dir, { recursive: true })

if (!given.job) {
  if (!given.only) for (const f of readdirSync(dir)) if (/\.(bin|new)$|^complete$/.test(f)) rmSync(join(dir, f))
  writeFileSync(join(dir, 'walk.txt'), light()); writeFileSync(join(dir, 'stops.txt'), Object.entries(STOPS).filter(([, m]) => m >= from && m <= to).map(s => s.join(' ')).join('\n') + '\n'); const jobs = (given.only ? given.only.split(',') : ['limit', 'things', ...Array.from({ length: parts }, (_, i) => 'part' + i)])
  const all = await Promise.all(jobs.map(job => new Promise(done => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2), '--job', job], { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('exit', code => done(code)) })))
  const size = readdirSync(dir).filter(f => f.endsWith('.bin')).reduce((s, f) => s + statSync(join(dir, f)).size, 0); console.log(all.every(c => c === 0) ? `${dir}: ${from} to ${to} m, ${(size / 1e6).toFixed(0)} MB, ${seconds()}` : 'Something went wrong. The walk is not complete.'); if (all.every(c => c === 0) && !given.only) writeFileSync(join(dir, 'complete'), ''); process.exit(all.every(c => c === 0) ? 0 : 1)          // glasses.sh looks for this file
}

const job = given.job, out = openSync(join(dir, job + '.new'), 'w'), put = b => writeSync(out, b), words = (kind, ...arrays) => { const n = arrays.reduce((s, a) => s + a.byteLength, 0); put(Buffer.from(new Uint32Array([kind, n]).buffer)); for (const a of arrays) put(Buffer.from(a.buffer, a.byteOffset, a.byteLength)) }, close = () => { closeSync(out); renameSync(join(dir, job + '.new'), join(dir, job + '.bin')) }

// The trail, and where one may walk. As the page has it (constrain() in long.ts), and beyond that up every slope that is not steeper than 40 degrees, but no farther than a hundred meters from the trail.
if (job === 'limit') {
  const way = []; for (let m = from; m <= to; m += 2) { const w = wayAt(m); way.push(m, w.x, w.z) } words(7, new Uint32Array([way.length / 3]), new Float32Array(way))
  const PAD = 135, xs = way.filter((_, i) => i % 3 === 1), zs = way.filter((_, i) => i % 3 === 2), x0 = Math.floor(Math.min(...xs)) - PAD, z0 = Math.floor(Math.min(...zs)) - PAD, nx = Math.ceil(Math.max(...xs)) + PAD - x0, nz = Math.ceil(Math.max(...zs)) + PAD - z0, high = new Float32Array(nx * nz).fill(NaN), at = new Float32Array(nx * nz).fill(30)
  const far = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, w = toWay(x0 + i, z0 + j); far[k] = w.far; if (w.far < 125 && w.meters > from - 1 && w.meters < to + 1) high[k] = planned(x0 + i, z0 + j) }
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, h = high[k]; if (Number.isNaN(h)) continue; let steep = 0; for (const n of [1, -1, nx, -nx]) if (!Number.isNaN(high[k + n])) steep = Math.max(steep, Math.abs(high[k + n] - h)); at[k] = Math.max(Math.min(beyond(x0 + i, z0 + j, 5), Math.max(4 * (steep - .84), far[k] - 100)), 3 * (-.55 - h)) }
  words(10, new Float32Array([x0, z0, 1]), new Uint32Array([nx, nz]), at); close(); console.log(`limit: ${nx} x ${nz} m, one may walk on ${(at.reduce((s, v) => s + (v <= 0), 0) / 1e4).toFixed(1)} hectares, ${seconds()}`); process.exit(0)
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' }, server = createServer((q, a) => { const file = join(WEB, normalize(new URL(q.url, 'http://x').pathname)); if (!file.startsWith(WEB) || !existsSync(file)) return a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) })
await new Promise(r => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ executablePath: join(HERE, '.deps/root/opt/google/chrome/chrome'), chromiumSandbox: false, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 480, height: 150 } }); let bad = 0; page.on('pageerror', e => { bad++; console.error(job, e.message) })
const order = JSON.parse(readFileSync(join(HERE, 'gen/numbers.json'))), open = async at => { await page.goto(`http://127.0.0.1:${server.address().port}/long.html?ws=9&at=${at}`); await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, { timeout: 90000 }); await page.addScriptTag({ path: join(HERE, 'sender.js') }) }
try {
  if (job === 'things') {
    // Every landmark and herd is visited once, so that it wakes up.
    await open(from); const all = await page.evaluate(() => { window.sender = new Sender(worlds.land.stage); return [...worlds.land.stage.places.values()].map(p => ({ name: p.name, at: p.at, radius: p.radius, meters: 0 })) }), count = all.length
    for (const p of all) p.meters = Math.round(toWay(...p.at).meters); writeFileSync(join(dir, 'places.json'), JSON.stringify(all, null, 1).replace(/\n {2,}/g, ' ') + '\n')          // for whoever wants to find one of them
    for (let i = 0; i < count; i++) put(Buffer.from(await page.evaluate(async i => {
      const { T, pilot, land } = worlds, { stage } = land, rest = () => new Promise(r => requestAnimationFrame(r)), p = [...stage.places.values()][i]; pilot.place(...p.at, 0, land.ground); for (let k = 0; k < 8; k++) await rest()
      if (!i) { const { scenery } = stage; scenery.warmed?.delete('trace'); if (scenery.had) delete scenery.had.trace; scenery.sift(stage.both.clone(), 'trace', [], new T.Vector3(p.at[0], 2, p.at[1])); sender.sayLoose() }
      if (p.name !== 'pins') sender.place(p, i); return sender.take()
    }, i), 'base64')); console.log(`things: ${count} places, ${seconds()}`)
  } else {
    // One part of the trail. First along it, with a stop every 8 meters, where the numbers of the light are taken as well. Then beside it, in lines that are 55 meters apart, as far as somebody may stand and see small plants.
    const n = Number(job.slice(4)), cut = i => from + Math.round((to - from) * i / parts / 8) * 8, a = cut(n), b = n === parts - 1 ? to + 1 : cut(n + 1), stops = []; for (let m = a; m < b; m += 8) stops.push([m, 0]); await open(a)
    for (let o = 55; o < 220; o += 55) for (const side of [o, -o]) for (let m = a; m < b; m += 40) if (o < Math.min(105, Math.max(100, wideAt(toWay(wayAt(m).x, wayAt(m).z).part) + 15)) + 55) stops.push([m, side])
    for (const [k, [m, off]] of stops.entries()) {
      const w = wayAt(m), on = wayAt(m + 14), turn = Math.hypot(on.x - w.x, on.z - w.z) > 1 ? Math.atan2(w.x - on.x, w.z - on.z) : w.turn, x = w.x + off * Math.cos(w.turn), z = w.z - off * Math.sin(w.turn)
      const got = await page.evaluate(async ([x, z, turn, off]) => {
        const { T, pilot, land } = worlds, { stage } = land, rest = () => new Promise(r => requestAnimationFrame(r)); window.sender ??= new Sender(stage); pilot.place(x, z, turn, land.ground); for (let i = 0; i < (off ? 1 : 12); i++) await rest()
        for (let i = 0; i < 600 && !(stage.grow(60, x, z) && !stage.waiting); i++) if (i % 8 === 7) await rest(); if (stage.waiting) throw new Error('the world around ' + x + ', ' + z + ' did not get ready'); if (!off) for (let i = 0; i < 6; i++) await rest()
        const p = pilot.head().position, eye = new T.Vector3().fromArray(p.toArray?.() ?? p); if (off) eye.set(x, land.high(x, z) + 1.6, z); sender.world({ small: { side: 16, far: 44 }, middle: { side: 32, far: 95 }, large: { side: 64, far: 190 } }, stage.both.clone(), eye)
        const plain = v => v == null || typeof v === 'number' || typeof v === 'boolean' ? v : v.toArray ? v.toArray() : ArrayBuffer.isView(v) || Array.isArray(v) ? Array.from(v, plain) : null
        return { data: sender.take(), eye: eye.toArray(), water: stage.water.visible ? stage.water.position.y : -999, uniforms: off ? null : Object.fromEntries(Object.entries(stage.U).map(([k, { value }]) => [k, plain(value)])) }
      }, [x, z, turn, off])
      put(Buffer.from(got.data, 'base64')); if (off) continue; const flat = [got.water, 0]; for (const [id, n, many] of order) for (let i = 0; i < (many || 1); i++) { const v = many ? got.uniforms[id]?.[i] : got.uniforms[id]; for (let k = 0; k < n; k++) flat.push(Number((n === 1 ? v : v?.[k]) ?? 0)) }
      flat.push(got.uniforms.tread ?? 0); words(6, new Float32Array([m, ...got.eye, ...flat]))          // the last one: how well the ground keeps footprints here
    }
    console.log(`${job}: ${a} to ${Math.min(b, to)} m, ${stops.length} stops, ${seconds()}`)
  }
  if (bad) throw new Error('the page reported ' + bad + ' errors'); close()
} finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); server.close() }
process.exit(0)
