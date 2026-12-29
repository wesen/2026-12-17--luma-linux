// The ways of the large world, as data. A way over land is found by its cost, gets a height of its own, and the land is cut along it.
// A way that leads over nothing (a bridge, boards over water, a stair on a wall) brings its own floor. Nothing in here draws.
import { hold, lerp, soft, wavy, TAU, REACH } from './earth.js'
import { cheapest, calm, evenly, mover, FOOT } from './atlas.js'
import { outer, inner, ledge, axis, onLedge, turnAt, broken, edgeOut, shapeAt, SPIRAL, COLUMN, HALL } from './whorl.js'
import { GATES, COURT, gatesOf } from './regions/hollow.js'
import { ROPES, DOWN } from './regions/throat.js'
import { axisOf, RAIL, WAITER, waysPast } from './valley.js'
import { NET } from './net.js'
import { placeFinds, afoot, finds as FINDS } from './finds.js'

export const GENTLE = .155, STEEP = .72          // the steepest path, and the steepest stair, in meters up for each meter forwards
export const FREEBOARD = .55                       // so high above the water lie the boards

// ---------------------------------------------------------------- over land

// #region found
// From point to point over the land. Water, slopes and rooms that belong to somebody cost more, and on another island nobody goes through the wall of the shell. And no meadow is even: some of its places cost a little more than others, so no way runs straight.
export function found(sketch, points, { seed, rooms = [], sea = 0, chart = null }) {
  const { height: H } = sketch, { n, cell, v } = H, wide = 2, line = []
  const taken = new Map(); for (const { at: [x, z], keep, cost: much = 9 } of rooms) for (let j = Math.floor(H.row(z - keep)); j <= H.row(z + keep); j++) for (let i = Math.floor(H.col(x - keep)); i <= H.col(x + keep); i++) if (Math.hypot(H.x(i) - x, H.z(j) - z) < keep) taken.set(j * n + i, Math.max(much, taken.get(j * n + i) ?? 0))
  const cost = (q, rise) => { const a = Math.abs(rise), y = v[q], x = H.x(q % n), z = H.z(Math.floor(q / n)); return (chart && x * x + z * z < 2750 ? 40 : 0) + 1 + 5 * a + 16 * Math.max(0, a - .2) + (y < sea + .25 ? 1.6 + (y < sea - 1.6 ? 3 : 0) : 0) + (taken.get(q) ?? 0) + 1.7 * hold(.5 + 1.2 * wavy(x, z, 11, seed + 60)) }
  // Usually it is enough to look 26 meters to all sides. If the straight line leads through the shell, there has to be room for a way around it.
  const room = ([ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = hold(-(ax * dx + az * dz) / (dx * dx + dz * dz || 1)); return Math.max(26, 74 - Math.hypot(ax + dx * t, az + dz * t)) }
  for (let k = 1; k < points.length; k++) { const piece = cheapest(H, points[k - 1], points[k], cost, chart ? room(points[k - 1], points[k]) : 26); line.push(...k > 1 ? piece.slice(1) : piece) }
  return line.length > 1 ? evenly(calm(line, 9), wide / 2) : points.map(p => p.slice(0, 2))          // both ends in one square of the table
}
// #endregion

// On another island, the cheapest line to a point and on from there can be the same line back again. Nobody goes there and turns around, so whatever comes back to itself is cut off. only(cut, rest): is it the only piece of the line that comes into some district? Then it stays, even if there is but one bridge to it.
const unlooped = (line, only = null) => { const out = [...line], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), thin = (i, j) => { for (let k = 1; k < (j - i) / 2; k++) if (far(out[i + k], out[j - k]) > 7) return false; return true }; for (let i = 0; i < out.length; i++) { let last = -1; for (let j = i + 7; j < Math.min(out.length, i + 130); j++) if (far(out[j], out[i]) < 1.7 && thin(i, j)) last = j; if (last > 0 && !only?.(out.slice(i + 1, last), [...out.slice(0, i + 1), ...out.slice(last)])) out.splice(i + 1, last - i - 1) } return out.length > 3 ? evenly(out, 1) : line }
// #region graded
// What height does the way get? It follows the land, smoothed over some meters, and never becomes steeper than a stair. Where the land lies under water, there are boards.
// Every point gets a word that says how one goes there: path, stair or boards. land.bare(x, z): here nobody has built anything, and one simply walks up, however steep it is.
// A region may write a part behind such a circle: [u, v, r, part]. Such a part stays bare only as a whole. On a night on which the land is so steep there that a way has to be built, it is built, also where it falls away beside the way (sheer).
const sheer = (line, i, land) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = 1.2 * (b[1] - a[1]) / l, v = 1.2 * (a[0] - b[0]) / l, [x, z] = line[i]; return Math.abs(land(x + u, z + v) - land(x - u, z - v)) > 1.4 }
const bareOn = (line, y, raw, land) => { const of = line.map(([x, z]) => land.bare?.(x, z) || 0); for (const part of new Set(of)) if (part > 1 && of.some((q, i) => q === part && (Math.abs(y[i] - raw[i]) > .45 || sheer(line, i, land)))) of.forEach((q, i) => { if (q === part) of[i] = 0 }); return of.map(q => q > 0) }
export function graded(line, land, sea = 0, soft = false) {
  const n = line.length, raw = line.map(([x, z]) => land(x, z)), wet = raw.map(y => y < sea + .22), run = 3
  const mean = (list, r) => list.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const q = list[hold(i + k, 0, n - 1)], g = r + 1 - Math.abs(k); s += g * q; w += g } return s / w })
  let y = mean(raw.map(v => Math.max(v, sea + FREEBOARD - .1)), run)
  // Not steeper than a stair: twice from both ends, once from above and once from below, and the middle of the two.
  const cap = (list, most, up) => { const a = [...list], better = up ? Math.max : Math.min, s = up ? -1 : 1; for (let i = 1; i < n; i++) a[i] = up ? Math.max(a[i], a[i - 1] - most) : Math.min(a[i], a[i - 1] + most); for (let i = n - 2; i >= 0; i--) a[i] = up ? Math.max(a[i], a[i + 1] - most) : Math.min(a[i], a[i + 1] + most); return a }
  const step = STEEP * .9, a = cap(y, step, true), b = cap(y, step, false); y = y.map((_, i) => (a[i] + b[i]) / 2)
  const slope = i => Math.abs(y[Math.min(n - 1, i + 1)] - y[Math.max(0, i - 1)]) / (Math.min(n - 1, i + 1) - Math.max(0, i - 1)), bare = bareOn(line, y, raw, land), how = y.map((_, i) => wet[i] ? 'boards' : slope(i) > GENTLE && !bare[i] ? 'stair' : 'path')
  // Short pieces join their neighbors: nobody builds a stair of one meter, and boards reach a little over the bank.
  const spread = (word, least, over) => { for (let i = 0; i < n;) { if (how[i] !== word) { i++; continue } let j = i; while (j < n && how[j] === word) j++; if (j - i < least) for (let k = i; k < j; k++) how[k] = 'path'; else { for (let k = Math.max(0, i - over); k < Math.min(n, j + over); k++) how[k] = word } i = j + over + 1 } }
  const close = (word, gap) => { let last = -99; for (let i = 0; i < n; i++) if (how[i] === word) { if (i - last > 1 && i - last <= gap) for (let k = last + 1; k < i; k++) how[k] = word; last = i } }
  close('boards', 5); spread('boards', 3, 2); close('stair', 3); spread('stair', 3, 0)
  for (let i = 0; i < n; i++) if (how[i] === 'boards') y[i] = Math.max(sea + FREEBOARD, y[i])
  // A path that is still a little too steep is leveled out between its stairs.
  for (let round = 0; round < 40; round++) for (let i = 1; i < n; i++) if (how[i] === 'path' && how[i - 1] === 'path' && !bare[i] && !bare[i - 1]) { const d = y[i] - y[i - 1], most = GENTLE * .96; if (Math.abs(d) > most) { const e = (Math.abs(d) - most) / 2 * Math.sign(d); y[i] -= e; y[i - 1] += e } }
  return line.map(([x, z], i) => ({ x, y: y[i], z, how: how[i], ...bare[i] && { bare: true }, ...how[i] === 'boards' && DECK, ...how[i] === 'boards' && soft && { low: sea + FREEBOARD } }))          // soft: boards may give in a little where a stair meets them (agree)
}
// #endregion

// ---------------------------------------------------------------- ways that somebody has built, and those of the Whorl

const fixed = (points, how, wide, more = {}) => evenly(points, 1).map(([x, y, z]) => ({ x, y, z, how, wide, ...more }))
const DECK = { deck: true }, SHELL = { on: 'shell' }, SHEER = { sheer: true }
const smooth3 = (points, closer = 3) => { const out = [], last = points.length - 1; for (let i = 0; i < last; i++) { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => points[hold(k, 0, last)]), n = Math.max(1, Math.round(Math.hypot(...c.map((v, q) => v - b[q])) / closer)); for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, q) => q === 1 ? lerp(b[1], c[1], t) : .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) } } out.push(points[last]); return out }

// #region gorge
// Places as the districts write them, [x, z, y], become a way. Where it is steeper than a path, it is a stair.
const written = (list, wide, more = {}) => fixed(smooth3(list.map(([x, z, y]) => [x, y, z]), 2), 'path', wide, more).map((p, i, all) => { const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)]; return Math.abs(b.y - a.y) > GENTLE * 1.2 * Math.hypot(b.x - a.x, b.z - a.z) ? { ...p, how: 'stair' } : p })
// Over the gorge on a bridge of ropes, which hangs through, and down its western wall to the river, where dry stones lead to the foot of the hill with the gates (regions/throat.js).
export function throughGorge() {
  const { from: [ax, az], to: [bx, bz], y, sag } = ROPES, over = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [lerp(ax, bx, t), y - 4 * sag * t * (1 - t), lerp(az, bz, t)] })
  return { over: fixed(over, 'bridge', 1.8, DECK), down: written(DOWN, 2, SHEER) }
}
// #endregion

// #region gates
// Under the gates up the hill, past the doors of paper, and on to where the way up the Heap begins (regions/hollow.js).
export const CHAMBER = { at: [-19.6, -42.4], wide: 7, y: SPIRAL.foot }
export function throughGates() {
  const [x, z] = GATES.line.at(-1), { y } = COURT, out = [[x, y, z], [x + .6, y, z + 6], [x - 4, y, z + 15], [-14, y, -56.5], [FOOT.at[0], y, FOOT.at[1]], [CHAMBER.at[0], 14.5, CHAMBER.at[1]], onLedge(turnAt(212.5) - 1 + 1e-9, .56).map((v, i) => i === 1 ? 14.5 : v)]
  return [written(GATES.line, GATES.wide), fixed(smooth3(out), 'path', 2.6, SHEER)]
}
// #endregion

// #region climb
// Up along the ledge, now nearer to the edge and now nearer to the wall.
const swing = t => lerp(.55 + .13 * Math.sin(t * 9.3) - .05 * soft(2, 3.4, t), .9 - .06 * soft(1.5, 3, t), broken(t))
export const GATE = turnAt(262)
// Where it is steeper than a slope that one likes to walk, somebody has laid down whatever was there, as steps.
export const alongLedge = (a, b, wide = 2.6) => { const list = [], n = Math.max(2, Math.ceil(Math.abs(b - a) * 110)); for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n); list.push(onLedge(t, swing(t))) }
  return fixed(list, 'path', wide, SHELL).map((p, i, all) => { const q = all[Math.max(0, i - 1)], r = all[Math.min(all.length - 1, i + 1)]; return Math.abs(r.y - q.y) > .235 * Math.hypot(r.x - q.x, r.z - q.z) ? { ...p, how: 'stair', wide: 1.9 } : p })
}
// Around the shrine on the top, and down again on the other side: one single stair, narrow and as steep as a stair can be (RUN), over the whole height of the Heap. It crosses the way twice and ends at the gate.
const RUN = .88
export function throughCrown(gate = GATE) {
  const { top } = SPIRAL, low = ledge(gate), [x, z] = axis(top), place = (d, y, more = .62) => { const [ax, az] = axis(y), a = d / 360 * TAU; let r = shapeAt(d, y) + more; for (let k = turnAt(d); k <= SPIRAL.turns; k++) { const h = ledge(k) - y; if (h > -.02 && h < 3.2) r = Math.max(r, outer(k) + lerp(.95, more, soft(2, 3.2, h))) } return [ax + r * Math.sin(a), y, az + r * Math.cos(a)] }          // Below the edge of the way it keeps so far out that nobody comes back onto the way by mistake
  // From below upwards: straight up the side wherever that is not too steep, and otherwise so far around the hill as it takes. Where the way crosses it, it is level for a few steps.
  let d = ((SPIRAL.from + 360 * gate) % 360 + 360) % 360, p = place(d, low + .01, .1); const up = [p]; for (let y = low; y < top - .02;) { const h = Math.min(.5, top - y); y += h; let q = place(d, y - .001), flat = Math.hypot(q[0] - p[0], q[2] - p[2]); for (let n = 0; n < 40 && flat < h * RUN; n++) { d += 3 / (shapeAt(d, y - .001) + 1); q = place(d, y - .001); flat = Math.hypot(q[0] - p[0], q[2] - p[2]) } up.push(q); p = q }
  const down = up.reverse().map(([a, y, b], i, { length }) => [a, y + .28 * hold(Math.min(i, length - 1 - i) / 3), b]), start = SPIRAL.from + 360 * (SPIRAL.turns % 1), gone = ((d - start) % 360 + 360) % 360, round = (e, r) => { const a = e / 360 * TAU; return [x + r * Math.sin(a), top, z + r * Math.cos(a)] }
  return [fixed(smooth3([onLedge(SPIRAL.turns, .5), ...[.3, .62, .9].map(k => round(start + gone * k, 2.15)), round(d, 2.7), down[0]]), 'path', 1.8, SHELL), fixed(down, 'stair', 1.6, { ...DECK, high: true, bare: 'heapstair' })]
}
// #endregion

// ---------------------------------------------------------------- the ways of the net

// #region legs
// The ways in net.js are written as legs. Every maker gets points of the world, and gives points { x, y, z, how, wide, … }. c.y0 is the height from which a cave counts: the place where the way first goes below the ground.
// Two words are new here. under: this is a floor that lies below the land. round and high: how much room there is around it.
// The same curve, and between two given points it climbs evenly. smooth3 begins and ends slowly, so a stair would be steepest at its foot.
const steady = (points, closer = 2) => {
  const out = [], last = points.length - 1, all = smooth3(points, closer); let k = 0
  for (let i = 0; i < last; i++) { const n = Math.max(1, Math.round(Math.hypot(...points[i + 1].map((v, q) => v - points[i][q])) / closer)), piece = all.slice(k, k + n + 1), sum = [0]; for (let j = 1; j < piece.length; j++) sum.push(sum[j - 1] + Math.hypot(piece[j][0] - piece[j - 1][0], piece[j][2] - piece[j - 1][2])); for (let j = i ? 1 : 0; j < piece.length; j++) out.push(piece[j].map((v, q) => q === 1 || q > 2 ? lerp(points[i][q], points[i + 1][q], sum[j] / (sum.at(-1) || 1)) : v)); k += n }
  return out
}
const CAVE = { deck: true, under: true }, polarOf = (degrees, r) => { const a = degrees / 360 * TAU; return [r * Math.sin(a), r * Math.cos(a)] }
// A place on the shell: on which turn, in which direction, how far outside of the edge, and how high above the ledge.
export const atLedge = ([degrees, k, out, up = 0]) => { const t = turnAt(degrees, k), y = ledge(t), [x, z] = axis(y), [a, b] = polarOf(degrees, outer(t) + out); return [x + a, y + up, z + b] }
const heightOf = ([, , dy], { fixed = false }, c) => dy === null ? c.y0 : fixed ? dy : c.y0 + dy
// A point in the measures of a wonder: { by: 'skull', at: [to its side, up from its foot, ahead of it] }. So the way goes along when somebody moves the wonder.
const besides = ({ by, at: [a, up, b], round }, { wonders, land }) => { const w = wonders.find(q => q.key === by), t = w.turn / 360 * TAU, c = Math.cos(t), s = Math.sin(t); return [w.at[0] + c * a + s * b, land(...w.at) + up, w.at[1] - s * a + c * b, round] }
// The place of any point of a leg, as [x, y, z, round]. high(p): how the third number of a plain point is meant.
const placed = (p, c, high) => p.ledge ? atLedge(p.ledge) : p.by ? besides(p, c) : [p[0], high(p), p[1], p[3]]
const LEGS = {
  land(points, { wet = null, straight = false }, c) { const line = straight ? evenly(points.map(p => p.slice(0, 2)), 1) : found(c.sketch, points, c), list = graded(c.chart ? unlooped(line) : line, c.land, c.sea, !!c.chart); if (wet !== 'stones') return list
    // Stones where it is wet. Between two pieces of water, one goes over whatever looks out, and not steeper than a stair.
    const dry = list.map(p => p.how !== 'boards' || c.land(p.x, p.z) > c.sea + .34), far = i => { for (let k = 1; k < 9; k++) if (dry[i - k] === false || dry[i + k] === false) return k; return 9 }
    return list.map((p, i) => p.how !== 'boards' ? p : p.y > c.sea + FREEBOARD + .15 ? { ...p, how: 'path', deck: false } : dry[i] ? { ...p, y: Math.min(c.land(p.x, p.z), c.sea + .2 + .5 * far(i)), how: 'path', deck: false } : { ...p, y: c.sea + .2, how: 'stones', wide: 1.2 }) },
  // Stones in the water. Where the land looks out of it, one goes on the land, and from the way on which one has come, one goes down to them.
  stones: (points, { up = .2 }, c) => fixed(smooth3(points.map(([x, z]) => [x, c.sea + up, z]), 2), 'stones', 1.2, DECK).map((p, i) => { const down = c.at ? c.at.y - .4 * i : -99, y = c.land(p.x, p.z); return y > c.sea + .3 ? { ...p, y: Math.max(y, down), how: 'path', deck: false } : { ...p, y: Math.max(p.y, down) } }),
  // A stair that somebody has cut into the rock. The third number: meters above the place where it begins.
  cut: (points, { wide = 2, ...how }, c) => fixed(steady(points.map(p => placed(p, c, q => heightOf(q, how, c)).slice(0, 3))), 'path', wide, SHEER),
  // A fourth number makes a platform there, so many meters wide. through: where the land is higher, it gives way. bare: nothing is drawn below the feet, because something else is there, such as bark or bone.
  air: (points, { as = 'boards', wide = 1.6, bare = null, base = null, through = false }, c) => fixed(steady(points.map(p => placed(p, c, q => c.land(...base ?? q.slice(0, 2)) + q[2]).slice(0, 3)), 1), as, wide, { ...DECK, high: true, ...bare && { bare } }).map(p => { const room = points.find(q => q[3] && Math.hypot(q[0] - p.x, q[1] - p.z) < q[3] * .6); return { ...p, ...room && { wide: room[3] }, y: through ? p.y : Math.max(p.y, c.land(p.x, p.z) + .04) } }),
  helix({ at: [x, z], r, from, to, turn, steep, wide }, how, c) { const y0 = c.land(x, z), long = (to - from) / steep, n = Math.ceil(long / .9), out = []; for (let i = 0; i <= n; i++) { const [a, b] = polarOf(turn + long * i / n / r * 360 / TAU, r); out.push([x + a, y0 + lerp(from, to, i / n), z + b]) } return fixed(out, 'stair', wide, { ...DECK, high: true, inside: 'cap', mid: [x, z] }) },
  // Below the ground. As long as the land is not high enough above it for a ceiling, it is a cut that is open to the sky.
  cave: (points, { high = 3, window = false, ...how }, c) => { const list = fixed4(points.map(p => { const q = placed(p, c, r => heightOf(r, how, c)); q[3] ??= 1.4; return q })); return underground(!c.chart || how.closed ? list : deeper(window ? outOf(list, c) : list, high, window, c), high, c, how.closed) },
  hall: points => fixed(smooth3(points.map(([x, z]) => [x, HALL.floor, z])), 'cave', 2.4, { ...CAVE, round: 9, high: 30, own: 'hall' }),
  column: () => upTheColumn(HALL.floor),
}
const CRACK = { at: [-7.4, 56], sill: 9.3 }          // the crack in the foot of the shell, through which one comes inside
// Whatever leads through a wonder that has turned to the shell turns with it: all of it within 20 meters, and nothing from 34 meters on.
const swinging = (wonders, place) => { const w = wonders.find(q => q.swing && q.region === place.key); if (!w) return p => p; const [mx, mz] = w.at; return p => { const dx = p[0] - mx, dz = p[1] - mz, a = w.swing / 360 * TAU * soft(34, 20, Math.hypot(dx, dz)), c = Math.cos(a), s = Math.sin(a); return Object.assign([...p], { 0: mx + dx * c + dz * s, 1: mz + dz * c - dx * s }) } }
// By how many degrees has a region been turned that lies somewhere else now?
const turned = (move, [x, z]) => { const [a, b] = move([x, z]), [c, d] = move([x, z + 1]), angle = Math.atan2(c - a, d - b) / TAU * 360; return Math.abs(angle) < .01 ? 0 : angle }
// The same line as fixed() makes, but every point has a fourth number that changes along with it.
const fixed4 = points => { const line = evenly(steady(points, 1), 1); return line.map(([x, y, z, round]) => ({ x, y, z, round })) }
// On another island the cliff is not where this cave expects it. A cave that leads to nowhere else ends where the rock ends, and if the rock goes on, so does the cave, for up to forty meters.
function outOf(list, { land }) {
  const air = p => land(p.x, p.z) < p.y - .6, k = list.findIndex((p, i) => i > 8 && air(p)); if (k > 0) return list.slice(0, k + 1)
  const a = list.at(-5), b = list.at(-1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, more = []; for (let s = 1; s <= 40; s++) { const p = { ...b, x: b.x + (b.x - a.x) / l * s, z: b.z + (b.z - a.z) / l * s }; more.push(p); if (air(p)) return [...list, ...more] }
  globalThis.WAYLOG?.('blind', b.x, b.z, land(b.x, b.z) - b.y); return list
}
// And the land above it can be lower there. Where its ceiling would come out of a meadow, the cave goes deeper, as fast as somebody can climb. Only at its ends it stays where it was.
function deeper(list, high, window, { land, sea }) {
  const n = list.length, steep = .62, y0 = list[0].y, y1 = list.at(-1).y, y = list.map((p, i) => Math.min(i, n - 1 - i) < 7 ? p.y : Math.max(Math.min(p.y, land(p.x, p.z) - high - .3 * p.round - 1.4), sea + 1.4, y0 - steep * i, window ? -99 : y1 - steep * (n - 1 - i)))
  for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + steep); for (let i = n - 2; i > 0; i--) y[i] = Math.min(y[i], y[i + 1] + steep); return list.map((p, i) => ({ ...p, y: y[i] }))
}
function underground(list, high, { land }, closed = false) {
  const open = list.map(p => !closed && land(p.x, p.z) - p.y < high + .8)
  // Every mouth has a threshold: one step in front of it and one behind it the floor is level. The height that is missing there is made up within some meters.
  const y0 = list.map(p => p.y); for (let k = 1; k < list.length; k++) if (open[k] !== open[k - 1]) for (const step of [-1, 1]) { const i = step < 0 ? k - 1 : k, end = hold(i + step, 0, list.length - 1), gap = y0[k] - y0[end]; list[i].y = list[end].y = y0[k]; for (let m = 1; m < 7; m++) { const p = list[end + step * m]; if (p) p.y += gap * (1 - m / 7) } }
  return list.map((p, i) => open[i] ? { x: p.x, y: p.y, z: p.z, how: 'path', wide: Math.min(2.4, 2 * p.round), sheer: true, dug: true } : { ...p, how: 'cave', wide: 1.72 * p.round, high, ...CAVE })
}
// #endregion

// #region column
// Inside of the shell stands a column, and a stair winds around it two times. At its upper end boards lead over to a door in the wall, 46 meters above the ground.
function upTheColumn(y0) {
  const [degrees, k] = COLUMN.door, top = ledge(turnAt(degrees, k)), n = 96, out = []
  for (let i = 0; i <= n; i++) { const u = i / n, y = lerp(y0, top - .3, u), [x, z] = axis(y), [a, b] = polarOf(COLUMN.from + 360 * COLUMN.turns * u, COLUMN.stair); out.push([x + a, y, z + b]) }
  const last = out.at(-1), door = atLedge([degrees, k, inner(turnAt(degrees, k)) - outer(turnAt(degrees, k)) - 1.2]), sill = atLedge([degrees, k, inner(turnAt(degrees, k)) - outer(turnAt(degrees, k)) + 3.2]), end = atLedge([degrees, k, -3.8]), middle = last.map((v, i) => (v + door[i]) / 2)
  return [...fixed([[...polarOf(COLUMN.from, 9.4), 0], out[0]].map((p, i) => i ? p : [p[0], y0, p[1]]), 'cave', 2, { ...CAVE, own: 'hall' }), ...fixed(out, 'stair', 1.5, { ...CAVE, own: 'hall', inside: 'hall' }).slice(1), ...fixed(smooth3([last, [middle[0], middle[1] - .7, middle[2]], door]), 'boards', 1.4, { ...CAVE, own: 'hall', inside: 'hall' }).slice(1), ...fixed([door, sill], 'cave', 1.8, { ...CAVE, round: 1.2, high: 2.8, own: 'hall' }).slice(1), ...fixed([sill, end], 'path', 1.6, SHELL).slice(1)]          // the wall leans outwards, so the first steps on the ledge are still below it
}
// #endregion

// ---------------------------------------------------------------- the whole ring

// #region around
// The ring of another island (seated.js). It comes by all regions in the order of the plan, through each of them as the region wants it, and in between it finds its own way. Where the sea lies in between, it goes on boards.
// It goes up to the ledge of the shell over the heap in front of it, and on the side of the next region a stair leads down again.
function aroundIsland(places, wonders, land, sea, flush, pieces) {
  const { chart } = places, of = key => places.find(p => p.key === key), flow = key => chart.places.find(p => p.key === key).flow, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), put = (p, list) => { const swung = swinging(wonders, p); return list.map(([u, v]) => swung(p.place(u, v))) }
  // Nobody goes to the first point of a route if the second one is nearer. This holds for three points at each end.
  const trimmed = (list, from, to) => { let a = 0, b = list.length; while (from && a < 3 && b - a > 4 && far(from, list[a + 1]) < far(from, list[a])) a++; while (to && list.length - b < 3 && b - a > 4 && far(to, list[b - 2]) < far(to, list[b - 1])) b--; return list.slice(a, b) }
  // Where a region meets the next one, its route was drawn for other neighbors. Points that lie in the sea now are left out, and so is every end that one would only visit to turn around there.
  const dry = (list, p) => { const wet = ['fen', 'landing'].includes(p.like ?? p.key), out = wet ? list : list.filter(q => land(...q) > sea + .2), all = out.length > 2 ? out : list, k = Math.min(3, Math.max(0, all.length - 2 >> 1)); return all.map((q, i) => Object.assign([...q], { end: i < k || i >= all.length - k })) }          // two of them always stay, so the ring comes into every region
  const unbent = via => { const out = [...via]; for (let i = 1; i < out.length - 1; i++) { const [a, b, c] = [out[i - 1], out[i], out[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u) * Math.hypot(...v) || 1; if (b.end && (u[0] * v[0] + u[1] * v[1]) / l < -.42) { out.splice(i, 1); i = Math.max(0, i - 2) } } return out }
  // One begins in the first region of the plan, whatever it is called.
  const first = chart.loop[0], start = of(first), [out, home] = flow(first) > 0 ? [start.route, start.back] : [[...start.back].reverse(), [...start.route].reverse()], order = chart.loop, middle = key => chart.places.find(p => p.key === key).at; let via = []
  order.forEach((key, i) => {
    const next = middle(order[(i + 1) % order.length]); if (key === first) { via.push(...trimmed(dry(put(start, out), start), null, next)); return }
    // Under the gates one goes exactly below them, up to the doors or down from them, and past the doors.
    if (key !== 'whorl' && (of(key).like ?? of(key).name) === 'hollow') { const p = of(key), up = flow(key) >= 0, line = gatesOf(p), rest = p.route.slice(-2).map(([u, v]) => p.place(u, v)), list = up ? line : [...line].reverse(); flush(unbent([...via, ...up ? [] : [...rest].reverse(), list[0].slice(0, 2)])); pieces.push(written(list, GATES.wide)); via = [list.at(-1).slice(0, 2), ...up ? rest : []]; return }
    if (key !== 'whorl') { const p = of(key); via.push(...trimmed(dry(put(p, flow(key) < 0 ? [...p.route].reverse() : p.route), p), via.at(-1), next)); return }
    // Up over the heap, along the ledge to the top, and down to the gate.
    const [ax, az] = onLedge(turnAt(212.5) - 1 + 1e-9, .56).filter((_, k) => k !== 1), goal = order[(i + 1) % order.length] === first ? start.place(...home[0]) : middle(order[(i + 1) % order.length]), t = turnAt((Math.atan2(goal[0], goal[1]) / TAU * 360 + 360) % 360)
    // From the gate a stair leads to the first place that is dry and does not end below a wall, and it is not steeper than a comfortable one. If the ledge is too high or too low for the land on this side, the gate lies somewhere else on it.
    const down_ = gate => { const g = onLedge(gate, .97), l = far([g[0], g[2]], goal), at = s => [lerp(g[0], goal[0], s / l), lerp(g[2], goal[1], s / l)], high = s => land(...at(s)); let s = 9; while (s < Math.max(30, l - 4) && (high(s) < sea + .5 || Math.abs(g[1] - high(s)) / s > .52 || Math.abs(high(s + 5) - high(s)) > 3.4)) s++; const [x, z] = at(s), y = Math.max(land(x, z), sea + FREEBOARD), over = [0, .25, .5, .75, 1].some(t => { const a = lerp(g[0], x, t) - CRACK.at[0], b = lerp(g[2], z, t) - CRACK.at[1]; return Math.abs(a) < 6 && b > -4 && b < 24 }); return { gate, g, x, y, z, s, over, steep: Math.abs(g[1] - y) / s } }          // over: it would hang above the crack, through which somebody else comes inside
    const wish = t > .72 ? .045 : hold(t, .045, .45), gates = [0, -.05, .05, -.1, .1, -.15, .15, -.2, .2, -.25, .25, -.3, .3].map(k => wish + k).filter(k => k >= .045 && k <= .62).concat(.045).map(down_), { gate, g, x, y, z, steep } = gates.find(q => q.steep < .56 && !q.over) ?? gates.find(q => q.steep < .56) ?? gates.sort((a, b) => a.steep - b.steep)[0]
    flush(unbent([...via, FOOT.at])); pieces.push(fixed(smooth3([[FOOT.at[0], 14.45, FOOT.at[1]], [CHAMBER.at[0], 14.5, CHAMBER.at[1]], [ax, 14.5, az]]), 'path', 2.6, SHEER), alongLedge(0, SPIRAL.turns), ...throughCrown(gate))
    pieces.push(fixed([g, [x, y, z]], steep > .2 ? 'stair' : 'bridge', 2.2, DECK)); via = [[x, z]]
  })
  flush(unbent([...via, ...trimmed(dry(put(start, home), start), via.at(-1), null)]))
}
// #endregion

// #region journey
// All ways of the world. First the ring, through all ten regions and back to where one began. Then the branches that everybody sees, then the small places that no way leads to (finds.js), and at last the trails, some of which come by there, and the hidden ways.
// sketch: the rough table of the land, places: the regions at their places. region and wonders are those of the world.
export function journey(sketch, options, { region, wonders, flows, rock = null }) {
  const { places, base, shell } = sketch, { seed, water: sea } = options, land = (x, z) => shell(x, z) ?? base(x, z).y, of = key => places.find(p => p.key === key), inSlot = slot => places.find(p => p.slot === slot), throat = of('throat'), { chart = null } = places, start = of(chart ? chart.loop[0] : 'landing')
  { const bare = places.flatMap(p => (p.bare ?? []).map(([u, v, r, part = 0]) => [...p.place(u, v), r, part + 1])); if (bare.length) land.bare = (x, z) => bare.find(([a, b, r]) => Math.hypot(x - a, z - b) < r)?.[3] ?? 0 }
  const loop = ['south', 'southeast', 'east', 'northeast', null, 'northwest', 'west', 'southwest'], first = loop.indexOf(start.slot), order = loop.map((_, i) => loop[(i + first) % loop.length]), pieces = [], rooms = sketch.rooms ?? []
  const gorge = chart ? null : throughGorge(), gate = onLedge(GATE, .97), head = gorge?.over[0]
  const close = (list, { middle: [a, b], radius }) => list.some(([x, z]) => Math.hypot(x - a, z - b) < .7 * radius), only = (cut, rest) => places.some(p => !p.shell && close(cut, p) && !close(rest, p))
  // The last train leaves over its rails, at the height of the halt. Where a stair would come up right in the middle of them, through a pier and through the sleepers, it begins earlier, and the way crosses the rails as high as they are.
  const halt = chart && wonders.find(w => w.key === 'train'), crossed = line => {
    const made = graded(line, land, sea, true); if (!halt) return made; const a = (halt.turn ?? 0) / 180 * Math.PI, s = Math.sin(a), c = Math.cos(a), off = (x, z) => [(x - halt.at[0]) * c - (z - halt.at[1]) * s, (x - halt.at[0]) * s + (z - halt.at[1]) * c], rails = land(...halt.at), at = []
    for (let i = 1; i < made.length; i++) { const [p, q] = [made[i - 1], made[i]], [a, b] = off(p.x, p.z), [u, v] = off(q.x, q.z); if (b * v > 0 || b === v) continue; const t = b / (b - v), over = rails - p.y - (q.y - p.y) * t, x = a + (u - a) * t; if (over > .3 && over < 1.7 && x > 9 && x < 190) at.push(x) }
    return at.length ? graded(line, Object.assign((x, z) => { const [u, v] = off(x, z); return Math.abs(v) < 3.4 && at.some(q => Math.abs(u - q) < 5) ? Math.max(land(x, z), rails) : land(x, z) }, land), sea, true) : made
  }
  const flush = via => { if (via.length > 1) { const line = found(sketch, via, { seed, rooms, sea, chart }); pieces.push(chart ? crossed(unlooped(line, only)) : graded(line, land, sea)) } }
  let via = []; if (chart) aroundIsland(places, wonders, land, sea, flush, pieces); else {
  for (const slot of order) {
    if (slot) { via.push(...inSlot(slot).route.map(([u, v]) => inSlot(slot).place(u, v))); continue }
    flush([...via, [head.x + 9, head.z + 2], [head.x, head.z]])
    pieces.push(gorge.over, gorge.down, ...throughGates(), alongLedge(0, SPIRAL.turns), ...throughCrown())
    const next = order[(order.indexOf(null) + 1) % order.length], goal = next === start.slot ? start.place(...start.route[0]) : inSlot(next).place(...inSlot(next).route[0]), y = land(...goal), mid = t => gate.map((v, i) => lerp(v, [goal[0], y, goal[1]][i], t)), bow = [goal[1] - gate[2], gate[0] - goal[0]], l = Math.hypot(...bow)
    pieces.push(fixed(smooth3([gate, ...[.25, .5, .75].map(t => { const p = mid(t); return [p[0] + bow[0] / l * 5 * Math.sin(Math.PI * t), p[1] + 1.2 * Math.sin(Math.PI * t), p[2] + bow[1] / l * 5 * Math.sin(Math.PI * t)] }), [goal[0], y, goal[1]]]), 'bridge', 1.8, DECK).map((p, i, { length }) => i > length * .4 && land(p.x, p.z) > p.y - .25 ? { ...p, how: 'path', deck: false } : p))          // where the land is as high as the bridge, the bridge ends
    via = []
  }
  flush([...via, ...start.back.map(([u, v]) => start.place(u, v))]) }
  let crack_; const ring = joined(pieces, sea), all = [{ key: 'ring', kind: 'trodden', ring: true, title: 'The ring', points: ring }], c = { sketch, land, sea, seed, rooms, chart }, known = key => all.find(w => w.key === key) ?? (key === 'stones' && crack_?.direct ? all[0] : undefined)
  // The nearest place of a way from which one can turn off. Nobody turns off in the middle of a bridge, but one can step down from boards. If a height is given, any floor counts that is near in all three directions.
  const turnoff = ([x, z], way = all[0], y = null) => { let best = null, far = Infinity; way.points.forEach((p, i) => { if (chart && y === null && p.on !== 'shell' && !p.under && p.x * p.x + p.z * p.z < 3000) return; if (y === null && p.deck && !p.under && p.how !== 'stones' && (p.how !== 'boards' && p.low === undefined || p.high) || p.how === 'ride') return; const d = Math.hypot(p.x - x, p.z - z, y === null ? p.on === 'shell' ? chart ? 400 : 60 : 0 : p.y - y) + (chart && y === null && !p.deck && (way.points[i - 4]?.deck || way.points[i + 4]?.deck) ? 9 : 0); if (d < far) { far = d; best = { p, i } } }); return best }          // on another island not right beside the end of a stair, because it is narrow there
  const aside = points => { const { p: from } = turnoff(points[0]); return graded(found(sketch, [[from.x, from.z], ...points], c), land, sea) }

  // All points of ways on the land, in cells of three meters, so that somebody new can ask who has been here before.
  const cells = new Map(), cellOf = (x, z) => Math.floor(x / 3) * 4096 + Math.floor(z / 3), remember = points => { for (const p of points) if (!p.deck && p.on !== 'shell') { p.of = points; const k = cellOf(p.x, p.z); (cells.get(k) ?? cells.set(k, []).get(k)).push(p) } }
  // Nobody lays a new way right beside the boards of another one. Crossing them is allowed.
  const planks = () => all.flatMap(w => w.kind === 'ride' ? [] : w.points.filter((p, i) => i % 2 === 0 && p.deck && !p.under && p.y < land(p.x, p.z) + 4.5).map(p => ({ at: [p.x, p.z], keep: 2.4, cost: 4 })))
  const over = new Map(), planked = (p, q, wide) => { over.set(p, [q.of, p.wide]); Object.assign(p, { deck: true, how: 'boards', wide }) }, unplanked = p => { Object.assign(p, { deck: false, how: 'path', wide: over.get(p)[1] }); over.delete(p) }          // boards over the cut that another way has made. If that way goes, they go as well
  const gone = new Set(), beside = (p, within = null) => { let best = null, far = 9; for (let a = -3; a <= 3; a += 3) for (let b = -3; b <= 3; b += 3) for (const q of cells.get(cellOf(p.x + a, p.z + b)) ?? []) { if (q.of === p.of || gone.has(q.of)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < far && d < (within ?? (p.wide + q.wide) / 2 + .9)) { far = d; best = q } } return best }
  remember(ring); const joints = []
  // The crack in the foot of the shell lies nine meters above the sea, and the land in front of it can have any height. So the last piece of the line to it is a stair, as long as it has to be, and no stair at all where the land is right.
  // If the shortest line does not leave enough room for it, or comes too near to somebody else, the line makes a detour through a place in front of the shell.
  const crack = () => {
    if (crack_ !== undefined) return crack_; crack_ = null; const high = ([x, z]) => Math.max(land(x, z), sea + FREEBOARD), own = { ...c, rooms: [...rooms, ...planks()] }
    for (const turn of [null, 0, -35, 35, -70, 70]) {
      const [dx, dz] = turn === null ? [0, 0] : polarOf(10 + turn, 17), via = turn === null ? [] : [[CRACK.at[0] + dx, CRACK.at[1] + dz]], { p } = turnoff(via[0] ?? CRACK.at), line = unlooped(found(sketch, [[p.x, p.z], ...via, CRACK.at], own)).reverse(), h = line.map(high), last = Math.min(40, line.length - 1); let k = 0
      while (k <= last && (Math.abs(h[k] - CRACK.sill) > (k ? .59 * k + .6 : 2.6) || Math.abs((h[k + 5] ?? h[k]) - h[k]) > 3.2)) k++; if (k > last) continue; const direct = line.length - k < 9; if (direct) k = line.length - 1          // the nearest way is so near that the stair begins right there
      const others = all.flatMap(w => w.kind === 'ride' ? [] : w.points.filter(q => !q.under && q.on !== 'shell')), busy = k > 3 && others.some(q => [.3, .55, .8].some(t => { const [x, z] = line[Math.round(t * k)]; return Math.hypot(q.x - x, q.z - z) < 3.4 })) || line.slice(k, -8).some(([x, z], i) => others.some(q => q.deck && Math.abs(q.y - h[k + i]) > .4 && Math.abs(q.y - h[k + i]) < 2.6 && Math.hypot(q.x - x, q.z - z) < 2.4)), much = k + .12 * line.length + (busy ? 30 : 0)
      if (!crack_ || much < crack_.much) crack_ = { much, direct, foot: line[k], before: line.slice(k).reverse().filter((_, i, { length }) => i === length - 1 || i === 1 || i % 12 === 7 && i < length - 6), stair: k ? line.slice(0, k + 1).reverse() : null }; if (!busy && k < 4) break
    }
    return crack_
  }
  // On another island a region may lie anywhere, so a way of the net has points that do not fit there: in the wall of the shell, or far out in the sea. They are left out. Whoever goes up to the ledge does it where the ledge is low.
  const moved = place => { const move = mover(place); if (!chart) return move; const swung = swinging(wonders, place); return p => swung(move(p)) }
  // The stair to the ledge begins so far away from the wall that nobody has to climb, and it arrives where the slab of the street begins. Between them the land can stand in steps, so the stair goes over them. If the ledge is too high there, the way ends below it.
  const steepest = (d, r, y, out, end) => { let best = [(end - y) / (r - out), out, end]; for (let q = out + .5; q < r - .4; q += .5) { const h = land(...polarOf(d, q)) + .06, s = (h - y) / (r - q); if (s > best[0]) best = [s, q, h] } return best }
  const climbing = (spec, legs, k, move) => {
    const last = legs[k - 1][1].at(-1), [x, z] = last.here ?? move(last), d = (Math.atan2(x, z) / TAU * 360 + 360) % 360, t = turnAt(d), rim = edgeOut(t) + .5, [ax, az] = axis(ledge(t)), out = outer(t) + rim + ax * Math.sin(d / 360 * TAU) + az * Math.cos(d / 360 * TAU), end = ledge(t) + .05, up = r => ledge(t) - land(...polarOf(d, r)); let r = 58; while (r < 79 && steepest(d, r, land(...polarOf(d, r)), out, end)[0] > .72) r++
    // Does somebody walk along between its foot and the wall, where it is not yet high enough for him? Then it begins behind him, if it does not get too steep.
    const [ux, uz] = polarOf(d, 1), across = Math.max(-1, ...all.flatMap(w => w.kind === 'ride' ? [] : w.points.filter(p => p.on !== 'shell' && !p.under && Math.abs(p.x * uz - p.z * ux) < 1.5).map(p => p.x * ux + p.z * uz).filter(q => q > out + 2 && q < r + 1.2 && land(...polarOf(d, r)) + (end - land(...polarOf(d, r))) * (r - q) / (r - out) < land(...polarOf(d, q)) + AIR)))
    if (across > 0 && r < 79) for (const q of [across - 1.6, across - 1.2]) { if (steepest(d, q, land(...polarOf(d, q)), out, end)[0] < (chart ? .77 : .92)) { r = q; break } }
    if (Math.hypot(x, z) > 96 || r > 78 || up(r) < 1) return chart ? { ...spec, legs: legs.slice(0, k), ends: [spec.ends[0], null] } : spec; const foot = polarOf(d, r), before = legs[k - 1][1].filter((p, i) => !i || p.here || p.by || p.ledge || Math.hypot(...move(p)) > r + 4), over = []
    for (let q = r, y = land(...foot); q > out + .01;) { const [, a, h] = steepest(d, q, y, out, end); q = a; y = h; if (q > out + .01) over.push({ here: [...polarOf(d, q), y - land(...polarOf(d, q))] }) }
    return { ...spec, legs: [...legs.slice(0, k - 1), ['land', [...before, { here: foot }], legs[k - 1][2]], ['air', [{ here: [...foot, 0] }, ...over, { ledge: [d, 0, rim, .05] }, { ledge: [d, 0, -3.4] }], legs[k][2]]] }
  }
  const fitting = (place, spec) => {
    if (!chart) {          // on the usual floor only if the stair would be too steep on this land
      const k = spec.legs.findIndex(([word, points]) => word === 'air' && Array.isArray(points) && points.some(p => p.ledge)); if (k < 1 || spec.key === 'crowns' || spec.legs[k - 1][0] !== 'land') return spec; const move = moved(place), points = spec.legs[k][1], a = points[0], [x, z] = a.here ?? (a.ledge || a.by ? [0, 0] : move(a)), first = points.find(p => p.ledge), [d, n, off] = first.ledge, t = turnAt(d, n)
      return points.indexOf(first) !== 1 || steepest((Math.atan2(x, z) / TAU * 360 + 360) % 360, Math.hypot(x, z), land(x, z), outer(t) + Math.max(off, edgeOut(t)), ledge(t))[0] < .85 ? spec : climbing(spec, spec.legs, k, move)
    }
    // Some ways have been composed for the first night only.
    if (spec.first) return null
    // The wide wall goes from the halt straight to the Heap, wherever both of them are tonight. Where the land rises before it, it ends.
    if (spec.key === 'axis') { const { at, long: far } = axisOf(place); let long = 0; while (long < far && (long < 9 || land(...at(long)) < 2.2)) long += 2; if (long < 24) return null; const n = Math.ceil(long / 12), [ax, az] = at(0), [bx, bz] = at(1), side = s => { const [x, z] = at(s), off = waysPast(s); return [x - (bz - az) * off, z + (bx - ax) * off] }          // around whoever stands there
      const spots = [...Array.from({ length: n + 1 }, (_, i) => long * i / n).filter(s => Math.abs(s - WAITER) > 5), ...[-4.5, -2.5, -1.2, 0, 1.2, 2.5, 4.5].map(d => WAITER + d).filter(s => s < long)].sort((p, q) => p - q); return { ...spec, legs: [['land', spots.map(s => ({ here: side(s) })), { straight: true }]] } }
    // To the crack, from wherever the nearest way is. The stair to it belongs to the hidden way that begins there, and both ways around the shell begin in front of this stair.
    if (['stones', 'crack', 'footwest', 'footeast'].includes(spec.key)) {
      const q = crack(); if (!q) return null; const { foot, before, stair } = q; if (spec.key === 'stones') return q.direct ? null : { ...spec, from: 170, legs: [['land', before]] }
      if (stair && spec.key === 'crack') {
        const y0 = q.direct ? turnoff(foot).p.y : known('stones').points.at(-1).y, y = i => lerp(y0, CRACK.sill, i / (stair.length - 1)), some = stair.map((p, i) => [p, y(i)]).filter((_, i) => i % 3 === 0 && i < stair.length - 2 || i === stair.length - 1), [cut, ...inside] = spec.legs, low = stair.filter((p, i) => land(...p) < y(i) - .3).length > stair.length / 2
        return { ...spec, legs: [...low ? [['air', some.map(([p, h]) => ({ here: [...p, h - land(...p)] })), { as: 'stair', wide: 1.6, through: true }], cut] : [['cut', [...some.map(([p, h], i) => ({ here: [...p, i ? h : null] })), ...cut[1].slice(1)], cut[2]]], ...inside] }
      }
      if (stair && spec.key !== 'crack') { const side = spec.key === 'footwest' ? -1 : 1, [word, [, ...points], how] = spec.legs[0], [x, z] = foot, l = Math.hypot(x, z); spec = { ...spec, legs: [[word, [{ here: [x + 4 * x / l + side * 5 * z / l, z + 4 * z / l - side * 5 * x / l] }, ...points], how]] } }
      if (spec.key === 'crack') return spec
    }
    const move = moved(place), stones = spec.legs.some(([, , how]) => how?.wet === 'stones') || ['fen', 'landing'].includes(place.like ?? place.key), whorl = place.key === 'whorl', near = ([x, z]) => Math.hypot(x, z)
    const legs = spec.legs.map(([word, points, how]) => word !== 'land' ? [word, points, how] : [word, points.filter(p => { if (p.ledge || p.by || p.here) return true; const q = move(p), y = land(...q) - sea; return (whorl ? near(q) < 92 : near(q) > 64) && (y > (stones ? -2.2 : -.6)) }), how]); if (legs.some(([, points]) => Array.isArray(points) && !points.length)) return null
    const k = legs.findIndex(([word, points]) => word === 'air' && points.some(p => p.ledge)); if (k > 0 && spec.key !== 'crowns') return climbing(spec, legs, k, move)
    return { ...spec, legs }
  }
  // Is it sound? It begins and ends where it says, it does not lead through the wall of the shell, not far over the open sea, and it is no detour around half of the island.
  const sound = ({ points: P, kind, key }) => { let sea_ = 0; for (const p of P) { if (!p.under && p.on !== 'shell' && !p.high && !p.sheer && p.y < 30 && p.x * p.x + p.z * p.z < 2650) return false; if (p.how === 'stones' && land(p.x, p.z) > sea + .1) return false; if (p.how === 'boards' && !p.high && land(p.x, p.z) < sea - 1.6) sea_++ } const long = P.length, far = Math.hypot(P[0].x - P.at(-1).x, P[0].z - P.at(-1).z); return sea_ < (key === 'stones' ? 130 : kind === 'trodden' ? 60 : 26) && long < 330 && long < 70 + 5 * Math.max(far, 26) }
  // One way of the net: its legs one behind the other, from the way on which it begins to the one on which it ends.
  const lay = (place, given) => {
    if (chart && given.find && !homes.some(h => h.key === given.find[0])) return true; const spec = fitting(place, given); if (!spec) return true
    if (spec.legs.some(([, points]) => Array.isArray(points) && points.some(p => p.by && !wonders.some(w => w.key === p.by)))) return true          // somebody has taken away the wonder through which it leads
    const move = moved(place), own = { ...c, wonders, y0: null, rooms: [...rooms, ...finds.map(f => ({ at: f.at, keep: f.room })), ...chart ? [...planks()] : []] }, list = [], seen = [], legs = spec.legs.map(([word, points, how = {}]) => [word, word === 'around' || word === 'column' ? points : word === 'helix' ? { ...points, at: move(points.at), turn: points.turn + turned(move, points.at) } : points.map(p => p.ledge || p.by ? p : p.here ?? [...move(p), ...p.slice(2)]), how.base ? { ...how, base: move(how.base) } : how])
    // If the way on which it should begin or end has moved to the other side of the island, the ring will do, and if that is far as well, it begins somewhere in the wild.
    const reach = (key, [x, z]) => key && known([key, 'ring'].find(k => { const { p } = turnoff([x, z], known(k)) ?? {}; return p && Math.hypot(p.x - x, p.z - z) < (spec.from ?? 46) }))?.key || null, plain = p => p.ledge ? (([x, , z]) => [x, z])(atLedge(p.ledge)) : p.by ? besides(p, own).filter((_, i) => i === 0 || i === 2) : p, last = legs.at(-1)
    const from = legs[0][0] === 'column' || legs[0][0] === 'around' ? spec.ends[0] : reach(spec.ends[0], plain(legs[0][1][0])), to = last[0] === 'column' || last[0] === 'around' || last[0] === 'helix' ? spec.ends[1] : reach(spec.ends[1], plain(last[1].at(-1)))
    if (legs[0][0] !== 'column' && legs[0][0] !== 'around' && !Array.isArray(legs[0][1][0])) { globalThis.WAYLOG?.(spec.key, 'begins at', JSON.stringify(legs[0])); if (chart) return true }
    const here = legs[0], start = spec.begins ?? (from && turnoff(here[0] === 'column' ? polarOf(COLUMN.from, 9.4) : here[1][0], known(from), here[0] === 'around' ? here[1][0][2] : null))
    let at = start?.p ?? null, thin = false; if (chart && at && here[0] === 'stones' && here[1].length > 2) { const [a, b] = here[1], u = [a[0] - at.x, a[1] - at.z], v = [b[0] - a[0], b[1] - a[1]]; if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < 0) legs[0] = [here[0], here[1].slice(1), here[2]] }          // nobody goes back to the first stone, only to come by here once more
    legs.forEach(([word, points, how], k) => {
      let pts = points; if (chart && word === 'cave' && k === legs.length - 1 && !spec.ends[1] && !how.closed) how = { ...how, window: true }
      if (word === 'land') {
        pts = pts.map(p => p.by ? besides(p, own).filter((_, i) => i === 0 || i === 2) : p.slice(0, 2)); if (k === 0 && at) pts = [[at.x, at.z], ...pts.slice(Math.hypot(at.x - pts[0][0], at.z - pts[0][1]) < 6 ? 1 : 0)]; else if (at) pts = [[at.x, at.z], ...pts.slice(1)]
        if (k === 0 && spec.kind === 'trail') pts = passing(pts, finds.filter(f => !f.home && !taken.has(f.key) && FINDS[f.key].faces === 'way'), seen)          // the others turn their backs to whoever comes by, and nobody shall be led to them
        if (k === legs.length - 1 && to) { const { p } = turnoff(pts.at(-1), known(to)); pts = [...Math.hypot(p.x - pts.at(-1)[0], p.z - pts.at(-1)[1]) < 6 ? pts.slice(0, -1) : pts, [p.x, p.z]] }
      }
      if (pts.length < 2 && word === 'land') { thin = true; return }          // too little of it is left
      if (own.y0 === null && ['cave', 'cut', 'hall', 'column'].includes(word)) own.y0 = at ? at.y : word === 'column' ? HALL.floor : land(...pts[0])
      own.at = at; const piece = LEGS[word](pts, how, own); list.push(piece); at = piece.at(-1)
    })
    if (thin) return true
    // At both ends it has the height of the way that it meets there.
    const meet = (piece, p) => { const gap = p.y - piece[0].y, over = hold(Math.ceil(Math.abs(gap) / .3), 6, 40); for (let i = 0; i < Math.min(over, piece.length); i++) { const q = piece[i], more = gap * (1 - i / over); if (q.how === 'stones' && more > .5) Object.assign(q, { how: 'path', deck: false }); if (q.on !== 'shell' && (!q.deck || q.low !== undefined)) q.y = Math.max(q.low ?? -99, q.y + more) } }
    if (start && legs[0][0] === 'land') meet(list[0], start.p); if (to && legs.at(-1)[0] === 'land') { const e = list.at(-1).at(-1); meet([...list.at(-1)].reverse(), turnoff([e.x, e.z], known(to)).p) }
    const w = { key: spec.key, kind: spec.kind, title: spec.title, clue: spec.clue, stay: spec.stay, gift: spec.gift, shows: spec.shows, spoke: spec.spoke, region: place.key, finds: seen, points: joined([...start && legs[0][0] !== 'land' ? [bridgeTo(start.p, list[0][0])] : [], ...list], sea) }
    if (to && legs.at(-1)[0] !== 'land') { const e = w.points.at(-1), { p } = turnoff([e.x, e.z], known(to), e.y); w.points = joined([w.points, bridgeTo(e, p)], sea) }
    // The sea may stand higher than a cave. Then one goes on boards in there.
    for (const p of w.points) if (p.deck && p.how !== 'stones' && p.how !== 'boards' && p.y < sea + .3) p.y = sea + .3
    if (spec.kind !== 'trodden') for (const p of w.points) if (!p.deck && p.on !== 'shell') p.wide = Math.min(p.wide, spec.kind === 'trail' ? .95 : 1.3)
    // Over a passage that somebody has cut into the land lies a lid. Whoever goes over it needs a floor there.
    const lids = all.flatMap(o => o.points.filter(p => p.how === 'tunnel')); for (const p of w.points) if (!p.deck && p.on !== 'shell' && lids.some(q => Math.hypot(q.x - p.x, q.z - p.z) < Math.max(4.4, 3.4 + .12 * (p.y - q.y)) && p.y - q.y > 2.4)) Object.assign(p, { deck: true, lid: true, wide: 3, y: Math.max(p.y, land(p.x, p.z) + .06) })
    // The land over the passage can have steps as high as a storey. Then the lid is a stair that begins earlier.
    for (const step of [1, -1]) for (let i = step > 0 ? 1 : w.points.length - 2; w.points[i]; i += step) { const p = w.points[i], q = w.points[i - step]; if (p.lid && q.lid) p.y = Math.max(p.y, q.y - .62 * Math.hypot(p.x - q.x, p.z - q.z)) }
    // Behind the lid, what is missing in height is made up little by little: a stair has some room to be steeper, and a path hardly any.
    for (const step of [1, -1]) w.points.forEach((p, i) => { const q = w.points[i + step]; if (!p.lid || !q || q.deck) return; let gap = p.y - q.y; const own = w.points[i + 2 * step] ? q.y - w.points[i + 2 * step].y : 0; gap -= hold(own, -.7, .7); for (let k = 1; k < 60 && Math.abs(gap) > .004; k++) { const r = w.points[i + step * k]; if (!r || r.deck) break; r.y += gap; gap = Math.sign(gap) * Math.max(0, Math.abs(gap) - (r.how === 'stair' ? .06 : .03)) } })
    // On another island, a way that is not sound does not come into being, and neither does one whose ends hang in the air.
    const ends = [start && [w.points[0], start.p], to && [w.points.at(-1), turnoff([w.points.at(-1).x, w.points.at(-1).z], known(to), w.points.at(-1).y).p]].filter(Boolean); if (chart && (!sound(w) || w.points.length < 14 && w.key !== 'stones' && !w.key.startsWith('to ') || ends.some(([a, b]) => Math.abs(a.y - b.y) > 2.6 || Math.hypot(a.x - b.x, a.z - b.z) > 7))) { globalThis.WAYLOG?.(w.key, sound(w) ? 'ends ' + ends.map(([a, b]) => `${(a.y - b.y).toFixed(1)} ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)}`) : 'not sound', w.points.length); return true }
    joints.push(...ends)
    // Where it crosses a deep cut that another way has made, it goes on boards. At all other crossings both will agree about the height.
    for (const p of w.points) { if (p.deck || p.on === 'shell') continue; const q = beside(p); if (q && q.y < p.y - 2.6) planked(p, q, 1.8) }
    // On another island a stair can climb right beside another way. That is no crossing, and it needs no boards.
    if (chart) for (let i = 0; i < w.points.length; i++) { let j = i; while (j < w.points.length && over.has(w.points[j])) j++; const run = w.points.slice(i, j); if (run.length && !run.some(p => beside(p, 1.3))) run.forEach(unplanked); i = j }
    remember(w.points); for (const f of seen) taken.add(f)
    w.ends = [start ? { way: from, i: start.i } : null, to ? { way: to, i: turnoff([w.points.at(-1).x, w.points.at(-1).z], known(to), w.points.at(-1).y).i } : null]
    all.push(w); return w
  }
  // Those that refer to another way wait until it is there.
  const later = [], layAll = (...kinds) => { let waiting = later.splice(0); for (const place of places) for (const spec of NET[place.key] ?? []) if (kinds.includes(spec.kind)) waiting.push([place, spec]); while (waiting.length) { const next = waiting.filter(([place, spec]) => !(spec.ends.every(e => !e || known(e)) && lay(place, spec))); if (next.length === waiting.length) { later.push(...next); break } waiting = next } }
  for (const [key, kind, title, list, more] of shortcuts({ inSlot, start, land, aside, places, sea, ring, wonders })) { const points = joined(list, sea), end = q => { const { p, i } = turnoff([q.x, q.z], all[0], q.y); return kind === 'ride' && Math.hypot(p.x - q.x, p.z - q.z) > 14 ? null : { way: 'ring', i } };          // a raft may also end where only a trail comes by
    if (kind !== 'ride') remember(points); all.push({ key, kind, title, ...more, points, ends: [end(points[0]), end(points.at(-1))] }) }
  let finds = []; const taken = new Set(); layAll('trodden')

  // The small places that no way leads to, 18 meters away from every trodden one. A trail comes by where it is not far out of its way.
  // Four of them have their home at the end of a hidden way. This way counts as well: from its end one has to come over to them without a step that is too high. (Its last plate may still lie in the water.)
  const along = ({ at: [a, b], front: [x, z] }) => { const n = Math.ceil(Math.hypot(x - a, z - b) / .7), P = Array.from({ length: n + 1 }, (_, i) => above(lerp(x, a, i / n), lerp(z, b, i / n))); const dry = P.findIndex(y => y > .1); return dry >= 0 && dry < 3 && P.slice(dry).every((y, i, L) => y > .1 && (!i || Math.abs(y - L[i - 1]) < .62)) }
  const above = (x, z) => sketch.height.at(x, z) - sea, fine = rock ? (x, z) => rock(x, z) - sea : above, reached = () => afoot(fine, all.map(({ kind, points }) => ({ kind, points: points.map(p => [p.x, p.y - sea, p.z]) }))), wild = { seed, height: above, fine, taken: [...takenOf(places), ...chart ? [] : track], afoot: reached(), region, wet: wetland(flows.streams), ways: all }
  const homes = places.flatMap(place => (NET[place.key] ?? []).filter(w => w.find && FINDS[w.find[0]]).map(({ find: [key, at, from], legs }) => { const move = moved(place), a = move(at), f = move(from ?? legs.at(-1)[1].at(-1)), { room, level } = FINDS[key]; return { key, at: a.slice(0, 2), turn: 90 * Math.round(Math.atan2(f[0] - a[0], f[1] - a[1]) * 4 / TAU), room, level, region: place.key, front: f.slice(0, 2), seen: null, seed, home: true } })).filter(h => !chart || all.every(w => w.kind === 'ride' || w.points.every(p => p.under || p.on === 'shell' || Math.hypot(p.x - h.at[0], p.z - h.at[1]) > h.room + 2.5))).filter(h => { const y = wild.fine(...h.at); return (wild.afoot(...h.at) || along(h)) && Array.from({ length: 12 }, (_, k) => wild.fine(h.at[0] + .8 * h.room * Math.sin(.5236 * k), h.at[1] + .8 * h.room * Math.cos(.5236 * k))).every(v => Math.abs(v - y) < 1) })          // on another island, a trodden way may lead right through such a home. Or nobody gets there. Then it lies somewhere else, like all the others
  finds = placeFinds({ ...wild, count: 60, off: 9, apart: 24, clear: 22, seen: 9, wonders: [...wonders, ...homes.map(h => h.at)], without: homes.map(h => h.key) })          // each of them alone: 24 meters to the next one
  finds.push(...homes); layAll('trail', 'hidden')
  // And whoever was here before a cave has come out right below his feet goes on boards there as well.
  for (const w of all) if (w.kind !== 'ride') for (const p of w.points) if (!p.deck && p.on !== 'shell') { const q = beside(p, 2.2); if (q?.dug && q.y < p.y - 2.6) planked(p, q, Math.max(p.wide, 1.8)) }
  // Then all of them agree about their heights. On another island it can be that two of them cannot, or that somebody gets a wall that he cannot climb. Then the smaller way goes, and the others try once more.
  const settle = () => {
    const before = new Map(all.flatMap(w => w.points.map(p => [p, [p.y, p.how]]))), forget = points => { gone.add(points); const dead = new Set(points); for (const w of all) for (const p of w.points) if (p.pin && (dead.has(p.pin[0]) || dead.has(p.pin[1]))) { delete p.pin; delete p.bare; Object.assign(p, { deck: false, how: 'path' }) } for (const [p] of over) if (over.get(p)[0] === points) { unplanked(p); if (before.has(p)) before.get(p)[1] = 'path' } for (let k = joints.length - 1; k >= 0; k--) if (joints[k].some(p => points.includes(p))) joints.splice(k, 1) }, drop = w => { forget(w.points); all.splice(all.indexOf(w), 1) }
    // Who gives in on the level: from now on these points stand on the other way, and whatever has been put over its cut is taken away again. If only the end of a way is left beyond, it ends there. False: this way cannot do that here.
    const level = (w, on, i) => {
      const P = w.points, foot = p => { let best = null, far = 9; on.points.forEach((a, k) => { const b = on.points[k + 1]; if (!b || Math.abs(a.x - p.x) > 6 || Math.abs(a.z - p.z) > 6 || Math.abs(a.y - p.y) > 9) return; const dx = b.x - a.x, dz = b.z - a.z, u = hold(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1e-9)), d = Math.hypot(a.x + dx * u - p.x, a.z + dz * u - p.z); if (d < far) { far = d; best = { a, b, u, k, d } } }); return best }
      const within = k => { const f = P[k] && foot(P[k]); return f && f.d < (f.a.wide ?? 2.4) / 2 + .3 ? f : null }, stiff = p => p.high || p.dug || p.under || p.sheer || p.on === 'shell' || p.pin; i = [i, i + 1, i - 1, i + 2, i - 2].find(within); if (i === undefined) return false
      let a = i, b = i; while (within(a - 1)) a--; while (within(b + 1)) b++; if (P.slice(a, b + 1).some(stiff) || b - a > 30) return false
      // From the crossing he has to get to the next piece of his own way that cannot move, and no steeper than on a stair.
      const heightAt = k => { const f = within(k); return lerp(f.a.y, f.b.y, f.u) }, room = (k, step) => { const y = heightAt(k); let far = 0; for (let n = k + step; P[n] && far < 14; n += step) { far += Math.hypot(P[n].x - P[n - step].x, P[n].z - P[n - step].z); if ((stiff(P[n]) || P[n].deck && !over.has(P[n]) && land(P[n].x, P[n].z) < sea + .4) && Math.abs(P[n].y - y) > .7 * far + .3) return false } return true }; if (!room(a, -1) || !room(b, 1)) return false
      const firm = f => f.a.deck || f.b.deck, stand = (p, f) => { if (over.has(p)) unplanked(p); for (const k of ['lid', 'low', 'cut', 'lifted']) delete p[k]; Object.assign(p, { pin: [f.a, f.b, f.u], deck: !!firm(f), how: firm(f) ? 'boards' : 'path', ...firm(f) && { bare: true } }); before.set(p, [p.y, p.how]) }, last = P.length - 1, ends = w.ends?.map(e => e?.way === on.key)
      for (let k = a; k <= b; k++) stand(P[k], within(k))
      // Boards that were laid because of this crossing are not needed any more, up to the next piece of land.
      for (const step of [-1, 1]) for (let k = step < 0 ? a - 1 : b + 1, n = 0; P[k] && n < 9; k += step, n++) { const p = P[k]; if (stiff(p) || p.lid || land(p.x, p.z) < sea + .4) break; if (!p.deck) continue; if (over.has(p)) unplanked(p); for (const q of ['lid', 'low', 'cut', 'lifted']) delete p[q]; Object.assign(p, { deck: false, how: 'path' }); before.set(p, [p.y, 'path']) }
      const cut = (from, to) => { const rest = [...P.slice(0, from), ...P.slice(to)]; P.splice(to, P.length); P.splice(0, from); for (const p of rest) { p.of = rest; before.delete(p) } forget(rest); for (const o of all) for (const e of o.ends ?? []) if (e?.way === w.key) e.i = hold(e.i - from, 0, P.length - 1) }
      if (ends?.[1] && last - b < 7) { const { k } = within(Math.min(a + 1, b)); cut(0, Math.min(a + 2, b + 1)); w.ends[1] = { way: on.key, i: k } } else if (ends?.[0] && a < 7) { const { k } = within(Math.max(b - 1, a)); cut(Math.max(b - 1, a), P.length); w.ends[0] = { way: on.key, i: k } }
      return true
    }
    // Where there is room enough below, it goes over the cut of the other one on boards.
    const bridged = (w, on) => { let n = 0; for (const p of w.points) { if (p.deck || p.pin || p.on === 'shell') continue; const q = on.points.find(q => !q.deck && Math.abs(q.x - p.x) < 2 && Math.hypot(q.x - p.x, q.z - p.z) < 1.9 && p.y - q.y > AIR - .1 && p.y - q.y < 20); if (q) { planked(p, q, Math.max(p.wide, 1.8)); before.set(p, [p.y, 'boards']); n++ } } return n > 0 }
    const tries = new Map(); for (let round = 0; ; round++) {
      const walks = all.filter(w => w.kind !== 'ride').map(w => w.points); agree(walks, beside, chart ? [...joints, ...walks.flatMap(selves)] : joints, chart ? neighbors(walks) : []); let bad = chart && round < 10 ? quarrel(all) : []; if (bad.length) { globalThis.WAYLOG?.('round', round, bad.map(w => `${w.key}: ${w.fault ?? ''}`).join(' | ')); bad.forEach(drop) }
      else {
        // Now whoever walks needs air. First the smaller way crosses the larger one on its level, then the larger one gives in, and if neither can do that, the smaller one goes.
        for (const { low, high, i, j, up } of round < 14 ? tight(all) : []) {
          if (!all.includes(low) || !all.includes(high)) continue; const [w, o, k, l] = low.key === 'ring' || high.key !== 'ring' && (rankOf(low) < rankOf(high) || rankOf(low) === rankOf(high) && low.points.length >= high.points.length) ? [high, low, j, i] : [low, high, i, j], id = `${w.key} ${o.key}`, n = tries.get(id) ?? 0; tries.set(id, n + 1)
          const how = up > AIR - .1 && bridged(high, low) ? 'goes over it on boards' : n < 3 && level(w, o, k) ? 'crosses on its level' : n < 4 && o.key !== 'ring' && level(o, w, l) ? 'gives in to it' : rankOf(w) && w.key !== 'ring' && up > .8 ? (drop(w), 'goes') : null; if (how) bad.push(w); globalThis.WAYLOG?.('air', round, `${low.key} below ${high.key}, ${up.toFixed(2)} m at ${low.points[i]?.x.toFixed(0)}, ${low.points[i]?.z.toFixed(0)}:`, how === 'gives in to it' ? `${o.key} gives in to ${w.key}` : `${how === 'goes over it on boards' ? high.key : w.key} ${how ?? 'stays'}`)
        }
      }
      // Where two ways meet, one of them can pull the other one so far down that nobody gets up there any more. Then the hidden one goes.
      if (!bad.length && !chart && round < 16) for (const w of [...all]) {
        if (w.kind === 'ride' || !all.includes(w)) continue; const P = w.points, i = P.findIndex((p, i) => { const q = P[i - 1]; return q && !p.under && !q.under && p.on !== 'shell' && q.on !== 'shell' && !(p.deck && q.deck) && !p.sheer && Math.abs(p.y - q.y) > .95 * Math.hypot(p.x - q.x, p.z - q.z) + .12 }); if (i < 0) continue
        const o = w.kind === 'hidden' ? w : all.find(o => o.kind === 'hidden' && o.ends?.some((e, k) => { const p = o.points.at(k ? -1 : 0); return e?.way === w.key && Math.hypot(p.x - P[i].x, p.z - P[i].z) < 7 })); globalThis.WAYLOG?.('steep', round, w.key, `${P[i].x.toFixed(0)}, ${P[i].z.toFixed(0)}`, (P[i].y - P[i - 1].y).toFixed(2), o ? `${o.key} goes` : 'and nobody can help'); if (o) { drop(o); bad.push(o) }
      }
      if (!bad.length) return; for (let more = true; more;) { const loose = all.find(w => w.ends?.some(e => e && !all.some(o => o.key === e.way))); if (loose) drop(loose); more = !!loose } for (const w of all) for (const p of w.points) if (before.has(p)) [p.y, p.how] = before.get(p)
    }
  }
  settle()
  // On another island it can be that no way comes by a wonder any more, or only one that passes high above it, on a cliff. Then a trail goes there. It begins where a way is near, and every meter that one would have to climb counts like two.
  if (chart) {
    const foot = w => land(...w.at), reaches = (w, p) => Math.hypot(p.x - w.at[0], p.z - w.at[1]) < w.near + 2.5 && Math.abs(p.y - foot(w)) < Math.max(6, .6 * w.high), lone = wonders.filter(w => !w.fixed && w.at && !all.some(o => o.kind !== 'ride' && o.points.some(p => reaches(w, p))))
    for (const w of lone) {
      // Where does it end? On one of 24 places around the wonder that lie as high as it does. And where does it begin? So far away from there that the way down is no steeper than a stair.
      const y = foot(w), [wx, wz] = w.at, r = Math.min(.92 * w.near, Math.max((w.free ?? w.room ?? 3) + 3, .6 * w.near)), around = Array.from({ length: 24 }, (_, k) => { const [a, b] = polarOf(15 * k, r); return [wx + a, wz + b] }), dry = around.filter(q => land(...q) > sea - .6 && Math.abs(land(...q) - y) < 4), ends = (dry.length ? dry : around).map(q => [q, land(...q)]); let best = null, least = 130
      for (const o of all) if (o.kind !== 'ride' && !['column', 'crack'].includes(o.key)) for (const [i, p] of o.points.entries()) { if (p.on === 'shell' || p.deck && (p.how !== 'boards' || p.high) || p.x * p.x + p.z * p.z < 3000 || Math.hypot(p.x - wx, p.z - wz) > 110) continue; for (const [q, h] of ends) { const d = Math.hypot(q[0] - p.x, q[1] - p.z), more = d + 2 * Math.abs(h - y) + 4 * Math.max(0, 1.75 * Math.abs(p.y - h) - d); if (more < least) { least = more; best = { o, p, i, end: q } } } }
      if (!best) continue; const { o, p, i, end } = best
      const long = Math.hypot(end[0] - p.x, end[1] - p.z), t = Math.min(.5, 3 / long), place = places.find(q => q.key === w.region); lay(place, { key: `to ${w.key}`, kind: 'trail', title: `To ${w.title.replace(/^The /, 'the ')}`, begins: { p, i }, ends: [o.key, null], legs: [['land', [{ here: [lerp(p.x, end[0], t), lerp(p.z, end[1], t)] }, { here: end }]]], clue: 'Here somebody has gone off the way.' })
    }
    if (lone.length) settle()
  }
  for (const w of all) for (const p of w.points) delete p.pin
  // Where a narrow stair turns, it needs a place on which one can turn as well.
  for (const w of all) if (w.kind !== 'ride') w.points.forEach((p, i, P) => { const a = P[i - 2], b = P[i + 2]; if (!a || !b || p.deck || p.on === 'shell' || p.wide > 1.7 || Math.abs(b.y - a.y) < .9) return; const u = [p.x - a.x, p.z - a.z], v = [b.x - p.x, b.z - p.z]; if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < .8) p.wide = 1.8 })
  // Where a hanging stair comes down on the ledge, the ring meets itself: whoever comes by on the way up can take the stair, too.
  const stairs = []; for (let i = 1; i < ring.length; i++) { const p = ring[i], q = ring[i - 1], hung = r => r.how === 'stair' && r.deck; if (hung(p) === hung(q)) continue; const e = hung(p) ? q : p; let best = -1, far = 9; ring.forEach((r, j) => { if (r.on !== 'shell' || r.deck || Math.abs(i - j) < 60) return; const d = Math.hypot(r.x - e.x, 2 * (r.y - e.y), r.z - e.z); if (d < far) { far = d; best = j } }); if (best >= 0) stairs.push({ i: best, to: i, up: !hung(p) }) }
  // One begins at the beach. If the sea stands higher, one begins where the first dry place of the way is.
  const dry = Math.max(0, ring.findIndex(p => !p.deck && p.y > sea + .7))
  // Where a way has come to lie right through a small place after all, the place is not built.
  const hit = f => all.some(w => w.kind !== 'ride' && w.points.some(p => !p.under && Math.hypot(p.x - f.at[0], p.z - f.at[1]) < (f.home ? .55 * f.room : f.room + .35) && (!p.high || Math.abs(p.y - sea - fine(...f.at)) < 3.2))); finds = Object.assign(finds.filter(f => !hit(f)), { left: [...finds.left ?? [], ...finds.filter(hit).map(f => f.key)] })
  // Whoever has found no place may stand a little nearer to the next one. Now all ways count, also those that lead to where one would not get otherwise.
  if (finds.left?.length) { wild.afoot = reached(); wild.ways = all.map(w => w.kind === 'ride' ? w : { ...w, kind: 'trodden' }); for (const [least, off, apart, clear, uneven] of [[99, 7.5, 17, 16, 1.1], [14, 6, 12, 10, 1.9]]) if (finds.length < least && finds.left?.length) { const more = placeFinds({ ...wild, only: [...new Set(finds.left)], count: least + 2 - finds.length, off, apart, clear, uneven, wonders: [...wonders, ...finds.map(f => f.at)] }); finds = Object.assign([...finds, ...more], { left: more.left }) } }
  const post = signpost({ all, ring, sea, fine, region, finds, start: ring[dry], seed }); if (post) finds.push(post)
  // What is said to lie at the end of a way is said only where it lies there.
  for (const { key, find } of places.flatMap(p => NET[p.key] ?? [])) if (find && !finds.some(f => f.home && f.key === find[0])) for (const w of all) if (w.key === key) w.gift = undefined
  return { ring, all, finds, stairs, left: later.map(([, s]) => s.key), start: [ring[dry].x, ring[dry].z], first: dry }
}
// A signpost with four arms stands where another way leaves the ring: at the first such place that lies more than 30 meters after the beginning, where the ground beside the way is level. headings: where the ring goes on, where it comes from, and where the other way goes, in degrees from south.
function signpost({ all, ring, sea, fine, region, finds, start, seed }) {
  if (!FINDS.arms) return null; const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 360 / TAU, far = ring.reduce((s, p, i) => { s.push(i ? s[i - 1] + Math.hypot(p.x - ring[i - 1].x, p.z - ring[i - 1].z) : 0); return s }, []), first = ring.indexOf(start)
  const forks = all.filter(w => (w.kind === 'trodden' || w.kind === 'trail') && w.ends).flatMap(w => w.ends.map((e, k) => e?.way === 'ring' ? { w, i: e.i, out: k ? w.points.at(-6) ?? w.points[0] : w.points[5] ?? w.points.at(-1) } : null)).filter(Boolean).sort((a, b) => (far[a.i] - far[first] + 1e5) % 1e5 - (far[b.i] - far[first] + 1e5) % 1e5)
  for (const { i, out } of forks) { const p = ring[i], a = ring[Math.max(0, i - 4)], b = ring[Math.min(ring.length - 1, i + 4)]; if (far[i] - far[first] < 30 || p.deck) continue; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, u = [(b.x - a.x) / l, (b.z - a.z) / l], side = (out.x - p.x) * u[1] - (out.z - p.z) * u[0] > 0 ? 1 : -1, far_ = (p.wide ?? 2) / 2 + .75
    for (const s of [-side, side]) { const at = [p.x + u[1] * s * far_, p.z - u[0] * s * far_]; if (Math.abs(fine(...at) - (p.y - sea)) > .7 || fine(...at) < .05 || finds.some(f => Math.hypot(f.at[0] - at[0], f.at[1] - at[1]) < 7) || all.some(w => w.kind !== 'ride' && w.points.some(q => Math.hypot(q.x - at[0], q.z - at[1]) < .62))) continue; const { room, level } = FINDS.arms; return { key: 'arms', at: at.map(v => Math.round(v * 100) / 100), turn: 0, room, level: .5, region: region(...at), front: [p.x, p.z], seen: [p.x, p.z], seed: seed % 97, home: true, now: { headings: [heading(p, b), heading(p, a), heading(p, out)] } } } }
  return null
}
// The railway of the first night: nobody puts anything on the rails.
const track = Array.from({ length: Math.ceil((RAIL.east - RAIL.west) / 5) }, (_, i) => [RAIL.west + 5 * i, RAIL.z, RAIL.half])
// What a district has put on its ground: things that stand somewhere (stands), and the feet of whatever is large (posts). No small place stands among them, and none where a district wants to keep its ground for itself (keeps: [[u, v, r], …]). [x, z, radius]
export const takenOf = places => places.flatMap(p => [...(p.stands ?? []).flatMap(([, , , solid = 0, spots, more = {}]) => (Array.isArray(spots) ? spots : spots?.flat ?? []).map(([u, v, , scale = 1]) => [...p.place(u, v), Math.max(more.room || 0, 1.2, (+solid || 0) + .9) * scale])), ...[...p.posts ?? [], ...p.keeps ?? []].map(([u, v, r]) => [...p.place(u, v), r * (p.size ?? 1)])])
// A trail makes a small detour to a place if it lies not farther than 15 meters beside it.
function passing(points, finds, seen, most = 15) {
  const out = points.map(p => [...p])
  for (const { key, front } of finds) { let best = null, far = most; for (let i = 1; i < out.length; i++) { const [ax, az] = out[i - 1], [bx, bz] = out[i], dx = bx - ax, dz = bz - az, t = hold(((front[0] - ax) * dx + (front[1] - az) * dz) / (dx * dx + dz * dz || 1), .06, .94), d = Math.hypot(front[0] - ax - t * dx, front[1] - az - t * dz); if (d < far) { far = d; best = i } } if (best) { out.splice(best, 0, [...front]); seen.push(key) } }
  return out
}
// Some points in a straight line, from the way on which one stands to the first point of another piece.
const bridgeTo = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z))); return Array.from({ length: n + 1 }, (_, i) => ({ ...q, ...p.under || p.on === 'shell' ? { how: p.how === 'tunnel' ? q.how : p.how } : {}, x: lerp(p.x, q.x, i / n), y: lerp(p.y, q.y, i / n), z: lerp(p.z, q.z, i / n) })) }
// Where does a stream run? A quick table of cells of two meters.
const wetland = streams => { const cells = new Set(), key = (x, z) => Math.round(x / 2) * 512 + Math.round(z / 2); for (const { points, wide } of streams) for (const [x, , z] of evenly(points, 1.5)) for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) if (Math.hypot(a, b) < wide / 2 + 1.6) cells.add(key(x + a, z + b)); return (x, z) => cells.has(key(x, z)) ? 1 : 0 }
// #endregion

// #region shortcuts
// Ways that make the ring shorter for whoever has been around once would stand here. In this valley the wide wall through the fields does it (net.js, axis).
const shortcuts = () => []
// #endregion

// #region agree
// Does a way turn around a corner between these two points? There a stair is only half as steep, because whoever cuts the corner has half the way.
const turns = (P, i) => { const a = P[i - 2], b = P[i - 1], c = P[i], d = P[i + 1]; if (!a || !d) return false; const u = [b.x - a.x, b.z - a.z], v = [d.x - c.x, d.z - c.z]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < .3 }
// All ways look for their heights together. Nobody can climb a wall: where a piece is steeper than a stair, its neighbors give in. And where two ways cross, or run side by side, they meet in the middle.
// So everybody gives in a little, again and again, until nobody has to. What stands on boards, on the shell or below the ground keeps its height.
function agree(lines, beside = null, joints = [], more = []) {
  // Whoever crosses a larger way on its level (level) stands on it there: his height follows from it, and never the other way round.
  const pins = lines.flatMap(P => P.filter(p => p.pin)), free = p => !p.deck && p.on !== 'shell' && !p.pin, loose = p => free(p) || p.low !== undefined && !p.pin, edges = [...more], pairs = []
  for (const P of lines) for (let i = 1; i < P.length; i++) if (loose(P[i]) || loose(P[i - 1])) edges.push([P[i - 1], P[i], STEEP * .88 * (turns(P, i) ? .5 : 1) * Math.max(.3, Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z))])
  if (beside) for (const P of lines) for (const p of P) if (free(p)) { const q = beside(p, 1.3); if (q && !q.pin && Math.abs(q.y - p.y) < 6 && (!free(q) || beside(q, 1.3) === p)) pairs.push([p, q]) }          // only if each of them is the nearest one for the other: on a slope, one point cannot be as high as three
  pairs.push(...joints.filter(([p, q]) => !p.pin && !q.pin))
  for (let round = 0, much = 1; much > .012 && round < 260; round++) {
    much = 0; for (const p of pins) { const [a, b, u] = p.pin; p.y = lerp(a.y, b.y, u) } for (const [p, q] of pairs) { const a = loose(p), b = loose(q), e = (q.y - p.y) / (a && b ? 2 : 1); if (Math.abs(e) > .01 && (a || b)) { if (a) p.y = Math.max(p.low ?? -99, p.y + e); if (b) q.y = Math.max(q.low ?? -99, q.y - e); much = Math.max(much, Math.abs(e)) } }
    for (const [q, p, most, above] of edges) { const d = p.y - q.y, over = (above ? d : Math.abs(d)) - most; if (over < .01) continue; const a = loose(q), b = loose(p), e = Math.sign(d) * over / (a && b ? 2 : 1); if (a) q.y = Math.max(q.low ?? -99, q.y + e); if (b) p.y = Math.max(p.low ?? -99, p.y - e); much = Math.max(much, over) }
  }
  for (const p of pins) { const [a, b, u] = p.pin; p.y = lerp(a.y, b.y, u) } for (const P of lines) named(P)
}
// Where a way comes by itself a second time, both of its points belong together, on the land and on boards that may lie higher or lower (low).
function selves(P) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2), out = [], stays = p => p.on === 'shell' || p.deck && p.low === undefined; P.forEach((p, i) => { if (stays(p)) return; const k = key(p.x, p.z); (cells.get(k) ?? cells.set(k, []).get(k)).push(i) })
  P.forEach((p, i) => { if (stays(p)) return; let best = -1, far = 1.3; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) for (const j of cells.get(key(p.x + a, p.z + b)) ?? []) if (j > i + 10) { const d = Math.hypot(P[j].x - p.x, P[j].z - p.z); if (d < far) { far = d; best = j } } if (best > 0 && Math.abs(P[best].y - p.y) < 6) out.push([p, P[best]]) }); return out
}
// Two ways that run side by side share the land between them, and there must be no wall in it: the farther they are apart, the more may their heights differ. The land also gives way below boards, so nobody walks high above the boards of somebody else right beside them.
// The same holds for a way that comes by itself once more. Only what has been cut into the rock may have walls. Each entry: two points, how much the second one may lie above the first one, and whether it may lie as far below it as it wants.
function neighbors(lines) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), out = [], counts = p => !p.under && p.on !== 'shell' && !p.high && !p.lid && !p.sheer; lines.forEach((P, l) => P.forEach((p, i) => { if (!counts(p)) return; const k = key(p.x, p.z); (cells.get(k) ?? cells.set(k, []).get(k)).push([p, l, i]) }))
  lines.forEach((P, l) => P.forEach((p, i) => {
    if (p.deck || !counts(p)) return; const best = new Map()
    for (let a = -4; a <= 4; a += 4) for (let b = -4; b <= 4; b += 4) for (const [q, m, j] of cells.get(key(p.x + a, p.z + b)) ?? []) { if (m === l && Math.abs(j - i) < 5) continue; const d = Math.hypot(q.x - p.x, q.z - p.z), k = 2 * m + (q.deck ? 1 : 0); if (d < 3.4 && d < (best.get(k)?.[1] ?? 9) && Math.abs(q.y - p.y) < 6) best.set(k, [q, d]) }
    for (const [q, d] of best.values()) if (!q.deck) out.push([q, p, STEEP * .88 * Math.max(.3, d)]); else if (d < q.wide / 2 + 1.8) out.push([q, p, Math.max(.15, d - q.wide / 2 - .1), true])
  })); return out
}
// Who cannot be walked, or stands in the way of a larger one? A way is a fault if it climbs more than a stair, or if the floor of another one lies a little above or below its own.
// The inside of the shell is hidden, but on every island it is the greatest of all secrets, so it does not have to give way.
const RANK = { trodden: 0, trail: 1, hidden: 2 }, rankOf = w => ['crack', 'column'].includes(w.key) ? 0 : RANK[w.kind], MOST = { path: GENTLE + .03, stair: STEEP + .08, boards: .29, bridge: .29, tunnel: .23, pipe: .23, stones: .48, cave: .74, log: .29 }
function quarrel(all) {
  const walks = all.filter(w => w.kind !== 'ride'), cells = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), bad = new Set(); for (const w of walks) w.points.forEach((p, i) => { const k = key(p.x, p.z); (cells.get(k) ?? cells.set(k, []).get(k)).push([p, w, i]) })
  for (const w of walks) { const P = w.points; for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (i > 1 && w.key !== 'ring') { const a = P[i - 1], b = P[i - 2], far = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(a.x - b.x, a.z - b.z), most = Math.max(w.kind === 'hidden' ? 1 : 0, ...[p, a, b].map(q => MOST[q.how] ?? 1)); if (Math.abs(p.y - b.y) / Math.max(.5, far) > most) { bad.add(w); w.fault = `climbs ${(Math.abs(p.y - b.y) / far).toFixed(2)} (${p.how}) ${p.x.toFixed(0)},${p.z.toFixed(0)}`; break } }
    if (p.on === 'shell' || p.under) continue; if (w.key !== 'ring' && !p.deck && P.some((q, j) => j > i + 8 && !q.deck && Math.abs(q.y - p.y) > .5 && Math.abs(q.y - p.y) < 5 && Math.hypot(q.x - p.x, q.z - p.z) < .6)) { bad.add(w); break }
    for (let a = -4; a <= 4; a += 4) for (let b = -4; b <= 4; b += 4) for (const [q, o, j] of cells.get(key(p.x + a, p.z + b)) ?? []) {
      // The land takes the height of a way that lies on it. So two of them on the land must not have different heights at one place, and no land may rise over the boards of the other one.
      if (o === w || q.on === 'shell' || q.under) continue; const d = Math.hypot(q.x - p.x, q.z - p.z), up = q.y - p.y, step = [p, q].some(r => r.deck && r.how === 'stair') ? .62 : .42, clash = p.deck && q.deck ? up > step && up < .75 && d < q.wide / 2 + .3 : p.deck ? up > step && up < 2.3 && d < q.wide / 2 + .7 : q.deck ? up < -step && up > -2.3 && d < p.wide / 2 + .7 || up <= -2.3 && up > -14 && d < q.wide / 2 + 2 || up > step && up < 1.9 && d < q.wide / 2 + .3 : Math.abs(up) > .5 && Math.abs(up) < 5 && d < .6
      const near = (k, n) => Math.min(k, n - 1 - k) < 9, turns = (a, b, k) => near(k, a.points.length) && a.ends?.some(e => e?.way === b.key), both = near(i, P.length) && near(j, o.points.length) && w.ends?.some(e => e && o.ends?.some(f => f && f.way === e.way && Math.abs(f.i - e.i) < 4)); if (clash && !(Math.abs(up) < .85 && (turns(w, o, i) || turns(o, w, j) || both))) { const out = o.key === 'ring' || rankOf(o) < rankOf(w) ? w : w.key === 'ring' || rankOf(w) < rankOf(o) ? o : w.points.length > o.points.length ? w : o; out.fault = `${w.key} ${p.how} ${p.deck ? 'deck' : ''} ${p.y.toFixed(1)}, ${o.key} ${q.how} ${q.deck ? 'deck' : ''} ${q.y.toFixed(1)}, ${d.toFixed(1)} m apart at ${p.x.toFixed(0)},${p.z.toFixed(0)}`; bad.add(out) }
    }
  } }
  // One at a time, the least important first: often the others have no quarrel any more when it is gone.
  const list = [...bad].filter(w => w.key !== 'ring').sort((a, b) => rankOf(b) - rankOf(a) || b.points.length - a.points.length); return list.slice(0, Math.max(1, Math.ceil(list.length / 3)))
}
// #region air
// Whoever walks needs air above him. Which ways pass over another one with less than this, or want the same land at another height? One place for every two ways, the worst of them.
export const AIR = 2.4
export function tight(all) {
  const walks = all.filter(w => w.kind !== 'ride'), cells = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), out = new Map(); for (const w of walks) w.points.forEach((p, i) => { const k = key(p.x, p.z); (cells.get(k) ?? cells.set(k, []).get(k)).push([p, w, i]) })
  for (const w of walks) w.points.forEach((p, i) => {
    if (p.on === 'shell' && !p.deck || p.under || p.how === 'tunnel') return
    for (let a = -4; a <= 4; a += 4) for (let b = -4; b <= 4; b += 4) for (const [q, o, j] of cells.get(key(p.x + a, p.z + b)) ?? []) {
      const r = o.points[j + 1]; if (o === w || !r || q.under || q.how === 'tunnel' || q.on === 'shell' && !q.deck) continue; let up, d
      if (q.deck) { const dx = r.x - q.x, dz = r.z - q.z, u = hold(((p.x - q.x) * dx + (p.z - q.z) * dz) / (dx * dx + dz * dz || 1e-9)); d = Math.hypot(q.x + dx * u - p.x, q.z + dz * u - p.z); up = lerp(q.y, r.y, u) - p.y; if (d > (q.wide ?? 2) / 2 + .1 || up > AIR - .1) continue } else { if (p.deck) continue; d = Math.hypot(q.x - p.x, q.z - p.z); up = q.y - p.y; if (d > .75 || up > 20) continue }
      if (up < .64) continue; const id = `${w.key} ${o.key}`, old = out.get(id); if (!old || up > old.up) out.set(id, { low: w, high: o, i, j, up, d })
    }
  }); return [...out.values()]
}
// #endregion

// Now that all heights are known: where the land has to be climbed, there is a stair, and everywhere else a path.
function named(P) {
  const slope = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return Math.abs(b.y - a.y) / Math.max(.2, Math.hypot(b.x - a.x, b.z - a.z)) }
  P.forEach((p, i) => { if ((!p.deck || p.lid) && p.on !== 'shell' && (p.how === 'path' || p.how === 'stair')) p.how = slope(i) > GENTLE && !p.bare ? 'stair' : 'path'; else if (p.how === 'boards' && !p.high && slope(i) > .24) p.how = 'stair' })
  return P
}
// #endregion

// One line from many pieces. Where two of them do not agree about the height, both give in over some meters.
function joined(pieces, sea = 0) {
  const out = [], land = p => !p.deck && p.on !== 'shell'
  for (const piece of pieces) {
    const list = piece.map(p => ({ wide: p.how === 'boards' ? 1.2 : 2.4, ...p })), last = out.at(-1)
    if (last) {
      const gap = list[0].y - last.y, far = Math.hypot(list[0].x - last.x, list[0].z - last.z), over = hold(Math.ceil(Math.abs(gap) / .3), 10, 45), soften = (own, share, sign) => { for (let i = 0; i < Math.min(over, own.length); i++) if (land(own[i])) own[i].y += sign * share * gap * (1 - i / over) }
      const [a, b] = [land(last), land(list[0])]; if (Math.abs(gap) > .02 && (a || b)) { soften(out.slice(-over).reverse(), a && b ? .5 : 1, a ? 1 : 0); soften(list, a && b ? .5 : 1, b ? -1 : 0) }
      if (far < .5) list.shift(); else for (let k = 1; k < Math.round(far); k++) { const t = k / Math.round(far); out.push({ ...list[0], x: lerp(last.x, list[0].x, t), y: lerp(last.y, list[0].y, t), z: lerp(last.z, list[0].z, t) }) }
    }
    out.push(...list)
  }
  // What the sea has reached gets boards. The passage below them stays cut as deep as it was.
  for (const p of out) if (land(p) && p.y < sea + .3) Object.assign(p, { cut: p.y, y: sea + FREEBOARD, how: 'boards', deck: true })
  for (const [from, to, step] of [[1, out.length, 1], [out.length - 2, -1, -1]]) for (let i = from; i !== to; i += step) { const p = out[i], q = out[i - step]; if (p.on !== 'shell' && p.how !== 'ride' && q.how !== 'ride' && q.cut !== undefined || p.lifted === undefined && q.lifted) { const least = q.y - .62 * Math.hypot(p.x - q.x, p.z - q.z); if (p.y < least) { p.y = least; p.lifted = true } } }
  agree([out]); return out
}
// #endregion
