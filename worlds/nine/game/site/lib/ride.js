// The last ride. The train has come back, and in every window sits somebody. One window is free. Whoever stands still in its light sits in it a moment later, and looks out. On the platform, in the light, stands he himself.
// Nobody does anything to him. The doors close, the train starts, and the one on the platform stays. It goes along the valley and into the mountain. There it is dark for a while, and all of them look at whoever has got on.
// Behind the mountain is only white. There stand all those who have stayed in this night (farewell.js), and one glides past them. Before the last one the train stops: he is the one from the platform. Then the light goes out, one window after the other, and it is another night.
//   boards(world, now)     a keeper asks this: does somebody stand in the light of the free window? (lasttrain.js)
//   carried(world, dt)     whoever moves the visitor asks this first in every moment (wander.js, luma/visits.js). null: he walks. Otherwise { eye: [x, y, z], turned: he looks the other way now, cut: he has not gone there, he is there, over: the night has ended }
//   carOf(world)           where a point of the car is in the valley, and what it shows
// world.now.ride: how far it is. As a number, for photographs: so many seconds after he has got on.
import { CAR, FREE, windowAt } from './carriage.js'
import { everybody, stays, staysOf } from './stays.js'

// WAITS: so long the doors stay open. PULLS: how it starts, in meters per second, every second. MOUTH: where the mountain begins in the first night, from the platform. 
// JOINT: how long one rail is. Wherever one ends, one hears both axles go over it, first one and then the other (AXLES: so many meters later).
// Inside of the mountain the window is a mirror (pane.js). ALONE: so many seconds one sees only oneself in it. Then, at COMES joints, something changes in there. Between the two knocks of such a joint the light is out. After the last one the tunnel goes on for AFTER meters, and then for EXIT more.
// PLAIN: how high above the valley the white plain lies, so that nobody finds it. SLOW: how fast the train is there. EXIT: where the tunnel ends, from the middle of the car. FIRST and EVERY: where the first one stands, and how far it is from one to the next.
// STOOD: so long everything stands still. NEXT: from one window to the next. LAST: so long the last light burns. NIGHT: so long it is dark.
const WAITS = 6.5, PULLS = .4, MOST = 11, MOUTH = 136, STOOD = 4.5, NEXT = .9, LAST = 3, NIGHT = 3
export const PLAIN = 600, SLOW = 2.2, EXIT = 10, FIRST = 24, EVERY = 9.5, TUNNEL = 84, JOINT = 9.24, AXLES = .6
const ALONE = 1.9, COMES = 5, AFTER = 1.5

// #region mouth
// Where does the mountain begin? In every other night that is where the ground rises over the rails, and goes on rising until it is higher than the opening. Closer than the front of the car it cannot be. Where there is none, it is as far away as in the first night.
function mouthOf(world, on) {
  if (!world.chart) return MOUTH; const high = u => Math.min(...[-1.6, 1.6].map(z => { const [x, y, b] = on(u, 0, z); return world.tables.height.at(x, b) - y })); let from = null
  for (let u = CAR.long + 2; u < 190; u += .5) { const h = high(u); if (h < .5) from = null; else { from ??= u; if (h > 5.4) return from } } return MOUTH
}
// #endregion

// #region car
export function carOf(world) {
  const made = world.now.car; if (made) return made; const w = world.wonders.find(w => w.key === 'train'), a = (w.turn ?? 0) / 180 * Math.PI, s = Math.sin(a), c = Math.cos(a), base = world.tables?.height?.at?.(...w.at) ?? w.y ?? 2.4, T = () => world.now.train ?? { x: 0, y: 0 }
  // at: a point of the car. on: the same, but of the rails, wherever the car is. off: the other way round, from the valley to the rails.
  const on = (x, y, z) => [w.at[0] + x * c + z * s, base + y, w.at[1] - x * s + z * c], at = (x, y, z) => { const t = T(); return on(x + t.x, y + (t.y ?? 0), z) }, off = (X, Z) => [(X - w.at[0]) * c - (Z - w.at[1]) * s, (X - w.at[0]) * s + (Z - w.at[1]) * c]
  return world.now.car = { at, on, off, turn: a, base, mouth: mouthOf(world, on), lit: i => !world.now.ride?.blink && Math.abs(i - FREE) < 5 - (world.now.ride?.out ?? 0), shows: i => !world.now.ride?.blink && !!T().here && !!T().back && i !== FREE && Math.abs(i - FREE) < 5 - (world.now.ride?.out ?? 0) }
}
// #endregion

// #region ride
const begin = (world, how = {}) => world.now.ride = { t: 0, since: 0, phase: 'waits', x: 0, v: 0, y: 0, glide: 0, out: 0, stood: 0, far: 0, end: FIRST + EVERY * everybody(world).length, mouth: carOf(world).mouth, turned: false, cut: true, over: false, ...how }
export function boards(world, now) {
  const T = world.now.train, { guest: g } = now; if (world.now.ride || !T?.here || !T.back || T.x) return false; const car = carOf(world), [x, z] = car.off(g.x, g.z), eye = car.at(windowAt(FREE), CAR.floor + CAR.eyes, CAR.inner)
  if (Math.abs(x - windowAt(FREE)) > .52 || z < CAR.wide + .3 || z > CAR.wide + 3.5 || g.still < 2.6 || g.ahead(...eye) < .5) return false
  stays(world, 'rails', { high: +Math.min(2.2, Math.max(.9, g.y - car.base - world.now.train.rise)).toFixed(2), at: [+g.x.toFixed(2), +g.z.toFixed(2)] }); begin(world, { turned: true }); return true
}
function go(R, dt) {
  R.t += dt; R.since += dt; const to = phase => { R.phase = phase; R.since = 0 }, runs = v => { R.v = v; R.far += v * dt }
  if (R.phase === 'waits') { if (R.since > WAITS) to('leaves') }
  else if (R.phase === 'leaves') { runs(Math.min(MOST, R.v + PULLS * dt)); R.x += R.v * dt; if (R.x > R.mouth + CAR.long + .6) to('tunnel') }
  else if (R.phase === 'tunnel') { runs(R.v + (SLOW * 1.4 - R.v) * (1 - Math.exp(-.25 * dt))); R.x += R.v * dt; if (R.since > ALONE) R.first ??= Math.ceil(R.far / JOINT); if (R.far > (R.first + COMES - 1) * JOINT + AFTER) { to('plain'); Object.assign(R, { x: 0, y: PLAIN, cut: true }) } }
  else if (R.phase === 'plain') { const left = R.end - R.glide; runs(Math.max(.03, Math.min(R.v + (SLOW - R.v) * (1 - Math.exp(-.8 * dt)), Math.sqrt(.5 * Math.max(0, left))))); R.glide += R.v * dt; if (left < .03) { R.v = 0; to('stands') } }
  else if (R.phase === 'stands') { R.stood += dt; if (R.since > STOOD) to('out') }
  else { R.stood += dt; R.out = R.since > 3 * NEXT + LAST ? 5 : Math.min(4, 1 + Math.floor(R.since / NEXT)); if (R.since > 3 * NEXT + LAST + NIGHT) R.over = true }
  // inside: it is dark outside. nth: so many joints have gone by since one is not alone any more. blink: the light is out.
  R.inside = R.phase === 'tunnel' || R.phase === 'plain' && R.glide < EXIT; R.nth = R.first ? Math.max(0, Math.floor((R.far - AXLES) / JOINT) - R.first + 1) : 0; R.blink = R.phase === 'tunnel' && R.far >= R.first * JOINT && R.far % JOINT < AXLES
}
export function carried(world, dt) {
  let R = world.now.ride; const T = world.now.train; if (R === undefined || R === null || !T) return null; if (typeof R === 'number') { const t = R; Object.assign(T, { here: true, back: true, x: 0, v: 0 }); staysOf(world).rails ??= { high: 1.6, at: carOf(world).on(0, 0, CAR.wide + 1.9).filter((_, i) => i !== 1) }; R = begin(world); while (R.t < t && !R.over) go(R, 1 / 60) }
  go(R, dt); Object.assign(T, { x: R.x, y: R.y, v: R.v }); const out = { eye: carOf(world).at(windowAt(FREE), CAR.floor + CAR.eyes, CAR.sits + .02), turned: R.turned, cut: R.cut, over: R.over }; R.turned = R.cut = false; return out
}
// #endregion
