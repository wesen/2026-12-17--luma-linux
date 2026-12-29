// The herd of the moor. When it rests, nobody sees a herd, only a drift of feather grass: every back is a tuft of it. Now and then a small head comes up between the blades, looks around, and sinks again.
// Whoever walks into the grass finds out. It gets up, all around him, on three thin legs each, looks at him, and makes room. Whoever then stands still for a while is taken for a stone, and the grass lies down again beside his feet.
// Where the herd goes is a function of the time, as with the giants. What it thinks of a visitor is its own affair, and forgotten when he has gone.
import { random } from './core.js'
import { orb, tube, turned } from './shapes.js'
import { loop, pace } from './stride.js'
import { bodyOf } from './throng.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { fitted } from './rounds.js'

// #region ways
// Their round over the Quiet Floor, in the measures of the district [u, v]. They go in a long file, two or three side by side, through a lane between the rows of dead machines. First past the mast, close beside the way of ours, and then away from the post with the dead lamp, so that whoever stands there sees a row of lights that goes away. Two places where they lie down, and two where they only stand and eat. Shares of the way, and seconds.
export const GRASSWAY = { region: 'moor', way: [[24, -1], [15, 7], [6, 15.5], [-8, 19], [-22, 15], [-36, 12], [-41, 0], [-36, -10], [-22, -10.5], [-5, -10.5], [12, -11], [20, -6]], speed: .72, rests: [[.12, 105, true], [.5, 16, false], [.79, 100, true], [.95, 14, false]] }
// How far is a point [u, v] of the district from their lane? LANE: so many meters to each side of its middle nobody else stands.
export const LANE = 3.1
let trodden = null
export function fromLane(u, v) { if (!trodden) { const way = loop(GRASSWAY.way, { soft: 8 }), n = Math.ceil(way.long), spot = { x: 0, z: 0 }; trodden = Array.from({ length: n }, (_, i) => { way.at(way.long * i / n, spot); return [spot.x, spot.z] }) } let least = 1e9; for (const [a, b] of trodden) least = Math.min(least, (a - u) ** 2 + (b - v) ** 2); return Math.sqrt(least) }
// #endregion

const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), short = a => Math.atan2(Math.sin(a), Math.cos(a)), steps = (v, goal, most) => v + hold(goal - v, -most, most)

// #region evening
// The herd has a clock of its own. By day it goes with the time of the world. When it gets dark, they walk on to the next place where they rest, lie down there, and their clock stands still until the morning.
// step(t, hour) is told the time and the hour for every picture, and of(t) says what their clock shows. night: the evening in which they are, or the last one: { n, nap, since, until }. nap: at which of their places, since: when they had lain down there, until: when they got up again, or null.
// Whoever has just come, or lets the time jump, finds everything as if this hour had been there since the beginning. So two visitors see the same.
export const SLEEPS = { from: 17.2, until: 6.2 }
export class Evening {
  constructor(round, naps) { Object.assign(this, { round, naps, lag: 0, stop: null, night: null, last: null }) }
  // Where does the clock stop, if it shows q now? In the middle of a rest, or later in it if they are resting already.
  rest(q) { for (let r = Math.floor(q / this.round); ; r++) for (const [nap, [a, b]] of this.naps.entries()) if (q < r * this.round + b - 8) return { nap, stop: Math.max(q, r * this.round + (a + b) / 2) } }
  step(t, hour) {
    const dark = hour >= SLEEPS.from || hour < SLEEPS.until, jump = this.last === null || t < this.last - .5 || t > this.last + 8; this.last = t; if (jump) { this.lag = 0; this.stop = null; this.night = null }
    if (dark && this.stop === null) { const { nap, stop } = this.rest(jump ? 0 : t - this.lag); this.night = { n: this.night ? this.night.n + 1 : 0, nap, since: stop + this.lag, until: null }; this.stop = stop }
    else if (!dark && this.stop !== null) { this.lag = Math.max(this.lag, t - this.stop); this.stop = null; this.night.until = t } return this.night
  }
  of(t) { return this.stop === null ? t - this.lag : Math.min(t - this.lag, this.stop) }
}
// #endregion

// #region grassbacks
// The herd as numbers. tend(now) writes one row for everybody: rowA = x, z, which way it looks, how far it stands up. rowB = the phase of its steps, how large they are, which way the head is turned, and how high it is.
export function grassbacks(world, { many = 44, seed = 1 } = {}) {
  const height = (x, z) => world.tables.height.at(x, z), place = world.places.find(p => p.key === GRASSWAY.region)
  // Where somebody has exchanged two regions, a part of their way could lie in the sea. Such a point moves towards the middle of the moor until it is dry there.
  const dry = ([u, v]) => { for (let k = 1; k > .05; k -= .06) { const [x, z] = place.place(u * k, v * k); if (height(x, z) > .5 && world.region(x, z) === place.key) return [x, z] } return [...place.middle] }
  // On an island of another shape the moor has another form, too. They walk next to each other, so there has to be dry ground nine meters to all sides.
  const narrow = (x, z) => { let bad = world.region(x, z) === place.key ? 0 : .4; for (const [r, m] of [[0, 1], [5, 5], [9.4, 9]]) for (let k = 0; k < m; k++) { const a = x + r * Math.sin(TAU * k / m), b = z + r * Math.cos(TAU * k / m); if (height(a, b) < .4) bad += r ? .12 : .6; else if (r === 5 && Math.abs(height(a, b) - height(x, z)) > 4) bad += .1 } return bad }
  const planned = GRASSWAY.way.map(dry), way = loop(world.chart ? fitted(planned, narrow) : planned, { soft: 8 }), when = pace(way.long, { speed: GRASSWAY.speed, rests: GRASSWAY.rests.map(([s, wait]) => [s * way.long, wait]), slow: 5 }), rng = random('grassbacks' + seed)
  // When do they rest, and at which of these times do they lie down?
  const naps = []; for (let t = 0, from = null; t <= when.round + 1; t += .25) { const still = when.still(t % when.round) > .999; if (still && from === null) from = t; if (!still && from !== null) { const s = ((when.gone((from + .5) % when.round) / way.long) % 1 + 1) % 1, r = GRASSWAY.rests.find(([q]) => Math.abs(q - s) < .02 || Math.abs(q - s) > .98); if (r?.[2]) naps.push([from, t]); from = null } }
  // Everybody has a place in the herd: a long file, so nobody stands on somebody else.
  const herd = Array.from({ length: many }, (_, i) => { const a = i * 2.39996 + rng(-.3, .3), r = Math.sqrt((i + .6) / many), calf = i % 15 === 7; return { side: 2.2 * r * Math.sin(a) + rng(-.3, .3), ahead: 22 * (2 * (i + .5) / many - 1) + rng(-.5, .5), late: rng(0, 2.4) + 1.6 * r, yaw: rng(-1.3, 1.3), size: calf ? rng(.48, .56) : rng(.86, 1.16), luck: rng(), own: rng(TAU), up: 0, fear: 0, dx: 0, dz: 0, phase: rng(), step: 0, look: 0, neck: 0, x: 0, z: 0, turn: 0, since: 1e6 } })
  const here = { x: 0, y: 0, z: 0, turn: 0 }, spot = { x: 0, z: 0, turn: 0, up: 0, still: 0 }, rowA = new Float32Array(4 * many), rowB = new Float32Array(4 * many), bell = 11
  // Where would this one be at the time t, if nobody came by?
  function where(m, t, out = spot) {
    const own = t - m.late, still = when.still(own); way.at(when.gone(own) + m.ahead + way.long, here); const c = Math.cos(here.turn), s = Math.sin(here.turn), wide = 1 + .12 * still; out.x = here.x + wide * m.side * c; out.z = here.z - wide * m.side * s; out.turn = here.turn + m.yaw * still; out.still = still
    let up = 1; const q = ((t % when.round) + when.round) % when.round; for (const [a, b] of naps) up = Math.min(up, 1 - soft(a + 2 + 7 * m.luck, a + 4.5 + 7 * m.luck, q) * soft(b - 1.5 - 4 * m.luck, b - 4 - 4 * m.luck, q)); out.up = up; return out
  }
  // middle(t): where most of them are at the time t of the world. middleAt(q): the same for a time of their own clock.
  const evening = new Evening(when.round, naps), middleAt = q => { way.at(when.gone(q), here); return [here.x, height(here.x, here.z), here.z] }, middle = t => middleAt(evening.of(t))
  let last = null, seen = null, moved = 1e6, begun = 1e6          // the time of the last picture, where the visitor was, how long he has not moved, and since when they are afraid
  // hunter: what they can notice of whoever hunts them (stalker.js). lost: those who lie dead, by their numbers, { at, turn, lift, sunk }: how high somebody carries them, and how far they have sunk into the ground, from 0 to 1.
  function tend({ t, gone = 1e6, guest = null, hunter = null, lost = null }) {
    const dt = last === null ? 0 : t - last, fresh = last === null || dt < 0 || dt > 1; last = t; if (fresh) { moved = 1e6; begun = 1e6; for (const m of herd) { where(m, evening.of(t)); Object.assign(m, { x: spot.x, z: spot.z, turn: spot.turn, up: spot.up, fear: 0, dx: 0, dz: 0, step: 0, look: 0 }) } }
    // Does he walk? A camera that trembles does not count.
    let gx = 1e6, gz = 1e6, close = 1e9; if (guest) { [gx, , gz] = guest; if (!seen || Math.hypot(gx - seen[0], gz - seen[1]) > .25) { seen = [gx, gz]; moved = 0 } else moved += Math.max(0, dt); for (const m of herd) close = Math.min(close, Math.hypot(m.x - gx, m.z - gz)) }
    const scared = close < 8.5 && moved < 1.5; if (scared && begun > 14) begun = 0; else begun += Math.max(0, dt); const front = begun < 14 ? 5 + 9 * begun : 0          // the fright runs through the herd at nine meters in a second
    const tone = gone < 9 ? soft(.4, 1.4, gone) * soft(9, 6.5, gone) : 0
    const leapt = hunter?.leapt ?? null, own = evening.of(t)
    herd.forEach((m, i) => {
      const dead = lost?.get(i); if (dead) { Object.assign(m, { x: dead.at[0], z: dead.at[1], turn: dead.turn, up: 0, fear: 0, dx: 0, dz: 0, step: 0, neck: 0, alert: 0 }); rowA.set([m.x, m.z, m.turn, -1 - dead.sunk], 4 * i); rowB.set([dead.lift ?? 0, 0, .5, 0], 4 * i); return }
      // Somebody has leapt at them. The fright runs away from that place, faster than he can run, and only the one whom he gets does not notice it.
      const seized = hunter?.won && hunter.who === i, ax = leapt === null ? 0 : m.x - hunter.from[0], az = leapt === null ? 1e6 : m.z - hunter.from[1], al = Math.hypot(ax, az) || 1, flees = leapt !== null && !seized && al < 2 + 15 * leapt
      const at = where(m, own), far = Math.hypot(m.x - gx, m.z - gz), told = far < front && moved < 6 || flees && leapt < 6; m.fear = fresh ? 0 : told ? towards(m.fear, 1, dt, 5) : towards(m.fear, 0, dt, moved > 8 ? .22 : .12)
      // Room for whoever walks here: a circle of three meters around him, wider for those who are afraid. They go aside and come back slowly.
      const room = 1.5 + 4.2 * m.fear, tx = at.x + m.dx, tz = at.z + m.dz, ex = tx - gx, ez = tz - gz, e = Math.hypot(ex, ez) || 1e-3, push = moved < 9 || m.up > .6 ? Math.max(0, room - e) : 0, qx = hunter ? tx - hunter.x : 1e6, qz = hunter ? tz - hunter.z : 1e6, ql = Math.hypot(qx, qz) || 1e-3, shuns = hunter && !seized ? Math.max(0, 9 * hunter.seen - ql) : 0, away = flees && leapt < 7 ? Math.max(0, 13 + 5 * m.luck - al) : 0, aside = .5 * Math.sin(5 * m.own), want = away > 0 ? [m.dx + (ax + aside * az) / al * away, m.dz + (az - aside * ax) / al * away] : push > 0 ? [m.dx + ex / e * push, m.dz + ez / e * push] : shuns > 0 ? [m.dx + qx / ql * shuns, m.dz + qz / ql * shuns] : flees && leapt < 17 ? [m.dx, m.dz] : [0, 0], go = (away > 0 ? 6.4 : push > 0 || shuns > 0 ? 2.6 : moved > 4 ? .9 : .35) * Math.max(0, dt) * soft(away > 0 ? .1 : .35, .9, m.up)
      const ox = want[0] - m.dx, oz = want[1] - m.dz, ol = Math.hypot(ox, oz) || 1; m.dx += ox / ol * Math.min(go, ol); m.dz += oz / ol * Math.min(go, ol)
      const nx = at.x + m.dx, nz = at.z + m.dz, vx = dt > 0 ? (nx - m.x) / dt : 0, vz = dt > 0 ? (nz - m.z) / dt : 0, v = fresh ? 0 : Math.hypot(vx, vz); m.x = nx; m.z = nz
      m.up = fresh ? at.up : steps(m.up, Math.max(at.up, m.fear > .25 || flees ? 1 : 0), (flees ? 3.2 : m.fear > .25 ? 1.7 : .55) * Math.max(0, dt)); m.step = fresh ? 0 : towards(m.step, soft(.06, .7, v), dt, 7); m.phase = (m.phase + v * Math.max(0, dt) / (1.05 * m.size)) % 1
      const course = v > .25 ? Math.atan2(vx, vz) : at.turn; m.turn = fresh ? at.turn : m.turn + short(course - m.turn) * (1 - Math.exp(-(v > .25 ? 3.2 : .9) * Math.max(0, dt)))
      // Something moves in the grass. Whoever is nearest lifts his head first, and when it lies still for a while, they forget it again, one after the other.
      const stirs = hunter && leapt === null ? hunter.stirs * soft(25 - 7 * m.luck, 13.5 - 5 * m.luck, Math.hypot(m.x - hunter.x, m.z - hunter.z)) : 0; m.alert = fresh || seized ? 0 : towards(m.alert ?? 0, stirs, Math.max(0, dt), stirs > (m.alert ?? 0) ? .8 + 2.2 * m.luck : .24)
      // The head: down in the grass, up to look around, and all of them up when the tone begins.
      const sentry = soft(lerp(.96, .90, m.up), lerp(.995, .97, m.up), Math.sin(.16 * t + m.own) * .5 + .5), curious = far < 20 ? soft(20, 11, far) * soft(.2, .8, Math.sin(.7 * t + 3 * m.own)) : 0, high = Math.max(tone, m.fear, .9 * sentry, m.alert > .2 ? soft(.2, .6, m.alert) : 0, curious, .75 * soft(.1, .6, m.step) * soft(.45, .75, .5 + .5 * Math.sin(.33 * t + 2.1 * m.own)));          // while they walk, most of them keep their heads down and eat
      m.neck = fresh ? high : towards(m.neck, high, dt, 3.2)
      const to = m.alert > .2 || flees && leapt > 4 ? Math.atan2(hunter ? hunter.x - m.x : 0, hunter ? hunter.z - m.z : 1) : tone > .3 && m.fear < .3 ? Math.atan2(-m.x, -m.z) : guest && far < 26 ? Math.atan2(gx - m.x, gz - m.z) : m.turn + .7 * Math.sin(.3 * t + m.own); m.look = towards(m.look, hold(short(to - m.turn), -2.1, 2.1) * soft(.1, .6, m.neck), Math.max(0, dt), 4)
      rowA.set([m.x, m.z, m.turn, m.up], 4 * i); rowB.set([m.phase, m.step, m.look, m.neck], 4 * i)
    })
    return { rowA, rowB, close }
  }
  return { herd, where, middle, middleAt, evening, tend, rowA, rowB, round: when.round, naps, way, bell, luck: Float32Array.from(herd.flatMap((m, i) => [m.luck, m.own / TAU, m.size, i === bell ? 1 : 0])) }
}
// #endregion

// #region pasture
// What they take from the moor. Their whole round is played through once, second by second, and every spot remembers when the first of them came by, and how much they have bitten off until the last one had left. Where they only walk by, half of the grass is gone, and where they stand and graze, nearly all of it.
// The plants read it (planted.js, grown.grazed), and so could anybody else: at(x, z, t) says how much is missing at a spot, from 0 to 1.
export function pastureOf(world, { many, seed, n = 160, side = 176 } = {}) {
  const herd = grassbacks(world, { many, seed }), { round } = herd, place = world.places.find(p => p.key === GRASSWAY.region), from = [place.middle[0] - side / 2, place.middle[1] - side / 2], cell = side / n, came = new Float32Array(n * n).fill(-1e6), last = new Float32Array(n * n).fill(-1e6), gone = new Float32Array(n * n), spot = { x: 0, z: 0, turn: 0, up: 0, still: 0 }
  for (let t = 0; t < round + 60; t++) for (const m of herd.herd) {
    herd.where(m, t, spot); if (spot.up < .6) continue; const r = 1.25 * m.size, x = (spot.x + .8 * m.size * Math.sin(spot.turn) - from[0]) / cell, z = (spot.z + .8 * m.size * Math.cos(spot.turn) - from[1]) / cell          // the mouth is ahead of the body, and whoever lies does not eat
    for (let j = Math.max(0, Math.floor(z - r / cell)); j <= Math.min(n - 1, Math.floor(z + r / cell)); j++) for (let i = Math.max(0, Math.floor(x - r / cell)); i <= Math.min(n - 1, Math.floor(x + r / cell)); i++) {
      const d = Math.hypot(i + .5 - x, j + .5 - z) * cell / r; if (d > 1) continue; const k = j * n + i; if (t - last[k] > 60) { came[k] = t; gone[k] = 0 } last[k] = t; gone[k] = Math.min(.9, gone[k] + .055 * (1 - .5 * d * d))
    }
  }
  const map = new Float32Array(2 * n * n); for (let k = 0; k < n * n; k++) { map[2 * k] = came[k] < 0 ? 0 : came[k] % round; map[2 * k + 1] = gone[k] }
  // ago: so many seconds behind the time of the world does their clock go (Evening). While they sleep, no grass grows.
  return { map, n, from, side, round, ago: { value: 0 }, at(x, z, t) { const i = Math.floor((x - from[0]) / cell), j = Math.floor((z - from[1]) / cell); if (i < 0 || j < 0 || i >= n || j >= n) return 0; const k = 2 * (j * n + i), q = (((t - map[k]) % round) + round) % round; return map[k + 1] * soft(0, 24, q) * soft(450, 70, q) } }
}
// #endregion

// ---------------------------------------------------------------- one of them

// #region grassback
// A leg and a neck are tubes that stand on end, one meter long. Where they bend, the program decides.
export const straw = (r0, r1, sides, rings) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(rings)
// A tuft of feather grass: every blade is three triangles, and bends outwards.
export const tuft = (n, seed) => { const rng = random('tuft' + seed), out = []; for (let i = 0; i < n; i++) { const a = i * 2.39996 + rng(-.4, .4), r = Math.sqrt((i + .5) / n), long = rng(.9, 1.4) * (1 - .2 * r), lean = .14 + .86 * r * r, w = rng(.022, .042), s = Math.sin(a), c = Math.cos(a), x = .34 * r * s, z = .52 * r * c, at = (u, k) => [x + s * lean * long * u ** 1.6 + c * w * k, .16 + long * (u - .22 * u * u * r), z + c * lean * long * u ** 1.6 - s * w * k]; const A = at(0, -.6), B = at(0, .6), C = at(.55, -1.25), D = at(.55, 1.25), E = at(1, 0); out.push([A, B, D], [A, D, C], [C, D, E]) } return { triangles: out, along: ([, y]) => hold((y - .16) / 1.2) } }
export const grassbackBodies = () => [[12, 7, 5, 6, 46], [7, 4, 3, 4, 15], [5, 3, 3, 2, 7]].map(([sides, rings, around, long, blades]) => bodyOf([
  { shape: turned([[0, -.30], [.30, -.25], [.50, -.03], [.47, .13], [.28, .24], [0, .27]]).sides(sides).steps(rings), size: [1, 1, 1.4], limb: 9, marks: 'skin', tint: 'slate', shade: 'ink', fade: 'stone', tone: 'strokes' },
  { shape: tuft(blades, 1), limb: 6, marks: 'plain', tint: 'straw', shade: 'stain', fade: 'foam', tone: 'white' },
  ...[[.24, -.12, .34], [-.24, -.12, .34], [0, -.12, -.42]].map((hip, i) => ({ shape: straw(.075, .036, around, long), limb: 1 + i, hip, dye: 2, marks: 'bark', tint: 'slate', shade: 'ink', fade: 'stain', tone: 'black' })),
  { shape: straw(.092, .055, around, long), limb: 4, hip: [0, .04, .56], dye: 3, marks: 'skin', tint: 'slate', shade: 'ink', fade: 'stone', tone: 'strokes' },
  { shape: orb({ size: .2, detail: sides > 8 ? 1 : 0 }), size: [.78, .8, 1.75], at: [0, 0, .1], limb: 5, dye: 3, marks: 'skin', tint: 'slate', shade: 'ink', fade: 'stone', tone: 'strokes' },
  { shape: { triangles: [-1, 1].flatMap(s => [[[.03 * s, .05, .0], [.09 * s, .06, -.04], [.16 * s, .34, -.20]], [[.09 * s, .06, -.04], [.05 * s, .04, -.09], [.16 * s, .34, -.20]]]), along: ([, y]) => hold(y / .34) }, limb: 5, dye: 1, tint: 'straw' },
  { shape: turned([[.02, .10], [.05, .07], [.065, 0], [.10, -.05], [0, -.045]]).sides(sides > 8 ? 8 : 4).steps(sides > 8 ? 5 : 2), limb: 7, dye: 4, tint: 'sun', shade: 'stain', fade: 'light', marks: 'plain', tone: 'black', glow: .15 },
].map(p => ({ ...p })), PAINTS))
// Which paint has which number: skin, grass, legs, neck and head, bell.
const PAINTS = [{ tint: 'slate', shade: 'ink', fade: 'stone', marks: 'skin', tone: 'strokes' }, { tint: 'straw', shade: 'stain', fade: 'foam', marks: 'plain', tone: 'white' }, { tint: 'slate', shade: 'ink', fade: 'stain', marks: 'bark', tone: 'black' }, { tint: 'slate', shade: 'ink', fade: 'stone', marks: 'skin', tone: 'strokes' }, { tint: 'sun', shade: 'stain', fade: 'light', marks: 'plain', tone: 'black', glow: .15 }]
export const GRASSBACKS = `
const float LEG=2.05;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float up_=max(rowA.w,0.),dead=clamp(-rowA.w,0.,1.),sunk=max(0.,-rowA.w-1.);b.size=luck.z;b.show=1.-step(.999,sunk);float lie=.02,tall=1.72,bob=.035*sin(rowB.x*12.566)*rowB.y;
  vec2 f=vec2(sin(rowA.z),cos(rowA.z));float g=land(rowA.xy),slope=(land(rowA.xy+f*.8)-land(rowA.xy-f*.8))/1.6;b.at=vec3(rowA.x,g+b.size*(mix(lie,tall,up_)+bob+.012*sin(time*1.4+luck.y*20.)*(1.-dead)+dead*(.12-.85*sunk+rowB.x)),rowA.y);
  face(b,vec3(f.x,slope*mix(1.,.45,up_),f.y),mix(vec3(0.,1.,0.),vec3(f.y,.18,-f.x),dead));b.pose=up_;return b;          // whoever is dead lies on his side
}
vec3 headAt(Body b,out vec3 looks){float a=rowB.z,high=rowB.w;vec3 ahead_=vec3(sin(a),0.,cos(a)),low_=mix(vec3(0.,-.12,.95),vec3(0.,-1.28*b.pose-.1,1.10),b.pose),top_=vec3(0.,1.02,.42)+ahead_*.42;looks=normalize(mix(vec3(0.,-.75,.66),ahead_+vec3(0.,-.10,0.),smoothstep(.25,.8,high)));return mix(low_,top_,smoothstep(0.,1.,high));}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<3.5){
    // Three legs, one after the other. While a foot stands it goes back as fast as the body goes on, so it stays where it is.
    float q=fract(rowB.x+(limb-1.)/3.),s=q<.66?.5-q/.66:-.5+smoothstep(0.,1.,(q-.66)/.34),lift=q<.66?0.:sin(3.1416*(q-.66)/.34);vec3 foot=vec3(hip.x*1.75,0.,hip.z*1.12+s*.69*rowB.y),w=b.at+b.size*(b.x*foot.x+b.z*foot.z);foot.y=(land(w.xz)-b.at.y)/b.size+.02+.26*lift*rowB.y;
    foot=mix(hip+vec3(0.,-.32,.05),foot,smoothstep(.12,.55,b.pose));vec3 d=foot-hip;float far=length(d),out_=sqrt(max(0.,LEG*LEG*.25-far*far*.25));vec3 knee=hip+d*.5+normalize(vec3(sign(hip.x)*.35,.15,hip.z>0.?-1.:1.))*out_*.62*b.pose;along_(p,n,hip,knee,foot,smoothstep(.02,.3,b.pose)*(1.+.5*exp(-60.*(p.y-1.)*(p.y-1.))));
  }else if(limb<5.5){
    vec3 looks,h=headAt(b,looks);float thick=mix(.55,1.,smoothstep(0.,.35,max(b.pose,rowB.w)));
    if(limb<4.5)along_(p,n,hip,mix(hip,h,.5)+vec3(0.,.10,-.16)*rowB.w+vec3(0.,.22,.12)*(1.-rowB.w),h,thick);
    else{vec3 z_=looks,x_=normalize(cross(vec3(0.,1.,0.),z_)),y_=cross(z_,x_);p=h+(x_*p.x+y_*p.y+z_*p.z)*thick;n=x_*n.x+y_*n.y+z_*n.z;}
  }else if(limb>8.5){p.y*=mix(.62,1.,smoothstep(.1,.7,b.pose));p.xz*=mix(.9,1.,b.pose);
  }else if(limb<6.5){
    // Its grass bends with the wind, and it is wider while it lies: then nobody sees that there is somebody below it.
    float h=max(0.,p.y-.16);p.xz*=mix(1.45,1.,b.pose);p.y=.16+h*mix(.94,1.,b.pose)-(1.-b.pose)*.16;float gust=.30+.22*sin(time*1.5+b.at.x*.22+b.at.z*.17)+.10*sin(time*3.7+luck.x*30.+p.x*4.);vec3 blow=vec3(b.x.x,0.,b.z.x);p+=blow*gust*h*h*.55;p.y-=gust*h*h*.12;
  }else{
    if(luck.w<.5){p=vec3(0.,-.1,0.);return;}vec3 looks,h=headAt(b,looks),m=mix(hip,h,.62);float a=.3*sin(time*3.1)*(.2+rowB.y);p=m+vec3(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a)-.13,p.z+.03);
  }
}`
// #endregion
