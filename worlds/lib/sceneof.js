// A picture of a world. Every line of a page says itself what can be seen of it: a map of heights is land, a map of words gives the land its soils, a list of things puts copies there, and so on.
// So nobody who writes a page has to think about drawing, and a line that somebody adds is seen at once. This file makes a part and a place out of a world, as show() takes them.
import { part, param, aloft, live, kindOf, stateOf, clamp, ease, fail } from './core.js'
import { place, Stage } from './stage.js'
import { chart } from './chart.js'
import { Table, World } from './systems.js'
import { STEP, grownOf } from './biotope.js'
import { layerOf, footOf, SOIL } from './rules.js'
import { alone } from './alone.js'

const FEW = 8          // so many things of one line may move and act. If there are more, they are cast, and the card draws them as rows
// The large island (island.js) is a world as well, and it draws itself. It is shown as one of its views, and it knows which one is worth showing.
export const isIsland = thing => kindOf(thing) === 'object' && (thing.kind === 'island view' || thing.kind === 'atlas' && typeof thing.view === 'function'), isPage = thing => kindOf(thing) === 'atlas' || thing instanceof World || isIsland(thing)

// #region values
// The lines of a world by what they are: its land, its soils, its things, its plants, its ways, and what is in its air.
function seenIn(world) {
  const lines = Object.values(world.lines), value = l => world.get(l.name), is = (l, kind) => l.kind === 'once' && value(l)?.kind === kind, has = n => world.lines[n] ? world.get(n) : null
  const height = has('height'); if (!(height instanceof Table) || height.words) fail('E714', 'a world can only be shown if one of its lines says how high the land is', ".map('height', ({ x, z, noise }) => …), in meters above the sea.")
  const things = lines.filter(l => l.kind === 'things' && l.how.what).map(l => ({ line: l, list: value(l) })).filter(q => q.list.length), single = q => q.list.length <= FEW && (q.line.how.best || Array.isArray(q.line.rule)), kind = has('kind')
  const pasts = lines.filter(l => is(l, 'past')).map(value), stands = q => !pasts.some(p => p.cleared.includes(q.line.name))          // what a history has left lies there like any other thing, and where somebody has gone for years there is a trail (past.js)
  return { height, kind: kind?.words ? kind : null, brook: has('brook'), wind: has('wind'), single: [...things.filter(q => single(q) && stands(q)), ...pasts.flatMap(p => p.left)], many: things.filter(q => !single(q) && stands(q)), grown: lines.filter(l => is(l, 'grown')).map(value), paths: [...lines.filter(l => is(l, 'path')).map(value), ...pasts.flatMap(p => p.paths)], airs: lines.filter(l => is(l, 'wisps')).map(value) }
}
// Which lines have to be worked out before this world can be seen? Nobody asks for the others.
const wanted = world => Object.values(world.lines).filter(l => ['height', 'kind', 'brook', 'wind'].includes(l.name) || l.kind === 'things' && l.how.what || l.kind === 'once').map(l => l.name)
// The params that have a smallest and a largest value, or a list to choose from, get a slider.
const slidersIn = world => Object.values(world.lines).filter(({ kind, how }) => kind === 'param' && (how.options || how.min !== null && how.max !== null)).map(({ name, how }) => { const p = param(name, { value: world.get(name), ...how.options ? { options: how.options } : { min: how.min, max: how.max, ...how.step && { step: how.step } } }); return typeof how.says === 'string' ? p.doc({ summary: how.says }) : p })
// #endregion

// #region trodden
// How trodden is the land at every corner of its grid, from 0 to 1?
function troddenBy(paths, H) {
  if (!paths.length) return null; const out = new Table(H.size, H.n), { n, cell, v } = out, half = H.size / 2
  for (const { lines, wide } of paths) for (const { points: P } of lines) for (let k = 1; k < P.length; k++) {
    const [a, b] = P[k - 1], [c, d] = P[k], dx = c - a, dz = d - b, long = dx * dx + dz * dz || 1e-9, r = wide + cell, i0 = Math.max(0, Math.floor((Math.min(a, c) - r + half) / cell)), i1 = Math.min(n - 1, Math.ceil((Math.max(a, c) + r + half) / cell)), j0 = Math.max(0, Math.floor((Math.min(b, d) - r + half) / cell)), j1 = Math.min(n - 1, Math.ceil((Math.max(b, d) + r + half) / cell))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * cell - half, z = j * cell - half, t = clamp(((x - a) * dx + (z - b) * dz) / long), far = Math.hypot(x - a - t * dx, z - b - t * dz), s = 1 - ease(wide * .45, wide, far); if (s > v[j * n + i]) v[j * n + i] = s }
  }
  return out
}
// #endregion

// #region moves
// Something that was not there a moment ago grows out of the ground, what is gone goes back into it, and what only looks to another side turns. All of it takes less than a second.
const swell = u => u >= 1 ? 1 : u <= 0 ? .001 : 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2, since = (from, long) => clamp((performance.now() - from) / long)
const growing = (thing, from) => part('comes').size(live(() => swell(since(from, 700)))).emit(thing), going = (thing, from) => part('goes').size(live(() => Math.max(.001, 1 - swell(since(from, 450))))).emit(thing)
const turning = (thing, from, a, b) => { const by = ((b - a) % 360 + 540) % 360 - 180; return { angle: () => a + by * ease(0, 1, since(from, 1200)), part: part('turns').turn(live(() => a + by * ease(0, 1, since(from, 1200)) - b)).emit(thing) } }
// was: whoever stood there in the old picture. Gives the same list for the new one, and whoever is just going.
function stood(single, H, was) {
  const now = performance.now(), calm = Stage.calm || !was, list = [], old = new Map((was ?? []).filter(q => !q.gone).map(q => [q.key, q]))
  for (const { line, list: all } of single) all.forEach((p, k) => {
    const key = `${line.name} ${k}`, what = [line.how.what].flat(), thing = what[k % what.length].as(line.name), at = [p.x, H.at(p.x, p.z), p.z], q = { key, line, p, at, turn: p.turn, angle: () => p.turn, part: thing }, o = old.get(key); old.delete(key)
    if (!calm && !o) q.part = growing(thing, now)
    else if (!calm && Math.hypot(o.p.x - p.x, o.p.z - p.z) > .05) { q.part = growing(thing, now + 160); list.push({ ...o, gone: now, part: going(o.part, now) }) }
    else if (!calm && Math.abs(o.turn - p.turn) > .5) Object.assign(q, turning(thing, now, o.angle(), p.turn)); else if (o && !calm) Object.assign(q, { part: o.part, angle: o.angle }); list.push(q)
  })
  if (!calm) { for (const o of old.values()) list.push({ ...o, gone: now, part: going(o.part, now) }); for (const o of was) if (o.gone && now - o.gone < 450) list.push(o) } return list
}
// #endregion

// #region sceneOf
// sceneOf(world, where): the world as a part in a place. where: a place with the light, the air and the camera. What the page says about land, water and plants is put into it.
// scenesOf is the same in small steps. was: the part that it gave for the world before this one. Then the new picture grows out of the old one.
const kept = new WeakMap()
export const worldOf = made => kept.get(made)?.world ?? null
const atOnce = steps => { for (;;) { const s = steps.next(); if (s.done) return s.value } }
export const sceneOf = (of, where = null, was = null) => atOnce(scenesOf(of, where, { was }))
// For a program that puts something of its own into the picture: const [wood, dusk] = sceneOf(world, place(…)). Its world is finished, so the params of the page get no sliders.
export const sceneIn = (of, where = null) => atOnce(scenesOf(of, where, { sliders: false }))
export function* scenesOf(of, where = null, { was = null, values = {}, sliders = true } = {}) {
  if (isIsland(of)) return yield* islandFrom(of, where, values)
  const chosen = kindOf(of) === 'atlas' ? Object.fromEntries(Object.entries(values).filter(([n]) => of.lines.some(l => l.name === n && l.kind === 'param'))) : null, world = chosen ? of.make(chosen) : of
  for (const _ of world.steps(...wanted(world))) yield; const before = was && kept.get(was), { height: H, kind, brook, wind, single, many, grown, paths, airs } = seenIn(world), trail = troddenBy(paths, H), list = stood(single, H, before?.list); yield
  // Under everything that stands there, and on the way, no grass grows.
  const feet = list.filter(q => !q.gone).map(({ line, p }) => [p.x, p.z, footOf(line, p)]), onTheWay = trail ? (x, z) => trail.at(x, z) > .35 : () => false
  const free = l => { const R = l.rows, out = []; for (let i = 0; i < R.length; i += STEP) if (!onTheWay(R[i], R[i + 2]) && !feet.some(([x, z, r]) => (R[i] - x) ** 2 + (R[i + 2] - z) ** 2 < r * r)) for (let k = 0; k < STEP; k++) out.push(R[i + k]); return { ...l, rows: Float32Array.from(out) } }
  const layers = many.map(q => layerOf(q.line, q.list, H)); for (const g of grown) { layers.push(...g.layers.map(free)); yield }
  // Each word of the map 'kind' has a soil. What grows there may have brought another one. The ground asks the rule of kind for every pixel (melt.js), so the border between a wood and the heath is sharp at any distance.
  const green = grown.find(g => g.soils) ?? BARE, card = !kind ? null : before?.card && before.world.lines.kind === world.lines.kind ? before.card : world.card('kind'), follow = card && card === before?.card; if (follow) { yield; card.follow(world) }
  const words = card?.words ?? kind?.words ?? [], soils = card ? { list: words.map(w => green.soils[Math.max(0, green.words.indexOf(w))]), ragged: .7 } : null, region = card, wet = brook ? { n: brook.n, cell: brook.cell, v: Float32Array.from(brook.v, (d, q) => H.v[q] < -.2 ? 0 : clamp(1 - d / 1.7)) } : null
  const land = chart({ height: H, ...trail && { trail }, ...wet && { wet }, ...region && { region } }), given = where ? stateOf(where) : {}; while (stateOf(land).chart.work(0)) yield
  let made = part(world.page.title.toLowerCase().replace(/\W+/g, '-') || 'world').params(...sliders ? slidersIn(world) : []); for (const { part: thing, at, turn } of list) made = made.emit(thing, aloft([[...at, turn]]))
  const air = [...airs.flatMap(a => a.list), ...grown.flatMap(g => g.airs ?? []), ...list.filter(q => !q.gone).flatMap(({ line, p, at }) => (line.how.air ?? []).map(w => put(w, p, at)))], own = ownIn(given), s = { ...stateOf(usual(world, H)), ...own }
  kept.set(made, { world, list, card }); return [made, place.from({ ...s, ground: land, base: null, grown: grownOf(layers), grows: null, soils, water: own.water ?? 0, soft: !!was, ...wind !== null && { windy: wind }, ...air.length && { wisps: [...s.wisps ?? [], ...stateOf(place().wisps(air)).wisps] } })]
}
const BARE = { words: Object.keys(SOIL), soils: Object.values(SOIL).map(ground => ({ ground })) }, nothing = () => EMPTY.state ??= stateOf(place()), EMPTY = {}, same = (a, b) => a === b || typeof a === 'object' && a && b && kindOf(a) === kindOf(b) && ['list', 'object'].includes(kindOf(a)) && JSON.stringify(a) === JSON.stringify(b)
// One region by itself (alone.js). What the place that comes along says counts more.
export const regionIn = (region, where = null) => { const [made, at] = alone(region), own = where ? ownIn(stateOf(where)) : {}; return [made, Object.keys(own).length ? place.from({ ...stateOf(at), ...own, ...own.palette && { palette: own.palette } }) : at] }
// What somebody has said about a place, without everything that is as usual.
const ownIn = given => Object.fromEntries(Object.entries(given).filter(([k, v]) => !same(v, nothing()[k])))
// The large island. The params of the pages that are laid over it get sliders, and a slider makes only what hangs on it. A place can come along as well: what it says about the light, the air or the camera counts more.
function* islandFrom(of, where, values) {
  let view = of.kind === 'island view' ? of : of.view(); const { world: first } = view, mine = Object.fromEntries(first.over.flatMap(p => p.lines).filter(l => l.kind === 'param').map(l => [l.name, first.lines.lines[l.name]])), chosen = Object.fromEntries(Object.entries(values).filter(([n, v]) => n in mine && first.get(n) !== v))
  if (Object.keys(chosen).length) view = view.on(first.change(chosen)); const { world } = view, own = where ? ownIn(stateOf(where)) : {}; yield* view.steps(); yield
  const [made, at] = view.scene(own.from), seen = { lines: mine, log: world.lines.log, made: world.lines.made, get: world.get, change: more => view.on(world.change(more)) }, shown = made.params(...slidersIn(seen)); kept.set(shown, { world: seen, list: [], card: null })
  return [shown, Object.keys(own).length ? place.from({ ...stateOf(at), ...own }) : at]
}
// A wisp of a thing, at the place where this thing stands.
const put = (w, p, [x0, y0, z0]) => { const kind = Object.keys(w).find(k => Array.isArray(w[k]) && w[k].length === 3), [x, y, z] = w[kind], a = p.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { ...w, [kind]: [x0 + x * c + z * s, y0 + y, z0 + z * c - x * s] } }
// The light and the camera for whoever says nothing about them: a late afternoon, seen from the south. The camera stands low, and only as much higher as it has to be to see the middle over whatever is in front of it.
const EYE = [32, 11.5, 57]
function highOf(H, s) {
  const far = Math.hypot(EYE[0], EYE[2]), aim = Math.max(1, H.at(0, 0)) + 2; let high = EYE[1] * s; for (let r = 11; r < 39; r++) for (const side of [-4, 0, 4]) { const x = (EYE[0] * r - EYE[2] * side) / far * s, z = (EYE[2] * r + EYE[0] * side) / far * s; high = Math.max(high, aim + (H.at(x, z) + 1.5 - aim) * far / r) }
  return Math.min(27 * s, high)
}
const usual = (world, H) => { const s = world.size / 80; return place('Vermilion Basin').sun(262, 18).mist(.12).lens(34).motes(0).strokes({ small: 9 }).extent(Math.max(30, 46 * s)).skyline(false, { hills: 0 }).view({ from: [EYE[0] * s, highOf(H, s), EYE[2] * s], look: [1.5 * s, 6.4 * s, 0], lens: 34 }) }
// #endregion
