// The flock of the gorge, through a whole day. Slips live in the walls of the Throat, and all day they stream through it in one long ring. When the shell breathes out, they fly into the plume and eat.
// At dusk all of them leave: a dark band rises out of the gorge, winds itself once around the crown of the shell, and pours down into the fen, where the midges dance. They dive through every cloud of them, and the clouds part and close again. At dawn they come home, over the forest.
// Where somebody is follows from the time, from the last tone, and from three moments: when the evening began, when the night began, and when the morning came. So the card can place thousands of them, and here stands the same in JavaScript, for whoever wants to wait for them or to hear them.
import { loop } from './stride.js'
import { bodyOf } from './throng.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { WIND, windIn } from './breath.js'

const fract = v => v - Math.floor(v), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// ---------------------------------------------------------------- ways through the air

// #region course
// A smooth way through points [x, y, z]. before and behind: where one comes from, and where one goes on. Two ways that share their first and their last steps join without a kink. raise(x, z): how high one has to be there at least. steep: how many meters it climbs on one, and so how long before a tree it begins with that.
export function course(points, before, behind, raise = null, steep = .8) {
  const all = [before, ...points, behind], P = [], step = .5, knot = (a, b) => Math.sqrt(dist(a, b)) || 1e-3
  // How fast one passes a point follows from how far the points before and behind it are. So a short piece beside a long one makes no knot. (Catmull and Rom, 1974, with the spacing of Yuksel, Schaefer and Keyser, 2011)
  const pass = (a, b, c, q) => { const s = knot(a, b), t = knot(b, c); return (b[q] - a[q]) / s - (c[q] - a[q]) / (s + t) + (c[q] - b[q]) / t }
  for (let i = 1; i < all.length - 2; i++) { const [a, b, c, d] = all.slice(i - 1, i + 3), m = Math.max(2, Math.ceil(dist(b, c) / step)), w = knot(b, c); for (let k = 0; k < m; k++) { const t = k / m, u = t * t, v = u * t; P.push([0, 1, 2].map(q => (2 * v - 3 * u + 1) * b[q] + (v - 2 * u + t) * w * pass(a, b, c, q) + (3 * u - 2 * v) * c[q] + (v - u) * w * pass(b, c, d, q))) } } P.push([...points.at(-1)])
  if (raise) {          // Over a tree or a wheel one flies higher, and begins with that long before
    const n = P.length, need = P.map(p => raise(p[0], p[2])), slope = steep * step, wide = Math.round(24 / steep), few = Math.round(16 / steep), last = Math.round(8 / steep); for (let i = 1; i < n; i++) need[i] = Math.max(need[i], need[i - 1] - slope); for (let i = n - 2; i >= 0; i--) need[i] = Math.max(need[i], need[i + 1] - slope)
    // The largest value around, and then two times the mean: so it is smooth, and nowhere too low.
    const mean = (list, w) => { const S = [0]; for (const v of list) S.push(S.at(-1) + v); return list.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); return (S[b] - S[a]) / (b - a) }) }; let up = P.map((p, i) => Math.max(0, need[i] - p[1])), any = false; for (const v of up) if (v > 0) { any = true; break }
    if (any) { up = up.map((_, i) => { let v = 0; for (let j = Math.max(0, i - wide); j <= Math.min(n - 1, i + wide); j++) if (up[j] > v) v = up[j]; return v }); up = mean(mean(up, few), last); P.forEach((p, i) => { p[1] += soft(0, wide, Math.min(i, n - 1 - i)) * up[i] }) }
  }
  const sum = [0]; for (let i = 1; i < P.length; i++) sum.push(sum[i - 1] + dist(P[i], P[i - 1])); const long = sum.at(-1); let j = 1
  return { long, at(s) { s = hold(s, 0, long); if (sum[j - 1] > s) j = 1; while (j < P.length - 1 && sum[j] < s) j++; const t = (s - sum[j - 1]) / (sum[j] - sum[j - 1] || 1); return [0, 1, 2].map(q => lerp(P[j - 1][q], P[j][q], t)) } }
}
// The same way in equal steps of the time, [x, y, z, how wide the band is there]. It takes so many seconds. from and to: how fast one is at its ends. quick(u, p): how fast one would like to be in between, and all of it is made faster or slower until the time is right.
export function timed({ long, at }, seconds, [from, to], quick, wide, n = 512) {
  const m = Math.ceil(2 * long), ds = long / m, ramp = Math.min(34, long / 4), Q = Array.from({ length: m }, (_, i) => { const s = (i + .5) * ds; return [quick(s / long, at(s)), Math.min(soft(0, ramp, s), soft(long, long - ramp, s)), s < long / 2 ? from : to] }), need = k => Q.reduce((t, [q, e, v]) => t + ds / lerp(v, k * q, e), 0)
  let a = .02, b = 50; for (let i = 0; i < 50; i++) { const k = Math.sqrt(a * b); if (need(k) > seconds) a = k; else b = k } const table = [0]; let t = 0; for (const [q, e, v] of Q) { t += ds / lerp(v, b * q, e); table.push(t) } let i = 1
  return Array.from({ length: n }, (_, k) => { const w = t * k / (n - 1); while (i < m && table[i] < w) i++; const s = ds * (i - 1 + (w - table[i - 1]) / (table[i] - table[i - 1] || 1)), p = at(s); return [...p, wide(s / long, p)] })
}
// Points on a bow around the shell, from one point to another one, without these two. mid: how far away and how high it is on half of the way. once: it goes around once more, in the direction in which the shell winds.
const angle = p => Math.atan2(p[0], p[2]), round_ = p => Math.hypot(p[0], p[2])
function bow(a, b, { r, y, every = .4 }) { let d = angle(b) - angle(a); d = Math.atan2(Math.sin(d), Math.cos(d)); const n = Math.max(1, Math.round(Math.abs(d) / every)); return Array.from({ length: n - 1 }, (_, i) => { const k = (i + 1) / n, s = Math.sin(Math.PI * k), t = angle(a) + d * k, q = lerp(lerp(round_(a), round_(b), k), r, s); return [q * Math.sin(t), lerp(lerp(a[1], b[1], k), y, s), q * Math.cos(t)] }) }
function crown(a, b, { r = 36, high = 90, ends = 71 }) {
  let to = angle(b) - Math.acos(Math.min(1, r / round_(b))); const from = angle(a) + Math.acos(Math.min(1, r / round_(a))); while (to < from + .9 * TAU) to += TAU; const n = Math.ceil((to - from) / .5)
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, t = from + (to - from) * k, q = r + 2.5 * Math.sin(3 * TAU * k); return [q * Math.sin(t), lerp(lerp(high - 7, high, soft(0, .35, k)), ends, soft(.5, 1, k)), q * Math.cos(t)] })
}
// #endregion

// ---------------------------------------------------------------- the ways of the flock

// #region flock
// In the measures of the gorge, [u, v, meters above the usual sea]: the ring that they fly all day, low along one wall down to the sea and high along the other one back to the falls. How they leave it. And how they come home, always from the sea.
const RING = [[-8, -16, 22], [-13, -23.5, 23], [-9, -29.5, 21], [-1, -29.5, 17], [5, -24, 13], [7, -16, 11], [8.5, -7, 10], [9.5, 1, 10], [5.5, 10, 11], [1.5, 19, 12], [3, 30, 12], [8, 43, 12], [9, 57, 14], [2, 67, 18], [-7, 62, 22], [-9.5, 47, 24], [-11, 33, 24], [-9.5, 20, 23], [-5, 10, 22], [-1, 2, 21], [-2.5, -7, 21]]
const LEAVES = [[-8, -16, 22], [-13, -23.5, 23], [-10.5, -31.5, 33], [-7, -41, 43]], COMES = [[-21, 59, 38], [-11, 69, 31], [-5, 64, 27], [-6.5, 55, 25], [-9.5, 47, 24], [-11, 33, 24], [-9.5, 20, 23], [-5, 10, 22], [-1, 2, 21], [-2.5, -7, 21]]
// Behind the shell, where the wind carries the drift: [east, height, south].
const PLUME = [[88, 45, 14], [103, 42, 36], [126, 39, 52], [150, 37, 56], [171, 38, 44], [177, 42, 22], [163, 47, 4], [139, 48, 1], [119, 44, 14], [116, 39, 33], [133, 35, 47], [157, 35, 42], [168, 41, 20], [160, 49, -8]]
// The round over the fen, in its own measures and in meters above the water. A number in place of a point: here it dives through that cloud of midges.
const FEED = [[4.6, -51.0, 15], 0, 1, [-14.3, -9.6, 4.8], 2, [-37.3, 7.2, 9], [-42.5, 29.9, 23], [-26.5, 49.4, 29], [-3.8, 54.5, 29], [8.8, 45.8, 24], [10.5, 26.7, 13], 3, [12.5, -10.2, 5.2], [6.6, -22.8, 7], 4, [-22.7, -35.6, 13], [-26.5, -48.9, 18], [-19.7, -60.4, 22], [-6.3, -61.4, 22]]
const CLOUDS = [[10.6, -31.3], [-.3, -14.1], [-29.1, -4.3], [13.5, 1.8], [-13.3, -25.2]]
export const LEGS = ['ring', 'plume', 'out', 'feeds', 'home']
const STARTS = 3, OFF = 1e9          // how many seconds after the tone the gate opens
// Midges dance over still water, not too close to the boards. Around each wish the best place is taken. An island without a fen has its clouds over the lagoon behind the beach: there it is the best places of the whole region, some meters apart, one after the other around their middle.
// open(x, z): is this a good place for a cloud? The larger, the better.
export const pondOf = world => world.places.find(p => p.key === 'fen' && p.place) ?? world.places.find(p => p.key === 'landing' && p.place) ?? null
export function cloudsIn(world, open = null, { wishes = pondOf(world)?.key === 'fen', reach = world.chart ? 10 : 5 } = {}) {
  const pond = pondOf(world), high = k => ({ wide: 1 + .16 * (k * 2 % 3), high: 6.2 + 1.1 * (k * 3 % 4) }); if (!pond) return []
  const taken = [], apart = (x, z) => world.chart && taken.some(q => Math.hypot(q[0] - x, q[1] - z) < 9) ? 6 : 0
  if (wishes) return CLOUDS.map(([u, v], k) => { const [a, b] = pond.place(u, v); let best = [a, b], most = open ? -1e9 : 0; if (open) for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) { const x = a + 1.6 * i, z = b + 1.6 * j, m = open(x, z) - .16 * Math.hypot(i, j) - apart(x, z); if (m > most) { most = m; best = [x, z] } } taken.push(best); return { at: best, ...high(k) } })
  const [cx, cz] = pond.middle, all = [], found = [], n = Math.floor(pond.radius / 3); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = cx + 3 * i, z = cz + 3 * j, far = Math.hypot(3 * i, 3 * j); if (far < pond.radius && world.tables.height.at(x, z) < -.25) all.push([(open?.(x, z) ?? 0) - .012 * far, x, z]) }
  for (const [, x, z] of all.sort((a, b) => b[0] - a[0])) { if (found.length === CLOUDS.length) break; if (found.every(q => Math.hypot(q[0] - x, q[1] - z) > 13)) found.push([x, z]) } const mx = found.reduce((q, p) => q + p[0], 0) / found.length, mz = found.reduce((q, p) => q + p[1], 0) / found.length
  return found.sort((a, b) => Math.atan2(a[0] - mx, a[1] - mz) - Math.atan2(b[0] - mx, b[1] - mz)).map((at, k) => ({ at, ...high(k) }))
}
// flock(world, { tall }) works all of it out, once for a world. tall(x, z): how high something stands there, a tree or a wheel. clouds: where the midges dance.
export function flock(world, { tall = null, open = null, clouds = cloudsIn(world, open) } = {}) {
  const gorge = world.places.find(p => p.key === 'throat' && p.place), fen = clouds.length === CLOUDS.length ? pondOf(world) : null, down = -(world.options.water ?? 0), high = (x, z) => world.tables.height.at(x, z)
  // On an island without a gorge they fly around the crown of the shell all day, where nobody can reach them. at(k): a point of this ring, of which it has fourteen. more, up: so many meters farther out, and higher.
  const inGorge = ([u, v, y]) => { const [x, z] = gorge.place(u, v); return [x, y + down, z] }, at = (k, more = 0, up = 0) => { const a = TAU * k / 14, r = 43 + 3 * Math.sin(2 * a + 1) + more; return [r * Math.sin(a), 77 + 6 * Math.sin(a - .6) + up + down, r * Math.cos(a)] }
  const G = gorge ? LEAVES.map(inGorge) : [at(0), at(1), at(2, 1, 8), at(3.2, 1, 15)], I = gorge ? COMES.map(inGorge) : [at(10.1, 40, -9), at(10.9, 19, -4), at(11.6, 6), at(12.4), at(13)], ring = loop((gorge ? RING.map(inGorge) : Array.from({ length: 14 }, (_, k) => at(k))).map(([x, y, z]) => [x, z, y]), { closer: .4 }), near = (x, z) => gorge ? Math.hypot(x - gorge.middle[0], z - gorge.middle[1]) : 1e6
  const inside = (x, z) => { if (!gorge) return false; const a = x - gorge.middle[0], b = z - gorge.middle[1]; return Math.abs(a * gorge.along[0] + b * gorge.along[1]) < 27 && Math.hypot(a, b) < gorge.radius + 40 }, raise = tall && ((x, z) => inside(x, z) ? -99 : Math.max(high(x, z) + 3, tall(x, z) + 6)), round = 20.3, pace = ring.long / round, spot = { x: 0, y: 0, z: 0, turn: 0 }, n = 512
  // The plume lies where the wind blows to. PLUME is written for the wind of the usual island, and turns with it. back: where a point would lie there.
  const wind = world.chart ? Math.atan2(...windIn(world)) - Math.atan2(...WIND) : 0, turned = (p, a) => a ? [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], p[2] * Math.cos(a) - p[0] * Math.sin(a)] : p, P = PLUME.map(p => turned(p, wind)), back = p => turned(p, -wind)
  // Trees stand somewhere else on every island. A point of the round that would lie in a crown goes to the side, to where nothing is so high.
  const roof = (x, z) => Math.max(...[[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].map(([a, b]) => raise(x + a, z + b))), open_ = ([x, y, z]) => { if (!world.chart || !raise || roof(x, z) <= y) return [x, y, z]; let best = [x, roof(x, z), z], least = best[1] - y; for (let r = 4; r < 44; r += 4) for (let k = 0, m = Math.ceil(r / 1.5); k < m; k++) { const a = x + r * Math.sin(TAU * k / m), b = z + r * Math.cos(TAU * k / m), h = Math.max(y, roof(a, b)), price = .3 * r + h - y; if (price < least) { least = price; best = [a, h, b] } } return best }
  const inFen = p => { if (typeof p === 'number') { const [x, z] = clouds[p].at; return [x, 3.5, z] } const [x, z] = fen.place(p[0], p[1]); return open_([x, Math.max(p[2], 0), z]) }, F = fen ? FEED.map(inFen) : null
  // How wide is the band? In the gorge it is narrow, in the sky wide, and where it dives it closes.
  const tight = p => gorge ? soft(gorge.radius + 6, gorge.radius - 12, near(p[0], p[2])) : 0, deep = p => soft(9, 4, p[1]), wideIn = w => (u, p) => lerp(lerp(w, 2.3, deep(p)), 2.9, tight(p)), rings = Array.from({ length: n }, (_, i) => { ring.at(Math.min(ring.long * i / (n - 1), ring.long * .999999), spot); return [spot.x, spot.y, spot.z, lerp(4.4, 2.9, tight([spot.x, 0, spot.z]))] })
  const ways = [rings], lasts = [1], add = (points, before, behind, speed, fast, ends, quick, wide, rounds = null) => { const c = course(points, before, behind, raise, world.chart ? 1.5 : .8), k = rounds ?? Math.max(1, Math.round(c.long / fast / round)); ways.push(timed(c, k * round, ends, quick, wide, n)); lasts.push(k); return c }
  add([...G, ...bow(G[3], P[0], { r: 71, y: 55 }), ...P, ...bow(P.at(-1), I[0], { r: 116, y: 58 }), ...I, G[0]], I.at(-1), G[1], 0, 14, [pace, pace], (u, p) => { const [x, , z] = back(p); return lerp(16.5, 11.5, soft(85, 110, x) * soft(-30, 5, z)) }, (u, p) => { const [x, , z] = back(p); return lerp(lerp(5.5, 13, soft(100, 130, x) * soft(-20, 12, z)), 2.9, tight(p)) }, 3)
  if (F) {
    const over = 11, end = F.at(-1), dir = [F[1][0] - F[0][0], F[1][2] - F[0][2]], l = Math.hypot(...dir) || 1, up = open_([F[1][0] + dir[0] / l * 33, 18, F[1][2] + dir[1] / l * 33])
    add([...G, ...crown(G[3], end, {}), end, F[0]], I.at(-1), F[1], 0, 14.5, [pace, over], (u, p) => p[1] > 60 ? 14 : p[1] < 40 && u > .5 ? 18 : 15, wideIn(4))
    add([...F, F[0]], end, F[1], 0, 11, [over, over], (u, p) => lerp(10, 13, soft(16, 5, p[1])), wideIn(5))
    add([F[0], F[1], up, ...bow(up, I[0], { r: 176, y: 48 }), ...I, G[0]], end, G[1], 0, 13, [over, pace], () => 13, wideIn(6.5))
  }
  for (const w of ways) w[n - 1] = [...w[n - 1]]; const cycle = lasts[2] + lasts[3] + lasts[4], read = (k, u) => { const q = hold(u) * (n - 1), i = Math.min(n - 2, Math.floor(q)), f = q - i, a = ways[k][i], b = ways[k][i + 1]; return a.map((v, c) => v + (b[c] - v) * f) }
  // When does the one with this share of a round pass the gate, for the first time after a moment?
  const gate = (after, phase) => after + round * (1 - fract(after / round + phase))
  // Where is it by day? In the ring, or in the plume, if the tone has called since it was free.
  const day = (phase, t, tone, free) => { const s = gate(tone + STARTS, phase), u = t - s; return tone > -5e5 && s >= free - 1e-3 && u > 0 && u < lasts[1] * round ? [1, u / lasts[1] / round] : [0, fract(t / round + phase)] }
  // Which way does it fly at a moment, and how much of it has it flown? sky: { tone, evening, night, morning, last } (see Shifts). last is the tone that was valid when the evening began.
  function where(phase, t, { tone = -1e6, evening = OFF, night = OFF, morning = OFF, last = tone }) {
    if (!F || t < evening) return day(phase, t, tone, -1e6)
    const s = gate(last + STARTS, phase), back = s + lasts[1] * round, leaves = last > -5e5 && s <= evening && evening < back ? back : gate(evening, phase); if (t < leaves) return day(phase, t, last, -1e6)
    // From here on time is counted in rounds of the ring, because everything takes a whole number of them.
    const [, , B, C, D] = lasts, q = (t - leaves) / round, stays = night < OFF || morning < OFF ? Math.max(0, Math.ceil(((Math.min(night, morning) - leaves) / round - B - C) / cycle)) : 1e6, k = Math.floor(q / cycle), r = q - Math.min(k, stays) * cycle
    if (r < B) return [2, r / B]; const goes = k < stays ? B + C : morning < OFF ? B + C * Math.max(1, Math.ceil(((morning - leaves) / round - stays * cycle - B) / C)) : 1e9; if (r < goes) return [3, fract((r - B) / C)]; if (r < goes + D) return [4, (r - goes) / D]; return day(phase, t, tone, leaves + (stays * cycle + goes + D) * round)
  }
  return {
    ways, lasts, round, flight: lasts[1] * round, starts: STARTS, cycle: cycle * round, clouds, gate, where, read, fen: !!F,
    // The middle of the band for this one: [x, y, z, how wide]. way: which of the LEGS.
    at(phase, t, sky) { const [k, u] = where(phase, t, sky); return { at: read(k, u), way: k, u } },
  }
}
// #endregion

// #region shifts
// When does the flock go, and when does it come home? Whoever lets the day pass sees both, and whoever turns the hour to dusk by hand sees them leave at that moment. As long as it stays dusk, they go around: over the crown, through the fen, home, and out again.
export const HOURS = { evening: 17.5, night: 19.8, morning: 5.2 }
export class Shifts {
  constructor(flock) { this.flock = flock; this.sky = { tone: -1e6, evening: OFF, night: OFF, morning: OFF, last: -1e6 }; this.t = null }
  step(t, now, gone) {
    const hour = ((now % 24) + 24) % 24, { sky, flock: { cycle, round, lasts } } = this, dark = hour >= HOURS.evening || hour < HOURS.morning, night = hour >= HOURS.night || hour < HOURS.morning, tone = gone < 5e5 ? t - gone : -1e6
    // Somebody has just come, or the time has jumped: it is as if this hour had been there for a long time.
    if (this.t === null || t < this.t - .5 || t > this.t + 8) { Object.assign(sky, { evening: OFF, night: OFF, morning: OFF, last: -1e6 }); if (dark) { sky.evening = cycle * (Math.floor(t / cycle) - 1) - .01; if (night) { sky.evening -= 2 * cycle; sky.night = sky.evening + lasts[2] * round } } }
    this.t = t; sky.tone = tone; if (sky.evening === OFF && dark) { sky.evening = t; sky.last = tone } if (sky.evening < OFF && sky.morning === OFF) { if (night && sky.night === OFF) sky.night = t; if (!dark) sky.morning = t }
    if (sky.morning < OFF && t > sky.morning + cycle + 4 * round) { sky.evening = sky.night = sky.morning = OFF; sky.last = -1e6 } return sky
  }
}
// #endregion

// ---------------------------------------------------------------- one of them

// #region slips
// The same on the card. Everybody has a number, and the numbers go along the band, so whoever is near the visitor has numbers in a row (a lane, throng.js).
export const lump = w => fract(w + .044 * Math.sin(3 * TAU * w) + .016 * Math.sin(11 * TAU * w))          // here they fly close together, and there they leave a gap
export const SLIPS = `
uniform vec4 beat_,shift_,legs_;uniform float last_;
float gate(float T,float p){return T+beat_.x*(1.-fract(T/beat_.x+p));}
vec4 day(float p,float t,float tone,float from){float s=gate(tone+beat_.y,p),u=t-s,T=legs_.x*beat_.x;if(tone>-5e5&&s>=from-1e-3&&u>0.&&u<T)return way(1.,u/T);return way(0.,fract(t/beat_.x+p));}
// How much light is in its belly? It flew into the plume when the tone called, if it was free then, and the light lasts for a minute.
float full(float p,float t,float tone,float till){float s=gate(tone+beat_.y,p),u=t-s,T=legs_.x*beat_.x;return tone>-5e5&&s<=till&&u>0.?u<T?smoothstep(.30,.62,u/T):1.-smoothstep(4.,75.,u-T):0.;}
vec4 path(float p,float t,out float fed){
  float R=beat_.x,tone=time-gone_;if(gone_>5e5)tone=-1e6;fed=full(p,t,tone,1e9);if(t<shift_.x)return day(p,t,tone,-1e6);
  float s=gate(last_+beat_.y,p),back=s+legs_.x*R,go=last_>-5e5&&s<=shift_.x&&shift_.x<back?back:gate(shift_.x,p);fed=full(p,t,last_,go);if(t<go)return day(p,t,last_,-1e6);
  float B=legs_.y,C=legs_.z,D=legs_.w,cyc=B+C+D,q=(t-go)/R,end=min(shift_.y,shift_.z),stays=end<9e8?max(0.,ceil(((end-go)/R-B-C)/cyc)):1e6,k=floor(q/cyc),r=q-min(k,stays)*cyc;if(r<B)return way(2.,r/B);
  float goes=k<stays?B+C:shift_.z<9e8?B+C*max(1.,ceil(((shift_.z-go)/R-stays*cyc-B)/C)):1e9;if(r<goes)return way(3.,fract((r-B)/C));if(r<goes+D)return way(4.,(r-goes)/D);
  float home=go+(stays*cyc+goes+D)*R;fed=full(p,t,tone,1e9)*step(home,gate(tone+beat_.y,p)+1e-3);return day(p,t,tone,home);
}
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float fed,more_,w=luck.w,phase=fract(w+.044*sin(18.8496*w)+.016*sin(69.115*w));vec4 c=path(phase,time,fed),d=path(phase,time+.18,more_);vec3 f=normalize(d.xyz-c.xyz+vec3(1e-5)),side=normalize(cross(vec3(0.,1.,0.),f)),up_=cross(f,side),o=luck.xyz*2.-1.;
  // Waves run along the ribbon: here they come close together, and there they spread.
  float swell=.86+.34*sin(time*.55+phase*19.)+.20*sin(time*1.3-phase*43.),a=time*.35+luck.z*6.283;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*o.xy*sqrt(abs(o.z)*.7+.3);
  b.at=c.xyz+(side*q.x+up_*q.y*.75)*c.w*swell+f*o.z*c.w*.7;b.at+=c.w*.30*vec3(sin(b.at.z*.11+time*.5),.5*sin(b.at.x*.13+time*.43),sin(b.at.x*.09-time*.47));
  b.at.y=max(b.at.y,max(land(b.at.xz),0.)+.7+.9*luck.x);vec3 e=b.at-eye;float r=max(.2,length(e));b.at+=e/r*3.2*exp(-r*r/10.);          // they fly around whoever stands in their way
  float bank=.5*sin(time*.9+luck.x*20.)+.25*sin(time*2.3+luck.y*31.);face(b,f+side*.22*sin(time*1.1+luck.z*17.),vec3(0.,1.,0.)+side*bank);
  float beats=smoothstep(-.25,.35,sin(time*(.7+.5*luck.y)+luck.x*40.));b.beat=mix(.12,sin(time*(12.+4.*luck.z)+luck.x*50.),beats*.9);b.size=(.56+.26*luck.y)*mix(1.,1.6,smoothstep(60.,170.,r));b.glow=fed;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float a=(.16+.85*b.beat)*(1.+.45*abs(p.x));turned(p,n,hip,vec3(0.,0.,1.),limb<1.5?-a:a);}`
export const left = ([x, y, z]) => [-x, y, z]          // the same point on the other side
const S = [.05, .01, .13], H = [.036, 0, -.11], M = [.33, .01, .17], E = [.68, 0, -.19], wing = [[S, M, H], [M, E, H]], other = wing.map(t => t.map(left))
// Two bodies: ten strokes of a pen for whoever is near, and only the wings for the rest.
export const slipBodies = () => [
  bodyOf([
    { shape: [[[0, 0, .36], S, left(S)], [left(S), S, [0, .015, -.16]], [H, [.12, 0, -.46], [0, .01, -.16]], [left(H), [0, .01, -.16], [-.12, 0, -.46]]], tint: 'wine', shade: 'ink', fade: 'ink', tone: 'black', glow: [0, .9], lit: true },
    { shape: wing, limb: 2, hip: S, tint: 'ink', shade: 'ink', fade: 'petal', tone: 'black', glow: [0, .25], lit: true }, { shape: other, limb: 1, hip: left(S), tint: 'ink', shade: 'ink', fade: 'petal', tone: 'black', glow: [0, .25], lit: true },
  ]),
  bodyOf([{ shape: [[[0, 0, .34], E, H]], limb: 2, hip: S, dye: 0 }, { shape: [[[0, 0, .34], left(H), left(E)]], limb: 1, hip: left(S), dye: 0 }]),
]
// #endregion

// ---------------------------------------------------------------- whom they eat

// #region midges
// Midges dance in tall clouds over the water, a few by day and all of them at dusk. Whatever flies through a cloud pushes them aside, and some are missing afterwards. New ones rise from the water.
// clouds_: x, z, how wide, how high. flows_: which way the flock comes through there (x, z), how high, and how many of it are there now, from 0 to 1. eaten_: how many are missing. floor_: how high the ground below it lies.
// much_: how many of them dance at this hour, how many clouds stand over the fen, and how many small ones there are besides. A small one has so many midges as SMALL says, and where it stands may change: it goes where there is something to eat.
export const SMALL = .55
export const DANCE = `
uniform vec4 clouds_[8],flows_[8];uniform float eaten_[8],floor_[8];uniform vec3 much_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float n=much_.y,w=luck.w*(n+much_.z*${SMALL})*.99999,v=max(0.,(w-n)/${SMALL});int k=w<n?int(w):int(n+v);vec4 c=clouds_[k],f=flows_[k];float own=w<n?fract(w):fract(v),q=fract(own*7.+luck.x);if(c.z<=0.){b.show=0.;return b;}
  // Everybody goes up and down in it at a pace of his own, and around its middle. The cloud leans, and has a waist that wanders.
  float h=.5+.5*sin(time*(.21+.33*luck.x)+luck.z*60.),a=time*(.7+1.7*luck.x)*(luck.y<.5?-1.:1.)+luck.z*40.,r=c.z*(.10+1.05*luck.y)*(.62+.38*sin(h*7.+time*.45+c.x));
  vec3 at=vec3(c.x+r*cos(a)+.55*sin(time*.31+h*2.4+c.y)*h*1.6,floor_[k]+.55+h*c.w,c.y+r*sin(a)+.55*cos(time*.27+h*2.1+c.x)*h*1.6)+.09*vec3(sin(time*6.1+luck.x*90.),1.6*cos(time*7.3+luck.y*70.),sin(time*5.7+luck.z*80.));
  vec3 d=vec3(f.x,0.,f.y),o=at-vec3(c.x,f.z,c.y),ax=o-d*dot(o,d);float l=max(.06,length(ax)),push=f.w*exp(-l*.42);at+=ax/l*push*2.7+d*push*(1.6+1.4*sin(luck.z*40.))+vec3(0.,push*.9*sin(luck.x*30.),0.);
  vec3 e=at-eye;float near=max(.1,length(e));at+=e/near*.9*exp(-near*1.4);at.y=max(at.y,floor_[k]+.12);
  b.at=at;face(b,eye-at,vec3(0.,1.,0.));b.size=max(.026,distance(at,eye)*perPixel*1.3);b.glow=1.;b.show=step(q,much_.x)*step(fract(luck.z*13.+luck.y),1.-.6*eaten_[k]);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}
#define WORN(d) step(.62,fract(luck.x*17.))`
// Most of them are dark, as seen against the sky, and some of them catch the light, as seen against the reeds.
export const midgeBodies = () => [bodyOf([{ shape: [[[-.8, -.5, 0], [.8, -.5, 0], [0, .9, 0]]], dye: 0 }], [{ tint: 'ink', shade: 'ink', tone: 'black' }, { tint: 'light', fade: 'light', shade: 'sun', tone: 'white', glow: .6 }])]
// How many midges are out? The same for everybody who asks: a few by day, all at dusk, and in the dark fewer again.
export const dances = hour => .22 + .78 * soft(15.8, 17.9, hour) * soft(22.5, 20.6, hour) + .3 * soft(4.4, 5.4, hour) * soft(8, 6.6, hour)
// #endregion
