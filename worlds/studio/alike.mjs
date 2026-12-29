// Does every browser see the same valley? Plans the valleys of some nights and writes down short sums of what came out, stage by stage. From worlds/:
//   node studio/alike.mjs <folder> [first night] [last night]                              in Node: <folder>/node-<first>.json
//   node studio/alike.mjs <folder> [first] [last] shaken-<number>                          in Node, but the last digit of whatever sin, hypot, pow, a ** b and the others say is wrong by chance: <folder>/shaken-<number>-<first>.json.
//                                                                                          Every browser has last digits of its own. A valley that stands this stands all of them. The number chooses the chance.
//   studio/far.sh studio/alike.mjs ../tmp/<folder> [first] [last] chrome|firefox           in a browser: <folder>/chrome-<first>.json
//   node studio/alike.mjs compare <file> <file>                                          which nights differ, and in which stage first
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {createRequire, registerHooks} from 'node:module'
import {extname, resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {availableParallelism} from 'node:os'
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
// Shaken: in half of all cases the number just above or just below the right one.
function shake(seed) {
  let h = seed * 2654435761 | 1; const F = new Float64Array(1), B = new BigInt64Array(F.buffer), near = v => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; if (!Number.isFinite(v) || v === 0 || h & 1 || Number.isInteger(v)) return v; F[0] = v; B[0] += h & 2 ? 1n : -1n; return F[0] }
  for (const k of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log2', 'log10', 'hypot', 'pow', 'tanh', 'cbrt']) { const f = Math[k]; Math[k] = (...v) => near(f(...v)) }
  // a ** b as well, in every file of the game, but not squares: they are the same everywhere.
  globalThis.shaken = (a, b) => b === 2 ? a * a : near(a ** b); const {transformSync} = createRequire(new URL('../nine/game/', import.meta.url))('esbuild')
  registerHooks({load(url, about, next) { const made = next(url, about); if (!url.includes('/nine/game/site/lib/') || !String(made.source).includes('**')) return made; const {code} = transformSync(String(made.source), {supported: {'exponent-operator': false}}); return {...made, source: code.replace(/(__pow\d* = )Math\.pow/, '$1globalThis.shaken')} }})
}
if (how === 'node' || how.startsWith('shaken')) {
  const many = to - from + 1, crew = Math.min(many, Math.ceil(availableParallelism() / 2))
  if (many < 9 || process.env.ALONE) { if (how !== 'node') shake(+how.split('-')[1] || 1); for (let n = from; n <= to; n++) all[n] = await sums(n, new URL('../nine/game/', import.meta.url).href) }
  else await Promise.all(Array.from({length: crew}, (_, k) => new Promise((done, no) => {
    const x = from + Math.floor(many * k / crew), y = from + Math.floor(many * (k + 1) / crew) - 1; if (y < x) return done(); const p = spawn(process.execPath, ['--no-warnings', import.meta.filename, `${a}/part-${how}`, x, y, how], {stdio: ['ignore', 'ignore', 'inherit'], env: {...process.env, ALONE: '1'}}); p.on('exit', code => { if (code) return no(Error(`nights ${x} to ${y} failed`)); Object.assign(all, JSON.parse(readFileSync(`${a}/part-${how}/${how}-${x}.json`))); done() })
  })))
}
else {
  await import('./help.mjs'); const {chromium, firefox} = await import('playwright-core'), root = resolve('nine/game'), types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'}
  // The page itself loads the valley: in Firefox, what is loaded through the debugger never arrives. And there is only one page then, because Firefox stops working in all that nobody sees.
  const server = createServer(async (q, r) => { const f = resolve(root, new URL(q.url, 'http://x').pathname.slice(1)); if (q.url === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(`<!doctype html><title>alike</title><script type="module">window.sums = ${sums}</script>`) } try { if (!f.startsWith(root + '/')) throw 0; const body = await readFile(f); r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(body) } catch { r.writeHead(404); r.end() } }); await new Promise(done => server.listen(0, '127.0.0.1', done))
  const browser = how === 'firefox' ? await firefox.launch() : await chromium.launch({channel: 'chrome', chromiumSandbox: true}), nights = Array.from({length: to - from + 1}, (_, i) => from + i)
  try { await Promise.all(Array.from({length: Math.min(how === 'firefox' ? 1 : 8, nights.length)}, async (_, k) => { const page = await browser.newPage(); page.on('pageerror', e => console.log('MISTAKE', String(e.stack ?? e).slice(0, 300))); await page.goto(`http://p${k}.localhost:${server.address().port}/`); while (nights.length) { const n = nights.shift(); all[n] = await page.evaluate(n => window.sums(n, '/'), n) } })) } finally { await browser.close(); server.close() }
}
writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(all).sort((p, q) => p[0] - q[0])))); console.log(`${Object.keys(all).length} nights, ${how}`)
