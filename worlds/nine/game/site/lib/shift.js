// What time is here, and what the visitor carries: the shift, the hand lamp, and how quiet he is.
//   world.now.dark = { lamp: { on, at, to, reach, cone }, flare, calm, noise, lit(x, y, z) }
// Whoever lives here reads it (tenants.js), and so does the look (gloom.js). Nobody has to have it: DARK is a quiet dark without a visitor.
import { darkness } from './gloom.js'
import { ninetynine } from './ninetynine.js'
import * as all_ from './gloom.js'
import { SET } from './settings.js'
import { leadsOf } from './alive.js'
import { WINDOW } from './folded.js'
import { oldHour } from './nights.js'
import { INK, PAPER } from './inkpen.js'

const given = { ...all_ }          // the look may say itself what the hour means, and what a quiet dark is
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, share = (rate, dt) => 1 - Math.exp(-rate * dt), DEGREE = 180 / Math.PI

// #region shift
// A night has the 24 hours of the engine, and takes twelve minutes: an hour is half a minute. One arrives in the last light, a little after two in the afternoon. It is dark after a minute, the paper turns red after six and a half, and after ten a cock crows.
export const SHIFT = { pace: 30, from: 14.2, passing: [10.5, 13.5], sings: 1.35 }
// Every night is white: flat black on white paper, as bright as day. So one arrives with a lantern that does not burn, because by its light everybody here is only a thing. If this is false, the nights are black again, and it burns from the beginning.
export const WHITE = true
// The great lamp runs on a rail below the ceiling, from the north wall to the south wall. Gives what a place calls its sun: the turn, the height, and how strong it is.
const own = hour => {
  const [a, b] = SHIFT.passing, u = 2 * (((hour % 24) + 24) % 24 - a) / (b - a) - 1; if (u < -1 || u > 1) return [-38, 40, 0]
  const x = 58, y = 316, z = 470 * u, l = Math.hypot(x, y, z); return [Math.atan2(x, -z) * DEGREE, Math.asin(y / l) * DEGREE, soft(1, .90, Math.abs(u))]
}
export const passing = given.passing ?? own
// How long is it still until the great lamp comes, in hours? Below 0 it is there.
export const until = hour => { const [a, b] = SHIFT.passing, h = ((hour % 24) + 24) % 24; return h > a && h < b ? -1 : (a - h + 24) % 24 }
// #endregion

// #region print
// How the pictures are printed, as the visitor likes it. 1 is usual, 0 nothing, 2 twice as much: how light the dark is, how wide the lines are, how dense the strokes, how much color what lives has, and how far a light runs over its edges.
const STORE = 'ninety-nine-print', USUAL = { light: 1, lines: 1, strokes: 1, color: 1, glow: 1 }
export const PRINT = { ...USUAL, ...(() => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} } })() }
export const setPrint = more => { Object.assign(PRINT, more ?? USUAL); try { localStorage.setItem(STORE, JSON.stringify(PRINT)) } catch {} }
// #endregion

// #region dark
export const DARK = given.DARK ?? Object.freeze({ lamp: { on: false, at: [0, 0, 0], to: [0, 0, -1], reach: 26, cone: .8 }, flare: 0, calm: 1, noise: 0, lit: () => 0 })
export const darkOf = world => world.now?.dark ?? DARK
// The light in the small house on the top of the Heap. One sees it from everywhere.
const smallLight = world => { const w = world.wonders?.find(w => w.key === 'smalllight'); return w ? [w.at[0], (w.y ?? world.tables.height.at(...w.at)) + WINDOW, w.at[1]] : null }
// The look of a night: ink on paper, in a valley whose ridges belong to its number (ninetynine.js). What the visitor carries is a lantern of paper. It shines to all sides, but not far.
export function darkened(world, where) {
  world.now.dark ??= darkness(); world.now.dark.leads ??= leadsOf(world); Object.assign(world.now.dark.lamp, { reach: 5, cone: -9 }); const g = ninetynine({ seed: world.seed ?? world.options?.seed ?? 1, dark: () => world.now.dark, ways: () => world.trails?.all ?? [], heap: world.options?.water ?? 0, beacon: () => smallLight(world) })          // the look reads the state itself, once for every picture
  world.now.dark.print = PRINT; world.gloom = g; return where.gloom(g).day(() => world.now.hour, { sun: hour => { const [turn, high, much] = passing(hour); return [turn, high, WHITE ? 1 : much] } }).motes(0).quiet()          // quiet: a place has a little wind and small waves by itself, and this valley has neither
}
// #endregion

// #region lamp
// The hand lamp. It hangs from the hand: a little to the right, below the eyes, it sways with the steps, and it comes a moment after the eyes when one turns.
export class HandLamp {
  constructor(walk) { Object.assign(this, { walk, on: !WHITE, power: 0, phase: 0, pace: 0, swing: 0, since: 0, last: null, turn: null, tilt: 0, run: 0 }) }
  get dark() { return this.walk.world.now?.dark ?? null }
  toggle(on = !this.on) { if (on === this.on) return; this.on = on; this.since = 0; this.walk.actor.touch() }
  step(dt) {
    const { dark, walk } = this, v = walk.at; if (!dark || !v || !dt) return
    const { last } = this, far = last ? Math.hypot(v.x - last[0], v.z - last[1]) : 0, went = far < 3 ? far : 0; this.last = [v.x, v.z]; const pace = went / dt; this.pace += (pace - this.pace) * share(7, dt); this.phase += went * 2.05; this.since += dt
    if (SET.rests && this.on && this.since > 60) walk.light_(false)
    const go = SET.calm ? 0 : clamp(this.pace / 2.6), bend = (a, b) => { const d = (a - b) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d }
    this.turn ??= v.turn; const lag = bend(v.turn, this.turn); this.turn += lag * share(9, dt); this.tilt += (v.tilt - this.tilt) * share(8, dt); this.swing += ((SET.calm ? 0 : -1.2 * lag) - this.swing) * share(5, dt)
    const s = Math.sin(this.phase), side = .30 + .055 * go * s + .10 * this.swing, low = -.46 + .035 * go * Math.abs(Math.cos(this.phase)), a = this.turn + .035 * go * s, t = this.tilt - .05 + .03 * go * Math.cos(2 * this.phase)
    const f = [Math.sin(v.turn), Math.cos(v.turn)], at = [v.x + f[0] * .35 - f[1] * side, v.y + low, v.z + f[1] * .35 + f[0] * side], to = [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)]
    // Switched on, it needs a moment, and flickers once. Switched off, it is gone.
    dark.still = SET.calm; const want = this.on ? SET.calm ? 1 : this.since < .05 ? .7 : this.since < .11 ? .1 : 1 : 0; this.power += (want - this.power) * share(this.on ? 40 : 26, dt); if (this.power < .004) this.power = 0
    Object.assign(dark.lamp, { on: this.power > .02, at, to, power: this.power, dim: .45 * (dark.moths ?? 0) })          // the moths that sit on it take up to a third of its light
    // Whoever wades leaves a ring in the water with every step, and one more when he goes in.
    const F = walk.feet_, level = walk.stage.settings.water, wades = !!F && !F.air && walk.mode === 'walk' && Number.isFinite(level) && F.y < level - .03; this.waded = (this.waded ?? 0) + went; if (dark.ring && wades && (this.waded > .72 || !this.wet)) { this.waded = 0; dark.ring(v.x, v.z, clamp(.45 + .2 * this.pace, .4, 1.4)) } this.wet = wades
    // Whoever stands still without a lamp, or with a red one (gifts.js), gets quiet, within eight seconds. Whoever runs is heard.
    const bright = this.on && !(dark.lamp.red > .5), still = this.pace < .12 && !bright; dark.calm = clamp(dark.calm + dt * (still ? 1 / 8 : bright ? -1.2 : -.45)); const loud = clamp((this.pace - .8) / 4.6) + (walk.feet_?.air ? .3 : 0); dark.noise += (clamp(loud) - dark.noise) * share(loud > dark.noise ? 5 : .7, dt)
  }
}
// #endregion

// #region line
// Which hour is it? One sign in the corner says it, as clocks said it here for hundreds of years, and a thin line below it says how far the hour has gone. The hour of the ox gets a black field.
export function shiftLine(canvas, hour, bright = false) {
  const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!W) return; if (canvas.width !== Math.round(W * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k) }
  const g = canvas.getContext('2d'), { key, sign, name } = oldHour(hour), ox = key === 'ox', [ink, edge] = bright ? [INK, PAPER] : [PAPER, INK], h = ((hour % 24) + 24) % 24, gone = h % 2 / 2; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (ox) { g.fillStyle = edge; g.fillRect(0, 0, W, W + 4) }
  g.font = `400 ${W - 8}px Cut,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = edge; g.strokeText(sign, W / 2, W / 2 + 2); g.fillStyle = ink; g.fillText(sign, W / 2, W / 2 + 2); g.fillStyle = edge; g.fillRect(W / 2 - 2, W + 8, 4, H - W - 8); g.fillStyle = ink; g.fillRect(W / 2 - .75, W + 9, 1.5, Math.max(1, (H - W - 10) * (1 - gone))); if (canvas.said !== key) { canvas.said = key; canvas.setAttribute('aria-label', name ?? key) }
}
// #endregion
