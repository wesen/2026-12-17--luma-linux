// The wire between two worlds is cut for some seconds, and both visitors plant a flower in this time. Where are the flowers afterwards, and are the worlds the same?
// node test/cut23.mjs            and a latecomer who plants something before the copy of the older world has arrived
import '../site/lib/even.js'
import * as R from '../site/lib/reverie.js'
await R.compiler()
const { part, place, share, wire, kit, flora, points, scatter, hills, stateOf, compile, reader } = R, land = hills({ size: 15, height: 1, seed: 12 })
const fanneck = kit.fanneck().act(({ self, near, rng }) => { const [who] = near('traveler', 2.8); if (who) self.goal = { x: self.at.x - 3 * who.to.x, z: self.at.z - 3 * who.to.z }; else if (!self.goal && rng() < .01) self.goal = { x: rng(-7, 7), z: rng(-9, 1) } }, R.seek({ speed: 1.2 }))
const scene = part('clearing').emit(fanneck, scatter(3, { radius: 4, apart: 2 }).move(0, 0, -4)), where = place('Vermilion Basin').ground(land)
const couple = (more = {}) => { let T = 0; const w = wire({ delay: 100, vary: 20, ...more }); w.now = () => T; const garden = share(scene, where).visitors(2).things({ flower: flora.posy }).later(6).over(w), worlds = []
  const enter = (name, older) => { const s = stateOf(garden), W = stateOf(garden.place), g = compile(garden.part, { seed: W.seed, ground: W.ground, habitat: W.habitat }), o = share.from({ ...s, memo: {}, me: name, name, older, clock: () => T + older * 17 }).open(g, { height: reader(W.ground), land: W.ground, water: -Infinity }); worlds.push(o); return o }
  return { w, worlds, enter, go: seconds => { for (const end = T + 1000 * seconds; T < end; T += 1000 / 60) for (const o of worlds) o.tick(1 / 60) } } }
const same = (a, b) => { const m = [...a.prints.keys()].filter(k => b.prints.has(k) && k < Math.min(a.made, b.made) - 90); return { n: m.length, same: m.filter(k => a.prints.get(k) === b.prints.get(k)).length } }, rows = []
for (const seconds of [2, 5, 5.5, 6, 8, 12, 30]) {
  const c = couple(), a = c.enter('anna', -1); c.go(4); const b = c.enter('ben', 0); c.go(6); const plant = (o, x) => o.do('put', { thing: 'flower', at: { x, z: 2 }, turn: 0 })
  c.w.cut = true; c.go(.1); plant(a, -1); plant(b, 1); c.go(seconds - .1); const during = [a.added.size, b.added.size]; c.w.cut = false; c.go(15); const s = same(a, b), places = o => [...o.added.values()].map(r => r.x).sort((p, q) => p - q).join(' and ')
  rows.push({ seconds, during, after: [a.added.size, b.added.size], at: places(a) === places(b) ? places(a) : 'DIFFERENT', prints: s.n, same: s.same, again: [a.stats.redone ?? 0, b.stats.redone ?? 0], seats: [a.here.length, b.here.length] })
}
// And whoever comes later, and plants something at once
{ const c = couple(), a = c.enter('anna', -1); c.go(20); const b = c.enter('ben', 0); c.go(.6); b.do('put', { thing: 'flower', at: { x: 1, z: 2 }, turn: 0 }); const before = b.born.id; c.go(12); const s = same(a, b); rows.push({ latecomer: true, before, after: [a.added.size, b.added.size], prints: s.n, same: s.same, again: b.stats.redone ?? 0 }) }
for (const r of rows) console.log(JSON.stringify(r))
const good = rows.every(r => r.after[0] === r.after[1] && r.after[0] === (r.latecomer ? 1 : 2) && r.same === r.prints && r.prints > 5); console.log(good ? 'every flower is in both worlds: ok' : 'NOT as it should be'); process.exit(good ? 0 : 1)
