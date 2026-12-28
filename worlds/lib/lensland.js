// The lens "Land": lines of equal height over the ground, and the way of a drop of rain. The land is a function that gives a height for every point (chapter 2), and both follow from it alone.
import { el } from './lab.js'
import { SmallMap } from './smallmap.js'
import { landAt, cross } from './aiming.js'
import { inked, ground, clamp, INK, PAPER, SUN } from './lenskit.js'

const CELL = 1.25, REACH = 30, BLUE = '#4fb6d8'

// #region lines
// Lines of equal height around a point, one for every meter: each square of a net is cut where its corners lie above and below. Gives pieces [x, z, x, z, level].
function linesAround(f, x0, z0) {
  const n = Math.ceil(REACH / CELL), i0 = Math.round(x0 / CELL), j0 = Math.round(z0 / CELL), w = 2 * n + 1, H = new Float32Array(w * w), out = []; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) H[j * w + i] = f((i0 + i - n) * CELL, (j0 + j - n) * CELL)
  for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) {
    const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [(i0 + i + a - n) * CELL, (j0 + j + b - n) * CELL, H[(j + b) * w + i + a]]), low = Math.min(...c.map(q => q[2])), high = Math.max(...c.map(q => q[2])); if (high - low > 9) continue
    for (let l = Math.ceil(low); l <= high; l++) { const cut = []; for (let e = 0; e < 4; e++) { const [p, q] = [c[e], c[(e + 1) % 4]]; if (p[2] < l !== q[2] < l) { const t = (l - p[2]) / (q[2] - p[2]); cut.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) } } for (let e = 0; e + 3 < cut.length; e += 4) out.push([cut[e], cut[e + 1], cut[e + 2], cut[e + 3], l]) }
  } return out
}
// #endregion

// #region drop
// Where does a drop of rain go? Always to where it is lowest around it. If it is lower nowhere, it looks a little farther away, and if there is nothing either, it stays. Gives the points, and how it ends.
export function dropFrom(world, [x, z]) {
  const { height, wet } = world.tables, f = height.at, sea = 0, path = [[x, f(x, z), z]]; let y = f(x, z), long = 0
  for (let k = 0; k < 1600; k++) {
    if (y <= sea + .02) return { path, long, end: 'sea' }; if (long > 2 && wet.at(x, z) > .55) return { path, long, end: 'brook' }; let best = null, least = y - .004; for (const r of [.7, 1.6, 3.5, 7]) { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832 + r, X = x + r * Math.sin(a), Z = z + r * Math.cos(a), h = f(X, Z); if (h < least) { least = h; best = [X, Z, r] } } if (best) break }
    if (!best) return { path, long, end: 'pool' }; const [X, Z, r] = best; for (let t = Math.min(1, .7 / r); t < 1; t += .7 / r) path.push([x + (X - x) * t, Math.min(y, f(x + (X - x) * t, z + (Z - z) * t)), z + (Z - z) * t]); long += r; x = X; z = Z; y = least; path.push([x, y, z])
  } return { path, long, end: 'far' }
}
const ENDS = { sea: 'and then it is in the sea.', brook: 'and then a brook takes it along.', pool: 'and there it stays, because it is higher everywhere around it. If it rained for long enough, this would be a pool.', far: 'and even then it is not down yet.' }
// #endregion

export const land = {
  key: 'land', title: 'Land', chapter: 2, icon: 'M1.500 13q3.500-4 7-2t8-3M1.500 9q3.500-4 7-2t8-3M1.500 16.500q3.500-3 7-1.500t8-2.500',
  says: 'Every line connects points of the same height, one line for each meter. Where they lie close together it is steep. Point at the ground, and a drop of rain falls there and runs down.',
  begin(k) { k.asked = -1e9; k.around = null; k.fell = null },
  draw(k, g) {
    const { walk, W, H, eye: [ex, , ez] } = k, f = walk.height, now = performance.now(); if (!k.around || Math.hypot(k.around[0] - ex, k.around[1] - ez) > 2.5) { k.around = [ex, ez]; k.lines = linesAround(f, ex, ez) }
    const thin = [], thick = [], cos = Math.sin(walk.at.turn), sin = Math.cos(walk.at.turn); const mark = new Map(); for (const [a, b, c, d, l] of k.lines) {
      const mx = (a + c) / 2 - ex, mz = (b + d) / 2 - ez, far = Math.hypot(mx, mz); if (far > REACH || mx * cos + mz * sin < .3 || l < k.level) continue; const p = k.paper([a, l + .05, b]), q = k.paper([c, l + .05, d]); if (p[2] < .5 || q[2] < .5 || Math.max(p[0], q[0]) < 0 || Math.min(p[0], q[0]) > W || Math.max(p[1], q[1]) < 0 || Math.min(p[1], q[1]) > H) continue; if (k.before(p, 1.3) !== null) continue
      (l % 5 ? thin : thick).push([p, q, clamp(1.4 - 1.3 * far / REACH)]); if (l % 5 === 0 && far > 6 && far < 24) { const m = mark.get(l); if (!m || Math.abs(p[0] - W / 2) < Math.abs(m[0] - W / 2)) mark.set(l, p) }
    }
    for (const [list, wide, color] of [[thin, 1.2, PAPER], [thick, 2.6, SUN]]) for (const [w, s] of [[wide + 2, INK], [wide, color]]) for (const step of [1, .66, .33]) { g.beginPath(); for (const [p, q, a] of list) if (Math.ceil(clamp(a, .01) * 3) === Math.round(step * 3)) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]) } g.globalAlpha = step; g.lineWidth = w; g.strokeStyle = s; g.lineCap = 'round'; g.stroke() } g.globalAlpha = 1
    for (const [l, p] of mark) k.tag(g, null, p[0], p[1], { size: 12, small: `${l} m` })
    // The drop. Its way is looked for again as soon as somebody points at another spot.
    const at = now - k.asked > 160 ? (k.asked = now, landAt(k)) : null; if (at && (!k.fell || Math.hypot(at[0] - k.fell.from[0], at[2] - k.fell.from[2]) > Math.max(.8, at[3] * .02))) { k.fell = { from: at, since: now, ...dropFrom(k.world, [at[0], at[2]]) }; this.tell(k) }
    if (k.fell) { const { path, since } = k.fell, n = Math.min(path.length, Math.max(2, Math.floor((now - since) / 9))); ground(k, g, path.slice(0, n), 4.4, BLUE, { far: 150, behind: .25 }); if (n < path.length) walk.actor.touch(); const p = k.paper([k.fell.from[0], k.fell.from[1] + .05, k.fell.from[2]]); if (p[2] > .5) { g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fillStyle = BLUE; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke() } this.face(k, path.slice(0, n)) } else this.face(k, []); cross(k, g)
  },
  tell(k) { if (!k.words || !k.fell) return; const { from, long, end } = k.fell; k.words.replaceChildren(el('p', {}, 'Where you point it is ', el('b', {}, `${Math.max(0, from[1]).toFixed(1)}\u00a0m high.`), from[1] < .05 ? ' That is the water itself.' : ` A drop that falls there runs ${Math.max(1, Math.round(long))}\u00a0m, ${ENDS[end]}`)) },
  face(k, path) { const now = performance.now(); if (!k.map || now - (k.faced ?? -1e9) < 240) return; k.faced = now; k.map.draw((g, m) => { if (path.length > 1) for (const [w, c] of [[4, INK], [2.2, BLUE]]) { g.beginPath(); path.forEach(([x, , z], i) => i % 3 && i < path.length - 1 || g[i ? 'lineTo' : 'moveTo'](...m.at(x, z))); g.lineWidth = w; g.strokeStyle = c; g.stroke() } }, [k.eye[0], k.eye[2], k.walk.at.turn]) },
  controls(k) {
    // On the small map the land is as dark as it is high.
    k.words = el('div', {}); k.map = new SmallMap(k.world, 'The heights of the island, and the way of the drop', { key: 'height', more: (g, m) => { const { size: S } = m; for (let j = 0; j < S; j += 1.5) for (let i = 0; i < S; i += 1.5) { const [x, z] = m.from(i, j); if (!m.land(x, z)) continue; const h = k.world.sketch.height.at(x, z); g.fillStyle = `rgba(112,72,46,${clamp(Math.floor(h / 6) * .11, 0, .75)})`; g.fillRect(i, j, 1.6, 1.6) } } }); return el('div', { class: 'x-says x-beside' }, k.map.el, k.words)
  },
}
