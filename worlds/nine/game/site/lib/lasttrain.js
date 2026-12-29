// The last train, as it stands at the halt: one car, black, with nine yellow windows, and its light lies on the platform.
//   lasttrain(world)     the car with everything that it does, at its place in the valley (world-scene.js)
//   railcar()            only the car. It stands along x on rails at height 0, and its front side looks to +z
// It is there when one arrives. Forty seconds later it leaves, and takes the only light along. Whoever goes far enough and comes back finds it there again, and then it waits: with it one gets to another night (wander.js).
// By lantern all seats are free. Without one somebody rises in every window, one after the other. world.now.train = { here, x, … }: is it there?
import { aloft, live, part } from './core.js'
import { here } from './heap.js'
import { cast } from './cast.js'
import { Joinery, hold, soft } from './joinery.js'
import { letter } from './lettering.js'
import { stands, visitor } from './wake.js'
import { FIELD, field } from './footways.js'
import { clockOf } from './giants.js'
import * as voices from './voices.js'
import { PLATFORM } from './regions/landing.js'

// #region car
const LONG = 7.7, WIDE = 1.34, UP = .23, SILL = 1.96, TOP = 2.74, EAVE = 3.04, OUT = [-6.86, 5.90], PITCH = 1.19, PANE = .96, FIRST = -5.24
// Everything through which light comes, along the side of the car: a door, nine windows, a door.
const PANES = [[OUT[0] + .2, OUT[0] + .76], ...Array.from({ length: 9 }, (_, i) => [FIRST + PITCH * i, FIRST + PITCH * i + PANE]), [OUT[1] + .2, OUT[1] + .76]]
const side = h => {
  const z = WIDE, wall = (x0, x1, y0, y1, k = 'black', o = 0) => h.quad(k, [x0, y0, z + o], [x1, y0, z + o], [x1, y1, z + o], [x0, y1, z + o])
  wall(-LONG, LONG, .74, SILL); wall(-LONG, LONG, TOP, EAVE); let x = -LONG; for (const [a, b] of PANES) { wall(x, a, SILL, TOP); x = b } wall(x, LONG, SILL, TOP)
  for (const [i, [a, b]] of PANES.entries()) {
    h.quad('yellow', [a, SILL, z - .05], [b, SILL, z - .05], [b, TOP, z - .05], [a, TOP, z - .05]); if (!i || i === PANES.length - 1) continue
    // The backs of two seats, and above each of them a ring to hold on to.
    for (const u of [.24, .72]) { const c = a + u; wall(c - .17, c + .17, SILL, SILL + .15, 'black', -.045); wall(c - .008, c + .008, TOP - .15, TOP, 'black', -.045); for (let k = 0; k < 8; k++) { const [p, q] = [k, k + 1].map(n => n / 8 * 2 * Math.PI), at = (t, r) => [c + r * Math.sin(t), TOP - .205 + r * Math.cos(t), z - .045]; h.quad('black', at(p, .045), at(p, .064), at(q, .064), at(q, .045)) } }
  }
  // One thin line of white along the car, two doors, and its number.
  wall(-LONG, LONG, 1.80, 1.83, 'bone', .006); for (const d of OUT) { for (const u of [0, .96]) wall(d + u - .008, d + u + .008, .8, TOP + .1, 'gray', .006); wall(d + .12, d + .145, 1.32, 1.56, 'bone', .008) } letter(h, 'bone', '九十九', { at: [0, 1.32, z + .008], high: .46 })
}
const end = h => {
  const z = LONG, wall = (x0, x1, y0, y1, k = 'black', o = 0) => h.quad(k, [x0, y0, z + o], [x1, y0, z + o], [x1, y1, z + o], [x0, y1, z + o]), P = [[-1.12, -.48], [-.32, .32], [.48, 1.12]]
  wall(-WIDE, WIDE, .74, SILL); wall(-WIDE, WIDE, TOP - .06, EAVE); let x = -WIDE; for (const [a, b] of P) { wall(x, a, SILL, TOP - .06); h.quad('yellow', [a, SILL, z - .05], [b, SILL, z - .05], [b, TOP - .06, z - .05], [a, TOP - .06, z - .05]); x = b } wall(x, WIDE, SILL, TOP - .06)
  wall(-WIDE, WIDE, 1.80, 1.83, 'bone', .006); for (const s of [-1, 1]) wall(.36 * s - .008, .36 * s + .008, .8, TOP, 'gray', .006); h.lathe('black', [0, 3.27, z], [0, 0, 1], [[0, .20], [.22, .18]], 14); h.lathe('bone', [0, 3.27, z + .222], [0, 0, 1], [[0, .15], [.02, 0]], 14); h.box('black', [-WIDE + .1, .5, z - .2], [WIDE - .1, .8, z + .12]); for (const s of [-1, 1]) h.pipe('black', [[.62 * s, .68, z + .1], [.62 * s, .68, z + .34]], .1, 8)
}
const carWork = () => {
  const h = new Joinery(); h.at({ at: [0, UP, 0] }, h => {
    side(h); h.at({ turn: 180 }, side); h.at({ turn: 90 }, end); h.at({ turn: -90 }, end)
    // The roof is one bow, and along its edge runs a line of rain.
    const n = 8, P = (j, x) => { const a = j / n * Math.PI; return [x, EAVE + .44 * Math.sin(a) ** .9, (WIDE + .05) * Math.cos(a)] }; for (let j = 0; j < n; j++) h.face('black', [P(j, -LONG - .12), P(j, LONG + .12), P(j + 1, LONG + .12), P(j + 1, -LONG - .12)], [0, 1, Math.cos((j + .5) / n * Math.PI)]); for (const s of [-1, 1]) for (let j = 0; j < n; j++) h.face('black', [[s * (LONG + .12), EAVE, 0], P(j, s * (LONG + .12)), P(j + 1, s * (LONG + .12))], [s, 0, 0])
    for (const s of [-1, 1]) h.beam('bone', [-LONG - .12, EAVE + .02, s * (WIDE + .06)], [LONG + .12, EAVE + .02, s * (WIDE + .06)], .022); for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) h.box('black', [x - .34, EAVE + .38, -.2], [x + .34, EAVE + .58, .2], 'd')
    // Below: two frames with four wheels each, a tank, a box, and what else hangs there.
    h.box('black', [-LONG + .3, .52, -.95], [LONG - .3, .76, .95], 'u'); for (const x of [-5.1, 5.1]) { h.box('black', [x - 1.35, .3, -.72], [x + 1.35, .58, .72], 'u'); for (const w of [-.85, .85]) for (const z of [-.54, .54]) h.lathe('black', [x + w, .42, z - .06], [0, 0, 1], [[0, 0], [0, .42], [.12, .42], [.12, 0]], 14) } h.box('black', [-2.4, .16, .35], [-.6, .56, 1.02], 'u'); h.box('black', [.5, .2, -1.02], [2.6, .56, -.3], 'u'); h.pipe('black', [[-3, .4, -.8], [3, .4, -.8]], .16, 7)
  }); return h
}
let made = null; const body = () => made ??= part('train').shape(cast(carWork().made('train'), { triangles: 5200, pixels: { error: .8, speck: 2.4 } }))
export const railcar = () => part('railcar').emit(body(), here)
// #endregion

// #region light
// The light of every window lies on the platform as a flat shape, longer than the window, and it goes along when the car goes. rise: how high the platform lies above the rails.
const FALLS = { fall: { marks: 'plain', tint: 'light', shade: 'light', glow: .8 } }, lights = new Map(), light = rise => { const key = rise.toFixed(2); if (!lights.has(key)) { const h = new Joinery(); for (const [a, b] of PANES) h.quad('fall', [a, rise + .03, WIDE + .34], [a - .05, rise + .03, WIDE + 3.6], [b + .05, rise + .03, WIDE + 3.6], [b, rise + .03, WIDE + .34]); lights.set(key, h.made('light on the platform', FALLS)) } return lights.get(key) }
// Head and shoulders, flat, a hand above the sill. Nobody can say whether he looks in or out.
let head = null; const somebody = () => head ??= (() => { const h = new Joinery(), half = [[0, .56], [.055, .55], [.095, .51], [.112, .45], [.105, .38], [.075, .32], [.055, .285], [.06, .25], [.13, .22], [.21, .17], [.235, .10], [.24, 0]], P = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])]; for (let i = 0; i < P.length; i++) h.face('black', [[0, .2, 0], [...P[i], 0], [...P[(i + 1) % P.length], 0]], [0, 0, 1]); return h.made('somebody') })()
// The edge of the platform: white boards on short posts as far as the car, and one black line that nobody should step over. The light from the windows lies on them.
const edgeWork = rise => { const h = new Joinery(), a = -11.8, b = 12.6, z0 = WIDE + .16, z1 = 3.9; h.box('bone', [a, rise - .16, z0], [b, rise - .012, z1]); h.quad('black', [a, rise - .006, z0 + .42], [b, rise - .006, z0 + .42], [b, rise - .006, z0 + .36], [a, rise - .006, z0 + .36]); for (const v of [rise - .16, rise - .012]) h.beam('black', [a, v, z0], [b, v, z0], .016); for (const x of [a, b]) h.beam('black', [x, rise - .012, z0], [x, rise - .012, z1], .016); for (let z = z0 + .80; z < z1; z += .40) h.quad('black', [a, rise - .007, z + .006], [b, rise - .007, z + .006], [b, rise - .007, z - .006], [a, rise - .007, z - .006]); for (let x = a + .4; x < b; x += 2.2) h.box('black', [x - .09, -.3, z0 + .12], [x + .09, rise - .16, z0 + .3]); return h }
const edges = new Map(), edge = rise => { const key = rise.toFixed(2); if (!edges.has(key)) edges.set(key, part('edge of the platform').shape(cast(edgeWork(rise).made('edge'), { triangles: 700 }))); return edges.get(key) }
const turned = ({ at, turn = 0 }, x, z) => { const t = turn / 180 * Math.PI, s = Math.sin(t), c = Math.cos(t); return [at[0] + x * c + z * s, at[1] - x * s + z * c] }
// #endregion

// #region train
const STAYS = 40, BACK = 120, BEYOND = 118, held = (sound, fast) => sound.loud(({ t }) => Math.exp(-fast * t))
const VOICES = { joint: () => held(voices.struck({ size: .9, of: 'iron', hard: .22 }), 13).far(160), door: () => held(voices.struck({ size: 1.2, of: 'wood', hard: .25 }), 9).far(60), brake: () => held(voices.plate({ size: 1.4, of: 'iron', hard: .2 }), .8).far(90) }
export function lasttrain(world) {
  const train = world.wonders.find(w => w.key === 'train'); if (!train) return part('train'); const base = world.tables?.height?.at?.(...train.at) ?? train.y ?? 2.4, rise = PLATFORM.y - base, S = world.now.train = { here: true, back: false, x: 0, v: 0, since: 0, away: 0, joints: 0, shut: false, last: null }
  // Only as long as somebody walks here does time pass for it, and it leaves only while he is near enough to see it.
  const act = ({ self, world: session, t: own }) => {
    const t = clockOf(session, own), dt = S.last === null ? 0 : hold(t - S.last, 0, .2); if (t === S.last) return; S.last = t; const dark = world.now?.dark, at = world.now?.at; if (!dark || !at || !world.now.met) return; S.at = turned(train, S.x, 0); const far = Math.hypot(at[0] - train.at[0], at[1] - train.at[1]), says = (word, x = 0) => { const [a, b] = turned(train, S.x + x, 0); session.ear?.(self.node, word, { x: a, y: base + .6, z: b }) }
    if (S.here && !S.back) {
      S.since += dt; if (S.since > STAYS - 2.2 && !S.shut) { S.shut = true; says('door', -6.4); says('door', 6.4) } if (S.since > STAYS) { if (!S.v) says('brake', -5); S.v = Math.min(13, S.v + .5 * dt); S.x += S.v * dt; const n = Math.floor(S.x / 9.24); if (n !== S.joints) { S.joints = n; says('joint', 5); setTimeout(() => says('joint', 3.3), 150 / Math.max(1, S.v / 4)) } }
      if (S.x > (world.chart ? BEYOND : 151)) { S.here = false; S.away = 0 }
    } else if (!S.here) { S.away += dt; if (S.away > 45 && far > BACK) Object.assign(S, { here: true, back: true, x: 0, v: 0 }) }
    if (S.here && far < 24) for (let i = -3; i <= 3; i++) { const [a, b] = turned(train, S.x + 2.35 * i, 0); stands(dark, a, b, 1.62, base, base + 3.6) }
  }
  // Who sits in it: by lantern nobody. In the dark one after the other rises, from the last window to the first.
  const wakes = Array(9).fill(0); let since = null; const rises = ({ i, t }) => { const dark = world.now?.dark; if (since !== t) { const dt = since === null ? 0 : hold(t - since, 0, .2); since = t; const [x, , z] = visitor().at, lit = !dark || dark.lamp?.on || (dark.flare ?? 0) > .2 || Math.hypot(x - train.at[0], z - train.at[1]) > 60; dark && (S.dark = lit ? 0 : (S.dark ?? 0) + dt); wakes.forEach((v, k) => { wakes[k] = hold(v + (S.dark > 2.5 + .8 * (8 - k) ? dt / 1.6 : -dt / .5)) }) } return [1, Math.max(.001, soft(0, 1, wakes[i])), 1] }
  const glides = live(() => [S.here ? S.x : 0, S.here ? 0 : -60, 0]), dim = live(() => (world.now?.dark?.flare ?? 0) > .3 || !S.here ? .001 : 1), roars = part('engine').act(({ self }) => { const [a, b] = turned(train, S.x, 0); self.at.x = a; self.at.y = S.here ? base + 1 : -1e4; self.at.z = b; self.loud = S.here ? .05 + .20 * soft(0, 5, S.v) : 0; self.high = .8 + .5 * soft(0, 12, S.v) }).state({ loud: 0, high: .8 }).voice(voices.engine({ tone: 37, turns: 2.1 }).far(150).loud(live(({ self }) => self?.loud ?? 0)).higher(live(({ self }) => self?.high ?? 1)))
  let car = part('last train').emit(body(), here).emit(light(rise).size(dim), here).emit(somebody().size(live(rises)), aloft(Array.from({ length: 9 }, (_, i) => [FIRST + PITCH * i + PANE / 2 + .1 * ((i * 7) % 3 - 1), UP + SILL, WIDE - .042])))
  let all = part('halt').state({}); for (const [word, make] of Object.entries(VOICES)) all = all.voice(word, make()); const [x, z] = train.at, put = aloft([[x, base, z, train.turn ?? 0]]); all = part('halt and train').emit(all.act(act), here).emit(roars, here).emit(edge(rise), put)
  if (world.chart) all = all.emit(field(), aloft(Array.from({ length: 9 }, (_, i) => { const [a, b] = turned(train, -27 + FIELD * i, 0); return [a, base, b, train.turn ?? 0] })))          // on the first night the railway is there already (footways.js)
  return all.emit(part('on rails').emit(car.follow(glides), here), put)
}
// #endregion
