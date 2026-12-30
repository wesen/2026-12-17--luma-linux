// What may a rule for a crowd do with its neighbors? Every way of writing it that a reader has tried, once in a table and once with objects that all look at the same moment.
// node test/loops20.mjs       says for each: a table and equal, or why not
import * as R from '../site/lib/reverie.js'
import { Together, Tables } from '../site/lib/tables.js'
await R.compiler()
const { part, scatter, place, compile, reader, match, toward, away, wander, seek, noise } = R, NOBODY = { at: { x: 99, y: 0, z: 99 }, on: false }
const RULES = {
  'count, with .length': ({ self, near }) => { self.n = near('mote', 2).length },
  'count, in a loop': ({ self, near }) => { let s = 0; for (const other of near('mote', 2)) s++; self.n = s },
  'a sum': ({ self, near }) => { let s = 0; for (const { far } of near('mote', 2)) s += 2 - far; self.n = s },
  'a sum behind an if': ({ self, near }) => { let s = 0; for (const { self: { at } } of near('mote', 2)) if (at.x > self.at.x) s += at.x - self.at.x; self.n = s },
  'a sum on self': ({ self, near }) => { self.n = 0; for (const { far } of near('mote', 2)) self.n += far },
  'the largest': ({ self, near }) => { let best = -10; for (const other of near('mote', 2)) best = Math.max(best, other.self.at.x); self.n = best },
  'the largest, with an if': ({ self, near }) => { let best = -10; for (const other of near('mote', 2)) if (other.self.at.x > best) best = other.self.at.x; self.n = best },
  'the smallest': ({ self, near }) => { let best = 10; for (const { far } of near('mote', 2)) best = Math.min(best, far); self.n = best },
  'the nearest': ({ self, near }) => { const [first] = near('mote', 2); self.n = first ? first.far : 9 },
  'something of the nearest': ({ self, near }) => { self.n = near('mote', 2)[0]?.self.at.x ?? 0 },
  'the nearest that …': ({ self, near }) => { self.n = near('mote', 2).find(o => o.self.at.x > self.at.x)?.far ?? 9 },
  'a flag': ({ self, near }) => { let found = 0; for (const other of near('mote', 2)) if (other.self.at.x > self.at.x) found = 1; self.n = found },
  'a flag, true or false': ({ self, near }) => { let found = false; for (const other of near('mote', 2)) if (other.self.at.x > self.at.x) found = true; self.n = found ? 1 : 0 },
  'a flag with ||': ({ self, near }) => { let found = false; for (const other of near('mote', 2)) found = found || other.self.at.x > self.at.x; self.n = found ? 1 : 0 },
  'a flag with &&': ({ self, near }) => { let all = true; for (const other of near('mote', 2)) all = all && other.self.at.x > self.at.x; self.n = all ? 1 : 0 },
  'two flags': ({ self, near }) => { let left = false, right = false; for (const { self: { at } } of near('mote', 2)) { if (at.x < self.at.x) left = true; if (at.x > self.at.x) right = true } self.n = (left ? 1 : 0) + (right ? 2 : 0) },
  'a flag with a number of its own': ({ self, near }) => { let k = 1; for (const { far } of near('mote', 2)) if (far < 1) k = self.at.x; self.n = k },
  '.some': ({ self, near }) => { self.n = near('mote', 2).some(o => o.self.at.x > self.at.x) ? 1 : 0 },
  '.every': ({ self, near }) => { self.n = near('mote', 2).every(o => o.self.at.x > self.at.x) ? 1 : 0 },
  '.filter and .length': ({ self, near }) => { self.n = near('mote', 2).filter(o => o.self.at.x > self.at.x).length },
  '.reduce': ({ self, near }) => { self.n = near('mote', 2).reduce((s, o) => s + o.far, 0) },
  '.forEach': ({ self, near }) => { let s = 0; near('mote', 2).forEach(({ far }) => { s += far }); self.n = s },
  '.map and .reduce': ({ self, near }) => { self.n = near('mote', 2).map(o => o.far * 2).reduce((s, v) => s + v, 0) },
  'alone': ({ self, near }) => { if (near('mote', 1.5).length === 0) self.n = 1 },
  'the largest from nothing': ({ self, near }) => { let best = -Infinity; for (const o of near('mote', 2)) best = Math.max(best, o.self.at.x); self.n = best > self.at.x ? 1 : 0 },
  'flying together': match('mote', 2, 1), 'going to somebody': toward('mote', 2, 3), 'keeping away': away('mote', 1, 6), 'wandering': wander(2),
  // These need more than a table can do, and have to say so.
  'NO the last neighbor': ({ self, near }) => { let last = 0; for (const { far } of near('mote', 2)) last = far; self.n = last },
  'NO break': ({ self, near }) => { let s = 0; for (const { far } of near('mote', 2)) { if (far > 1) break; s++ } self.n = s },
  'NO return': ({ self, near }) => { for (const { far } of near('mote', 2)) if (far < 1) return { x: 1, z: 0 } },
  'NO the second nearest': ({ self, near }) => { self.n = near('mote', 2)[1]?.far ?? 9 },
  'NO random numbers': ({ self, rng }) => { self.n = rng(1) },
  'NO a text': ({ self }) => { self.mood = 'angry' },
  'NO taking away': ({ self, near, world }) => { if (near('mote', .1).length) world.remove(self.node) },
  'NO putting something there': ({ self, world }) => { if (self.n > 9) world.spawn(part('x'), { at: self.at }) },
  'NO a signal': ({ self, send }) => { if (self.n > 9) send('here', self.at) },
  'NO writing to a neighbor': ({ self, near }) => { for (const { self: other } of near('mote', 1)) other.n += 1 },
}
let bad = 0; const only = process.argv[2]
for (const [name, rule] of Object.entries(RULES)) {
  if (only && !name.includes(only)) continue
  const make = (Kind, choices = {}) => { const p = part('box').emit(part('mote').state({ n: 0 }).act(rule), scatter(60, { radius: 4 })), w = place('Ash Hollow').ground(0), s = R.stateOf(w); return new Kind(compile(p, { seed: 3, ground: 0 }), { height: reader(0), land: 0, water: -Infinity, choices }) }
  const T = make(Tables, { without: ['four at once'] }), O = make(Together); let off = 0, why = null
  try { for (let k = 0; k < 40; k++) { T.tick(1 / 60, NOBODY); O.tick(1 / 60, NOBODY) } why = T.left[0]?.why ?? null
    const a = T.graph.find('mote').map(n => n.self), b = O.graph.find('mote').map(n => n.self); a.forEach((p, i) => { const q = b[i]; off = Math.max(off, Math.abs(+p.n - +q.n) / (1 + Math.abs(+q.n)), Math.abs(p.at.x - q.at.x), Math.abs(p.at.z - q.at.z)) }) } catch (e) { why = 'ERROR ' + e.message }
  const no = name.startsWith('NO'), ok = no ? why && !why.startsWith('ERROR') : !why && off < 1e-9; if (!ok) bad++
  console.log(ok ? 'ok  ' : 'BAD ', name.padEnd(34), why ? why.slice(0, 170) : `table, off by ${off.toPrecision(2)}`)
}
console.log(bad ? `${bad} are not as they should be` : 'all as they should be'); process.exit(bad ? 1 : 0)
