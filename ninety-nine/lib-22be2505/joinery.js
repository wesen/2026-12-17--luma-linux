import { random, point, unit, cross } from './core.js'
import { Heap } from './heap.js'

const TAU = 2 * Math.PI, sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU)
export const lerp = (a, b, t) => a + (b - a) * t, hold = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const between = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), plus = (a, b, k = 1) => a.map((v, i) => v + k * b[i])
export const curve = (P, n = 5) => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((v, q) => .5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t ** 3))) } } return [...out, P.at(-1)] }
export const oval = (n, w, d, x = 0, y = 0, z = 0, power = 2.6, from = 180 / n) => Array.from({ length: n }, (_, i) => { const a = from + 360 * i / n, s = sin(a), c = cos(a), k = (Math.abs(s) ** power + Math.abs(c) ** power) ** (-1 / power); return [x + w * k * s, y, z + d * k * c] })

export const CRAFT = {
  black: { marks: 'plain', tint: 'ink', shade: 'ink', tone: 'black' },          // roofs, fronts below deep eaves, beams, trees at night
  blank: { marks: 'plain', tint: 'sun', shade: 'foam', tone: 'strokes' },          // plaster and paper
  bone: { marks: 'plain', tint: 'sun', shade: 'foam', glow: .5 },          // what catches the last light there is: a face, a dial, the ends of boards
  gray: { marks: 'bark', tint: 'stone', shade: 'slate', tone: 'strokes' },          // boards, straw, rope
  stone: { marks: 'stone', tint: 'stone', shade: 'slate', tone: 'strokes' },
  yellow: { marks: 'lit', tint: 'light', shade: 'light', glow: .85 },          // a lamp behind paper. Flat, as if printed, and yellow only in the districts that are printed with yellow (ninetynine.js). Everywhere else it is paper. 'lit': somebody stands between the two
  gold: { marks: 'plain', tint: '#d9a92e', shade: '#d9a92e', glow: .85 },          // the same yellow everywhere, for the one light on the Heap
  bright: { marks: 'lit', tint: 'sun', shade: 'sun', glow: .85 },          // the same without a color
  red: { marks: 'plain', tint: 'red', shade: 'red', glow: .3 },
}

export const crooked = ({ high = 6, long = 5, eave = 2.4, side = 1.5, front = 0, sag = .2, twist = 0, wobble = .03, from = 0, seed = 1 } = {}) => {
  const rng = random(`crooked ${seed}`), a = TAU * rng(), b = TAU * rng(), c = TAU * rng(), tx = Math.tan(side / 360 * TAU), tz = Math.tan(front / 360 * TAU)
  return ([x, y, z]) => {
    const up = Math.max(0, y - from), t = twist * up / high, C = cos(t), S = sin(t), k = soft(.5 * eave, high, y), bowed = Math.max(-.4, 1 - (x / long) ** 2), w = wobble * soft(0, .5, y)
    return [x * C + z * S + tx * up + w * Math.sin(1.3 * y + .7 * z + a), y - sag * k * bowed + .6 * w * Math.sin(.9 * x + .5 * z + c), z * C - x * S + tz * up + w * Math.sin(1.1 * y + .8 * x + b)]
  }
}

export class Joinery extends Heap {
  face(kind, P, out, ...more) { const n = cross(P[1].map((v, i) => v - P[0][i]), P.at(-1).map((v, i) => v - P[0][i])); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) P = [P[1], P[0], ...P.length > 3 ? [P[3], P[2]] : [P[2]]]; return P.length > 3 ? this.quad(kind, ...P, ...more) : this.tri(kind, ...P) }
  bent(f) { for (const s of this.sheets.values()) { const p = s.position; for (let i = 0; i < p.length; i += 3) { const q = f([p[i], p[i + 1], p[i + 2]]); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2] } } return this }
  made(name = 'built', looks = {}) { const own = {}; for (const k of this.sheets.keys()) own[k] = { ...CRAFT[k.split(' ')[0]], ...looks[k] }; return super.made(name, own) }

  loft(kind, rings, { top = false, low = false } = {}) {
    for (let j = 1; j < rings.length; j++) { const A = rings[j - 1], B = rings[j], n = A.length; let far = 0; for (let i = 0; i < n; i++) { const k = (i + 1) % n, w = Math.max(dist(A[i], A[k]), dist(B[i], B[k])); this.quad(kind, A[i], A[k], B[k], B[i], w, dist(A[i], B[i]), far, 0); far += w } }
    for (const [on, ring, turn] of [[top, rings.at(-1), 0], [low, rings[0], 1]]) if (on) { const m = ring.reduce((s, p) => s.map((v, i) => v + p[i] / ring.length), [0, 0, 0]); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; turn ? this.tri(kind, m, q, p) : this.tri(kind, m, p, q) }) } return this
  }
  long(kind, a, b, w = .12, h = w, n = 4, up = [0, 1, 0]) { for (let i = 0; i < n; i++) this.beam(kind, between(a, b, i / n), between(a, b, (i + 1) / n), w, h, up); return this }
  rope(kind, list, r = .02, sag = .3, sides = 4) { const out = []; for (let i = 1; i < list.length; i++) for (let k = i > 1 ? 1 : 0; k <= 5; k++) { const t = k / 5, p = between(list[i - 1], list[i], t); p[1] -= sag * 4 * t * (1 - t); out.push(p) } return this.pipe(kind, out, r, sides, false) }

  wall(a, b) {
    const l = dist(a, b), d = unit(b.map((v, i) => v - a[i])), n = unit(cross(d, [0, 1, 0])), P = (u, v, w = 0) => a.map((q, i) => q + d[i] * u + (i === 1 ? v : 0) + n[i] * w), h = this
    return { P, out: n, along: d, long: l,
      quad(kind, u0, v0, u1, v1, w = 0) { h.quad(kind, P(u0, v0, w), P(u1, v0, w), P(u1, v1, w), P(u0, v1, w), u1 - u0, v1 - v0, u0, v0); return this },
      tri(kind, p, q, r, w = 0) { h.face(kind, [P(...p, w), P(...q, w), P(...r, w)], n); return this },
      box(kind, u0, v0, u1, v1, w0 = 0, w1 = .05, skip = '') {
        const q = (side, ...p) => skip.includes(side) || h.quad(kind, ...p.map(c => P(...c))); this.quad(kind, u0, v0, u1, v1, w1)
        q('l', [u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]); q('r', [u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1]); q('u', [u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0]); q('d', [u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]); return this
      },
      frame(kind, u0, v0, u1, v1, t = .07, w0 = 0, w1 = .06) { return this.box(kind, u0 - t, v0 - t, u0, v1 + t, w0, w1).box(kind, u1, v0 - t, u1 + t, v1 + t, w0, w1).box(kind, u0, v1, u1, v1 + t, w0, w1, 'lr').box(kind, u0, v0 - t, u1, v0, w0, w1, 'lr') },
    }
  }
  boards(kind, w, u0, v0, u1, v1, n = 6, { lap = .022, lack = 0, slip = 0, seed = 1, out = 0 } = {}) {
    const rng = random(`boards ${seed}`), high = (v1 - v0) / n; for (let i = 0; i < n; i++) {
      const a = v0 + i * high, b = a + high * 1.04, gone = 100 * rng() < lack, k = 100 * rng() < slip ? rng(-.1, .1) : rng(-.008, .008); if (gone) { w.quad('black', u0, a, u1, b, out - .01); continue }
      const P = (u, v, z) => w.P(u, v + k * (u - (u0 + u1) / 2), z); this.quad(kind, P(u0, a, out + lap), P(u1, a, out + lap), P(u1, b, out), P(u0, b, out), u1 - u0, high, u0 + 7 * i, a); this.quad(kind, P(u0, a, out), P(u1, a, out), P(u1, a, out + lap), P(u0, a, out + lap))
    } return this
  }
  planks(kind, w, u0, v0, u1, v1, n = 6, { strip = 'black', lack = 0, seed = 1, out = 0 } = {}) {
    const rng = random(`planks ${seed}`), wide = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * wide; if (100 * rng() < lack) { w.quad('black', a, v0, a + wide, v1, out - .01); continue } const low = v0 + rng() ** 3 * .16; this.quad(kind, w.P(a + .004, low, out), w.P(a + wide - .004, low, out), w.P(a + wide - .004, v1, out), w.P(a + .004, v1, out), v1 - v0, wide, v0, 5 * i) }
    if (strip) for (let i = 1; i < n; i++) w.box(strip, u0 + i * wide - .018, v0, u0 + i * wide + .018, v1, out, out + .022, 'ud'); return this
  }
  lattice(kind, w, u0, v0, u1, v1, { bars = 8, rails = 1, thick = .03, out = .03, deep = .035 } = {}) { for (let i = 0; i <= bars; i++) { const u = lerp(u0, u1, i / bars); w.box(kind, u - thick / 2, v0, u + thick / 2, v1, out - deep, out, 'ud') } for (let i = 1; i <= rails; i++) { const v = lerp(v0, v1, i / (rails + 1)); w.box(kind, u0, v - .018, u1, v + .018, out - deep, out + .012, 'lr') } return this }
  paper(w, u0, v0, u1, v1, { cols = 3, rows = 6, lit = 0, foot = .28, bar = .017, frame = .042, out = 0, torn = [], dark = 'black' } = {}) {
    const a = v0 + frame + foot, b = v1 - frame, l = u0 + frame, r = u1 - frame; w.quad(lit ? 'yellow' : 'blank', l, a, r, b, out - .012); if (foot) w.quad('gray', l, v0 + frame, r, a - .03, out - .006)
    w.box('black', u0, v0, l, v1, out - .02, out + .014, 'ud').box('black', r, v0, u1, v1, out - .02, out + .014, 'ud').box('black', l, b, r, v1, out - .02, out + .014, 'lru').box('black', l, v0, r, v0 + frame, out - .02, out + .014, 'lrd'); if (foot) w.quad('black', l, a - .03, r, a, out + .01)
    for (let i = 1; i < cols; i++) { const u = lerp(l, r, i / cols); w.quad('black', u - bar / 2, a, u + bar / 2, b, out + .004) } for (let i = 1; i < rows; i++) { const v = lerp(a, b, i / rows); w.quad('black', l, v - bar / 2, r, v + bar / 2, out + .005) }
    for (const [i, j] of torn) { const c = [lerp(l, r, (i + .5) / cols), lerp(a, b, (j + .5) / rows)], x = .4 * (r - l) / cols, y = .42 * (b - a) / rows; this.quad(dark, w.P(c[0] - x, c[1] - .5 * y, out - .008), w.P(c[0] + .3 * x, c[1] - y, out - .008), w.P(c[0] + x, c[1] + .7 * y, out - .008), w.P(c[0] - .4 * x, c[1] + y, out - .008)); this.quad('blank', w.P(c[0] - .2 * x, c[1] - 1.7 * y, out + .02), w.P(c[0] + .5 * x, c[1] - 1.5 * y, out + .025), w.P(c[0] + .4 * x, c[1] - .8 * y, out), w.P(c[0] - .3 * x, c[1] - .6 * y, out)) } return this
  }
  cracked(w, u0, v0, u1, v1, { n = 2, off = .5, seed = 1 } = {}) {
    const rng = random(`cracked ${seed}`); for (let i = 0; i < n; i++) { let u = lerp(u0, u1, rng(.1, .9)), v = rng() < .6 ? v1 : v0, a = v === v1 ? 270 : 90; for (let k = 0; k < 4; k++) { const l = rng(.08, .24), e = a + rng(-50, 50), p = [u + l * cos(e), hold(v + l * sin(e), v0, v1)], t = .016 * (1 - k / 5); if (p[0] < u0 || p[0] > u1) break; this.face('black', [w.P(u - t, v, .02), w.P(u + t, v, .02), w.P(p[0] + .6 * t, p[1], .02), w.P(p[0] - .6 * t, p[1], .02)], w.out); [u, v] = p } }
    if (rng() < off) { const c = [lerp(u0, u1, rng(.25, .75)), lerp(v0, v1, rng(.15, .6))], r = [.16 * (u1 - u0) + .05, .13 * (v1 - v0) + .05], m = 7, P = Array.from({ length: m }, (_, i) => { const a = 360 * i / m, k = rng(.7, 1.25); return [hold(c[0] + r[0] * k * cos(a), u0, u1), hold(c[1] + r[1] * k * sin(a), v0, v1)] }); for (let i = 0; i < m; i++) w.tri('black', c, P[i], P[(i + 1) % m], .024); for (let i = -2; i <= 2; i++) w.quad('gray', c[0] + i * r[0] / 3.2 - .012, c[1] - r[1] * .62, c[0] + i * r[0] / 3.2 + .012, c[1] + r[1] * .62, .032); for (let i = -1; i <= 1; i++) w.quad('gray', c[0] - r[0] * .62, c[1] + i * r[1] / 2.4 - .012, c[0] + r[0] * .62, c[1] + i * r[1] / 2.4 + .012, .036) } return this
  }

  tiles(low, high, { n = 24, fine = 4, hollow = .22, thick = .09, lack = 4, seed = 1, ends = true, cols = 6 } = {}) {
    const rng = random(`tiles ${seed}`), across = unit(high(.5).map((v, i) => v - low(.5)[i])), side = unit(low(1).map((v, i) => v - low(0)[i])), out = unit(cross(side, across)), S = (t, s, k = 0) => { const p = between(low(t), high(t), s), q = hollow * 4 * s * (1 - s); return [p[0] + out[0] * k, p[1] + out[1] * k - q, p[2] + out[2] * k] }
    for (let i = 0; i < cols; i++) for (let j = 0; j < fine; j++) { const c = (a, b, k) => S((i + a) / cols, (j + b) / fine, k); this.quad('black', c(0, 0), c(1, 0), c(1, 1), c(0, 1)); this.face('black', [c(0, 0, -thick), c(1, 0, -thick), c(1, 1, -thick), c(0, 1, -thick)], out.map(v => -v)); if (!j) this.face('black', [c(0, 0), c(1, 0), c(1, 0, -thick), c(0, 0, -thick)], [out[0], 0, out[2]]) }
    if (ends) { const f = unit([out[0], 0, out[2]]), r = .36 * dist(low(0), low(1)) / n; for (let i = 0; i <= n; i++) { if (100 * rng() < lack) continue; const c = plus(S(i / n, 0), f, .02), P = a => plus(plus(c, side, r * cos(a)), [0, 1, 0], r * sin(a) + .3 * r); this.face('black', [P(-30), P(30), P(90)], f); this.face('black', [P(90), P(150), P(210)], f); this.face('black', [P(-30), P(90), P(210)], f) } } return this
  }
  ridge(a, b, { high = .3, wide = .22, n = 5, plate = .42 } = {}) {
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const y = k / 3 * high, w = wide * (k % 2 ? .8 : 1); this.beam('black', plus(between(a, b, i / n), [0, y + high / 6, 0]), plus(between(a, b, (i + 1) / n), [0, y + high / 6, 0]), w, high / 3) } this.pipe('black', Array.from({ length: n + 1 }, (_, i) => plus(between(a, b, i / n), [0, high + .02, 0])), .085, 6)
    for (const [p, q] of [[a, b], [b, a]]) { const d = unit(p.map((v, i) => v - q[i])), s = unit(cross([0, 1, 0], d)), c = plus(p, d, .06), P = (x, y, z = 0) => plus(plus(plus(c, s, x * plate), [0, 1, 0], y * plate), d, z), out = [[-.62, -.35], [-.4, .3], [-.62, .95], [-.22, .72], [0, .92], [.22, .72], [.62, .95], [.4, .3], [.62, -.35]]; for (let i = 0; i < out.length; i++) { const [u, v] = [out[i], out[(i + 1) % out.length]]; this.face('black', [P(0, .25, .05), P(...u, .03), P(...v, .03)], d); this.face('black', [P(...u, .03), P(...v, .03), P(...v, -.05), P(...u, -.05)], plus(plus(s, [0, 0, 0]).map(w => w * (u[0] + v[0])), [0, u[1] + v[1] - .5, 0])) } } return this
  }
  thatch({ w = 4.5, d = 3, over = 1.1, eave = 2.3, top = 7, run = 2.2, thick = .55, gable = .72, n = 32, steps = 6, strands = 110, hang = 1, seed = 1, ragged = .07 }) {
    const rng = random(`thatch ${seed}`), W = w + over, D = d + over, bumps = Array.from({ length: n }, () => rng(-1, 1)), at = s => { const y = lerp(eave + thick, top, s), x = lerp(W, run, Math.min(1, s / gable) ** .94), z = lerp(D, .16, s) + .16 * Math.sin(Math.PI * s); return oval(n, x, z, 0, y, 0, lerp(7, 3.4, s)).map(([a, b, c], i) => { const k = 1 + ragged * .16 * bumps[i] * (1 - s); return [a * k, b + ragged * bumps[(i * 5) % n] * (1 - s) * .7, c * k] }) }
    const rings = Array.from({ length: steps + 1 }, (_, i) => at(i / steps)), lip = rings[0].map(([x, y, z]) => [x * (1 - .24 / W), y - thick, z * (1 - .24 / D)]), under = oval(n, w - .1, d - .1, 0, eave + .22, 0, 7); this.loft('black', rings, { top: true }); this.loft('black', [lip, rings[0]]); this.loft('black', [under, lip])
    for (const s of [1, -1]) { const g = gable + .02, y0 = lerp(eave + thick, top, g), y1 = lerp(eave + thick, top, .965), x = s * (run + .02), z = .62 * lerp(D, .16, g); this.face('black', [[x, y0, z], [x, y0, -z], [x, y1, 0]], [s, 0, 0]); for (let i = -2; i <= 2; i++) { const q = i / 3 * z; this.beam('black', [x + .02 * s, y0, q], [x + .02 * s, lerp(y0, y1, 1 - Math.abs(q) / z), q], .04, .03) } this.beam('black', [x + .03 * s, y0, -z], [x + .03 * s, y0, z], .06, .07) }
    for (let i = 0; i < strands; i++) { const f = (i + rng()) / strands * n, k = Math.floor(f) % n, t = f - Math.floor(f), a = between(lip[k], lip[(k + 1) % n], t), b = between(rings[0][k], rings[0][(k + 1) % n], t), p = between(a, b, rng(0, .4)), o = unit([p[0], 0, p[2]]), l = hang * (rng(.1, .22) + .3 * rng() ** 5), s = unit(cross([0, 1, 0], o)), e = rng(.025, .05) * (1 + .55 * (hang - 1)), lie = hang > 1 ? .16 * l * Math.sin(f * 1.7 + seed) : rng(-.02, .02), m = plus(plus(plus(p, [0, 1, 0], -.55 * l), o, rng(-.02, .06)), s, .5 * lie), q = plus(plus(plus(p, [0, 1, 0], -l), o, rng(-.03, .05)), s, lie); if (hang > 1) { this.face('black', [plus(p, s, -e), plus(p, s, e), plus(m, s, .62 * e), plus(m, s, -.62 * e)], o); this.face('black', [plus(m, s, -.62 * e), plus(m, s, .62 * e), q], o); this.face('black', [plus(p, s, -e), plus(p, s, e), plus(m, s, .62 * e), plus(m, s, -.62 * e)], o.map(v => -v)) } else this.face('black', [plus(p, s, -e), plus(p, s, e), q], o) }
    const L = run + .32, m = 5; this.pipe('black', Array.from({ length: 7 }, (_, i) => [lerp(-L, L, i / 6), top + .06, 0]), [.2, .27, .27, .27, .27, .27, .2], 7); for (const y of [.1, -.2]) for (const s of [1, -1]) this.pipe('gray', Array.from({ length: 5 }, (_, i) => [lerp(-L - .1, L + .1, i / 4), top + y + .02, s * (y > 0 ? .2 : .42)]), .035, 4)
    for (let i = 0; i < m; i++) { const x = lerp(-L + .35, L - .35, i / (m - 1)), e = rng(-.06, .06); for (const s of [1, -1]) this.beam('black', [x + s * .05 + e, top - .75, s * .95], [x + s * .05 - e, top + .62 + rng(-.08, .08), -s * .36], .1, .085) } return { at, lip, top }
  }
}
