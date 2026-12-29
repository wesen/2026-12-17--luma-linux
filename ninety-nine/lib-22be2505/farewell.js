import { aloft, live, part } from './core.js'
import { CAR } from './carriage.js'
import { here } from './heap.js'
import { Joinery } from './joinery.js'
import { FACE } from './necks.js'
import { hairDown } from './hairdown.js'
import { carOf, EVERY, EXIT, FIRST, PLAIN, TUNNEL } from './ride.js'
import { gatesAlong } from './footways.js'
import { headed } from './slide.js'
import { gazeFrom, personOf, standingOn, turned } from './standing.js'
import { everybody, kindsOf, staysOf } from './stays.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }

const BESIDE = CAR.wide + 2.7, NEAR = 5.4
const rides = world => typeof world.now.ride === 'object' && world.now.ride ? world.now.ride : null, there = world => { const R = rides(world); return !!R && R.y > 0 }
export const orderOf = world => [...everybody(world), 'rails']
const placeOf = (world, key) => { const k = orderOf(world).indexOf(key); return k < 0 || !there(world) ? null : FIRST + EVERY * k - rides(world).glide }

let sheet = null, tube = null; const plain = () => sheet ??= (() => { const h = new Joinery(), a = 420; h.face('bone', [[-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, a]], [0, 1, 0], 1, 1); return h.made('white plain') })()
const tunnel = () => tube ??= (() => { const h = new Joinery(), l = TUNNEL, z = 2.1, a = -.6, b = 4.6; for (const s of [1, -1]) h.face('black', [[0, a, s * z], [l, a, s * z], [l, b, s * z], [0, b, s * z]], [0, 0, -s]); for (const y of [a, b]) h.face('black', [[0, y, -z], [l, y, -z], [l, y, z], [0, y, z]], [0, y > 0 ? -1 : 1, 0]); return h.made('tunnel') })()
let dark = null; const night = () => dark ??= (() => { const h = new Joinery(), l = 12, z = 2.1, a = -.6, b = 4.6; for (const s of [1, -1]) h.face('black', [[0, a, s * z], [l, a, s * z], [l, b, s * z], [0, b, s * z]], [0, 0, -s]); for (const y of [a, b]) h.face('black', [[0, y, -z], [l, y, -z], [l, y, z], [0, y, z]], [0, y > 0 ? -1 : 1, 0]); h.face('black', [[l, a, z], [l, a, -z], [l, b, -z], [l, b, z]], [-1, 0, 0]); return h.made('dark in there') })()
let gate = null; const portal = () => gate ??= (() => {
  const h = new Joinery(), a = -.4, l = 17, w = 2.95, i = 2.1, top = 5.5, high = 4.6, low = -3.2
  h.face('bone', [[a, low, w], [a, low, -w], [a, 0, -w], [a, 0, w]], [-1, 0, 0]); h.face('bone', [[a, high, w], [a, high, -w], [a, top, -w], [a, top, w]], [-1, 0, 0])
  for (const s of [1, -1]) { h.face('bone', [[a, 0, s * w], [a, 0, s * i], [a, high, s * i], [a, high, s * w]], [-1, 0, 0]); h.face('bone', [[a, low, s * w], [l, low, s * w], [l, top, s * w], [a, top, s * w]], [0, 0, s]); h.beam('black', [a, low, s * w], [a, top, s * w], .07, .07); h.beam('black', [a, top, s * w], [l, top, s * w], .07, .07) }
  h.face('bone', [[a, top, w], [l, top, w], [l, top, -w], [a, top, -w]], [0, 1, 0]); h.beam('black', [a, top, w], [a, top, -w], .07, .07); for (const s of [1, -1]) h.face('black', [[a, -.6, s * i], [.1, -.6, s * i], [.1, high, s * i], [a, high, s * i]], [0, 0, -s]); h.face('black', [[a, high, i], [.1, high, i], [.1, high, -i], [a, high, -i]], [0, -1, 0]); return h.made('the mountain, open')
})()
export const openedFor = world => { const { on, mouth } = carOf(world), [a, b, c] = on(mouth, -.5, 0), [d, e, f] = on(mouth + 16, -.5, 0); return [[a, b, c, 2, d, e, f, 4.9]] }
const shown = is => live(() => is() ? 1 : .0001)
const inBox = ([u, v], y, more = 0) => u > -.4 - more && u < 17 + more && Math.abs(v) < 2.95 + more && y > -3.2 && y < 5.5 + more
const through = world => {
  if (!world.chart) return null; const { off, mouth, base } = carOf(world), at = (x, z) => { const [u, v] = off(x, z); return [u - mouth, v] }, BODY = [1.6, 1.1, .5], inside = (x, y, z, more) => BODY.some(h => inBox(at(x, z), y + h - base, more))
  if (!world.trails.all.some(w => w.points.some(p => !p.under && inside(p.x, p.y, p.z, 0)))) return null; if (world.places.some(p => (p.like ?? p.key) === 'hollow') && gatesAlong(world).some(([x, , z]) => inBox(at(x, z), 1))) return null
  return () => { const me = world.now.at; return !!me && inside(me[0], world.tables.height.at(...me), me[1], .3) }
}
export function plainOf(world, rise) {
  const inside = through(world); let all = part('behind the mountain').emit(part('the mountain from inside').emit(tunnel().size(shown(() => !!world.now.ride)), here).emit(night().size(shown(() => !world.now.ride && !inside?.())), here).emit(inside ? portal().size(shown(() => !!world.now.ride || !inside())) : portal(), here), aloft([[carOf(world).mouth, 0, 0]]))
    .emit(part('the end of the tunnel').emit(tunnel(), here).size(shown(() => there(world) && rides(world).glide < 60)).follow(live(() => [EXIT - TUNNEL - (rides(world)?.glide ?? 0), PLAIN, 0])), here)
    .emit(part('the plain').emit(plain(), here).size(shown(() => there(world))), aloft([[0, PLAIN + rise - .02, 0]]))
  for (const [key, { thing }] of kindsOf(world)) if (thing) all = all.emit(part(`with him, ${key}`).emit(thing(), aloft([[0, 0, 0, 180]])).size(shown(() => { const x = placeOf(world, key); return x !== null && x > -60 && x < 60 })).follow(live(() => [placeOf(world, key) ?? 0, PLAIN + rise, BESIDE])), here)
  return all
}

const MINE = { ...FACE, hair: 'cap', open: .86, smile: .17, old: 0, brows: .30, seed: 19 }, LIFTS = 16
const people = new Map(), personOf_ = (key, how = {}) => { if (!people.has(key)) { const { measure = {}, pose = {}, mane = null } = how, own = mane ? hairDown(mane) : () => [], face = { ...MINE, ...measure.face?.hair && { hair: measure.face.hair, hang: measure.face.hang } }; people.set(key, personOf({ wear: 'coat', seed: 5, ...measure, face, plain: false }, { pose, lifts: key === 'rails' ? LIFTS : 0, more: (() => { const head = headed(face); return (...of) => [...head(...of), ...own(...of)] })() })) } return people.get(key) }
const standsThere = (stage, world, car, rise, key) => {
  const how = kindsOf(world).get(key) ?? {}, S = { yaw: Math.PI * .94, nod: 0, arm: 0 }
  return standingOn(stage, [[0, 0, 0, 0, 0]], { person: personOf_(key, how), name: `stayed, ${key}`, solid: false, near: how.near ?? 12, middle: 30, does(q, now) {
    const x = placeOf(world, key), { guest: g, dt } = now; if (x === null || x > 60 || x < -60) { q.size = 0; return } [q.x, q.y, q.z] = car.at(x, rise, BESIDE); q.turn = car.turn + Math.PI; q.size = how.size?.(staysOf(world)[key]?.high ?? 1.6, staysOf(world)[key]) ?? (staysOf(world)[key]?.high ?? 1.6) / 1.6; q.thin = how.thin ?? 0; q.far /= Math.min(1, Math.max(.3, q.size))
    const near = x < NEAR, side = turned(Math.atan2(g.x - q.x, g.z - q.z) - q.turn), to = near ? hold(side, -2.2, 2.2) : S.yaw > 0 ? Math.PI * .94 : -Math.PI * .94, down = near ? hold(-Math.atan2(g.y - q.y - 1.5 * q.size, Math.hypot(g.x - q.x, g.z - q.z)), -.5, .5) : .02
    S.yaw += hold((to - S.yaw) * (1 - Math.exp(-2.6 * dt)), -2.4 * dt, 2.4 * dt); S.nod += (down - S.nod) * (1 - Math.exp(-2 * dt)); q.yaw = S.yaw; q.nod = S.nod; if (key === 'rails') { S.arm = hold(S.arm + (x < .9 ? dt / 2.3 : 0)); q.left = soft(0, 1, S.arm) * .92 }
  } })
}
const comes = (stage, world, car, rise, key) => {
  const own = kindsOf(world).get(key)?.own; if (!own) return standsThere(stage, world, car, rise, key); const me = own(stage, MINE)
  return { t: me.t, who: [], tend(_, now) { const ahead = placeOf(world, key); if (ahead === null || ahead > 60 || ahead < -60) return { on: false }; const [x, y, z] = car.at(ahead, rise, BESIDE); return me.tend(me.t, now, { x, y, z, turn: car.turn + Math.PI, ahead, high: staysOf(world)[key]?.high ?? 1.6 }) } }
}
export const whoStayed = (world, car, rise) => stage => {
  const made = new Map(); let n = 0; return [{ t: { tend() {}, dispose() { for (const m of made.values()) m.t.dispose?.() } }, who: [], tend(_, now) {
    const R = rides(world); if (!R) return {}; if ((R.phase === 'tunnel' || R.y) && !(n++ % 3)) { const key = orderOf(world).find(k => !made.has(k)); if (key) made.set(key, comes(stage, world, car, rise, key)) }
    const [x, y, z] = now.eye; for (const m of made.values()) m.t.tend({ hour: now.hour, guest: [x, y - 1.6, z], ...m.tend(m.t, now) }); return {}
  } }]
}
export const himself = (world, car, rise) => stage => {
  const look = gazeFrom({ at: [0, 0], wide: 1e6 }, 0); let made = null; return [{ t: { tend() {}, dispose() { made?.t.dispose?.() } }, who: [], tend(_, now) {
    const mine = staysOf(world).rails; if (!mine?.at || !(world.now.ride || world.now.train?.back)) return {}
    made ??= standingOn(stage, [[mine.at[0], car.base + rise, mine.at[1], (car.turn + Math.PI) * 180 / Math.PI, 0]], { person: personOf_('rails'), name: 'he himself', near: 9, middle: 30, does(q, now) {
      const { at: [x, z], high } = staysOf(world).rails, yaw = turned((look(now, 1.1) ?? 0) - q.turn); if (!q.size) q.yaw = Math.PI * .96; q.x = x; q.z = z; q.size = there(world) ? 0 : high / 1.6; if (!q.size) return; const off = turned(yaw - q.yaw); q.yaw = turned(q.yaw + hold(4 * off, -2.2, 2.2) * now.dt); q.nod += hold((look.state.down - q.nod) * 4, -1.1, 1.1) * now.dt
    } }); const [x, y, z] = now.eye; made.t.tend({ hour: now.hour, guest: [x, y - 1.6, z], ...made.tend(made.t, now) }); return {}
  } }]
}
