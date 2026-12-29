// When it is too much (dread is 1): nothing bad happens. The page turns black, and there is one eye in it, as large as the page. It opens, looks at the visitor for a while, and shuts. Then he stands at the station again, with a light in his hand.
//   new Fright(walk).step(dt)        begins by itself and ends by itself
import { el, calm } from './lab.js'
import { random } from './core.js'
import { INK, PAPER, iris, polygon, stroke } from './inkpen.js'
import { SET } from './settings.js'

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, AT = .985, LONG = 6.4
const sheet = (w, h) => el('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })
// The lids and the skin around them: lines that begin at the edge of the eye and go farther and farther out, close at first. open: how wide it is. c: half its width.
function skin(R, c, open) {
  const lines = [], bow = (h, k, o) => { const p = []; for (let i = 0; i <= 26; i++) { const s = i / 13 - 1; p.push([s * c * (1 + o), -.05 * R * s - h * (1 - Math.abs(s) ** k) * (1 + .10 * s)]) } return p }, up = .95 * R * open, low = .80 * R * open; let far = 0
  for (let i = 0; i < 15; i++) { lines.push({ line: bow(up + far, 2.05 + .02 * i, .012 * i), wide: i === 0 ? .034 : i === 2 ? .017 : .0085 - .00025 * i, belly: .35 + .02 * i }); far += R * (.030 + .010 * i * (i % 4 === 3 ? 1.7 : .8)) } far = 0
  for (let i = 0; i < 11; i++) { lines.push({ line: bow(-low - far, 2.25, .012 * i - .03), wide: i === 0 ? .015 : .0072 - .0003 * i, belly: .62 - .02 * i }); far += R * (.040 + .015 * i) } return { lines, up: bow(up, 2.05, 0), low: bow(-low, 2.25, 0) }
}
export class Fright {
  constructor(walk) { this.walk = walk; this.on = null; this.full = 0 }
  step(dt) {
    const { walk } = this, dark = walk.world?.now?.dark; if (!dark || !walk.welcomed) return; if (this.on) { this.goes(dt, dark); return } this.full = (dark.dread ?? 0) > AT && walk.mode === 'walk' && !walk.papers && !walk.shows ? this.full + dt : 0; if (this.full > .8) this.begins()
  }
  begins() {
    const { walk } = this; this.full = 0; this.on = { t: 0, put: false }; walk.fold(); walk.lead_(false); walk.sit(false); this.canvas = el('canvas', { class: 'n-fright', role: 'img', 'aria-label': 'Black. One eye, as large as the page.' }); walk.house.append(this.canvas); const W = this.W = walk.house.clientWidth, H = this.H = walk.house.clientHeight, k = this.k = Math.min(1.4, devicePixelRatio || 1); this.canvas.width = Math.round(W * k); this.canvas.height = Math.round(H * k)
    const R = this.R = Math.min(.40 * H, .36 * W), D = Math.ceil(2.04 * R * k), c = this.disc = sheet(D, D), g = c.getContext('2d'); g.translate(D / 2, D / 2); g.scale(k, k); iris(g, R)
  }
  goes(dt, dark) {
    const { on, walk } = this; on.t += dt; dark.dread = Math.min(dark.dread ?? 0, on.put ? 0 : 1); if (calm || SET.calm) { if (!on.put) this.puts(); if (on.t > 2.2) this.ends(); return } this.draw(on.t)
    if (on.t > LONG - 1 && !on.put) this.puts(); if (on.t > LONG - 1) this.canvas.style.opacity = clamp((LONG - on.t) / 1); if (on.t > LONG) this.ends(); void walk
  }
  // Back to where he got off.
  puts() { const { walk } = this, { at: [x, z], turn } = walk.world.start, first = walk.world.vistas?.find(v => v.key === 'arrival'), [X, Z] = first ? [first.from[0], first.from[2]] : [x, z]; this.on.put = true; Object.assign(walk.at, { x: X, z: Z, y: walk.floor(X, Z, 1e9) + walk.wish.high, turn: first ? Math.atan2(first.look[0] - X, first.look[2] - Z) : turn * Math.PI / 180, tilt: 0 }); walk.way = { x: 0, y: 0, z: 0 }; walk.light_(true); walk.actor.touch() }
  ends() { this.canvas?.remove(); this.canvas = null; this.on = null; this.walk.hold() }
  draw(t) {
    const { canvas, W, H, k, R, disc } = this, g = canvas.getContext('2d'), x = W / 2, y = .49 * H, c = 1.42 * R, D = disc.width / k; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, W, H); if (t < .55) return
    const blink = 1 - soft(3.55, 3.62, t) * (1 - soft(3.68, 3.80, t)), open = soft(.55, 1.9, t) * blink * (1 - soft(4.75, 5.15, t)), dx = .5 * Math.sin(2.1 * Math.max(0, t - 2)) * (1 - soft(2.9, 3.2, t)), { lines, up, low } = skin(R, c, Math.max(.012, open)); if (t > 5.2) return
    g.save(); g.translate(x, y); g.save(); g.beginPath(); [...up, ...[...low].reverse()].forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.clip(); g.fillStyle = PAPER; g.fillRect(-c, -1.2 * R, 2 * c, 2.4 * R); const ex = .16 * R * dx; g.save(); g.translate(ex, 0); g.rotate(-.02 * t); g.drawImage(disc, -D / 2, -D / 2, D, D); g.restore(); g.fillStyle = INK; g.beginPath(); g.arc(ex * 1.3, 0, R * (.34 - .06 * soft(3.8, 4.3, t) + .01 * Math.sin(3 * t)), 0, TAU); g.fill()
    // In it stands somebody small, with a light: the visitor.
    g.fillStyle = PAPER; g.beginPath(); g.arc(ex * 1.3 - .05 * R, .02 * R, .035 * R, 0, TAU); g.fill(); polygon(g, [[ex * 1.3 + .012 * R, .16 * R], [ex * 1.3 + .02 * R, .02 * R], [ex * 1.3 + .035 * R, -.03 * R], [ex * 1.3 + .05 * R, .02 * R], [ex * 1.3 + .058 * R, .16 * R]], '#2a2826'); const rng = random('lid'); for (let i = 0; i < 90; i++) { const s = 2 * (i + .5) / 90 - 1, h = .95 * R * open * (1 - Math.abs(s) ** 2.05) * (1 + .1 * s); stroke(g, [[s * c, -.05 * R * s - h - 2], [s * c + rng(-1, 1), -.05 * R * s - h + R * rng(.05, .15) * open]], R * .009, { ends: [1, 0], belly: .05, rough: 0, rng }) } g.restore()
    const same = random('skin'), shown = soft(.6, 1.6, t); lines.forEach(({ line, wide, belly }, i) => stroke(g, line, wide * R * clamp(1.6 * shown - .04 * i), { color: PAPER, belly, ends: [.05, .05], rough: .05, rng: same })); g.restore()
  }
  end() { this.canvas?.remove(); this.on = null }
}
