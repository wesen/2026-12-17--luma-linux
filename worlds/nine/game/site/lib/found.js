// What the small places look like, and how they come into a world. finds.js says what they are, where they stand and what calls from there. Their scenes stand in lone.js, lone2.js, lone3.js and written9.js.
import { part, asks, random, aloft, clamp, mix, noise, stateOf, compile } from './core.js'
import { shape, Sheet } from './shapes.js'
import { box as boxOf } from './forge.js'
import { all, vista } from './biotope.js'
import { cast } from './cast.js'
import { tiles } from './tiles.js'
import { place } from './stage.js'
import * as kit from './kit.js'
import { TAU, cos, rad, sin, soft, told } from './findkit.js'
import { written } from './written9.js'
import { lone } from './lone.js'
import { lone2 } from './lone2.js'
import { deep } from './deep.js'
import { lone3 } from './lone3.js'
import { darkness } from './gloom.js'
import { ninetynine } from './ninetynine.js'

export const SCENES = { ...written, ...lone, ...lone2, ...lone3, ...deep }
export { mats, stub, hark } from './findkit.js'

// ---------------------------------------------------------------- what others ask for

export const still = (key, how = {}) => SCENES[key]?.still ? SCENES[key].still(told(how)) : part(key).emit(kit.cairn({ stones: 4, detail: 2 }))
export const floorOf = (key, how = {}) => SCENES[key]?.floor?.(told(how)) ?? null
export const moving = (key, how = {}) => SCENES[key]?.moves?.(told(how)) ?? null
export const lively = (key, how = {}) => SCENES[key]?.lives?.(told(how)) ?? null
// Marks, writing and small things, for whoever is nearer than fifty meters.
export const within = (key, how = {}) => { const s = SCENES[key]; return (s?.near ?? s?.inside)?.(told(how)) ?? null }

// What one hears of a find: heard is a list of [sound, { beat, every }, [x, y, z]], or a function that makes it. beat: a function of the time, and whenever it passes a whole number, the sound comes. every: now and then, so many seconds apart. Without both of them it sounds all the time.
const sounds = (key, how) => {
  const { heard } = SCENES[key] ?? {}; if (!heard) return null; const c = told(how)
  return (typeof heard === 'function' ? heard(c) : heard).reduce((g, [sound, { beat = null, every = null } = {}, at = [0, 1, 0]]) => { const p = part('sound').follow(at); return g.emit(beat ? p.state({ beats: 0 }).act(({ self, t, send }) => { const k = Math.floor(beat(t)); if (k !== self.beats) { self.beats = k; send('beat') } }).voice('beat', sound) : every ? p.voice(sound, { every }) : p.voice(sound), aloft([[0, 0, 0]])) }, part('heard'))
}

// #region grown
// The plants of a list of finds, as layers for .grow() (biotope.js says what a row holds). Equal plants of all finds are one layer, so a picture needs one order for them, wherever they stand.
// list: rows of placeFinds(). land: a function of (x, z). region: the number that the table of regions has for a point, for the colors.
// Where one comes from (front), it stays open: nothing there is higher than a knee, and at both sides of this window it grows thicker and higher. A scene may have more windows: open, in degrees, and wide: half of their width at the find, in meters.
// What is solid in a scene, [x, z, radius, top, base], becomes a layer that nobody sees: it pushes visitors aside, as trunks do. With a top, in meters, one can stand on it, and with a base, in meters above its middle, one can go through below it.
// Where one comes from is not always where a scene looks. Then there are two windows.
// solid, around, open and wide may be functions of what the scene is told, if they depend on the trace of a history.
// A layer of a scene is [plant, { from, to, apart, dense, size, turn, lean, many, as, reach }], or [plant, { stands: [[x, y, z, turn, size], …] }]. dense, size, turn and tilt may be lambdas of a spot { x, z, far, turn, luck, patch(meters) } in the measures of the scene.
const REACH = { giant: 400, tree: 170, rock: 200, bush: 60, hanging: 90, herb: 34, cover: 20 }, FORMS = { giant: 1, tree: 2, rock: 3, bush: 2, hanging: 2, herb: 2, cover: 2 }
const KIND = { umbrella: 'tree', fernpalm: 'tree', bottletree: 'tree', spire: 'tree', cap: 'tree', stilttree: 'giant', greattree: 'giant', crag: 'rock', mossrock: 'rock', stump: 'rock', oats: 'bush', reedbed: 'bush', broadleaf: 'bush', thicket: 'bush', bramble: 'bush', fernlet: 'bush', tubes: 'bush', climber: 'hanging', hangroot: 'hanging', tussock: 'cover', litter: 'cover', shingle: 'cover' }
const formsOf = new WeakMap(), variantsOf = (plant, most) => { const s = stateOf(plant); if (!formsOf.has(s)) formsOf.set(s, s.set.shape?.variants ? s.set.shape.variants.slice(0, most).map(v => plant.shape(v)) : [plant]); return formsOf.get(s) }
const KNEE = .45, sizes = new WeakMap(), sizeOf = plant => { const id = stateOf(plant); if (!sizes.has(id)) { let high = .1, wide = .1; compile(plant, { seed: 1 }).each(n => { if (!n.shape) return; const { position: P } = n.shape.mesh(), m = n.matrix; for (let i = 0; i < P.length; i += 3) { high = Math.max(high, m[1] * P[i] + m[5] * P[i + 1] + m[9] * P[i + 2] + m[13]); wide = Math.max(wide, Math.hypot(m[0] * P[i] + m[4] * P[i + 1] + m[8] * P[i + 2] + m[12], m[2] * P[i] + m[6] * P[i + 1] + m[10] * P[i + 2] + m[14])) } }); sizes.set(id, Math.min(KNEE / high, KNEE / wide)) } return sizes.get(id) }
const WALL = shape('solid', () => { const s = new Sheet(); for (const p of [[0, 0, 0], [.001, 0, 0], [0, .001, 0]]) s.vertex(p, 0, 0); s.index.push(0, 1, 2); return s })
// clear: strips that stay empty, [x, z, x, z, half width], for whoever takes a picture.
const inStrip = (x, z) => ([ax, az, bx, bz, r]) => { const u = bx - ax, w = bz - az, k = clamp(((x - ax) * u + (z - az) * w) / (u * u + w * w || 1)); return Math.hypot(x - ax - k * u, z - az - k * w) < r }
export const grownAround = (list, land, how) => all(aroundSlowly(list, land, how))
// The same in small steps, for a page that has to go on in between.
export function* aroundSlowly(list, land, { region = () => 0, seed = 1, clear = [] } = {}) {
  const layers = new Map(), walls = [], tops = [9]
  for (const p of list) {
    yield
    const own = SCENES[p.key] ?? {}, c_ = told({ seed: p.seed, trace: p.trace }), of = (what, usual) => typeof own[what] === 'function' ? own[what](c_) : own[what] ?? usual, { facts } = own, open = of('open', []), solid = of('solid', []), around = of('around', []), wide = of('wide', 1.2), [X, Z] = p.at, s = sin(p.turn), c = cos(p.turn), where = region(X, Z), from_ = p.front ? Math.atan2(p.front[0] - X, p.front[1] - Z) - rad(p.turn) : 0, windows = [from_, ...Math.cos(from_) < .94 ? [0] : [], ...[open].flat().map(rad)].map(a => [Math.sin(a), Math.cos(a)])
    for (const [x, z, r, top, base = null] of solid) { const wx = X + x * c + z * s, wz = Z + z * c - x * s, high = top ? +((top - (base ?? 0)) / r).toFixed(2) : 9; if (!tops.includes(high)) tops.push(high); walls.push(wx, base === null ? land(wx, wz) : land(X, Z) + base, wz, 0, 0, 0, r, tops.indexOf(high), 0, where) }
    around.forEach(([plant, { from = 0, to = 5, apart = 1, dense = 1, size = [.8, 1.2], turn = null, tilt = null, lean = .5, many = Infinity, as = null, reach = null, stands = null }], k) => {
      const id = stateOf(plant), kind = as ?? KIND[id.name] ?? 'herb'; if (!layers.has(id)) layers.set(id, { name: id.alias ?? id.name, size: kind, forms: variantsOf(plant, FORMS[kind]), rows: [], reach: reach ?? REACH[kind] }); const layer = layers.get(id)
      // Those that stand where the scene has put them, also high above the ground: [x, y, z, turn, size], y from the ground in the middle, or null: on the ground right there.
      if (stands) { const y0 = land(X, Z); stands.forEach(([x, y, z, a = 0, scale = 1], i) => { const wx = X + x * c + z * s, wz = Z + z * c - x * s; layer.rows.push(wx, y === null ? land(wx, wz) - .03 : y0 + y, wz, rad(a + p.turn), 0, 0, scale, i % layer.forms.length, .3 * Math.sin(2.4 * i), where) }); return }
      const rng = random(`wreath ${seed} ${p.key} ${p.seed} ${k}`), cells = Math.ceil(to / apart), shift = rng(90); let n = 0
      for (let j = -cells; j <= cells; j++) for (let i = -cells; i <= cells; i++) {
        const x = (i + rng(-.42, .42)) * apart, z = (j + rng(-.42, .42)) * apart, far = Math.hypot(x, z), [accept, spin, large, luck] = [rng(), rng(), rng(), rng()]; if (far > to || far < from || n >= many) continue
        // before: in a window. frames: beside it, or behind the middle of it.
        let before = false, frames = false; for (const [u, w] of windows) { const d = x * u + z * w, off = Math.abs(x * w - z * u); if (d > .3 && off < wide + .6 * d) before = true; else if (d > -.35 * far && far > .4 * to) frames = true }
        const spot = { x, z, far, turn: Math.atan2(x, z) / TAU * 360, luck, patch: (wide = 3, own = 0) => soft(.42, .6, noise((x + shift) / wide + 40, (z - shift) / wide + 7.7 * own + 40)), ...facts?.({ x, z }) }; if (!(accept < (typeof dense === 'function' ? dense(spot) : dense) * (frames && !before ? 1.35 : 1))) continue
        let scale = mix(...typeof size === 'function' ? size(spot) : size, large); if (before) { const most = sizeOf(plant); if (scale > most) { if (most < .3 * scale) continue; scale = most } } else if (frames) scale *= 1.2
        // From the measures of the scene to those of the world. It leans with the land, and wherever the scene wants it to lean.
        const wx = X + x * c + z * s, wz = Z + z * c - x * s, e = .4; if (clear.length && clear.some(inStrip(wx, wz))) continue; const gx = (land(wx + e, wz) - land(wx - e, wz)) / (2 * e) * lean, gz = (land(wx, wz + e) - land(wx, wz - e)) / (2 * e) * lean, l = Math.hypot(1, gx, gz), [tx, tz] = typeof tilt === 'function' ? tilt(spot) : tilt ?? [0, 0]
        const a = turn === null ? spin * TAU : rad((typeof turn === 'function' ? turn(spot) : turn) + 34 * (spin - .5) + p.turn); n++
        layer.rows.push(wx, land(wx, wz) - .02, wz, a, tx * c + tz * s - gx / l, tz * c - tx * s - gz / l, scale, Math.floor(spin * 997) % layer.forms.length, clamp(1.6 * (noise(wx / 5 + 9, wz / 5) - .5) + .6 * (large - .5), -1, 1), where)
      }
    })
  }
  const made = [...layers.values()].filter(l => l.rows.length).map(l => { const n = l.rows.length / 10, look = { top: 1, crown: .5, thick: 0, foot: .2, flat: [0, 0, .2] }; return { ...l, seeds: l.forms.map(() => 1), looks: l.forms.map(() => look), rows: Float32Array.from(l.rows), off: new Float32Array(n), solid: 0, solids: l.forms.map(() => 0), sway: stateOf(l.forms[0]).set.sway ?? 0, shadow: !['cover', 'herb'].includes(l.size), why: 'Grows around a find, because somebody or something has made it so.' } })
  if (walls.length) made.push({ name: 'solid', size: 'rock', forms: tops.map(() => part('solid').shape(WALL)), seeds: tops.map(() => 1), looks: tops.map(top => ({ top, crown: 0, thick: 1, foot: 1, flat: [0, 0, 1] })), rows: Float32Array.from(walls), off: new Float32Array(walls.length / 10), solid: 1, solids: tops.map(() => 1), sway: 0, shadow: false, reach: .01, why: 'Nobody can walk through it.' })
  return made
}
// #endregion

// #region groundsOf
// What the land and the plants of the world have to know. groundsOf(list): where level ground is needed: { x, z, r, soft, lift }, lift: so many meters higher than the land was, because somebody lies below it.
// A place can have more hills beside its middle (hills), and its level ground can lie higher or lower than the land did there (lift).
export const groundsOf = list => list.flatMap(({ key, at: [x, z], level, turn, soft, lift = 0 }) => { const { hill, hills = [] } = SCENES[key] ?? {}, s = sin(turn), c = cos(turn); return [...level ? [{ x, z, r: level, soft: soft ?? 4, lift }] : [], ...hill ? [{ x, z, turn, r: hill.r, soft: hill.soft, lift: hill.lift }] : [], ...hills.map(({ at: [a, b], ...h }) => ({ x: x + a * c + b * s, z: z + b * c - a * s, turn, ...h }))] })
// viewsOf(list, land): one composed view for each find, from nine meters in front of its room, so that nothing high grows between the two, as growing({ views }) takes them. From some of them one also has to see the shell.
export const viewsOf = (list, land, { wide = 60, back = 9 } = {}) => list.flatMap(({ key, at: [x, z], front: [a, b], room, turn }) => {
  const l = Math.hypot(a - x, b - z) || 1, d = room + back, views = [vista([x + (a - x) / l * d, z + (b - z) / l * d], [x, land(x, z) + .5, z], { wide })], { looks } = SCENES[key] ?? {}; if (!looks) return views
  const [u, , w] = looks.from, s = sin(turn), c = cos(turn), far = Math.hypot(x, z) || 1, k = 54 / far; return [...views, vista([x + u * c + w * s, z + w * c - u * s], [x * k, 22, z * k], { wide: looks.wide })]
})
// wispsOf(list, land): what is in the air above them, as place().wisps() takes it: smoke, specks, midges and glints, which one sees from much farther away than the thing itself.
export const wispsOf = (list, land) => list.flatMap(({ key, at: [X, Z], turn }) => { const s = sin(turn), c = cos(turn), y0 = land(X, Z); return (SCENES[key]?.wisps ?? []).map(w => { const [kind] = Object.keys(w), [x, y, z] = w[kind]; return { ...w, [kind]: [X + x * c + z * s, y0 + y, Z + z * c - x * s] } }) })
// decksOf(list, land): the floors above the ground on which one can walk, in the form that land.decks has (ways.js).
export const decksOf = (list, land) => list.flatMap(({ key, at: [X, Z], turn }) => { const s = sin(turn), c = cos(turn), y0 = land(X, Z), to = ([x, y, z]) => [X + x * c + z * s, y0 + y, Z + z * c - x * s]; return (SCENES[key]?.decks ?? []).map(d => d.name ? { ...d, on: 'wood' } : { from: to(d[0]), to: to(d[1]), wide: d[2], on: 'wood', how: 'boards' }) })
// #endregion

// #region foundIn
// A list of finds as one part of a world, each at its place and on the land. What stands still is one surface for each of them, with simpler forms for far away. What moves, and the ground, is made for whoever is nearer than 90 meters, and who lives there for whoever is nearer than 50. From farther away than 230 meters one sees only what is as high as a tree.
const TALL = new Set(['swing', 'answer', 'radio'])
const casts = new Map(), castOf = (p, how) => { const key = `${p.key} ${p.seed} ${p.at} ${p.region}`; if (!casts.has(key)) { const s = still(p.key, how); casts.set(key, stateOf(s).name === 'nothing' ? null : part(p.title ?? p.key).shape(cast(s, { triangles: SCENES[p.key]?.most ?? BUDGET }))) } return casts.get(key) }          // 'nothing' (evidence.js) has no surface, so it cannot be cast
export const BUDGET = 3400
// The land as a scene sees it: from its own middle, and turned as it is turned.
export const groundAt = ({ at: [X, Z], turn }, land) => { const s = sin(turn), c = cos(turn), y = land(X, Z); return (x, z) => land(X + x * c + z * s, Z + z * c - x * s) - y }
// Helpers make these surfaces, and they come into the picture as soon as they are there. For a picture that cannot wait, everything within so many meters is made at once.
export const madeNow = (list, land, [x, z], far = 45) => { for (const p of list) if (Math.hypot(p.at[0] - x, p.at[1] - z) < far) { const it = castOf(p, { seed: p.seed, ground: groundAt(p, land), region: p.region, base: land(...p.at), at: p.at, turn: p.turn, trace: p.trace, land, now: p.now ??= {} }); if (it) void stateOf(it).set.shape.levels } }
// dark: the shared state of light and quiet (dark.js), as a lambda. floorNo: the number of the floor. Every place has now, an object of its own in which somebody can leave word for it: whoever rings a bell (offersOf).
export const foundIn = asks('foundIn', { about: 'traveler', side: 24, whole: false, hour: null, breath: null, dark: null, floorNo: null }, (list, land, { about, side, whole, hour, breath, dark, floorNo }) => {
  const all = p => { const ground = groundAt(p, land), how = { seed: p.seed, ground, region: p.region, hour, dark, floorNo, now: p.now ??= {}, base: land(...p.at), at: p.at, turn: p.turn, trace: p.trace, land: about === null && !p.front ? null : land, ...breath && { breath } }; return { how, still: whole ? still(p.key, how) : castOf(p, how), floor: floorOf(p.key, how) } }, put = (g, p, thing, x = 0, y = 0, z = 0) => thing ? g.emit(thing, aloft([[p.at[0] - x, land(...p.at) - y, p.at[1] - z, p.turn]])) : g
  if (about === null) return list.reduce((g, p) => { const a = all(p); return [a.still, a.floor, moving(p.key, a.how), lively(p.key, a.how), within(p.key, a.how), sounds(p.key, a.how)].reduce((g, t) => put(g, p, t), g) }, part('finds'))
  const cells = new Map(); for (const p of list) { const k = `${Math.floor(p.at[0] / side)},${Math.floor(p.at[1] / side)}`; cells.set(k, [...cells.get(k) ?? [], p]) }
  const group = c => (cells.get(`${c.tile.i},${c.tile.j}`) ?? []).reduce((g, p) => { if (c.tile.zone > 2 && !TALL.has(p.key) || p.small && c.tile.zone > 1) return g; const a = all(p), { x, y, z } = c.at; g = put(g, p, a.still, x, y, z); if (c.tile.zone < 2) g = put(put(g, p, a.floor, x, y, z), p, moving(p.key, a.how), x, y, z); if (c.tile.zone < 1) g = put(put(put(g, p, lively(p.key, a.how), x, y, z), p, within(p.key, a.how), x, y, z), p, sounds(p.key, a.how), x, y, z); return g }, part('found'))
  return part('finds').emit(part('plot').emit(group), tiles({ side, near: 420, zones: [50, 90, 230], about }))
})
// #endregion

// #region offersOf
// What can somebody do who stands at [x, y, z]? The nearest thing, not farther away than an arm: { key, words, act }, or null.
export function offersOf(world, [x, y, z], reach = 1.7) {
  let best = null, least = reach; for (const p of [...world.finds ?? [], ...world.hideouts ?? [], ...world.relics ?? []]) { const { acts } = SCENES[p.key] ?? {}; if (!acts || Math.hypot(p.at[0] - x, p.at[1] - z) > (p.room ?? 3) + 2) continue; const s = sin(p.turn), c = cos(p.turn), y0 = world.tables.height.at(...p.at); for (const a of acts) { const d = Math.hypot(p.at[0] + a.at[0] * c + a.at[2] * s - x, p.at[1] + a.at[2] * c - a.at[0] * s - z), up = y0 + a.at[1] - y; if (d < least && up > -.6 && up < 2.4 && !(a.when && !a.when(p.now ??= {}, world.now?.gifts))) { least = d; best = { key: `${p.key} ${a.words}`, words: a.words, act: () => a.does(p.now ??= {}, p, world) } } } } return best
}
// #endregion

// #region placeView
// The views of a small place, as cameras in the world: placeView(world, 'town', 'close') gives { from, look, lens, at }, or null if this floor has no such place. A place lies somewhere else as soon as the land or a way changes, so whoever wants a picture asks by its key.
export function placeView(world, key, view = 'portrait') {
  const p = [...world.finds, ...world.hideouts].find(q => q.key === key), v = SCENES[key]?.views?.[view]; if (!p || !v) return null
  const s = sin(p.turn), c = cos(p.turn), y = world.tables.height.at(...p.at), to = ([a, b, d]) => [p.at[0] + a * c + d * s, y + b, p.at[1] + d * c - a * s]; return { from: to(v.from), look: to(v.look), lens: v.lens, at: p.at }
}
// #endregion

// #region findScene
// One place by itself, on a quay in front of a wall. view: the name of a view of the scene, or a camera. lamp: the visitor shines on it. show(...findScene('cups', { view: 'close', lamp: true }))
export const findScene = asks('findScene', { view: 'portrait', hour: 2, lamp: false, guest: null, region: null, seed: 1, whole: false, trace: null, floorNo: 40, dark: null, reach: 26, back: 9 }, (key, { view, hour, lamp, guest, region, seed, whole, trace, floorNo, dark, reach, back }) => {
  const s = SCENES[key] ?? {}, shown = typeof s.views === 'function' ? s.views(told({ seed, trace, region: region ?? s.home })) : s.views, v = typeof view === 'string' ? shown?.[view] ?? { portrait: { from: [2.4, 1.6, 5], look: [0, 1.1, -.4], lens: 48 }, close: { from: [.8, 1.6, 2.2], look: [0, 1, -.4], lens: 50 }, far: { from: [5, 2, 24], look: [0, 1.6, 0], lens: 26 } }[view] : view, p = { key, at: [0, 0], turn: 0, seed, trace, region: region ?? s.home ?? 'landing' }
  const now = dark ?? darkness(), [x, y, z] = v.from, d = v.look.map((q, i) => q - v.from[i]), l = Math.hypot(...d) || 1, side = [-d[2] / Math.hypot(d[0], d[2]), d[0] / Math.hypot(d[0], d[2])]; if (!dark) { Object.assign(now.lamp, { on: lamp, at: [x + .3 * side[0] + .2 * d[0] / l, y - .42, z + .3 * side[1] + .2 * d[2] / l], to: [d[0] / l, d[1] / l + .05, d[2] / l], reach }); now.calm = lamp ? 0 : 1 }
  const block = (name, w, h, dd, x, y, z, marks) => part(name).marks(marks).tint('stone').shade('slate').shape(boxOf({ width: w, height: h, depth: dd, edge: .05 })).follow([x, y, z])
  let all = part('scene').emit(block('quay', 60, 6, 60, 0, -6, 8, 'floor'), aloft([[0, 0, 0]])).emit(block('wall', 60, 44, 6, 0, 0, -back - 3, 'wall'), aloft([[0, 0, 0]])).emit(foundIn([p], () => 0, { about: null, whole, hour: () => hour, dark: () => now, floorNo }), aloft([[0, 0, 0]])); if (guest) all = all.emit(kit.traveler(), aloft([[guest[0], 0, guest[1], guest[2] ?? 180]])); if (s.beyond) all = all.emit(s.beyond(), aloft([[0, 0, 0]]))
  return [all, place('Ninety-Nine').gloom(ninetynine({ seed: 7, dark: () => now })).lamps('lamp').view({ from: v.from, look: v.look, lens: v.lens }).sun(-40, 48, 0).motes(0).extent(24).mist(1)]
})
// #endregion
