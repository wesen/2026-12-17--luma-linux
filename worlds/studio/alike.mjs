// Does every browser see the same valley? Plans the valleys of some nights and writes down short sums of what came out, stage by stage. From worlds/:
//   node studio/alike.mjs <folder> [first night] [last night]                              in Node: <folder>/node-<first>.json
//   studio/far.sh studio/alike.mjs ../tmp/<folder> [first] [last] chrome|firefox           in a browser: <folder>/chrome-<first>.json
//   node studio/alike.mjs compare <file> <file>                                          which nights differ, and in which stage first
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname, resolve} from 'node:path'
const [a, b, c, how = 'node'] = process.argv.slice(2)
if (a === 'compare') {
  const [p, q] = [b, c].map(f => JSON.parse(readFileSync(f))), out = []; let same = 0
  for (const n of Object.keys(p)) { if (!q[n]) continue; const first = Object.keys(p[n]).find(k => p[n][k] !== q[n][k]); if (first) out.push(`${n} from "${first}" on`); else same++ } console.log(`${same} nights are the same, ${out.length} are not: ${out.join(', ')}`); process.exit(0)
}
// Everything is rounded to millimetres before it is added up: smaller differences nobody sees, and they are no other valley.
const sums = async (n, base) => {
  const [{atlas}, {valleyOf}] = await Promise.all([import(base + 'site/lib/atlas.js'), import(base + 'site/lib/valleys.js')]), w = atlas(valleyOf(n)), sum = list => { let h = 2166136261; for (const v of list.flat(9)) { const k = typeof v === 'number' ? Math.round(v * 1000) : String(v).length; h = Math.imul(h ^ (k & 65535), 16777619); h = Math.imul(h ^ (k >> 16), 16777619) } return h >>> 0 }
  const land = []; for (let z = -300; z <= 300; z += 12) for (let x = -300; x <= 300; x += 12) land.push(w.tables.height.at(x, z))
  return {places: sum(w.places.map(p => [p.key.length, ...p.place(0, 0), ...p.place(10, 0)])), ring: sum(w.ways[0].points), wonders: sum(w.wonders.map(q => [...q.at, q.turn ?? 0])), ways: sum(w.ways.map(v => v.points)), height: sum(land), trails: sum(w.trails.all.map(t => t.points.map(p => [p.x, p.y, p.z])))}
}
setTimeout(() => { console.log('That took too long.'); process.exit(1) }, 540000).unref(); const from = +(b ?? 1), to = +(c ?? 99), file = `${a}/${how}-${from}.json`, all = {}; mkdirSync(a, {recursive: true})
if (how === 'node') for (let n = from; n <= to; n++) all[n] = await sums(n, new URL('../nine/game/', import.meta.url).href)
else {
  await import('./help.mjs'); const {chromium, firefox} = await import('playwright-core'), root = resolve('nine/game'), types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'}
  // The page itself loads the valley: in Firefox, what is loaded through the debugger never arrives. And there is only one page then, because Firefox stops working in all that nobody sees.
  const server = createServer(async (q, r) => { const f = resolve(root, new URL(q.url, 'http://x').pathname.slice(1)); if (q.url === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(`<!doctype html><title>alike</title><script type="module">window.sums = ${sums}</script>`) } try { if (!f.startsWith(root + '/')) throw 0; const body = await readFile(f); r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(body) } catch { r.writeHead(404); r.end() } }); await new Promise(done => server.listen(0, '127.0.0.1', done))
  const browser = how === 'firefox' ? await firefox.launch() : await chromium.launch({channel: 'chrome', chromiumSandbox: true}), nights = Array.from({length: to - from + 1}, (_, i) => from + i)
  try { await Promise.all(Array.from({length: Math.min(how === 'firefox' ? 1 : 8, nights.length)}, async (_, k) => { const page = await browser.newPage(); page.on('pageerror', e => console.log('MISTAKE', String(e.stack ?? e).slice(0, 300))); await page.goto(`http://p${k}.localhost:${server.address().port}/`); while (nights.length) { const n = nights.shift(); all[n] = await page.evaluate(n => window.sums(n, '/'), n) } })) } finally { await browser.close(); server.close() }
}
writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(all).sort((p, q) => p[0] - q[0])))); console.log(`${Object.keys(all).length} nights, ${how}`)
