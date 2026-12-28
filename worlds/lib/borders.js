// The line on a map where a number is reached: how far the wood goes, or where eight meters to the shore are. It comes out as points, and as a tape on short posts that stands in the scene.
import { part, asks } from './core.js'
import { shape, Sheet } from './shapes.js'

// #region borderOf
// Every square of the map is asked at its four corners. Where the number lies between two of them, the line crosses the edge in between, and the two crossings of a square are joined. The pieces are put together to long lines.
// on: a second map with the heights. Below the sea, nobody puts up a tape.
export function borderOf(T, limit, on = null) {
  const { n, cell, size, v } = T, half = size / 2, ends = new Map(), key = (q, r) => q < r ? q * n * n + r : r * n * n + q, point = (q, r) => { const a = v[q] - limit, b = v[r] - limit, t = a / (a - b), [x, z] = T.point(q), [u, w] = T.point(r); return [x + (u - x) * t, z + (w - z) * t] }
  const join = (e, f) => { for (const [a, b] of [[e, f], [f, e]]) (ends.get(a) ?? ends.set(a, []).get(a)).push(b) }, at = new Map(), over = q => v[q] >= limit; void half; void cell
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const q = j * n + i, c = [q, q + 1, q + n + 1, q + n]; if (on && c.every(k => on.v[k] < -.1)) continue; const cuts = []; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (over(a) !== over(b)) { const e = key(a, b); if (!at.has(e)) at.set(e, point(a, b)); cuts.push(e) } }
    for (let k = 0; k + 1 < cuts.length; k += 2) join(cuts[k], cuts[k + 1])
  }
  const out = [], used = new Set(); const walk = from => { const list = [from]; used.add(from); for (let e = from; ;) { const next = (ends.get(e) ?? []).find(f => !used.has(f)); if (next === undefined) break; used.add(next); list.push(next); e = next } return list }
  for (const e of [...ends.keys()].filter(e => ends.get(e).length === 1).concat([...ends.keys()])) if (!used.has(e)) { const l = walk(e); if (ends.get(l.at(-1))?.includes(l[0]) && l.length > 2) l.push(l[0]); if (l.length > 3) out.push(l.map(k => at.get(k))) }
  return out.sort((a, b) => b.length - a.length)
}
// #endregion

// #region tape
// The line with a point every so many meters, a little smoother.
function even(P, step) { const long = [0]; for (let k = 1; k < P.length; k++) long.push(long[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const all = long.at(-1), n = Math.max(1, Math.round(all / step)), out = []; for (let i = 0, k = 1; i <= n; i++) { const d = all * i / n; while (k < P.length - 1 && long[k] < d) k++; const t = (d - long[k - 1]) / (long[k] - long[k - 1] || 1); out.push([P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t]) } return out }
// A tape on short posts along some lines of the map. dashed: only every second piece of it is there, for a border that would be here if something were different.
export const tape = asks('tape', { height: null, tint: 'red', dashed: false, high: 1.05, wide: .34 }, (lines, { height, tint, dashed, high, wide }) => {
  const long = lines.filter(l => l.length > 6).map(l => even(l, 1.1)).map(l => l.map(([x, z]) => [x, Math.max(0, height.at(x, z)), z])), band = shape('band', () => { const s = new Sheet(); for (const l of long) for (let k = 0; k + 1 < l.length; k++) { if (dashed && k % 2) continue; const a = l[k], b = l[k + 1], sag = .04 * (k % 3), first = s.along.length; for (const [p, u] of [[a, 0], [b, 1]]) for (const y of [high - wide - sag, high - sag]) s.vertex([p[0], p[1] + y, p[2]], u, y); s.index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3) } return s })
  const posts = shape('posts', () => { const s = new Sheet(); for (const l of long) for (let k = 0; k < l.length; k += 3) { const [x, y, z] = l[k], first = s.along.length, r = .045; for (const h of [-.3, high + .12]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; s.vertex([x + r * Math.cos(a), y + h, z + r * Math.sin(a)], h > 0 ? 1 : 0, i / 4) } s.weave(first, 2, 4, true) } return s })
  return part('tape').emit(part('band').marks('plain').tint(tint).shade(tint).glow(.35).shape(band)).emit(part('posts').marks('bark').tint('bark').shade('ink').shape(posts))
})
// #endregion
