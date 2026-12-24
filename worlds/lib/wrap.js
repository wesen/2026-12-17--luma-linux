// One skin around pieces that move. It is a part of its own with the name 'skin'. It is found once, while everything is at rest. Every point of it remembers which pieces
// are near, and from then on it goes along with them. No drawing.
import { api, asks, part, arrangement, live, fail, kindOf, stateOf, identity, multiply, compose, point, frame, seen, resolve, clamp, unit, dot, cross } from './core.js'
import { netOf, joined, Moved, share, ended, inwards, together } from './lump.js'

const MOST = 4                                                 // so many pieces a point can remember
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const LOOKS = ['tint', 'shade', 'fade', 'marks', 'grain', 'tone', 'darker', 'sway']

// #region wrap
export const wrap = asks('wrap', { soft: .2, cell: null, folds: 0, deep: .5, ask: true, as: 'skin' }, (animal, how) => {
  if (kindOf(animal) !== 'part') fail('E247', `wrap() takes a part, not a ${kindOf(animal)}`, "For example wrap(part('animal').emit(…)). Everything in it whose shape is a lump gets one skin.")
  const s = stateOf(animal), name = s.alias ?? s.name, looks = Object.fromEntries(LOOKS.filter(k => k in s.set).map(k => [k, s.set[k]]))
  const where = arrangement.from({ label: 'wrap', makes: [how.as], refs: inside(s, how.as), frames: c => {
    const pieces = [], look = node => { for (const line of node.lines) for (const kid of line.kids) { const flesh = stateOf(kid.shape)?.node; if (flesh) pieces.push({ node: kid, flesh: ended(flesh), tint: kid.part.set.tint === looks.tint ? undefined : kid.paint.tint }); look(kid) } }, [root] = c.find(name)
    look(root)
    if (!pieces.length) fail('E248', `wrap() finds no lump in '${name}'`, 'Give its pieces shapes that are lumps, such as .shape(lump([0, 0, 0], 0.4)).')
    for (const p of pieces) p.node.shape = null                // the pieces themselves are not drawn any more
    const cache = c.host.wrapped = { skin: null, due: false }
    return [{ m: identity(), same: true, part: part.from({ ...stateOf(part(how.as)), set: { ...looks, shape: bending({ root, pieces, how, cache }) } }) }]
  } })
  // The stage runs a live setting for every picture. This one says that the skin has to follow its pieces again. It does so when
  // somebody asks for it, because only then all pieces are where they belong.
  const { tone: _, darker: __, ...set } = s.set                // these two speak about the skin, and the animal has none of its own
  return part.from({ ...s, set: { ...set, skin: live(c => { if (c.host?.wrapped) c.host.wrapped.due = true; return c.t }) } }).emit(part(how.as), where)
})
// #endregion
// The names of everything inside. What grows on the skin itself comes later.
function inside(s, own, all = new Set()) {
  for (const e of s.emits ?? []) {
    if (kindOf(e.child) !== 'part' || stateOf(e.where)?.refs?.includes(own)) continue
    const child = stateOf(e.child); all.add(child.alias ?? child.name).add(child.name); inside(child, own, all)
  }
  return [...all]
}

const bending = api('skin', {
  as: 'shape',
  start: s => ({ ...s, bends: true }),
  gives: {
    mesh: s => () => { const { cache } = s; cache.skin ??= dressed(s); if (cache.due) { cache.due = false; follow(cache.skin) } return cache.skin.mesh },
    count: (s, self) => { self.mesh(); return s.cache.skin.count },
    skin: (s, self) => { self.mesh(); return s.cache.skin },
    settle: s => () => { s.cache.skin ??= dressed(s); follow(s.cache.skin, true); return s.cache.skin.mesh },           // all of it at once, for tests
    label: () => 'lump', plain: () => false, bounds: () => undefined, ahead: () => [], detail: (s, self) => () => self,
    spine: () => u => ({ p: [0, u, 0], d: [0, 1, 0], x: [1, 0, 0] }),
  },
  docs: { $: 'One skin around pieces that move' },
})

// Where a piece is, seen from the animal, and the same taken back: nine numbers that turn a point of the animal into a point of
// the piece, and how large the piece is.
function seat(root, node) {
  const a = root.matrix, b = node.matrix, l = a[0] ** 2 + a[1] ** 2 + a[2] ** 2, d = [b[12] - a[12], b[13] - a[13], b[14] - a[14]], m = new Float64Array(26)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const x = c < 3 ? b[4 * c] : d[0], y = c < 3 ? b[4 * c + 1] : d[1], z = c < 3 ? b[4 * c + 2] : d[2]; m[4 * c + r] = (a[4 * r] * x + a[4 * r + 1] * y + a[4 * r + 2] * z) / l }
  const x = m.subarray(0, 3), y = m.subarray(4, 7), z = m.subarray(8, 11), all = dot(x, cross(y, z)); m[15] = 1
  m.set([cross(y, z), cross(z, x), cross(x, y)].flat().map(v => v / all), 16); m[25] = Math.cbrt(Math.abs(all))
  return m
}
const into = (m, [x, y, z], far = 1) => { x -= far * m[12]; y -= far * m[13]; z -= far * m[14]; return [m[16] * x + m[17] * y + m[18] * z, m[19] * x + m[20] * y + m[21] * z, m[22] * x + m[23] * y + m[24] * z] }

// #region perch
// Spots on the surface of another part, each as near as possible to one of these points, which are measured from whoever emits.
// Whatever sits there stands upright, and if the surface bends, it goes along.
export const perch = asks('perch', { turn: 0, grow: 'up' }, (name, list, { turn, grow }) => arrangement.from({ label: 'perch', makes: [], refs: [name], frames: c => {
  const hosts = c.find(name).filter(h => h.shape), from = c.host.matrix
  return hosts.length ? list.map((p, i) => {
    const goal = point(from, p); let near = Infinity, best = null
    for (const host of hosts) {
      const { position: q, normal: n, index } = host.shape.mesh(), own = seen(host.matrix, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...goal, 1]).slice(12)
      for (let k = 0; k < q.length; k += 3) { const d = (q[k] - own[0]) ** 2 + (q[k + 1] - own[1]) ** 2 + (q[k + 2] - own[2]) ** 2; if (d < near) { near = d; best = { host, p: point(host.matrix, [q[k], q[k + 1], q[k + 2]]), n: [n[k], n[k + 1], n[k + 2]] } } }
    }
    const { host, p: at, n } = best, m = host.matrix, up = grow === 'up' ? [0, 1, 0] : unit([0, 1, 2].map(k => m[k] * n[0] + m[4 + k] * n[1] + m[8 + k] * n[2])), way = resolve(turn, { ...c, i, n: list.length })
    return { m: multiply(frame(at, up), compose(identity(), way, 0, 0, 0, 0, 1)), host, world: true }
  }) : []
} }))
// #endregion

// #region remember
// Make the skin at rest. Then every point looks around: which pieces are near, where am I as seen from each of them, and how
// much does each of them have to say?
function remembered({ root, pieces, how }) {
  const { soft } = how, was = pieces.map(p => seat(root, p.node)), chain = pieces.map(p => p.node.context.piece?.name === 'Bone' ? p.node.up : p.node)
  // Bones in a row are one line and meet without a bonus. Everything else grows together.
  const group = chain.map((who, j) => chain.indexOf(who)), all = joined([...new Set(group)].map(g => joined(pieces.filter((_, j) => group[j] === g).map(p => new Moved(p.flesh, [...was[pieces.indexOf(p)].subarray(0, 16)])), 0)), soft)
  const box = all.box(), cell = how.cell ?? Math.max(...[0, 1, 2].map(k => box[k + 3] - box[k])) / 50, { points, ways, patches, ...count } = netOf(all, cell), n = points.length
  const boxes = pieces.map((p, j) => { const b = new Moved(p.flesh, was[j]).box(); return { b, thick: Math.min(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 } })
  const who = new Int16Array(MOST * n).fill(-1), say = new Float64Array(MOST * n), place = new Float64Array(3 * MOST * n), face = new Float64Array(3 * MOST * n), trees = new Array(MOST * n), told = []
  points.forEach((p, i) => {
    let near = [], most = -Infinity
    boxes.forEach(({ b, thick }, j) => {
      const far = Math.max(b[0] - p[0], p[0] - b[3], b[1] - p[1], p[1] - b[4], b[2] - p[2], p[2] - b[5])
      if (far > Math.max(soft, cell)) return
      const at = into(was[j], p), deep = was[j][25] * pieces[j].flesh.depth(...at); most = Math.max(most, deep); near.push({ j, at, deep, reach: Math.max(soft, thick / 2) })
    })
    near.sort((a, b) => b.deep - a.deep); const reach = near[0].reach
    near = near.filter(o => most - o.deep < reach).slice(0, MOST)
    for (const o of near) o.say = (1 - (most - o.deep) / reach) ** 2          // whoever is as near as the nearest has as much to say
    const sum = near.reduce((a, o) => a + o.say, 0), out = { along: 0, across: 0, colors: null }
    near.sort((a, b) => group[a.j] - group[b.j] || a.j - b.j).forEach((o, k) => {
      const q = MOST * i + k, { flesh, tint } = pieces[o.j]
      who[q] = o.j; say[q] = o.say / sum; place.set(o.at, 3 * q); face.set(into(was[o.j], ways[i], 0).map(v => v * was[o.j][25]), 3 * q)
      trees[q] = near.length > 1 ? flesh.trim(...o.at, Math.max(4 * cell, .7 * boxes[o.j].thick) / was[o.j][25]) : flesh
    })
    const [first] = [...near].sort((a, b) => b.deep - a.deep)
    for (const o of near) pieces[o.j].flesh.tell(...o.at, o.say / sum, o === first ? 1 : crispShare(first.deep - o.deep, soft), out, pieces[o.j].flesh.color ?? pieces[o.j].tint)
    if (out.colors) { let t = 0; for (const v of out.colors.values()) t += v; const own = Math.max(t, 1); for (const [c, v] of out.colors) out.colors.set(c, v / own) }
    told.push(out)
  })
  return { points, ways, patches, count, cell, who, say, place, face, trees, group, told, was }
}
// #endregion
const crispShare = (behind, soft) => { const t = clamp(1 - 2 * behind / Math.max(1e-6, soft)); return t * t }

// The buffers for the stage, and what the folds need: who is next to whom, and in which direction a place can be pressed together.
function dressed(s) {
  const r = remembered(s), { points, ways, patches, told } = r, n = points.length, colors = []
  const index = patches.flatMap(([a, b, c, d]) => dot(ways[a], ways[c]) >= dot(ways[b], ways[d]) ? [a, b, c, a, c, d] : [a, b, d, b, c, d])
  for (const t of told) for (const c of t.colors?.keys() ?? []) if (!colors.includes(c)) colors.push(c)
  const hue = colors.length ? { list: colors, share: new Float32Array(n * colors.length) } : null
  told.forEach((t, i) => { for (const [c, v] of t.colors ?? []) hue.share[i * colors.length + colors.indexOf(c)] = v })
  const bare = Float64Array.from(points.flat()), out = Float64Array.from(ways.flat())
  const skin = { ...s, ...r, bare, out, now: r.was, stirred: new Float64Array(s.pieces.length), deep: new Float64Array(n), count: { ...r.count, cell: r.cell, points: n, triangles: index.length / 3 }, version: 0 }
  for (let i = 0; i < n; i++) skin.deep[i] = depthOf(skin, i, points[i][0], points[i][1], points[i][2], false)
  skin.mesh = { position: Float32Array.from(bare), normal: Float32Array.from(out), along: Float32Array.from(told, t => clamp(t.along)), across: Float32Array.from(told, t => clamp(t.across)), index: new Uint32Array(index), hue, version: 0 }
  if (s.how.folds) skin.fold = foldable(skin)
  return skin
}

// How deep is a point inside of the pieces that point i of the skin remembers, wherever they are now?
function depthOf({ who, trees, group, now, how: { soft } }, i, x, y, z, slope) {
  let deep = 0, own = 0, last = -1, row = 0, p = 0, q = 0, r = 0, a = 0, b = 0, c = 0
  for (let k = MOST * i; k < MOST * i + MOST && who[k] >= 0; k++) {
    const j = who[k], m = now[j], u = x - m[12], v = y - m[13], w = z - m[14], s = m[25]
    const X = m[16] * u + m[17] * v + m[18] * w, Y = m[19] * u + m[20] * v + m[21] * w, Z = m[22] * u + m[23] * v + m[24] * w
    const d = s * (slope ? trees[k].slope(X, Y, Z) : trees[k].depth(X, Y, Z))
    let g0 = 0, g1 = 0, g2 = 0
    if (slope) { const [e, f, g] = inwards; g0 = s * (m[16] * e + m[19] * f + m[22] * g); g1 = s * (m[17] * e + m[20] * f + m[23] * g); g2 = s * (m[18] * e + m[21] * f + m[24] * g) }
    if (group[j] === last) { if (d > own) { own = d; a = g0; b = g1; c = g2 } continue }          // the next bone of the same row
    if (last >= 0) { const t = row++ ? share(deep, own, soft) : 1; deep = t === 1 ? own : together(deep, own, soft); p += t * (a - p); q += t * (b - q); r += t * (c - r) }
    last = group[j]; own = d; a = g0; b = g1; c = g2
  }
  const t = row ? share(deep, own, soft) : 1
  if (slope) { inwards[0] = p + t * (a - p); inwards[1] = q + t * (b - q); inwards[2] = r + t * (c - r) }
  return row ? together(deep, own, soft) : own
}

// A large skin is brought up to date bit by bit, a part of it in every picture. What is this large moves slowly.
const PATIENCE = 7                                             // milliseconds for one picture
function follow(skin, whole = false) {
  const { root, pieces, mesh, bare, out } = skin, before = skin.now, n = bare.length / 3
  const now = skin.now = pieces.map(p => seat(root, p.node)); let news = false
  now.forEach((m, j) => { for (let k = 0; k < 15; k++) if (Math.abs(m[k] - before[j][k]) > 1e-6) { skin.stirred[j] = n; news = true; break } })
  if (!news && !skin.stirred.some(k => k > 0)) return
  const begun = performance.now(), step = whole ? n : Math.min(n, skin.step ?? n)
  let i = skin.next ?? 0; for (let k = 0; k < step; k++, i = i + 1 === n ? 0 : i + 1) moved(skin, i)
  skin.next = i; for (let j = 0; j < pieces.length; j++) skin.stirred[j] = Math.max(0, skin.stirred[j] - step)
  const spent = performance.now() - begun; if (!whole) skin.step = spent < 1 ? n : Math.max(2000, Math.ceil(step * clamp(PATIENCE / spent, .5, 2)))
  mesh.position.set(bare); mesh.normal.set(out)
  if (skin.fold) crease(skin)
  mesh.version++
}

// #region follow
// Where is point i of the skin now? At rest it has written down up to MOST pieces: their numbers in who, their shares in say, its own
// place as each of them sees it in place, and the way out in face. now says where every piece is at this moment, in twelve numbers.
// Below, (x, y, z) becomes the mean of the places and (a, b, c) that of the ways out. bare and out keep the result.
function moved(skin, i) {
  const { who, say, place, face, deep, bare, out, cell, how, now, stirred } = skin, most = 2 * cell, from = MOST * i
  let some = false; for (let k = from; k < from + MOST && who[k] >= 0; k++) some ||= stirred[who[k]] > 0
  if (!some) return
  // 1. Every piece that the point remembers takes it along. The mean of these places counts, by how much each has to say.
  let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0
  for (let k = from; k < from + MOST && who[k] >= 0; k++) {
    const m = now[who[k]], w = say[k], u = place[3 * k], v = place[3 * k + 1], s = place[3 * k + 2], e = face[3 * k], f = face[3 * k + 1], g = face[3 * k + 2]
    x += w * (m[0] * u + m[4] * v + m[8] * s + m[12]); y += w * (m[1] * u + m[5] * v + m[9] * s + m[13]); z += w * (m[2] * u + m[6] * v + m[10] * s + m[14])
    a += w * (m[0] * e + m[4] * f + m[8] * g); b += w * (m[1] * e + m[5] * f + m[9] * g); c += w * (m[2] * e + m[6] * f + m[10] * g)
  }
  let l = Math.sqrt(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l
  // 2. The mean of two places is not on the skin any more. So the point asks again how deep it is, and goes to the depth
  //    that it had at rest. If the way was long, it asks a second time, and for the way out as well.
  if (how.ask && who[from + 1] >= 0) {
    let far = clamp(depthOf(skin, i, x, y, z, false) - deep[i], -most, most)
    x += far * a; y += far * b; z += far * c
    if (Math.abs(far) > .12 * cell) {
      far = clamp(depthOf(skin, i, x, y, z, true) - deep[i], -most, most)
      const [p, q, r] = inwards; l = -Math.sqrt(p * p + q * q + r * r) || -1; a = p / l; b = q / l; c = r / l
      x += far * a; y += far * b; z += far * c
    }
  }
  bare[3 * i] = x; bare[3 * i + 1] = y; bare[3 * i + 2] = z; out[3 * i] = a; out[3 * i + 1] = b; out[3 * i + 2] = c
}
// #endregion

// Where two pieces meet, the skin can be pressed together in the direction from one to the other.
function foldable({ points, ways, patches, who, say, pieces, was, how: { folds } }) {
  const n = points.length, beside = points.map(() => new Set()), corners = points.map(() => []), list = []
  for (const q of patches) q.forEach((a, k) => { beside[a].add(q[(k + 1) % 4]).add(q[(k + 3) % 4]); corners[a].push(q) })
  const middle = pieces.map((p, j) => { const b = new Moved(p.flesh, was[j]).box(); return [0, 1, 2].map(k => (b[k] + b[k + 3]) / 2) })
  for (let i = 0; i < n; i++) {
    if (who[MOST * i + 1] < 0) continue
    // The two that have the most to say.
    const slots = [0, 1, 2, 3].filter(k => who[MOST * i + k] >= 0).sort((a, b) => say[MOST * i + b] - say[MOST * i + a]).slice(0, 2).map(k => who[MOST * i + k]).sort((a, b) => a - b), way = unit(minus(middle[slots[1]], middle[slots[0]]))
    const near = [...beside[i]], steps = near.map(j => dot(minus(points[j], points[i]), way)), sum = steps.reduce((a, v) => a + v * v, 0)
    if (sum < 1e-9) continue
    const share = steps.map(v => v / sum), t = [0, 1, 2].map(k => near.reduce((a, j, q) => a + share[q] * (points[j][k] - points[i][k]), 0))
    list.push({ i, near, share, long: Math.hypot(...t), phase: Math.PI * dot(points[i], way) / folds, corners: corners[i] })
  }
  return { list, short: new Float64Array(n).fill(1), high: new Float64Array(n) }
}

// #region crease
// 3. Where the way has become shorter, there is more skin than room. It goes up and down like a roof: half a fold of skin is
//    the long side of a triangle, half the room that it has now is the short one, and the third side is how high it rises.
function crease({ fold: { list, short, high }, bare, out, how, mesh }) {
  for (const { i, near, share, long } of list) {
    let x = 0, y = 0, z = 0
    for (let q = 0; q < near.length; q++) { const j = 3 * near[q], s = share[q]; x += s * (bare[j] - bare[3 * i]); y += s * (bare[j + 1] - bare[3 * i + 1]); z += s * (bare[j + 2] - bare[3 * i + 2]) }
    short[i] = Math.min(1, Math.sqrt(x * x + y * y + z * z) / long)
  }
  for (const { i, near, phase } of list) {
    let s = 2 * short[i]; for (const j of near) s += short[j]; s = clamp(s / (2 + near.length), .4, 1)
    high[i] = s > .99 ? 0 : how.deep * how.folds / 2 * Math.sqrt(1 - s * s) * (Math.abs(Math.sin(phase)) - .6)
    for (let k = 0; k < 3; k++) mesh.position[3 * i + k] = bare[3 * i + k] + high[i] * out[3 * i + k]
  }
  // Its way out is the mean of the ways out of the patches around it.
  const p = mesh.position, at = i => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]
  for (const { i, near, corners } of list) if (high[i] || near.some(j => high[j])) {
    let n = [0, 0, 0]
    for (const [a, b, c, d] of corners) { const u = minus(at(c), at(a)), v = minus(at(d), at(b)), w = cross(u, v); n = [n[0] + w[0], n[1] + w[1], n[2] + w[2]] }
    mesh.normal.set(unit(n), 3 * i)
  }
}
// #endregion
