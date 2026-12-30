// Things and people that move, one at a time. somebody() puts a thing on its feet: it gives it a place, a direction, and a brain that is asked in every picture. What the brain knows: is there light on it, does anybody look, how far away he is, and for how long he has stood still.
//   somebody('umbrella', eyed(umbrella()), { at: [2, 0, -4], brain: hops({ pace: .5 }) })
// Everybody who lives here follows one of two laws (wake.js): by lantern it is a thing, in the dark it is somebody. Or: it moves only while nobody looks.
import { aloft, live, part, random } from './core.js'
import { clockOf, gaze } from './giants.js'
import { glares, Guest } from './tenants.js'
import { boundAt, hears, looks, looms, seenAt, shows as shows_, stands, Waker, writes } from './wake.js'
import { shared } from './wrongs.js'
import { DRAWN } from './drawnwords.js'
import { SOMEBODY } from './press.js'

const TAU = 2 * Math.PI, DEG = 180 / Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), here = aloft([[0, 0, 0]])

// #region somebody
// One visitor for all of them on a stage.
const guests = new WeakMap(), guestOn = (stage, t) => { let g = guests.get(stage); if (!g) guests.set(stage, g = { guest: new Guest(), t: null }); if (g.t !== t) { const { from = [0, 1.6, 0], look } = gaze(stage), gap = g.t === null ? 0 : t - g.t; g.guest.step(from, look ?? null, gap < 0 || gap > 1 ? 0 : Math.min(gap, .1)); g.t = t } return g.guest }
// at: where it stands, in meters. turn: which way it looks, in radians. brain(c): c has self (x, y, z, turn, tilt, roll, rise, size, state and whatever it likes to remember), t, dt, first, guest, far (to him), to (the direction to him), lit, seen, dark, night, rng, and says(word, how) for whatever can be heard.
// high: where the light has to fall so that it is a thing, above its foot. law: 'light' or 'look'.
export function somebody(name, thing, { at = [0, 0, 0], turn = 0, luck = null, slow, high = .6, near = 90, world = null, brain = () => {}, more = {} } = {}) {
  const [x, y, z] = at, own = random(`${name} ${x.toFixed(2)} ${z.toFixed(2)}`), l = luck ?? own(), kept = { wake: null, last: null, home: { x, y, z, turn } }
  return part(name).state({ x, y, z, turn, tilt: 0, roll: 0, rise: 0, size: 1, state: 0, away: false, ...more }).act(({ self, world: session, t: mine }) => {
    self.frame = self.node.from; const stage = session.audience; if (!stage?.graph) return; const t = clockOf(session, mine); if (t === kept.last) return; const gap = kept.last === null ? 9 : t - kept.last, first = gap < 0 || gap > 1, dt = first ? 0 : Math.min(gap, .1); kept.last = t; kept.wake ??= new Waker({ luck: l, slow })
    const guest = guestOn(stage, t), dx = guest.x - self.x, dz = guest.z - self.z, far = Math.hypot(dx, dz); self.away = far > near; if (self.away && !first) return; const w = world ?? session.world, dark = w?.now?.dark ?? shared.dark ?? {}, lit = Math.max(dark.lit?.(self.x, self.y + high, self.z) ?? 0, dark.flare > .1 ? 1 : 0, boundAt(dark, self.x, self.y + high, self.z)), night = dark.night ?? 1; self.state = kept.wake.step(dt, lit, night)
    if (hears(dark, self.x, self.z) && !first) return
    brain({ self, t, dt, first, guest, far, to: Math.atan2(dx, dz), lit, seen: seenAt(self.x, self.y + high, self.z, .5), sees: seenAt, dark, night, rng: own, home: kept.home, stage, session, world: w, says: (word, { loud = .5, long, lean, high: h = high } = {}) => { const p = [self.x, self.y + h, self.z]; if (word in DRAWN) writes(dark, word, p, { loud, long, lean }); (stage.saysNow ??= []).push([word, ...p]) } })
  }).follow(live(({ self }) => [self.x, self.y + self.rise, self.z])).turn(live(({ self }) => self.turn * DEG)).tilt(live(({ self }) => self.tilt * DEG)).roll(live(({ self }) => self.roll * DEG)).size(live(({ self }) => self.size)).emit(thing, here).printed({ darker: SOMEBODY })          // in the dark a thin white line goes around him (contoured in ninetynine.js)
}
// #endregion

// ---------------------------------------------------------------- gaits, as brains

// #region hops
// On one leg. By lantern it leans where it has always leaned. In the dark it stands up, waits, and then it hops: it crouches, flies, lands, and sways until it stands. It keeps its distance, and stays within so many meters of its place. If the light finds it in the air it falls down there, and that is where it lies.
// lean: how it leans while it is a thing, [forwards, to the side], in radians. pace: how far it hops. range: how far it goes.
export const hops = ({ lean = [0, .20], pace = .46, high = .20, range = 5, keep = 3.2 } = {}) => c => {
  const { self, dt, first, state, guest, far, to, rng, says } = { ...c, state: c.self.state }; if (first) { Object.assign(self, { phase: 0, wait: rng(1, 3), lies: false, tilt: lean[0], roll: lean[1], rise: 0, sway: 0, pull: 0, goal: self.turn, fell: [lean[0], lean[1]] }); return } const air = self.phase > 0
  if (c.lit > .5 || state < .35) {          // a thing: it falls where it is, and the fall takes a moment
    if (air) { self.fell = [.2, self.roll > 0 ? 1.5 : -1.5]; self.lies = true; self.phase = 0; says('fall', { loud: .4 }) } self.rise = Math.max(0, self.rise - 3.2 * dt); const [a, b] = self.fell; self.pull += ((b - self.roll) * 30 - self.pull * 5.5) * dt; self.roll += self.pull * dt; if (Math.abs(self.roll) > Math.abs(b) && b * self.pull > 0) { self.roll = b; self.pull *= -.25 } self.tilt = towards(self.tilt, a, dt, 5); self.wait = rng(.6, 2.4); return
  }
  if (!air) {
    const up = soft(.35, .95, state); self.pull += (-self.roll * 46 * up - self.pull * (3.4 + 2 * up)) * dt; self.roll += self.pull * dt; self.tilt = towards(self.tilt, 0, dt, 4 * up); self.fell = [self.tilt * .5, self.roll >= 0 ? .22 : -.22]; if (state > .97 && Math.abs(self.roll) < .06) self.wait -= dt
    if (self.wait <= 0) { const { x, z } = c.home, home = Math.hypot(self.x - x, self.z - z); self.goal = far < keep ? to + Math.PI + rng(-.5, .5) : home > range ? Math.atan2(x - self.x, z - self.z) + rng(-.3, .3) : self.goal + rng(-.8, .8); self.phase = 1e-3; self.long = pace * rng(.7, 1.15); self.wait = far < keep ? rng(.02, .2) : rng() < .38 ? rng(3, 9) : rng(.08, .5) } if (far < 14) looks(c.dark)
  } else {
    const was = self.phase, all = .78; self.phase += dt / all; const u = self.phase, q = hold((u - .22) / .56); self.turn += hold(short(self.goal - self.turn), -5 * dt, 5 * dt); self.rise = 4 * high * q * (1 - q); if (u > .22 && u < .78) { const v = self.long / (.56 * all); self.x += Math.sin(self.turn) * v * dt; self.z += Math.cos(self.turn) * v * dt; const g = c.world?.tables?.height?.at?.(self.x, self.z); if (g !== undefined) self.y = g < -.6 ? -.1 : g } self.tilt = .20 * Math.sin(Math.PI * hold(u / .22)) - .16 * Math.sin(Math.PI * q) + .14 * bump((u - .84) / .08); if (was < .78 && u >= .78) { self.pull += rng(-1.1, 1.1); says(rng() < .5 ? 'hop' : 'clap', { loud: hold(.5 - far / 40, .1, .5) }) } if (u >= 1) { self.phase = 0; self.rise = 0 }
  }
}
const bump = x => Math.exp(-x * x)
// #endregion

// #region shows
// Somebody who shows only his back. However one goes around him, he turns with one. Only when nobody has looked at him for two seconds, he has turned round, and then he stays like that until he is lost from sight again. By lantern he is what hangs there: he does not move at all.
export const shows = ({ after = 2, bows = true } = {}) => c => {
  const { self, dt, first, seen, to, far, dark, t } = c; if (first) { Object.assign(self, { unseen: 0, front: false, bow: 0, met: 0 }); self.turn = to + Math.PI; return } self.unseen = seen > 0 ? 0 : self.unseen + dt; if (c.lit > .5) return
  if (self.unseen > after && far < 26 && self.state > .5) { if (!self.front) { self.front = true; self.turn = to } } else if (self.front && self.unseen > after + 6) self.front = false; const goal = self.front ? to : to + Math.PI; if (seen <= 0) self.turn = goal; else self.turn += hold(short(goal - self.turn), -1.6 * dt, 1.6 * dt)
  if (self.front && seen > 0) { self.met += dt; shows_(dark, c.self.id ?? 'faceless', [self.x, self.y + 1.45, self.z], { r: .3 }); looms(dark, far < 12 ? .8 : .3); looks(dark, 2) } self.tilt = towards(self.tilt, bows && self.front && dark.bows > t - 2.5 ? .55 : 0, dt, 2.2)
}
// #endregion

// #region pushes
// Something heavy that stands in the way. It moves only while nobody looks, and nobody has ever seen it move. places: [[x, y, z, turn], …], where it can stand. Its lids are always on his side. Whoever looks at its foot for a moment is let through: when he looks up, the way is free. And it does not stay for ever: after half a minute it is tired of him.
export const pushes = ({ places, crouch = 1.1, below = 6, patience = 25 }) => c => {
  const { self, dt, first, guest, far, seen, dark, t, says, night } = c; if (first) { Object.assign(self, { on: -1, foot: 0, free: 0, unseen: 9, stood: 0 }); self.rise = -below; return } self.unseen = seen > 0 ? 0 : self.unseen + dt; self.free = Math.max(0, self.free - dt)
  if (self.on >= 0 && far < 5 && seen > 0) { const d = [self.x - guest.x, self.y + .1 - guest.y, self.z - guest.z], l = Math.hypot(...d), down = (d[0] * guest.look[0] + d[1] * guest.look[1] + d[2] * guest.look[2]) / l; self.foot = guest.look[1] < -.42 && down > .80 ? self.foot + dt : Math.max(0, self.foot - dt); looms(dark, .6) }
  if (self.on >= 0) for (let k = -4; k <= 4; k++) stands(dark, self.x + .36 * k * Math.cos(self.turn), self.z - .36 * k * Math.sin(self.turn), .22, self.y - 1, self.y + 3)
  if (self.unseen > .5 && night > .2) {
    if (self.on >= 0 && far < 6) self.stood += dt; if (self.foot > crouch || self.on >= 0 && (far > 70 || self.stood > patience)) { self.on = -1; self.foot = self.stood = 0; self.free = 90; self.rise = -below; says('push', { loud: .6, long: 1.6 }) }
    else if (self.on < 0 && self.free <= 0) { const k = places.findIndex(([x, , z]) => { const d = Math.hypot(x - guest.x, z - guest.z); return d > 9 && d < 34 && c.sees(x, self.y + 1.6, z, 2) <= 0 }); if (k >= 0) { const [x, y, z, a] = places[k], turn = Math.cos(a - Math.atan2(guest.x - x, guest.z - z)) < 0 ? a + Math.PI : a; Object.assign(self, { on: k, x, y, z, turn, rise: 0 }); says('push', { loud: .5, long: 1.8 }) } }
  }
}
// #endregion

// #region mimics
// Whoever stands with others, all with their backs to the glass. They breathe together. rows of them are made by crowd(), so this is the brain of the room: how close they stand, and when the light goes out.
export const roomful = ({ every = 150, dark: long = 2.1 } = {}) => c => { const { self, dt, first, rng, far, says, dark } = c; if (first) { Object.assign(self, { near_: 0, off: 0, next: rng(18, 40), knock: 0 }); return } self.next -= dt; if (self.next <= 0 && far < 40) { self.off = long; self.next = every * rng(.7, 1.3); says('hush', { loud: .3 }) } if (self.off > 0) { self.off -= dt; if (self.off < long / 2) self.goal = Math.min(4, self.goal_ ?? 0) + 1 } if (self.goal && self.off <= long / 2) { self.near_ = self.goal; self.goal_ = self.goal; self.goal = 0 } if (far < 8) looms(dark, .3) }
// #endregion
export { glares, lerp, TAU }
