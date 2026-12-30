// Judges the valleys of all nights on the other computer, in many pages at once. Node and Chrome plan the same valley in every night (studio/alike.mjs looks after that), so one can go on with a single night in Node. From worlds/:
//   studio/far.sh studio/judge.mjs ../tmp/<folder> [first night] [last night] [pages at once] [census]     census: only walk along all ways, and write down every place at which one does not get on
// The judge himself is nine/game/checks/valleys.mjs, and he walks along all ways. For a night that is not good he tries the other shapes. A number behind a night: how much one is hindered there. The result is said and written into valleys.json: { bad: { night: [faults] }, better: { night: shape } }.
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync, writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname, resolve} from 'node:path'
const census = process.argv.includes('census'); if (census) process.argv.splice(process.argv.indexOf('census'), 1)
const [folder, from = 1, to = 99, many = 10] = process.argv.slice(2).map((v, i) => i ? +v : v); if (!folder) { console.log('usage: node studio/judge.mjs <folder> [from] [to] [pages]'); process.exit(1) }
const root = resolve('nine/game'), types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'}, began = Date.now()
const server = createServer(async (q, r) => { const f = resolve(root, new URL(q.url, 'http://x').pathname.slice(1)); if (q.url === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end('<!doctype html><title>judge</title>') } try { if (!f.startsWith(root + '/')) throw 0; const body = await readFile(f); r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(body) } catch { r.writeHead(404); r.end() } }); await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true}); mkdirSync(folder, {recursive: true}); const bad = {}, better = {}, nights = Array.from({length: to - from + 1}, (_, i) => from + i)
try {
  await Promise.all(Array.from({length: Math.min(many, nights.length)}, async (_, k) => {
    // Pages of one site share a process, and then they wait for each other. Each one gets a name of its own
    const page = await browser.newPage(); page.on('pageerror', e => console.log('MISTAKE', String(e.stack ?? e).slice(0, 300))); await page.addInitScript(() => { window.process = {argv: ['', 'page'], exit() {}} }); await page.goto(`http://p${k}.localhost:${server.address().port}/`)
    if (census) { while (nights.length) { const n = nights.shift(), stops = await page.evaluate(async n => { const [{stopsIn}, {valleyOf}, {atlas}] = await Promise.all([import('/checks/valleys.mjs'), import('/site/lib/valleys.js'), import('/site/lib/atlas.js')]); return stopsIn(atlas(valleyOf(n))) }, n); better[n] = stops } return }
    while (nights.length) { const n = nights.shift(), {faults, found, left, was} = await page.evaluate(async n => {
      const [{judged, stopsIn, hindered}, {valleyOf}, {atlas}] = await Promise.all([import('/checks/valleys.mjs'), import('/site/lib/valleys.js'), import('/site/lib/atlas.js')]), SHAPES = ['round', 'crescent', 'ring', 'ridge', 'twins', 'scatter', 'spiral']
      // First the station and what stands in the way, which is quickly seen. Then somebody walks along all ways. The best shape is the first one in which he gets on everywhere, or else the one in which he is hindered least
      const look = given => { const faults = judged(given); if (faults.length) return {faults, bad: 99}; const stops = stopsIn(atlas(given)), bad = hindered(stops); return {bad, faults: bad ? stops.map(q => `${q.way} ${q.how} in ${q.in} at ${q.x}, ${q.y}, ${q.z}`) : []} }
      const own = look(valleyOf(n)); if (!own.bad || n === 1) return {faults: own.faults}
      let best = {bad: own.bad, shape: null}; for (let i = 0; i < SHAPES.length && best.bad; i++) { const shape = SHAPES[(n + i) % SHAPES.length], q = look({seed: n, shape}); if (q.bad < best.bad) best = {bad: q.bad, shape} } return {faults: own.faults, was: own.bad, found: best.shape, left: best.bad}
    }, n); if (faults.length) { bad[n] = faults; if (found) better[n] = found; console.log(`night ${n} (${was ?? ''}): ${faults.slice(0, 2).join('; ').slice(0, 130)}   ${found ? `better: ${n}: '${found}'${left ? `, but still ${left}` : ''}` : 'no shape is better'}`) } }
  }))
  writeFileSync(`${folder}/valleys.json`, JSON.stringify({bad, better})); console.log(`${Object.keys(bad).length} of ${to - from + 1} nights are not good, after ${((Date.now() - began) / 1000).toFixed(0)} seconds`)
} finally { await browser.close(); server.close() }
