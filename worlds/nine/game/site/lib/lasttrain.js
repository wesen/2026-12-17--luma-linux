// The last train, as it stands at the halt: one car, black, with nine yellow windows, and its light lies on the platform.
//   lasttrain(world)     the car with everything that it does, at its place in the valley (world-scene.js)
//   railcar()            only the car. It stands along x on rails at height 0, and its front side looks to +z
// It is there when one arrives, and nobody sits in it. Forty seconds later it leaves, and takes the only light along. Whoever goes far enough and comes back finds it there again. Then somebody sits in every window (carriage.js) but one, and it waits. Whoever stands in the light of that window gets on (ride.js).
// world.now.train = { here, back, x, y, … }: is it there, for the second time, and how far has it gone? For photographs, world.now.last brings it back at once.
import { aloft, live, part } from './core.js'
import { MANY, ridersIn, roomOf, thingsOf } from './carriage.js'
import { fromOtherNights } from './earlier.js'
import { himself, plainOf, whoStayed } from './farewell.js'
import { here } from './heap.js'
import { cast } from './cast.js'
import { Joinery, hold, soft } from './joinery.js'
import { letter } from './lettering.js'
import { inThePane } from './pane.js'
import { boards, carOf, JOINT } from './ride.js'
import { keeper } from './tenants.js'
import { stands } from './wake.js'
import { FIELD, field, SPAN, span } from './footways.js'
import { clockOf } from './giants.js'
import { source } from './sound.js'
import * as voices from './voices.js'
import { PLATFORM } from './regions/landing.js'

// #region car
const LONG = 7.7, WIDE = 1.34, UP = .23, SILL = 1.96, TOP = 2.74, EAVE = 3.04, OUT = [-6.86, 5.90], PITCH = 1.19, PANE = .96, FIRST = -5.24
// Everything through which light comes, along the side of the car: a door, nine windows, a door.
const PANES = [[OUT[0] + .2, OUT[0] + .76], ...Array.from({ length: 9 }, (_, i) => [FIRST + PITCH * i, FIRST + PITCH * i + PANE]), [OUT[1] + .2, OUT[1] + .76]]
const side = h => {
  const z = WIDE, wall = (x0, x1, y0, y1, k = 'black', o = 0) => h.quad(k, [x0, y0, z + o], [x1, y0, z + o], [x1, y1, z + o], [x0, y1, z + o])
  wall(-LONG, LONG, .74, SILL); wall(-LONG, LONG, TOP, EAVE + .085); let x = -LONG; for (const [a, b] of PANES) { wall(x, a, SILL, TOP); x = b } wall(x, LONG, SILL, TOP)
  // Only the doors have panes. Through the windows one sees what is in there.
  for (const [a, b] of [PANES[0], PANES.at(-1)]) h.quad('yellow', [a, SILL, z - .05], [b, SILL, z - .05], [b, TOP, z - .05], [a, TOP, z - .05])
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
    for (const s of [-1, 1]) { const z = s * (WIDE + .06), l = LONG + .12; h.beam('black', [-l, EAVE + .02, z], [l, EAVE + .02, z], .024); h.face('bone', [[-l, EAVE + .009, z + .013 * s], [l, EAVE + .009, z + .013 * s], [l, EAVE + .031, z + .013 * s], [-l, EAVE + .031, z + .013 * s]], [0, 0, s]) } for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) h.box('black', [x - .34, EAVE + .38, -.2], [x + .34, EAVE + .58, .2], 'd')
    // Below: two frames with four wheels each, a tank, a box, and what else hangs there.
    h.box('black', [-LONG + .3, .52, -.95], [LONG - .3, .76, .95], 'u'); for (const x of [-5.1, 5.1]) { h.box('black', [x - 1.35, .3, -.72], [x + 1.35, .58, .72], 'u'); for (const w of [-.85, .85]) for (const z of [-.54, .54]) h.lathe('black', [x + w, .42, z - .06], [0, 0, 1], [[0, 0], [0, .42], [.12, .42], [.12, 0]], 14) } h.box('black', [-2.4, .16, .35], [-.6, .56, 1.02], 'u'); h.box('black', [.5, .2, -1.02], [2.6, .56, -.3], 'u'); h.pipe('black', [[-3, .4, -.8], [3, .4, -.8]], .16, 7)
  }); return h
}
let made = null; const body = () => made ??= part('train').shape(cast(carWork().made('train'), { triangles: 5200, pixels: { error: .8, speck: 2.4 } }))
export const railcar = () => part('railcar').emit(body(), here)
// #endregion

// #region light
// The light of every window lies on the platform as a flat shape, longer than the window, and it goes along when the car goes. rise: how high the platform lies above the rails. ofWindow: only of one window, counted from its middle, and otherwise of both doors.
const FALLS = { fall: { marks: 'plain', tint: 'light', shade: 'light', glow: .8 } }, lights = new Map(), light = (rise, ofWindow) => { const key = rise.toFixed(2) + ofWindow; if (!lights.has(key)) { const h = new Joinery(); for (const [a, b] of ofWindow ? [[-PANE / 2, PANE / 2]] : [PANES[0], PANES.at(-1)]) h.quad('fall', [a, rise + .03, WIDE + .34], [a - .05, rise + .03, WIDE + 3.6], [b + .05, rise + .03, WIDE + 3.6], [b, rise + .03, WIDE + .34]); lights.set(key, h.made('light on the platform', FALLS)) } return lights.get(key) }
// From outside there is nothing behind them but light. It stands in the middle of the car, from one end to the other.
let behind = null; const lightBehind = () => behind ??= (() => { const h = new Joinery(), l = LONG - .1; h.quad('gold', [-l, UP + .8, .05], [l, UP + .8, .05], [l, UP + EAVE + .3, .05], [-l, UP + EAVE + .3, .05]); return h.made('light behind them') })()
// The edge of the platform: white boards on short posts as far as the car, and one black line that nobody should step over. The light from the windows lies on them.
const edgeWork = rise => { const h = new Joinery(), a = -11.8, b = 12.6, z0 = WIDE + .16, z1 = 3.9; h.box('bone', [a, rise - .16, z0], [b, rise - .012, z1]); h.quad('black', [a, rise - .006, z0 + .42], [b, rise - .006, z0 + .42], [b, rise - .006, z0 + .36], [a, rise - .006, z0 + .36]); for (const v of [rise - .16, rise - .012]) h.beam('black', [a, v, z0], [b, v, z0], .016); for (const x of [a, b]) h.beam('black', [x, rise - .012, z0], [x, rise - .012, z1], .016); for (let z = z0 + .80; z < z1; z += .40) h.quad('black', [a, rise - .007, z + .006], [b, rise - .007, z + .006], [b, rise - .007, z - .006], [a, rise - .007, z - .006]); for (let x = a + .4; x < b; x += 2.2) h.box('black', [x - .09, -.3, z0 + .12], [x + .09, rise - .16, z0 + .3]); return h }
const edges = new Map(), edge = rise => { const key = rise.toFixed(2); if (!edges.has(key)) edges.set(key, part('edge of the platform').shape(cast(edgeWork(rise).made('edge'), { triangles: 700 }))); return edges.get(key) }
const turned = ({ at, turn = 0 }, x, z) => { const t = turn / 180 * Math.PI, s = Math.sin(t), c = Math.cos(t); return [at[0] + x * c + z * s, at[1] - x * s + z * c] }
// #endregion

// #region train
const WAITS_ = 4.4, STAYS = 40, BACK = 120, held = (sound, fast) => sound.loud(({ t }) => Math.exp(-fast * t))
// What is played at a station before a train leaves: a small tune on soft bars of iron. [seconds, hertz, how loud]. One of its notes is much too long, as if it had thought of something. Then it goes on.
// The whole valley hears it when the train is there again, and again every CALLS seconds, so whoever is far away knows where to go. On the platform it is only as loud as such a small horn is.
const CALLS = 70, TUNE = [[0, 440, .8], [.31, 587.33, .9], [.62, 659.26, .9], [.93, 739.99, 1], [1.24, 880, 1], [3.75, 987.77, .9], [4.06, 880, .9], [4.37, 739.99, .8], [4.68, 659.26, .8], [5.14, 587.33, 1], [5.14, 440, .5]]
let tune_ = null; export const tune = () => tune_ ??= TUNE.reduce((all, [t, hertz, loud]) => { const bar = voices.struck({ size: 411.2 / hertz, of: 'iron', hard: .16, lasts: 3.4 }).with(voices.struck({ size: 822.4 / hertz, of: 'iron', hard: .1, lasts: 2.2 }), .3); return all.with(silence.followed(bar, t), loud) }, silence)
const silence = source('given', { data: new Float32Array(1) })
const VOICES = { calls: () => tune().far(420), plays: () => tune().far(46), joint: () => held(voices.struck({ size: .9, of: 'iron', hard: .22 }), 13).far(160), door: () => held(voices.struck({ size: 1.2, of: 'wood', hard: .25 }), 9).far(60), brake: () => held(voices.plate({ size: 1.4, of: 'iron', hard: .2 }), .8).far(90) }
// The rails of all other nights: from a little behind the car as far as into the mountain, and on piers where the land falls away. If a way passes below them there, so low that one would walk against them, they begin behind it: it is the last stop.
function lineTo(world, { on, off, mouth, base }) {
  let from = -31; for (const { points } of world.trails.all) for (const p of points) { const [u, v] = off(p.x, p.z), over = base - p.y; if (u < -11 && u > from - 1.5 && Math.abs(v) < 2 && over > .2 && over < 2.4) from = u + 1.8 }
  const low = u => { const [x, , z] = on(u, 0, 0); return world.tables.height.at(x, z) - base }, row = (step, to) => Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + step * (i + .5))
  // In front of the train the rails have to stay, because it leaves that way. Where a way leads through below them, the bridge is open (span, footways.js): [where, how much room to both sides].
  const under = []; for (const { points: P } of world.trails.all) for (let i = 1; i < P.length; i++) { const [a, b] = off(P[i - 1].x, P[i - 1].z), [u, v] = off(P[i].x, P[i].z); if (b * v > 0 || b === v) continue; const t = b / (b - v), over = base - P[i - 1].y - (P[i].y - P[i - 1].y) * t; if (over > 1.2 && over < 2.8) under.push([a + (u - a) * t, Math.min(4, 1.65 * Math.abs((u - a) / (v - b)) + .6)]) }
  const near = (u, half) => under.some(([at, room]) => Math.abs(at - u) < half + room), piers = row(SPAN, mouth).filter(u => low(u) < -.6 || low(u - SPAN / 2) < -.6).map(u => ({ u, open: near(u, SPAN / 2), pier: !near(u - SPAN / 2, .7) })); for (const p of piers) p.rests = piers.find(q => Math.abs(q.u - p.u - SPAN) < .1)?.pier ?? true
  return { rails: row(FIELD, mouth + 14), piers }
}
export function lasttrain(world) {
  const train = world.wonders.find(w => w.key === 'train'); if (!train) return part('train'); const base = world.tables?.height?.at?.(...train.at) ?? train.y ?? 2.4, rise = PLATFORM.y - base, S = world.now.train = { here: true, back: false, x: 0, y: 0, v: 0, since: 0, away: 0, joints: 0, shut: false, last: null, rise }, valley = carOf(world), placed = i => FIRST + PITCH * i + PANE / 2
  // Only as long as somebody walks here does time pass for it, and it leaves only while he is near enough to see it.
  const act = ({ self, world: session, t: own }) => {
    const t = clockOf(session, own), dt = S.last === null ? 0 : hold(t - S.last, 0, .2); if (t === S.last) return; S.last = t; const dark = world.now?.dark, at = world.now?.at; if (!dark || !at || !world.now.met) return; S.at = turned(train, S.x, 0); const far = Math.hypot(at[0] - train.at[0], at[1] - train.at[1]), says = (word, x = 0) => { const [a, b] = turned(train, S.x + x, 0); session.ear?.(self.node, word, { x: a, y: base + S.y + .6, z: b }) }
    if (world.now.last && !S.back) Object.assign(S, { here: true, back: true, x: 0, v: 0 })
    // Somebody has got on. Now ride.js says how far it is, and here is only what one hears of it.
    const R = world.now.ride; if (R) { if (R.phase !== S.phase) { if (R.phase === 'leaves') says('brake', -5); if (R.phase === 'stands') says('brake', 5); S.phase = R.phase } if (R.t > WAITS_ && !S.closed) { S.closed = true; says('door', -6.4); says('door', 6.4) } const n = Math.floor((R.far ?? 0) / JOINT); if (n !== S.joints) { S.joints = n; says('joint', 5); setTimeout(() => says('joint', 3.3), 150 / Math.max(1, S.v / 4)) } if (R.out !== S.out) { if (R.out) says('door', 1.2 * (5 - R.out)); S.out = R.out } }
    else if (S.here && !S.back) {
      S.since += dt; if (S.since > STAYS - 2.2 && !S.shut) { S.shut = true; says('door', -6.4); says('door', 6.4) } if (S.since > STAYS) { if (!S.v) says('brake', -5); S.v = Math.min(13, S.v + .5 * dt); S.x += S.v * dt; const n = Math.floor(S.x / 9.24); if (n !== S.joints) { S.joints = n; says('joint', 5); setTimeout(() => says('joint', 3.3), 150 / Math.max(1, S.v / 4)) } }
      if (S.x > valley.mouth + 15) { S.here = false; S.away = 0 }
    } else if (!S.here) { S.away += dt; if (S.away > 45 && far > BACK) Object.assign(S, { here: true, back: true, x: 0, v: 0 }) }
    else { S.calls = (S.calls ?? 2.5) - dt; if (S.calls < 0) { S.calls = CALLS; says(far > 60 ? 'calls' : 'plays') } }
    if (S.here && far < 24) for (let i = -3; i <= 3; i++) { const [a, b] = turned(train, S.x + 2.35 * i, 0); stands(dark, a, b, 1.62, base, base + 3.6) }
  }
  const glides = live(() => [S.here ? S.x : 0, S.here ? S.y : -60, 0]), falls = i => (world.now?.dark?.flare ?? 0) > .3 || !S.here || !valley.lit(i) ? .001 : 1, roars = part('engine').act(({ self }) => { const [a, b] = turned(train, S.x, 0); self.at.x = a; self.at.y = S.here ? base + 1 + S.y : -1e4; self.at.z = b; self.loud = S.here ? .05 + .20 * soft(0, 5, S.v) : 0; self.high = .8 + .5 * soft(0, 12, S.v) }).state({ loud: 0, high: .8 }).voice(voices.engine({ tone: 37, turns: 2.1 }).far(150).loud(live(({ self }) => self?.loud ?? 0)).higher(live(({ self }) => self?.high ?? 1)))
  const windows = aloft(Array.from({ length: MANY }, (_, i) => [placed(i), 0, 0])), car = part('last train').emit(body(), here).emit(light(rise, true).size(live(({ i }) => falls(i))), windows).emit(light(rise, false).size(live(() => falls(0))), here)
    .emit(lightBehind().size(live(() => world.now.ride ? .0001 : 1)), here).emit(roomOf(valley.lit), here).emit(thingsOf(valley.shows), here)
  // Who sits there, who has got on, and all those who have stayed. It does not rain in the car.
  const dry = { at: [0, 0], turn: valley.turn, half: [LONG, WIDE], y: [0, 0] }, gate = { t: { tend() {} }, who: [], tend(_, now) {
    if (boards(world, now)) return {}; const R = world.now.ride, dark = world.now.dark; if (!R || !dark) return {}; dark.gilded = 1; if (S.y || R.phase === 'tunnel') { dark.clear = 1; dark.dry = null; return {} } const [a, b, c] = valley.at(0, 0, 0); dry.at = [a, c]; dry.y = [b, b + 4]; dark.dry = dry; return {}
  } }
  const people = keeper('last ride', stage => [gate, ...ridersIn(stage, world, valley), ...inThePane(world, valley)(stage), ...himself(world, valley, rise)(stage), ...whoStayed(world, valley, rise)(stage), ...fromOtherNights(world, valley, rise)(stage)], world)
  S.put = [train.at[0], base, train.at[1], train.turn ?? 0]; let all = part('halt').state({}); for (const [word, make] of Object.entries(VOICES)) all = all.voice(word, make()); const [x, z] = train.at, put = aloft([[x, base, z, train.turn ?? 0]]); all = part('halt and train').emit(all.act(act), here).emit(roars, here).emit(edge(rise), put).emit(people, here)
  if (world.chart) { const { rails, piers } = lineTo(world, valley), stand = list => aloft(list.map(u => { const [a, b] = turned(train, u, 0); return [a, base, b, train.turn ?? 0] })); all = all.emit(field(), stand(rails)); const kind = p => [p.open, p.pier, p.rests].join(); for (const one of new Set(piers.map(kind))) { const some = piers.filter(p => kind(p) === one), { open, pier, rests } = some[0]; all = all.emit(span({ deep: 8, open, pier, rests }), stand(some.map(p => p.u))) } }          // on the first night the railway is there already (footways.js)
  return all.emit(part('on rails').emit(car.follow(glides), here), put)
}
// What lies behind the mountain (farewell.js). It is made last, when all districts have said who can stay in them.
export const behindTheMountain = world => { const S = world.now.train; return S?.put ? part('last stop of all').emit(plainOf(world, S.rise), aloft([S.put])) : part('nothing') }
// #endregion
