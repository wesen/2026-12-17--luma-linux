// What one sees and hears from a walk, second by second. Somebody without a body goes along it, stops once in every second, and looks ahead.
// The rays are those of the true light (trace.js). So everything that is drawn stands in the way: the land, a tree, a house.
import { reader, kindOf, stateOf, fail, clamp, nearest, compile, walk as visit } from './core.js'
import { hit } from './ground.js'
import { lists, first } from './trace.js'
import { partAndPlace } from './judge.js'
import { withGrowth } from './biotope.js'

const DEGREE = Math.PI / 180
export const EYE = 1.6, REACH = 60          // how high the eyes are, and how far we count, in meters
const ANGLE = 90, SMALL = .035              // a quarter of a circle ahead. What looks smaller than two degrees is not noticed
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = a => Math.hypot(a[0], a[1], a[2])

// ---------------------------------------------------------------- the scene, as somebody sees it who looks for things

// What does one get for a scene? { part, place }, a scene, or a place alone. Then only the land can stand in the way.
const given = (who, scene) => kindOf(scene) === 'place' ? { part: null, where: scene } : kindOf(scene) === 'scene' || scene?.part && scene.place ? partAndPlace(scene.part, scene.place) : scene?.place ? { part: null, where: scene.place } : fail('E505', `${who} takes a place, or { part, place }`, 'For example way.curves({ part: world, place: evening }).')

// #region things
// A thing is a part with a surface of its own, or a part of the kit. A part that only holds others is opened, and one looks at what is in it.
const isThing = node => !!(node.shape || node.part.maker) && node.name !== 'patch'
function thingsOf(tree, who) {
  const list = [], open = node => { if (node.alias === who || node.name === 'patch') return; if (isThing(node)) list.push(node); else for (const line of node.lines) line.kids.forEach(open) }
  open(tree); return list
}
// #endregion

const known = new WeakMap()          // a scene is taken apart once, however many questions are asked about it
function sightsOf({ part, where }) {
  const s = stateOf(where); let shelf = known.get(where); if (!shelf) known.set(where, shelf = new Map()); if (shelf.has(part)) return shelf.get(part)
  const land = s.base ?? s.ground ?? 0, floor = reader(land), who = s.walker ?? 'traveler', graph = part && compile(withGrowth(part, s, { without: ['cover', 'herb'] }), { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat }); let all = null
  const each = (node, see) => { if (node.alias === who) return; see(node); for (const line of node.lines) for (const kid of line.kids) each(kid, see) }
  const sights = {
    land, floor, graph,
    // The lists are made when somebody asks for a line of sight. Whoever goes along does not stand in his own way.
    get all() {
      if (all || !graph) return all; const L = lists({ each: see => each(graph.tree, see) }, { ground: s.ground, trail: null, wet: 0, tint: ['lawn', 'under', 'stone'], palette: 'Spore Reach', sun: [0, 45] }), at = new Int32Array(L.count.copies), owner = new Int32Array(L.count.copies).fill(-1); L.place.forEach((k, i) => { at[k] = i })
      const things = thingsOf(graph.tree, who).map((node, n) => { const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], mine = []; visit(node, q => { if (!q.shape || q.copy === undefined) return; owner[q.copy] = n; mine.push(q); const i = 6 * at[q.copy]; for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], L.around[i + k]); box[3 + k] = Math.max(box[3 + k], L.around[i + 3 + k]) } }); return mine.length ? lookOf(node.alias, box, mine, floor) : null })
      return all = { L, owner, things: things.map((q, n) => q && { ...q, n }).filter(Boolean) }
    },
    // How far can one see from here in this direction, at most so far? whom: the copy that ends the ray belongs to this thing.
    free(eye, d, reach) { if (!graph) return { far: hit(land, eye, d, { reach, step: .5, grow: .06, halvings: 4 })?.far ?? reach, whom: -1 }; const h = first(this.all.L, eye, d, { reach }); return h ? { far: h.far, whom: this.all.owner[h.copy] } : { far: reach, whom: -1 } },
  }
  shelf.set(part, sights); return sights
}
// What one can look at: for a small thing three points above each other, for a large one a hundred of its corners. tall: how far it rises above the land, and wide: how wide it is, but not more than two meters.
function lookOf(name, [a, b, c, d, e, f], copies, floor) {
  const x = (a + d) / 2, z = (c + f) / 2, wide = Math.max(d - a, f - c); let points = [.9, .55, .2].map(k => [x, b + k * (e - b), z])
  if (wide > 4 || e - b > 6) {
    const many = copies.reduce((n, q) => n + q.shape.mesh().position.length / 3, 0), step = Math.max(1, Math.floor(many / 100)); let k = 0; points = []
    for (const q of copies) { const p = q.shape.mesh().position, m = q.matrix, n = p.length / 3; for (; k < n; k += step) { const [X, Y, Z] = [p[3 * k], p[3 * k + 1], p[3 * k + 2]]; points.push([m[0] * X + m[4] * Y + m[8] * Z + m[12], m[1] * X + m[5] * Y + m[9] * Z + m[13], m[2] * X + m[6] * Y + m[10] * Z + m[14]]) } k -= n }
  }
  return { name, points, middle: [x, (b + e) / 2, z], round: Math.hypot(wide, e - b), tall: Math.max(...points.map(p => p[1] - floor(p[0], p[2]))), wide: Math.min(2, wide) }
}
// Is this thing in sight from here? One of its points has to lie ahead, look large enough or be near enough, and nothing else may stand in between.
function sees(sights, thing, eye, heading, { angle, within = null }) {
  if (Math.hypot(thing.middle[0] - eye[0], thing.middle[2] - eye[2]) - thing.round > (within ?? thing.tall / SMALL + 10)) return false
  for (const p of thing.points) {
    const d = minus(p, eye), far = long(d); if (far < .6) return true
    if (within !== null ? far > within : Math.max(thing.tall, thing.wide * EYE / far) / far < SMALL) continue
    if (angle < 360 && Math.abs(Math.atan2(Math.sin(Math.atan2(d[0], d[2]) - heading), Math.cos(Math.atan2(d[0], d[2]) - heading))) > angle / 2 * DEGREE) continue
    const h = sights.free(eye, d.map(v => v / far), far); if (h.whom === thing.n || h.far > far - .4) return true
  }
  return false
}
// Where is one in this second, and which way does one look?
const eyesOf = (w, sights, t) => { const [x, z, turn] = w.at(t); return { eye: [x, (w.high(t) ?? sights.floor(x, z)) + EYE, z], heading: turn * DEGREE } }

// ---------------------------------------------------------------- the curves

// #region curves
// Go along the walk, stop once in every second, look ahead, and note four numbers.
//   open: how far one can see. The average over 24 directions ahead, each until something is in the way, but at most 60 meters.
//   light: from 0 to 1. Half of it is how much of the sky is free above, and half is whether the sun gets here.
//   loud: from 0 to 1. 0 is nothing that one could hear, and every tenth more is about 1.6 times as loud.
//   news: how many kinds of things are in sight for the first time.
// first says for each kind of thing in which second one sees it first. angle: 90 is a quarter of a circle ahead, and 360 is all around.
// This is a generator, so that a page can go on with something else in between.
export function* measuring(w, scene, { every = 1, only = null, angle = ANGLE } = {}) {
  const { part, where } = given('.curves()', scene), s = stateOf(where), sights = sightsOf({ part, where }), wants = k => !only || only.includes(k), n = Math.max(2, Math.floor(w.seconds / every) + 1), names = ['open', 'light', 'loud', 'news'].filter(wants)
  const out = { seconds: w.seconds, every, ...Object.fromEntries(names.map(k => [k, []])), first: {} }, rays = Math.max(24, Math.round(angle / 15)), heard = wants('loud') ? soundsOf(sights, s) : null
  for (let i = 0; i < n; i++) {
    const t = i * every, { eye, heading } = eyesOf(w, sights, t), free = (d, reach) => sights.free(eye, d, reach).far
    if (wants('open')) { let sum = 0; for (let q = 0; q < rays; q++) { const a = heading + ((q + .5) / rays - .5) * angle * DEGREE; sum += free([Math.sin(a), 0, Math.cos(a)], REACH) } out.open.push(sum / rays) }
    if (wants('light')) out.light.push(brightness(free, s, i / (n - 1)))
    if (heard) out.loud.push(heard(eye))
    if (wants('news') && sights.graph) { const now = new Set(); for (const q of sights.all.things) if (!(q.name in out.first) && !now.has(q.name) && sees(sights, q, eye, heading, { angle })) now.add(q.name); for (const k of now) out.first[k] = t; out.news.push(now.size) }
    yield i / n
  }
  return out
}
// #endregion
const finish = run => { for (;;) { const { done, value } = run.next(); if (done) return value } }
export const curvesOf = (...how) => finish(measuring(...how))

const SKY = [[15, 8], [40, 8], [70, 4]]          // so many directions at so many degrees above the horizon
function brightness(free, s, walked) {
  let sky = 0, all = 0; for (const [tilt, many] of SKY) for (let q = 0; q < many; q++) { const a = (q + .5) / many * 2 * Math.PI, b = tilt * DEGREE, weight = Math.cos(b) / many; all += weight; if (free([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], 40) >= 40) sky += weight }
  const [turn, high, power = 1] = typeof s.sun === 'function' ? s.sun({ walked, t: 0, p: {} }) : s.sun, a = turn * DEGREE, b = high * DEGREE, sun = free([Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], 90) >= 90 ? 1 : 0
  return clamp(.5 * sky / all + .5 * sun * Math.min(1, power))
}
// Everything with a voice that sounds by itself, and what one hears everywhere. Twice as near is twice as loud.
function soundsOf(sights, s) {
  const voices = [], around = (s.voices ?? []).map(v => stateOf(v).far * .6 / 14)
  if (sights.graph) visit(sights.graph.tree, node => { const m = node.matrix; for (const [word, v] of Object.entries(node.part.voices ?? {})) if (word === 'always' || word === 'now and then') { const sound = typeof v.sound === 'function' ? v.sound(node.context) : v.sound; voices.push({ at: [m[12], m[13] + .3, m[14]], far: stateOf(sound).far, share: v.every ? .3 : 1 }) } })
  return eye => { let sum = 0; for (const v of voices) sum += v.share * (v.far / Math.max(1, long(minus(v.at, eye)))) ** 2; for (const q of around) sum += q * q; const r = Math.sqrt(sum); return r < 1 ? 0 : clamp(Math.log10(r) / 2) }
}

// ---------------------------------------------------------------- is this in sight?

// #region sight
// One answer for every second of the walk: 1, or 0 if something stands in between. what is a point, [x, y, z], or the name of a thing in the scene. scene can also be a land, and then only the land can hide the point.
export function inSight(w, scene, what, { within = null, angle = null } = {}) {
  const bare = ['field', 'number', 'terrain', 'ground', 'function'].includes(kindOf(scene)), land = bare ? scene : null, sights = bare ? { floor: reader(scene), free: (eye, d, reach) => ({ far: hit(land, eye, d, { reach, step: .5, grow: .02, halvings: 4 })?.far ?? reach }) } : sightsOf(given('.sees()', scene)), times = Array.from({ length: Math.floor(w.seconds) + 1 }, (_, t) => t)
  if (Array.isArray(what)) return times.map(t => { const { eye } = eyesOf(w, sights, t), d = minus(what, eye), far = long(d); return far < 2 || within !== null && far > within ? +(far < 2) : +(sights.free(eye, d.map(v => v / far), far - 1).far >= far - 1.001) })
  if (typeof what !== 'string' || bare || !sights.graph) fail('E505', `.sees() cannot look for ${typeof what === 'string' ? `'${what}' in a land` : `a ${kindOf(what)}`}`, "For a point, way.sees(land, [x, y, z]). For a thing, way.sees({ part, place }, 'lamp').")
  const list = sights.all.things.filter(q => q.name === what); if (!list.length) { const names = [...new Set(sights.all.things.map(q => q.name))]; const near = nearest(what, names); fail('E506', `nothing in this scene is called '${what}'`, near ? `Did you mean '${near}'?` : names.length ? `One can see ${names.slice(0, 12).join(', ')}.` : 'There is nothing in it.') }
  return times.map(t => { const { eye, heading } = eyesOf(w, sights, t); return +list.some(q => sees(sights, q, eye, heading, { angle: angle ?? (within === null ? 360 : 150), within })) })
}
// #endregion

// ---------------------------------------------------------------- for the strip under the picture of a walk (strips.js)

// Where somebody went on foot, by the name of the scene: a list of { t, second, x, y, z }, twice in every second. The page hears 'visited' when the large view closes. All of it stays in the memory of this page.
export const visits = new Map()
// Where did somebody stand still? At least four seconds in which the walk goes on by less than one.
export const stopsOf = list => { const out = []; let from = 0; for (let i = 1; i <= list.length; i++) if (i === list.length || list[i].second - list[from].second > 1) { const long = list[i - 1].t - list[from].t; if (long >= 4) out.push({ second: list[from].second, at: list[from].t, long }); from = i } return out }
// What does one pass, and when? Things of which there are only a few, and which stand near the way.
function passing(way, scene) {
  const { graph } = sightsOf(given('the strip', scene)), all = {}, spots = []; if (!graph) return spots; for (const q of thingsOf(graph.tree, stateOf(scene.place).walker)) (all[q.alias] ??= []).push(q.matrix)
  for (const [name, list] of Object.entries(all)) if (list.length <= 6) for (const m of list) { const p = [m[12], m[14]]; if (way.far(p) < 6) spots.push([name, Math.round(way.when(p))]) } return spots.sort((a, b) => a[1] - b[1])
}
// Everything that these rows need, as numbers. rest() lets the page breathe, and says no if nobody wants to know any more.
export async function stripOf(way, scene, rows, rest = async () => true) {
  const names = rows.map(r => r.split(':')), has = k => names.some(([n]) => n === k), only = [...has('open') || has('felt') ? ['open'] : [], ...has('light') ? ['light'] : [], ...has('first') ? ['news'] : []], out = { seconds: way.seconds, stretches: way.stretches, every: 1 }
  if (only.length) { const run = measuring(way, scene, { only }); let clock = performance.now(); for (;;) { const { done, value } = run.next(); if (done) { Object.assign(out, value); break } if (performance.now() - clock > 10) { if (!await rest()) return null; clock = performance.now() } } }
  if (has('sees')) { out.sees = {}; for (const [n, of] of names) if (n === 'sees') { out.sees[of] = way.sees(scene, of); if (!await rest()) return null } }
  if (has('passes')) out.passes = passing(way, scene)
  if (has('questions')) { const { story } = stateOf(scene.place ?? scene); out.questions = story?.when(way, scene) ?? [] }
  return out
}
// The numbers of a printed program are kept short: whole meters, and Infinity as null.
export const shut = d => ({ seconds: +d.seconds.toFixed(1), ...d.stretches.length && { stretches: d.stretches.map(q => [q.name, ...[q.from, q.to].map(v => +v.toFixed(1))]) }, ...d.passes && { passes: d.passes }, ...d.open && { open: d.open.map(v => Math.round(v)) }, ...d.light && { light: d.light.map(v => +v.toFixed(2)) }, ...d.first && Object.keys(d.first).length && { first: d.first }, ...d.sees && { sees: Object.fromEntries(Object.entries(d.sees).map(([k, l]) => [k, l.join('')])) }, ...d.questions && { questions: d.questions.map(q => [q.words, ...[q.from, q.to].map(v => v === Infinity ? null : Math.round(v))]) } })
export const unshut = (d, way) => ({ every: 1, ...d, seconds: way?.seconds ?? d.seconds, stretches: way?.stretches ?? (d.stretches ?? []).map(([name, from, to]) => ({ name, from, to })), ...d.sees && { sees: Object.fromEntries(Object.entries(d.sees).map(([k, l]) => [k, [...l].map(Number)])) }, ...d.questions && { questions: d.questions.map(([words, ...times]) => { const [from, to] = times.map(v => v ?? Infinity); return { words, from, to } }) } })
