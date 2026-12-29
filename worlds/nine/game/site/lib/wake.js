// Who is awake in Ninety-Nine. A thing on which the light of the lantern falls is a thing, and in the dark it is somebody. A few others move only while nobody looks. This file knows where the visitor looks, how many are awake at this hour of this night, how many look at him, and how much he should be afraid.
// All of it stands in world.now.dark, beside the lamp (dark.js):
//   seen(x, y, z)   0: not in the picture, or lost in the fog. Above 0: somewhere in the picture. Above .8: he looks straight at it
//   night           0 to 1: how many are awake. A thing whose luck is higher sleeps tonight
//   watched         how many look at him now. dread: 0 to 1. kind: how much is on his side here, 0 to 1 (stone figures with bibs, a window, an umbrella)
//   parade          null, or { at: [x, y, z], s }: where its head is, and how much of the way it has gone
//   stands          whoever stands in the way now, for the feet: [{ x, z, wide, y, top }]
//   words           what one sees written in the picture because it can be heard: [{ word, at, loud, t, long, lean }]
import { aloft, part } from './core.js'
import { clockOf, gaze } from './giants.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))

// #region night
// How many are awake? In the first night few, in the ninety-ninth all. From the hour of meeting on (14) there are more and more of them. In the hour of the ox (3 to 5) at least four of five, and in the morning (10.5 to 13.5) nobody.
export const OX = [3, 5], MORNING = [10.5, 13.5]
export function awakeAt(number, hour) {
  const h = ((hour % 24) + 24) % 24, all = lerp(.35, 1, hold((number - 1) / 98) ** .6), row = [[0, 1], [3, 1.05], [5, 1.05], [10, .55], [10.6, 0], [13.4, 0], [14, .12], [16, .34], [20, .78], [24, 1]]; let i = 1; while (i < row.length - 1 && row[i][0] < h) i++
  const much = all * lerp(row[i - 1][1], row[i][1], hold((h - row[i - 1][0]) / (row[i][0] - row[i - 1][0]))), ox = soft(OX[0] - .1, OX[0] + .2, h) * soft(OX[1] + .1, OX[1] - .2, h); return hold(Math.max(much, .8 * ox))
}
// #endregion

// #region waker
// One of these belongs to every thing that can be somebody. luck: from 0 to 1. slow: how many seconds it waits in the dark before it stirs. step() gives how much of a somebody it is now, from 0 to 1.
export class Waker {
  constructor({ luck = .5, slow = .4 + 2.6 * ((luck * 7.3) % 1) } = {}) { Object.assign(this, { luck, slow, state: 0, dark: 0 }) }
  step(dt, lit, night = 1) { const up = lit < .25 && this.luck <= night; this.dark = up ? this.dark + dt : 0; const goal = up && this.dark > this.slow ? 1 : 0; this.state = goal ? Math.min(1, this.state + dt / 1.4) : Math.max(0, this.state - dt / .45); return this.state }
}
// #endregion

// #region seeing
// What the visitor sees, for the second law. fog: from so many meters on nobody can be made out any more.
const eye = { at: [0, 1.6, 0], look: [0, 0, -1], high: .55, wide: .9, fog: 95 }
export const seenAt = (x, y, z, r = 0) => { const [a, b, c] = eye.at, dx = x - a, dy = y - b, dz = z - c, d = Math.hypot(dx, dy, dz) || 1e-3; if (d - r > eye.fog) return 0; const on = (dx * eye.look[0] + dy * eye.look[1] + dz * eye.look[2]) / d, off = Math.acos(hold(on, -1, 1)) - Math.atan(r / d), most = Math.hypot(eye.high, eye.wide); return off <= .05 ? 1 : off > most ? 0 : lerp(1, .05, (off - .05) / (most - .05)) * soft(eye.fog, eye.fog * .8, d - r) }
// Is it nowhere in the picture, however far away it is? seenAt ends at the fog, and that is the fog of the black valley. On white paper somebody is still a black stroke at the other end of the valley, so whoever is not to be seen coming asks this. A wall in between makes no difference.
export const unseen = (x, y, z, r = 0) => { const [a, b, c] = eye.at, dx = x - a, dy = y - b, dz = z - c, d = Math.hypot(dx, dy, dz) || 1e-3; return Math.acos(hold((dx * eye.look[0] + dy * eye.look[1] + dz * eye.look[2]) / d, -1, 1)) - Math.atan(r / d) > Math.hypot(eye.high, eye.wide) }
// The same as seenAt, but exact: does this point lie in the picture? The cone of seenAt is as wide as the picture is from corner to corner, so it also holds what stands at somebody's feet, and he does not see that when he looks ahead. edge: the picture is wider by so much on every side, as a slope, because nobody holds his head quite straight.
export const inPicture = (x, y, z, edge = .15) => { const [a, b, c] = eye.at, [p, q, r] = eye.look, h = Math.hypot(p, r) || 1e-3, dx = x - a, dy = y - b, dz = z - c, ahead = dx * p + dy * q + dz * r; return ahead > 0 && Math.abs(dz * p - dx * r) / h < ahead * (Math.tan(eye.wide) + edge) && Math.abs(dy - q * ahead) / h < ahead * (Math.tan(eye.high) + edge) }
export const visitor = () => eye          // where he stands and where he looks, for whoever has to know more than whether he sees something (feel.js)
const looksFrom = stage => { const g = gaze(stage), from = g.from ?? [0, 1.6, 0], look = g.look, m = stage.camera?.matrixWorld?.elements, d = look ? look.map((v, k) => v - from[k]) : m ? [-m[8], -m[9], -m[10]] : [0, 0, -1], l = Math.hypot(...d) || 1, lens = stage.camera?.fov ?? 58; eye.at = [...from]; eye.look = d.map(v => v / l); eye.high = lens * Math.PI / 360; eye.wide = Math.atan(Math.tan(eye.high) * (stage.camera?.aspect ?? 1.6)) }
// #endregion

// Things do not know in which world they stand, so they ask here: the same as world.now.dark, as soon as there is somebody who keeps it (laws, below).
export const shared = { dark: null, hour: null }

// #region dread
// Somebody who looks at him says so in every picture: looks(dark). Somebody large who is near: looms(dark, how strongly). Whoever is on his side: helps(dark, how strongly).
export const looks = (dark, many = 1) => { dark.looking = (dark.looking ?? 0) + many }, looms = (dark, much = 1) => { dark.looming = Math.max(dark.looming ?? 0, much) }, helps = (dark, much = 1) => { dark.helping = Math.max(dark.helping ?? 0, much) }
// A word that one sees because it can be heard. At most three of them at once, the loudest ones. size: how high its letters are, in meters, if it is not as large as usual.
export function writes(dark, word, at, { loud = .5, long = 1.2, lean = 0, size = null } = {}) { if (dark.gilded) return; const list = dark.words ??= []; list.push({ word, at: [...at], loud, t: dark.now ?? 0, long, lean, size }); list.sort((a, b) => b.loud - a.loud); list.length = Math.min(3, list.length) }
// Something important happens beside the middle of the picture: the page may show it from near, in a panel that cuts in (seenheard.js). key: whoever it is, so that it is shown only once. r: how large it is, in meters. shape: 'circle', or 'strip' for a pair of eyes or a row of teeth. Whoever opens an eye or turns his head may call this in every picture as long as it lasts.
// reach: from how far away it may be shown, usually from thirty meters.
export function shows(dark, key, at, { r = .5, shape = 'circle', reach = 30 } = {}) { const list = dark.cuts ??= []; if (list.length < 8 && !list.some(q => q.key === key)) list.push({ key, at: [...at], r, shape, reach }) }
// What else there is besides light (gifts.js). bound: a slip of paper hangs on it, and it is a thing. hears: a bell has been rung not far from it, and it stands still and listens.
export const boundAt = (dark, x, y, z) => dark.bound?.some(([a, b, c, r]) => Math.hypot(a - x, .5 * (b - y), c - z) < r) ? 1 : 0, hears = (dark, x, z, reach = 45) => !!dark.rung && (dark.now ?? 0) - dark.rung.t < (dark.rung.long ?? 8) && Math.hypot(dark.rung.at[0] - x, dark.rung.at[2] - z) < reach
// Somebody who stands in the way, so that nobody walks through him: he says so in every picture (feet.js). wide: his radius, y and top: from where to where he reaches.
export const stands = (dark, x, z, wide, y, top) => { (dark.standing ??= []).push({ x, z, wide, y, top, hard: true, stands: true }) }
// The part that keeps all of this. It stands nowhere, and comes before everybody else who lives here.
export function laws(world) {
  let last = null, still = 0, was = null; const dark = () => world.now.dark ??= {}
  return part('laws').state({}).act(({ world: session, t: own }) => {
    const stage = session.audience, d = dark(); if (!stage?.graph) return; const t = clockOf(session, own); if (t === last) return; const dt = last === null ? 0 : hold(t - last, 0, .2); last = t; looksFrom(stage); const hour = world.now.hour ?? 20, h = ((hour % 24) + 24) % 24
    d.now = t; shared.dark = d.lit ? d : null; shared.hour = hour; d.seen ??= seenAt; d.night = d.hush && t - d.hush.t < (d.hush.long ?? 60) ? 0 : awakeAt(world.seed ?? 1, hour); d.stands = d.standing ?? []; d.standing = []; d.watched = Math.round(d.looking ?? 0); d.kind = d.helping ?? 0; const lit = !!d.lamp?.on, [x, , z] = eye.at; still = was && Math.hypot(x - was[0], z - was[1]) < .25 ? still + dt : 0; if (!still) was = [x, z]
    const goal = (lit ? 0 : .15) + (h > OX[0] && h < OX[1] ? .20 : 0) + Math.min(.35, .02 * d.watched) + .25 * (d.looming ?? 0) + (d.followed ? .10 : 0) - (lit && still > 4 ? .25 : 0) - .35 * d.kind; d.dread = h > MORNING[0] && h < MORNING[1] || d.kind >= 1 ? towards(d.dread ?? 0, 0, dt, .4) : (g => g > (d.dread ?? 0) ? Math.min(g, (d.dread ?? 0) + dt / 6) : Math.max(g, (d.dread ?? 0) - dt / 14))(hold(goal))
    if (d.words) d.words = d.words.filter(w => t - w.t < w.long); d.looking = d.looming = d.helping = 0; d.parade ??= null
  })
}
export const lawful = (all, world) => all.emit(laws(world), aloft([[0, 0, 0]]))
// #endregion
