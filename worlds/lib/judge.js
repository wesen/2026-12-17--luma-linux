// Judge: ask the same questions about many seeds, because no one can look at all of them.
// It knows nothing about what a generator makes. It hands each thing to the questions, and writes down the answers.
import { api, asks, compile, reader, multiply, kindOf, stateOf, clamp, fail, nearest, hash, unit, dot, cross, instant } from './core.js'
import { Session } from './session.js'
import { hit } from './ground.js'
import { palettes, color, shadowOf } from './palettes.js'
import { fingerprint } from './tiles.js'
import { place, placed, onWalk } from './stage.js'
import { laid } from './ways.js'
import { withGrowth, grownIn, growsIn, drawn, written } from './biotope.js'
import { keyOf } from './same.js'
import { chartOf as tablesOf, withMore } from './chart.js'
import { isPage, regionIn, sceneOf, scenesOf } from './sceneof.js'

// ---------------------------------------------------------------- a scene that can be asked questions

// Most questions are about a few names, such as 'house'. Then only the lines that can lead to such copies are built, and everything else is left out.
// What grows in the place belongs to the scene as well.
const build = ({ where: { state: w }, part }, only) => compile(withGrowth(part, w), { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, only })
const graphOf = s => s.memo.graph ??= build(s)
const some = (s, name) => {
  const { memo } = s
  if (memo.graph || memo.few?.names.has(name)) return memo.graph ?? memo.few.graph
  const names = new Set([...memo.few?.names ?? [], name])
  try { return (memo.few = { names, graph: build(s, names) }).graph } catch { return graphOf(s) }          // a lambda looked for a copy that was left out
}
// One copy, as a promise sees it: its name, its number, and at, the place where it has come to stand. at also reads the fields of the land.
// Whoever acts has a self too, with everything that it remembers and feels.
const copyOf = node => {
  const m = node.matrix, at = node.context.host.read(m[12], m[13], m[14], `a promise about '${node.name}'`)
  return { name: node.name, i: node.i, path: node.path, at, self: node.self ?? null, node }
}
// Every copy of a graph. A part that leaves itself out, such as a water lily on dry ground, makes an empty scene.
const each = (graph, visit) => { if (graph.tree) graph.each(visit) }
// Ask the small painter, and note how many copies had this name, so that a promise about nothing is noticed.
const asked = (s, name, ask) => { const n = ask(s, name); if (!s.memo.asked.has(name)) s.memo.asked.set(name, graphOf(s).count(name)); return n }
// Everything with a surface, as a list of corners in the world. visit gets x, y and z.
const corners = (graph, visit) => each(graph, ({ shape, matrix: m, paint }) => {
  if (!shape || paint.marks === 'beam') return
  const { position: p } = shape.mesh()
  for (let i = 0; i < p.length; i += 3) visit(m[0] * p[i] + m[4] * p[i + 1] + m[8] * p[i + 2] + m[12], m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13], m[2] * p[i] + m[6] * p[i + 1] + m[10] * p[i + 2] + m[14])
})
const boxOf = s => s.memo.box ??= (() => {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  corners(graphOf(s), (...p) => p.forEach((v, k) => { if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v }))
  return high.map((v, k) => Math.max(0, v - low[k]))
})()
// The shapes are part of the mark too, by the number of their triangles and by some of their corners. So a hill that has moved is noticed.
const markOf = s => s.memo.mark ??= (() => {
  const graph = graphOf(s), shapes = []
  each(graph, ({ shape }) => { if (!shape) return; const { position: p, index } = shape.mesh(); shapes.push(index.length); for (let k = 0; k < 7; k++) shapes.push(Math.round(1e4 * p[Math.floor(k * p.length / 7)])) })
  return (graph.tree ? fingerprint(graph.tree) : 'empty') + hash(shapes.join()).toString(16).padStart(8, '0')
})()

// #region after
// Let the world of a scene run, 30 steps for every second, without drawing anything. Everybody who acts has then moved, and everything on them has moved along.
function later(s, seconds) {
  if (!(seconds >= 0)) fail('E296', `.after() takes a number of seconds, not ${kindOf(seconds) === 'number' ? seconds : `a ${kindOf(seconds)}`}`, 'For example .after(60).')
  const { state: w } = s.where, graph = build(s), memo = { graph, asked: new Map() }
  if (!graph.tree) return { memo }
  const session = new Session(graph, { height: reader(w.ground ?? w.base ?? 0), water: w.water ?? -Infinity, budget: Infinity })
  // What stands on a moving deck, such as a lift, asks for its place at every step, so these few copies are put where they are now. And whoever reads walked is told how far the walk has come.
  const land = w.ground ?? w.base, decks = (kindOf(land) === 'field' ? stateOf(land).decks : null)?.filter(d => d.name).flatMap(d => graph.find(d.name)) ?? [], were = decks.map(n => n.matrix), walked = instant.walked, away = { at: { x: 99, y: 0, z: 99 }, on: false }
  instant.walked = 0
  for (let t = 0; t < seconds; t += 1 / 30) {
    session.tick(1 / 30, away); for (const d of decks) d.matrix = graph.settle(d)
    if (w.walk) instant.walked = Math.max(instant.walked, (graph.find(w.walker ?? 'traveler')[0]?.self?.gone ?? 0) / w.walk.seconds)
  }
  decks.forEach((d, i) => { d.matrix = were[i] }); instant.walked = walked
  const carry = (node, by) => {                                      // by: how the copy below has moved, or null if it stands where it stood
    const before = node.matrix, moved = by || node.placed
    if (by) node.from = multiply(by, node.from)
    if (moved) node.matrix = graph.settle(node)
    const on = moved ? multiply(node.matrix, back(before)) : null
    for (const line of node.lines) for (const kid of line.kids) carry(kid, on)
  }
  carry(graph.tree, null)
  return { memo }
}
// #endregion
// The way back from a frame: what undoes its turn, its size and its position.
function back([a, b, c, , d, e, f, , g, h, i, , x, y, z]) {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C || 1e-12), m = [k * A, k * (c * h - b * i), k * (b * f - c * e), 0, k * B, k * (a * i - c * g), k * (c * d - a * f), 0, k * C, k * (b * g - a * h), k * (a * e - b * d), 0]
  return [...m, -(m[0] * x + m[4] * y + m[8] * z), -(m[1] * x + m[5] * y + m[9] * z), -(m[2] * x + m[6] * y + m[10] * z), 1]
}

export const scene = api('scene', {
  takes: ['part'],
  start: (part, where = place()) => ({ part, where, memo: { asked: new Map() } }),
  methods: { after: later },
  gives: {
    part: s => s.part, place: s => s.where,
    find: s => name => { const found = some(s, name).find(name).map(copyOf); s.memo.asked.set(name, found.length); return found },
    count: s => name => { const n = some(s, name).count(name); s.memo.asked.set(name, n); return n },
    names: s => { const names = new Set(); each(graphOf(s), n => names.add(n.alias)); return [...names] },
    copies: s => graphOf(s).total,
    triangles: s => { let sum = 0; each(graphOf(s), n => { if (n.shape) sum += n.shape.mesh().index.length / 3 }); return sum },
    wide: s => Math.max(boxOf(s)[0], boxOf(s)[2]), high: s => boxOf(s)[1],
    fingerprint: markOf,
    sketch: s => asks('sketch', { wide: 16, high: 10 }, how => sketch(paint(s, how).picture, how.wide)),
    share: s => name => asked(s, name, shareOf), seen: s => name => asked(s, name, seenOf),
    hides: s => name => { const { [name]: own, ...by } = asked(s, name, hidersOf); return Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1])) },
  },
  docs: {
    $: 'A part in a place: what show() puts on the page, as a value that can be asked questions. Nothing is drawn', part: 'The part', place: 'The place',
    find: "All copies with this name, as a list. Each one has a name, a number i, and at: where it stands, with the fields of the land, as in house.at.y. Whoever acts also has a self",
    after: 'after(seconds): the same scene when its world has run for so long', count: 'How many copies have this name', names: 'The names of everything in it', hides: "What hides the copies with this name, as shares of their picture: isle.hides('house') may be { ground: 0.4, tree: 0.1 }", copies: 'How many copies there are',
    triangles: 'How many triangles the graphics card has to draw', wide: 'How wide everything is, in meters', high: 'How high everything is, in meters', fingerprint: 'One short text for everything in it. If anything is different, the text is another one',
    sketch: 'A very small picture of it, as the camera of the place sees it: 16 by 10 squares of color, or { wide, high }', share: "How much of the picture copies with this name fill, from 0 to 1: isle.share('house')", seen: "How much of the copies with this name can be seen, from 0, if something else hides them, to 1: isle.seen('house')",
  },
})

// What show() gets: a part and a place, or a scene, which is both of them in one value. An exposure (trace.js) is a scene, and says how its light is followed. A film is many of them.
// Other files can say how show() draws a value of theirs: showing.kit = (kit, where) => [part, place] (kits.js, bare.js).
export const showing = {}
// The same in small steps, for whatever takes a while: working.dressed = function* (value, where) { … return [part, place] }.
export const working = {}
export const partAndPlace = (thing, where = place()) => kindOf(thing) in showing ? partAndPlace(...showing[kindOf(thing)](thing, where)) : kindOf(thing) === 'region' ? partAndPlace(...regionIn(thing, where)) : isPage(thing) ? partAndPlace(...sceneOf(thing, where)) : kindOf(thing) === 'film' ? { ...partAndPlace(thing.exposure), film: thing } : kindOf(thing) === 'exposure' ? { ...partAndPlace(thing.scene), exposure: thing.state } : kindOf(thing) === 'scene' ? walkable(thing.part, thing.place) : kindOf(thing) === 'tables' || kindOf(thing) === 'share' ? { part: thing.part, where: thing.place, tables: thing } : walkable(thing, where)
// A place through which a walk leads: the ground is laid along it, and the camera goes behind whoever takes it.
const walkable = (part, where) => {
  const s = stateOf(where); if (!s?.walk && !s?.grows || kindOf(part) !== 'part') return { part, where }; const now = s.walk ? onWalk(s) : s, land = s.ground, grown = s.grown ?? (s.grows ? grownIn(s) : null), more = { ...now, grown, grows: null, trail: now.trail === false ? null : now.trail }
  if (grown?.layers.some(l => l.loose && l.rows.length)) part = drawn(grown, { only: l => l.loose })(part)
  if (land === null) return { part, where: place.from(more) }; const trail = s.trail === false ? null : s.trail ?? (s.walk ? stripOf(s.walk) : null)
  if (tablesOf(land)) return { part, where: place.from({ ...more, ground: s.walk ? withMore(land, { trail }) : land }) }          // a chart is drawn from its tables, and only gets the trodden strip of the walk
  // What grows here has brought its soil. Then the land is written down as a chart, too.
  if (grown?.soils && !s.regions) return { part, where: place.from({ ...more, ground: written(land, grown, { ...s, trail }), base: s.base ?? land, soils: { list: grown.soils.list, ragged: 1.6 } }) }
  return s.walk ? { part: laid(land, s.walk, { ...s, floor: grown?.floor })(part), where: place.from({ ...more, ground: null, base: s.base ?? land }) } : { part, where: place.from(more) }
}

const strips = new WeakMap(), stripOf = walk => { if (!strips.has(walk)) strips.set(walk, walk.trail(1)); return strips.get(walk) }

// #region ahead
// What grows takes longer than everything else in a scene, and so does its land. ahead() works them out in small steps, before partAndPlace() asks for them. It gives the part and the place to go on with.
// Whoever drags a number runs the whole program again, and it makes a new land, a new walk and new rules. said: what the program has said (same.js). If it is the same as in one of the last programs, the old ones take the place of the new ones, and nothing has to grow again.
const last = new Map(), KEPT = 6, PARTS = ['grows', 'walk', 'base', 'ground', 'water', 'follow', 'trail']
function settled(where, said, library) {
  const s = stateOf(where), key = keyOf([...PARTS.map(k => s[k]), s.look?.[0], s.look?.[2]], said, library), was = last.get(key) ?? Object.fromEntries(PARTS.map(k => [k, s[k]]))
  last.delete(key); last.set(key, was); if (last.size > KEPT) last.delete(last.keys().next().value); return place.from({ ...s, ...was })
}
// values: what the reader has chosen with the sliders. A page needs it before anything is made.
export function* ahead(thing, where = place(), said = null, library = {}, values = {}) {
  if (kindOf(thing) in working) [thing, where] = yield* working[kindOf(thing)](thing, where)
  if (kindOf(thing) === 'region') [thing, where] = regionIn(thing, where)          // what grows in it takes some steps, like in any other place
  if (isPage(thing)) return yield* scenesOf(thing, where, { values })
  if (kindOf(thing) === 'scene') { where = thing.place; thing = thing.part } if (kindOf(thing) !== 'part' || !stateOf(where)?.grows) return [thing, where]
  if (said) where = settled(where, said, library); const grown = yield* growsIn(stateOf(where)), land = stateOf(where).ground
  if (land !== null && (grown.soils || tablesOf(land))) { const { ground } = stateOf(walkable(thing, where).where), chart = ground === null ? null : tablesOf(ground); while (chart?.work(0)) yield }
  return [thing, where]
}
// #endregion

// ---------------------------------------------------------------- a picture of 160 squares

// Where the camera of a place stands. If it follows somebody, it is behind them, as far as no hill is in between.
function cameraOf(graph, s) {
  const who = s.follow && graph.find(s.follow.name)[0]
  if (!who) return [s.from, s.look]
  const { behind, above, height } = s.follow, m = who.matrix, turn = Math.atan2(m[8], m[10]), long = Math.hypot(behind, above), side = -behind / long
  const look = [m[12], m[13] + height, m[14]], back = [side * Math.sin(turn), above / long, side * Math.cos(turn)], hill = hit(s.ground ?? s.base ?? -99, look, back, { reach: long }), free = hill ? Math.max(.25, (hill.far - .3) / long) : 1
  return [look.map((v, k) => v + back[k] * long * free), look]
}
// The camera of a small picture, 4 by 4 points for every square: where it stands, its three directions, and f, how many points one meter covers at a distance of one meter.
const FINE = 4
const viewOf = (graph, state, { wide, high }) => {
  const [start, look] = cameraOf(graph, state), eye = [...start], floor = state.ground === null ? null : reader(state.ground), W = wide * FINE, H = high * FINE
  if (floor) eye[1] = Math.max(eye[1], floor(eye[0], eye[2]) + .35)
  const z = unit(eye.map((v, k) => v - look[k])), x = unit(cross([0, 1, 0], z))
  return { eye, floor, W, H, x, y: cross(z, x), z, f: 1 / Math.tan(state.lens * Math.PI / 360) * H / 2 }
}
// Every point of the picture that a copy covers. visit gets the number of the point, how far away the surface is there, the triangle, and the corners of the copy: six numbers each, first where it is in the world.
function cover({ eye, W, H, x, y, z, f }, { shape, matrix: m, paint: p }, visit) {
  if (!shape || p.marks === 'beam') return
  const { position: q, index } = shape.mesh(), n = q.length / 3, at = new Float64Array(6 * n)
  for (let i = 0; i < n; i++) {
    const a = q[3 * i], b = q[3 * i + 1], c = q[3 * i + 2], X = m[0] * a + m[4] * b + m[8] * c + m[12], Y = m[1] * a + m[5] * b + m[9] * c + m[13], Z = m[2] * a + m[6] * b + m[10] * c + m[14]
    const u = X - eye[0], v = Y - eye[1], w = Z - eye[2], far = -(u * z[0] + v * z[1] + w * z[2])
    at[6 * i] = X; at[6 * i + 1] = Y; at[6 * i + 2] = Z; at[6 * i + 3] = W / 2 + (u * x[0] + v * x[1] + w * x[2]) * f / far; at[6 * i + 4] = H / 2 - (u * y[0] + v * y[1] + w * y[2]) * f / far; at[6 * i + 5] = far
  }
  for (let t = 0; t < index.length; t += 3) {
    const i = 6 * index[t], j = 6 * index[t + 1], k = 6 * index[t + 2], fi = at[i + 5], fj = at[j + 5], fk = at[k + 5]
    if (fi < .1 || fj < .1 || fk < .1) continue
    const x0 = at[i + 3], y0 = at[i + 4], x1 = at[j + 3], y1 = at[j + 4], x2 = at[k + 3], y2 = at[k + 4], left = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), right = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) - .5)), first = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), last = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) - .5))
    if (left > right || first > last) continue
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-9) continue
    for (let r = first; r <= last; r++) for (let q = left; q <= right; q++) {
      const b = ((q + .5 - x0) * (y2 - y0) - (x2 - x0) * (r + .5 - y0)) / area, c = ((x1 - x0) * (r + .5 - y0) - (q + .5 - x0) * (y1 - y0)) / area, a = 1 - b - c
      if (a >= 0 && b >= 0 && c >= 0) visit(r * W + q, 1 / (a / fi + b / fj + c / fk), t, at, i, j, k)
    }
  }
}
// Paint a scene without the graphics card: the nearest surface wins, the sun makes one side light, and mist hides what is far.
// top says for each point which copy is seen there.
const paint = (s, { wide, high }) => s.memo[`${wide} ${high}`] ??= (() => {
  const graph = graphOf(s), state = placed(s.where.state, { p: graph.values, t: 0 }), P = typeof state.palette === 'string' ? palettes[state.palette] ?? palettes['Spore Reach'] : state.palette, C = v => color(v, P)
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], view = viewOf(graph, state, { wide, high }), { eye, floor, W, H, x, y, z, f } = view
  const [sa, sh] = state.sun.map(d => d * Math.PI / 180), sun = [Math.sin(sa) * Math.cos(sh), Math.sin(sh), -Math.cos(sa) * Math.cos(sh)]
  const depth = new Float64Array(W * H).fill(Infinity), dots = new Float64Array(3 * W * H), top = Array(W * H).fill(null), haze = C('haze'), sky = C('sky')
  const put = (o, far, c, node) => { if (far < depth[o]) { depth[o] = far; top[o] = node; dots[3 * o] = c[0]; dots[3 * o + 1] = c[1]; dots[3 * o + 2] = c[2] } }
  const surface = (light, dark, normal, power = state.sun[2] ?? 1) => mix(dark, light, .12 + .88 * clamp((dot(normal, sun) - .02) / .2) * Math.min(1, power))
  each(graph, node => {
    const { paint: p } = node, tint = p.tint ?? 'stone', light = mix(C(tint), C(p.fade ?? tint), .3), dark = p.shade !== undefined ? C(p.shade) : shadowOf(tint, P), glow = clamp(p.glow ?? 0)
    let last = -1, shown = null                                                                          // the color of a triangle is worked out when the first of its points is seen
    cover(view, node, (o, far, t, at, i, j, k) => {
      if (far >= depth[o]) return
      if (t !== last) {
        let N = unit(cross([at[j] - at[i], at[j + 1] - at[i + 1], at[j + 2] - at[i + 2]], [at[k] - at[i], at[k + 1] - at[i + 1], at[k + 2] - at[i + 2]]))
        if (dot(N, [eye[0] - at[i], eye[1] - at[i + 1], eye[2] - at[i + 2]]) < 0) N = N.map(v => -v)
        shown = mix(surface(light, dark, N), light.map(v => Math.min(1.3, v * 1.15 + .12)), glow); last = t
      }
      put(o, far, shown, node)
    })
  })
  const picture = new Float64Array(3 * wide * high), [ground, steep] = floor ? [C(state.tint[0]), C(state.tint[1])] : []
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
    const o = r * W + q, u = (q + .5 - W / 2) / f, v = (H / 2 - r - .5) / f, way = unit([x[0] * u + y[0] * v - z[0], x[1] * u + y[1] * v - z[1], x[2] * u + y[2] * v - z[2]]), ahead = -dot(way, z)
    if (floor) for (let far = .5, was = 0; far < 90; was = far, far += .25 + far * .04) {               // the ground is not a part, so walk along the line of sight until it is below it
      if (far * ahead > depth[o]) break
      const X = eye[0] + way[0] * far, Z = eye[2] + way[2] * far; if (eye[1] + way[1] * far > floor(X, Z)) continue
      const e = .15, N = unit([floor(X - e, Z) - floor(X + e, Z), 2 * e, floor(X, Z - e) - floor(X, Z + e)]); put(o, (was + far) / 2 * ahead, surface(ground, steep, N), null); break
    }
    let far = depth[o] / ahead, c = [dots[3 * o], dots[3 * o + 1], dots[3 * o + 2]]; const heaven = mix(haze, sky, clamp(way[1] / .4))
    if (state.water !== null && way[1] < 0) { const wet = (eye[1] - state.water) / -way[1]; if (wet < far) { const under = far - wet; far = wet; top[o] = null; c = mix(mix(mix(C('foam'), C('water'), clamp(under * 2)), C('deep'), .6 * clamp((under - .5) / 2.5)), mix(haze, sky, .5), .4) } }
    c = far === Infinity ? heaven : mix(c, mix(haze, heaven, .3), (state.far ? 1 : 0) * clamp(1 - Math.exp(-state.mist * (Math.max(0, far - 7) * .026) ** 1.5 * .9)))
    const cell = 3 * (Math.floor(r / FINE) * wide + Math.floor(q / FINE)); for (let k = 0; k < 3; k++) picture[cell + k] += clamp(c[k]) ** (1 / 2.2) / FINE / FINE
  }
  return { picture, top, view }
})()
// Does a copy belong to this name? Everything that sits on it does, too.
const belongsTo = name => { const is = new Map(), belongs = node => { if (!node) return false; let yes = is.get(node); if (yes === undefined) is.set(node, yes = node.name === name || node.alias === name || belongs(node.up)); return yes }; return belongs }
// The share of the picture that copies with this name fill.
const shareOf = (s, name) => { const { top } = paint(s, { wide: 16, high: 10 }); return top.filter(belongsTo(name)).length / top.length }
// #region seen
// What hides these copies? Paint them alone. Every point that they cover then either still belongs to them when everything else is there, or to something in front of them.
// The answer has a share for each of the parts that the scene emits, such as { wood: 0.3, ground: 0.1 }. Land and water are both called ground.
const hidersOf = (s, name) => {
  const { top, view } = paint(s, { wide: 16, high: 10 }), belongs = belongsTo(name), alone = new Set(), by = {}
  each(graphOf(s), node => { if (belongs(node)) cover(view, node, o => alone.add(o)) })
  const first = node => node?.up?.up ? first(node.up) : node?.alias ?? 'ground'          // the line of the program that this copy comes from
  for (const o of alone) { const who = belongs(top[o]) ? name : first(top[o]); by[who] = (by[who] ?? 0) + 1 / alone.size }
  return by
}
// The share of them that nothing hides. What lies outside of the picture is not seen at all.
const seenOf = (s, name) => hidersOf(s, name)[name] ?? 0
// #endregion

// #region sketch
// A picture of a few squares. colors is a list of numbers from 0 to 1, three for every square, the highest row first.
export const sketch = api('sketch', {
  start: (colors, wide = 16) => ({ colors, wide }),
  gives: {
    wide: s => s.wide, high: s => s.colors.length / 3 / s.wide, colors: s => s.colors,
    at: s => (i, j) => [0, 1, 2].map(k => s.colors[3 * (j * s.wide + i) + k]),
    // How different are two pictures? The average difference of red, green and blue, over all squares: 0 for the same picture, 1 for black and white.
    unlike: s => other => {
      const a = s.colors, b = stateOf(other)?.colors
      if (b?.length !== a.length) fail('E290', '.unlike() takes a sketch with as many squares', 'Make both with the same { wide, high }.')
      let sum = 0
      for (let i = 0; i < a.length; i += 3) sum += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) / Math.sqrt(3)
      return sum / (a.length / 3)
    },
  },
  docs: { $: 'A very small picture: a few squares of color', wide: 'How many squares there are in a row', high: 'How many rows there are', colors: 'Red, green and blue of every square, from 0 to 1, in one list', at: 'The color of the square in column i and row j', unlike: 'How different another sketch is, from 0 to 1' },
})
// #endregion

// ---------------------------------------------------------------- one case, and how it is made smaller

// #region smaller
// Everything that is less than this value, the boldest first. A list loses all of its members, then half of them, a quarter, and at last a single one.
// A whole number loses its units in the same way, because it may be a count. Any other number loses all of itself, a half, a quarter, and at last an eighth.
function* less(value) {
  const list = Array.isArray(value), whole = list || Number.isInteger(value), size = list ? value.length : value
  for (let cut = size; cut >= (whole ? 1 : size / 8); cut = whole ? Math.floor(cut / 2) : cut / 2) {
    if (!list) yield whole ? value - cut : +(value - cut).toPrecision(3)
    else for (let from = 0; from + cut <= size; from += cut) yield [...value.slice(0, from), ...value.slice(from + cut)]
  }
}
// Make a case smaller, as long as it still breaks the promise. breaks(sizes) says whether it does.
// Go through all sizes again and again, until there is nothing left that could be taken away.
export function smaller(breaks, sizes) {
  const tried = []
  for (let again = true; again;) {
    again = false
    for (const name in sizes) for (const value of less(sizes[name])) {
      const next = { ...sizes, [name]: value }, broken = breaks(next)
      tried.push({ sizes: next, broken })
      if (broken) { sizes = next; again = true; break }          // keep it, and go on with the next name
    }
  }
  return { sizes, tried }
}
// #endregion

// ---------------------------------------------------------------- the judge

const range = n => Array.from({ length: n }, (_, k) => k + 1)
const text = v => Array.isArray(v) ? `[${v.join(', ')}]` : kindOf(v) === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${text(x)}`).join(', ')} }` : typeof v === 'number' ? String(+v.toFixed(3)) : String(v)
const short = v => String(+v.toPrecision(3))

// #region look
// One seed. Make the thing, ask every question, and write down the answers.
function ask(s, seed, sizes = s.sizes) {
  const again = () => made(s.make(seed, sizes)), more = { seed, sizes, again }, answer = { seed, broken: [], values: {} }
  let thing
  try { thing = again() } catch (error) { answer.broken.push(MADE); answer.error = error; return answer }
  for (const { words, test } of s.promises) if (!watched(s, words, thing, () => test(thing, more))) answer.broken.push(words)
  for (const { name, lambda } of s.measures) answer.values[name] = numbered(name, seed, lambda(thing, more))
  if (s.looks) answer.look = s.looks(thing, more)
  return answer
}
// #endregion
const MADE = 'it can be made'                                      // the promise that nobody has to write down
const made = thing => kindOf(thing) === 'part' ? scene(thing) : thing          // a part alone stands on flat ground
const numbered = (name, seed, v) => typeof v === 'number' && v === v ? v : fail('E291', `the measure '${name}' gives ${v} for seed ${seed}`, 'It has to return a number.')
// Which names did a promise ask for, and was there ever a copy with such a name? A promise about nothing is always kept, so the judge has to know.
function watched(s, words, thing, test) {
  const asked = stateOf(thing)?.memo?.asked
  asked?.clear()
  const kept = test()
  if (asked) for (const [name, n] of asked) { const seen = s.memo.asked[words] ??= {}; seen[name] = Math.max(seen[name] ?? 0, n) }
  return kept
}
const nothing = (s, words) => Object.entries(s.memo.asked?.[words] ?? {}).filter(([, n]) => n === 0).map(([name]) => name)

// #region work
// Go on for so many milliseconds, or until every seed has had its turn. What was answered is kept, so nothing is made twice.
function work(s, ms = Infinity) {
  const { memo } = s, end = performance.now() + ms
  memo.list ??= []; memo.asked ??= {}
  while (memo.list.length < s.seeds.length) {
    memo.list.push(ask(s, s.seeds[memo.list.length]))
    if (performance.now() > end) break
  }
  return { tried: memo.list.length, done: memo.list.length === s.seeds.length, list: memo.list }
}
// #endregion
const all = s => work(s).list
const row = (s, seed) => all(s).find(r => r.seed === seed) ?? (s.memo.extra ??= new Map()).get(seed) ?? s.memo.extra.set(seed, ask(s, seed)).get(seed)

// How far apart are two answers? By their looks, or, without looks, by the measures, each one counted in shares of its whole range.
function apart(s) {
  if (s.looks) return (a, b) => a === b ? 0 : a.look && b.look ? a.look.unlike(b.look) : 1
  if (!s.measures.length) fail('E292', 'the judge has no way to compare two of them', 'Give it a look, such as .looks(isle => isle.sketch()), or a .measure().')
  const wide = s.measures.map(({ name }) => { const v = all(s).map(r => r.values[name]).filter(Number.isFinite); return [name, Math.max(...v) - Math.min(...v) || 1] })
  return (a, b) => wide.reduce((sum, [name, w]) => sum + Math.abs(a.values[name] - b.values[name]) / w, 0) / wide.length
}

// #region far
// Choose n that are as unlike as possible. Begin with the first one. Then always take the one that is farthest from its nearest chosen neighbor.
export function farthest(list, n, unlike) {
  const chosen = [list[0]], gap = list.map(a => unlike(a, list[0]))
  while (chosen.length < Math.min(n, list.length)) {
    const next = list[gap.indexOf(Math.max(...gap))]
    chosen.push(next)
    list.forEach((a, k) => { gap[k] = Math.min(gap[k], unlike(a, next)) })
  }
  return chosen
}
// #endregion

// #region taste
// What would this reader do with it? If the nearest thing that they kept is closer than the nearest one that they dropped, the number is above 0.
function guess(s, a) {
  const far = apart(s), closest = seeds => Math.min(1, ...seeds.map(seed => far(a, row(s, seed))))
  return closest(s.dropped) - closest(s.kept)
}
// #endregion

const anew = change => (s, ...args) => ({ memo: {}, ...change(s, ...args) })
const lambda = (who, value, example) => typeof value === 'function' ? value : fail('E293', `${who} takes a lambda, not a ${kindOf(value)}`, `For example ${example}.`)
const broken = s => all(s).filter(r => r.broken.length)
// If n seeds in a row have kept a promise, how large can the share of bad ones still be? With this share, n good ones in a row would come only once in 20 times.
export const atMost = n => 1 - .05 ** (1 / n)

export const judge = api('judge', {
  takes: ['function'],
  start: make => ({ make, seeds: range(100), sizes: {}, promises: [], measures: [], looks: null, kept: [], dropped: [], memo: {} }),
  methods: {
    seeds: anew((s, many) => ({ seeds: Array.isArray(many) ? many : range(Math.max(1, Math.round(many))) })),
    sizes: anew((s, sizes) => ({ sizes: kindOf(sizes) === 'object' ? sizes : fail('E294', `.sizes() takes names with values, not a ${kindOf(sizes)}`, 'For example .sizes({ houses: [1, 2, 3], trees: 9 }).') })),
    always: anew((s, words, test) => ({ promises: [...s.promises, { words: typeof words === 'string' ? words : fail('E293', '.always() begins with the promise in words', "For example .always('no house stands in the water', isle => …)."), test: lambda('.always()', test, "isle => isle.find('house').every(house => house.at.y > 0)") }] })),
    measure: anew((s, name, value) => ({ measures: [...s.measures.filter(m => m.name !== name), { name, lambda: lambda('.measure()', value, "isle => isle.count('house')") }] })),
    looks: anew((s, value) => ({ looks: lambda('.looks()', value, 'isle => isle.sketch()') })),
    keep: (s, ...seeds) => ({ kept: [...s.kept, ...seeds.flat()] }), drop: (s, ...seeds) => ({ dropped: [...s.dropped, ...seeds.flat()] }),
  },
  gives: {
    work: s => ms => work(s, ms), list: all,
    failed: s => broken(s).map(r => r.seed),
    good: s => all(s).filter(r => !r.broken.length).map(r => r.seed),
    // The smallest case of one seed that still breaks the same promise. Without a seed, it is the first one that has failed.
    smallest: s => seed => {
      const r = seed === undefined ? broken(s)[0] : row(s, seed), words = r?.broken[0]
      if (!words) return null
      return { seed: r.seed, ...smaller(sizes => ask(s, r.seed, sizes).broken.includes(words), s.sizes).sizes }
    },
    values: s => name => all(s).map(r => r.values[name] ?? fail('E295', `the judge has no measure called '${name}'`, (near => near ? `Did you mean '${near}'?` : 'Give it one with .measure().')(nearest(String(name), s.measures.map(m => m.name))))),
    chart: s => asks('chart', { cells: 10 }, (east, north, { cells }) => chartOf(s, east, north, cells)),
    far: s => n => farthest(all(s).filter(r => !r.broken.length), n, apart(s)).map(r => r.seed),
    guess: s => seed => guess(s, row(s, seed)),
    best: s => n => all(s).filter(r => !r.broken.length && ![...s.kept, ...s.dropped].includes(r.seed)).map(r => [guess(s, r), r.seed]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, seed]) => seed),
    print: s => () => report(s),
  },
  docs: {
    $: 'Looks at many seeds of anything that takes a seed, and writes down what it finds', seeds: 'Which seeds: a number, for 1 up to this number, or a list', sizes: 'What the generator gets beside the seed, in its usual size. When a promise is broken, the judge tries smaller numbers and shorter lists',
    always: 'A promise for every seed: in words, and as a lambda that returns true or false. The lambda gets the thing, and { seed, sizes, again }. again() makes the same thing once more', measure: 'A number to write down for every seed: its name, and a lambda', looks: 'How it looks: a lambda that returns a silhouette, a sketch, or anything else with .unlike()',
    keep: 'Seeds that somebody would keep', drop: 'Seeds that somebody would drop', work: 'work(ms): go on for some milliseconds, for a page that has to stay alive. Gives how many seeds were tried, whether it is done, and the list', list: 'One entry for every seed: seed, broken (the promises that it breaks), values (its measures) and look',
    failed: 'The seeds that break a promise', good: 'The seeds that keep every promise', smallest: 'smallest(seed): the smallest sizes with which this seed still breaks the same promise. Without a seed, it is the first one that failed', values: 'One measure for all seeds, as a list',
    chart: "chart('houses', 'highest', { cells: 10 }): how many seeds there are for every pair of values. The first measure runs from left to right, the second one from the bottom to the top", far: 'far(12): twelve good seeds that are as unlike as possible', guess: 'guess(seed): above 0 if the seed is closer to something you have kept than to anything you have dropped', best: 'best(6): the six good seeds that you would probably keep', print: 'Everything that it has found, as text',
  },
})

// How many seeds fall into each cell, if one measure runs from left to right and the other one from the bottom to the top?
function chartOf(s, east, north, cells) {
  const list = all(s).filter(r => !r.broken.includes(MADE)), axis = name => { judge.gives.values(s)(name); const v = list.map(r => r.values[name]), low = Math.min(...v), high = Math.max(...v); return { name, low, high, cell: q => high > low ? Math.min(cells - 1, Math.floor((q - low) / (high - low) * cells)) : 0 } }
  const a = axis(east), b = axis(north), grid = Array.from({ length: cells }, () => Array(cells).fill(0))
  for (const r of list) grid[b.cell(r.values[north])][a.cell(r.values[east])]++
  return { grid, filled: grid.flat().filter(n => n).length, of: cells * cells, east: [a.low, a.high], north: [b.low, b.high], cell: r => [a.cell(r.values[east]), b.cell(r.values[north])] }
}

function report(s) {
  const list = all(s), n = list.length, bad = broken(s), lines = [`${n} seeds, and ${bad.length} of them break a promise`], names = [...bad.some(r => r.broken.includes(MADE)) ? [MADE] : [], ...s.promises.map(p => p.words)], wide = Math.max(0, ...names.map(w => w.length), ...s.measures.map(m => m.name.length)) + 2
  for (const words of names) {
    const by = list.filter(r => r.broken.includes(words)), blank = nothing(s, words)
    lines.push(words.padEnd(wide) + (blank.length ? `never tested: no copy is called ${blank.map(b => `'${b}'`).join(' or ')}` : by.length ? `broken by ${by.length}: ${by.slice(0, 6).map(r => r.seed).join(', ')}${by.length > 6 ? ', …' : ''}` : `kept by all ${n}`))
    if (by.length && words === MADE) lines.push('  ' + by[0].error.message)
    else if (by.length && Object.keys(s.sizes).length) lines.push('  the smallest case: ' + text(judge.gives.smallest(s)(by[0].seed)))
  }
  for (const { name } of s.measures) { const v = list.map(r => r.values[name]).filter(Number.isFinite).sort((a, b) => a - b); lines.push(`${name.padEnd(wide)}${short(v[0])} to ${short(v.at(-1))}, half of them between ${short(v[Math.floor(v.length / 4)])} and ${short(v[Math.floor(v.length * 3 / 4)])}`) }
  return lines.join('\n')
}
