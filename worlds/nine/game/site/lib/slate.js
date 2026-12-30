// Where the marks of this building stand (marks.js): on a wall that comes with them, on a plate that lies on the ground, or as a thin sheet for a wall that is there already.
// Marks and wall are one surface. So the pen draws no outline around a scratch, and in the dark one sees nothing of it. Glowing chalk has its light in its color.
//   scrawl(markOn(trace))              a piece of wall with the drawing on it, as large as it has to be
//   scrawl(sign('water'), { wide: 2, high: 2.2 })
//   onto(sign('water'))                only the drawing, for a wall that is there. The spot is the foot of the wall, and the wall lies behind it, towards -z
//   inks(printed(94, { high: 12 }))    the bare sheet, for somebody who builds surfaces of his own
import { part, noise, clamp } from './core.js'
import { shape, Sheet } from './shapes.js'
import { drawing } from './marks.js'

// #region inks
// What an ink is made of, in the colors of the palette. The people have a nail and chalk, and by lamp both are black. Only crushed valves have a color.
const COLOR = { nail: 'ink', chalk: 'ink', dark: 'dark', black: 'ink', print: 'foam@.16', bright: 'foam', rim: 'foam', wall: 'stone', faint: 'slate', glow: 'mint@.75', light: 'light@.9' }, LIST = ['stone', ...new Set(Object.values(COLOR))].filter((c, i, l) => l.indexOf(c) === i), of = ink => LIST.indexOf(COLOR[ink] ?? 'ink')
const paint = (s, share, k, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < LIST.length; j++) share.push(j === k ? 1 : 0) }
// Whoever scratches concrete breaks it open: beside the black line it is white. Without this rim a line gets lost in the strokes of the pen. A nail and chalk have one, and a small letter has a small one.
const RIM = { nail: 1, chalk: 1, dark: .6 }, rimOf = q => q.fill || !RIM[q.ink] || q.w > .3 ? 0 : RIM[q.ink] * clamp(.5 * q.w, .004, .016), bold = q => q.fill || q.dot || !(q.ink in RIM || q.ink === 'glow') ? q.w : q.w * (1.7 - .7 * clamp(q.w / .12, 0, 1))
// All strokes as flat pieces. to(x, y, out) says where a point of the drawing lies. Whatever is drawn later lies a hair above what was drawn before.
function lay(s, share, d, to, { from = .004, step = .0006 } = {}) {
  const all = d.strokes.map(q => ({ ...q, w: bold(q) })), rims = all.filter(q => rimOf(q)).map(q => ({ ...q, w: q.w + 2 * rimOf(q), ink: 'rim' }));
  [...rims, ...all].forEach((q, k) => {
    const out = from + (k < rims.length ? 0 : step * (1 + Math.min(k - rims.length, 30))), c = of(q.ink), put = points => { const first = s.along.length; for (const [x, y] of points) s.vertex(to(x, y, out), 0, 0); paint(s, share, c, points.length); for (let i = 1; i + 1 < points.length; i++) s.index.push(first, first + i, first + i + 1) }
    if (q.dot) { const [[x, y]] = q.p, r = q.w / 2, n = r > .06 ? 12 : r > .02 ? 8 : 5; put(Array.from({ length: n }, (_, i) => { const a = -i / n * 2 * Math.PI, f = 1 + .08 * (noise(5 * x + 2 * i, 5 * y) - .5); return [x + r * f * Math.sin(-a), y + r * f * Math.cos(a)] }).reverse()); return }
    if (q.fill) { for (const p of flat(q.p)) put(p); return }
    const h = q.w / 2; for (let i = 1; i < q.p.length; i++) { const [a, b] = [q.p[i - 1], q.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, e = q.bar ? 0 : .8 * h, w = q.bar ? h : h * (.82 + .36 * noise(9 * a[0] + 3 * i, 9 * a[1])); put([[a[0] - u * e + v * w, a[1] - v * e - u * w], [b[0] + u * e + v * w, b[1] + v * e - u * w], [b[0] + u * e - v * w, b[1] + v * e + u * w], [a[0] - u * e - v * w, a[1] - v * e + u * w]]) }
  })
}
// A polygon as triangles, by cutting off one ear after the other. All of them turn to the left, so that they look at the visitor.
function flat(points) {
  const p = points.filter((q, i) => { const o = points[(i + 1) % points.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-7 }), area = p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1] }, 0), l = area < 0 ? [...p].reverse() : p, out = [], left = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  while (l.length > 3) { let cut = -1; for (let i = 0; i < l.length && cut < 0; i++) { const a = l[(i + l.length - 1) % l.length], b = l[i], c = l[(i + 1) % l.length]; if (left(a, b, c) <= 0) continue; if (!l.some(q => q !== a && q !== b && q !== c && left(a, b, q) > 0 && left(b, c, q) > 0 && left(c, a, q) > 0)) cut = i } if (cut < 0) cut = 0; out.push([l[(cut + l.length - 1) % l.length], l[cut], l[(cut + 1) % l.length]]); l.splice(cut, 1) } out.push(l); return out
}
// Only the marks, as a sheet. to: where a point of the drawing lies; without it, on the plane of x and y, facing z.
export const inks = (d, { to = (x, y, out) => [x, y, out], lift = .004, step = .0006 } = {}) => shape('marks', () => { const s = new Sheet(), share = []; lay(s, share, d, to, { from: lift, step }); s.hue = { list: LIST, share: Float32Array.from(share) }; return s })
// Signs, letters and pictures begin at 0. On a wall they hang where one looks: their middle is EYE meters above the ground, or higher, if they are large. Whatever comes from markOn() says itself how high it is.
export const EYE = 1.4, upOf = ({ on, box: [, b, , e] }) => on ? 0 : Math.max(.35 - b, EYE - (b + e) / 2)
// Only the drawing, as a part for a wall that is there already. up: how high its lower edge is. The pen draws no outline around it (tone 'bare'), so nobody sees a scratch in the dark.
export const onto = (d, { up = null, name = 'scrawl', out = .012, size = 1 } = {}) => { const [a, , c] = d.box, h = up ?? upOf(d) * size, m = (a + c) / 2; return part(name).marks('plain').tint('stone').shade('slate').tone('bare').shape(inks(d, { to: d.on === 'ground' ? (x, y, o) => [size * (x - m), o, -size * (y - (d.box[1] + d.box[3]) / 2)] : (x, y, o) => [size * (x - m), size * y + h, o], lift: out, step: .0012 })) }
// #endregion

// #region scrawl
// A piece of wall with the drawing on it. It has straight edges, because somebody has built it, and one corner of it has broken off. on: 'ground' makes a plate that lies flat.
// Gives a part, with .size: { wide, high, deep }, and .at(x, y): where a point of the drawing lies, for whatever hangs or stands there.
export function scrawl(d, { wide = null, high = null, deep = .5, margin = .45, on = d.on ?? 'wall', seed = 1, name = 'scrawl', broken = true } = {}) {
  const [a, b, c, e] = d.box, half = v => Math.ceil(2 * v) / 2, ground = on === 'ground', up = ground ? 0 : upOf(d), W = wide ?? half(Math.max(1, c - a + 2 * margin)), H = high ?? half(ground ? e - b + 2 * margin : Math.max(1.8, e + up + margin)), D = ground ? .5 : deep, mx = (a + c) / 2, my = ground ? (b + e) / 2 : 0
  const to = ground ? (x, y, out = 0) => [x - mx, .06 + out, -(y - my)] : (x, y, out = 0) => [x - mx, y + up, out]
  const made = shape(name, () => {
    const s = new Sheet(), share = [], quad = (...p) => { const f = s.along.length; p.forEach(q => s.vertex(q, 0, 0)); paint(s, share, 0, 4); s.index.push(f, f + 1, f + 2, f, f + 2, f + 3) }
    // The front in large plates, so that a corner can be missing, then the sides and the top.
    const X = W / 2, k = broken && !ground ? .28 + .3 * noise(3 * seed, 1) : 0, side = noise(seed, 5) > .5 ? 1 : -1
    if (ground) { const Z = H / 2, y = .06; quad([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]); quad([-X, y - D, Z], [X, y - D, Z], [X, y, Z], [-X, y, Z]); quad([X, y - D, Z], [X, y - D, -Z], [X, y, -Z], [X, y, Z]); quad([-X, y - D, -Z], [-X, y - D, Z], [-X, y, Z], [-X, y, -Z]); quad([X, y - D, -Z], [-X, y - D, -Z], [-X, y, -Z], [X, y, -Z]) }
    else {
      const low = -.6, f = (x, y) => [side * x, y], o = side > 0 ? p => p : p => p.reverse(), front = [f(-X, low), f(X, low), f(X, H - k), f(X - .7 * k, H - .55 * k), f(X - 1.1 * k, H), f(-X, H)]; const poly = (z, back) => { const first = s.along.length, p = o([...front]); if (back) p.reverse(); p.forEach(([x, y]) => s.vertex([x, y, z], 0, 0)); paint(s, share, 0, p.length); for (let i = 1; i + 1 < p.length; i++) s.index.push(first, first + i, first + i + 1) }
      poly(0, false); poly(-D, true); const ring = o([...front]); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; quad([q[0], q[1], 0], [p[0], p[1], 0], [p[0], p[1], -D], [q[0], q[1], -D]) })
    }
    // Cast concrete: four holes where the mold was held, and what has run out of two of them.
    if (!ground) { const hole = [-1, 1].flatMap(i => [.42, H - .62].map(y => [mx + i * (X - .3), y - up])), run = hole.filter((_, i) => noise(seed, i + 3) > .5).map(([x, y]) => ({ p: [[x - .025, y], [x + .025, y], [x + .012, y - .38 - .3 * noise(x, seed)], [x - .015, y - .3]], w: 0, fill: true, ink: 'faint' })); lay(s, share, drawing([...run, ...hole.map(p => ({ p: [p], w: .055, dot: true, ink: 'dark' }))]), to, { from: .002, step: .0002 }) }
    lay(s, share, d, to); s.hue = { list: LIST, share: Float32Array.from(share) }; return s
  })
  return Object.assign(part(name).marks(ground ? 'floor' : 'plain').tint('stone').shade('slate').shape(made), { size: { wide: W, high: H, deep: D }, spot: to })
}
// #endregion
