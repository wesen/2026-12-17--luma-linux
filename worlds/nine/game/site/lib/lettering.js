// Writing in the world: flat letters that lie on a board, on paper, on stone. They are capitals, cut with a knife from a heavy face (letterforms.js), and a few Japanese signs.
//   letter(h, 'lacquer', 'TSUKUMO', { at: [0, 1.6, .02], high: .2 })      puts them into a heap or a draft (heap.js, solids.js), looking to +z. Gives how wide and how high they are
//   lettered('TSUKUMO', { high: .2 })                                     the same as a part of its own, its middle at the origin
//   laidOut('Lost property is kept', { high: .05, wide: .6 })             only the places: { lines, wide, high, faces: [four corners, …] } on the plane of x and y
// high: how high a capital is, or a whole Japanese sign. wide: whatever is longer goes on in the next line. align: 'middle', 'left', 'right'. leading: from line to line, in heights.
// upright: one sign below the other, as a Japanese name stands on a post. turn: 90 for a line that runs down a narrow strip.
// Small letters are capitals as well. Where a letter comes twice in a line, the second one has been cut a second time.
import { asks, noise, part } from './core.js'
import { shape, Sheet } from './shapes.js'
import { FORMS } from './letterforms.js'
import { filled } from './solids.js'

// #region letters
// Every letter is worked out once: how wide it is, and its faces with four corners. Capitals are 147 high in the file, Japanese signs 180, and those reach a little below the line.
const forms = new Map(FORMS.trim().split('\n').map(row => { const [char, wide, rings] = [row[0], ...row.slice(2).split('|')]; return [char, { wide: +wide, rings }] })), kept = new Map(), SPACE = 46, GAP = 11
const japanese = c => c.charCodeAt(0) > 0x2fff
export const canWrite = text => [...text.toUpperCase()].every(c => c === ' ' || forms.has(c))
function letterOf(char) {
  if (kept.has(char)) return kept.get(char); const f = forms.get(char); if (!f) return null
  const s = 1 / (japanese(char) ? 180 : 147), up = japanese(char) ? 14 : 0, lines = f.rings.split(' ').flatMap(r => { const n = r.split(',').map(Number), p = []; for (let i = 0; i < n.length; i += 2) p.push([n[i] * s, (n[i + 1] + up) * s]); return p.map((a, i) => [a, p[(i + 1) % p.length]]) })
  const made = { wide: f.wide * s, faces: filled(lines) }; kept.set(char, made); return made
}
// #endregion

// #region laidOut
const usual = { high: .1, wide: Infinity, align: 'middle', leading: 1.55, upright: false, turn: 0, gap: 1 }
export function laidOut(text, options = {}) {
  const { high, wide, align, leading, upright, turn, gap } = { ...usual, ...options }, faces = [], g = GAP / 147 * gap
  // One line: its letters with their places, from 0 on.
  const row = words => { let x = 0; const seen = new Set(), out = []; for (const c of words.toUpperCase()) { if (c === ' ') { x += SPACE / 147; continue } const again = seen.has(c) && forms.has(c.toLowerCase()) && c !== c.toLowerCase(), l = letterOf(again ? c.toLowerCase() : c); seen.add(c); if (!l) continue; out.push([l, x]); x += l.wide + g } return { out, long: Math.max(0, x - g) } }
  let lines; if (upright) lines = [...text].filter(c => c !== ' ').map(row); else { lines = []; let now = ''; for (const w of text.split(' ')) { const more = now ? `${now} ${w}` : w; if (now && row(more).long * high > wide) { lines.push(row(now)); now = w } else now = more } lines.push(row(now)) }
  const W = Math.max(...lines.map(l => l.long)), step = upright ? 1.12 : leading, H = 1 + step * (lines.length - 1), a = turn * Math.PI / 180, [s, c] = [Math.sin(a), Math.cos(a)]
  lines.forEach(({ out, long }, i) => { const x0 = align === 'left' && !upright ? -W / 2 : align === 'right' && !upright ? W / 2 - long : -long / 2, y0 = H / 2 - 1 - step * i; for (const [l, x] of out) for (const q of l.faces) faces.push(q.map(([u, v]) => { const X = (x0 + x + u) * high, Y = (y0 + v) * high; return [X * c + Y * s, Y * c - X * s] })) })
  return { lines: lines.length, wide: W * high, high: H * high, faces }
}
// #endregion

// #region letter
// at: the middle of the writing. It lies there on the plane that looks to +z; whoever wants it elsewhere turns the heap (h.at).
// round: the writing goes around an upright post of this radius, whose front it is at. eaten: 0 to 1, how much of it moss has taken (seed: which places first). Gives how wide and how high it is.
const hole = (u, v, seed) => .5 * noise(u * 1.3 + seed, v * 1.3 - seed) + .5 * noise(u * 4.1 - seed, v * 4.1)
export function letter(h, kind, text, { at: [x, y, z] = [0, 0, 0], round = 0, eaten = 0, seed = 1, ...options } = {}) {
  const q = laidOut(text, options), to = round ? ([u, v]) => [x + round * Math.sin(u / round), y + v, z + round * (Math.cos(u / round) - 1)] : ([u, v]) => [x + u, y + v, z], size = options.high ?? usual.high
  for (const f of q.faces) { if (eaten && hole((f[0][0] + f[2][0]) / 2 / size, (f[0][1] + f[2][1]) / 2 / size, seed) < .12 + .8 * eaten) continue; h.quad(kind, ...f.map(to)) } return { wide: q.wide, high: q.high, lines: q.lines }
}
export const lettered = asks('lettered', { ...usual, tint: 'dark', shade: 'ink' }, (text, { tint, shade, ...options }) => part('writing').marks('plain').tint(tint).shade(shade).tone('bare').shape(shape('writing', () => { const s = new Sheet(); for (const f of laidOut(text, options).faces) { const n = s.along.length; for (const [x, y] of f) s.vertex([x, y, 0]); s.index.push(n, n + 1, n + 2, n, n + 2, n + 3) } return s })))
// #endregion
