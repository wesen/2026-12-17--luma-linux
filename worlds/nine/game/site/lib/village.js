// Who has lived where in the Village. The ledges say where a house can stand (plots in regions/terraces.js), and this file says which one stands there. Most of them are dark. In seven of them there is a light.
//   village(plots(seed), seed, plots.room)     [{ ...plot, kind, how, lit, out, solid }]: every plot with its house. lit: there is one yellow window in it. out: this one goes out as soon as somebody looks at it. solid: half of its width and half of its depth
//   housed(plots)                  what the district puts down (stands): one list for every form of a house
//   lastlight(plots)               the window that goes out (moves)
//   housesOf(plots, world)         the houses of this night, for whoever wants to do something with one of them: plan(kind, how).places says where its windows, eaves and doors are
import { part, aloft, live } from './core.js'
import { Joinery } from './joinery.js'
import { house, plan } from './houses.js'
import { ROOM } from './lookout.js'
import { furnish } from './regions/built.js'
import { seenAt } from './wake.js'
import { luck } from './earth.js'

// #region forms
// All houses of the valley are made of these few: [kind, number, floors, how wide its roof is, half of its width, half of its depth]. The last three are measured, so that the land can be made before anybody has built a house.
export const FORMS = [
  ['thatch', 2, 2, 11.1, 4.33, 2.86], ['thatch', 4, 2, 10.2, 3.93, 2.89], ['thatch', 7, 2, 10.4, 4.04, 2.84], ['thatch', 9, 2, 10.6, 4.09, 3.16],
  ['tiles', 1, 2, 8.8, 3.77, 2.81], ['tiles', 3, 2, 8.9, 3.81, 2.92], ['tiles', 5, 2, 8.6, 3.69, 2.82],
  ['tall', 1, 2, 6.8, 2.88, 3.25], ['tall', 4, 2, 7.3, 3.16, 3.16], ['tall', 6, 2, 7.6, 3.32, 3.36], ['tall', 2, 3, 6.6, 2.81, 3.34],
  ['shed', 1, 2, 4.7, 1.91, 1.55], ['shed', 8, 2, 5.3, 2.22, 1.63], ['hut', 2, 2, 5.8, 2.15, 1.75],
]
// The same house with a light in it is a form of its own, because its window is a part of it.
const of = (kind, n) => FORMS.find(f => f[0] === kind && f[1] === n), LIGHTS = [of('thatch', 9), of('tiles', 5), of('tall', 1), of('tall', 2), of('hut', 2)], HUT = of('hut', 2)
const nameOf = ([kind, n, floors, , , , focus], lit) => `${kind} ${n}${floors > 2 ? ' of three' : ''}${lit ? ', lit' : ''}${focus ? `, ${focus}` : ''}`, howOf = ([, seed, floors, , , , focus], lit) => ({ seed, floors, lit: lit ? 1 : 0, ...focus && { focus, ...focus !== 'teeth' && { lean: .5 } } })
// Those that are nearly somebody (nearly.js), and the one whose door opens. The last word is what their front looks like.
// window: the house at the end of the long steps, which one can enter (lookout.js). It draws itself.
const OWNED = { window: ['lookout', 1, 2, 8.6, 3.6, 2.85], lids: [...of('tiles', 5), 'lids'], paper: [...of('tiles', 3), 'paper'], teeth: [...of('thatch', 9), 'teeth'], slide: of('tall', 4) }
// There is light in seven houses: in these four, in the one that listens, in the hut beside the bell, and behind the door that breathes.
export const MANY = 4
// #endregion

// #region village
const near = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
// Every plot gets the house that fits it, and none has the same one near it. High up there are sheds and huts as well. A plot that says last: true has the hut with the light that goes out, one that says dark: true never has a light, and one that says own: 'lids' is the house with the lids (nearly.js).
// All of them have their front in one line, so many meters from the edge of the ledge, and whatever is deeper goes further back. room(house): how far it is from there to the way.
export function village(plots, seed, room = () => 9) {
  const put = (p, [, , , , half, deep]) => { const a = p.turn / 180 * Math.PI, back = deep - 2.9; return { ...p, u: p.u - back * Math.sin(a), v: p.v - back * Math.cos(a), solid: [half, deep] } }, out = []; for (const [i, p] of plots.entries()) {
    let best = p.last ? HUT : OWNED[p.own] ?? null, least = Infinity; if (!best) for (const [j, f] of FORMS.entries()) { const [kind, , floors, wide] = f, poor = kind === 'shed' || kind === 'hut', off = p.wide + .7 - wide; if (off < -1 || poor && p.k < 5) continue; let cost = (off < 0 ? 2.4 : .55) * Math.abs(off) + 2.6 * luck(i, j, seed + 31) - (poor ? 2 : kind === 'tall' && p.k < 5 ? .9 : 0) + 4 * Math.max(0, 1.5 - room(put(p, f))); for (const q of out) { const d = near(p, q); if (d < 26) cost += q.form === f ? 5 : q.form[0] === kind && d < 13 ? 1.2 : 0; else if (floors > 2 && q.form === f) cost += 3 } if (cost < least) { least = cost; best = f } }
    out.push({ ...put(p, best), plot: p, form: best, turn: p.turn + (p.last || p.own ? 0 : 7 * (luck(i, 5, seed + 33) - .5)) })
  }
  const last = out.find(p => p.last) ?? out.reduce((a, b) => b.k > a.k || b.k === a.k && b.v > a.v ? b : a); Object.assign(last, put(last.plot, HUT), { form: HUT, out: true })
  // The lights are far apart from each other, so that a picture has one of them, or two. The first one is always high up, above one of the first two lanes, because somebody needs that window (world-life.js).
  const order = out.map((p, i) => [p, luck(i, 7, seed + 34)]).filter(([p]) => !p.out && !p.dark && !p.own).sort((a, b) => a[1] - b[1]).map(q => q[0]), first = order.find(p => p.k < 3 && p.form[0] === 'tall'), lit = first ? [first] : []; if (first) first.lit = first.high = true; for (const far of [19, 15, 11, 0]) for (const p of order) if (lit.length < MANY && !p.lit && near(p, last) > far && lit.every(q => near(p, q) > far)) { p.lit = true; lit.push(p) }
  const used = new Map(); for (const p of lit) { p.form = LIGHTS.filter(f => p.high ? f[0] === 'tall' : f[3] < p.wide + 1.5 && (f !== HUT || p.k > 4)).map((f, j) => [f, luck(p.k, j + Math.round(p.u), seed + 35) + .12 * Math.abs(f[3] - p.wide) + (used.get(f) ?? 0) + (f[0] === p.form[0] ? -.4 : 0) + 4 * Math.max(0, 1.5 - room(put(p.plot, f)))]).sort((a, b) => a[1] - b[1])[0][0]; used.set(p.form, (used.get(p.form) ?? 0) + .7); const { turn } = p; Object.assign(p, put(p.plot, p.form), { turn }) }
  return out.map(({ form, lit, out, last, dark, high, plot, ...p }) => ({ ...p, kind: form[0], how: howOf(form, lit), name: nameOf(form, lit), lit: !!lit, out: !!out }))
}
const known = new Map()
export const villageOf = (plots, seed) => { if (!known.has(seed)) known.set(seed, village(plots(seed), seed, plots.room)); return known.get(seed) }
// #endregion

// #region moved
// The house with the lit window is the free place of the Village, so it has to stand there in every night (lookout.js). On two of three other nights there is no room for it at the end of the long steps: a mountain comes down there, or the ledge ends in a lake. Then it takes the place of another house, if possible on one of the upper ledges.
// Before it and at the foot of its stair the ground has to be level, the hill may not come into its room or through its stair, and somebody has to get there from a way straight ahead, without a wall or a step that is too high. The nearer to a way and the higher up, the better.
// steps: the last piece of that way, from far away to the point at which one leaves it, [[x, z], …] in the world. One sees the window from there, and later one sees oneself come up there (climb.js).
const AWAY = 26, STEPS = 36, [W, D] = ROOM.half, F = ROOM.floor, SX = ROOM.stair.x, SW = ROOM.stair.wide / 2
function movedTo(first, list, { place, turn, high, water, lines }) {
  const at = q => { const t = turn + q.turn / 57.29578, s = Math.sin(t), c = Math.cos(t), [x, z] = place.place(q.u, q.v); return { x, z, out: (a, b) => [x + a * c + b * s, z + b * c - a * s], into: (p, r) => [(p - x) * c - (r - z) * s, (p - x) * s + (r - z) * c] } }
  // Does a point lie in a house, or so near to it? The one with the window also has a stair on its left.
  const solid = (q, more) => { const { into } = at(q), [w, d] = q.solid, left = q.own === 'window' ? SX - SW : -w; return (x, z) => { const [a, b] = into(x, z); return a > left - more && a < w + more && Math.abs(b) < d + more } }
  // Of the two directions of the way he comes from the one that one sees better from the window: it lies before the house, and as far below as possible.
  const cameBy = (q, i, j) => { const { into } = at(q); return [1, -1].map(s => { const out = [lines[i][j]]; let l = 0; for (let k = j + s; lines[i][k] && l < STEPS; k += s) { const [x, z] = lines[i][k], d = Math.hypot(x - out.at(-1)[0], z - out.at(-1)[1]); if (d > 1) { l += d; out.push([x, z]) } } return { l, out, seen: out.reduce((n, p) => { const [a, b] = into(...p); return n + (b > D && Math.abs(a) < 2 * b ? 1 : 0) }, 0) } }).sort((a, b) => b.seen - a.seen || b.l - a.l)[0].out }
  // How much of it one really sees from there, from 0 to 1: the roofs of the others and the ground may lie before it.
  const roofs = list.map(n => { const high = plan(n.kind, n.how).high - .6, d = n.solid[1] + .9, w = n.solid[0] + .6, { into } = at(n); return { n, into, over: (x, z) => { const [a, b] = into(x, z); return Math.abs(a) < w && Math.abs(b) < d ? n.y + high - (high - 2.5) * Math.abs(b) / d : -1e9 } } })
  const seenFrom = (q, o, way) => { const { out } = at(q), [ex, ez] = out(0, D + .3), ey = o.y + F + 1.6, some = way.filter((_, i) => i % 2 === 0), near = roofs.filter(r => r.n !== o); return some.filter(([x, z]) => { const y = high(x, z) + water + 1.5, l = Math.hypot(x - ex, z - ez), n = Math.ceil(l / .8); for (let k = 1; k < n; k++) { const e = k / n, X = ex + (x - ex) * e, Z = ez + (z - ez) * e, Y = ey + (y - ey) * e; if (high(X, Z) + water > Y || near.some(r => r.over(X, Z) > Y)) return false } return true }).length / some.length }
  const sites = []; for (const o of list) {
    if (o.own) continue; const a = o.turn / 57.29578, on = o.solid[1] - D, q = { ...first, k: o.k, y: o.y, turn: o.turn, u: o.u + on * Math.sin(a), v: o.v + on * Math.cos(a) }, { out } = at(q), H = (p, r) => high(...out(p, r)) + water - o.y, level = (p, r, most) => Math.abs(H(p, r)) < most
    if (![-4.6, -3, -1.5, 0, 1.5, 3.2].every(p => level(p, D + .5, .55) && level(p, D + 1.6, .6)) || !level(SX, ROOM.stair.from + .3, .4) || !level(SX, ROOM.stair.from + 1.2, .5)) continue
    if (![0, 1, 2, 3, 4, 5, 6].every(i => [-SW, SW].every(e => H(SX + e, ROOM.stair.from + (ROOM.stair.to - ROOM.stair.from) * i / 6) < F * i / 6 + .25)) || ![-1.4, -2.1, -D].every(r => [-SW, SW].every(e => H(SX + e, r) < F - .12))) continue
    let clear = true; for (let p = -W; p <= W + .01 && clear; p += W / 3) for (let r = -D; r <= D + .01; r += D / 3) if (H(p, r) > F - .12) clear = false; if (!clear) continue
    const own = solid(q, .7); if (lines.some(l => l.some(([x, z]) => own(x, z)))) continue
    // Nobody else may stand where the house or its stair has to be. And then from the way to the stair.
    const others = list.filter(n => n !== o), beside = others.map(n => solid(n, .15)); let free = true; for (let p = SX - SW; p <= W + .3 && free; p += .4) for (let r = -D; r <= D + .01; r += .57) if (beside.some(s => s(...out(p, r)))) { free = false; break } if (!free) continue
    const walls = others.map(n => solid(n, .45)), mine = solid(q, .1), foot = out(SX, ROOM.stair.from + 1.2), from = lines.flatMap((l, i) => l.map(([x, z], j) => [Math.hypot(x - foot[0], z - foot[1]), i, j])).filter(p => p[0] < AWAY).sort((p, r) => p[0] - r[0])
    const start = from.find(([d, i, j]) => { const [x, z] = lines[i][j], n = Math.ceil(d / .4); let y = high(x, z); for (let k = 1; k <= n; k++) { const e = k / n, X = x + (foot[0] - x) * e, Z = z + (foot[1] - z) * e, h = high(X, Z); if (Math.abs(h - y) > .34 || walls.some(s => s(X, Z)) || mine(X, Z)) return false; y = h } return true }); if (!start) continue
    const way = cameBy(q, start[1], start[2]), seen = seenFrom(q, o, way); sites.push({ q, o, way, seen, cost: start[0] + 4 * (7 - o.k) + (o.lit || o.out ? 9 : 0) + 22 * (1 - seen) })
  }
  const best = sites.sort((a, b) => a.cost - b.cost)[0]; if (!best) return list
  const { q, o, way } = best; return [...list.filter(n => n !== o), { ...q, steps: way.reverse(), seen: best.seen }]
}
// #endregion

// #region highest
// The light that goes out burns in the hut beside the bell, on the last ledge (lastlight). In a night without that hut it burns in the highest house that has a window to the front and no other light.
function lights(houses) {
  if (!houses.length || houses.some(q => q.out)) return; const own = houses.find(q => q.own === 'window'), far = q => own ? Math.min(20, Math.hypot(q.u - own.u, q.v - own.v)) : 0
  const best = houses.filter(q => !q.own && !q.lit && plan(q.kind, q.how).places.flat.some(f => f.kind === 'window')).sort((a, b) => b.k - a.k || far(b) - far(a))[0]; if (best) houses[houses.indexOf(best)] = { ...best, out: true }
}
// #endregion

// #region houses
// On other nights a lake or a neighbor can take a piece of a ledge away, or a way comes through at another place. Where the ground is not what the plot says, or where somebody walks, no house stands.
const real = new WeakMap()
export const housesOf = (plots, world) => {
  if (real.has(world)) return real.get(world); const { seed, water } = world.options, place = world.places.find(p => (p.like ?? p.key) === 'terraces'), high = world.tables.height.at, all = villageOf(plots, seed)
  const walks = place?.usual ? world.trails.all.flatMap(w => w.points.filter(p => !p.under && Math.hypot(p.x - place.middle[0], p.z - place.middle[1]) < 100)) : [], turn = place ? Math.atan2(...place.out) : 0
  const list = !place ? [] : all.filter(q => { const [x, z] = place.place(q.u, q.v), t = turn + q.turn / 57.29578, s = Math.sin(t), c = Math.cos(t), [w, d] = q.solid; return Math.abs(high(x, z) + water - q.y - (q.own === 'window' ? 1.6 : 2.5)) < .5 && !walks.some(p => Math.abs((p.x - x) * c - (p.z - z) * s) < w + .7 && Math.abs((p.x - x) * s + (p.z - z) * c) < d + .7) }), first = all.find(q => q.own === 'window')
  const houses = !place || !first || list.includes(first) ? list : movedTo(first, list, { place, turn, high, water, lines: world.trails.all.map(w => w.points.filter(p => !p.under).map(p => [p.x, p.z])).filter(l => l.length > 1) }); lights(houses); real.set(world, houses); return houses
}
// #endregion

// #region stands
// A house is only built when somebody asks for a picture of it (aged).
export const housed = plots => furnish(Object.fromEntries([...FORMS.map(f => [f, 0]), ...LIGHTS.map(f => [f, 1])].map(([f, lit]) => [nameOf(f, lit), [part('house'), { aged: () => house(f[0], howOf(f, lit)) }]])), (_, world) => housesOf(plots, world).filter(p => p.own !== 'window').map(p => [p.name, p.u, p.v, p.turn, { y: p.y }]), { solid: 0, room: 0, reach: 260, triangles: 1700, why: 'Somebody has lived here.' })
// #endregion

// #region lastlight
// In the highest house of all there is light, until somebody looks at it. It comes back when he has looked away for long enough, and never while he sees it.
export const lastlight = plots => (place, world) => {
  const p = housesOf(plots, world).find(q => q.out), q = p && plan(p.kind, p.how).places.flat.find(q => q.kind === 'window'); if (!q) return []
  const [x, z] = place.place(p.u, p.v), turn = Math.atan2(...place.out) * 180 / Math.PI + p.turn, c = Math.cos(turn / 180 * Math.PI), s = Math.sin(turn / 180 * Math.PI), at = q.at.map((v, i) => v + .03 * q.out[i]), eye = [x + at[0] * c + at[2] * s, p.y - world.options.water + at[1], z + at[2] * c - at[0] * s]
  const h = new Joinery(), a = q.wide / 2, b = q.high / 2, w = h.wall([-a, -b, 0], [a, -b, 0]); w.quad('yellow', 0, 0, 2 * a, 2 * b, 0); w.box('black', a - .02, 0, a + .02, 2 * b, 0, .03, 'ud').box('black', 0, b - .02, 2 * a, b + .02, 0, .03, 'lr')
  const pane = h.made('pane'), spot = aloft([[...at, Math.atan2(q.out[0], q.out[2]) * 180 / Math.PI]]), light = blinks((...e) => (world.now.dark?.seen ?? seenAt)(...e), eye)
  return [{ key: 'lastlight', at: [x, z], y: p.y, turn, part: part('lastlight').emit(pane.size(live(({ t }) => light(t) ? 1 : 1e-4)), spot), still: part('lastlight').emit(pane, spot) }]
}
// Is it on at this moment? seen: from 0, he cannot see it, to 1, he looks at it. A third of a second is enough, and then it takes nine.
export function blinks(seen, at, { looks = .3, away = 9 } = {}) {
  let on = true, last = null, looked = 0, gone = 0; return t => { const dt = last === null ? 0 : Math.min(.2, Math.abs(t - last)), s = seen(...at); last = t; looked = s > .8 ? looked + dt : 0; gone = s > 0 ? 0 : gone + dt; if (looked > looks) on = false; else if (gone > away) on = true; return on }
}
// #endregion
