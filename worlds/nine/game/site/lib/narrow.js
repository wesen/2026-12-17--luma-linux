// Whoever lives in the Throat: they can make themselves as narrow as a hand. From their chest to their back they stay as they are, so from the side nobody notices anything. (nine/scenes/throat.js are the drawings.)
// THE ROW: six of them stand across the way, shoulder to shoulder, as in a full train. Whoever comes closer is let through: they make themselves narrow, look over his head, and behind him they are as wide as before.
// THE CRACKS: in the white rock beside the way there are cracks. One or two of them are black, as high as somebody. When one has gone past and looks back from the stair, somebody stands before each of them.
// THE DOOR: a cleft in the rock, as wide as a door, and full, side by side like books on a shelf. When one stops in front of it, they move together, until there is room for one.
//   narrowIn(place, world)     for the moves of the Throat (regions/throat.js). solidRock(place, world): its walls, for feet
import { DEEP, rockFace, rockFeet } from './rockface.js'
import { inGorge } from './regions/throat.js'
import { people } from './queue.js'
import { gazeFrom, standingOn, turned } from './standing.js'
import { looksLike, staysAt, staysOf } from './stays.js'
import { keeper } from './tenants.js'
import { seenAt } from './wake.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, DEG = 180 / Math.PI, EYES = 1.62
// #region measures
// Two walls of rock on the western side, from their southern end to their northern one: [meters after the waterfall, meters to the east of the river]. In a crack somebody stands from the beginning (who: his number in the list of people), or only later.
// DOOR: the wide crack. many: so many on each side of the free place. room: half of what they leave free.
export const WALLS = [
  { from: [92.6, -11.3], to: [79.6, -8.0], high: 17, cracks: [{ at: 1.5, wide: .17, high: 8.5 }, { at: 3.4, wide: .19, high: 13.6, who: 1 }, { at: 6.2, wide: .16, high: 5.6 }, { at: 7.9, wide: .18, high: 11.8 }, { at: 10.7, wide: .18, high: 7.4, who: 4 }, { at: 12.2, wide: .16, high: 10.2 }], hairs: [[2.5, 0, 3.4, .35], [5.0, 4.2, 9.5, -.5], [9.2, 0, 2.2, -.22], [9.5, 6.5, 12.5, .5]] },
  { from: [72.0, -7.55], to: [64.0, -7.85], high: 15, ends: [false, false], cracks: [{ at: 1.25, wide: .18, high: 9.2, who: 0 }, { at: 4.0, wide: 1.9, high: 11.5 }, { at: 6.75, wide: .17, high: 6.4 }], hairs: [[2.2, 5, 11, -.4], [6.0, 0, 2.6, .25]] },
]
export const DOOR = { wall: 1, crack: 1, many: 8, room: .37 }
// The row stands across the way, from the rock to the water. shoulder: so much room somebody has in it. least: and so much is enough.
export const ROW = { gone: 75.6, from: -7.02, to: -4.66, n: 6, least: .074 }
const shoulder = (ROW.to - ROW.from) / ROW.n
// #endregion

// #region here
// Where everything stands on this night, with angles in radians. of(x, z): meters along the row and meters in front of it.
export function layOf(place, world) {
  const to = place.here ? (x, z) => place.here(x, z) : (x, z) => [x, z], H = world.tables.height, spot = (gone, side) => to(...inGorge(gone, side)), way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  const walls = WALLS.map(w => { const a = spot(...w.from), b = spot(...w.to), along = way(a, b), out = [-along[1], along[0]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x, z = 0) => [a[0] + along[0] * x + out[0] * z, a[1] + along[1] * x + out[1] * z]; return { ...w, long, at, along, out, y: H.at(...at(long / 2, .7)), facing: Math.atan2(...out) } })
  const a = spot(ROW.gone, ROW.from), b = spot(ROW.gone, ROW.to), east = way(a, b), south = [-east[1], east[0]], row = { at: (s, z = 0) => [a[0] + east[0] * s + south[0] * z, a[1] + east[1] * s + south[1] * z], of: (x, z) => [(x - a[0]) * east[0] + (z - a[1]) * east[1], (x - a[0]) * south[0] + (z - a[1]) * south[1]], facing: Math.atan2(...south), long: ROW.to - ROW.from }
  return { walls, row, high: (x, z) => H.at(x, z), stair: spot(58, -6.8) }
}
// #endregion

// #region row
// How wide each of them is at the moment, if somebody goes through between them. across: where he goes, in meters from the rock. need: half of the room that he needs. cut: so many of them stand on the side of the rock.
// Whoever is closest to him makes himself narrow first. The others only do it if that was not enough.
export function narrowed(across, need, cut, long = ROW.to - ROW.from, n = ROW.n) {
  const p = long / n, W = Array(n).fill(p), fit = (list, room) => { let over = list.length * p - room; for (const i of list) { const save = hold(over, 0, p - ROW.least); W[i] -= save; over -= save } }
  if (need > 0) { fit(Array.from({ length: cut }, (_, k) => cut - 1 - k), Math.max(0, across - need)); fit(Array.from({ length: n - cut }, (_, k) => cut + k), Math.max(0, long - across - need)) } return W
}
function rowOf(world, lay) {
  const { row } = lay, n = ROW.n, S = { w: Array(n).fill(shoulder), cut: n >> 1, last: null, along: 9, across: 0, through: 0, coughs: 1e9, moves: Array(n).fill(false) }, says = (now, word, [x, z], up) => now.says.push([word, x, lay.high(x, z) + up, z])
  const think = now => {
    if (S.last === now.t) return; S.last = now.t; const { guest: g, dt } = now, [s, z] = row.of(g.x, g.z), inside = s > -.5 && s < row.long + .5, need = inside ? .45 * soft(3.6, 1.7, Math.abs(z)) : 0; if (Math.abs(z) > 1.5) S.cut = hold(Math.round(s / shoulder), 0, n)
    const W = narrowed(hold(s, .3, row.long - .2), need, S.cut), k = now.fresh ? 1 : 1 - Math.exp(-5.5 * dt); W.forEach((w, i) => { if (S.w[i] - w > .12 && !S.moves[i]) says(now, 'sole', row.at((i + .5) * shoulder), .05); S.moves[i] = S.w[i] - w > .12; S.w[i] += (w - S.w[i]) * k })
    // When he is through, one of them coughs.
    if (Math.sign(z) !== Math.sign(S.along) && inside && Math.abs(z) < 2) S.coughs = now.t + 1.7; if (now.t > S.coughs) { S.coughs = 1e9; says(now, 'cough', row.at(1.4), 1.5) } S.along = z; S.across = s
  }
  return (q, i, now) => {
    think(now); let s = 0; if (i < S.cut) for (let k = 0; k < i; k++) s += S.w[k]; else { s = row.long; for (let k = n - 1; k > i; k--) s -= S.w[k]; s -= S.w[i] } s += S.w[i] / 2
    const [x, z] = row.at(s, .03 * Math.sin(2.7 * i)), { guest: g, dt } = now, d = Math.abs(S.along); q.x = x; q.z = z; q.y = lay.high(x, z); q.turn = row.facing; q.thin = hold(1 - S.w[i] / shoulder, 0, .84); q.size = 1
    // From far away they look at whoever comes. When he is close, they look past him, because that is polite. Only one of them forgets it.
    const a = turned(Math.atan2(g.x - x, g.z - z) - q.turn), before = Math.abs(a) < 1.5, polite = i !== 3 && d < 3.4, down = -Math.atan2(g.y - q.y - EYES, Math.max(.5, Math.hypot(g.x - x, g.z - z))), yaw = !before || d > 26 ? 0 : polite ? (i < S.cut ? -1 : 1) * (.34 + .12 * (i % 3)) : hold(a, -1.1, 1.1), nod = !before || d > 26 ? 0 : polite ? -.13 : hold(down, -.4, .5), k = now.fresh ? 1 : 1 - Math.exp(-(2 + .5 * (i % 3)) * dt); q.yaw += (yaw - q.yaw) * k; q.nod += (nod - q.nod) * k
  }
}
// #endregion

// #region door
// They fill the cleft from wall to wall. Whoever stops in front of it is given a place, and while he stands in it, they come up to him until they touch him. Then they look where he looks, one after the other.
const spotOf = lay => { const w = lay.walls[DOOR.wall], c = w.cracks[DOOR.crack]; return { w, c, at: (x, z = 0) => w.at(c.at + x, z) } }
function doorOf(world, lay) {
  const { w, c, at } = spotOf(lay), m = DOOR.many, half = c.wide / 2, S = { open: 0, last: null }, middle = at(0, -.40), look = gazeFrom({ at: middle, wide: .46, facing: w.facing }, .8)
  const think = now => { if (S.last === now.t) return; S.last = now.t; const { guest: g, dt } = now, d = Math.hypot(g.x - middle[0], g.z - middle[1]), there = staysOf(world).throat || world.now.stayed, want = there ? .055 : d < .5 ? DOOR.room - .04 : d < 3.4 ? DOOR.room : 0; if (want > .3 && S.open < .02) now.says.push(['sole', middle[0], w.y + .05, middle[1]]); S.open += (want - S.open) * (now.fresh ? 1 : 1 - Math.exp(-2.4 * dt)) }
  // i: from 0 beside the free place to the one at the wall. side: −1 to the south of it, 1 to the north.
  return (q, i, now, side) => {
    think(now); const p = (half - .015 - S.open) / m, [x, z] = at(side * (S.open + (i + .5) * p), -.42 + .035 * Math.sin(2.1 * i + side)), { guest: g, dt } = now, breath = .012 * Math.sin(1.1 * now.t + 1.9 * i + side), d = Math.hypot(g.x - middle[0], g.z - middle[1]), mine = look(now, .3 + .14 * i), k = now.fresh ? 1 : 1 - Math.exp(-4 * dt)
    q.x = x; q.z = z; q.y = w.y; q.turn = w.facing; q.size = 1; q.thin = hold(1 - .97 * p / .42 + breath, 0, .9)
    // The one beside the free place looks at whoever could take it.
    const a = turned(Math.atan2(g.x - x, g.z - z) - q.turn), yaw = mine !== null ? hold(mine, -1.6, 1.6) : !i && side > 0 && d < 5 ? hold(a, -1.2, 1.2) : 0; q.yaw += (yaw - q.yaw) * k; q.nod += ((mine !== null ? look.state.down : 0) - q.nod) * k
  }
}
// #endregion

// #region cracks
// Somebody in a crack: deep in it, so that one sees him only from the front. When the visitor is past all of them and does not look, somebody comes out of each crack and stands in front of it.
const INSIDE = -.40, OUTSIDE = .36, ALL = WALLS.flatMap((w, a) => w.cracks.map((c, b) => ({ a, b, who: c.who, wide: c.wide }))).filter(c => c.wide < .5)
function cracksOf(world, lay) {
  const S = ALL.map(() => ({ out: false })), [sx, sz] = lay.stair, first = lay.walls[0], end = first.at(first.long, 0)
  return (q, n, now) => {
    const { a, b, who } = ALL[n], w = lay.walls[a], c = w.cracks[b], s = S[n], { guest: g, dt } = now, [x0, z0] = w.at(c.at, INSIDE), d = Math.hypot(g.x - x0, g.z - z0)
    // Past: he stands on the stair, or on the way to it, and it is farther to the crack than to the stair.
    const past = Math.hypot(g.x - sx, g.z - sz) < 24 && d > 9.5 && Math.hypot(g.x - end[0], g.z - end[1]) > 9 || !!world.now.watched; if (past !== s.out && seenAt(x0, w.y + 1, z0, 1.1) < .02) s.out = past
    if (world.now.watched) s.out = true; const [x, z] = w.at(c.at, s.out ? OUTSIDE + .10 * Math.sin(5 * n) : INSIDE); q.x = x; q.z = z; q.y = w.y; q.turn = w.facing; q.size = s.out || who !== undefined ? 1 : 0; q.thin = hold(1 - .82 * c.wide / .42 + .01 * Math.sin(1.2 * now.t + n), 0, .9)
    const yaw = s.out ? hold(turned(Math.atan2(g.x - x, g.z - z) - q.turn), -1.75, 1.75) : 0, down = s.out ? hold(-Math.atan2(g.y - q.y - EYES, Math.max(1, d)), -.6, .4) : 0, k = now.fresh ? 1 : 1 - Math.exp(-2.4 * dt); q.yaw += (yaw - q.yaw) * k; q.nod += (down - q.nod) * k
  }
}
// #endregion

// #region everybody
// Who stands where: [which of the people of the line (queue.js), row, door or crack, number, side].
const WHO = [...[0, 1, 4, 3, 5, 2].map((k, i) => [k, 'row', i]), ...[-1, 1].flatMap(side => (side < 0 ? [4, 2, 0, 6, 1, 0, 2, 4] : [0, 6, 4, 0, 2, 4, 1, 6]).map((k, i) => [k, 'door', i, side])), ...ALL.map(({ who }, i) => [who ?? (3 * i + 2) % 8, 'crack', i])]
export function everybody(stage, world, lay) {
  const does = { row: rowOf(world, lay), door: doorOf(world, lay), crack: cracksOf(world, lay) }, [x, z] = lay.row.at(1), y = lay.high(x, z)
  return people().map((person, k) => { const mine = WHO.filter(w => w[0] === k); return standingOn(stage, mine.map(() => [x, y, z, 0, 1]), { person, name: `narrow ${k}`, near: 7, middle: 18, far: 200, solid: q => { const [, what, i] = mine[q.i]; return what === 'row' ? Math.max(.05, .19 * (1 - 1.3 * q.thin)) : what === 'door' ? (i ? 0 : .04) : q.thin > .5 ? .10 : .19 }, does(q, now) { const [, what, i, side] = mine[q.i]; does[what](q, i, now, side) } }) })
}
const LOOKS = looksLike('throat', () => ({ thin: .80 }))
export function narrowIn(place, world) {
  const lay = layOf(place, world), sea = world.options.water, { w, at } = spotOf(lay), [x, z] = lay.row.at(1)
  return [
    ...lay.walls.map((q, i) => ({ key: `rock face ${i}`, at: q.at(0), y: q.y + sea, turn: q.facing * DEG, part: rockFace(q) })),
    { key: 'the narrow ones', at: [x, z], y: lay.high(x, z) + sea, turn: 0, part: keeper('the narrow ones', stage => everybody(stage, world, lay), world) },
    { ...staysAt(world, { key: 'throat', at: at(0, -.40), y: w.y, facing: w.facing, wide: .44, ...LOOKS() }), y: w.y + sea },
  ]
}
export function solidRock(place, world) { const lay = layOf(place, world); return lay.walls.flatMap(w => rockFeet(w).map(([x, z, r]) => [...w.at(x, z), r])) }
// #endregion
