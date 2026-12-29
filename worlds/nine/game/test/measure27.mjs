// node test/measure27.mjs : how long do the nine lines of section "What does the compiler make of it?" take, as written, melted, and four at a time? The answers go into checks/measured27.json.
// Everything else that the computer does only makes a run longer. So each of them is done many times, and the shortest one counts. The clock is the processor time of this program, because others may use the machine as well.
import fs from 'node:fs'
import '../site/lib/melt.js'
import { islet } from '../site/lib/islet.js'

const page = islet.only('sea', 'height', 'water', 'brook', 'wind', 'drift', 'kind', 'trees', 'mushrooms'), SIZES = { 80: [80, 128], 400: [400, 641] }, WAYS = ['written', 'js', 'four'], ASKED = ['kind', 'trees', 'mushrooms']
const clock = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000 }
const file = new URL('../checks/measured27.json', import.meta.url), kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, out = { date: new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10), turn: {}, all: {} }
const least = Number(process.argv[2] ?? 6)          // seconds for each of them
for (const [wide, size] of Object.entries(SIZES)) for (const by of WAYS) {
  const p = page.size(...size), begun = Date.now(); let turn = Infinity, all = Infinity, n = 0
  // A turn of the wind: a new value each time, so that nothing lies in the store already.
  let world = p.make({ wind: 250 }, { by }); for (const a of ASKED) world.get(a)
  for (; Date.now() - begun < 1000 * least || n < 5; n++) { const next = world.change({ wind: 250 + (n + 1) * .37 % 40 }), t = clock(); for (const a of ASKED) next.get(a); turn = Math.min(turn, clock() - t); world = next; if (global.gc && n % 20 === 0) global.gc() }
  // Everything: a page that nobody has seen before, because the seed is another one.
  const since = Date.now(); for (let k = 0; Date.now() - since < 1000 * least || k < 3; k++) { const w = p.seed(500 + k).make({}, { by }), t = clock(); for (const a of ASKED) w.get(a); all = Math.min(all, clock() - t) }
  const nice = v => +v.toPrecision(3); (out.turn[wide] ??= {})[by] = nice(Math.min(turn, kept.turn?.[wide]?.[by] ?? Infinity)); (out.all[wide] ??= {})[by] = nice(Math.min(all, kept.all?.[wide]?.[by] ?? Infinity))
  console.log(`${wide} m, ${by}: a turn of the wind ${turn.toFixed(2)} ms (${n} times), everything ${all.toFixed(1)} ms`)
}
// The whole islet but its small plants, as it is written: for the sections about order and change. one: one degree of wind.
{ const p = islet.without('green'), all = w => { for (const l of p.lines) w.get(l.name) }, t = [Infinity, Infinity]; for (let k = 0, since = Date.now(); Date.now() - since < 1500 * least || k < 5; k++) { const w = p.seed(142 + 1000 * k).make({}, { by: 'written' }), a = clock(); all(w); const b = clock(), v = w.change({ wind: 251 }); all(v); const c = clock(); t[0] = Math.min(t[0], b - a); t[1] = Math.min(t[1], c - b) }
  const nice = (v, was) => +Math.min(v, was ?? Infinity).toPrecision(3); out.islet = { lines: p.lines.length, all: nice(t[0], kept.islet?.all), one: nice(t[1], kept.islet?.one) }; console.log(`the islet as written: everything ${t[0].toFixed(1)} ms, one degree ${t[1].toFixed(1)} ms`) }
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out))
