// The picture of the title: a black page, and somebody stands on it. Where the light of the visitor falls there is paper, and on it somebody with a red umbrella. Everywhere else his umbrella is an eye that looks at one.
// The number of the night is the number of those who stand there: in the first one it is one, in the ninety-ninth there are ninety-nine. Everything is drawn here, and nothing is a file.
import { random } from './core.js'
import { INK, PAPER, iris, polygon, stroke, through, umbrella } from './inkpen.js'

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t

// #region layout
// Who stands where on a page of this size: [{ x, y, R, seed }], the nearest one first. x and y are the middle of the umbrella, R is its radius. The first one always stands at the same place. All others are farther away, on a slope, so they stand higher up on the page, and never where the words are.
export function standing(W, H) {
  const tall = W < H, R = tall ? Math.min(.215 * W, .105 * H) : Math.min(.142 * H, .10 * W), first = { x: tall ? .60 * W : .665 * W, foot: tall ? .735 * H : .885 * H, R, seed: 1 }, rng = random('those who stand there'), sky = tall ? .30 * H : .29 * H, list = []
  for (let i = 1; i < 99; i++) { let best = null, far = -1; for (let k = 0; k < 9; k++) { const s = .085 + .50 * rng() ** 2.1, at = { x: mix(tall ? .04 : .36 + .10 * s, tall ? .96 : .985, rng()) * W, foot: mix(sky, first.foot, s ** .72) - (tall ? .12 : .27) * H * (1 - s) ** 2, R: R * s * rng(.92, 1.08), seed: i + 1 }, d = !tall && at.x < .45 * W && at.foot - 5 * at.R < .25 * H ? -1 : Math.min(...[first, ...list].map(q => Math.hypot(q.x - at.x, 1.3 * (q.foot - at.foot)) / (q.R + at.R))); if (d > far) { far = d; best = at } } list.push(best) }
  return [first, ...list].map(q => ({ ...q, y: q.foot - 3.55 * q.R }))
}
// How large the light is.
export const reach = (W, H) => W < H ? .36 * W : .285 * H
// #endregion

// #region somebody
// The body under the umbrella, around the middle of the umbrella, for a radius of 1: a long coat, thin legs, wooden clogs. on: 'paper' shows him black with a few pale lines, 'ink' only his edge.
function body(g, on, seed = 1) {
  const rng = random('body ' + seed), left = through([[-.30, .55], [-.46, .92], [-.50, 1.5], [-.58, 2.1], [-.66, 2.72]], .06), right = through([[.32, .55], [.47, .92], [.49, 1.5], [.60, 2.1], [.70, 2.70]], .06), hem = through([[-.66, 2.72], [-.2, 2.78], [.3, 2.74], [.70, 2.70]], .06), line = (p, w, how) => stroke(g, through(p, .05), w, { color: PAPER, rough: .1, rng, ...how })
  if (on === 'ink') { line([[-.43, 1.02], [-.47, 1.3], [-.50, 1.62], [-.57, 2.1], [-.66, 2.70]], .032, { belly: .35 }); line([[-.65, 2.72], [-.3, 2.785], [.1, 2.77]], .015, { belly: .2 }); line([[-.34, 1.2], [-.38, 1.8], [-.46, 2.5]], .010, { belly: .7 }); line([[-.22, 1.9], [-.25, 2.3], [-.30, 2.66]], .008, { belly: .8 }); line([[.68, 2.68], [.62, 2.3], [.58, 2.0]], .010, { belly: .2 }); line([[-.31, 2.82], [-.27, 3.2], [-.255, 3.44]], .020); line([[-.33, 3.50], [-.17, 3.505], [-.02, 3.50]], .018); return }
  polygon(g, [...left, ...hem, ...right.slice().reverse()], INK); for (const [a, b, c, d] of [[-.32, -.10, -.20, -.08], [.12, .36, .16, .30]]) polygon(g, [[a, 2.6], [b, 2.6], [d, 3.46], [c, 3.46]], INK); for (const x of [-.17, .20]) { polygon(g, [[x - .16, 3.44], [x + .15, 3.44], [x + .16, 3.49], [x - .17, 3.49]], INK); for (const q of [-.10, .07]) polygon(g, [[x + q, 3.48], [x + q + .045, 3.48], [x + q + .045, 3.555], [x + q, 3.555]], INK) }
  line([[-.06, .95], [-.02, 1.6], [-.07, 2.62]], .018); line([[.24, 1.5], [.30, 2.1], [.36, 2.6]], .012); line([[-.34, 1.7], [-.38, 2.2], [-.44, 2.62]], .012); for (let i = 0; i < 9; i++) { const y = .98 + .19 * i; line([[.52 + .02 * i, y], [.38 + .02 * i, y + .02 + .1 * rng()]], .009, { ends: [1, 0], belly: .1 }) } for (let i = 0; i < 4; i++) { g.fillStyle = PAPER; g.beginPath(); g.arc(.035 + .004 * i, 1.15 + .34 * i, .017, 0, TAU); g.fill() }
}
// Below him the ground is wet: some short strokes, and nothing else.
const ground = (g, color, seed) => { const rng = random('wet ' + seed); for (let i = 0; i < 13; i++) { const y = 3.62 + .052 * i + .02 * rng(), w = (.55 - .028 * i) * rng(.5, 1.2), x = .02 + rng(-.22, .22); stroke(g, [[x - w, y], [x, y + .004], [x + w, y]], .017 * rng(.5, 1.1), { color, rough: 0, rng }) } }
// #endregion

// #region picture
export class Picture {
  // sheet(w, h): a canvas to draw on.
  constructor(sheet) { this.sheet = sheet }
  size(W, H, k = 1) {
    if (this.W === W && this.H === H && this.k === k) return; Object.assign(this, { W, H, k, all: standing(W, H) }); const { sheet } = this, [{ R }] = this.all, D = this.D = Math.ceil(2.06 * R * k), disc = f => { const c = sheet(D, D), g = c.getContext('2d'); g.translate(D / 2, D / 2); g.scale(k, k); f(g, R); return c }; this.paper = disc(umbrella); this.iris = disc(iris)
    // Somebody as he is in the light, and as he is without it.
    const as = on => { const c = sheet(2.0 * R * k, 4.6 * R * k), g = c.getContext('2d'); g.scale(k * R, k * R); g.translate(1.0, .15); if (on === 'paper') ground(g, INK, 1); body(g, on, 1); return c }; this.lit = as('paper'); this.dark = as('ink')
    // The edge of the light: strokes that come out of the black and thin out.
    const r = this.r = reach(W, H), e = Math.ceil(2.1 * r * k), c = this.rim = sheet(e, e), g = c.getContext('2d'), rng = random('rim'); g.translate(e / 2, e / 2); g.scale(k, k); for (let i = 0; i < 330; i++) { const a = i / 330 * TAU + rng(-.006, .006), long = (i % 3 ? rng(.03, .10) : rng(.08, .27)) * r; stroke(g, [[1.04 * r * Math.cos(a), 1.04 * r * Math.sin(a)], [(r - .5 * long) * Math.cos(a + .004), (r - .5 * long) * Math.sin(a + .004)], [(r - long) * Math.cos(a), (r - long) * Math.sin(a)]], r * rng(.012, .026), { ends: [1, 0], belly: .02, rough: 0, rng }) }
    this.rain = Array.from({ length: 34 }, () => [rng(), rng(), rng(.4, 1), rng()])
  }
  // How it closes: 1 is wide open, 0 is a line. Only the first one is large enough to have lids.
  eye(g, q, open, look, t) {
    const { D, k } = this, { x, y, R, seed } = q, s = R / this.all[0].R, dx = look[0] - x, dy = look[1] - y, l = Math.max(2.2 * R, Math.hypot(dx, dy)), ax = dx / l, ay = dy / l, main = seed === 1; if (open < .03) { if (main) this.lids(g, q, open); return }
    g.save(); g.translate(x, y); if (main) { const h = [], n = 30, c = 1.10; for (const side of [-1, 1]) for (let i = 0; i <= n; i++) { const u = side * (1 - 2 * i / n), v = 1.30 * open * (1 - Math.abs(u) ** 2.2); h.push([u * c * R, side * v * R * (side < 0 ? 1 : .92)]) } g.beginPath(); h.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.clip() } else g.scale(1, clamp(open))
    g.save(); g.rotate(-.02 * t + seed); g.scale(s, s); g.drawImage(this.iris, -D / k / 2, -D / k / 2, D / k, D / k); g.restore(); const px = .16 * R * ax, py = .16 * R * ay, r = R * (.36 + .015 * Math.sin(t * .8 + seed)); g.fillStyle = INK; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill()
    if (R > 9) { g.fillStyle = PAPER; g.beginPath(); g.ellipse(px + .42 * r * ax - .10 * r, py + .42 * r * ay - .22 * r, .17 * r, .20 * r, 0, 0, TAU); g.fill() } g.restore(); if (main) this.lids(g, q, open)
  }
  lids(g, { x, y, R }, open) { const rng = random('lids'), bow = (h, o) => { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; p.push([x + u * 1.10 * R * (1 + o), y - h * R * (1 - Math.abs(u) ** 2.2)]) } return p }, up = 1.30 * open, near = clamp(1.6 - 1.5 * open); if (near > .02) { stroke(g, bow(up + .02 - .05 * (1 - open), .02), .045 * R * near, { color: PAPER, rng, belly: .4 }); for (const [o, w] of [[.13, .016], [.24, .010]]) stroke(g, bow(up + o, .05), w * R * near, { color: PAPER, rng, belly: .55 }) ; stroke(g, bow(-1.20 * open - .10, -.12), .013 * R * near, { color: PAPER, rng, belly: .6 }) } }
  // t: seconds. look: where all of them look. light: how large the light of the visitor is, from 0 to 1, and lamp: where he holds it. eyes: how wide each of them is open.
  draw(g, { t = 0, look = [0, 0], light = 0, lamp = look, eyes = [1] }) {
    const { W, H, k, D, all, sheet } = this, base = all[0].R, many = eyes.length; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.fillStyle = INK; g.fillRect(0, 0, W, H); void sheet; void D
    for (let i = many - 1; i >= 0; i--) { const q = all[i]; if (q.R > 26 && eyes[i] > .03) { const s = q.R / base; g.globalAlpha = clamp(eyes[i] * 1.5 - .3) * .9; g.drawImage(this.dark, q.x - q.R, q.y - .15 * q.R, 2.0 * base * s, 4.6 * base * s); g.globalAlpha = 1 } this.eye(g, q, eyes[i], look, t) } if (light < .02) return
    // The light: a round piece of paper, and on it whoever stands there.
    const r = this.r * light, [cx, cy] = lamp; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); g.fillStyle = PAPER; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.strokeStyle = INK; for (const [a, b, z, v] of this.rain) { const long = (.10 + .16 * z) * H, y = (b + t * (.9 + .6 * v)) % 1.3 * H - .2 * H, x = a * W; if (Math.abs(x - cx) > r) continue; g.lineWidth = .7 + .9 * z; g.beginPath(); g.moveTo(x, y); g.lineTo(x - .02 * long, y + long); g.stroke() }
    for (let i = many - 1; i >= 0; i--) { const q = all[i], s = q.R / base; if (Math.hypot(q.x - cx, q.y + 1.6 * q.R - cy) > r + 3 * q.R || eyes[i] < .01 && i) continue; g.drawImage(this.lit, q.x - q.R, q.y - .15 * q.R, 2.0 * base * s, 4.6 * base * s); g.save(); g.translate(q.x, q.y); g.rotate(.045 * t + q.seed); g.scale(s, s); g.drawImage(this.paper, -this.D / k / 2, -this.D / k / 2, this.D / k, this.D / k); g.restore() }
    g.restore(); g.save(); g.translate(cx, cy); g.rotate(.03 * Math.sin(t * 7.3) + .02 * Math.sin(t * 11.1)); const e = this.rim.width / k * light * (1 + .008 * Math.sin(t * 9)); g.drawImage(this.rim, -e / 2, -e / 2, e, e); g.restore()
  }
}
// #endregion
