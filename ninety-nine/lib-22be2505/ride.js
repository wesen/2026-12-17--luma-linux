import { CAR, FREE, windowAt } from './carriage.js'
import { everybody, stays, staysOf } from './stays.js'

const WAITS = 6.5, PULLS = .4, MOST = 11, MOUTH = 136, STOOD = 4.5, NEXT = .9, LAST = 3, NIGHT = 3
export const PLAIN = 600, SLOW = 2.2, EXIT = 10, FIRST = 24, EVERY = 9.5, TUNNEL = 84, JOINT = 9.24, AXLES = .6
const ALONE = 1.9, COMES = 5, AFTER = 1.5

function mouthOf(world, on) {
  if (!world.chart) return MOUTH; const high = u => Math.min(...[-1.6, 1.6].map(z => { const [x, y, b] = on(u, 0, z); return world.tables.height.at(x, b) - y })); let from = null
  for (let u = CAR.long + 2; u < 190; u += .5) { const h = high(u); if (h < .5) from = null; else { from ??= u; if (h > 5.4) return from } } return MOUTH
}

export function carOf(world) {
  const made = world.now.car; if (made) return made; const w = world.wonders.find(w => w.key === 'train'), a = (w.turn ?? 0) / 180 * Math.PI, s = Math.sin(a), c = Math.cos(a), base = world.tables?.height?.at?.(...w.at) ?? w.y ?? 2.4, T = () => world.now.train ?? { x: 0, y: 0 }
  const on = (x, y, z) => [w.at[0] + x * c + z * s, base + y, w.at[1] - x * s + z * c], at = (x, y, z) => { const t = T(); return on(x + t.x, y + (t.y ?? 0), z) }, off = (X, Z) => [(X - w.at[0]) * c - (Z - w.at[1]) * s, (X - w.at[0]) * s + (Z - w.at[1]) * c]
  return world.now.car = { at, on, off, turn: a, base, mouth: mouthOf(world, on), lit: i => !world.now.ride?.blink && Math.abs(i - FREE) < 5 - (world.now.ride?.out ?? 0), shows: i => !world.now.ride?.blink && !!T().here && !!T().back && i !== FREE && Math.abs(i - FREE) < 5 - (world.now.ride?.out ?? 0) }
}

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
  R.inside = R.phase === 'tunnel' || R.phase === 'plain' && R.glide < EXIT; R.nth = R.first ? Math.max(0, Math.floor((R.far - AXLES) / JOINT) - R.first + 1) : 0; R.blink = R.phase === 'tunnel' && R.far >= R.first * JOINT && R.far % JOINT < AXLES
}
export function carried(world, dt) {
  let R = world.now.ride; const T = world.now.train; if (R === undefined || R === null || !T) return null; if (typeof R === 'number') { const t = R; Object.assign(T, { here: true, back: true, x: 0, v: 0 }); staysOf(world).rails ??= { high: 1.6, at: carOf(world).on(0, 0, CAR.wide + 1.9).filter((_, i) => i !== 1) }; R = begin(world); while (R.t < t && !R.over) go(R, 1 / 60) }
  go(R, dt); Object.assign(T, { x: R.x, y: R.y, v: R.v }); const out = { eye: carOf(world).at(windowAt(FREE), CAR.floor + CAR.eyes, CAR.sits + .02), turned: R.turned, cut: R.cut, over: R.over }; R.turned = R.cut = false; return out
}
