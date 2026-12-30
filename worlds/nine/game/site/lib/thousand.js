// The Thousand who wait: small figures of stone on a slope, row above row, and all of them look at the Heap. What one of them looks like stands in smallones.js. (nine/scenes/thousand.js are the drawings.)
// They are on one's side. Nothing here is wrong. Whoever stands among them can breathe again.
// There are far fewer of them than a thousand, and no row is straight. Only one thing is regular: a gap as wide as a person goes up through all rows, and on both sides of it they stand close. This is the way.
// They turn only while nobody looks. Whoever has just gone past them has them behind him, and when he turns round, some have turned to see whether he is still there. After a while they look at the Heap again.
// If somebody stands behind him, they look at that one, and gather between the two (between.js).
// One of them does not look at the Heap, and never at the visitor either. It looks towards the next hidden place. In the hour of the ox all of them turn their backs to the Heap at once.
import { between } from './between.js'
import { bigUmbrella } from './bigumbrella.js'
import { random } from './core.js'
import { luck, wavy } from './earth.js'
import { freeStone } from './freestone.js'
import { hiddenNear } from './rows.js'
import { crowdOf, formAt, HIGH, oneOf } from './smallones.js'
import { keeper } from './tenants.js'
import { helps, inPicture, seenAt, stands } from './wake.js'
import { washing } from './washing.js'

const RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), short = a => Math.atan2(Math.sin(a), Math.cos(a))

// #region slope
// The slope goes up around the Heap like the seats of a theater. foot, top: how far it is from the middle of the Heap to its first and to its last row. y: how high its foot lies, rise: so many meters it goes up with every meter. wide: they stand so many degrees to both sides of its middle, and towards the edges there are fewer. deep: from one row to the next. ledge: so many meters are level behind the last row.
export const SLOPE = { foot: 112, top: 184, y: 3.4, rise: .258, wide: 15, deep: 3.05, ledge: 6 }
const HEAP = [0, -155]
// How far from the Heap is a point of this district, and how many degrees to the side of its middle does it lie? And the other way around.
export const polar = (u, v) => ({ r: Math.hypot(u - HEAP[0], v - HEAP[1]), a: Math.atan2(u - HEAP[0], v - HEAP[1]) / RAD }), around = (r, a) => [HEAP[0] + r * Math.sin(a * RAD), HEAP[1] + r * Math.cos(a * RAD)]
// The height of the ground. The foot of the slope is round, and behind the last row there is a ledge on which one can stand.
export const heightAt = (u, v) => { const { r } = polar(u, v), q = r - SLOPE.foot, w = 5, up = q > w ? q : q < -w ? 0 : (q + w) ** 2 / (4 * w), over = Math.max(0, r - SLOPE.top - .6); return Math.max(1.6, SLOPE.y + .1 * Math.min(0, q) + SLOPE.rise * (up - Math.min(over, SLOPE.ledge))) }
// #endregion

// #region places
// Where each of them stands: [{ x, y, z, turn, way, side }]. side: -1 or 1 for those who stand right beside the way. bare: [[x, z, r], …], where nobody shall stand.
const WAY = { room: .80, clear: 1.75 }
export function placesOf(place, world, { seed = 1, bare = [] } = {}) {
  const H = world.tables.height, large = (world.wonders ?? []).filter(w => w.region === place.key), small = (world.finds ?? []).filter(f => Math.hypot(f.at[0] - place.middle[0], f.at[1] - place.middle[1]) < 90), out = [], cells = new Map(), key = (x, z) => `${Math.floor(x / 2)} ${Math.floor(z / 2)}`
  const near = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cells.get(`${Math.floor(x / 2) + i} ${Math.floor(z / 2) + j}`) ?? []) if (Math.hypot(q.x - x, q.z - z) < r) return true; return false }
  const put = (x, z, room, side = 0) => {
    if (world.region(x, z) !== place.key || near(x, z, room) || bare.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || large.some(w => Math.hypot(w.at[0] - x, w.at[1] - z) < (w.room || 3) + 1.6) || small.some(f => Math.hypot(f.at[0] - x, f.at[1] - z) < f.room + .8)) return null
    const y = H.at(x, z), e = .3, steep = Math.max(Math.abs(H.at(x + e, z) - H.at(x - e, z)), Math.abs(H.at(x, z + e) - H.at(x, z - e))) / (2 * e); if (y < .4 || steep > .55) return null
    const q = { x, y, z, turn: Math.atan2(-x, -z), side, way: wayNear(world, x, z) }, k = key(x, z); out.push(q); (cells.get(k) ?? cells.set(k, []).get(k)).push(q); return q
  }
  // First those beside the way: two in nearly every row, one on each side. Where the way bends into the gap, nobody stands on it.
  const rows = Math.floor((SLOPE.top - SLOPE.foot) / SLOPE.deep) + 1, rowOf = k => SLOPE.foot + 1.2 + SLOPE.deep * k
  for (const line of gapsOf(place, world)) for (let k = 0; k < rows; k++) for (const s of [-1, 1]) { const c = line(rowOf(k) + .9 * (luck(k, 5 + s, seed) - .5)); if (!c || luck(k, 7 + s, seed) < .07) continue; const far = WAY.room + .10 * luck(k, 11 + s, seed), x = c.x + s * far * c.side[0], z = c.z + s * far * c.side[1]; if (wayNear(world, x, z) > WAY.room - .07) put(x, z, .3, s) }
  // Then all others. Now and then two stand together, and here and there nobody does.
  for (let k = 0; k < rows; k++) { const r = rowOf(k), step = i => (1.6 + 4.6 * luck(k, i, seed + 2) ** 1.6) / r / RAD
    for (let a = -SLOPE.wide - luck(k, 3, seed), i = 0; a < SLOPE.wide; a += step(i), i++) {
      const edge = Math.abs(a) / SLOPE.wide, [u, v] = around(r + 1.5 * (luck(k, i, seed + 3) - .5), a), open = wavy(u + 7 * seed, v, 13, 4) + .5 * wavy(u, v + 5 * seed, 6, 9); if (open < -.30 || luck(k, i, seed + 4) < (edge - .62) * 2.2) continue; const [x, z] = place.place(u, v); if (wayNear(world, x, z) < WAY.clear) continue
      const q = put(x, z, .95); if (q && luck(k, i, seed + 6) < .15) { const b = q.turn + Math.PI / 2 * (luck(k, i, seed + 7) < .5 ? 1 : -1), d = .235 + .04 * luck(k, i, seed + 8); put(x + d * Math.sin(b), z + d * Math.cos(b), .2) } } }
  return out
}
// The way where it goes up through the rows: a function of how far one is from the Heap. It gives the point there, side: the direction across the way, and up: the one along it, or nothing where there is no such way.
function gapsOf(place, world) {
  const out = []; for (const w of world.ways ?? []) {
    const all = w.points.map(p => ({ x: p[0], z: p.at(-1), ...polar(...place.local(p[0], p.at(-1))) })), goes = all.map((p, i) => { const a = all[Math.max(0, i - 3)], b = all[Math.min(all.length - 1, i + 3)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = (b.r - a.r) / d; return world.region(p.x, p.z) !== place.key || Math.abs(p.a) > 9 || p.r < SLOPE.foot - 2 || p.r > SLOPE.top + 2 || Math.abs(k) < .8 ? 0 : Math.sign(k) })
    for (let i = 0; i < all.length;) { let j = i; while (j < all.length && goes[j] === goes[i]) j++; const run = all.slice(i, j); if (goes[i] && Math.abs(run.at(-1).r - run[0].r) > 20) { const list = (goes[i] > 0 ? run : run.reverse()).filter((p, n, l) => !n || p.r > l[n - 1].r + .02); out.push(r => { if (r < list[0].r - 1.5 || r > list.at(-1).r + 1.5) return null; let n = 1; while (n < list.length - 1 && list[n].r < r) n++; const p = list[n - 1], q = list[n], t = (r - p.r) / (q.r - p.r), a = list[Math.max(0, n - 4)], b = list[Math.min(list.length - 1, n + 3)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, up = [(b.x - a.x) / l, (b.z - a.z) / l]; return { x: p.x + t * (q.x - p.x), z: p.z + t * (q.z - p.z), up, side: [up[1], -up[0]] } }) } i = j } } return out
}
// How far it is to the nearest way, up to six meters.
export function wayNear(world, x, z) { const map = world.walkedMap ??= (world.ways ?? []).flatMap(w => w.points.map(p => [p[0], p.at(-1)])).reduce((m, p) => { const k = `${Math.floor(p[0] / 6)} ${Math.floor(p[1] / 6)}`; (m.get(k) ?? m.set(k, []).get(k)).push(p); return m }, new Map()); let best = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of map.get(`${Math.floor(x / 6) + i} ${Math.floor(z / 6) + j}`) ?? []) best = Math.min(best, Math.hypot(p[0] - x, p[1] - z)); return best }
// #endregion

// #region waiting
// REST: so many seconds nobody may have seen one of them before it does anything. NEAR: so close one has to pass for it to look after him, and STAYS: for so long it does. SEES: from so far away they notice the other one.
const REST = .5, NEAR = 9, STAYS = 7, SEES = 46, hidden = (x, y, z) => seenAt(x, y + .25, z, .35) < .02
// Whoever stands before somebody's feet is not seen either, as long as he does not look down. But nobody is put where he himself stands.
const before = (g, x, y, z) => { const d = Math.hypot(g.x - x, g.z - z); return d < 3.2 && !inPicture(x, y, z) && !inPicture(x, y + .55, z) }, free = (g, x, z) => Math.hypot(g.x - x, g.z - z) > .62
// Everybody: where it belongs (home), where it is now, and to: where it wants to be, if that is somewhere else. fixed: it never leaves its place, and never turns. form: it is not one of them, but another shape of the same crowd (freestone.js).
export function whoIs(places, { seed = 1, reds = 40 } = {}) {
  const rng = random(`the small ones ${seed}`), who = places.map((p, i) => ({ i, home: p, x: p.x, y: p.y, z: p.z, turn: p.turn + rng(-.09, .09), hid: 9, left: 0, to: null, ...oneOf(rng), ...p.own }))
  // One in forty has a red bib. They stand far from each other.
  const free = who.filter(q => !q.home.own), many = Math.round(who.length / reds); for (let k = 0; k < many; k++) { let best = null, far = -1; for (let j = 0; j < 14; j++) { const q = free[Math.floor(rng() * free.length)]; if (!q) break; const d = Math.min(30, ...who.filter(o => o.red).map(o => Math.hypot(o.x - q.x, o.z - q.z))); if (d > far) { far = d; best = q } } if (best) best.red = true } return who
}
export function waitingOn(stage, who, { region = 0, story = null, odd = null, toward = null, far = 170, kind = null, guests = [] } = {}) {
  const c = crowdOf(stage, who.length, { name: 'waiters', region }), D = new Float32Array(who.length), form = i => D[i] > far || !(who[i].size > .01) ? -1 : who[i].form ?? formAt(D[i]); let wait = 0, quiet = 0
  return { t: c.t, who, tend(_, now) {
    const { dt, guest: g, eye, hour, dark } = now, oxen = hour > 3 && hour < 5; story?.think(now); for (const q of guests) q.think(now, who); if (kind && dark) { const k = kind(g.x, g.z); if (k > 0) helps(dark, k) }          // among them one is less afraid
    if (odd !== null && (wait -= dt) < 0) { wait = 2; const to = toward?.(), q = who[odd]; if (to) q.looks = Math.atan2(to[0] - q.x, to[1] - q.z) }
    const him = story?.him?.size ? story.him : null, all = now.fresh || !!story?.forced; let put = null, close = 1e9
    for (const q of who) {
      const dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz); D[q.i] = Math.hypot(q.x - eye[0], q.z - eye[2]); close = Math.min(close, D[q.i])
      if (!q.fixed) {
        q.hid = hidden(q.x, q.y, q.z) || before(g, q.x, q.y, q.z) ? q.hid + dt : 0; q.left = d < NEAR ? STAYS * (.7 + .1 * (q.i % 6)) : Math.max(0, q.left - dt)
        // It is somewhere else, as soon as nobody sees it, neither here nor there.
        const to = q.to ?? q.home; if ((to.x !== q.x || to.z !== q.z) && (all || q.hid > (q.to ? .15 : REST) && free(g, to.x, to.z) && (hidden(to.x, to.y, to.z) || before(g, to.x, to.y, to.z)))) { if (q.to) put = to; q.x = to.x; q.y = to.y; q.z = to.z; q.turn = to.turn; q.hid = 0 }
        if (all || q.hid > REST) { const seen = him && Math.hypot(him.x - q.x, him.z - q.z) < SEES, want = q.to ? q.to.turn : q.looks !== undefined ? q.looks : seen ? Math.atan2(him.x - q.x, him.z - q.z) : oxen && d > 3 ? q.home.turn + Math.PI : q.left > 0 && q.i % 5 < 3 ? Math.atan2(dx, dz) : q.home.turn; if (Math.abs(short(want - q.turn)) > .12) q.turn = want + .08 * Math.sin(7.3 * q.i) }
      }
      if (d < 2.4) stands(dark, q.x, q.z, q.thick ?? .085 * q.size, q.y, q.y + 1.5)
      c.set(q.i, q)
    }
    // Stones are put down, behind him. He hears that now and then, and not each time.
    quiet -= dt; if (put && !all && quiet < 0) { quiet = 4; now.says.push(['stones', put.x, put.y + .1, put.z]) }
    if (close > far) return { on: false }; c.t.put(c.rows, form); return { near: close < 14 }
  } }
}
// #endregion

// #region thousand
// The whole slope. Two places in it are special, and both lie beside the way: FREE, among the last rows, on the side on which one goes on (freestone.js), and SHELTER, farther down on the other side (bigumbrella.js). [so far from the Heap, so many meters beside the middle] And at its edge, where one goes down again, somebody sits and works (washing.js).
// more: others who belong here, and have a place of their own, [{ x, y, z, turn, own: { size, red, fixed, … } }, …]. bare: [[x, z, r], …].
const FREE = [180.2, 2.45], SHELTER = [165, -6.4]
// On some nights the mountain reaches into the last rows, and nobody would get to the stone there. Then it stands as many rows lower as it has to.
const lower = (place, H, [r, s]) => { const level = q => { const h = (a, b) => H.at(...place.place(...around(q + a, (s + b) / q / RAD))); return [[1.6, 0], [-1.6, 0], [0, 1.2], [0, -1.2], [0, -s]].every(([a, b]) => Math.abs(h(a, b) - h(0, 0)) < .62) }; for (let q = r; q > 140; q -= SLOPE.deep) if (level(q)) return [q, s]; return [r, s] }
// It gives everybody (who), the one who looks elsewhere and its number, the story (between.js), and kind(x, z): 1 among them, 0 far from them. There the dread goes down. makes: who lives here, by name, each a lambda that gives the crowds for a stage. moves: the same for the list of the region.
export function thousand(place, world, { more = [], bare = [] } = {}) {
  const seed = world.options?.seed ?? 1, spot = ([r, s]) => { const [x, z] = place.place(...around(r, s / r / RAD)); return { at: [x, z], turn: Math.atan2(-x, -z) } }, free = freeStone(world, spot(lower(place, world.tables.height, FREE))), roof = bigUmbrella(world, spot(SHELTER)), her = washing(place, world, wayNear), places = [...placesOf(place, world, { seed, bare: [...bare, ...free.bare, ...roof.bare, ...her?.bare ?? []] }), ...free.spots, ...roof.spots, ...her?.spots ?? [], ...more], who = whoIs(places, { seed }), rng = random(`the one of ${seed}`), beside = who.filter(q => !q.home.own && q.home.way > 1.6 && q.home.way < 4.5), one = beside.length ? beside[Math.floor(rng() * beside.length)] : null, cells = new Set(places.map(q => `${Math.floor(q.x / 4)} ${Math.floor(q.z / 4)}`))
  const kind = (x, z) => { let n = 0; for (const [a, b] of [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) if (cells.has(`${Math.floor((x + a) / 4)} ${Math.floor((z + b) / 4)}`)) n++; return hold(n / 4) }, story = between(place, world, who, { kind }), sea = world.options?.water ?? 0
  const makes = { waiting: stage => [waitingOn(stage, who, { region: place.index ?? 0, story, odd: one && one.i, toward: () => one && hiddenNear(world, [one.x, one.z]), kind, guests: [free] }), roof.shelter], legs: stage => story.people(stage), ...her && { 'who mends bibs': stage => her.people(stage) } }
  return { who, spots: places, one: one && { x: one.x, y: one.y, z: one.z, turn: one.home.turn / RAD }, odd: one && one.i, kind, story, free, roof, her, high: HIGH, makes, moves: [...Object.entries(makes).map(([key, make]) => ({ key, at: place.place(0, 0), y: sea, turn: 0, part: keeper(key, make, world) })), { key: 'big umbrella', at: roof.at, y: roof.y + sea, turn: roof.turn / RAD, part: roof.part }, ...her ? [{ key: 'washing', at: [her.x, her.z], y: her.y + sea, turn: her.turn / RAD, part: her.part }] : []] }
}
// #endregion
