// The times of chapter 20, measured once and kept in checks/measured20.json: the least of many tries, because whatever else the computer does only makes it longer.     node test/measure20.mjs
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { swarm, runs, NOBODY } from '../site/plays/crowd20.js'
import { partAndPlace } from '../site/lib/judge.js'
await R.compiler()
const cpu = f => { const a = performance.now(); f(); return performance.now() - a }
// ms for one step. A swarm becomes denser and looser again while it flies, so all programs are measured at the same moment of its life: after one second, and always from there.
// Before that, the program runs for a while, because the browser translates it once more when it has seen it run.
const step = (run, { first = 60, warm = 600, rounds = 24, least = 12 } = {}) => {
  for (let k = 0; k < first; k++) run.tick(1 / 60, NOBODY); const was = run.save(), some = n => cpu(() => { for (let k = 0; k < n; k++) run.tick(1 / 60, NOBODY) }) / n
  let t = 0, n = 1; for (const t0 = performance.now(); performance.now() - t0 < warm;) { run.back(was); t = some(n); n = Math.max(1, Math.min(40, Math.ceil(least / t))) }
  let best = Infinity; for (let r = 0; r < rounds; r++) { run.back(was); some(1); best = Math.min(best, some(n)) } return +best.toPrecision(3)
}
const demo = name => { let s; new Function(...Object.keys(R), 'show', `{${fs.readFileSync(`src/demos/${name}.js`, 'utf8')}\n}`)(...Object.values(R), (a, b) => s = partAndPlace(a, b)); return s }
const out = { date: '2026-12-23', swarm: {}, passes: {}, pose: {}, compile: {} }
for (const n of [160, 1000, 5000, 10000]) { const [world, where] = swarm(R, n), t = R.tables(world, where), row = out.swarm[n] = {}
  row.objects = step(runs(R, world, where), n > 1000 ? { rounds: 6 } : {}); row.table = step(runs(R, t.without('four at once'), where), {}); const run = runs(R, t, where); row.four = step(run); const p = cpu(() => { for (let k = 0; k < 200; k++) run.poses(k) }) / 200; row.pose = +p.toPrecision(2); console.log(n, row) }
for (const [name, kind] of [['lake20-1', 'spark'], ['buds-1', 'bud'], ['trek-1', 'marcher'], ['flyway-2', 'bird']]) { const s = demo(name), all = {}; const run = runs(R, s.tables); all.all = step(run); const T = run.tables.find(t => t.name === kind); all.rows = T.n; all.boxes = [T.told[0].before, T.told.at(-1).after]; all.changes = T.changes.length; let p = Infinity; for (let r = 0; r < 5; r++) p = Math.min(p, cpu(() => { for (let k = 0; k < 100; k++) run.poses(k) }) / 100); all.pose = +p.toPrecision(2)
  for (const pass of ['known columns', 'what stands still', 'one search', 'a few', 'smaller', 'share', 'once', 'four at once']) all[pass] = step(runs(R, s.tables.without(pass))); out.passes[name] = all; console.log(name, all) }
// The birds of the lake, as objects and as rows, for some positions of the slider.
{ const at = (name, birds) => { let q; new Function(...Object.keys(R), 'show', `{${fs.readFileSync(`src/demos/${name}.js`, 'utf8').replace(/value: \d+ }/, `value: ${birds} }`)}\n}`)(...Object.values(R), (a, b) => q = partAndPlace(a, b)); return q }
  out.birds = {}; for (const n of [300, 1500]) { const s = at('flyway-1', n); out.birds['objects ' + n] = step(runs(R, s.part, s.where), {}) } for (const n of [5000, 10000]) { const s = at('flyway-2', n); out.birds['rows ' + n] = step(runs(R, s.tables), { first: 200 }) } console.log(out.birds) }
// The pieces of the small animals in the valley, placed as before: copy by copy, each with its matrix, and with a call of its lambda if it has one.
{ const s = demo('trek-1'), run = runs(R, s.part, s.where), mul = (a, b) => { const m = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[4 * c + r] = a[r] * b[4 * c] + a[r + 4] * b[4 * c + 1] + a[r + 8] * b[4 * c + 2] + a[r + 12] * b[4 * c + 3]; return m }, inverse = m => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C, R = [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); return [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, -(R[0] * x + R[3] * y + R[6] * z), -(R[1] * x + R[4] * y + R[7] * z), -(R[2] * x + R[5] * y + R[8] * z), 1] }
  const refresh = (n, from) => { if (from) n.from = from(n); const before = n.matrix; n.matrix = run.graph.settle(n); for (const l of n.lines) for (const kid of l.kids) { kid.local ??= mul(inverse(before), kid.from); refresh(kid, k => mul(n.matrix, k.local)) } }, all = run.graph.find('marcher'); for (let k = 0; k < 5; k++) all.forEach(n => refresh(n)); let best = Infinity; for (let r = 0; r < 6; r++) best = Math.min(best, cpu(() => { for (let k = 0; k < 4; k++) all.forEach(n => refresh(n)) }) / 4); out.placed = +best.toPrecision(2); console.log('placing the pieces of', all.length, 'as before:', out.placed) }
// The search for cells of several sizes.
{ const { crowd } = await import('../site/plays/cells20.js'), c = crowd(R.random), S = [.5, .7, 1, 1.9, 2, 3], best = {}; for (let r = 0; r < 25; r++) for (const s of r % 2 ? S : [...S].reverse()) best[s] = Math.min(best[s] ?? 1e9, c.time(s, 1, 4)); out.cells = Object.fromEntries(S.map(s => [s, +best[s].toPrecision(3)])); console.log('cells', out.cells) }
{ const { START, SLOW } = await import('../site/plays/tinyswarm20.js'), made = code => { let given; new Function('random', 'draw', code)(R.random, x => { given = x }); return given }, time = (s, n) => { let best = Infinity; for (let k = 0; k < 20; k++) s.step(1 / 60, 1); for (let r = 0; r < 6; r++) best = Math.min(best, cpu(() => { for (let k = 0; k < n; k++) s.step(1 / 60, 1) }) / n); return +best.toPrecision(3) }; out.tiny = { cells: time(made(START), 20), all: time(made(SLOW), 2) }; console.log(out.tiny) }
{ const t = R.tables(...swarm(R, 160)); let best = Infinity; for (let k = 0; k < 6; k++) { const r = runs(R, t.without()); best = Math.min(best, cpu(() => r.tick(1 / 60, NOBODY))) } out.compile.swarm = +best.toPrecision(2) }
fs.writeFileSync('checks/measured20.json', JSON.stringify(out, null, 1)); console.log(out.compile)
