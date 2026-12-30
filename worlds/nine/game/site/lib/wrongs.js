// A horror is an ordinary thing and one operation. Every operation takes a thing, whatever it is, and gives the same thing with something wrong about it:
//   sliced(chest())                                  cut, very neatly, and one piece of it stands a hand further to the side
//   stretched(umbrella(), { much: 3 })                one piece of it is much too long
//   melted(clock(), { strength: .6 })                 it has begun to run
//   nested(doll(), { depth: 5 })                      it comes open, and it is in there once more
//   faced(lantern())                                  somebody presses his face against it, from inside
//   eyed(chest()), toothed(jar()), haired(kettle()), handed(piano())
// Little is stronger than much: without being asked, each of them does its work once. One eye, one short row of teeth, one lock of hair, one hand. All of them have numbers for more.
// And all of them have a strength from 0 to 1, a number or a lambda ({ state, dark, t, i }) => number. At 0 the thing is exactly the ordinary one. If nobody says anything, the strength is the state of the thing: it is a thing (0) while light falls on it, and somebody (1) in the dark.
// where: on which of its places, as a lambda: { where: s => s.gap }, { where: s => s.named('drawer') }. s has the lists flat, edge, gap, seam, end and limb.
// They can be put into each other in any order: eyed(faced(chest())), haired(sliced(chest())). Each one knows what the one before it has done to the places.
import { part, asks, live, aloft, random, compose, multiply, identity, point, unit, cross, stateOf, kindOf, fail } from './core.js'
import { cast } from './cast.js'
import { surfacesOf } from './pieces.js'
import { shape, Sheet } from './shapes.js'
import { Heap } from './heap.js'
import { Draft, struck, slab, scored, refined, warped, shifted, gathered, bendPlaces, boxOf, trianglesOf, woven, relief, mouthLine, add, sub, dot, mid, lerp, hold, soft, sin, cos, TAU, once } from './solids.js'
import { LOOKS } from './wares.js'
import { eye, tooth, lockForm, joined } from './visage.js'
import { Tool, handInto } from './figure.js'
import { Waker, shared } from './wake.js'

// ---------------------------------------------------------------- what a thing is

// #region record
// A thing is a part, and beside it lies a record that says what it is made of: { name, box, bodies: [{ skins, places, frames, bends, grown }] }.
//   skins    its surface (solids.js)            places   where on it something can happen
//   frames   how it has moved: [{ make: s => frame, s }]. Only what lives has them, whatever has a fixed strength has been moved already
//   bends    how its surface runs: [{ f: (p, s) => p, s }]          grown   what sits on it: [{ at, out, up, thing, size }]
const known = new WeakMap()
export const recordOf = (thing, who = 'this operation') => { if (kindOf(thing) !== 'part') fail('E690', `${who}() takes a thing, not a ${kindOf(thing)}`, `${who}(umbrella(), { strength: .8 }). Things are in wares.js and household.js, and every other part will do as well.`); return known.get(stateOf(thing)) ?? taken(thing) }
const inked = (skins, name) => Object.assign(new Heap(), { sheets: skins }).made(name, LOOKS)
const frameOf = (p, size = 1) => { const x = unit(cross(p.up, p.out)), y = cross(p.out, x), k = size; return [k * x[0], k * x[1], k * x[2], 0, k * y[0], k * y[1], k * y[2], 0, k * p.out[0], k * p.out[1], k * p.out[2], 0, ...p.at, 1] }
const moved = m => ({ at: p => point(m, p), to: d => unit([0, 1, 2].map(k => m[k] * d[0] + m[4 + k] * d[1] + m[8 + k] * d[2])) })
// How many triangles does a part have? For the budget of a cast.
const counted = new WeakMap(), countOf = thing => { const key = stateOf(thing); let n = counted.get(key); if (n === undefined) counted.set(key, n = surfacesOf(thing, 1).reduce((a, q) => a + (q.mesh.index?.length ?? 0) / 3, 0)); return n }
// Nothing changes for whoever has not changed: as long as the strengths are the same, so is the frame, and nobody has to write it again. own is the place where the last one is kept, one for every copy.
const steady = (list, make) => { const last = new WeakMap(); return live(q => { const v = list(q), was = last.get(q); if (was && was.v.length === v.length && was.v.every((n, i) => n === v[i])) return was.m; const m = make(v, q); last.set(q, { v, m }); return m }) }
// Whatever is the same thing many times over, such as teeth, is one line with many copies.
const together = grown => { const sets = new Map(); for (const g of grown) { if (!sets.has(g.thing)) sets.set(g.thing, []); sets.get(g.thing).push(g) } return sets }
export function partOf(record) {
  let all = part(record.name), lives = false, n = 0; const skins = [], quiet = [], own = part('still'), moving = []
  // Whatever holds still becomes one surface with everything that sits on it. So a chest with teeth is drawn with one order, and gets simpler with the distance as a chest does.
  for (const b of record.bodies) { if (b.bends?.length || b.frames?.length) { moving.push(b); continue } if (b.skins.size) skins.push(b.skins); const g = b.grown ?? []; quiet.push(...g.filter(g => !g.lives && !g.grow)); if (g.some(g => g.lives || g.grow)) moving.push({ ...b, skins: new Map(), grown: g.filter(g => g.lives || g.grow) }) }
  let still = own; if (skins.length) { const s = skins.length > 1 ? gathered(skins) : skins[0]; n += trianglesOf(s); still = still.emit(inked(s, 'body'), once) } for (const [thing, list] of together(quiet)) { const at = list.map(g => frameOf(g, g.size)); n += countOf(thing) * list.length; still = still.emit(part('grown').follow(({ i }) => at[i]).emit(thing, once), aloft(list.map(() => [0, 0, 0]))) }
  if (n) all = all.emit(part('surface').shape(cast(still, { triangles: hold(Math.ceil(n * 1.02), 120, 16000), near: hold(.6 * Math.max(...record.box.size), .3, 1.2) })), once)
  for (const b of moving) {
    lives = true; let p = b.bends?.length ? part('body').emit(running(b), once) : b.skins.size ? part('body').emit(part('surface').shape(cast(inked(b.skins, 'body'), { triangles: Math.max(120, trianglesOf(b.skins)), near: hold(.6 * Math.max(...record.box.size), .3, 1.2) })), once) : part('body')
    for (const [thing, list] of together(b.grown ?? [])) { const at = list.map(g => frameOf(g, g.size)), c = part('grown').follow(b.bends?.length ? steady(q => [...b.bends.map(({ s }) => strong(s, q)), q.i], (v, q) => frameOf(bent(b, list[q.i], v), list[q.i].size)) : ({ i }) => at[i]); p = p.emit((list.some(g => g.grow) ? c.size(live(q => Math.max(1e-4, list[q.i].grow?.(q) ?? 1))) : c).emit(thing, once), aloft(list.map(() => [0, 0, 0]))) }
    if (b.frames?.length) p = p.follow(steady(q => b.frames.map(({ s }) => strong(s, q)), v => b.frames.reduce((m, { make }, i) => multiply(m, make(v[i])), identity()))); all = all.emit(p, once)
  }
  if (lives) all = all.state({ ...born }).act(feel)
  known.set(stateOf(all), record); return all
}
// #endregion

// #region strength
// frame: it stays where it is and as large as it is, whoever has put it there.
// Is it a thing, or is it somebody? Light makes a thing of it within half a second, and in the dark it takes some seconds until it is somebody again. When, and in which nights, is the matter of wake.js.
export const waking = ({ state }) => state
const luckOf = (x, z) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
function feel({ self, dt = 0 }) { self.frame = self.node.from; const d = shared.dark, { x, y, z } = self.at; self.waker ??= new Waker({ luck: luckOf(x, z) }); self.somebody = d ? self.waker.step(dt, d.lit(x, y + .4, z), d.night ?? 1) : 1 }
// How awake is it in the first picture, before anybody has asked the light? A pen that draws only one picture says 1 (test/inked.mjs).
export const born = { somebody: 0 }
// The light of the world in which they stand is in shared.dark (wake.js puts it there). As long as there is none, everything is as wrong as it can be.
export { shared }
const selfOf = q => { for (let c = q; c; c = c.up) if (c.self && 'somebody' in c.self) return c.self; return null }
// A strength as a function of the moment. fixed: it never changes, so the surface can be made once and for all.
function measure(given, who) {
  if (typeof given === 'number') { if (!(given >= 0 && given <= 1)) fail('E692', `${who}({ strength: ${given} }) goes from 0 to 1`, '0 is the ordinary thing, 1 is as wrong as it can be.'); return { fixed: given } }
  if (typeof given !== 'function') fail('E692', `${who}({ strength }) takes a number or a lambda`, "strength: .7, or strength: ({ state, t }) => state * (.8 + .2 * Math.sin(t))")
  const ask = q => { const self = selfOf(q), state = self ? self.somebody ?? 1 : 1; return hold(+given({ state, dark: state, t: q.t ?? 0, i: self?.i ?? q.i ?? 0, at: self?.at ?? { x: 0, y: 0, z: 0 } }) || 0) }; return { ask }
}
const strong = (s, q) => s.fixed ?? s.ask(q)
// Move a body, or let it run: at once, if the strength is fixed, and otherwise for every picture. Whatever sits on it goes along.
const pushed = (b, make, s) => { if (s.fixed === undefined) return { ...b, frames: [...b.frames ?? [], { make, s }] }; const m = make(s.fixed); if (b.frames?.length) return { ...b, frames: [...b.frames, { make, s }] }; const { at, to } = moved(m), still = m[0] === 1 && m[5] === 1 && m[10] === 1 && !m[1] && !m[2] && !m[4] && !m[6] && !m[8] && !m[9]; return { ...b, skins: still ? shifted(b.skins, m.slice(12, 15)) : warped(b.skins, at), places: b.places.map(p => ({ ...p, ...p.at && { at: at(p.at) }, ...p.out && { out: to(p.out) }, ...p.up && { up: to(p.up) }, ...p.line && { line: p.line.map(at) }, ...p.from && { from: at(p.from), to: at(p.to) } })), grown: (b.grown ?? []).map(g => ({ ...g, at: at(g.at), out: to(g.out), up: to(g.up) })) } }
const ran = (b, f, s) => { if (s.fixed === undefined || b.bends?.length) return { ...b, bends: [...b.bends ?? [], { f, s }] }; const g = p => f(p, s.fixed); return { ...b, skins: warped(b.skins, g), places: bendPlaces(b.places, g), grown: (b.grown ?? []).map(q => ({ ...q, at: g(q.at) })) } }
const bent = (b, g, v) => ({ ...g, at: b.bends.reduce((p, { f }, i) => f(p, v[i]), g.at) })
// A surface that runs. It is worked out in twelve steps between nothing and everything, and only when the strength has reached the next one: so it moves like something that somebody has drawn, picture by picture.
const STEPS = 12, stepped = sheet => shape.from({ ...stateOf(shape('step', () => sheet)), label: 'bed' })
function running(b) {
  let all = part('surface'); for (const [k, sheet] of b.skins) {
    const own = LOOKS[k] ?? {}, one = new Map([[k, sheet]]), shapes = new Map(), at = q => { const s = b.bends.map(({ s }) => Math.round(strong(s, q) * STEPS) / STEPS), key = s.join(); if (!shapes.has(key)) shapes.set(key, stepped(warped(one, p => b.bends.reduce((p, { f }, i) => f(p, s[i]), p)).get(k))); return shapes.get(key) }
    let p = part(k).shape(live(at)).marks(own.marks ?? 'plain').tint(own.tint ?? 'stone').shade(own.shade ?? 'slate'); if (own.glow) p = p.glow(own.glow); if (own.tone) p = p.tone(own.tone); all = all.emit(p, once)
  } return all
}
// #endregion

// #region taken
// A part that nobody has given places to, such as a house, a tree or somebody in a coat. Its surfaces are opened, and its places are looked for: rays from in front find its largest level faces, the deepest step in it becomes its gap, and its four corners on the ground are its feet.
// Whoever knows it better says so with placed().
// opened(thing, skins, frame): its surfaces are added to these skins, under the name of the look that they wear.
function opened(thing, skins = new Map(), frame = null) {
  for (const { mesh, matrix, dyed } of surfacesOf(thing, 1)) {
    const look = Object.fromEntries(['marks', 'tint', 'shade', 'tone', 'glow', 'fade', 'wear', 'grain'].filter(k => dyed?.[k] !== undefined && dyed[k] !== null).map(k => [k, dyed[k]])), k = `look ${JSON.stringify(look)}`, m = frame ? multiply(frame, matrix) : matrix; LOOKS[k] ??= { marks: 'plain', tint: 'stone', shade: 'wood', ...look }
    const s = skins.get(k) ?? new Sheet(), first = s.along.length, P = mesh.position; skins.set(k, s); for (let i = 0; i < P.length / 3; i++) s.vertex(point(m, [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), mesh.along?.[i] ?? 0, mesh.across?.[i] ?? 0); for (const v of mesh.index) s.index.push(first + v)
  } return skins
}
// Whatever has grown on a thing and holds still is a part of its surface from now on: hair can be cut, teeth can run, and a hand can be too long.
const solid = r => r.bodies.some(b => !b.frames?.length && !b.bends?.length && b.grown?.some(g => !g.lives && !g.grow)) ? { ...r, bodies: r.bodies.map(b => { if (b.frames?.length || b.bends?.length || !b.grown?.length) return b; const still = b.grown.filter(g => !g.lives && !g.grow); if (!still.length) return b; const own = new Map(); for (const g of still) opened(g.thing, own, frameOf(g, g.size)); return { ...b, skins: gathered([b.skins, own]), grown: b.grown.filter(g => g.lives || g.grow) } }) } : r
function taken(thing) {
  const skins = opened(thing)
  const name = stateOf(thing).name; if (!skins.size) fail('E691', `part('${name}') has no surface, so nothing can be done to it`, 'Give a part that one can see.')
  const record = { name, box: boxOf(skins), bodies: [{ skins, places: [] }] }; record.bodies[0].places = found(record); known.set(stateOf(thing), record); return record
}
function found({ box: { lo, hi, size: [W, H, D], middle: m }, bodies: [{ skins }] }) {
  const N = 11, z = hi[2] + .1 * D + .1, X = i => lerp(lo[0], hi[0], (i + .5) / N), Y = j => lerp(lo[1], hi[1], (j + .5) / N), hits = Array.from({ length: N * N }, (_, k) => struck(skins, [X(k % N), Y(Math.floor(k / N)), z], [0, 0, -1], 2 * D + 1)), at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? null : hits[j * N + i], out = [], used = new Set(), near = (a, b) => a && b && Math.abs(dot(sub(b.at, a.at), a.out)) < .022 * Math.max(W, H) && dot(a.out, b.out) > .86
  // The largest level faces, one after the other: from one point as far as it goes to all sides.
  for (let n = 0; n < 6; n++) { let best = null; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const h = at(i, j); if (!h || used.has(j * N + i) || h.out[2] < .35) continue; let [a, b, c, d] = [i, i, j, j]; for (let go = true; go;) { go = false; const row = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!near(h, at(x, y)) || used.has(y * N + x)) return false; return true }; if (row(b + 1, b + 1, c, d)) { b++; go = true } if (row(a - 1, a - 1, c, d)) { a--; go = true } if (row(a, b, d + 1, d + 1)) { d++; go = true } if (row(a, b, c - 1, c - 1)) { c--; go = true } } const q = (b - a + 1) * W * (d - c + 1) * H * (1 - .3 * Math.abs((a + b) / 2 / (N - 1) - .5)); if (!best || q > best.q) best = { q, a, b, c, d } } if (!best) break
    const { a, b, c, d } = best, i = Math.round((a + b) / 2), j = Math.round((c + d) / 2), h = at(i, j); for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) used.add(y * N + x); out.push({ kind: 'flat', name: `face ${n + 1}`, body: 0, at: h.at, out: h.out, up: unit(add([0, 1, 0], h.out, -h.out[1])), wide: .9 * (b - a + 1) * W / N, high: .9 * (d - c + 1) * H / N, ...!n && { large: true } }) } if (out.length) out.push({ ...out[0], name: 'face', large: undefined })
  // The deepest step from one row to the next one below it, over at least three columns.
  let gap = null; for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const step = Math.min(...[-1, 0, 1].map(k => { const a = at(i + k, j), b = at(i + k, j - 1); return b ? a ? b.at[2] - a.at[2] : .5 * D : -1 })); if (step > .04 * D + .005 && (!gap || step * (1.2 - .3 * Math.abs(i / (N - 1) - .5)) > gap.v)) gap = { v: step, i, j } }
  const g = gap ? { y: lerp(Y(gap.j), Y(gap.j - 1), .5), x: X(gap.i), z: at(gap.i, gap.j - 1).at[2] } : { y: hi[1] - .02 * H, x: m[0], z: m[2] + .2 * D }, across = ({ x, y, z }) => [-1, -.5, 0, .5, 1].map(u => [x + u * .24 * W, y, z]); out.push({ kind: 'gap', name: 'gap', body: 0, line: across(g), out: [0, 0, 1], hair: true })
  // A mouth is where something hangs over: the deepest step back, and below it the next step out again.
  let over = null; for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const step = Math.min(...[-1, 0, 1].map(k => { const a = at(i + k, j), b = at(i + k, j - 1); return a ? b ? a.at[2] - b.at[2] : j > 2 ? .4 * D : -1 : -1 })); if (step > .04 * D + .005 && (!over || step * (1.2 - .3 * Math.abs(i / (N - 1) - .5)) > over.v)) over = { v: step, i, j } }
  if (over) { const { i, j } = over, y = lerp(Y(j), Y(j - 1), .5), z = at(i, j).at[2]; let k = j - 1; while (k > 0 && !(at(i, k - 1) && (!at(i, k) || at(i, k - 1).at[2] - at(i, k).at[2] > .3 * over.v))) k--; out.push({ kind: 'edge', name: 'mouth above', body: 0, line: across({ x: X(i), y, z }), out: [0, -1, 0], mouth: true, face: [0, 0, 1] }); if (k > 0) out.push({ kind: 'edge', name: 'mouth below', body: 0, line: across({ x: X(i), y: lerp(Y(k), Y(k - 1), .5), z: at(i, k - 1).at[2] }), out: [0, 1, 0], mouth: true, face: [0, 0, 1] }) } else out.push({ kind: 'edge', name: 'gap above', body: 0, line: across({ ...g, y: g.y + .04 * H }), out: [0, -1, 0], mouth: true, face: [0, 0, 1] }, { kind: 'edge', name: 'gap below', body: 0, line: across(g), out: [0, 1, 0], mouth: true, face: [0, 0, 1] })
  out.push({ kind: 'seam', name: 'middle', body: 0, at: m, out: [0, 1, 0] }, { kind: 'limb', name: 'middle', body: 0, from: [m[0], lerp(lo[1], hi[1], .42), m[2]], to: [m[0], lerp(lo[1], hi[1], .58), m[2]], wide: Infinity }); for (const x of [-1, 1]) for (const z of [-1, 1]) out.push({ kind: 'end', name: 'corner', body: 0, at: [m[0] + .42 * W * x, lo[1], m[2] + .42 * D * z], out: [0, -1, 0], r: .02 * W }); return out
}
// placed(house(), h => h.flat('wall', [0, 1.6, 2.4], [0, 0, 1], 3, 1.6).gap('door', …)): the same part, and somebody says where its places are, with the words of a Draft (solids.js).
export const placed = (thing, say) => { const h = new Draft(stateOf(thing).name); say(h); const r = taken(thing), body = { ...r.bodies[0], places: h.places }, copy = part(stateOf(thing).name).emit(thing, once); known.set(stateOf(copy), { ...r, bodies: [body] }); return copy }
// #endregion

// #region places
// The places of a thing, as a lambda is told them: lists by kind, all of them, and those with a name.
export function placesOf(record) {
  const all = record.bodies.flatMap((b, i) => b.places.map(p => ({ ...p, body: i }))), s = { all, named: name => all.filter(p => p.name === name), names: [...new Set(all.map(p => p.name))] }; for (const k of ['flat', 'edge', 'gap', 'seam', 'end', 'limb']) s[k] = all.filter(p => p.kind === k); return s
}
// The same record with places that have been looked for on what is there now (found), each at the body on which it lies.
const again_ = new WeakMap(), looked = record => { if (again_.has(record)) return again_.get(record); const skins = gathered(record.bodies.map(b => b.skins)), box = boxOf(skins), all = found({ box, bodies: [{ skins }] }), h = .1 * Math.max(...box.size), home = p => { if (p.kind === 'seam' || p.kind === 'limb') return 0; const at = middleOf(p), i = record.bodies.findIndex(b => b.skins.size && struck(b.skins, add(at, p.out, h), p.out.map(v => -v), 3 * h)); return i < 0 ? record.bodies.findIndex(b => b.skins.size) : i }, own = all.map(p => ({ ...p, body: home(p) })), r = { ...record, bodies: record.bodies.map((b, i) => ({ ...b, places: own.filter(p => p.body === i) })) }; again_.set(record, r); return r }
// Which places does an operation take? usual: its own choice, if nobody says anything.
function chosen(record, where, usual, who, kind) {
  const s = placesOf(record), pick = where ?? usual, got = typeof pick === 'function' ? pick(s) : typeof pick === 'string' ? s.named(pick) : pick; let list = [got].flat().filter(Boolean)
  // An operation before this one may have used up all of them: whoever has been cut into slices has no seam any more. Then somebody looks again.
  if (!list.length && !where) list = [usual(placesOf(looked(record)))].flat().filter(Boolean)
  if (!list.length) fail('E693', `${who}() finds no place on '${record.name}'`, `It needs ${kind}. '${record.name}' has ${s.names.map(n => `'${n}'`).join(', ')}: { where: s => s.named('${s.names[0]}') }.`)
  for (const p of list) if (!p || typeof p !== 'object' || !('kind' in p)) fail('E693', `${who}({ where }) gives something that is no place`, '{ where: s => s.gap }, or s.flat.filter(p => p.high > .1).'); return list
}
// #endregion

// ---------------------------------------------------------------- the frame of all operations

// #region wrong
// wrong(name, says, numbers, more, change): says is one sentence about it, numbers is what a visitor can turn, { many: [usual, least, most, step] } or { along: { of: ['up', 'side'] } }, and more is whatever only a program needs.
const BENCH = [], usualOf = v => Array.isArray(v) ? v[0] : v?.of ? v.of[0] : v
export const operations = () => BENCH
const CUTS = new Set(['sliced', 'stretched', 'melted', 'nested', 'faced'])
const wrong = (name, says, numbers, more, change) => {
  const make = asks(name, { strength: waking, seed: 1, ...more, ...Object.fromEntries(Object.entries(numbers).map(([k, v]) => [k, usualOf(v)])) }, (thing, o) => {
    const own = recordOf(thing, name), s = measure(o.strength, name); if (s.fixed === 0) return thing; const record = CUTS.has(name) ? solid(own) : own
    const next = change({ ...record, bodies: record.bodies.map(b => ({ frames: [], bends: [], grown: [], ...b })) }, o, s, random(`${name} ${record.name} ${o.seed}`)); return partOf({ ...next, name: record.name, was: [...record.was ?? [], name] })
  }); make.about = { name, says, numbers }; BENCH.push(make); return make
}
const sizeOf = r => r.box.size, spans = (skins, [x, y, z]) => { let a = 1e9, b = -1e9; for (const { position: P } of skins.values()) for (let i = 0, n = P.length; i < n; i += 3) { const v = P[i] * x + P[i + 1] * y + P[i + 2] * z; if (v < a) a = v; if (v > b) b = v } return [a, b] }, reachOf = (bodies, n) => bodies.reduce(([a, b], { skins }) => { const [c, d] = spans(skins, n); return [Math.min(a, c), Math.max(b, d)] }, [1e9, -1e9])
const middleOf = p => p.at ?? (p.line ? p.line.reduce((s, q) => add(s, q, 1 / p.line.length), [0, 0, 0]) : mid(p.from, p.to))
const shift = ([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
// #endregion

// #region lines
// A line of places as a way to go along: long, at(d) => [point, direction], and front: how far it is to its middle. The middle of a ring is the point that is nearest to whoever stands before the thing.
function along(line, closed) {
  const L = closed && Math.hypot(...sub(line[0], line.at(-1))) > 1e-6 ? [...line, line[0]] : line, far = [0]; for (let i = 1; i < L.length; i++) far.push(far[i - 1] + Math.hypot(...sub(L[i], L[i - 1]))); const long = far.at(-1); let front = long / 2; if (closed) { let z = -1e9; L.forEach((p, i) => { if (p[2] > z + 1e-6) { z = p[2]; front = far[i] } }) }
  return { long, front, at: d => { const v = closed ? (d % long + long) % long : hold(d, 0, long); let i = 1; while (i < L.length - 1 && far[i] < v) i++; return [mid(L[i - 1], L[i], hold((v - far[i - 1]) / (far[i] - far[i - 1] || 1))), unit(sub(L[i], L[i - 1]))] } }
}
// Some meters of it, around its middle.
const piece = (way, long, n = 12) => Array.from({ length: n + 1 }, (_, i) => way.at(way.front + long * (i / n - .5))[0])
// A mouth is an edge that says so, and the one that comes from the other side. The first one counts, and whoever has got a face speaks with that.
const mouthOf = s => { const m = s.edge.filter(e => e.mouth), a = m[0] ?? s.edge[0]; if (!a) return []; const b = m.find(e => e !== a && dot(e.out, a.out) < -.4 && e.name.split(' ')[0] === a.name.split(' ')[0]); return b ? [a, b] : [a] }
const mainGap = s => { const g = s.gap.find(e => e.hair) ?? s.gap[0]; return g ? [g] : [] }
// #endregion

// ---------------------------------------------------------------- what needs nobody else

// #region sliced
// Straight cuts, as neat as drawers. Of three slices the one in the middle has gone a hand to the side. If there are more, each of them has gone a little further than the one below it.
//   many     how many slices                along    the direction in which one counts them: 'up', 'side', 'front', or a vector
//   by       where a slice goes, in meters: ({ i, n, k, hand, rng }) => [x, y, z]. hand: a ninth of the width of the thing. k: from -1 to 1
//   inside   another thing that stands in it. Then the slices come apart, and one sees it between them
const WAYS = { up: [0, 1, 0], side: [1, 0, 0], front: [0, 0, 1] }
export const sliced = wrong('sliced', 'Straight cuts. One piece stands a hand further to the side.', { many: [3, 2, 25, 1], along: { of: ['up', 'side', 'front'] } }, { by: null, inside: null, apart: null }, (r, { many, along, by, inside, apart, seed }, s) => {
  const n = unit(WAYS[along] ?? along), [lo, hi] = reachOf(r.bodies, n), th = (hi - lo) / many, hand = sizeOf(r)[Math.abs(n[0]) > .7 ? 1 : 0] / 9, side = Math.abs(n[0]) > .7 ? [0, 0, 1] : [1, 0, 0], open = apart ?? (inside ? .55 * th : 0)
  const go = by ?? (({ i }) => side.map(v => v * hand * (many < 4 ? (i === 1 ? 1.25 : 0) : 6 / (many - 1) * (i - (many - 1) / 2)))), rngs = Array.from({ length: many }, (_, i) => random(`slice ${seed} ${i}`)), way = i => { const v = go({ i, n: many, k: many > 1 ? 2 * i / (many - 1) - 1 : 0, hand, rng: rngs[i] }); return add(v, n, open * i) }, bodies = []
  for (const b of r.bodies) for (let i = 0; i < many; i++) { const a = i ? lo + i * th : -Infinity, c = i < many - 1 ? lo + (i + 1) * th : Infinity, skins = slab(b.skins, n, a, c), mine = p => { const d = dot(middleOf(p), n); return d >= a && d < c }, sits = g => { const d = dot(g.mid ?? g.at, n); return d >= a && d < c }; if (!skins.size && !(b.skins.size === 0 && b.grown.some(sits))) continue; const v = way(i); bodies.push(pushed({ ...b, skins, places: [...b.places.filter(p => p.kind !== 'seam' && mine(p)), ...i ? [slit(skins, n, a, r, i)] : []].filter(Boolean), grown: b.grown.filter(sits) }, q => shift(v.map(x => x * q)), s)) }
  if (inside) { const other = recordOf(inside, 'sliced'), k = .82 * Math.min(...[0, 1, 2].map(c => sizeOf(r)[c] / other.box.size[c])), m = r.box.middle, o = other.box.middle, up = (many - 1) / 2 * open; for (const b of other.bodies) bodies.push(pushed(pushed({ frames: [], bends: [], grown: [], ...b }, () => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, m[0] - k * o[0], m[1] - k * o[1], m[2] - k * o[2], 1], { fixed: 1 }), q => shift(n.map(v => v * up * q)), s)) }
  return { ...r, bodies, box: { ...r.box, size: r.box.size.map((v, c) => v + Math.abs(n[c]) * open * (many - 1)) } }
})
// A cut is a gap: out of it something can come, and at its edges teeth can stand.
const slit = (skins, n, at, r, i) => { const [w, , d] = r.box.size, m = r.box.middle, z = m[2] + d / 2; return Math.abs(n[1]) > .7 ? { kind: 'gap', name: 'cut', line: [[m[0] - .4 * w, at, z], [m[0] + .4 * w, at, z]], out: [0, 0, 1], i } : null }
// #endregion

// #region stretched
// One piece of it becomes much too long, thin in its middle, and it does not stand straight any more.
//   much    how much longer, counted in heights of the thing. by: the same in meters
//   bow     how far it hangs to the side, as a share of that                     thin     how thick it is in the middle, 1 is as before
export const stretched = wrong('stretched', 'One piece of it is much too long.', { much: [1.25, .1, 8, .05], bow: [.16, 0, .6, .02], thin: [.72, .2, 1, .02] }, { by: null, where: null }, (r, { much, by, bow, thin, where, seed }, s) => {
  const [p] = chosen(r, where, s => s.limb.slice(0, 1), 'stretched', 'a limb, from where to where it can get longer'); if (p.kind !== 'limb') fail('E693', `stretched() needs a limb, and '${p.name}' is ${/^[aeiou]/.test(p.kind) ? 'an' : 'a'} ${p.kind}`, "stretched(umbrella(), { where: s => s.named('stick') })")
  const { from: a, to: b, wide } = p, d = unit(sub(b, a)), L = Math.hypot(...sub(b, a)), far = by ?? much * sizeOf(r)[1], rng = random('stretched' + seed), turn = rng(0, 360), x = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), aside = add(x.map(v => v * cos(turn)), y, sin(turn)), kind = rng() < .5 ? 1 : -1
  const swing = u => bow * Math.sin(TAU * u) * Math.sin(Math.PI * u) * kind + bow * .7 * (1 - Math.cos(TAU * u)) / 2, line = (u, q) => add(add(a, d, u * (L + far * q)), aside, far * q * swing(u)), near = p => { if (wide === Infinity) return true; const v = sub(p, a), t = dot(v, d); return Math.hypot(...add(v, d, -t)) < wide }
  const f = (p, q) => { if (!near(p)) return p; const v = sub(p, a), t = dot(v, d); if (t <= 0) return p; if (t >= L) return add(add(p, d, far * q), aside, far * q * swing(1)); const u = t / L, e = .01, c = line(u, q), T = unit(sub(line(Math.min(1, u + e), q), line(Math.max(0, u - e), q))), o = add(v, d, -t), k = lerp(1, thin, q * Math.sin(Math.PI * u) ** .7), ax = cross(d, T), sn = Math.hypot(...ax), cs = dot(d, T), w = o.map(v => v * k); if (sn < 1e-6) return add(c, w); const A = ax.map(v => v / sn), W = add(add(w.map(v => v * cs), cross(A, w), sn), A, dot(A, w) * (1 - cs)); return add(c, W) }
  const A = dot(a, d), bodies = r.bodies.map(b => { const [lo, hi] = spans(b.skins, d); if (hi <= A) return b; return ran({ ...b, skins: scored(b.skins, d, Array.from({ length: 13 }, (_, i) => A + L * i / 12)) }, f, s) })
  return { ...r, bodies, box: { ...r.box, size: add(r.box.size, d.map(Math.abs), far * (s.fixed ?? 1)) } }
})
// #endregion

// #region melted
// It sags and runs, slowly, as wax does: first it leans, then its lines hang down in folds, and at last it stands in a puddle of itself.
//   to      the direction into which it leans, in degrees            folds    how many tongues run down around it
export const melted = wrong('melted', 'It has begun to run, like wax.', { folds: [7, 3, 16, 1], lean: [.3, 0, .8, .02], pool: true }, { to: null }, (r, { to, folds, lean, pool, seed }, s, rng) => {
  const { lo, hi, size: [W, H, D], middle: m } = r.box, R = Math.max(W, D) / 2, a = to ?? rng(0, 360), dir = [sin(a), 0, cos(a)], own = Array.from({ length: folds }, () => [rng(.35, 1), rng(-.3, .3)]), base = lo[1], rim = (q, k) => { const t = ((q / TAU % 1) + 1) % 1 * folds, i = Math.floor(t), u = t - i, [w, o] = own[i % folds]; return w * Math.sin(Math.PI * hold(u + o * Math.sin(Math.PI * u) * k)) ** 1.4 }
  const f = ([x, y, z], q) => {
    const h = hold((y - base) / H), X = x - m[0], Z = z - m[2], rad = Math.hypot(X, Z), g = Math.atan2(X, Z), ton = rim(g, 1) * soft(.12 * R, .7 * R, rad), e = q * q
    // How far a point has come down, how far its height has gone aside, and how much wider it is there: below, everything collects.
    const sunk = H * (.42 * e * h ** 1.3 + .24 * q * ton * h ** .5 * (1 - .8 * h * h)), Y = Math.max(base + .004 * (rad / R) + .012 * h, y - sunk), k = 1 + q * (.55 * (1 - h) ** 3 + .12 * ton * (1 - h) + .10 * Math.sin(9 * h + 5 * g + seed) * q * .5), go = lean * H * e * h ** 2.1
    return [m[0] + X * k + dir[0] * go, Y, m[2] + Z * k + dir[2] * go]
  }
  const cell = .075 * Math.max(W, H, D), bodies = r.bodies.map(b => ran({ ...b, skins: refined(b.skins, cell) }, f, s))
  if (pool) { const h = new Draft('pool'), n = 84, own = [...r.bodies[0].skins].filter(([k]) => !k.startsWith('look ')), big = (own.length ? own : [...r.bodies[0].skins]).sort((a, b) => b[1].index.length - a[1].index.length)[0][0], edge = Array.from({ length: n }, (_, j) => .92 + .42 * rim(j / n * TAU, 1) ** .7 + .10 * Math.sin(3 * j / n * TAU + seed)); woven(h, big, 5, n, (i, j) => { const t = i / 5, q = R * 1.12 * edge[j % n] * t, g = j / n * TAU; return [m[0] + q * Math.sin(g), base + .02 * H * Math.sqrt(Math.max(0, 1 - t ** 3)) + .001, m[2] + q * Math.cos(g)] }, { closed: true, from: [m[0], base - 9, m[2]] }); bodies.push(ran({ skins: h.sheets, places: [], frames: [], bends: [], grown: [] }, ([x, y, z], q) => { const k = .75 * soft(.15, .4, q) + .45 * q; return [m[0] + (x - m[0]) * k, base + (y - base) * soft(.1, .5, q), m[2] + (z - m[2]) * k] }, s)) }
  void hi; return { ...r, bodies }
})
// #endregion

// #region nested
// It comes open at its seam, and in it stands the same thing once more, a little smaller, which is open too. depth: how many of them. small: how large the next one is, as a share.
export const nested = wrong('nested', 'It comes open, and it is in there once more.', { depth: [3, 2, 7, 1], small: [.72, .5, .86, .01], apart: [.5, .1, 1.5, .05] }, { where: null, tip: 7 }, (r, { depth, small, where, apart, tip }, s, rng) => {
  const [seam] = chosen(r, where, s => s.seam.slice(0, 1), 'nested', 'a seam, at which it can come open'), n = seam.out, lean = tip * hold(1.6 * sizeOf(r)[1] / Math.max(sizeOf(r)[0], sizeOf(r)[2]) - .3, 0, 1), d = dot(seam.at, n), [lo, hi] = reachOf(r.bodies, n), below = d - lo, above = hi - d, c = r.box.middle, foot = add(c, n, lo - dot(c, n)), bodies = []
  const halves = r.bodies.map(b => [false, true].map(side => ({ ...b, skins: slab(b.skins, n, side ? d : -Infinity, side ? Infinity : d, { cut: 'hole' }), places: b.places.filter(p => p.kind !== 'seam' && (dot(middleOf(p), n) >= d) === side), grown: b.grown.filter(g => (dot(g.at, n) >= d) === side) })))
  // Where the foot of each one stands: so deep in the hole of the one before it that half of its lower part looks out. And how high its upper part goes: over everything that is in it.
  const K = Array.from({ length: depth }, (_, j) => small ** j), base = [0]; for (let j = 1; j < depth; j++) base[j] = base[j - 1] + below * K[j - 1] - .42 * below * K[j]; const cover = []; let top = base[depth - 1] + (below + above) * K[depth - 1] * 1.04; for (let j = depth - 2; j >= 0; j--) { cover[j] = top; top += apart * above * K[j] * .5 + .06 * above }
  for (let j = 0; j < depth; j++) {
    const own = multiply(compose(shift(foot), j ? rng(-14, 14) : 0, 0, 0, 0, 0, K[j]), shift(foot.map(v => -v))), up = base[j], open = q => soft(.12 * j, .55 + .45 * (j + 1) / depth, q), rise = q => shift(n.map(v => v * up * open(q)))
    if (j === depth - 1) { for (const b of r.bodies) bodies.push(pushed(pushed(b, () => own, { fixed: 1 }), rise, s)); continue }
    const go = cover[j] - (below * K[j]), side = [rng(-.1, .1), rng(-.06, .06)].map(v => v * above * K[j]), pivot = add(foot, n, below * K[j])
    for (const [low, high] of halves) { bodies.push(pushed(pushed(low, () => own, { fixed: 1 }), rise, s)); bodies.push(pushed(pushed(high, () => own, { fixed: 1 }), q => { const o = open(q); return multiply(compose(shift(add(add(pivot, n, go * o), [side[0] * o, 0, side[1] * o])), 0, lean * o * (j % 2 ? -.7 : .4), lean * o * (j % 2 ? .8 : -.9), 0, 0, 1), shift(pivot.map(v => -v))) }, s)) }
  }
  return { ...r, bodies, box: { ...r.box, size: add(r.box.size, n.map(Math.abs), top - (hi - lo)) } }
})
// #endregion

// ---------------------------------------------------------------- what needs a body

// #region seats
// How much of it is there already? Nothing may be left at 0, so everything that grows comes out of a point. late: from 0 to 1, how long it waits for the others.
const coming = (s, late = 0) => { const k = v => soft(.02 + .3 * late, .30 + .5 * late, v); return s.fixed !== undefined ? { size: k(s.fixed), grow: undefined } : { size: 1, grow: q => k(s.ask(q)) } }
const adorned = (r, added) => ({ ...r, bodies: r.bodies.map((b, i) => ({ ...b, grown: [...b.grown, ...added.filter(g => g.body === i)] })) })
// The place on the true surface that is nearest to a point of a place, and where it looks there.
const seat = (r, p, at) => { const { skins } = r.bodies[p.body], h = .25 * Math.max(p.wide ?? .1, p.high ?? .1), hit = struck(skins, add(at, p.out, h), p.out.map(v => -v), 3 * h); return hit ? { at: hit.at, out: unit(add(hit.out.map(v => .7 * v), p.out, .3)) } : null }
const inks = (name, sheets) => { let all = part(name); for (const [k, s] of sheets) if (s.index.length) { const own = LOOKS[k] ?? LOOKS.paper; let p = part(k).shape(shape.from({ ...stateOf(shape(k, () => s)), label: 'bed' })).marks(own.marks).tint(own.tint).shade(own.shade); if (own.tone) p = p.tone(own.tone); all = all.emit(p, once) } return all }
const contextOf = (q, s, i) => { const v = strong(s, q); return { dark: v, state: v, t: q.t ?? 0, i } }
// Which faces look to the front, the largest first? A thing that lies on the ground looks up.
const front = s => { const own = s.flat.filter(p => !p.large), all = own.filter(p => p.out[2] > .2 || p.out[1] > .85); return all.length ? all : own }, wide_ = s => { const l = s.flat.filter(p => p.large); return l.length ? l : front(s) }
// many times something that is so wide and so high (for a width of 1), on these places. The first one sits in the middle of the first place, as large as it goes. The others are smaller and throw for a place, as far from each other as they can get.
function spread(list, many, [wide, high], first, rng) {
  const fits = p => Math.min(p.wide / wide, p.high / high), big = first ?? fits(list[0]), area = list.map(p => p.wide * p.high), all = area.reduce((a, b) => a + b, 0), out = []
  for (let k = 0; k < many; k++) {
    if (!k) { out.push({ p: list[0], at: list[0].at, w: first ?? Math.min(big, fits(list[0])) }); continue } if (list[k]?.only) { out.push({ p: list[k], at: list[k].at, w: Math.min(big, fits(list[k])) }); continue } let best = null, most = 1
    for (let t = 0; t < 60; t++) { let q = rng() * all, n = 0; while (n < list.length - 1 && q > area[n]) q -= area[n++]; const p = list[n], w = Math.min(big * rng(.34, .74), fits(p) * .8), x = unit(cross(p.up, p.out)), a = Math.max(0, p.wide / 2 - .5 * wide * w), b = Math.max(0, p.high / 2 - .5 * high * w), at = add(add(p.at, x, rng(-a, a)), cross(p.out, x), rng(-b, b)), room = Math.min(9, ...out.map(e => Math.hypot(...sub(e.at, at)) / (.5 * wide * (e.w + w)))); if (room > most) { most = room; best = { p, at, w } } } if (best) out.push(best)
  } return out
}
// #endregion

// #region faced
// Somebody presses his face against it from inside, and it gives way as a sheet of paper does. His eyes are closed.
//   many    how many           push    how far he gets           smile    from -1 to 1           size    how wide the face is, in meters. Without it, as large as its place allows
// The face is a place like others: eyed(faced(chest())) opens one of his eyes, and toothed(faced(chest())) shows his teeth.
export const faced = wrong('faced', 'Somebody presses his face against it, from inside.', { many: [1, 1, 9, 1], push: [1, .3, 2, .05], smile: [.1, -1, 1, .1] }, { where: null, size: null, fine: 1 }, (r, { many, where, size, push, smile, fine }, s, rng) => {
  const roomy = p => Math.min(p.wide, p.high / 1.3), list = [...chosen(r, where, wide_, 'faced', 'a flat face')].sort((a, b) => roomy(b) * (b.out[2] > .5 ? 1 : .6) - roomy(a) * (a.out[2] > .5 ? 1 : .6)), faces = spread(list, many, [1.04, 1.34], size, rng).map(({ p, at, w }) => { const x = unit(cross(p.up, p.out)); return { p, at, R: w / 2, x, y: cross(p.out, x), out: p.out } }), on = (f, a, b, up = 0) => add(add(add(f.at, f.x, a * f.R), f.y, b * f.R), f.out, up)
  const press = (f, p) => { const d = sub(p, f.at), a = dot(d, f.x) / f.R, b = dot(d, f.y) / f.R, c = dot(d, f.out) / f.R, q = Math.hypot(a, (b + .04) / 1.30); if (q > 1.05 || c < -.95 || c > .8) return 0; return f.R * push * soft(-.95, -.55, c) * (.38 * Math.sqrt(Math.max(0, 1 - (q / 1.05) ** 2.6)) + 1.12 * relief(a, b, smile) * soft(1.0, .72, q)) }
  const bodies = r.bodies.map((b, i) => {
    const own = faces.filter(f => f.p.body === i); if (!own.length) return b; const bare = b.skins, skins = refined(bare, p => { let most = 1e9; for (const f of own) { const d = sub(p, f.at), c = dot(d, f.out) / f.R, q = Math.hypot(dot(d, f.x), dot(d, f.y) / 1.3) / f.R; most = Math.min(most, f.R * (c < -.95 || c > .8 ? 2.2 : .115 / fine + 1.1 * Math.max(0, q - 1.08))) } return most }, 9), marks = []
    // The lines that ink draws in a closed face: two lids and a mouth. They lie on the bare surface, and go with it.
    const h = new Draft('lines'), flat = (f, x0, x1, y, t) => { const n = 12, row = v => Array.from({ length: n + 1 }, (_, j) => { const u = 2 * j / n - 1, a = lerp(x0, x1, j / n), q = add(on(f, a, y(a) + v * t * Math.sqrt(Math.max(0, 1 - u * u))), f.out, f.R * .9), hit = struck(bare, q, f.out.map(v => -v), 2.6 * f.R); return hit ? hit.at : add(q, f.out, -.9 * f.R) }), A = row(-1), B = row(1); woven(h, 'black', 1, n, (i, j) => (i ? B : A)[j], { from: add(f.at, f.out, -9) }) }
    for (const f of own) { for (const k of [-1, 1]) flat(f, k * .37 - .19, k * .37 + .19, a => .20 - .055 * (1 - ((a - k * .37) / .19) ** 2), .023); flat(f, -.30, .30, a => mouthLine(a, smile), .026); for (const k of [-1, 1]) flat(f, k * .075 - .035, k * .075 + .035, () => -.165, .018); const e = f.R, top = add(f.out, f.y, .05)
      for (const k of [-1, 1]) marks.push({ kind: 'flat', name: 'eye', at: on(f, k * .37, .185), out: unit(top), up: f.y, wide: .54 * e, high: .40 * e, only: true }); const row = (n, y) => Array.from({ length: 9 }, (_, j) => { const a = lerp(-.27, .27, j / 8); return on(f, a, mouthLine(a, smile) + y) }); marks.push({ kind: 'edge', name: 'mouth above', line: row(8, .03), out: f.y.map(v => -v), mouth: true, face: f.out }, { kind: 'edge', name: 'mouth below', line: row(8, -.03), out: f.y, mouth: true, face: f.out }, { kind: 'gap', name: 'mouth', line: row(8, 0), out: f.out, hair: true }) }
    const all = (p, q) => { let v = p; for (const f of own) { const k = press(f, p); if (k) v = add(v, f.out, k * q) } return v }, ink = own[0].R, near = p => own.reduce((a, f) => Math.hypot(...sub(p, f.at)) < Math.hypot(...sub(p, a.at)) ? f : a), next = ran({ ...b, skins, places: [...marks, ...b.places.filter(p => !(p.kind === 'flat' && own.some(f => f.p === p || Math.hypot(...sub(p.at, f.at)) < f.R)))] }, all, s)
    return [next, ran({ skins: h.sheets, places: [], frames: [...b.frames], bends: [...b.bends], grown: [] }, (p, q) => add(all(p, q), near(p).out, ink * lerp(-.12, .012, soft(0, .5, q))), s)]
  }).flat(); return { ...r, bodies }
})
// #endregion

// #region eyed
// An eye opens in it, and looks at you. If there are more, the others are smaller, and they open one after the other.
//   many    how many             size    how wide the first one is, in meters. Without it, as large as its place allows
//   open    how far they are open: a number, or ({ dark, t, i }) => number             look    a point they look at, instead of you
export const eyed = wrong('eyed', 'An eye opens in it, and looks at you.', { many: [1, 1, 40, 1], open: [1, .1, 1.2, .05] }, { where: null, size: null, look: null, lashes: 0, fine: 1 }, (r, { many, where, size, open, look, lashes, fine, seed }, s, rng) => {
  const list = chosen(r, where, front, 'eyed', 'a flat face'), give = typeof open === 'function' ? open : () => open, out = []
  spread(list, many, [1.5, 1.12], size, rng).forEach(({ p, at, w }, k) => {
    const on = seat(r, p, at); if (!on) return; const late = k / many, c = coming(s, late), own = k ? rng(.72, 1.05) : 1, wide = q => hold(own * soft(.12 + .3 * late, .6 + .4 * late, strong(s, q)) * give(contextOf(q, s, k)), 0, 1.25)
    out.push({ body: p.body, at: on.at, out: on.out, up: p.up, size: c.size, grow: c.grow, lives: true, thing: eye({ size: w, open: s.fixed !== undefined && typeof open !== 'function' ? own * soft(.12, 1, s.fixed) * open : wide, look, tilt: k ? rng(-13, 13) : rng(-4, 4), lashes, seed: seed + k, fine }) })
  }); return adorned(r, out)
})
// #endregion

// #region toothed
// In an edge there are teeth, eight of them, in the middle. Where a thing can open like a mouth, there are two rows.
//   many    how many teeth in a row            high    how long they are, as a share of their width             worn    from 0 to 1: some are shorter, and some are missing
//   wide    how wide a tooth is, in meters. Without it, there is room for twenty-seven along the whole thing. Two rows meet in the middle, however narrow the slit is
export const toothed = wrong('toothed', 'In its edge there are teeth.', { many: [8, 1, 60, 1], high: [1.35, .5, 6, .05], worn: [.1, 0, 1, .05] }, { where: null, wide: null, fine: 1 }, (r, { many, where, high, worn, wide, fine }, s, rng) => {
  const list = chosen(r, where, mouthOf, 'toothed', 'an edge'), apart = list.length === 2 && dot(list[0].out, list[1].out) < -.4 ? dot(sub(middleOf(list[1]), middleOf(list[0])), list[0].out) : null, pair = apart !== null && apart < .16 * Math.max(...sizeOf(r)) ? apart : null, face = pair === null ? null : list[0].face ?? unit(add([0, 0, 1], list[0].out, -list[0].out[2])), scale = Math.max(...sizeOf(r)), depth = pair === null ? 0 : Math.max(...list.flatMap(e => [-.25, 0, .25].map(u => { const way = along(e.line, e.closed), p = add(way.at(way.front + u * Math.min(way.long, scale / 3))[0], e.out, -.02 * scale), hit = struck(r.bodies[e.body].skins, add(p, face, .3 * scale), face.map(v => -v), .5 * scale); return Math.max(dot(p, face), hit ? dot(hit.at, face) : -1e9) }))), out = [], forms = new Map(), form = (kind, w, i) => { const key = `${kind} ${w.toFixed(4)} ${i % 4}`; if (!forms.has(key)) forms.set(key, tooth({ high: w * high, wide: w, kind, seed: i % 4 + 1, fine })); return forms.get(key) }
  list.forEach((e, row) => {
    const way = along(e.line, e.closed), w = Math.min(way.long / many, wide ?? hold(scale / 27, .004, .6)), back = pair === null ? .12 * w * high : Math.max(.12 * w * high, (1.94 * w * high - pair) / 2), c = middleOf(e), m = r.box.middle, kindAt = u => many < 6 ? 'front' : Math.abs(u) > .78 ? 'back' : Math.abs(u) > .50 && Math.abs(u) < .70 ? 'corner' : 'front'
    for (let i = 0; i < many; i++) {
      if (many > 2 && rng() < worn * .5) continue; const u = many > 1 ? 2 * i / (many - 1) - 1 : 0, [p, T] = way.at(way.front + (i - (many - 1) / 2) * w); let D = e.radial ? unit(sub(p, c)).map(v => e.radial === 'in' ? -v : v) : unit(add(e.out, T, -dot(e.out, T))), F = e.face ?? face ?? unit(cross(T, D)); if (!e.face && !face && dot(F, sub(p, e.closed ? c : [m[0], p[1], m[2]])) < 0) F = F.map(v => -v); const on = face ? depth - dot(p, face) : 0; D = unit(add(D, T, rng(-.05, .05))); const k = 1 - worn * rng(0, .6), g = coming(s, .7 * Math.abs(u))
      out.push({ body: e.body, at: add(add(p, D, -back), F, on + (row % 2 ? .16 : .24) * w), out: F, up: D, size: g.size * k * (pair !== null && many > 5 ? 1 - .30 * u * u : 1), grow: g.grow && (q => k * g.grow(q)), thing: form(kindAt(u), w * .98, i + 3 * row) })
    }
    // Between two rows it is dark, and the wood, or whatever it is, has become a pair of lips.
    if (pair !== null && !row) { const n = 20, half = many * w * .56, H = 1.06 * w * high, o = list[1], q = along(o.line, o.closed), F = face, U = o.out.map(v => -v), rim = Array.from({ length: n + 1 }, (_, i) => { const u = 2 * i / n - 1, c = mid(way.at(way.front + u * half)[0], q.at(q.front + u * half * Math.sign(dot(way.at(way.front)[1], q.at(q.front)[1]) || 1))[0]), y = H * Math.max(0, 1 - Math.abs(u) ** 3.2) ** .6; return [add(c, F, depth - dot(c, F)), y] }), hit = struck(r.bodies[e.body].skins, add(add(rim[n / 2][0], U, H * 1.6), F, .3 * scale), F.map(v => -v), .6 * scale), h = new Draft('mouth'), at = (i, v, up) => add(add(rim[i][0], U, rim[i][1] * v), F, up)
      woven(h, 'hole', 2, n, (i, j) => at(j, i - 1, .10 * w), { from: at(n / 2, 0, -9) }); woven(h, hit?.kind ?? 'wood', 1, 2 * n, (i, j) => at(j < n ? j : 2 * n - j, j < n ? 1.04 : -1.04, i ? .10 * w : -Math.max(.02 * scale, 2 * (depth - dot(middleOf(o), F)), 2 * (depth - dot(middleOf(e), F)))), { closed: true, from: at(n / 2, 0, 0) }); h.pipe(hit?.kind ?? 'wood', [...rim.map((_, i) => at(i, 1.04, .10 * w)), ...rim.map((_, i) => at(n - i, -1.04, .10 * w)).slice(1, -1), at(0, 1.04, .10 * w)], .17 * w, 7); const g = coming(s, .1), c = rim[n / 2][0]; out.push({ body: e.body, at: s.fixed === undefined ? [0, 0, 0] : c.map(v => v * (1 - g.size)), out: [0, 0, 1], up: [0, 1, 0], size: g.size, grow: g.grow, mid: c, thing: inks('mouth', h.sheets) }) }
  }); return adorned(r, out)
})
// #endregion

// #region haired
// Long black hair comes out of a gap, falls over whatever is below it, and lies on the ground.
//   share   how much of the gap it fills, around its middle          long    how long it is, in meters. Without it, it reaches the ground and a little further. May be a lambda ({ dark }) => meters
//   wet     from 0, loose, to 1: it draws together to a few heavy strands             wide    how wide a strand is, in meters
// The way of one strand: over the lip, down along whatever stands below, as far outside as it has to be, and then over the ground. Whoever wants to know how far that is sends a ray from outside.
function falling(skins, a, O, S, { floor, scale, hangs, drift, turn, rng }) {
  const clear = .016 * scale, far = 2 * scale, reach = y => { if (hangs) return 0; const hit = struck(skins, add([a[0], y, a[2]], O, far), O.map(v => -v), far); return hit ? dot(sub(hit.at, a), O) + clear : 0 }, pts = [], down = a[1] - floor, m = 8; let e = reach(a[1] - .02 * scale), lip = 0
  if (!hangs) { for (const t of [.35, .7, 1]) { const hit = struck(skins, add([a[0], a[1] + .25 * scale, a[2]], O, e * t), [0, -1, 0], .30 * scale); if (hit && hit.at[1] - a[1] < .07 * scale) lip = Math.max(lip, hit.at[1] - a[1]) } pts.push(add(a, O, -.05 * scale), add(add(a, O, .55 * e), [0, lip + .6 * clear, 0])) } else pts.push(a)
  for (let k = 1; k <= m; k++) { const t = k / m, y = a[1] - down * t; if (k < m) e = Math.max(e, reach(y)); pts.push(add(add([a[0], Math.max(y, floor + .4 * clear), a[2]], O, e + (k === m ? .03 * scale : 0)), S, drift * soft(0, 1, t) + .006 * scale * Math.sin(5 * t + turn))) }
  const g = turn * .9, D = unit(add(O.map(v => v * Math.cos(g)), S, Math.sin(g))), s = rng(-1, 1); for (let k = 1; k <= 4; k++) pts.push(add(add(pts[pts.length - 1], D, .07 * scale), cross([0, 1, 0], D), .022 * s * k * scale)); return pts
}
const shortened = (pts, long) => { const out = [pts[0]]; let left = long; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(...sub(pts[i], pts[i - 1])); if (d >= left) { out.push(mid(pts[i - 1], pts[i], left / d)); break } left -= d; out.push(pts[i]) } return out.length > 2 ? out : [out[0], mid(out[0], out.at(-1)), out.at(-1)] }
export const haired = wrong('haired', 'Hair comes out of it. It reaches the ground.', { share: [.34, .04, 1, .02], wet: [.6, 0, 1, .05] }, { long: null, where: null, wide: null, fine: 0 }, (r, { share, long, where, wide, wet, fine, seed }, s, rng) => {
  const list = chosen(r, where, mainGap, 'haired', 'a gap out of which it can come'), floor = r.box.lo[1] + .002, scale = Math.max(...sizeOf(r)), skins = gathered(r.bodies.map(b => b.skins)), out = []
  list.forEach((e, k) => {
    const way = along(e.line, e.closed), L = way.long * (e.closed ? share ** 1.5 : share), c = middleOf(e), w = wide ?? hold(L / 5, .008 * scale, .075 * scale), n = Math.max(2, Math.round(1.55 * L / w)), hangs = e.out[1] < -.5, top = way.at(way.front)[0][1], drop = top - floor
    // Broad strands side by side, and a few single hairs that do not belong to any of them.
    const ways = Array.from({ length: n + 4 }, (_, i) => { const thin = i >= n, u = thin ? rng(-.56, .56) : (i + .5) / n - .5 + rng(-.05, .05) / n, [a, T] = way.at(way.front + L * u), flat = [a[0] - c[0], 0, a[2] - c[2]], O = e.closed || hangs && Math.hypot(...flat) > .1 * L ? unit(flat) : unit([e.out[0], 0, e.out[2] + 1e-6]), S = unit(cross([0, 1, 0], O)), side = dot(S, T) < 0 ? -1 : 1, own = add(a, O, (i % 2 ? .008 : 0) * scale); return { thin, S, l: rng(.80, 1.0) + (thin ? rng(-.2, .1) : 0), pts: falling(skins, own, O, S, { floor, scale, hangs, drift: -side * u * L * wet * .55 + rng(-.01, .01) * scale, turn: side * 2.4 * u + rng(-.4, .4), rng }) } })
    const far = typeof long === 'number' ? long : 1.10 * drop + .26 * scale, make = q => { const f = ways.map(({ thin, S, l, pts }, i) => lockForm(shortened(pts, Math.max(.03 * scale, q * far * l)), { wide: w * (thin ? .13 : 1), seed: seed * 97 + 9 * k + i, fine, side: S, tip: .04 })); return part('hair').emit(inkOf(joined('strands', f.map(q => q.body)), 'hair'), once).emit(inkOf(joined('lights', f.slice(0, n).map(q => q.lights)), 'paper'), once) }, here = { body: e.body, at: [0, 0, 0], out: [0, 0, 1], up: [0, 1, 0], size: 1, mid: way.at(way.front)[0] }
    if (s.fixed !== undefined && typeof long !== 'function') out.push({ ...here, thing: make(s.fixed) })
    else { const steps = Array.from({ length: 14 }, (_, q) => make((q + 1) / 14)); steps.forEach((thing, q) => out.push({ ...here, thing, grow: c => { const v = typeof long === 'function' ? hold(long(contextOf(c, s, k)) / far) * (s.fixed ?? 1) : s.ask(c); return Math.round(v * 14) === q + 1 ? 1 : 0 } })) }
  }); return adorned(r, out)
})
const inkOf = (form, kind) => { const { marks, tint, shade, tone } = LOOKS[kind]; return part(kind).shape(form).marks(marks).tint(tint).shade(shade).tone(tone) }
// #endregion

// #region handed
// A hand comes out of it and holds on to the edge. Of three or more, it stands: they come out from below it, lift it up, and spread their fingers on the ground.
//   many    how many             size    how long a hand is, in meters. Without it, as long as yours, if the thing is large enough             long    how high they lift it
export const handed = wrong('handed', 'A hand comes out of it. With three it can walk.', { many: [1, 1, 8, 1] }, { where: null, long: null, size: null, curl: .12, fine: 1 }, (r, { many, where, long, size, curl, seed }, s, rng) => {
  const usual = s => many < 3 && s.gap.length ? mainGap(s) : (f => f.length ? f : s.end.slice(0, 1))(s.end.filter(e => e.out[1] < -.7)), all = chosen(r, where, usual, 'handed', many < 3 ? 'a gap' : 'an end that touches the ground'), [W, H, D] = sizeOf(r), scale = Math.max(W, H, D), k = size ?? (scale > 2 ? .11 * scale : hold(.30 * scale, .035, .22)), low = r.box.lo[1], m = r.box.middle
  // Out of a gap: the wrist is in the dark, the fingers go over the edge and bend down. The first hand holds the middle, two hold on to both sides of it.
  if (all[0].kind === 'gap') {
    const added = Array.from({ length: many }, (_, i) => {
      const e = all[i % all.length], n = Math.ceil(many / all.length), j = Math.floor(i / all.length), way = along(e.line, e.closed), [p, T] = way.at(way.front + (j - (n - 1) / 2) * Math.min(2.1 * k, way.long / n) + (n < 2 ? .12 * Math.min(k, way.long) : 0)), c = middleOf(e), o = e.closed || Math.abs(e.out[1]) > .8 ? unit([p[0] - c[0] + 1e-5, 0, p[2] - c[2] + (e.closed ? 0 : 1e-3)]) : unit([e.out[0], 0, e.out[2]]), side = n < 2 ? (rng() < .5 ? 1 : -1) : j < n / 2 ? -1 : 1, t = new Tool(), wrist = add(add(p, o, -.50 * k), [0, .085 * k, 0]), room = hold((p[1] - low) / (.45 * k)); void T
      handInto(t, { at: wrist, out: unit(add(o, [0, .06, 0])), back: [0, 1, 0], side, size: k, curl: ({ joint, finger }) => finger === 4 ? .25 : room * [.30, .62, .42][Math.min(2, joint)] * (1 + .10 * Math.sin(finger * 2.3 + seed)), spread: .14, look: 'paper', ink: 'black', seed: seed + i }); const h = new Draft('arm'); h.sheets = t.sheets; const arm = Math.min(1, room * .7); h.pipe('paper', [add(add(wrist, o, -.42 * k), [0, -.62 * k * arm, 0]), add(add(wrist, o, -.30 * k), [0, -.24 * k * arm, 0]), add(add(wrist, o, -.10 * k), [0, -.02 * k, 0]), add(wrist, o, .04 * k)], [.17, .15, .125, .11].map(v => v * k), 10)
      const out = q => shift(o.map((v, c) => -(v * .9 + (c === 1 ? .35 : 0)) * k * (1 - soft(.05, .8, q)))), body = { skins: new Map(), places: [], frames: [], bends: [], grown: [{ at: [0, 0, 0], out: [0, 0, 1], up: [0, 1, 0], size: 1, mid: wrist, thing: inks('hand', h.sheets) }] }; return pushed(s.fixed === undefined ? { ...body, frames: [{ make: v => { const g = v > .03 ? 1 : 1e-3; return [g, 0, 0, 0, 0, g, 0, 0, 0, 0, g, 0, ...wrist.map(v => v * (1 - g)), 1] }, s }] } : body, out, s)
    }); return { ...r, bodies: [...r.bodies, ...added] }
  }
  const L = long ?? .30 * H + .05 * scale, feet = Array.from({ length: many }, (_, i) => { const a = 360 * (i + .5) / many; return i < all.length && all.length > 1 ? all[i].at : [m[0] + .30 * W * sin(a), low, m[2] + .30 * D * cos(a)] }), out = feet.map((p, i) => {
    const o = unit([p[0] - m[0] + 1e-4, 0, (p[2] - m[2]) * 1.4 + .02 * scale]), t = new Tool(), wrist = [p[0] + o[0] * .20 * k, low + .21 * k, p[2] + o[2] * .20 * k], from = [p[0], low + L * .9 + .3 * k, p[2]], side = o[0] > 0 ? 1 : -1, bow = rng(-.12, .12) * k; handInto(t, { at: wrist, out: unit(add(o, [0, -.42, 0])), back: [0, 1, 0], side: rng() < .5 ? side : -side, size: k, curl: ({ joint }) => curl * [1.2, -.6, -.2][Math.min(2, joint)], spread: .30, look: 'paper', ink: 'black', seed: seed + i })
    const h = new Draft('arm'); h.sheets = t.sheets; h.pipe('paper', [from, mid(from, wrist, .45), mid(from, wrist, .80), wrist, add(wrist, o, .05 * k)].map((q, j) => add(q, o, [0, .5, .35, 0, 0][j] * bow + [0, .10, .05, 0, 0][j] * k)), [.20, .185, .145, .125, .11].map(v => v * k), 11); const c = coming(s, .1); return { base: [p[0], low, p[2]], thing: inks('arm', h.sheets), grow: c.grow, size: c.size }
  }), lifted = r.bodies.map(b => pushed(b, q => shift([0, L * soft(.05, 1, q), 0]), s)), arms = out.map(({ base, thing, grow, size }) => ({ skins: new Map(), places: [], frames: [], bends: [], grown: [{ at: base.map(v => v * (1 - size)), out: [0, 0, 1], up: [0, 1, 0], size, thing, mid: base, lives: !!grow }], ...grow && { frames: [{ make: g => { g = Math.max(1e-3, g); return [g, 0, 0, 0, 0, g, 0, 0, 0, 0, g, 0, ...base.map(v => v * (1 - g)), 1] }, s: { ask: grow } }] } }))
  return { ...r, bodies: [...lifted, ...arms], box: { ...r.box, size: [W, H + L, D] } }
})
// #endregion
