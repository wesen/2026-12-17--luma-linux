// The statistics of chapter 13: many searches for many bodies. They take many minutes, so they are worked out once and written down in
// facts13.json:   node checks/facts13.mjs         Whatever stands there already is kept. After a change of the physics, the grammar or the
// search, delete the file first. checks/ch13.mjs compares the text with it, and works out some of the entries again.
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
const { kit, measure, tune, swing, walking } = R
export const body = seed => kit.foundling({ seed }), limits = swing.limits, quick = { ...limits, rate: [.2, 3] }
export const TWELVE = [5, 102, 17, 9, 28, 60, 34, 66, 26, 8, 4, 30], RACE = 22          // RACE: the body with which "Twenty rounds" begins
export const WAYS = { throwing: t => t.chance(), climb: t => t.climb(), evolve: t => t.evolve(), 'two parents': t => t.evolve({ mix: true }), 'throwing 720': t => t.chance().tries(720) }
const wrap = v => v - Math.floor(v), two = { next: [0, 1, 'round'], late: [0, 1, 'round'] }
// The land of the islands, measured at 48 x 48 places. Between them the scores are mixed, as in site/plays/scoreland.js.
let grid = null
export const onLand = ({ next, late }) => {
  const C = 48; if (!grid) { const b = body(5), wish = n => { const m = measure(b, n); return m.far * m.upright - 2 * m.effort }, best = tune(limits).tries(300).wish(wish).values; grid = Array.from({ length: C * C }, (_, k) => wish({ ...best, next: k % C / C, late: Math.floor(k / C) / C })); grid.top = Math.max(...grid) }
  const x = wrap(next) * C, y = wrap(late) * C, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, at = (i, j) => grid[j % C * C + i % C]
  return ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v) / grid.top
}
export const item = {
  // How many times its usual height does a body get, if some point of it should get far?
  tall: k => tune({ tall: [.5, 6], ...limits }).tries(300).wish(({ tall, ...n }) => measure(kit.foundling({ seed: k, tall }), n, { seconds: 4 }).top).values.tall,
  // How upright was the winner at the worst moment, if only the distance counts? With the wide limit for rate, and with the narrow one.
  back: k => { const b = body(k); return measure(b, tune(quick).tries(300).wish(n => measure(b, n).far).values).upright },
  narrow: k => { const b = body(k); return measure(b, tune(limits).tries(300).wish(n => measure(b, n).far).values).upright },
  // How far away from the start is a body 40 seconds after its test? turn is how many degrees cost one meter.
  after: (test, turn, k) => { const b = body(k), v = tune(limits).tries(240).wish(walking(b, { seconds: test + 1, turn })).evolve().values, { path } = measure(b, v, { seconds: test + 41 }), [p, q] = [path[0], path.at(-1)]; return Math.hypot(q[0] - p[0], q[2] - p[2]) },
  method: (name, k, seed) => WAYS[name](tune(limits).tries(240).wish(walking(body(k)))).seed(seed).score,
  // A search for two numbers on the land of the islands, with as many tries as ten generations have.
  land: (name, seed) => WAYS[name](tune(two).tries(186).wish(onLand)).seed(seed).score,
}
const count = n => Array.from({ length: n }, (_, k) => k + 1), short = v => +v.toFixed(4), file = new URL('./facts13.json', import.meta.url)
export const TESTS = { '5 free': [5, Infinity], '10 free': [10, Infinity], '20 free': [20, Infinity], '5 price': [5, 30] }
if (process.argv[1]?.endsWith('facts13.mjs')) {
  const facts = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, mean = l => l.reduce((a, b) => a + b, 0) / l.length
  const save = () => fs.writeFileSync(file, JSON.stringify(facts, null, 1).replace(/\n\s+(-?[\d.]+)/g, ' $1').replace(/\n\s+\]/g, ' ]')), fill = (at, name, list) => { if (at[name]) return; at[name] = list().map(short); save(); console.log(name, 'done') }
  for (const n of ['tall', 'back', 'narrow']) fill(facts, n, () => count(20).map(k => item[n](k)))
  facts.after ??= {}; for (const [n, [test, turn]] of Object.entries(TESTS)) fill(facts.after, n, () => TWELVE.map(k => item.after(test, turn, k)))
  facts.land ??= {}; for (const n of ['throwing', 'climb', 'evolve']) fill(facts.land, n, () => count(200).map(s => item.land(n, s)))
  facts.race ??= {}; for (const n of ['throwing', 'climb', 'evolve']) fill(facts.race, n, () => count(20).map(s => item.method(n, RACE, s)))
  facts.method ??= {}; for (const n of Object.keys(WAYS)) { facts.method[n] ??= {}; for (const k of count(16)) fill(facts.method[n], k, () => count(10).map(s => item.method(n, k, s))) }
  const all = n => Object.values(facts.method[n]).flat(), beats = n => all(n).filter((v, i) => v > all('throwing')[i]).length
  console.log('tall > 4:', facts.tall.filter(v => v > 4).length, '| on the back:', facts.back.filter(v => v < 0).length, '| upright with the narrow limit:', facts.narrow.filter(v => v > 0).length, 'over 0.5:', facts.narrow.filter(v => v > .5).length)
  console.log('under 15 m:', Object.entries(facts.after).map(([n, l]) => `${n} ${l.filter(v => v < 15).length}`).join(', ')); console.log('land, 90%:', Object.entries(facts.land).map(([n, l]) => `${n} ${l.filter(v => v >= .9).length}`).join(', '))
  console.log('race:', Object.entries(facts.race).map(([n, l]) => `${n} ${mean(l).toFixed(2)} (${Math.min(...l).toFixed(1)} to ${Math.max(...l).toFixed(1)})`).join(', ')); for (const n of Object.keys(WAYS)) console.log(n.padEnd(13), mean(all(n)).toFixed(3), 'better than throwing in', beats(n), 'of 160')
}
