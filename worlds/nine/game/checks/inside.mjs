// Does whoever walks on a way see where he goes? Goes along every way of the real nights, as the game lays them out, and tells where his eyes would be inside of something black: inside of the ground, inside of a cluster of things on the Heap (midden.js), or inside of anything built, as the card draws it from nearby (blocks.js). There his whole picture is black, or white.
//   node checks/inside.mjs [first night] [last night] [more] [high=1.1]     more: every place, not only the longest of a night. high: ask at this height, and not at that of the eyes. At 1.1 one finds what somebody walks through with his chest
import { atlas } from '../site/lib/atlas.js'
import { part, aloft } from '../site/lib/core.js'
import { surfacesOf } from '../site/lib/pieces.js'
import { compile } from '../site/lib/core.js'
import { blocksOf, poured, still } from '../site/lib/blocks.js'
import { posed } from '../site/lib/cast.js'
import { sceneOf } from '../site/lib/world-scene.js'
import { pile, places } from '../site/lib/midden.js'
import { valleyOf } from '../site/lib/valleys.js'

const [from = 1, to = 12] = process.argv.slice(2).map(Number).filter(n => n > 0), more = process.argv.includes('more'), EYES = +(process.argv.find(a => a.startsWith('high='))?.slice(5) ?? 1.6), NEAR = .16, STEP = .2
// The triangles of each kind of cluster, around its middle.
const once = aloft([[0, 0, 0]]), kinds = Array.from({ length: 10 }, (_, i) => surfacesOf(part('all').emit(pile({ seed: i + 1, steep: i < 5 ? 56 : 68 }), once), 1).flatMap(({ mesh: { position: P, index } }) => { const T = []; for (let j = 0; j < index.length; j += 3) T.push([0, 1, 2].map(k => [0, 1, 2].map(a => P[3 * index[j + k] + a]))); return T }))
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], hold = v => Math.min(1, Math.max(0, v))
// How far is it from a point to a triangle?
function away(p, [a, b, c]) {
  const u = sub(b, a), v = sub(c, a), w = sub(p, a), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), d = uu * vv - uv * uv; if (d > 1e-12) { const s = (vv * wu - uv * wv) / d, t = (uu * wv - uv * wu) / d; if (s >= 0 && t >= 0 && s + t <= 1) return Math.hypot(w[0] - s * u[0] - t * v[0], w[1] - s * u[1] - t * v[1], w[2] - s * u[2] - t * v[2]) }
  return Math.min(...[[a, b], [b, c], [c, a]].map(([q, r]) => { const e = sub(r, q), k = hold(dot(sub(p, q), e) / (dot(e, e) || 1)); return Math.hypot(p[0] - q[0] - k * e[0], p[1] - q[1] - k * e[1], p[2] - q[2] - k * e[2]) }))
}
// Everything built in a night, square by square, with its triangles as large as they are for whoever stands in front of them. They lie in a table of cells, one meter wide. Single parts can be right and their square wrong: once a stair was taken for a bush there, and got a body in its middle.
function builtIn(world) {
  const nodes = [], cells = new Map(); compile(sceneOf(world, { grows: [] })[0], { seed: 1 }).each(q => { if (still(q)) nodes.push(q) })
  for (const b of blocksOf(nodes, 24)[0]) {
    const { size, levels: [{ form }] } = poured(b, 1), { position: P } = posed(form, size, 0, 1, 1e9), I = form.index
    for (let j = 0; j < I.length; j += 3) {
      const T = [0, 1, 2].map(k => [0, 1, 2].map(a => P[3 * I[j + k] + a] + b.at[a])), side = [[0, 1], [1, 2], [2, 0]].map(([x, y]) => Math.hypot(...sub(T[x], T[y]))), long = Math.max(...side), half = side.reduce((a, l) => a + l, 0) / 2, area = Math.sqrt(Math.max(0, half * (half - side[0]) * (half - side[1]) * (half - side[2]))); if (2 * area / long < .1) continue          // a rope or a thin post hides nothing
      const t = { T, name: b.nodes[form.who[2 * I[j] + 1]]?.path.replace('/world/', '').replace(/#\d+/g, '') ?? '?' }, lo = k => Math.floor(Math.min(T[0][k], T[1][k], T[2][k]) - NEAR), hi = k => Math.floor(Math.max(T[0][k], T[1][k], T[2][k]) + NEAR)
      for (let x = lo(0); x <= hi(0); x++) for (let z = lo(2); z <= hi(2); z++) { const key = `${x},${z}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(t) }
    }
  }
  return p => cells.get(`${Math.floor(p[0])},${Math.floor(p[2])}`)?.find(({ T }) => away(p, T) < NEAR)?.name
}
// Every place in this valley at which somebody walks through something, and how many meters of ways there are.
export function faultsOf(world) {
  let all = 0; const high = world.tables.height.at, built = builtIn(world), piles = places(world).filter(q => q[0].startsWith('pile ')), found = []
  for (const w of world.trails.all) {
    const P = w.points; let run = null; const end = () => { if (run) found.push(run); run = null }
    // The points of a way are one meter apart, and a girder is thirty centimeters thick: asked only there, one misses four of ten. So it looks every twenty centimeters.
    for (let i = 1; i < P.length; i++) for (let from = P[i - 1], to = P[i], n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / STEP)), k = 1; k <= n; k++) {
      const u = k / n, p = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, z: from.z + (to.z - from.z) * u, under: from.under && to.under }, d = Math.hypot(to.x - from.x, to.z - from.z) / n, eye = p.y + EYES; all += d; let what = high(p.x, p.z) > eye - .15 && !p.under ? 'the ground' : null
      if (!what && p.x * p.x + p.z * p.z < 4600) for (const [name, x, y, z, turn, size] of piles) { const dx = p.x - x, dy = eye - y, dz = p.z - z; if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5 || Math.abs(dy) > 4.5) continue; const c = Math.cos(turn), s = Math.sin(turn), q = [(dx * c - dz * s) / size, dy / size, (dx * s + dz * c) / size]; if (kinds[+name.slice(5)].some(t => away(q, t) * size < NEAR)) { what = name; break } }
      what ??= built([p.x, eye, p.z]) ?? null
      if (what) { run ??= { way: w.key, what, x: p.x, y: p.y, z: p.z, long: 0 }; run.long += d } else end()
    } end()
  }
  found.sort((a, b) => b.long - a.long); return { found, all, clusters: piles.length }
}
if (import.meta.filename === process.argv[1]) {
  let bad = 0, all = 0; for (let n = from; n <= to; n++) { const world = atlas(valleyOf(n)), { found, all: long, clusters } = faultsOf(world); bad += found.length; all += long; console.log(`night ${n}: ${found.length ? found.length + (found.length > 1 ? ' places' : ' place') : 'free'}, ${clusters} clusters`); for (const q of more ? found : found.slice(0, 3)) console.log(`     ${q.what}, ${q.long.toFixed(1)} m long, on '${q.way}' at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}, ${q.y.toFixed(0)} m high, in ${world.region(q.x, q.z)}`) }
  console.log(bad ? `FAIL ${bad} places in ${to - from + 1} nights, on ${Math.round(all / 1000)} km of ways` : `ok   nobody walks through anything black, in ${to - from + 1} nights and on ${Math.round(all / 1000)} km of ways`); process.exit(bad ? 1 : 0)
}
