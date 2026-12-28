// Water that runs and falls, in the hand of the book: a sheet that carries the color, strokes that run down on it, foam as dots, and mist at the foot.
// The sea and the fen are the water of the place (stage.js). This is all the water that lies higher.
import { part, asks, random, noise, aloft, live, unit } from './core.js'
import { shape, Sheet, tube, orb } from './shapes.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { lineOf } from './spans.js'

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const still = [[0, 0, 0]]

// #region stream
// A stream along points [x, y, z], where y is its surface. Its edges are uneven, and in the middle it lies a little higher. after: how many meters of it have come before this piece.
export const stream = asks('stream', { wide: 3, seed: 1, after: 0 }, (list, { wide, seed, after }) => {
  const line = lineOf(list), n = Math.max(2, Math.round(line.long / .7)), water = shape('stream', () => {
    const s = new Sheet(), m = 6
    for (let i = 0; i <= n; i++) { const f = line.frame(i / n * line.long); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, w = wide / 2 * (1 + .45 * (noise((after + i / n * line.long) * .33 + 7, (v < 0 ? 3 : 9) + seed) - .4)); s.vertex(add(add(f.p, f.right, v * w), [0, 1, 0], .05 - .12 * v * v), 1, .86) } }
    s.weave(0, n + 1, m + 1, false); s.index.reverse(); return s
  })
  return part('stream').shape(water).marks('land').tint('water').shade('deep').fade('foam')
})
// #endregion

// #region fall
// Water that leaves the rock at one point and comes down at another. It is thrown a little forwards, and tears into strands on the way.
// The strokes on it run down: each is a thin blade that starts at the lip, falls faster and faster, and begins again.
const blade = shape('stroke', () => { const s = new Sheet(); for (const [y, w] of [[0, .1], [.25, 1], [.7, .8], [1, .05]]) for (const x of [-1, 1]) s.vertex([x * w * .5, y, 0], y, x < 0 ? 0 : 1); for (let i = 0; i < 3; i++) { const a = 2 * i; s.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } return s }), ball = orb({ size: 1, squash: .55, bumps: .3, detail: 1 })          // the same for all falls
export const fall = asks('kit.fall', { wide: 5, strokes: 40, seed: 1, mist: true }, (from, to, { wide, strokes, seed, mist }) => {
  const high = Math.max(.2, from[1] - to[1]), rng = random('fall' + seed), way = unit([to[0] - from[0], 0, to[2] - from[2]]), right = [-way[2], 0, way[0]], long = Math.hypot(to[0] - from[0], to[2] - from[2])
  // Where is the water u of the way down? It leaves the lip level, and falls as anything falls.
  const at = (u, v, out = 0) => { const drop = u * u, w = wide / 2 * (1 - .22 * u + .1 * Math.sin(5 * u)); return [from[0] + way[0] * (long * u + out) + right[0] * v * w, from[1] - high * drop, from[2] + way[2] * (long * u + out) + right[2] * v * w] }
  const sheet = shape('fall', o => {
    const s = new Sheet(), m = 18, n = Math.max(6, Math.round(Math.min(40, high * 1.4) * Math.sqrt(o.share ?? 1))), list = ['haze', 'water', 'mint'], share = []
    for (let i = 0; i <= n; i++) { const u = Math.sqrt(i / n); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, fold = .5 * noise(j * .9 + 3, u * 2 + seed) + .25 * noise(j * 2.1, u * 5), k = noise(j * 1.27 + seed, u * .9); s.vertex(at(u, v * (1 + .12 * (noise(j * .7 + 20, u * 6) - .5)), fold * soft(0, .25, u)), u, j / m); share.push(soft(.34, .5, k), soft(.36, .2, k) * .85, soft(.5, .62, noise(j * .8 + 40, u * 1.7)) * .4) } }
    // Lower down it tears: holes between the strands.
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = Math.sqrt((i + .5) / n); if (noise(j * .62 + seed * 3.3, u * 1.6 + 4) > 1.2 - .5 * u && high > 3) continue; const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; s.index.push(a, b, c, b, d, c) }
    s.hue = { list, share: Float32Array.from(share) }
    return s
  })
  const runs = Array.from({ length: strokes }, () => ({ v: rng(-.96, .96), late: rng(), long: rng(.05, .13), out: rng(.3, .55) }))
  const time = Math.sqrt(2 * high / 9.8) * 1.5
  const stroke = part('stroke').shape(blade).tint('haze').fade('haze').shade('foam').glow(.3).tone('white')
    .follow(live(({ i, t }) => { const r = runs[i], u = ((t / time + r.late) % 1 + 1) % 1, p = at(u, r.v, r.out), a = Math.atan2(way[0], way[2]); const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, ...p, 1] }))
    .size(live(({ i, t }) => { const r = runs[i], u = ((t / time + r.late) % 1 + 1) % 1; return [.1 + .16 * r.long / .1 * wide / 6, Math.max(.05, high * r.long * (.35 + 1.9 * u)), 1] }))
  const all = part('fall').emit(part('sheet').shape(sheet).marks('plain').tint('foam').shade('foam').fade('haze').tone('white'), aloft(still)).emit(stroke, aloft(runs.map(() => [0, 0, 0])))
  if (!mist) return all
  // Foam where it comes down: balls that grow and shrink, each in its own time.
  const spots = Array.from({ length: Math.round(8 + wide * 2.4) }, () => { const a = rng(TAU), d = Math.sqrt(rng()) * wide * .62; return [to[0] + Math.sin(a) * d + way[0] * wide * .12, to[1], to[2] + Math.cos(a) * d + way[2] * wide * .12] })
  return all.emit(part('foam').shape(ball).tint('haze').shade('foam').fade('haze').tone('white').size(live(({ i, t }) => (.35 + .1 * wide) * (.55 + .45 * Math.sin(t * 2.1 + i * 2.4)) + .1)), aloft(spots))
})
// #endregion

// #region pools
// The pools on the steps: one flat surface for each step, cut by the land itself, which stands higher at every rim. height(x, z) is the land, level says how high the water of a step stands.
export function poolsOf(height, { from, to, cell = 1, level }) {
  return shape('pools', () => {
    const s = new Sheet(), n = Math.round((to[0] - from[0]) / cell), m = Math.round((to[1] - from[1]) / cell), y = new Float32Array((n + 1) * (m + 1)), known = new Map()
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) y[j * (n + 1) + i] = height(from[0] + i * cell, from[1] + j * cell)
    const vertex = (i, j, l) => { const key = `${i},${j},${Math.round(l * 50)}`; if (!known.has(key)) known.set(key, s.vertex([from[0] + i * cell, l, from[1] + j * cell], 1, .74)); return known.get(key) }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const q = [y[j * (n + 1) + i], y[j * (n + 1) + i + 1], y[(j + 1) * (n + 1) + i], y[(j + 1) * (n + 1) + i + 1]], low = Math.min(...q), l = level(from[0] + (i + .5) * cell, from[1] + (j + .5) * cell, low); if (l === null || low > l - .03) continue
      const a = vertex(i, j, l), b = vertex(i + 1, j, l), c = vertex(i, j + 1, l), d = vertex(i + 1, j + 1, l); s.index.push(a, c, b, b, c, d)
    }
    if (!s.index.length) { const a = s.vertex([0, -99, 0]); s.index.push(a, a, a) }
    return s
  })
}
// #endregion
export { hold, lerp, tube }
