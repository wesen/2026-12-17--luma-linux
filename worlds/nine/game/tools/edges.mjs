// From black cells to a drawing of 48 by 48 units: rows of '#' and '.', as many as they are wide, become the path of their edge.
const CELLS = 72, BOX = 48
// The edge of the black cells, as closed lines. A blurred copy of the cells is cut at one half, so the steps between cells become slopes.
export function trace(rows) {
  const n = rows.length, N = n + 4, v = new Float64Array(N * N), on = (i, j) => +(rows[j - 2]?.[i - 2] === '#')
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += on(i + a, j + b) * (a && b ? 1 : a || b ? 2 : 4); v[j * N + i] = s / 16 }
  const next = new Map(), key = p => p.map(q => q.toFixed(3)).join(), cut = (a, b) => (.46 - a) / (b - a), add = (p, q) => next.set(key(p), [p, q])
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const [a, b, c, d] = [v[j * N + i], v[j * N + i + 1], v[(j + 1) * N + i + 1], v[(j + 1) * N + i]], code = (a > .46) + 2 * (b > .46) + 4 * (c > .46) + 8 * (d > .46); if (!code || code === 15) continue
    const T = () => [i + cut(a, b), j], E = () => [i + 1, j + cut(b, c)], S = () => [i + cut(d, c), j + 1], W = () => [i, j + cut(a, d)]
    const lines = { 1: [[W, T]], 2: [[T, E]], 3: [[W, E]], 4: [[E, S]], 5: [[W, T], [E, S]], 6: [[T, S]], 7: [[W, S]], 8: [[S, W]], 9: [[S, T]], 10: [[T, E], [S, W]], 11: [[S, E]], 12: [[E, W]], 13: [[E, T]], 14: [[T, W]] }[code]
    for (const [p, q] of lines) add(p(), q())
  }
  const loops = []; while (next.size) { const [first] = next.keys(), loop = []; let k = first; while (next.has(k)) { const [p, q] = next.get(k); next.delete(k); loop.push(p); k = key(q) } if (loop.length > 5) loops.push(loop) }
  return loops
}
// Leave out points that lie nearly on the line between their neighbors.
const thin = (list, least) => { if (list.length < 3) return list; const [a, b] = [list[0], list.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let far = 0, at = 0; list.forEach((p, i) => { const d = l < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l; if (d > far) { far = d; at = i } }); return far > least ? [...thin(list.slice(0, at + 1), least).slice(0, -1), ...thin(list.slice(at), least)] : [a, b] }
const area = l => Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
export const drawn = rows => { const k = BOX / CELLS, out = v => String(+v.toFixed(1)).replace(/^0\./, '.').replace(/^-0\./, '-.'); return trace(rows).filter(l => area(l) > 5).map(l => { const half = Math.floor(l.length / 2), p = [...thin(l.slice(0, half + 1), .34).slice(0, -1), ...thin([...l.slice(half), l[0]], .34).slice(0, -1)].map(([x, y]) => [(x - 1.5) * k, (y - 1.5) * k]); return p.length < 3 ? '' : `M${p.map(q => q.map(out).join(' ')).join('L')}Z` }).join('') }
