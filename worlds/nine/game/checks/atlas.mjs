// The large world: does it keep what its plan promises? Nothing in here says whether it is beautiful. It says that one can walk through it.
// node checks/atlas.mjs            with FAST=1 only the usual world, without the ends of all options
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { atlas, ranges } from '../site/lib/atlas.js'
import { hash, reader, kindOf } from '../site/lib/core.js'
import { floorBelow } from '../site/lib/ways.js'
import { GENTLE, STEEP } from '../site/lib/trails.js'
import { ledge, outer, inner, SPIRAL, onLedge } from '../site/lib/whorl.js'

const say = [], round = (v, k = 1) => Math.round(v * 10 ** k) / 10 ** k
// Everything that makes a world this world, as one number.
const markOf = w => hash([w.tables.height.v.filter((_, i) => i % 997 === 0).map(v => Math.round(v * 1e4)).join(), JSON.stringify(w.ways.map(q => q.points.filter((_, i) => i % 9 === 0))), JSON.stringify(w.wonders.map(q => q.at)), JSON.stringify(w.vistas.map(q => q.from))].join('|'))

// ---- The same number, the same world.
const world = atlas({ seed: 7 }), again = atlas({ seed: 7 }), other = atlas({ seed: 8 })
assert.equal(markOf(world), markOf(again)); assert.notEqual(markOf(world), markOf(other)); assert.deepEqual(atlas.options.regions, {})

// ---- The numbers of the plan.
const regionOf = Object.fromEntries(world.regions.map(r => [r.key, r])), land = reader(world.land)
assert.equal(world.regions.length, 10); assert.equal(new Set(world.regions.map(r => r.title)).size, 10)
for (const [key, x, z, low, high] of [['landing', 10, 165, -1, 7], ['fen', 115, 120, -1.8, 2], ['forest', 150, 5, 5, 16], ['terraces', 95, -115, 10, 36], ['throat', 0, -140, -3, 38], ['hollow', -2, -77, -8, 32], ['whorl', 0, 0, 10, 86], ['yard', -115, -110, 5, 17], ['moor', -155, 0, 16, 30], ['sands', -100, 125, 0, 9]]) {
  const r = regionOf[key]; assert.deepEqual(r.at, [x, z], key); let least = 99, most = -99, sum = 0, n = 0
  for (let a = 0; a < 24; a++) for (const f of [.1, .35, .6]) { const X = x + Math.sin(a) * r.radius * f, Z = z + Math.cos(a) * r.radius * f, y = land(X, Z); least = Math.min(least, y); most = Math.max(most, y); sum += y; n++ }
  assert(least >= low - 1.5 && most <= high + 1.5, `${key} lies between ${round(least)} and ${round(most)}, and should lie between ${low} and ${high}`); say.push(`${key} ${round(least)}…${round(most)}`)
}
// The shell: a hundred meters wide, 84 high, three and a half turns, and nowhere steeper than 14 percent.
assert.equal(2 * outer(0), 100); assert.equal(ledge(SPIRAL.turns), 84); assert.equal(SPIRAL.turns, 3.5)
{ let long = 0, worst = 0; for (let t = 0; t < 3.5; t += .01) { const a = onLedge(t, .5), b = onLedge(t + .01, .5), d = Math.hypot(b[0] - a[0], b[2] - a[2]); long += d; worst = Math.max(worst, (b[1] - a[1]) / d) } assert(worst < .15, `the ledge climbs ${worst}`); assert(inner(3.4) < outer(3.4) - 3.5); say.push(`ledge ${Math.round(long)} m, ${round(100 * worst)} %`) }

// ---- The ways. how says for every point how one goes there.
const LIMIT = { path: GENTLE + .035, stair: STEEP + .1, boards: .3, bridge: .3, tunnel: .24, pipe: .24, stones: .5, cave: .76, log: .3, ride: 1 }, LADDER = 1.45          // on a hidden way one may have to climb, but nobody has to jump
// jumps: so many points may be wrong by at most two meters. Where the reader has exchanged regions, one may have to jump here and there.
function walkable(w, name, jumps = 0) {
  const f = reader(w.land), none = () => []; let long = 0
  for (const way of w.ways) {
    const { points: P, how, key, kind } = way; assert(P.length > 10, key); assert.equal(P.length, how.length)
    for (let i = 1; i < P.length; i++) {
      const [ax, ay, az] = P[i - 1], [x, y, z] = P[i], d = Math.hypot(x - ax, z - az); long += d; const at = `${name}: ${key}, point ${i} of ${P.length} (${how[i]}) at ${round(x)}, ${round(y)}, ${round(z)}`
      assert(d < 1.75, `a gap of ${round(d)} m, ${at}`); if (kindOf(y) !== 'number' || Number.isNaN(y)) assert.fail(at)
      if (how[i] === 'ride' || how[i - 1] === 'ride') continue          // a boat, or the basket on its rope
      assert(y > (how[i] === 'stones' ? -.16 : .1), `under water, ${at}`)
      if (i > 1) { const [bx, by, bz] = P[i - 2], e = d + Math.hypot(ax - bx, az - bz), s = Math.abs(y - by) / Math.max(.5, e), most = Math.max(kind === 'hidden' ? LADDER : 0, ...[0, 1, 2].map(k => LIMIT[how[i - k]])); assert(s <= most || jumps-- > 0 && s < 2.5, `climbs ${round(s, 2)} where ${most} is allowed, ${at}`) }
      // Whoever stands there has a floor under the feet, and it is the one that the way speaks of.
      const floor = floorBelow(w.land, x, z, y + .1, none).y, turns = i < 6 || i > P.length - 7 || how.slice(Math.max(0, i - 4), i + 5).some(h => h !== how[i]);          // where one turns off, the boards of the other way may still be under one foot
       assert(Math.abs(floor - y) < (turns || kind === 'hidden' && how[i] === 'stair' ? .85 : how[i] === 'stair' || how[i] === 'cave' ? kind === 'trodden' ? .55 : .66 : .42) || jumps-- > 0 && Math.abs(floor - y) < 2, `the floor lies at ${round(floor, 2)}, ${at}`)
    }
  }
  return long
}
const long = walkable(world, 'usual'); assert(long > 4500 && long < 8000, `${Math.round(long)} m of ways`); say.push(`ways ${Math.round(long)} m`)
assert(world.ring.seconds > 600 && world.ring.seconds < 1500); say.push(`ring ${round(world.ring.seconds / 60)} min`)
// Through all ten regions, and back to where it began.
{ const P = world.ways[0].points, seen = new Set(P.map(([x, , z]) => world.region(x, z))); for (const r of world.regions) assert(seen.has(r.key), `the ring does not come through ${r.key}`); assert(Math.hypot(P[0][0] - P.at(-1)[0], P[0][2] - P.at(-1)[2]) < 3)
  // Never straight for more than 25 meters: somewhere in every such stretch the way leaves the straight line by a hand's width at least. A bridge may be straight.
  const how = world.ways[0].how; let worst = 0; for (let i = 0; i + 26 < P.length; i++) { if (how.slice(i, i + 27).some(h => h === 'bridge' || h === 'pipe')) continue; const [ax, , az] = P[i], [bx, , bz] = P[i + 26], l = Math.hypot(bx - ax, bz - az); let off = 0; for (let k = 1; k < 26; k++) off = Math.max(off, Math.abs((P[i + k][0] - ax) * (bz - az) - (P[i + k][2] - az) * (bx - ax)) / l); if (off < .1) worst++ } assert(worst < 12, `${worst} straight stretches`) }

// ---- The net. In every region a branch that comes back, two trails and a hidden way, and each says what one could notice.
{ const of = key => world.ways.filter(w => w.region === key), ringAt = world.ways[0].points
  assert(world.ways[0].ring && world.ways.filter(w => w.ring).length === 1); for (const w of world.ways) { assert(['trodden', 'trail', 'hidden', 'ride'].includes(w.kind), `${w.key} is ${w.kind}`); if (!w.ring) { assert(w.clue?.endsWith('.'), `${w.key} has no clue`); assert(w.title, w.key); if (w.kind === 'hidden') assert(w.gift, `nothing is at the end of ${w.key}`) } }
  assert.equal(world.trails.left.length, 0, `not laid: ${world.trails.left}`)
  for (const r of world.regions) { const n = kind => of(r.key).filter(w => w.kind === kind).length; assert(n('trodden') >= 1, `no fork in ${r.key}`); assert(n('trail') >= (r.key === 'hollow' ? 1 : 2), `${n('trail')} trails in ${r.key}`); if (r.key !== 'yard') assert(n('hidden') >= 1, `no hidden way in ${r.key}`) }
  // Every fork asks something, and its branches come back to the ring somewhere else.
  assert(world.forks.length >= 20); for (const f of world.forks) { assert(f.branches.length >= 2 && f.branches.every(b => b.says), `the fork at ${f.key} does not ask anything`); assert(world.region(f.at[0], f.at[2])) }
  const on = [...new Set([...world.trails.stairs.flatMap(q => [q.i, q.to]), ...world.trails.all.flatMap(w => (w.ends ?? []).filter(e => e?.way === 'ring').map(e => e.i))])].sort((a, b) => a - b); let most = on[0] + ringAt.length - on.at(-1), where = 0; for (let i = 1; i < on.length; i++) if (on[i] - on[i - 1] > most) { most = on[i] - on[i - 1]; where = on[i - 1] } assert(most < 210, `for ${most} m of the ring, from ${where}, nobody can decide anything`)
  // How much of the land has no way at all?
  const near = new Set(); for (const w of world.ways) if (w.kind === 'trodden' || w.kind === 'trail') for (const [i, [x, , z]] of w.points.entries()) if (!['ride', 'bridge', 'pipe', 'cave'].includes(w.how[i])) { const r = w.kind === 'trodden' ? 6 : 2; for (let a = -r; a <= r; a += 2) for (let b = -r; b <= r; b += 2) if (a * a + b * b <= r * r) near.add(Math.round((x + a) / 2) * 1000 + Math.round((z + b) / 2)) }
  let all = 0, wild = 0; for (let x = -210; x <= 210; x += 2) for (let z = -210; z <= 210; z += 2) { if (!world.region(x, z) || land(x, z) < .1) continue; all++; if (!near.has(Math.round(x / 2) * 1000 + Math.round(z / 2))) wild++ } assert(wild / all > .6, `only ${Math.round(100 * wild / all)} % of the land has no way`)
  say.push(`${world.ways.length} ways, ${world.forks.length} forks, at most ${most} m without one, ${Math.round(100 * wild / all)} % of the land without a way`) }

// ---- The wonders. All ten landmarks of chapter 8 stand somewhere, far from each other, and whoever goes along the ways gets to all of them.
const marks = ['harp', 'village', 'garden', 'ship', 'choir', 'two', 'doors', 'down', 'flower', 'eye'], at = Object.fromEntries(world.wonders.map(w => [w.key, w]))
for (const k of marks) assert(at[k], k); assert(world.wonders.length >= 20)
let nearest = [1e9]; for (const a of marks) for (const b of marks) if (a < b) { const d = Math.hypot(at[a].at[0] - at[b].at[0], at[a].at[1] - at[b].at[1]); if (d < nearest[0]) nearest = [d, a, b] }
assert(nearest[0] >= 45, `${nearest[1]} and ${nearest[2]} are ${round(nearest[0])} m apart`); say.push(`nearest landmarks ${nearest[1]} and ${nearest[2]}, ${round(nearest[0])} m`)
const reached = (w, q) => Math.min(...w.ways.flatMap(way => way.points.map(([x, , z]) => Math.hypot(x - q.at[0], z - q.at[1]))))
for (const w of world.wonders) { const d = reached(world, w); assert(d <= w.near, `nobody gets to ${w.key}: the nearest way passes ${round(d)} m away, and one has arrived at ${w.near} m`); assert(w.says && w.chapter > 1 && w.chapter < 26, w.key); assert(regionOf[w.region], w.key) }
for (const v of world.vistas) { assert(v.second >= 0 && v.second <= world.ring.seconds); const way = world.ways.find(q => q.key === v.way), d = Math.min(...way.points.map(([x, , z]) => Math.hypot(x - v.from[0], z - v.from[2]))); assert(d < 6, `the view ${v.key} lies ${round(d)} m beside the way '${v.way}'`); assert(v.shape && v.frame && v.lens > 30 && v.lens < 90) }
assert(world.vistas.length >= 17); assert(Math.hypot(...world.start.at) < 210); assert(land(...world.start.at) > .3)

// ---- What grows. Nothing solid stands in a way, and in the Old Dark the crowns are closed over it, except in the one glade.
{ const seen = world.promises.filter(p => p.from && p.far > 20); assert(seen.length >= 6, `only ${seen.length} hidden ways can be seen from afar`); say.push(`${seen.length} hidden ways seen from ${round(Math.min(...seen.map(p => p.far)))} to ${round(Math.max(...seen.map(p => p.far)))} m`)
  const silent = world.murmurs.silent.length; assert(silent < 45, `nothing calls at ${silent} places`); say.push(`${silent} silent places, ${world.crossings.length} crossings, ${world.murmurs.length} small signs, ${world.finds.length} finds`); assert(world.holes.length > 6 && world.holes.length <= 40) }
{ const grown = world.grown, count = grown.layers.reduce((n, l) => n + l.rows.length / 10, 0); assert(count > 60000 && count < 160000, `${count} plants`); say.push(`${count} plants in ${grown.layers.length} layers`)
  const cells = new Map(), key = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8); for (const l of grown.layers) if (l.solid > .12) for (let i = 0; i < l.rows.length; i += 10) { const r = l.solids[l.rows[i + 7]] * l.rows[i + 6], k = key(l.rows[i], l.rows[i + 2]); (cells.get(k) ?? cells.set(k, []).get(k)).push([l.rows[i], l.rows[i + 1], l.rows[i + 2], r, `${l.of} ${l.name}`, l.looks[l.rows[i + 7]].top * l.rows[i + 6]]) }
  for (const way of world.ways) way.points.forEach(([x, y, z], i) => { if (way.how[i] === 'ride') return; for (const a of [-8, 0, 8]) for (const b of [-8, 0, 8]) for (const [p, q, r, wide, who, top] of cells.get(key(x + a, z + b)) ?? []) assert(Math.hypot(p - x, r - z) > wide + (way.kind === 'trodden' ? .45 : .1) || y > q + top - .3 || y < q - 1.5, `${who} stands in the way '${way.key}' at ${round(x)}, ${round(z)}`) })
  const wood = regionOf.forest.place, [gx, gz] = wood.place(9, 14), giants = grown.layers.filter(l => l.of === 'forest' && l.size === 'giant'); let all = 0, closed = 0
  for (const [x, , z] of world.ways[0].points) { if (world.region(x, z) !== 'forest' || Math.hypot(x - gx, z - gz) < 24) continue; all++; if (giants.some(l => { for (let i = 0; i < l.rows.length; i += 10) if (Math.hypot(l.rows[i] - x, l.rows[i + 2] - z) < l.looks[l.rows[i + 7]].crown * l.rows[i + 6]) return true; return false })) closed++ }
  assert(closed / all > .85, `only ${Math.round(100 * closed / all)} % of the way through the forest lies below crowns`); say.push(`crowns over ${Math.round(100 * closed / all)} % of the forest way`)
  for (const l of world.layers) assert(l.name && l.size && l.why && l.regions.length, l.name) }

// ---- What the reader can change. At both ends of every slider there is a world, and all of its ways can be walked.
const drawn = w => { const m = w.drawn({ width: 160, quick: true }); let n = 0; for (let q = 3; q < m.px.length; q += 4) n += m.px[q] === 255; assert.equal(n, 160 * 160); return m }
drawn(world)
if (!process.env.FAST) {
  const tried = []
  for (const [name, { min, max, says, title, group }] of Object.entries(ranges)) { assert(says && title && ['land', 'grows', 'lives', 'time'].includes(group)); assert(name in atlas.options); for (const v of [min, max]) { const w = atlas({ [name]: v }); drawn(w); if (name === 'water' || name === 'growth') walkable(w, `${name} ${v}`); tried.push(name) } }
  for (const seed of [1, 2, 3]) { const w = atlas({ seed }); walkable(w, `seed ${seed}`); for (const q of w.wonders) assert(reached(w, q) <= q.near + 3, `seed ${seed}: ${q.key} is ${round(reached(w, q))} m away`) }
  for (const [a, b] of [['moor', 'sands'], ['fen', 'moor'], ['forest', 'yard'], ['landing', 'terraces']]) { const w = atlas({ regions: { [a]: b, [b]: a } }); drawn(w); walkable(w, `${a} and ${b} exchanged`, 12); assert.deepEqual(w.regions.find(r => r.key === a).at, regionOf[b].at) }
  { const w = atlas({ wonders: { harp: [-40, 100], ship: false } }); assert.deepEqual(w.wonders.find(q => q.key === 'harp').at, [-40, 100]); assert(!w.wonders.some(q => q.key === 'ship')); walkable(w, 'a wonder moved') }
  say.push(`${tried.length} ends of sliders, 3 seeds, 4 exchanges`)
}
const fails = (f, code) => { try { f() } catch (e) { assert.equal(e.code, code, e.message); assert(e.hint); return } assert.fail('no error ' + code) }
fails(() => atlas({ regions: { moor: 'sand' } }), 'E601'); fails(() => atlas({ regions: { moor: 'sands' } }), 'E601'); fails(() => atlas({ seed: 1.5 }), 'E602'); fails(() => atlas({ water: 9 }), 'E603'); fails(() => atlas({ wonders: { shp: false } }), 'E604'); fails(() => atlas({ sed: 3 }), 'E141')
console.log('atlas:', say.join('; '))
