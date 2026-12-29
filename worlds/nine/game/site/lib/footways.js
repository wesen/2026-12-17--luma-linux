// What one walks on in this valley, where the bare ground is not enough: stone steps, gates over a way, a bridge of ropes, a footbridge on thin legs, single planks over the water, a railway with its tunnels.
// All of it is thin and black, and only what one sets one's foot on is light: so from far away a way is one broken pale line, and nothing beside it.
//   stonesteps(points, { wide })            on a slope. points: [x, y, z] along the way, as everywhere here
//   redgate({ high })  gatesOver(world)     one of them, and all of them: each a little lower than the one before
//   ropebridge(points, { wide })            it hangs through, and its ropes are braids
//   trestle(points, land, { wide })         boards on pairs of crooked poles. land(x, z): how high the ground is, for the length of the poles
//   plankway(points, land, { wide })        two planks beside each other, low over the water
//   railway(world)                          two rails that shine, sleepers, and a tunnel at both ends
import { part, aloft, points as spots } from './core.js'
import { lerp, luck, soft, TAU } from './earth.js'
import { built, lineOf, random, UP, add } from './steel.js'
import { B, D, G, W, Hand, frame, cast } from './midden.js'
import { GATES, gatesOf, layOf, LINE } from './regions/hollow.js'
import { RAIL } from './valley.js'
import { SMALL } from './ninetynine.js'

const flat = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l] }, once = aloft([[0, 0, 0]]), P = (f, side, up = 0, on = 0) => { const a = flat(f.ahead); return [f.p[0] + f.right[0] * side + a[0] * on, f.p[1] + up, f.p[2] + f.right[2] * side + a[2] * on] }, times = (v, k) => v.map(q => q * k)

// #region steps
// Slabs of stone that many feet have worn hollow, one above the other. The slab itself is white like the ground, and its front edge is a thin black line, not quite straight, and broken off at some places. So a stair is a ladder of black lines, and nothing about it looks as if somebody lay there.
// fine: a district in which these lines would be louder than everybody who stands there (steps: 'fine' in the region). Its slabs have no black edge, and only the pen goes around them, from a few meters on a fine one.
export const stonesteps = (list, { wide = 2.2, seed = 1, fine = false } = {}) => { const made = cast(fine ? 'finesteps' : 'stonesteps', (k, share) => {
  const line = lineOf(list), L = line.long, near = share > .5, rng = random('stonesteps' + seed), w = wide / 2, high = list.slice(1).reduce((n, p, i) => n + Math.abs(p[1] - list[i][1]), 0), n = Math.max(2, Math.round(Math.max(high / .185, L / .85))), every = near ? 1 : share > .2 ? 1 : 3
  for (let i = 0; i < n; i++) {
    const f = line.frame((i + .5) / n * L), a = flat(f.ahead), up = f.ahead[1] >= 0 ? -1 : 1, deep = L / n / 2, l = [rng(), rng(), rng(), rng()], half = w * (.86 + .16 * l[0]), side = (l[1] - .5) * .14, turn = (l[2] - .5) * .05, r = times(add(f.right, a, turn), half), e = times(a, -deep * .98), m = P(f, side, -.09); if (i % every) continue
    if (near || fine) k.in(W).box(m, r, [0, .10, 0], e); if (fine) { if (!i) k.in(B).quad(m, m, m, m); continue }          // a cast wants something dark, too, so it gets an area without any size
    // The edge, in one to three pieces.
    k.in(B); const cuts = near && l[3] < .45 ? [-1, lerp(-.6, .1, l[1]), lerp(-.5, .2, l[1]) + .1, 1] : [-1, 1]; for (let q = 0; q < cuts.length; q += 2) { const c = (cuts[q] + cuts[q + 1]) / 2, h = (cuts[q + 1] - cuts[q]) / 2; if (h > .06) k.box(add(add(P(f, side, .012, up * (deep - .03)), f.right, c * half), a, turn * c * half), times(add(f.right, a, turn), half * h), [0, near ? .011 : .024, 0], times(a, near ? -.013 : -.03 * Math.sqrt(every))) }
  }
}, [[.4, 26], [.1, 70]], { keep: true }); return fine ? made.printed({ tone: 'white', darker: SMALL }) : made }
// #endregion

// #region gates
// Two posts and two beams, flat red, with black feet. high: how high its upper beam is. Nothing about it is quite straight.
export const redgate = ({ seed = 1, black = false } = {}) => part('redgate').shape(built('redgate', (k, share) => {
  const near = share > .5, h = new Hand(k, frame([0, 0, 0], UP, [0, 0, 1]), true), rng = random('redgate' + seed), R = black ? B : 'red', n = near ? 8 : 4, w = 1.12, lean = [rng(-.03, .03), rng(-.03, .03)]
  for (const [i, s] of [-1, 1].entries()) { h.turn([B, R], [[-.3, .135], [.26, .125], [3, .10]], { sides: n, at: [s * w, 0, 0] }); void lean[i]; if (near) h.turn(B, [[2.98, .13], [3.03, .13]], { sides: n, at: [s * w, 0, 0] }) }
  h.box(R, [-1.45, 2.36, -.055], [1.45, 2.54, .055]); const m = near ? 5 : 2; for (let i = 0; i < m; i++) { const x = q => -1.62 + 3.24 * q / m, y = q => 3.02 + .13 * Math.abs(q / m * 2 - 1) ** 2.2; k.in(R).beam([x(i), y(i) + .07, 0], [x(i + 1), y(i + 1) + .07, 0], .17, .17); if (near) k.in(B).beam([x(i), y(i) + .18, 0], [x(i + 1), y(i + 1) + .18, 0], .24, .06) }
}, [B, D, G, W, 'red'], [[.3, 34]])).marks('plain').tint(black ? 'ink' : 'red').shade(black ? 'ink' : 'red')
// Where does a gate stand? In the middle of the way that leads through it, wherever that runs in this night, and it looks along it. The plan of the district only knows how the way was meant to be, and in other nights another hill lies there: then the gates sank into the stair up to their beams.
// Other ways cross the row of the gates. There a few of them are missing, and one can go in from the side. Otherwise their posts would be a fence, and in every second night somebody who follows a way would stand before it.
const around = new WeakMap(); export const stepsOf = world => {
  if (around.has(world)) return around.get(world); const cells = new Map(), key = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2)
  for (const { points } of world.trails.all) for (let i = 1; i < points.length; i++) { const k = key(points[i].x, points[i].z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([points[i - 1], points[i]]) }
  // All steps of all ways near a place: how far away, how high, the nearest point, and in which direction one goes there.
  const steps = (x, z) => { const out = []; for (let i = -2; i <= 2; i += 2) for (let j = -2; j <= 2; j += 2) for (const [p, q] of cells.get(key(x + i, z + j)) ?? []) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 1e-4) continue; const t = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / (l * l))), a = p.x + t * dx, b = p.z + t * dz; out.push({ d: Math.hypot(a - x, b - z), y: lerp(p.y, q.y, t), x: a, z: b, dx: dx / l, dz: dz / l }) } return out }
  around.set(world, steps); return steps
}
const ALONG = .82, CLEAR = .95          // whoever goes in the direction of the gates, up to 35 degrees off, goes through them. A post keeps so far away from everybody else, in meters, and a little less from whoever goes nearly the same way
// All of them, along the way up the hill: [x, y, z, turn, how high, how wide]. The ninety-ninth that one counts is black. At the end come the gates of the line (queue.js), each a tenth smaller than the one before it, and they stand on the bare ground (y: null).
export const gatesAlong = world => {
  const { every, high: [h0, h1], gates } = GATES, place = world.places.find(p => (p.like ?? p.key) === 'hollow'), L = lineOf(gatesOf(place).slice(0, gates).map(([x, z, y]) => [x, y, z])), n = Math.round(L.long / every), out = [], lay = layOf(place, () => null), { water } = world.options, steps = stepsOf(world), high = world.tables.height.at
  for (let i = 0; i < n; i++) {
    const f = L.frame((i + .5) * every), t = i / (n - 1), [x0, y0, z0] = f.p, l = Math.hypot(f.ahead[0], f.ahead[2]), ax = f.ahead[0] / l, az = f.ahead[2] / l, turns = q => q.dx * ax + q.dz * az, own = steps(x0, z0).filter(q => q.d < 1.6 && Math.abs(turns(q)) > ALONG && Math.abs(q.y - y0 + water) < 6).sort((a, b) => a.d + .1 * Math.abs(a.y - y0) - b.d - .1 * Math.abs(b.y - y0))[0], ground = high(x0, z0) + water
    const [x, z, y] = own ? [own.x, own.z, own.y + water] : [x0, z0, ground > y0 - 1.5 ? ground : y0], s = own ? Math.sign(turns(own)) : 1, dx = own ? s * own.dx : ax, dz = own ? s * own.dz : az
    const fence = [-1.12, 1.12].some(w => steps(x + w * dz, z - w * dx).some(q => q.d < (Math.abs(q.dx * dx + q.dz * dz) < ALONG ? CLEAR : .68) && Math.abs(q.y + water - y) < 2.4)); if (fence) continue
    out.push([x, y, z, Math.atan2(dx, dz) + .035 * (luck(i, 1, 51) - .5), lerp(h0, h1, t ** .9) * (1 + .012 * (luck(i, 2, 51) - .5)), 1])
  }
  for (let p = 0; p < LINE.n; p++) { const q = lay.at(p); out.push([q.x, null, q.z, lay.turn, LINE.high * q.size, q.size]) } return out
}
export const gatesOver = world => {
  const { water } = world.options, high = world.tables.height.at, all = gatesAlong(world).map(([x, y, z, turn, h, w]) => [x, y === null ? high(x, z) : y - water, z, turn / TAU * 360, h, w]), one = redgate(), odd = redgate({ black: true, seed: 2 }), some = (thing, list) => part('gates').emit(thing.size(({ i }) => [list[i][5], list[i][4] / 3.1, list[i][5]]), aloft(list.map(q => q.slice(0, 4))))
  const k = Math.min(98, all.length - LINE.n - 1); return k < 0 ? some(one, all) : some(one, all.filter((_, i) => i !== k)).emit(some(odd, [all[k]]), once)          // where many are missing, the last one before the line is black
}
// For feet: their posts, [x, z, radius]. In the line, nobody gets through under a gate that is too low for him. And how low their lower beams hang, as a function (x, z, y) => height, or null.
export const gatePosts = world => gatesAlong(world).flatMap(([x, , z, a, , w]) => [...[-1.12, 1.12].map(s => [x + s * w * Math.cos(a), z - s * w * Math.sin(a), .13 * w]), ...w < .7 ? [[x, z, .85 * w]] : []])
export const gateRoof = world => {
  const cells = new Map(), key = (x, z) => Math.floor(x) * 4096 + Math.floor(z); for (const [x, y_, z, , h, w] of gatesAlong(world)) if (w > .7) for (let y = y_ ?? world.tables.height.at(x, z) + world.options.water, j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(x + i, z + j), low = y + h * 2.36 / 3.1; if (!cells.has(k) || cells.get(k)[1] > low) cells.set(k, [y, low]) }
  return (x, z, y) => { const q = cells.get(key(x, z)); return q && Math.abs(q[0] - y) < 1.6 ? q[1] : null }
}
// #endregion

// #region ropes
// A rope as thick as an arm, braided of three strands. From far away it is one line.
function braid(k, at, long, thick, near) {
  if (!near) { const n = Math.max(2, Math.round(long / 2.4)); for (let i = 0; i < n; i++) k.in(D).beam(at(i / n * long), at((i + 1) / n * long), thick * 1.7, thick * 1.7); return }
  const step = .17, n = Math.round(long / step); for (let s = 0; s < 3; s++) for (let i = 0; i < n; i++) { const q = (i + s / 3 * 6) / 6 * TAU, r = (i + 1 + s / 3 * 6) / 6 * TAU, on = (d, a) => { const p = at(d), g = at(d + .05), v = flat(g.map((c, j) => c - p[j])); return [p[0] - v[2] * thick * .8 * Math.cos(a), p[1] + thick * .5 * Math.sin(2 * a), p[2] + v[0] * thick * .8 * Math.cos(a)] }; k.in(i % 3 ? B : D).beam(on(i * step, q), on((i + 1) * step, r), thick, thick * .8) }
}
// blocks(x, z): would a post stand in somebody's way there? Then it is missing, and so is the end of its rope.
export const ropebridge = (list, { wide = 1.5, seed = 1, blocks = () => false } = {}) => cast('ropebridge', (k, share) => {
  const line = lineOf(list), L = line.long, near = share > .5, rng = random('ropebridge' + seed), w = wide / 2, n = Math.round(L / (near ? .36 : 1.1)); let gone = 0; const post = (d, s) => { const [x, , z] = P(line.frame(d), s * (w + .22)); return !blocks(x, z) }, SHORT = 1.3
  // The boards. Some are missing, and one has slipped to the side.
  for (let i = 0; i < n; i++) { const f = line.frame((i + .5) / n * L), l = [rng(), rng(), rng(), rng()], a = flat(f.ahead); if (near && gone < i - 5 && l[0] < .09 && i > 3 && i < n - 4) { gone = i; continue } const out = l[1] > .95 ? .24 : (l[1] - .5) * .08, half = w * (.9 + .14 * l[2]); k.in(l[3] < .7 ? W : l[3] < .9 ? G : D).box(P(f, out, -.03), add(times(f.right, half), UP, (l[0] - .5) * .05), [0, .025, 0], times(a, -L / n / 2 * (near ? .80 : .92))) }
  // Two ropes below them, two for the hands, and thin ones between, tied a little differently each time.
  for (const s of [-1, 1]) { const low = d => P(line.frame(Math.min(L, Math.max(0, d))), s * w * .8, -.1), top = d => { const f = line.frame(Math.min(L, Math.max(0, d))); return P(f, s * (w + .16), 1.0 + .12 * Math.cos(d / L * TAU)) }; const a = post(0, s) ? 0 : SHORT, b = post(L, s) ? L : L - SHORT; braid(k, low, L, .05, false); braid(k, d => top(a + d), b - a, .065, near); if (share > .2) for (let d = .5, i = 0; d < L; d += near ? .92 : 1.84, i++) if (d > a && d < b) k.in(D).beam(low(d), top(d + .12 * (rng() - .5)), .02, .02) }
  // At both ends two posts, and rope around them. They lean outwards.
  for (const [d, o] of [[0, -1], [L, 1]]) for (const s of [-1, 1]) { if (!post(d, s)) continue; const f = line.frame(d), foot = P(f, s * (w + .2), -1.2, o * .1), head = P(f, s * (w + .24), 1.75, o * .34); k.in(B).beam(foot, head, .26, .26); if (near) for (let i = 0; i < 5; i++) { const t = .60 + .055 * i, p = foot.map((v, q) => lerp(v, head[q], t)); k.in(i % 2 ? G : D).box(p, times(f.right, .165), [0, .035, 0], times(flat(f.ahead), -.165)) } }
}, [[.4, 34], [.12, 90]], { keep: true })
// #endregion

// #region trestle
// A footbridge for one person, so long that one does not see its end. Boards across, on pairs of poles that are too thin and not quite straight, and on one side a pole for the hand, tied to them. From far away it is an animal with many legs.
// blocks(points, y): would a pair of legs with these points stand in the way of somebody who goes along below this bridge, whose boards lie at y? Then it is missing.
export const trestle = (list, land = null, { wide = 1.3, seed = 1, blocks = () => false } = {}) => cast('trestle', (k, share) => {
  const line = lineOf(list), L = line.long, near = share > .5, rng = random('trestle' + seed), w = wide / 2, n = Math.round(L / (near ? .34 : 1.4)), F = d => line.frame(Math.min(L, Math.max(0, d)))
  for (let i = 0; i < n; i++) { const f = F((i + .5) / n * L), l = [rng(), rng(), rng()], a = flat(f.ahead); if (near && l[0] < .03 && i > 2 && i < n - 3) continue; k.in(l[1] < .66 ? W : l[1] < .88 ? G : D).box(P(f, (l[2] - .5) * .10, -.03), add(times(f.right, w * (.92 + .16 * l[0])), UP, (l[2] - .5) * .03), [0, .026, 0], times(a, -L / n / 2 * (near ? .86 : .96))) }
  for (const s of [-1, 1]) for (let i = 0, m = Math.max(1, Math.round(L / (near ? 2.3 : 4.6))); i < m; i++) k.in(B).beam(P(F(i / m * L), s * w * .7, -.12), P(F((i + 1) / m * L), s * w * .7, -.12), .10, .13)
  // The legs. Where the ground is near they are short, and where it is very deep they stand in the dark.
  const m = Math.max(1, Math.round(L / 4.4)); for (let i = 0; i <= m; i++) {
    const f = F(i / m * L), deep = land ? Math.min(18, Math.max(.4, f.p[1] - land(f.p[0], f.p[2]))) : 6, foot = [-1, 1].map(s => P(f, s * (w * .7 + .10 * deep ** .8 + .12 * (rng() - .5)), -deep - .5, .3 * (rng() - .5))), knee = [-1, 1].map((s, q) => { const h = P(f, s * w * .7, 0), t = .5 + .1 * (rng() - .5); return h.map((v, j) => lerp(v, foot[q][j], t) + (j === 1 ? 0 : .10 * (rng() - .5))) }), head = [-1, 1].map((s, q) => P(f, s * (w * .74), q === 0 ? 1.08 + .1 * rng() : .02))
    const cross = foot[0].map((v, j) => lerp(v, knee[0][j], .3)), along = (a, b) => Array.from({ length: 13 }, (_, i) => a.map((v, j) => lerp(v, b[j], i / 12))), free = !blocks([...[0, 1].flatMap(q => [...along(foot[q], knee[q]), ...along(knee[q], head[q])]), ...deep > 1.6 ? along(knee[0], knee[1]) : [], ...deep > 3.5 ? along(cross, knee[1]) : []], f.p[1])
    if (free) { for (const q of [0, 1]) { if (share < .2) { k.in(B).beam(foot[q], head[q], .10, .10); continue } k.in(B).beam(foot[q], knee[q], .11, .11).beam(knee[q], head[q], .095, .095) } if (deep > 1.6 && share > .2) k.in(D).beam(knee[0], knee[1], .07, .07); if (deep > 3.5 && near) k.beam(cross, knee[1], .055, .055) }
    if (i && share > .2) { const b = F((i - 1) / m * L); k.in(near ? D : B).beam(P(b, -w * .74, 1.0), P(f, -w * .74, 1.0 + .08 * (rng() - .5)), .06, .06) }
  }
}, [[.4, 32], [.12, 100]], { keep: true })
// #endregion

// #region planks
// Two planks side by side, and behind them two others, low over the black water, on short posts. One bends under whoever has gone there most often.
export const plankway = (list, land = null, { wide = 1.1, seed = 1 } = {}) => cast('plankway', (k, share) => {
  const line = lineOf(list), L = line.long, near = share > .5, rng = random('plankway' + seed), w = wide / 2, n = Math.max(1, Math.round(L / 3.4)), F = d => line.frame(Math.min(L, Math.max(0, d)))
  for (let i = 0; i <= n; i++) { const f = F(i / n * L), deep = land ? Math.min(3, Math.max(.3, f.p[1] - land(f.p[0], f.p[2]))) : .9; k.in(B); for (const s of [-1, 1]) k.beam(P(f, s * w * .8, -deep - .4), P(f, s * w * .86, near ? .10 + .14 * rng() : 0), .10, .10); k.beam(P(f, -w, -.10), P(f, w, -.10), .09, .09) }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = F((i - .04) / n * L), b = F((i + 1.04) / n * L), l = [rng(), rng(), rng()], o = s * w * (.5 + .03 * (l[0] - .5)), sag = near ? .03 + .05 * l[1] : 0, p = P(a, o, -.005 + .02 * l[2]), q = P(b, o + (l[2] - .5) * .05, .015 * l[0]), m = p.map((v, j) => (v + q[j]) / 2 - (j === 1 ? sag : 0)); k.in(l[1] < .8 ? W : G); for (const [c, d] of sag ? [[p, m], [m, q]] : [[p, q]]) k.beam(c, d, w * .88, .045) }
}, [[.4, 30]], { keep: true })
// #endregion

// #region railway
// Two rails that thousands of wheels have made bright, on sleepers that are older than they. They come out of one tunnel and go into the other.
const GAUGE = .54
export const FIELD = 9.24, field = ({ seed = 1 } = {}) => cast('rails', (k, share) => {
  const near = share > .5, rng = random('rails' + seed), n = near ? 14 : 7; if (share > .2) for (let i = 0; i < n; i++) { const x = -FIELD / 2 + (i + .5) / n * FIELD, t = (rng() - .5) * .04; k.in(near && rng() < .16 ? G : D).box([x, .03, (rng() - .5) * .08], [.11 * (near ? 1 : 1.3), 0, t], [0, .07, 0], [-t * 9, 0, 1.02 + .08 * rng()]) }
  for (const s of [-1, 1]) { k.in(D).beam([-FIELD / 2, .15, s * GAUGE], [FIELD / 2, .15, s * GAUGE], .10, .10); k.in(W).beam([-FIELD / 2, .215, s * GAUGE], [FIELD / 2, .215, s * GAUGE], .055, .035) }
}, [[.4, 34], [.1, 110]], { keep: true })
// The mouth of a tunnel, seen from in front, along z. A ring of stones around nothing.
export const tunnelmouth = ({ r = 2.7, seed = 1 } = {}) => cast('tunnelmouth', (k, share) => {
  const near = share > .3, rng = random('tunnelmouth' + seed), n = near ? 15 : 8, at = (i, q, z) => { const a = i / n * Math.PI; return [Math.cos(a) * q, 1.4 + Math.sin(a) * q, z] }
  k.in(B); for (let i = 0; i < n; i++) k.quad([0, 1.4, -.02], at(i, r, -.02), at(i + 1, r, -.02), [0, 1.4, -.02]); k.quad([-r, -.4, -.02], [r, -.4, -.02], [r, 1.4, -.02], [-r, 1.4, -.02])
  for (let i = 0; i < n; i++) { const o = .55 + .10 * rng(), g = .012, a0 = (i + g) / n * n, a1 = i + 1 - g, z = .30 + .05 * rng(); k.in(rng() < .3 ? G : D); const q = [at(a0, r, z), at(a0, r + o, z), at(a1, r + o, z), at(a1, r, z)]; k.quad(...q); k.quad(at(a0, r, -.4), at(a0, r, z), at(a1, r, z), at(a1, r, -.4)); k.quad(at(a0, r + o, z), at(a0, r + o, -.6), at(a1, r + o, -.6), at(a1, r + o, z)) }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.in(rng() < .3 ? G : D).box([s * (r + .32 + .02 * rng()), -.15 + .6 * i, -.05], [.31, 0, 0], [0, .285, 0], [0, 0, .36]); const h = 1.4 + r + .75; k.in(D).box([0, h + .22, -.05], [r + 1.4, 0, 0], [0, .2, 0], [0, 0, .42])
}, [[.4, 60]])
// One span of a low bridge: two girders on a pier of stones, which stands at its western end.
// open: somebody goes through below it, and the girders would be exactly where his eyes are. So here they lie at the sides of the rails, and above him there is nothing but sleepers. pier: does one stand at its western end? Not if it would stand in his way. rests: does it end on another one?
export const SPAN = 7.2, span = ({ deep = 2.4, open = false, pier = true, rests = true } = {}) => cast('span', (k, share) => {
  const near = share > .5, top = open ? -.04 : -.47; if (open) { for (const s of [-1, 1]) k.in(B).beam([-SPAN / 2, .22, s * 1.27], [SPAN / 2, .22, s * 1.27], .16, .52); if (near) for (let x = -SPAN / 2 + 1.2; x < SPAN / 2; x += 1.2) k.in(D).beam([x, 0, -1.2], [x, 0, 1.2], .10, .08); if (rests) k.in(B).box([SPAN / 2, -.25, 0], [.55, 0, 0], [0, .21, 0], [0, 0, 1.35]) }
  else { for (const s of [-1, 1]) k.in(B).beam([-SPAN / 2, -.24, s * GAUGE], [SPAN / 2, -.24, s * GAUGE], .30, .46); if (near) for (let x = -SPAN / 2 + 1.2; x < SPAN / 2; x += 1.2) k.in(D).beam([x, -.24, -GAUGE], [x, -.24, GAUGE], .10, .10) }
  const h = deep + .4, m = near ? 4 : 1; if (pier) for (let i = 0; i < m; i++) { const y0 = -.47 - h * (i + 1) / m, y1 = i ? -.47 - h * i / m : top, w = 1.25 + .10 * (i + 1); k.in(i % 2 ? D : B).box([-SPAN / 2, (y0 + y1) / 2, 0], [.55 + .05 * i, 0, 0], [0, (y1 - y0) / 2 - .008, 0], [0, 0, w]) }
}, [[.4, 40]])
export const railway = world => {
  const { z, y, west, east, gone } = RAIL, down = y - world.options.water; if (world.chart) return part('railway'); const n = Math.ceil((east - gone + 6) / FIELD), x0 = (gone + east) / 2 - (n - 1) / 2 * FIELD, m = Math.round((west - gone - 2) / SPAN), first = west - 1 - SPAN / 2
  return part('railway').emit(field(), aloft(Array.from({ length: n }, (_, i) => [x0 + i * FIELD, down, z, 0]))).emit(span(), aloft(Array.from({ length: m }, (_, i) => [first - i * SPAN, down, z, 0]))).emit(tunnelmouth(), aloft([[gone, down, z, 90], [east - .1, down, z, 270]]))
}
// #endregion
void soft; void spots
