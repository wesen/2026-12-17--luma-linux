// What all lenses of the game view share: how a line, a loop and a small plate are drawn over the picture, and what a lens can ask about the world (Kit).
import { walk as visit } from './reverie.js'
import { cellAt, isLand, isWater } from './glance.js'
import { pageOf, boxOf, thingOf } from './logbook.js'

export const INK = '#1d1838', PAPER = '#fffdf4', SUN = '#ffc04a', PINK = '#ff7fae', RED = '#d23a22', TEAL = '#7fe0d6'
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, plural = (n, one, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

// ---------------------------------------------------------------- how it is drawn

// Every line has a dark one below it, so that it can be read over a bright picture and over a dark one.
// fade: the heights in the picture between which the line comes into being.
export const inked = (g, wide, color, path, { dash = null, halo = 2.6, alpha = 1, fade = null } = {}) => { g.save(); g.globalAlpha *= alpha; if (dash) g.setLineDash(dash); for (const [w, s] of [[wide + halo, INK], [wide, color]]) { g.lineWidth = w; g.strokeStyle = s; if (fade) { const q = g.createLinearGradient(0, fade[0], 0, fade[1]); q.addColorStop(0, s + '00'); q.addColorStop(1, s); g.strokeStyle = q } g.beginPath(); path(g); g.stroke() } g.restore() }
// A closed line around some points of the paper, as a hand would draw it: the hull of the points, a little larger, with round corners.
export function hullOf(points, room = 7) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = list => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q) } h.pop(); return h }, hull = [...half(p), ...half([...p].reverse())], c = [0, 1].map(k => hull.reduce((s, q) => s + q[k], 0) / hull.length)
  return hull.map(q => { const d = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [q[0] + (q[0] - c[0]) / d * room, q[1] + (q[1] - c[1]) / d * room] })
}
export const round = (g, p) => { const n = p.length; if (n < 3) return; const mid = i => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2]; g.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(p[i][0], p[i][1], ...mid(i)); g.closePath() }

// What a lens gets.
export class Kit {
  constructor(walk) { this.walk = walk; this.W = this.H = 1 }
  get stage() { return this.walk.stage }
  get graph() { return this.walk.actor.who.graph }
  get session() { return this.walk.session }
  get world() { return this.walk.world }
  get level() { return this.stage.settings.water ?? -99 }
  get eye() { const { at } = this.walk; return this.stage.eyes?.from ?? [at.x, at.y, at.z] }
  get ground() { return this.floor ??= this.walk.height }
  // Where a point of the world appears, in pixels, and how far away it is. Behind the camera, that is below zero.
  paper(p) { const [u, v, far] = this.stage.onPaper(p); return [u * this.W, v * this.H, far] }
  // The last answer of the glance: who is in the picture, and how much of it.
  get sees() { return this.walk.sees }
  // Does something stand in front of this point? Gives the number of whoever it is, or null. margin: how many meters nearer it has to be.
  before([x, y, far], margin = 1.2) { const seen = this.sees?.seen; if (!seen || performance.now() - seen.at > 1500) return null; const k = cellAt(seen, x / this.W, y / this.H); return k < 0 || seen.far[k] > far - margin - .04 * far ? null : seen.who[k] }
  who(number) { if (isLand(number)) return 'the land'; if (isWater(number)) return 'the water'; const node = this.sees?.who.get(number), thing = node && thingOf(node.node ?? node); return thing ? nameOf(thing).toLowerCase() : 'something' }
  // Some corners of a thing on the paper, for a line around it. Each thing is measured once, and then only its frame is asked again.
  corners(node, most = 260) {
    // For what has grown, a body as high and as wide stands in: rings of points around its axis.
    if (node.grown) { const { matrix: m, high, low, wide } = node, out = []; for (const [t, r] of [[0, .3], [.25, .7], [.5, 1], [.75, .85], [1, .25]]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, q = this.paper([m[12] + r * wide * Math.cos(a), m[13] + low + t * (high - low), m[14] + r * wide * Math.sin(a)]); if (q[2] > .15) out.push(q) } return out }
    const known = this.known ??= new WeakMap(); let list = known.get(node)
    if (!list) { const pieces = []; visit(node, n => { if (n.shape && n.paint.marks !== 'beam') pieces.push(n) }); const each = Math.max(2, Math.floor(most / Math.max(1, pieces.length))), some = pieces.length > most / 2 ? pieces.filter((_, i) => i % Math.ceil(pieces.length / (most / 2)) === 0) : pieces; list = some.map(n => { const p = n.shape.mesh().position, count = p.length / 3, step = Math.max(1, Math.floor(count / each)), out = []; for (let i = 0; i < count; i += step) out.push([p[3 * i], p[3 * i + 1], p[3 * i + 2]]); return [n, out] }); known.set(node, list) }
    const out = []; for (const [n, points] of list) { const m = n.matrix; for (const [x, y, z] of points) { const q = this.paper([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]); if (q[2] > .15 && Number.isFinite(q[0])) out.push(q) } } return out
  }
  // The line around what one sees of a thing: out of the glance comes its largest piece that hangs together, and inside of it the corners of its surfaces are looked up. Without a glance, or for something small, all corners count.
  outline(node, room = 9) {
    const all = this.corners(node), { seen, who } = this.sees ?? {}; if (!seen || performance.now() - seen.at > 1500) return hullOf(all, room)
    if (this.traced?.seen !== seen) { const mine = new Map(); for (const [id, n] of who) { const t = n && thingOf(n.node ?? n)?.node; if (t) mine.set(id, t) } this.traced = { seen, mine, pieces: new Map() } }
    const { mine, pieces } = this.traced, { wide, high } = seen; if (!pieces.has(node)) {
      const own = new Uint8Array(wide * high); let best = []; for (let k = 0; k < own.length; k++) if (mine.get(seen.who[k]) === node) own[k] = 1
      for (let k = 0; k < own.length; k++) { if (own[k] !== 1) continue; const list = [k]; own[k] = 2; for (let q = 0; q < list.length; q++) { const x = list[q] % wide, y = (list[q] - x) / wide; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, n = Y * wide + X; if (X >= 0 && Y >= 0 && X < wide && Y < high && own[n] === 1) { own[n] = 2; list.push(n) } } } if (list.length > best.length) best = list } pieces.set(node, best)
    }
    const cells = pieces.get(node); if (cells.length < 5) return hullOf(all, room); const near = new Uint8Array(wide * high), X = this.W / wide, Y = this.H / high; for (const k of cells) { const x = k % wide, y = (k - x) / wide; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && y + b >= 0 && x + a < wide && y + b < high) near[(y + b) * wide + x + a] = 1 }
    const inside = all.filter(([x, y]) => { const i = Math.floor(x / X), j = Math.floor(y / Y); return i >= 0 && j >= 0 && i < wide && j < high && near[j * wide + i] }); return hullOf([...inside, ...cells.map(k => [(k % wide + .5) * X, (Math.floor(k / wide) + .5) * Y])], room)
  }
  // What stands on the picture already: the compass, the hour, the buttons and the card. Plates keep off them.
  get taken() { const now = performance.now(); if (now - (this.looked ?? -1e9) > 400) { this.looked = now; const { walk } = this, b = walk.house.getBoundingClientRect(); this.full = [walk.compass, walk.dial.el, walk.belt, walk.lenses.card, walk.lenses.row, ...walk.news.children, ...walk.hint.classList.contains('on') ? [walk.hint] : []].map(n => n.getBoundingClientRect()).filter(q => q.width).map(q => [q.left - b.left, q.top - b.top, q.width, q.height]) } return this.full }
  // A word on a small plate. It stays inside the picture, and makes room for those that were written before it. sign: a black shape in front of the words.
  tag(g, words, x, y, { size = 14, align = 'center', color = INK, ground = PAPER, bold = true, small = null, room = true, sign = null } = {}) {
    const big = `${bold ? 700 : 500} ${size}px Syne, sans-serif`, fine = `500 ${size - 1}px Literata, serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = big; const w1 = words ? g.measureText(words).width : 0; g.font = fine; const w2 = small ? g.measureText(small).width : 0, h = (words ? size + 9 : 6) + (small ? size + 5 : 0) + (sign && !(words && small) ? 8 : 0), i = sign ? h - 6 : 0, w = Math.max(w1, w2) + 16 + (sign ? i + 2 : 0); let a = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, b = y - h / 2
    a = clamp(a, 6, Math.max(6, this.W - w - 6)); b = clamp(b, 6, this.H - h - 6); // Upwards first. Whoever has met the upper edge goes downwards from there, and does not turn again.
    let down = false; if (room) for (let k = 0; k < 16; k++) { const o = this.boxes.find(q => a < q[0] + q[2] + 3 && a + w + 3 > q[0] && b < q[1] + q[3] + 3 && b + h + 3 > q[1]); if (!o) break; b = down ? o[1] + o[3] + 5 : o[1] - h - 5; if (b < 4) { down = true; b = o[1] + o[3] + 5 } } b = clamp(b, 6, this.H - h - 6); this.boxes.push([a, b, w, h])
    g.fillStyle = ground; g.fillRect(a, b, w, h); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(a, b, w, h); let l = a + 8, t = b + (sign && !(words && small) ? 4 : 0); if (sign) { const [vx, vy, s] = boxOf(sign).split(' ').map(Number), path = (this.shapes ??= new Map()).get(sign) ?? this.shapes.set(sign, new Path2D(sign)).get(sign); g.save(); g.translate(a + 5, b + 3); g.scale(i / s, i / s); g.translate(-vx, -vy); g.fillStyle = INK; g.fill(path, 'evenodd'); g.restore(); l += i + 2 }
    g.fillStyle = color; if (words) { g.font = big; g.fillText(words, l, t + 5 + size / 2); t += size + 5 } if (small) { g.font = fine; g.fillStyle = words ? '#5b5478' : INK; g.fillText(small, l, t + 4 + size / 2) } return [a, b, w, h]
  }
  // A circle on the ground, around a point, in meters.
  circle(g, [x, z], r, color, wide = 1.5, how) { const f = this.ground, n = 22, p = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, X = x + r * Math.cos(a), Z = z + r * Math.sin(a); return this.paper([X, Math.max(f(X, Z), this.level) + .04, Z]) }); if (p.some(q => q[2] < .3)) return; let area = 0, edge = 0; p.forEach((q, i) => { const o = p[(i + 1) % n]; area += q[0] * o[1] - o[0] * q[1]; edge += Math.hypot(o[0] - q[0], o[1] - q[1]) }); if (6.28 * Math.abs(area) < .16 * edge * edge || edge > 2 * this.W) return; inked(g, wide, color, g => round(g, p), how) }          // a ring that one sees from its edge would only be a line
  // Which point of the picture does the reader mean? The pointer, or the middle if he looks around with it.
  get aim() { const { aim, house } = this.walk; if (!aim) return [this.W / 2, this.H / 2]; const b = house.getBoundingClientRect(); return [aim[0] - b.left, aim[1] - b.top] }
}
export const nameOf = thing => thing.title ?? pageOf(thing.name)?.title ?? thing.name.replace(/ spot$/, '')
export const where = a => Math.abs(a) < .5 ? 'ahead' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'to your left' : 'to your right'
// A line on the ground, through points [x, y, z] of the world. What stands in front of it hides it, piece by piece. Where nobody can see it, it is drawn thin, if behind says so. shift: how far above the points.
export function ground(k, g, points, wide, color, { dash = null, near = 0, far = 80, alpha = 1, shift = .06, behind = .16 } = {}) {
  const [ex, ey, ez] = k.eye, runs = []; let run = null; for (const [x, y, z] of points) {
    const d = Math.hypot(x - ex, z - ez), p = d < far && d >= near ? k.paper([x, y + shift, z]) : null; if (!p || p[2] < .35 || p[0] < -k.W || p[0] > 2 * k.W || p[1] > 3 * k.H) { run = null; continue }
    const hidden = k.before(p, 1.6) !== null; if (!run || run.hidden !== hidden || run.points.length > 5) { const last = run?.points.at(-1); run = { hidden, points: last ? [last] : [], d }; runs.push(run) } run.points.push(p); void ey
  }
  for (const { hidden, points: P, d } of runs) { if (P.length < 2 || hidden && !behind) continue; const fades = clamp(1.25 - d / far); inked(g, hidden ? 1 : wide * clamp(16 / Math.max(6, d), .35, 1.5), color, g => { g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]) }, { dash: hidden ? [2, 6] : dash, halo: hidden ? 0 : 2.4, alpha: alpha * fades * (hidden ? behind * 2 : 1) }) }
}
