// Where a drawing in chalk goes (chalk.js): on a rock, on a flat sheet, as a picture in a page, or on a canvas, where it writes itself line by line. All of them read the same lines.
import { part, noise, mix, clamp } from './core.js'
import { shape, Sheet } from './shapes.js'
import { sheet } from './forms.js'
import { blend } from './palettes.js'
import { colorOf } from './chalk.js'

const rad = a => a * Math.PI / 180, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')

// #region colors
// The chalk of a people has a little of its color, so one sees who has drawn. Whatever somebody else has added has all of it. Old chalk gets the color of what lies below it.
export const WHITE = '#fdf4df', SLATE = '#57546f'
export const colorsOf = ({ hands: [by, also] }, ground = SLATE) => [hex(WHITE, colorOf(by), .22), hex(colorOf(also), '#ffffff', .14)].flatMap(c => [c, hex(c, ground, .6)])
// #endregion

// #region ribbons
// All lines as one surface: flat ribbons, each as wide as the chalk was there. to(x, y, out) says where a point of the drawing lies. A bend keeps its points, and where a line is straight, most of them can go.
const thin = (p, most) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let far = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = l > 1e-6 ? Math.abs((p[i][0] - a[0]) * (b[1] - a[1]) - (p[i][1] - a[1]) * (b[0] - a[0])) / l : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > far) { far = d; k = i } } return far > most ? [...thin(p.slice(0, k + 1), most).slice(0, -1), ...thin(p.slice(k), most)] : [a, b] }
export const ribbons = (drawing, to, { size = 1, thick = 1, least = .006, colors = colorsOf(drawing), without = [] } = {}) => shape('chalk', () => {
  const s = new Sheet(), share = [], paint = (own, pale) => { const k = own ? 2 : 0; share.push(...[0, 1, 2, 3].map(i => i === k ? 1 - pale : i === k + 1 ? pale : 0)) }
  for (const { points: all, own, pale, dot, term } of drawing.lines) {
    if (without.includes(term)) continue
    if (dot) { const [x, y, w] = all[0], r = Math.max(least, w / 2 * thick), n = r * size > .035 ? 9 : 5, c = s.along.length; for (let i = 0; i < n; i++) { const a = (i + noise(9 * x, 9 * y)) / n * 2 * Math.PI, q = r * (.94 + .2 * noise(7 * x + 3 * Math.cos(a), 7 * y + 3 * Math.sin(a))); s.vertex(to(x + q * Math.sin(a), y + q * Math.cos(a), .001), i / n, 0); paint(own, pale) } for (let i = 1; i + 1 < n; i++) s.index.push(c, c + i, c + i + 1); continue }
    const p = thin(all, .22 * all[0][2] * thick), first = s.along.length; p.forEach(([x, y, w], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = Math.max(least, w / 2 * thick) * (i && i < p.length - 1 ? 1 : .72); for (const e of [1, -1]) { s.vertex(to(x - e * r * (b[1] - a[1]) / l, y + e * r * (b[0] - a[0]) / l), i / (p.length - 1), e > 0 ? 0 : 1); paint(own, pale) } }); s.weave(first, p.length, 2, false)
  }
  // Every triangle looks out of the rock.
  const P = s.position, up = to(0, 1).map((v, k) => v - to(0, 0)[k]), side = to(1, 0).map((v, k) => v - to(0, 0)[k]), out = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]]
  for (let i = 0; i < s.index.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => 3 * s.index[i + k]), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); if ((u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] < 0) [s.index[i + 1], s.index[i + 2]] = [s.index[i + 2], s.index[i + 1]] }
  if (colors) s.hue = { list: colors, share: Float32Array.from(share) }; return s          // without colors, the part says what color it has
})
export const inChalk = p => p.marks('skin').tint(WHITE).shade(WHITE).tone('white').glow(.6)
// #endregion

// #region slab
// A rock with a smooth face that leans back a little. face(x, y, out) is the point of the face so far to the side, so far up, and so far in front of it. Another number is another rock.
export function slab({ wide = 3.4, high = 2.4, deep = 1.15, lean = 8, seed = 1, paint = null } = {}) {
  const s = Math.sin(rad(lean)), c = Math.cos(rad(lean)), q = seed * 7.3
  const top = v => high * (1 - .09 * Math.abs(v) ** 3) + .16 * high * (noise(v * 1.7 + q, 3.1) - .5), half = y => wide / 2 * (1 + .05 * Math.sin(3.7 * y + q) - .1 * soft(.3 * high, high, y)), face = (x, y, out = 0) => [x, y * c + out * s, -y * s + out * c + .05 * Math.sin(1.3 * x + q) + .08 * (noise(x * .9 + q, y * .9) - .5)]
  // u goes up, and v from the left edge over the face to the right one. Behind it the rock is round, and at its top both sides meet.
  const edge = (u, v) => { const y = mix(-.4, top(v), u); return [v * half(y) * (1 - .1 * u ** 5), y] }, front = sheet((u, v) => face(...edge(u, 2 * v - 1)), { rows: 8, columns: 14 }), behind = sheet((u, v) => { const a = Math.PI * v, [x, y] = edge(u, Math.cos(a)), [X, Y, Z] = face(x, y); return [X, Y, Z - deep * Math.sin(a) ** .62 * Math.sqrt(1 - .985 * u ** 4) * (1 + .14 * (noise(3 * v + q, 2 * u) - .5))] }, { rows: 8, columns: 11 })
  const stone = paint ?? (p => p.marks('stone').grain(.5).tone('dots').tint(blend('slate', 'ink', .22)).shade(blend('ridge', 'ink', .3)))
  return { face, wide, high, half, top, part: part('slab').emit(stone(part('face')).shape(front)).emit(stone(part('behind')).shape(behind)) }
}
// #endregion

// #region onRock
// A drawing on a rock that is made for it: as wide and as high as the drawing needs it, but not wider or higher than most: [5, 3.2] meters. low: drawn by somebody small, no higher than a knee.
// Gives { rock, lines, part, face, size, at }: rock and lines are two parts, so that whoever is far away can have a simpler rock and still all of the lines. at(x, y) is where a point of the drawing lies, in meters.
export function onRock(drawing, { most = [5, 3.2], low = false, seed = 1, colors, without } = {}) {
  const [a, b, c, d] = drawing.box, W = c - a, H = d - b, size = low ? Math.min(.42, 2.8 / W, .74 / H) : Math.min(.78, (most[0] - .8) / W, (most[1] - .8) / H), foot = low ? .16 : .32 + .2 * soft(2, .8, size * H), rock = slab({ wide: Math.max(low ? 1.9 : 1.6, size * W + (low ? .9 : .8)), high: low ? 1.35 : Math.max(1.5, foot + size * H + .48), seed })
  const to = (x, y, out = 0) => rock.face(size * (x - (a + c) / 2), foot + size * (y - b), .014 + out), lines = inChalk(part('chalk')).shape(ribbons(drawing, to, { size, thick: Math.max(1.3, .8 / size), colors, without }))
  return { ...rock, rock: rock.part, lines, part: part('chalkrock').emit(rock.part).emit(lines), size, foot, at: to }
}
export const chalkrock = (drawing, how) => onRock(drawing, how).part
// #endregion

// #region onSheet
// The same on a flat sheet, for a page of a book or for a wall: one meter wide, or so many meters high.
export function chalksheet(drawing, { wide = 1, margin = .12, color = SLATE, colors } = {}) {
  const [a, b, c, d] = drawing.box, size = wide * (1 - 2 * margin) / Math.max(c - a, .4), high = size * (d - b) + 2 * margin * wide, to = (x, y, out = 0) => [size * (x - (a + c) / 2), margin * wide + size * (y - b), .006 * wide + out]
  return part('chalksheet').emit(part('sheet').marks('plain').tint(color).shade(color).shape(sheet((u, v) => [(v - .5) * wide, high * u, 0], { rows: 1, columns: 1 }))).emit(inChalk(part('chalk')).shape(ribbons(drawing, to, { size, least: .004 / size * wide, colors: colors ?? colorsOf(drawing, color) })))
}
// #endregion

// #region onPage
// As a picture for a page: the text of an SVG. ground: the color of what lies below it, for old chalk. With null for it, the picture is drawn in one color, that of the text around it.
export function chalksvg(drawing, { ground = SLATE, margin = .14, title = drawing.says } = {}) {
  const [a, b, c, d] = drawing.box, colors = ground ? colorsOf(drawing, ground) : null, groups = new Map()
  for (const { points: p, own, pale, dot } of drawing.lines) { const w = p.reduce((n, q) => n + q[2], 0) / p.length, wide = Math.max(1, Math.round(w / .009)) * .009, k = `${own ? 1 : 0} ${Math.round(3 * pale)} ${wide.toFixed(3)}`, n = v => +v.toFixed(3); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(dot ? `M${n(p[0][0])} ${n(-p[0][1])}h0` : 'M' + thin(p, .006).map(q => `${n(q[0])} ${n(-q[1])}`).join('L')) }
  const color = (own, pale) => colors ? hex(colors[own * 2], colors[own * 2 + 1], pale / 3) : 'currentColor', faint = pale => colors ? '' : ` opacity="${(1 - .2 * pale).toFixed(2)}"`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[a - margin, -d - margin, c - a + 2 * margin, d - b + 2 * margin].map(v => +v.toFixed(3)).join(' ')}" role="img" aria-label="${title.replace(/"/g, '&quot;')}" fill="none" stroke-linecap="round" stroke-linejoin="round">${[...groups].map(([k, list]) => { const [own, pale, wide] = k.split(' ').map(Number); return `<path d="${list.join('')}" stroke="${color(own, pale)}" stroke-width="${wide}"${faint(pale)}/>` }).join('')}</svg>`
}
// On a canvas, with its foot at (x, y) and so many pixels for the height of a person. upTo: so much of the chalk has been used (drawing.long is all of it). Gives the point where the chalk is now, or null if it is done.
export function chalkcanvas(g, drawing, { x = 0, y = 0, scale = 60, upTo = Infinity, colors = colorsOf(drawing), only = null, dim = .18 } = {}) {
  const [a, b, c] = drawing.box, X = v => x + scale * (v - (a + c) / 2), Y = v => y - scale * (v - b); let left = upTo, tip = null; g.save(); g.lineCap = g.lineJoin = 'round'
  for (const { points: p, own, pale, dot, term } of drawing.lines) {
    if (left <= 0) break; g.globalAlpha = only !== null && term !== only ? dim : 1; g.strokeStyle = g.fillStyle = hex(colors[own ? 2 : 0], colors[own ? 3 : 1], pale)
    if (dot) { const [u, v, w] = p[0]; g.beginPath(); g.arc(X(u), Y(v), Math.max(.7, scale * w / 2), 0, 7); g.fill(); left -= .02; tip = [X(u), Y(v)]; continue }
    for (let i = 1; i < p.length && left > 0; i++) { const [u, v, w] = p[i - 1], [q, r, t] = p[i], l = Math.hypot(q - u, r - v), k = Math.min(1, left / (l || 1e-6)), e = [X(mix(u, q, k)), Y(mix(v, r, k))]; g.lineWidth = Math.max(1, scale * (w + t) / 2); g.beginPath(); g.moveTo(X(u), Y(v)); g.lineTo(...e); g.stroke(); left -= l; tip = e }
  }
  g.restore(); return left > 0 && upTo >= drawing.long ? null : tip
}
// #endregion
