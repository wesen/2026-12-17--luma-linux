// What the finds look like, and how they come into a world. finds.js says what they are, where they stand and what calls from there. Their scenes stand in oddities.js, traces.js and nooks.js.
import { part, asks, field, hills, random, points, aloft, clamp, mix, noise, stateOf, compile } from './core.js'
import { shape, Sheet } from './shapes.js'
import { all, vista } from './biotope.js'
import { cast } from './cast.js'
import { tiles } from './tiles.js'
import { place } from './stage.js'
import * as kit from './kit.js'
import { plants as P, cap } from './regions/shared.js'
import { TAU, cos, rad, rock, sin, soft, told } from './findkit.js'
import { oddities } from './oddities.js'
import { traces } from './traces.js'
import { nooks } from './nooks.js'
import { hideouts } from './hideouts.js'
import { dens } from './dens.js'
import { lairs } from './lairs.js'
import { guests } from './guests.js'
import { relics } from './relics.js'
import { lastcarrier } from './lastcarrier.js'

export const SCENES = { ...oddities, ...traces, ...nooks, ...hideouts, ...dens, ...lairs, ...guests, ...relics, lastcarrier }
export { mats, stub, hark } from './findkit.js'

// ---------------------------------------------------------------- what others ask for

export const still = (key, how = {}) => SCENES[key]?.still ? SCENES[key].still(told(how)) : part(key).emit(kit.cairn({ stones: 4, detail: 2 }))
export const floorOf = (key, how = {}) => SCENES[key]?.floor?.(told(how)) ?? null
export const moving = (key, how = {}) => SCENES[key]?.moves?.(told(how)) ?? null
export const lively = (key, how = {}) => SCENES[key]?.lives?.(told(how)) ?? null
// What one sees only from inside.
export const within = (key, how = {}) => SCENES[key]?.inside?.(told(how)) ?? null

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
    const own = SCENES[p.key] ?? {}, c_ = told({ seed: p.seed, trace: p.trace }), of = (what, usual) => typeof own[what] === 'function' ? own[what](c_) : own[what] ?? usual, { facts } = own, around = of('around', []), open = of('open', []), solid = of('solid', []), wide = of('wide', 1.2), [X, Z] = p.at, s = sin(p.turn), c = cos(p.turn), where = region(X, Z), from_ = p.front ? Math.atan2(p.front[0] - X, p.front[1] - Z) - rad(p.turn) : 0, windows = [from_, ...Math.cos(from_) < .94 ? [0] : [], ...[open].flat().map(rad)].map(a => [Math.sin(a), Math.cos(a)])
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
const TALL = new Set(['kite', 'boat', 'notches', 'hand', 'tower', 'swing', 'chimes', 'hollow', 'lastcarrier'])
const casts = new Map(), castOf = (p, how) => { const key = `${p.key} ${p.seed} ${p.at} ${p.region}`; if (!casts.has(key)) casts.set(key, part(p.title ?? p.key).shape(cast(still(p.key, how), { triangles: SCENES[p.key]?.most ?? BUDGET }))); return casts.get(key) }
export const BUDGET = 3400
// The land as a scene sees it: from its own middle, and turned as it is turned.
export const groundAt = ({ at: [X, Z], turn }, land) => { const s = sin(turn), c = cos(turn), y = land(X, Z); return (x, z) => land(X + x * c + z * s, Z + z * c - x * s) - y }
export const foundIn = asks('foundIn', { about: 'traveler', side: 24, whole: false, hour: null, breath: null }, (list, land, { about, side, whole, hour, breath }) => {
  const all = p => { const ground = groundAt(p, land), how = { seed: p.seed, ground, region: p.region, hour, at: p.at, turn: p.turn, trace: p.trace, land: about === null && !p.front ? null : land, ...breath && { breath } }; return { how, still: whole ? still(p.key, how) : castOf(p, how), floor: floorOf(p.key, how) } }, put = (g, p, thing, x = 0, y = 0, z = 0) => thing ? g.emit(thing, aloft([[p.at[0] - x, land(...p.at) - y, p.at[1] - z, p.turn]])) : g
  if (about === null) return list.reduce((g, p) => { const a = all(p); return [a.still, a.floor, moving(p.key, a.how), lively(p.key, a.how), within(p.key, a.how), sounds(p.key, a.how)].reduce((g, t) => put(g, p, t), g) }, part('finds'))
  const cells = new Map(); for (const p of list) { const k = `${Math.floor(p.at[0] / side)},${Math.floor(p.at[1] / side)}`; cells.set(k, [...cells.get(k) ?? [], p]) }
  const group = c => (cells.get(`${c.tile.i},${c.tile.j}`) ?? []).reduce((g, p) => { if (c.tile.zone > 2 && !TALL.has(p.key) || p.small && c.tile.zone > 1) return g; const a = all(p), { x, y, z } = c.at; g = put(g, p, a.still, x, y, z); if (c.tile.zone < 2) g = put(put(g, p, a.floor, x, y, z), p, moving(p.key, a.how), x, y, z); if (c.tile.zone < 1) g = put(put(put(g, p, lively(p.key, a.how), x, y, z), p, within(p.key, a.how), x, y, z), p, sounds(p.key, a.how), x, y, z); return g }, part('found'))
  return part('finds').emit(part('plot').emit(group), tiles({ side, near: 420, zones: [50, 90, 230], about }))
})
// #endregion

// #region findScene
// One find by itself, on a small piece of land in the colors of its region: a picture for the journal, and what one works with. view: the name of a view of the scene, or a camera.
const HOME = { landing: ['Opal Shallows', 'Night Bloom', 'sand'], fen: ['Reed Dusk', 'Lantern Marsh', 'moss'], forest: ['Old Dark', 'Night Bloom', 'litter'], terraces: ['Blush Steps', 'Night Bloom', 'basins'], throat: ['Violet Gorge', 'Night Bloom', 'stone'], hollow: ['Night Bloom', 'Night Bloom', 'mud'], whorl: ['Vermilion Basin', 'Night Bloom', 'shell'], yard: ['Pollen Noon', 'Lantern Marsh', 'plates'], moor: ['Silver Heath', 'Lantern Marsh', 'heath'], sands: ['Coral Sky', 'Ultraviolet Dune', 'sand'] }
export const findScene = asks('findScene', { view: 'portrait', hour: null, guest: null, bare: false, palette: null, region: null, seed: 1, whole: false, trace: null }, (key, { view, hour, guest, bare, palette, region, seed, whole, trace }) => {
  const s = SCENES[key] ?? {}, home = HOME[region ?? s.home ?? 'moor'], night = hour !== null && (hour < 6 || hour > 19.5), rolls = hills({ size: 13, height: .9, layers: 2, seed: 5 }).at, usual = (x, z) => rolls(x, z) * soft(3, 13, Math.hypot(x, z)) + .05 * soft(9, 30, Math.hypot(x, z)) * Math.hypot(x, z), high = s.land ?? usual, land = field(({ at }) => high(at.x, at.z))
  const shown = typeof s.views === 'function' ? s.views(told({ seed, trace, region: region ?? s.home })) : s.views, v = typeof view === 'string' ? shown?.[view] ?? { portrait: { from: [4, 1.7, 8], look: [0, 1.2, 0], lens: 42 }, close: { from: [1.6, 1.5, 3], look: [0, .7, 0], lens: 44 }, far: { from: [5, 2, 33], look: [0, 1.6, 0], lens: 22 } }[view] : view, p = { key, at: [0, 0], turn: 0, seed, trace, region: region ?? s.home ?? 'moor' }
  let all = part('scene').emit(foundIn([p], high, { about: null, whole, hour: s.hours ? hour : null }), aloft([[0, 0, 0]])); const g = guest === null ? v.guest ?? (view === 'close' ? null : s.guest ?? null) : [0, guest, 180]; if (g) all = all.emit(kit.traveler(), aloft([[g[0], high(g[0], g[1]) + (g[3] ?? 0), g[1], g[2]]]))
  if (s.beyond && !bare) all = all.emit(s.beyond(), aloft([[0, 0, 0]]))          // what one sees from there, in the world
  const [ex, ey, ez] = v.from, clear = [[ex, ez, ex, ez, 2], ...g ? [[ex, ez, g[0], g[1], .6]] : []], layers = bare ? [] : [...grownAround([p], high, { clear }), ...backdrop(key, high, [...clear, [ex, ez, .4 * ex, .4 * ez, 1.6]])]; for (const l of layers) for (let i = 0; i < l.off.length; i++) l.off[i] = Math.hypot(l.rows[10 * i] - ex, l.rows[10 * i + 2] - ez)          // for whoever draws it without a card
  let where = place(palette ?? home[night ? 1 : 0]).ground(land).from(ex, Math.max(ey, high(ex, ez) + .3), ez).look(...v.look).lens(v.lens).sun(...night ? [40, 30, .45] : s.sun ?? [-52, 38]).mist(s.mist ?? (night ? .8 : .9)).extent(16)
  if (layers.length) where = where.grow({ kind: 'grown', layers, count: name => layers.reduce((n, l) => n + (l.name === name ? l.rows.length / 10 : 0), 0) }); if (s.water !== undefined) where = where.water(s.water); if (s.wisps && !bare) where = where.wisps(wispsOf([p], high)); return [all, where]
})
// What stands behind it in such a picture: a few trees and rocks of the region, so that nobody sees it on a lawn.
function backdrop(key, high, clear) {
  const rng = random('backdrop ' + key), rows = (n, from, to, size, k = 1) => { const out = []; for (let i = 0; i < n; i++) { const a = rng(150, 390), r = Math.sqrt(rng(from * from, to * to)), x = r * sin(a), z = r * cos(a) - 2; if (z > 6 && Math.abs(x) < .6 * z + 2 || clear.some(inStrip(x, z))) continue; out.push(x, high(x, z) - .1, z, rng(TAU), 0, 0, rng(...size), i % k, rng(-1, 1), 0) } return out }, look = { top: 1, crown: 1, thick: .2, foot: .4, flat: [0, 0, .2] }
  const kinds = { moor: [[P.slab, 'rock', rows(9, 9, 30, [.5, 1.2])], [P.umbrellaLow, 'tree', rows(5, 14, 34, [.7, 1.1], 2)], [P.silver, 'bush', rows(420, 6.5, 26, [.7, 1.1], 2)]], landing: [[P.oatsLow, 'bush', rows(300, 6.5, 26, [.7, 1.1], 2)], [P.umbrella, 'tree', rows(4, 16, 34, [.8, 1.2], 2)], [P.mossrock, 'rock', rows(8, 8, 26, [.6, 1.6])]], sands: [[P.bottletree, 'tree', rows(6, 14, 36, [1, 1.9], 2)], [P.slab, 'rock', rows(6, 9, 30, [.4, 1.1])], [P.straw, 'cover', rows(160, 6.5, 22, [.8, 1.3], 2)]], yard: [[P.umbrella, 'tree', rows(7, 11, 32, [.7, 1.1], 2)], [P.slab, 'rock', rows(9, 8, 28, [.5, 1.2])], [P.bramble, 'bush', rows(16, 7, 24, [.8, 1.4], 2)], [P.oats, 'bush', rows(160, 6.5, 24, [.7, 1.1], 2)]],
    forest: [[P.greattree, 'giant', rows(9, 11, 40, [.8, 1.1], 2)], [P.fernpalm, 'tree', rows(12, 8, 28, [.8, 1.4], 2)], [P.thicket, 'bush', rows(16, 8, 26, [.8, 1.3], 2)], [P.fernlet, 'bush', rows(120, 6, 22, [.8, 1.3], 2)]], fen: [[P.stilttree, 'giant', rows(5, 14, 38, [.8, 1.1])], [P.reedbed, 'bush', rows(160, 7, 26, [.8, 1.3], 2)], [P.fernpalm, 'tree', rows(8, 9, 26, [.8, 1.2], 2)], [P.broadleafs, 'bush', rows(30, 6.5, 20, [.8, 1.2], 2)]], terraces: [[cap({ height: 5.4, wide: 4.4, seed: 1 }), 'tree', rows(9, 10, 34, [.6, 1.6])], [P.slab, 'rock', rows(6, 9, 28, [.5, 1.3])], [P.tubesBright, 'bush', rows(16, 7, 22, [.8, 1.3], 2)], [P.pale, 'herb', rows(120, 6.5, 20, [.8, 1.2], 2)]], throat: [[P.umbrella, 'tree', rows(8, 10, 32, [.7, 1.1], 2)], [P.crag, 'rock', rows(10, 9, 30, [.7, 1.6], 2)], [P.fernlet, 'bush', rows(100, 6.5, 22, [.8, 1.3], 2)]], whorl: [[P.umbrellaLow, 'tree', rows(8, 10, 32, [.7, 1.2], 2)], [P.crag, 'rock', rows(8, 9, 30, [.6, 1.3], 2)], [P.thicketLow, 'bush', rows(14, 7, 24, [.8, 1.2], 2)], [P.straw, 'cover', rows(200, 6.5, 22, [.8, 1.3], 2)]] }
  return (kinds[SCENES[key]?.home ?? 'moor'] ?? kinds.moor).map(([plant, size, list]) => { const forms = variantsOf(plant, FORMS[size]); return { name: `far ${stateOf(plant).name}`, size, forms, seeds: forms.map(() => 1), looks: forms.map(() => look), rows: Float32Array.from(list, (v, i) => i % 10 === 7 ? v % forms.length : v), off: new Float32Array(list.length / 10), solid: 0, solids: forms.map(() => 0), sway: .3, shadow: size !== 'cover', reach: REACH[size] } })
}
// #endregion
