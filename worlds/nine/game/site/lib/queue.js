// The line at the end of the way under the gates. From behind it is an ordinary queue: twenty-six people, and one sees the back of each head over the shoulder of the next one. Gate and person, everything is a tenth smaller than the one before, and the ground rises just as much, so all the heads are at the same height. The last one is as tall as a teacup. (nine/scenes/gates.js is the drawing.)
// Whoever has seen the line and looks away for a moment hears many feet. Then everybody has moved up by one place, and by one tenth. Now a place is free, at the end, where one would join it.
// Whoever stands there waits like everybody else. When he looks around, they move up again, and the free place is one step in front of him. He can follow, until a gate comes that is too low for him.
// Whoever has stood there and goes away stays. When he comes back, he finds himself in the line, one place farther up than last time, and a little smaller.
//   queueIn(place, world)     for the moves of the Red Gates (regions/hollow.js, where the line and its gates are measured)
import { aloft, live, part } from './core.js'
import { posed, watching } from './faces.js'
import { redgate } from './footways.js'
import { Joinery } from './joinery.js'
import { FACE } from './necks.js'
import { LINE, layOf } from './regions/hollow.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'
import { knows, looksLike, stays, staysOf } from './stays.js'
import { keeper } from './tenants.js'
import { unseen } from './wake.js'

const hold = (v, a, b) => Math.min(b, Math.max(a, v)), DEG = 180 / Math.PI, EYES = 1.6
// #region people
// All of them wear black. Who they are, by number, and how they stand: so far beside the middle, and turned by so many degrees. No two neighbors are the same.
const INK = { robe: 'ink', fold: 'ink', collar: 'ink', belt: 'ink' }, face = (how = {}) => ({ ...FACE, ...how })
const KINDS = [{ wear: 'coat', face: face() }, { wear: 'uniform', hat: 'cap', face: face({ seed: 4 }) }, { wear: 'kimono', dye: INK, face: face({ hair: 'knot', nose: .7, old: .04, smile: .1, seed: 8 }) }, { wear: 'work', dye: INK, face: face({ old: .34, brows: .5, seed: 21 }) }, { wear: 'coat', face: face({ hair: 'knot', nose: .7, seed: 12 }) }, { wear: 'uniform', face: face({ open: .9, seed: 34 }) }, { wear: 'kimono', dye: INK, face: face({ old: .3, seed: 17 }) }, { wear: 'work', dye: INK, face: face({ hair: 'knot', nose: .75, seed: 25 }) }]
const ORDER = [0, 1, 2, 4, 3, 5, 7, 0, 6, 1, 4, 5, 2, 3, 0, 7, 1, 6, 5, 4, 2, 0, 3, 5, 4, 1], SIDE = [.10, -.22, .20, -.14, .24, -.20, .12, -.26, .16, -.10, .22, -.18, .26, -.12, .18, -.24, .14, -.20, .10, -.16, .22, -.12, .20, -.18, .14, -.08], TURN = [3, -5, 6, -3, 2, -7, 4, 7, -4, 3, -6, 5, -2, 6, -5, 2, 4, -6, 3, -3, 5, -4, 6, -2, 3, -5]
// Eight of them, in black. Others borrow them (narrow.js).
let made = null; export const people = () => made ??= KINDS.map((m, k) => personOf({ high: 1.75, seed: 40 + k, ...m, plain: false }, { more: headed(m.face) })), oneself = (m => () => m ??= personOf({ wear: 'coat', seed: 5 }))(null)
// #endregion

// #region line
// What the line knows. moved: how often everybody has moved up in this night (for a picture: night.mjs --now moved=1). stood: the last free place in which the visitor has stood long enough, and when.
const lineIn = world => { const { now } = world; now.line ??= { moved: staysOf(world).hollow ? 1 : 0, looked: 0, since: 99, there: 0, stood: null, away: 0, steps: [] }; if (now.moved > now.line.moved) now.line.moved = now.moved; return now.line }
// Whoever has stayed in it, or somebody for a picture (night.mjs --now stayed=1).
const meIn = world => staysOf(world).hollow ?? (world.now.stayed ? { high: EYES, place: 2 } : null)
// WAIT: so many seconds one has to stand in the free place. LOWEST: the number of the last gate under which somebody who is not from here can stand.
const WAIT = 3, LOWEST = 3
export function lineOn(stage, world, lay) {
  const S = lineIn(world), n = LINE.n, middle = lay.at(8), at = p => lay.at(p), nobodyLooks = p0 => [p0, p0 + 1, p0 + 3, 9, 15, 25].every(p => { const q = at(Math.min(25, p)); return unseen(q.x, q.y + .8 * q.size, q.z, .8 * q.size + .1) }); let last = null
  // Once in every picture, before anybody is placed.
  const think = now => {
    if (last === now.t) return; last = now.t; lineIn(world); const { guest: g, dt } = now, free = S.moved - 1, a = at(0), far = Math.hypot(g.x - middle.x, g.z - middle.z), first = at(S.moved); S.since += dt
    while (S.steps.length && S.steps[0][0] <= now.t) now.says.push(S.steps.shift().slice(1))
    const near = Math.min(Math.hypot(g.x - a.x, g.z - a.z), far); if (near < 7 && g.ahead(first.x, first.y + 1.2, first.z) > .8) S.looked += dt; if (far > 45) S.away += dt
    // Does he stand in the free place?
    const f = free >= 0 && free <= LOWEST ? at(free) : null, stands = f && Math.hypot(g.x - f.x, g.z - f.z) < .62 && Math.abs(g.y - f.y) < 2.4; S.there = stands ? S.there + dt : 0; if (stands && S.there > WAIT && !staysOf(world).hollow) S.stood = { place: free, moved: S.moved, high: hold(g.y - f.y, .9, 2.2) }
    // They only move when nobody sees it.
    const wants = S.moved === 0 ? S.looked > 1.2 : stands ? S.there > 2 && S.moved <= LOWEST : S.away > 15 && far < 45 && S.moved < 12
    if (wants && S.since > 3 && nobodyLooks(S.moved)) { S.moved++; S.since = S.there = S.away = 0; for (let k = 0; k < 9; k++) { const q = at(S.moved + [0, 1, 2, 3, 5, 7, 10, 14, 19][k]); S.steps.push([now.t + .06 + .075 * k + .03 * (k % 3), 'sole', q.x, q.y + .05, q.z]) } S.steps.sort((p, q) => p[0] - q[0]) }
    // Whoever has stood there and is gone stays.
    if (S.stood && !staysOf(world).hollow) { const q = at(S.stood.place + S.moved - S.stood.moved); if (Math.hypot(g.x - q.x, g.z - q.z) > 8 && unseen(q.x, q.y + 1, q.z, 1)) { stays(world, 'hollow', { high: +S.stood.high.toFixed(2), place: S.stood.place }); S.from = S.stood.moved } }
  }
  // Where somebody looks: straight on, at whoever comes toward him, and once over his shoulder at whoever joins the line behind him.
  const looks = (q, now, size) => {
    const { guest: g, dt } = now, dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz), a = turned(Math.atan2(dx, dz) - q.turn), before = Math.abs(a) < 1.4 && d < 9; if (d < 2.2 && !before && q.last) q.glance ??= now.t; const over = q.glance !== undefined && now.t - q.glance < 2.1 && now.t - q.glance > .5
    const yaw = before ? a : over ? hold(a, -1.25, 1.25) : 0, nod = before || over ? hold(-Math.atan2(g.y - q.y - EYES * size, d), -.85, .5) : .07, k = 1 - Math.exp(-(before ? 2.2 : 4) * dt); q.yaw += hold(yaw - q.yaw, -.6, .6) * k; q.nod += hold(nod - q.nod, -.5, .5) * k
  }
  const crowd = KINDS.map((_, k) => { const mine = ORDER.map((o, i) => o === k ? i : -1).filter(i => i >= 0); return standingOn(stage, mine.map(() => [middle.x, middle.y, middle.z, 0, 0]), { person: people()[k], near: 7, middle: 18, far: 260, name: `line ${k}`, does(q, now) {
    think(now); const i = mine[q.i], p = i + S.moved, me = meIn(world); if (p >= n || me && p === placeOf(world, me)) { q.size = 0; return } const w = lay.at(p, SIDE[i]); q.x = w.x; q.y = w.y; q.z = w.z; q.turn = lay.turn + TURN[i] / DEG; q.size = w.size; q.last = i === 0; q.far /= Math.max(.3, w.size); looks(q, now, w.size)
  } }) })
  const self = standingOn(stage, [[middle.x, middle.y, middle.z, 0, 0]], { person: oneself(), name: 'stays hollow', does(q, now) {
    think(now); const me = meIn(world); if (!me) { q.size = 0; return } const p = placeOf(world, me); if (p >= n) { q.size = 0; return } const w = lay.at(p, .04); q.x = w.x; q.y = w.y; q.z = w.z; q.turn = lay.turn; q.size = w.size * me.high / EYES; q.far /= Math.max(.3, w.size)
  } })
  return [...crowd, self]
}
// The place of the one who has stayed. In the night in which he has come, he moves up with all the others. When one comes back to this night, he is one place farther each time.
function placeOf(world, me) { const S = lineIn(world); if (S.from === undefined) { S.from = S.moved; const p = (me.place ?? 0) + 1; if (p < LINE.n && staysOf(world).hollow) stays(world, 'hollow', { ...me, place: p }); return S.at = p } return (S.at ?? me.place) + S.moved - S.from }
// #endregion

// #region later
// On the plain behind the mountain (farewell.js) he stands under a gate of his own. He has gone on under them the whole night, LATER places, and each of them made him a tenth smaller. The ninety-ninth that one counts is black, and that is the one he has reached.
const LATER = 8, later = me => Math.max(.12, LINE.shrinks ** ((me?.place ?? 2) + LATER)), ownGate = world => () => part('his gate').emit(redgate({ black: true, seed: 2 }).size(live(() => .94 * later(staysOf(world).hollow))), aloft([[0, 0, 0]]))
const LOOKS = looksLike('hollow', () => ({ size: (high, me) => high / EYES * later(me) }))
// #endregion

// #region measure
// Beside the first gate, somebody measures himself. He has laid one arm over his head, and his flat hand reaches to the post. Above the line at his hand there is an older one, a tenth higher.
const MEASURED = [{ wear: 'coat', high: 1.75, seed: 6, face: face({ hair: 'cap', open: .85, brows: .5, old: .16, seed: 6 }) }, { weight: .65, feet: [[.11, 0, .03, 6], [-.11, 0, 0, -5]], hands: [{ at: [-.14, 1.82, .03], points: [-1, 0, .12], back: [0, 1, .1], curl: 0, spread: .12, elbow: [1, .5, .3] }, null] }]
const marks = (r = .128) => { const h = new Joinery(); for (const [i, y] of [1.80, 2.0].entries()) { h.lathe('black', [0, y - .006, 0], [0, 1, 0], [[0, r], [0, r + .004], [.012, r + .004], [.012, r]], 16); const z = r + .006; h.box('bone', [-.055, y + .02, z - .004], [.055, y + .085, z]); for (const [a, b, v] of [[-.035, .03, .060], [-.035, .012, .042]]) h.box('black', [a, y + v - .003, z], [b, y + v + .003, z + .002]); void i } return h.made('marks') }
// A bowl of tea, for scale. Somebody has put it there for the last one, and it is still warm.
const bowl = () => { const h = new Joinery(); h.lathe('bone', [0, 0, 0], [0, 1, 0], [[0, 0], [0, .024], [.008, .026], [.012, .034], [.040, .049], [.076, .054], [.078, .050], [.062, .046]], 28); h.lathe('black', [0, .062, 0], [0, 1, 0], [[0, .047], [.001, 0]], 28); h.lathe('black', [0, .052, 0], [0, 1, 0], [[0, .0522], [.004, .0530]], 28); return h.made('bowl') }
// #endregion

// #region here
export function queueIn(place, world) {
  const water = world.options.water, H = world.tables.height, lay = layOf(place, (x, z) => H.at(x, z)), c = lay.at(8), post = lay.beside(0, -1.12), him = lay.beside(0, -1.12 - .37), cup = lay.beside(25, -.17, .10), t = lay.turn * DEG, free = lay.at(0)
  knows(world, 'hollow', { ...LOOKS(), thing: ownGate(world), near: 7, at: [free.x, free.z], facing: lay.turn })
  return [
    { key: 'the line', at: [c.x, c.z], y: c.y + water, turn: 0, part: keeper('the line', stage => lineOn(stage, world, lay), world) },
    { key: 'who measures himself', at: [him.x, him.z], y: him.y + water, turn: 0, part: keeper('who measures himself', stage => [watching(stage, posed('measured', ...MEASURED), { at: [him.x, him.y, him.z], turn: lay.turn + Math.PI, near: 12, most: 62, name: 'who measures himself' })], world) },
    { key: 'marks', at: [post.x, post.z], y: post.y + water, turn: t + 180, part: marks() }, { key: 'bowl', at: [cup.x, cup.z], y: cup.y + water, turn: 0, part: bowl() },
  ]
}
export const solidLine = place => { const lay = layOf(place, () => 0), q = lay.beside(0, -1.12 - .37); return [[q.x, q.z, .26]] }
// #endregion
