// The long animal and the marchers. All day thousands of small ones walk from the sea through the hall of ribs to the skull, and beneath them somebody swims through the sand who weighs as much as a horse.
// It has a round of its own in the dunes, where it goes up and down. Then it dives, and comes up below the lane of the marchers, two times, goes over them in a bow, and is gone. They feel it before one sees it: they jump, and open like water. A mouthful of them is missing afterwards.
// Everything here follows from the time. The animal is one of the giants (giants.js), and the card moves the marchers (swarms.js).
import { bodyOf } from './throng.js'
import { course } from './flock.js'
import { loop } from './stride.js'
import { nearestTo, soft, TAU } from './earth.js'

const wrap = (a, n) => ((a % n) + n) % n

// #region swims
// Someone who swims through sand: at(s, out) writes where the point s of its way is, [x, y, z], and gives the way it goes there. gone(t): how far its head has come after t seconds. gates: where it goes in and out, seen along the way.
// The usual round: so many arches, each so high above the sand.
export function swims(way, { size = 1, speed = 1.6, late = 0, arches = 4, high = 2.8, height = () => 0 }) {
  const step = way.long / arches, line = s => { const q = TAU * s / step; return high * size * (Math.sin(q) - .12 * Math.sin(3 * q)) - .55 * size }, spot = { x: 0, y: 0, z: 0, turn: 0 }
  return { long: way.long, line, at(s, w) { way.at(s, spot); w[0] = spot.x; w[1] = height(spot.x, spot.z) + line(s); w[2] = spot.z; return spot.turn }, gone: t => (t + late) * speed, gates: gatesOf(way.long, line, s => { way.at(s, spot); return [spot.x, spot.z] }, height), strikes: [] }
}
const gatesOf = (long, line, where, height) => { const out = []; for (let s = 0, was = line(0) > 0; s < long; s += .25) { const now = line(s) > 0; if (now !== was) { const [x, z] = where(s); out.push({ s, x, y: height(x, z), z, out: now }) } was = now } return out }
// #endregion

// #region spots
// Where can it come up below them? The lane has to be straight and dry there, with room on both sides, not too near to a way, and in sight of one. lane: points [x, z] with equal steps. The answer: the best places, at least 28 meters apart.
export function spotsOf(world, lane, long, near, { many = 2, half = 10, keep = 4.4, wide = 2.6 } = {}) {
  const n = lane.length, step = long / (n - 1), reach = Math.ceil(half / step), trodden = world.ways.filter(w => w.kind === 'trodden').flatMap(w => w.points), height = (x, z) => world.tables.height.at(x, z), good = []
  const away = nearestTo(trodden.map(p => [p[0], p[2]]), 99)
  for (let i = reach + 4; i < n - reach - 4; i += 4) {
    const [x, z] = lane[i], a = lane[i - reach], b = lane[i + reach], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let bad = 0, way = 99, room = 9, dry = 9
    for (let j = i - reach; j <= i + reach; j += 6) { const [p, q] = lane[j], off = Math.abs((p - x) * dir[1] - (q - z) * dir[0]); bad = Math.max(bad, off); way = Math.min(way, away(p, q)); dry = Math.min(dry, height(p, q)); for (const t of near(p, q, 6)) room = Math.min(room, Math.hypot(t[0] - p, t[1] - q) - t[2]) }
    const middle = away(x, z); if (dry < .5 || room < wide || middle < keep || way < 2.1) continue; good.push({ i, u: i / (n - 1), at: [x, z], dir, price: 2.2 * bad + 2.5 * Math.max(0, 3 - way) + .9 * Math.max(0, 5 - room) + .35 * Math.max(0, middle - 9) })
  }
  if (!good.length && keep > 3) return spotsOf(world, lane, long, near, { many, half, keep: 2.8, wide: 1.9 })          // nowhere so much room? Then a place nearer to a way, or between two rocks, will do
  const best = []; for (const g of good.sort((a, b) => a.price - b.price)) if (best.length < many && best.every(o => Math.abs(o.i - g.i) * step > 28)) best.push(g); return best.sort((a, b) => b.u - a.u)
}
// #endregion

// #region hunt
// The whole way as one closed line: its round in the dunes, then deep below the sand to the first place, over them, deep again to the second place, and home. home: points [x, z] of the round. Heights count from the sand.
const DEEP = -4.4, BOW = [[-17, -4.6], [-11.5, -1.9], [-8, .5], [-4, 3.7], [0, 4.7], [4, 3.7], [8, .5], [11.5, -1.9], [17, -4.6]]
export function hunt(world, lane, long, near, home, { size = 1.35, height, late = 0, rounds = 2, arches = 3 }) {
  const spots = spotsOf(world, lane, long, near); if (!spots.length) return null
  const round = loop(home, { soft: 6 }), step = round.long / arches, up = 2.8 * size, spot = { x: 0, y: 0, z: 0, turn: 0 }, first = spots[0], start = [first.at[0] - 17 * first.dir[0], first.at[1] - 17 * first.dir[1]]
  // Between two arches it is below the sand. From the one of these places that is nearest to the first strike it leaves its round, and there it comes back to it.
  let from = 0, least = 1e9; for (let k = 0; k < arches; k++) { round.at(k * step, spot); const d = Math.hypot(spot.x - start[0], spot.z - start[1]); if (d < least) { least = d; from = k * step } }
  const P = [], kinds = [], put = (x, y, z, kind) => { P.push([x, y, z]); kinds.push(kind) }, last = () => P.at(-1)
  // It goes below every way that people use, and below every rock.
  const trodden = world.ways.filter(w => w.kind === 'trodden' || w.kind === 'trail').flatMap(w => w.points), away = nearestTo(trodden.map(p => [p[0], p[2]]), 99), clear = (x, z) => { let d = away(x, z); for (const t of near(x, z, 6)) d = Math.min(d, Math.hypot(t[0] - x, t[1] - z) - t[2] + .8); return soft(3.2, 7, d) }
  for (let s = step * .12; s < rounds * round.long - step * .1; s += step / 9) { round.at(from + s, spot); const q = TAU * (from + s) / step, y = up * (Math.sin(q) - .12 * Math.sin(3 * q)) - .55 * size, k = clear(spot.x, spot.z); put(spot.x, y > -3 ? -3 + (y + 3) * k : y, spot.z, 'home') }
  // Below the sand it takes a wide bow, so that it comes up in the direction in which they walk.
  const dive = (to, dir) => { const [x, , z] = last(), [px, , pz] = P.at(-2), l = Math.hypot(x - px, z - pz) || 1, d = Math.hypot(to[0] - x, to[1] - z), k = Math.min(16, .42 * d), a = [x + (x - px) / l * k, z + (z - pz) / l * k], b = [to[0] - dir[0] * k, to[1] - dir[1] * k], n = Math.max(2, Math.round(d / 11)); for (let i = 1; i < n; i++) { const t = i / n, m = 1 - t; put(m ** 3 * x + 3 * m * m * t * a[0] + 3 * m * t * t * b[0] + t ** 3 * to[0], DEEP, m ** 3 * z + 3 * m * m * t * a[1] + 3 * m * t * t * b[1] + t ** 3 * to[1], 'deep') } }
  for (const s of spots) { dive([s.at[0] - 17 * s.dir[0], s.at[1] - 17 * s.dir[1]], s.dir); for (const [a, y] of BOW) put(s.at[0] + a * s.dir[0], y, s.at[1] + a * s.dir[1], 'strike') }
  { const dx = P[1][0] - P[0][0], dz = P[1][2] - P[0][2], l = Math.hypot(dx, dz) || 1; dive([P[0][0], P[0][2]], [dx / l, dz / l]) }
  // One line through all of it, in steps of 20 centimeters, and how fast it goes on each of them: slowly at home, twice as fast below the sand.
  const c = course([...P, P[0]], P.at(-1), P[1]), n = Math.round(c.long / .2), ds = c.long / n, X = new Float32Array(n + 1), Y = new Float32Array(n + 1), Z = new Float32Array(n + 1)
  for (let i = 0; i <= n; i++) { const [x, y, z] = c.at(Math.min(c.long, i * ds)); X[i] = x; Y[i] = y; Z[i] = z } X[n] = X[0]; Y[n] = Y[0]; Z[n] = Z[0]
  const kindAt = (() => { let j = 0; const near_ = []; for (let i = 0; i < n; i++) { let best = 1e9, k = j; for (let q = j; q < Math.min(P.length, j + 4); q++) { const d = Math.hypot(P[q][0] - X[i], P[q][2] - Z[i], P[q][1] - Y[i]); if (d < best) { best = d; k = q } } j = k; near_.push(kinds[k]) } return near_ })(), PACE = { home: 1.9, deep: 5, strike: 4.6 }, pace = kindAt.map(k => PACE[k]), even = pace.map((_, i) => { let v = 0; for (let d = -25; d < 25; d += 5) v += pace[wrap(i + d, n)]; return v / 10 }), T = new Float32Array(n + 1); for (let i = 0; i < n; i++) T[i + 1] = T[i] + ds / even[i]
  const lasts = T[n], ticks = Math.ceil(lasts / .05), S = new Float32Array(ticks + 1); for (let k = 0, i = 0; k <= ticks; k++) { const t = lasts * k / ticks; while (i < n - 1 && T[i + 1] < t) i++; S[k] = ds * (i + (t - T[i]) / (T[i + 1] - T[i] || 1)) } S[ticks] = c.long
  const within = s => { const q = wrap(s, c.long) / ds, i = Math.min(n - 1, Math.floor(q)); return [i, q - i] }, at = (s, w) => { const [i, f] = within(s), x = X[i] + (X[i + 1] - X[i]) * f, z = Z[i] + (Z[i + 1] - Z[i]) * f; w[0] = x; w[1] = height(x, z) + Y[i] + (Y[i + 1] - Y[i]) * f; w[2] = z; return Math.atan2(X[i + 1] - X[i], Z[i + 1] - Z[i]) }
  const gone = t => { const r = Math.floor((t + late) / lasts), q = ((t + late) / lasts - r) * ticks, i = Math.min(ticks - 1, Math.floor(q)); return r * c.long + S[i] + (S[i + 1] - S[i]) * (q - i) }, line = s => { const [i, f] = within(s); return Y[i] + (Y[i + 1] - Y[i]) * f }, gates = gatesOf(c.long, line, s => { const [i] = within(s); return [X[i], Z[i]] }, height)
  // The strikes: where the head passes the middle of the bow (s), and when that is, seen from the beginning of a round.
  const strikes = spots.map(q => { let i = 0, least = 1e9; for (let k = 0; k < n; k++) { const d = Math.hypot(X[k] - q.at[0], Z[k] - q.at[1]); if (Y[k] > 2 && d < least) { least = d; i = k } } return { ...q, s: i * ds, when: T[i] - late, m: q.u * long } })
  return { long: c.long, lasts, at, line, gone, gates, strikes }
}
// #endregion

// #region splits
// What it does to the lane at a moment. For every strike [from, to, how much, how strongly the ground trembles]: between these two points of the lane, in meters from its beginning, they have to make room. body: how long the animal is. They feel its head four meters before it is there.
export function splitsOf(prey, t, body) {
  const s = prey.gone(t); return prey.strikes.map(k => { const head = wrap(s - k.s + prey.long / 2, prey.long) - prey.long / 2, tail = head - body, lo = Math.max(-10.5, tail), hi = Math.min(11.5, head + 4), on = hi > lo ? 1 : 0; return [k.m + lo, k.m + Math.max(lo, hi), on, soft(-30, -13, head) * soft(12, 2, tail) * (1 - .5 * soft(-6, 6, head))] })
}
// The last bites: when its mouth came out of the sand, and where on the lane. Whoever was there then is gone until his way is over.
export function bitesOf(prey, t, many = 4) {
  const out = []; for (const k of prey.strikes) { const since = wrap(t - k.when + 1.7, prey.lasts); for (let r = 0; r < 3; r++) out.push([t - since - r * prey.lasts, k.m - 7.6]) } out.sort((a, b) => b[0] - a[0]); return out.slice(0, many)
}
// #endregion

// #region spray
// Sand that it throws up where it comes out and where it goes in. gates_: x, z, for how many seconds its body has been passing there (below zero: not now), and how strongly it flies.
export const SPRAY = `
uniform vec4 gates_[4];
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);int k=int(luck.w*3.9999);vec4 g=gates_[k];float life=.8+.8*luck.x,age=fract(time/life+luck.z)*life;b.show=g.w>0.&&g.z-age>-.05?1.:0.;if(b.show<=0.)return b;
  float a=luck.y*6.2832,fast=(1.2+2.6*luck.z)*g.w,r=1.25+.5*luck.x+fast*age;vec2 w=g.xy+r*vec2(cos(a),sin(a));float y=(2.2+3.6*luck.x)*g.w*age-4.9*age*age;b.at=vec3(w.x,land(w)+y,w.y);if(y<-.05){b.show=0.;return b;}
  face(b,vec3(cos(a+age*5.),sin(time*7.+luck.x*30.),sin(a+age*5.)),vec3(0.,1.,0.));b.size=(.05+.11*luck.y*luck.y)*(1.-.5*age/life);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
export const sprayBodies = () => [bodyOf([{ shape: [[[-1, -.5, 0], [1, -.5, .2], [0, .8, 0]], [[0, .8, 0], [.3, -.4, -1], [-1, -.5, 0]]], tint: 'straw', shade: 'stain', fade: 'foam', marks: 'stone' }])]
// For how long has its body been passing the gates of the strikes? s: how far its head has come.
export function sprayOf(prey, t, body, speed = 4.6) {
  const s = prey.gone(t), out = []; for (const k of prey.strikes) for (const g of prey.gates) { const d = wrap(g.s - k.s + prey.long / 2, prey.long) - prey.long / 2; if (Math.abs(d) > 14) continue; const past = wrap(s - g.s + prey.long / 2, prey.long) - prey.long / 2; out.push([g.x, g.z, past / speed, past > 0 && past < body ? .45 + .55 * soft(9, 0, past) : 0]) } return out.slice(0, 4)
}
// #endregion
