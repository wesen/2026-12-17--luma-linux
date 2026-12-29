import { aloft, part } from './core.js'
import { clockOf, gaze } from './giants.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))

export const OX = [3, 5], MORNING = [10.5, 13.5]
export function awakeAt(number, hour) {
  const h = ((hour % 24) + 24) % 24, all = lerp(.35, 1, hold((number - 1) / 98) ** .6), row = [[0, 1], [3, 1.05], [5, 1.05], [10, .55], [10.6, 0], [13.4, 0], [14, .12], [16, .34], [20, .78], [24, 1]]; let i = 1; while (i < row.length - 1 && row[i][0] < h) i++
  const much = all * lerp(row[i - 1][1], row[i][1], hold((h - row[i - 1][0]) / (row[i][0] - row[i - 1][0]))), ox = soft(OX[0] - .1, OX[0] + .2, h) * soft(OX[1] + .1, OX[1] - .2, h); return hold(Math.max(much, .8 * ox))
}

export class Waker {
  constructor({ luck = .5, slow = .4 + 2.6 * ((luck * 7.3) % 1) } = {}) { Object.assign(this, { luck, slow, state: 0, dark: 0 }) }
  step(dt, lit, night = 1) { const up = lit < .25 && this.luck <= night; this.dark = up ? this.dark + dt : 0; const goal = up && this.dark > this.slow ? 1 : 0; this.state = goal ? Math.min(1, this.state + dt / 1.4) : Math.max(0, this.state - dt / .45); return this.state }
}

const eye = { at: [0, 1.6, 0], look: [0, 0, -1], high: .55, wide: .9, fog: 95 }
export const seenAt = (x, y, z, r = 0) => { const [a, b, c] = eye.at, dx = x - a, dy = y - b, dz = z - c, d = Math.hypot(dx, dy, dz) || 1e-3; if (d - r > eye.fog) return 0; const on = (dx * eye.look[0] + dy * eye.look[1] + dz * eye.look[2]) / d, off = Math.acos(hold(on, -1, 1)) - Math.atan(r / d), most = Math.hypot(eye.high, eye.wide); return off <= .05 ? 1 : off > most ? 0 : lerp(1, .05, (off - .05) / (most - .05)) * soft(eye.fog, eye.fog * .8, d - r) }
export const unseen = (x, y, z, r = 0) => { const [a, b, c] = eye.at, dx = x - a, dy = y - b, dz = z - c, d = Math.hypot(dx, dy, dz) || 1e-3; return Math.acos(hold((dx * eye.look[0] + dy * eye.look[1] + dz * eye.look[2]) / d, -1, 1)) - Math.atan(r / d) > Math.hypot(eye.high, eye.wide) }
export const inPicture = (x, y, z, edge = .15) => { const [a, b, c] = eye.at, [p, q, r] = eye.look, h = Math.hypot(p, r) || 1e-3, dx = x - a, dy = y - b, dz = z - c, ahead = dx * p + dy * q + dz * r; return ahead > 0 && Math.abs(dz * p - dx * r) / h < ahead * (Math.tan(eye.wide) + edge) && Math.abs(dy - q * ahead) / h < ahead * (Math.tan(eye.high) + edge) }
export const visitor = () => eye          // where he stands and where he looks, for whoever has to know more than whether he sees something (feel.js)
const looksFrom = stage => { const g = gaze(stage), from = g.from ?? [0, 1.6, 0], look = g.look, m = stage.camera?.matrixWorld?.elements, d = look ? look.map((v, k) => v - from[k]) : m ? [-m[8], -m[9], -m[10]] : [0, 0, -1], l = Math.hypot(...d) || 1, lens = stage.camera?.fov ?? 58; eye.at = [...from]; eye.look = d.map(v => v / l); eye.high = lens * Math.PI / 360; eye.wide = Math.atan(Math.tan(eye.high) * (stage.camera?.aspect ?? 1.6)) }

export const shared = { dark: null, hour: null }

export const looks = (dark, many = 1) => { dark.looking = (dark.looking ?? 0) + many }, looms = (dark, much = 1) => { dark.looming = Math.max(dark.looming ?? 0, much) }, helps = (dark, much = 1) => { dark.helping = Math.max(dark.helping ?? 0, much) }
export function writes(dark, word, at, { loud = .5, long = 1.2, lean = 0, size = null } = {}) { if (dark.gilded) return; const list = dark.words ??= []; list.push({ word, at: [...at], loud, t: dark.now ?? 0, long, lean, size }); list.sort((a, b) => b.loud - a.loud); list.length = Math.min(3, list.length) }
export function shows(dark, key, at, { r = .5, shape = 'circle', reach = 30 } = {}) { const list = dark.cuts ??= []; if (list.length < 8 && !list.some(q => q.key === key)) list.push({ key, at: [...at], r, shape, reach }) }
export const boundAt = (dark, x, y, z) => dark.bound?.some(([a, b, c, r]) => Math.hypot(a - x, .5 * (b - y), c - z) < r) ? 1 : 0, hears = (dark, x, z, reach = 45) => !!dark.rung && (dark.now ?? 0) - dark.rung.t < (dark.rung.long ?? 8) && Math.hypot(dark.rung.at[0] - x, dark.rung.at[2] - z) < reach
export const stands = (dark, x, z, wide, y, top) => { (dark.standing ??= []).push({ x, z, wide, y, top, hard: true, stands: true }) }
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
