// Sweeps: a surface around a line. An outline is carried along a rail, and the corners of neighboring rings are joined by triangles.
// A sweep can hold several lines. Every further line starts inside the skin that is there already, and flows out of it.
import { api, asks, arrangement, part, fail, kindOf, stateOf, resolve, ease, noise, mix, clamp, unit, cross, dot } from './core.js'
import { Sheet, finish, some } from './shapes.js'
import { rail, cubic } from './rail.js'
import { along } from './grow.js'

const TAU = 2 * Math.PI, TURN = Math.PI / 180
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const call = (value, u) => typeof value === 'function' ? value(u) : value
const oval = r => typeof r === 'number' ? [r, r] : r

// ---------------------------------------------------------------- the outline

// #region outline
// The outline: for v from 0 to 1, once around, a point [side, front] in units of the radius.
// v = 0 is the front, a quarter is the side, and a half is the back.
const circle = v => [Math.sin(TAU * v), Math.cos(TAU * v)]
const scaled = (v, k) => [k * Math.sin(TAU * v), k * Math.cos(TAU * v)]
function outlineOf({ outline, ridges, ridge }) {
  if (kindOf(outline) === 'list') {                            // a list of points is a closed line, like any other rail
    const turned = outline.reduce((sum, [x, y], i) => { const [a, b] = outline[(i + 1) % outline.length]; return sum + x * b - a * y }, 0)
    const line = rail((turned > 0 ? [outline[0], ...outline.slice(1).reverse()] : outline).map(([x, y]) => [x, y, 0])).loop(), at = line.at
    return v => at(v).slice(0, 2)
  }
  if (!outline && !ridges) return circle
  const grooves = v => ridges ? 1 + ridge * Math.cos(ridges * TAU * v) : 1
  return outline ? (v, u) => scaled(v, outline(v, u) * grooves(v)) : v => scaled(v, grooves(v))
}
// #endregion

// Bumps: noise that depends on the place in space, so that it goes on over every seam.
const bump = ([x, y, z], g) => noise(x / g + .37 * z / g + 31.4, y / g + .71 * z / g + 17.2) + noise(z / g - .29 * y / g + 9.7, x / g + .53 * y / g + 41.9) - 1

// One line of the skin, ready to be asked. surface(u, v) is a point of the skin.
function body(s, strand) {
  const spine = strand.line.spine, long = strand.line.length, form = strand.plain ? circle : (s.form ??= outlineOf(s)), closed = strand.line.closed
  const wide = u => oval(call(strand.radius, u)), twist = u => s.twist === 0 ? 0 : typeof s.twist === 'function' ? s.twist(u) * TURN : s.twist * TURN * u
  const surface = (u, v, more = 1) => {
    const { p, d, x } = spine(u), front = cross(x, d), [w, t] = wide(u), [a, b] = form(v, u), q = twist(u), c = Math.cos(q), n = Math.sin(q)
    const side = a * w * more, high = b * t * more                 // the point of the outline, then turned by the twist
    const out = plus(x.map(v => v * (side * c + high * n)), front, high * c - side * n), point = plus(p, out)
    return s.rough && !strand.plain ? plus(point, out, s.rough * bump(point, s.grain)) : point
  }
  // Where does a point lie, as seen from the line? u is the nearest place, v the direction, and k is 1 on the skin and more outside.
  const seen = (q, near) => {
    let u = near
    for (let i = 0; i < 5; i++) { const { p, d } = spine(u), step = dot(minus(q, p), d) / long; u = clamp(u + step); if (Math.abs(step) < 1e-5) break }
    const { p, d, x } = spine(u), o = minus(q, p), a = dot(o, x), b = dot(o, cross(x, d)), [w, t] = wide(u), g = twist(u), c = Math.cos(g), n = Math.sin(g)
    const side = (a * c - b * n) / Math.max(1e-6, w), high = (a * n + b * c) / Math.max(1e-6, t), v = (Math.atan2(side, high) / TAU + 1) % 1, [e, f] = form(v, u)
    return { u, v, k: Math.hypot(side, high) / Math.max(1e-6, Math.hypot(e, f)) }
  }
  const normal = (u, v) => { const e = .004, a = clamp(u - e), b = clamp(u + e); return unit(cross(minus(surface(u, v + e), surface(u, v - e)), minus(surface(b, v), surface(a, v)))) }
  return { ...strand, long, spine, form, wide, twist, surface, seen, normal, closed, base: strand.base ?? 0, share: strand.share ?? 1 }
}

// ---------------------------------------------------------------- how many corners, how many rings

// #region sides
// A circle with n corners is cut short by r * (1 - cos(180° / n)) in the middle of every side.
// Take as many corners as are needed to keep this gap small enough.
const sidesFor = (r, gap) => Math.ceil(Math.PI / Math.acos(1 - Math.min(.9, gap / r)))
// #endregion
// Any other outline is measured: how far are its points from the sides between the corners?
function sidesOf(b, gap, least) {
  const u = widest(b), [w, t] = b.wide(u), r = Math.max(w, t), first = clamp(sidesFor(r, gap), least, 96)
  if (b.form === circle) return first
  const fine = 240, line = Array.from({ length: fine }, (_, i) => b.form(i / fine, u).map((x, k) => x * [w, t][k]))
  for (let n = Math.max(first, 6); n < 96; n = Math.ceil(n * 1.2)) {
    let most = 0
    for (let i = 0; i < fine; i++) { const q = i / fine * n, k = Math.floor(q), a = b.form(k / n, u), c = b.form((k + 1) % n / n, u), at = [0, 1].map(j => mix(a[j], c[j], q - k) * [w, t][j]); most = Math.max(most, Math.hypot(line[i][0] - at[0], line[i][1] - at[1])) }
    if (most < 1.5 * gap) return n
  }
  return 96
}
const widest = b => { let best = 0, most = 0; for (let i = 0; i <= 20; i++) { const r = Math.max(...b.wide(i / 20)); if (r > most) { most = r; best = i / 20 } } return best }

// #region rings
// The longest step from one ring to the next. A straight step under a bend with the radius q leaves a gap of step² / (8 q).
// Rings therefore stand close together where the line bends, where the skin is twisted, and where it swells.
function ringsOf(b, gap, from, s) {
  if (s.rings) { const n = some(s.rings, { share: s.keep }, 3); return Array.from({ length: n + 1 }, (_, i) => mix(from, 1, i / n)) }
  const n = 90, h = .5 / n, density = []
  for (let i = 0; i < n; i++) {
    const u = mix(from, 1, (i + .5) / n), a = b.spine(clamp(u - h)).d, c = b.spine(clamp(u + h)).d, r = Math.max(...b.wide(u)), away = 2 * h * b.long
    const bend = Math.acos(clamp(dot(a, c), -1, 1)) / away, spin = (b.twist(clamp(u + h)) - b.twist(clamp(u - h))) / away
    const swell = Math.abs(Math.max(...b.wide(clamp(u + h))) - 2 * r + Math.max(...b.wide(clamp(u - h)))) / (away / 2) ** 2
    const step = Math.sqrt(8 * gap / Math.max(1e-6, bend * (1 + bend * r) + r * spin * spin + swell))
    density.push(1 / Math.min(step, s.rough && !b.plain ? .5 * s.grain : Infinity, 9 * r + 4 * gap, b.long / (s.outline?.length > 1 ? 40 : 3)))
  }
  const total = density.reduce((x, y) => x + y, 0) * (1 - from) * b.long / n, rings = clamp(Math.ceil(total), 2, 400), out = [from]
  let sum = 0, k = 1
  for (let i = 0; i < n; i++) { const next = sum + density[i] * (1 - from) * b.long / n / total * rings; while (k < rings && next >= k) { out.push(mix(from, 1, (i + (k - sum) / (next - sum)) / n)); k++ } sum = next }
  return [...out, 1]
}
// #endregion

// ---------------------------------------------------------------- triangles

function build(s) {
  const out = new Sheet(), bodies = s.strands.map(strand => body(s, strand)), most = Math.max(...bodies.map(b => Math.max(...b.wide(widest(b))))), gap = (s.gap ?? .016 * most) / s.keep
  bodies.forEach(b => {
    const host = b.host === null || b.host === undefined ? null : bodies[b.host], r = Math.max(...b.wide(0))
    b.plain = b.plain || !!host && (s.ridge ?? 0) * r + (s.rough ?? 0) * r < gap          // nobody would see the ridges of a twig
    if (b.plain) Object.assign(b, body(s, { ...s.strands[bodies.indexOf(b)], plain: true }), { plain: true })
    const n = s.sides ? some(s.sides, { share: s.keep }, 3) : sidesOf(b, gap, r < 1.5 * gap ? 3 : r < 4 * gap ? 4 : 6)
    const bark = Math.max(1, Math.round(TAU * r / 3.2))                          // wide trunks carry the marks several times around
    const put = (p, u, v) => out.vertex(p, (b.base + b.share * u), v * bark)
    // Every ring has one corner more than it has sides. The last one stands where the first one does, so that the marks run on to the end.
    const ring = at => { const first = out.along.length; for (let i = 0; i <= n; i++) put(at(i % n / n, i), at.u ?? 0, i / n); out.twins.push([first, first + n]); return first }
    // #region join
    // Join two rings. Every side of the ring gets two triangles.
    const join = (a, c) => {
      for (let i = 0; i < n; i++) out.index.push(a + i, a + i + 1, c + i, a + i + 1, c + i + 1, c + i)
    }
    // #endregion
    let last = null, from = 0
    if (host) ({ last, from } = collar(s, out, host, b, n, gap, put))
    const rings = ringsOf(b, gap, from, s)
    rings.forEach((u, j) => {
      if (j === 0 && last !== null) return
      const next = ring(Object.assign(v => b.surface(u, v), { u }))
      if (last !== null) join(last, next); else if (!host && !b.closed) end(out, b, n, next, 0, -1, gap, s, put)
      last = next
    })
    if (!b.closed) end(out, b, n, last, 1, 1, gap, s, put)
    b.sides = n; b.rings = rings.length
  })
  s.count = bodies.map(b => ({ sides: b.sides, rings: b.rings }))
  return out
}

// Close an end: with a small dome, sawn off, or not at all.
function end(out, b, n, ring, u, way, gap, s, put) {
  const { p, d } = b.spine(u), [w, t] = b.wide(u), r = Math.min(w, t), fan = (a, top) => { for (let i = 0; i < n; i++) way > 0 ? out.index.push(a + i, a + i + 1, top) : out.index.push(a + i + 1, a + i, top) }
  const inner = (k, back) => { const first = out.along.length; for (let i = 0; i <= n; i++) put(plus(plus(p, minus(b.surface(u, i % n / n), p), k), d, back), u, i / n); out.twins.push([first, first + n]); return first }
  const join = (a, c) => { for (let i = 0; i < n; i++) way > 0 ? out.index.push(a + i, a + i + 1, c + i, a + i + 1, c + i + 1, c + i) : out.index.push(a + i, c + i, a + i + 1, a + i + 1, c + i, c + i + 1) }
  if (r < 1e-4) return
  if (s.hollow && way > 0) {                                  // an open mouth: a lip, then walls that go back inside
    const lip = inner(.84, .02 * r), deep = inner(.62, -.9 * r); join(ring, lip); join(lip, deep); fan(deep, put(plus(p, d, -1.6 * r), u, .5)); return
  }
  if (s.sawn) { const edge = inner(1, 0); for (let i = 0; i <= n; i++) out.given.push([edge + i, d.map(v => way * v)]); const top = put(p, u, .5); out.given.push([top, d.map(v => way * v)]); fan(edge, top); return }
  if (r > 3 * gap) for (const a of [35, 65]) { const next = inner(Math.cos(a * TURN), way * .85 * r * Math.sin(a * TURN)); join(ring, next); ring = next }
  fan(ring, put(plus(p, d, way * .85 * r), u, .5))
}

// #region collar
// A branch leaves the skin that carries it, its host. Every column of its corners goes out by itself, in two steps.
//
// Step 1. March along the branch until this column is outside of the host. Then halve the last step.
// The column stands farther out than the branch is thick, 1.7 times for a collar of 0.7. This makes the foot wider.
function comesOut(host, branch, v, { wider, step }) {
  // How the host sees a point of the column: q.k is 1 on its skin, and more outside.
  const seen = u => host.seen(branch.surface(u, v, wider), branch.at)
  let u = 0
  while (seen(u).k <= 1 && u < FAR) u += step                  // march
  let inside = u - step
  if (u > 0 && u < FAR) for (let i = 0; i < 8; i++) {          // halve
    const middle = (inside + u) / 2
    seen(middle).k > 1 ? u = middle : inside = middle
  }
  const q = seen(u)
  return { u, p: host.surface(q.u, q.v), normal: host.normal(q.u, q.v) }
}
// Step 2. Lead the column from the skin of the host over to the skin of the branch. Four facts make this stretch.
function leadOver(branch, v, begin, { p, normal }, reach) {
  const goal = branch.surface(begin + reach, v)                // two points: p, and this one
  const way = minus(goal, p), long = Math.hypot(...way)
  // The speed at p: along the skin of the host, and no longer than the way.
  const flat = plus(way, normal, -dot(way, normal)), l = Math.hypot(...flat) || 1
  const start = flat.map(x => x * Math.min(2.4, long / l))
  // The speed at the goal: along the branch, as far as it runs there.
  const end = branch.spine(begin + reach).d.map(x => x * reach * branch.long)
  return t => cubic(p, goal, start, end, t)
}
// #endregion
const FAR = .92                                                 // a branch that is still inside after 92% of its length stays inside

// All columns together: rings that begin at different places, and end as one ring of the branch.
function collar(s, out, host, b, n, gap, put) {
  const wide = Math.max(...b.wide(0)), step = Math.max(.12 * Math.min(...host.wide(b.at)), .25 * wide, b.long / 400) / b.long
  if (wide < 2 * gap || s.collar === 0) { const first = out.along.length; for (let i = 0; i <= n; i++) put(b.surface(0, i % n / n), 0, i / n); out.twins.push([first, first + n]); return { last: first, from: 0 } }
  const columns = Array.from({ length: n }, (_, i) => {
    const v = i / n, c = comesOut(host, b, v, { wider: 1 + s.collar, step })
    return { ...c, v, p: plus(c.p, c.normal, -.8 * gap) }                      // a little below the skin, so that no slit is seen
  })
  const ripe = columns.filter(c => c.u < FAR).map(c => c.u).sort((x, y) => x - y), latest = ripe.at(-1) ?? 0
  const reach = Math.min(.45, (.7 + 1.7 * s.collar) * wide / b.long), from = Math.min(.95, latest + reach), rows = wide > 8 * gap ? 8 : 5
  for (const c of columns) { c.begin = Math.min(c.u, from - .02); c.lead = leadOver(b, c.v, c.begin, c, reach) }
  let last = null
  for (let k = 0; k <= rows; k++) {
    const first = out.along.length
    for (let i = 0; i <= n; i++) {
      const c = columns[i % n], u = mix(c.begin, from, (k / rows) ** 1.25), t = (u - c.begin) / reach
      if (t < 1) out.given.push([first + i, c.normal, 1 - ease(.12, .8, t)])       // the normal of the host fades out little by little
      put(t < 1 ? c.lead(t) : b.surface(u, c.v), u, i / n)
    }
    out.twins.push([first, first + n])
    if (last !== null) for (let i = 0; i < n; i++) out.index.push(last + i, last + i + 1, first + i, last + i + 1, first + i + 1, first + i)
    last = first
  }
  return { last, from }
}

// ---------------------------------------------------------------- a tree of pieces becomes lines

// #region strands
// Take a tree of pieces apart into lines. A piece goes on in the widest piece that starts at its end. All others that grow from it start a line of their own.
export function strands(pieces, wide = q => [q.width, q.end]) {
  const all = pieces.filter(q => q.length > 0), inside = new Set(all), kids = new Map(all.map(q => [q, []])), reach = new Map(), on = new Map()
  // Who carries a piece, and where? A piece without a length carries nothing itself, so its own carrier does.
  for (const q of all) { let { up, u } = q; while (up && !inside.has(up)) ({ up, u } = up); on.set(q, { up, u }); kids.get(up)?.push(q) }
  for (const q of [...all].reverse()) reach.set(q, q.length + Math.max(0, ...kids.get(q).map(k => reach.get(k))))      // the longest way from here to a tip
  const heir = q => kids.get(q).filter(k => on.get(k).u > .99 && k.tilt < 80).sort((a, b) => wide(b)[0] - wide(a)[0] || reach.get(b) - reach.get(a) || a.tilt - b.tilt)[0]
  const lines = [], home = new Map()                          // home: on which line a piece lies, and between which distances
  for (const first of all) {
    if (home.has(first)) continue
    const { up, u } = on.get(first), line = { pieces: [], points: [], widths: [], host: up ? home.get(up).line : null, up, u }
    const put = (p, w) => { line.points.push(p); line.widths.push(w) }, spot = (q, u) => { const f = along(q, u); return [f[12], f[13], f[14]] }
    if (line.host !== null) { const f = first.frame, r = (up.width + (up.end - up.width) * u) / 2, l = Math.hypot(f[4], f[5], f[6]); put([12, 13, 14].map((k, i) => f[k] - f[4 + i] / l * r), wide(first)[0]) }      // it begins on the middle line of the piece that carries it
    let far_ = 0
    for (let q = first; q; q = heir(q)) {
      const [w, e] = wide(q), next = heir(q), n = 1 + Math.floor(Math.abs(q.bend) / 30), at = far_
      if (!line.pieces.length) put(spot(q, 0), w)
      for (let k = 1; k < n; k++) put(spot(q, k / n), mix(w, e, k / n))
      const tip = spot(q, 1), start = next ? spot(next, 0) : tip
      put(tip.map((v, k) => (v + start[k]) / 2), next ? (e + wide(next)[0]) / 2 : e)
      line.pieces.push(q); far_ += q.length; home.set(q, { line: lines.length, from: at, to: far_ })
    }
    line.long = far_; lines.push(line)
  }
  // How far each line begins from the root, and how far the farthest tip is.
  let most = 0
  for (const line of lines) { const h = line.host === null ? null : home.get(line.up); line.start = h ? lines[h.line].start + mix(h.from, h.to, line.u) : 0; line.at = h ? mix(h.from, h.to, line.u) / lines[h.line].long : 0; most = Math.max(most, line.start + line.long) }
  return Object.assign(lines, { home, most })
}
// #endregion

// #region leonardo
// Leonardo's rule. What flows into a fork flows out of it: the square of a width is the sum of the squares of everything that it carries.
// Begin at the tips and go down. The list has parents before children, so it is read from its end.
export function leonardo(pieces, power = 2, tip = null) {
  const inside = new Set(pieces), sum = new Map(), at = new Map(), out = new Map(), add = (map, q, v) => map.set(q, (map.get(q) ?? 0) + v)
  for (const q of [...pieces].reverse()) {
    const own = (tip ?? q.end) ** power, carried = sum.get(q) ?? 0, end = Math.max(at.get(q) ?? 0, own), all = Math.max(carried, own)
    out.set(q, [all ** (1 / power), end ** (1 / power)])
    if (inside.has(q.up)) { add(sum, q.up, all); if (q.u > .99) add(at, q.up, all) }
  }
  return q => out.get(q)
}
// #endregion

// The width along a line, from the widths at its points. It never swings beyond its neighbors.
function widthAlong({ points, widths }) {
  const at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1] + far(points[i], points[i - 1]))
  const long = at.at(-1) || 1, share = at.map(v => v / long), w = widths.map(v => v / 2)
  return u => { let i = 0; while (i < share.length - 2 && u > share[i + 1]) i++; const a = share[i], b = share[i + 1], t = clamp((u - a) / Math.max(1e-9, b - a)); return mix(w[i], w[i + 1], t * t * (3 - 2 * t) * .5 + t * .5) }
}
function fromTree(pieces, wide) {
  const lines = strands(pieces, wide)
  return { strands: lines.map(l => ({ line: rail(l.points).front(...l.pieces[0].frame.slice(8, 11)), radius: widthAlong(l), host: l.host, at: l.at, base: l.start / lines.most, share: l.long / lines.most })) }
}

// ---------------------------------------------------------------- the builder

const isTree = v => kindOf(v) === 'list' && v.length > 0 && !!v[0]?.frame && 'kids' in v[0]
const own = (s, change) => ({ ...change, cache: {}, form: null })
export const sweep = api('sweep', {
  as: 'shape',
  start: what => {
    if (kindOf(what) === 'part' && stateOf(what).table) what = what.tree()
    const tree = isTree(what) ? what.filter(q => q.length > 0) : null
    if (Array.isArray(what) && !what.length || tree && !tree.length) fail('E203', 'sweep() got an empty tree', 'None of its pieces has a length.')
    return { ...(tree ? fromTree(tree) : { strands: [{ line: rail(what), radius: .2, host: null }] }), tree, outline: null, twist: 0, ridges: 0, ridge: 0, rough: 0, grain: .5, sides: null, rings: null, gap: null, hollow: false, sawn: false, facets: false, collar: .7, keep: 1, cache: {}, form: null }
  },
  methods: {
    radius: (s, r) => own(s, { strands: s.strands.map((q, i) => i ? q : { ...q, radius: r }) }),
    outline: (s, form) => { if (!['function', 'list'].includes(kindOf(form)) || kindOf(form) === 'list' && form.length < 3) fail('E204', '.outline() takes a lambda or a list of three points or more', 'For example .outline(v => 1 + 0.2 * Math.cos(5 * v * 2 * Math.PI)).'); return own(s, { outline: form }) },
    twist: (s, degrees) => own(s, { twist: degrees }),
    ridges: (s, n, depth = .12) => own(s, { ridges: n, ridge: depth }),
    rough: (s, amount, size = .5) => own(s, { rough: amount, grain: size }),
    sides: (s, n) => own(s, { sides: n }),
    rings: (s, n) => own(s, { rings: n }),
    gap: (s, meters) => own(s, { gap: meters }),
    hollow: s => own(s, { hollow: true }),
    sawn: s => own(s, { sawn: true }),
    facets: (s, on = true) => own(s, { facets: on }),
    collar: (s, k) => own(s, { collar: k }),
    leonardo: (s, power = 2, tip = null) => { if (!s.tree) fail('E205', '.leonardo() needs a tree of pieces', 'For example sweep(plant.tree()).leonardo().'); return own(s, fromTree(s.tree, leonardo(s.tree, power, tip))) },
    // #region join
    // Another line for the same skin. It has to begin inside of what is there, and it flows out of it.
    // from leads a line in that begins outside: from the first line of the skin, so many meters after its start.
    join: (s, line, radius = .1, from = null) => {
      line = rail(line)
      if (from !== null) {
        const trunk = s.strands[0].line, { line: points } = stateOf(line)
        line = rail([trunk.at(clamp(from / trunk.length)), ...typeof points === 'function' ? line.points(60) : points])
      }
      const p = line.at(0); let best = null
      s.strands.forEach((q, i) => { const n = 80, at = q.line.at; for (let k = 0; k <= n; k++) { const d = far(at(k / n), p); if (!best || d < best.d) best = { d, i, u: k / n } } })
      return own(s, { strands: [...s.strands, { line, radius, host: best.i, at: best.u }] })
    },
    // #endregion
  },
  gives: {
    mesh: s => () => s.cache.mesh ??= finish(build(s), s.facets),
    spine: s => s.strands[0].line.spine,
    line: s => s.strands[0].line,
    label: () => 'sweep',
    // How far the skin is from the line at u, in meters: the larger of the two numbers, if there are two.
    wide: s => u => Math.max(...oval(call(s.strands[0].radius, u))),
    // A point of the skin, the way it faces there, and the direction in which the line runs.
    skin: s => (u, v) => { const b = s.cache.body ??= body(s, s.strands[0]), { d } = b.spine(u), normal = b.normal(u, v); return { p: b.surface(u, v), normal, ahead: unit(plus(d, normal, -dot(d, normal))) } },
    lines: s => s.strands.map(q => q.line),
    closed: s => s.strands[0].line.closed,
    count: s => { s.cache.mesh ??= finish(build(s), s.facets); return s.count },
    triangles: s => { s.cache.mesh ??= finish(build(s), s.facets); return s.cache.mesh.index.length / 3 },
    // The same skin with this share of its triangles. The number of triangles is proportional to 1 / gap.
    detail: s => share => { const k = Math.round(share * 1000) / 1000, kept = s.cache.coarse ??= new Map(); if (!kept.has(k)) kept.set(k, sweep.from({ ...s, ...own(s, { keep: k * s.keep }) })); return kept.get(k) },
    ahead: () => [], bounds: () => undefined, plain: () => false,           // asked by the stage and by the tiles
  },
  docs: {
    $: 'A surface around a line, or one skin for a whole tree of pieces', radius: 'How far the skin is from the line: a number, two numbers [side, front], or a lambda of u, which runs from 0 to 1 along the line',
    outline: 'The shape inside, as you see it when you saw through: a lambda (v, u) => factor for the radius, where v runs once around from 0 to 1, or a list of points [side, front]', twist: 'How many degrees the outline turns on its way from the start to the end, as a number or as a lambda of u',
    ridges: 'A ready-made outline: how many ridges, and how high they are as a share of the radius', rough: 'Uneven bumps: how high, as a share of the radius, and how wide in meters', sides: 'Corners in every ring. Without it, the gap decides', rings: 'Rings along the line. Without it, the gap decides',
    gap: 'How far the triangles may be from the true surface, in meters. It decides about corners and rings', hollow: 'Leave the far end open, so that the inside shows', sawn: 'Both ends flat, as if they were sawn off, in place of the small domes', facets: 'Keep every triangle flat, like cut stone', collar: 'How much a branch widens where it leaves the skin that carries it, as a share of its radius. 0.7 is usual',
    leonardo: 'Work out all widths from the tips: the square of a width is the sum of the squares of everything it carries. Another power gives another tree', join: 'Another line for the same skin, with its own radius. It has to begin inside of what is there, and flows out of it. A third value leads a line in that begins outside: from the first line of the skin, so many meters after its start',
    line: 'The line itself, as a rail', wide: 'The radius at u', skin: 'A point of the skin at u and v, with its normal', triangles: 'How many triangles the skin has', count: 'Corners and rings of every line', lines: 'All lines of the skin, as rails', closed: 'Whether the line is closed', detail: 'The same skin with this share of its triangles',
  },
})

// ---------------------------------------------------------------- what lies on a skin, and a skin for a grammar

// #region shingles
// Spots all over the skin of the parent, in rows. Every second row is shifted by half a step, as shingles lie on a roof.
// around is the number of spots in a row. The rows follow each other at the same distance, so a thin body gets small scales.
// Up is the way the skin faces, and forwards leads to the end of the line, so .tilt(80) lays a scale down.
// arc is the part of the way around that is covered, in degrees. Its middle is the front.
export const shingles = asks('shingles', { from: 0, to: 1, arc: 360, gap: 1 }, (around, { from, to, arc, gap }) =>
  arrangement('shingles', c => {
    const host = c.host?.shape
    if (!stateOf(host)?.strands) fail('E206', 'shingles() needs a parent with a skin', 'Give the parent a shape that comes from sweep(…).')
    const { skin, wide } = host, n = Math.max(1, Math.round(resolve(around, c))), long = host.line.length * (to - from), spots = []
    const between = u => arc * TURN * wide(u) / n               // how far a spot is from its neighbor in the row, in meters
    for (let far = gap * between(from) / 2, row = 0; far < long && row < 2000; row++) {
      const u = from + far / host.line.length, wide = between(u)
      for (let i = 0; i < n; i++) {
        const v = ((i + (row % 2 ? .25 : .75)) / n - .5) * arc / 360, { p, normal, ahead } = skin(u, v)
        spots.push({ m: [...cross(normal, ahead), 0, ...normal, 0, ...ahead, 0, ...p, 1], u, wide })
      }
      far += Math.max(.01, gap * wide)
    }
    return spots
  }))
// #endregion

// #region skin
// One surface for all pieces of a plant that wear this part. change receives the sweep of these pieces and may alter it.
// .dress({ Trunk: bark, Limb: bark }) puts both names into the same skin.
export const skin = (change = s => s) => {
  if (typeof change !== 'function') fail('E207', `skin() takes a lambda, not a ${kindOf(change)}`, 'For example skin(s => s.ridges(9, 0.1)).')
  const made = new Map()
  return part.from({
    ...stateOf(part('skin').shape(({ piece }) => {
      const pieces = piece?.pieces
      if (!pieces) fail('E208', 'a skin needs a plant', 'Use it in .dress({ … }) of a grammar. For a single line, take sweep(…).')
      return change(sweep(pieces))
    })), whole: made,
  })
}
// #endregion
