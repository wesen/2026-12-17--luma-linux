// A region: what it wants from its place, how its land rises, what grows there, who lives there, and what one sees from afar.
// One description has two readers. The plan (layout.js) decides with the first half where it lies, how large it is and who is its neighbor. The large island (settled.js, atlas.js) takes the second half and makes a piece of land of it.
//   const glass = region('Drowned Office').wants({ coast: 1 }).rise(({ noise }) => 2 + noise(9)).paint('#7cc7d1')
//   show(island({ seed: 7, plan: layout().region(glass) }))
// The ten usual regions have been written by hand (regions/), and a region of somebody else becomes a record of the same kind. Only what somebody has said stands in it. Whatever else is needed follows from that, here or in the steps of the island. No drawing.
import { api, fail, hash, kindOf, nearest, stateOf } from './core.js'
import { bump, hold, lerp, luck, soft, wavy, TAU } from './earth.js'
import { NAMES, palettes, color } from './palettes.js'
import { groundOf } from './soils.js'
import { formsFor } from './biotope.js'
import { fieldLand } from './paddies.js'

const hint = (name, names) => { const near = nearest(String(name), names); return near ? `Did you mean '${near}'?` : `There are ${names.join(', ')}.` }

// ---------------------------------------------------------------- the ten usual ones, as the plan sees them

// #region regions
// What a district wants from its place, from -1 (none of it) to 1 (much of it). What is not named does not matter to it.
//   lee    the wind lets fall there what blows off the Heap                                    near   near the Heap
//   coast  much of its edge lies at the water                                                 high   on the high side of the valley
//   calm   the wind has no long way over open water to it                                     wet    low ground behind the Heap, where water gathers
export const FACTS = ['lee', 'coast', 'calm', 'near', 'high', 'wet']
// built: what is in it has been measured in meters, so it is as large on every night. If its place is smaller, a piece of it is cut off, and if it is larger, there is more slope around it.
// only: this region has been built into the land of number 1, and lies on no other island. likes: whom it wants beside it, and whom not. radius: its natural size in meters. room: how much of it has to be land, if that is another number.
// thick: from 0 (nothing in the way) to 1 (one sees thirty meters). tall: how high its land lies, about. wild: how torn its coast is. thirst: how much it needs the spring. foot: on the first night it lies at the foot of the Heap, and not in a slot of its own. gorge: it is a cut that is open to the sea.
// rise(u, v, d, s): about how high the land is there, u meters along the coast and v meters towards the sea, or d meters downwind and s meters across the wind. hides: how high the things are that end a view. paint: its colors on a map.
const steps = (y, high, edge) => { const k = y / high, i = Math.floor(k), f = k - i; return high * (i + (f < 1 - edge ? .12 * f : .12 * f + (1 - .12 * f) * soft(1 - edge, 1, f))) }          // a slope that has become a stair
export const REGIONS = {
  landing: { built: true, title: 'The Last Stop', radius: 36, thick: .15, tall: 2, wild: .3, wants: { calm: 1, coast: .7, high: -.6, near: -.3 }, likes: { fen: .5, sands: .2 }, thirst: -.1, hides: 0, paint: ['#868686', '#d8231a'], rise: (u, v) => lerp(.5, 2.4, soft(-25, -19, v)) },
  fen: { built: true, title: 'The Black Fields', radius: 70, thick: .1, tall: 0, wild: .3, wants: { lee: .2, wet: 1, high: -1, calm: .3 }, likes: { landing: .6, forest: .4, moor: -.2 }, thirst: 1.2, hides: 0, paint: ['#4f4f4f', '#c8c8c8'], rise: (u, v) => fieldLand(u, v, 1) },
  forest: { title: 'The Combed Wood', radius: 72, thick: 1, tall: 17, wild: .8, wants: { lee: 1, coast: -.3, near: .1 }, likes: { fen: .5, terraces: .4, hollow: .3 }, thirst: .2, hides: 30, paint: ['#222222', '#ffffff'], rise: (u, v) => 18 + .24 * v + 2.4 * wavy(u, v, 31, 12) },
  terraces: { built: true, title: 'The Village', radius: 58, thick: .5, tall: 20, wild: .2, wants: { near: .7, high: .6, lee: .5 }, likes: { throat: .5, forest: .4, sands: -.3 }, thirst: .8, hides: 5, paint: ['#636363', '#ffffff'], rise: (u, v) => steps(8 + .28 * Math.max(0, Math.hypot(u - 43, v + 53) - 24), 3, .06) },
  throat: { title: 'The Throat', only: 1, radius: 45, room: 52, thick: .35, tall: 31, wild: .4, gorge: true, wants: { coast: 1, high: 1, near: .5, calm: -.3 }, likes: { terraces: .5, hollow: .6 }, thirst: .5, hides: 0, paint: ['#5a5a5a', '#c8c8c8'],
    rise: (u, v) => 31 - 30 * soft(16, 8, Math.abs(u - 4 * wavy(v, 0, 21, 3))) },
  hollow: { built: true, title: 'The Red Gates', radius: 44, thick: .4, tall: 10, wild: .3, foot: true, wants: { high: .5, near: .4, coast: -.2 }, likes: { throat: 1, yard: .4, forest: .3, terraces: .3 }, thirst: 0, hides: 4, paint: ['#d8231a', '#ffffff'], rise: (u, v) => Math.max(3, 14.4 - .126 * Math.max(0, u - 4) - .55 * Math.max(0, v - 10)) },
  yard: { built: true, title: 'The School', radius: 58, thick: .3, tall: 12, wild: .3, wants: { lee: -.4, near: .5, high: .5 }, likes: { moor: .4, throat: .4, hollow: .4 }, thirst: -.2, hides: 6, paint: ['#676767', '#ffffff'], rise: (u, v) => Math.max(Math.abs(u + 2) - 34, Math.abs(v + 3) - 42) < 0 ? 12 : 8.2 + .17 * (v + 45) },
  moor: { built: true, title: 'The Thousand', radius: 62, thick: 0, tall: 14, wild: .3, wants: { lee: -1, high: .45, coast: .4, near: -.2 }, likes: { yard: .4, sands: .3, fen: -.2 }, thirst: -.3, hides: 0, paint: ['#8b8b8b', '#d8231a'], rise: (u, v) => 3.4 + .258 * Math.max(0, v + 43) },
  sands: { built: true, title: 'The Dry River', radius: 58, thick: .05, tall: 1, wild: .3, wants: { lee: -.9, high: -.7, coast: .3, near: -.3 }, likes: { landing: .3, moor: .3, fen: -.3, forest: -.2 }, thirst: -.5, hides: 0, paint: ['#c4c4c4', '#d8231a'], rise: (u, v) => .6 + 2.1 * soft(27, 36, Math.abs(u)) + .3 * wavy(u, v, 9, 9) },
}
export const NEW = { radius: 56, thick: .3, tall: 6, wild: .6, wants: {}, likes: {}, thirst: 0, hides: 2, paint: ['#868686', '#ffffff'], rise: () => 6 }          // a region of which nothing else has been said
// #endregion

// ---------------------------------------------------------------- what the land of a region can ask

// #region point
// What the lambda of .rise() is told about a point of the land. One of these is filled again and again, so nobody should keep it.
//   u, v        meters along the coast, and meters towards the sea, from the middle of the region. far: meters from its middle in any direction
//   wind        so many meters downwind of its middle, and across: so many meters to the side of the wind. Dunes lie across it
//   noise(9)    a smooth random number from 0 to 1 that changes within about nine meters. noise(9, 2) is another one
//   cell(9)     the land falls into pieces, about nine meters wide: { edge, far, slant, luck }. edge: meters to the border of the piece, far: meters to its middle, slant: the same in a direction of its own, so that it can lie askew, luck: a number from 0 to 1 that belongs to it
//   i           the how many-th region of its kind this is: 0, 1, 2 …
//   luck('hill')  a number from 0 to 1 that is the same everywhere in this region, and another one in the next region of its kind
const BLOWS = [.977, .212].map(v => v / Math.hypot(.977, .212))          // on the usual island, the wind blows there. Every other island turns its points, so that this holds as well (settled.js)
const word = text => { let h = 7; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 8 }
export const POINT = ['u', 'v', 'far', 'wind', 'across', 'noise', 'cell', 'i', 'luck']
class Point {
  u = 0; v = 0; x = 0; z = 0; #piece = { edge: 0, far: 0, slant: 0, luck: 0 }
  constructor(seed, i, [mx, mz]) { this.i = i; this.mx = mx; this.mz = mz; this.own = seed + 101 * i }
  get far() { return Math.sqrt(this.u * this.u + this.v * this.v) }
  get wind() { return this.x * BLOWS[0] + this.z * BLOWS[1] }
  get across() { return this.x * BLOWS[1] - this.z * BLOWS[0] }
  luck = name => luck(word(name), this.i, this.own)
  noise = (size = 8, which = 1) => .5 + .5 * wavy(this.x, this.z, size, this.own + 7 * which)
  cell = (size = 8, which = 1) => {
    const a = this.x / size, b = this.z / size, k = this.own + 53 * which, out = this.#piece, at = (i, j) => { P = i + .5 + .7 * (luck(i, j, k) - .5); Q = j + .5 + .7 * (luck(i, j, k + 1) - .5) }; let P = 0, Q = 0, I = Math.floor(a), J = Math.floor(b), p = 0, q = 0, m = 0, n = 0, d = 1e9
    for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { at(i, j); const e = (P - a) * (P - a) + (Q - b) * (Q - b); if (e < d) { d = e; p = P; q = Q; m = i; n = j } }
    // The border lies halfway between two middles.
    let edge = 1e9; for (let j = n - 2; j <= n + 2; j++) for (let i = m - 2; i <= m + 2; i++) { if (i === m && j === n) continue; at(i, j); const x = P - p, z = Q - q, e = (((p + P) / 2 - a) * x + ((q + Q) / 2 - b) * z) / Math.sqrt(x * x + z * z); if (e < edge) edge = e }
    const turn = TAU * luck(m, n, k + 3); out.edge = edge * size; out.far = Math.sqrt(d) * size; out.slant = ((a - p) * Math.sin(turn) + (b - q) * Math.cos(turn)) * size; out.luck = luck(m, n, k + 2); return out
  }
  // x and z count from its middle as well. So the land is the same, wherever a map puts the middle of all coordinates.
  put(u, v, x, z) { this.u = u; this.v = v; this.x = x - this.mx; this.z = z - this.mz; return this }
}
// #endregion
// The lambda is tried once, so that a wrong name is heard where somebody has written it. from: what it may ask for, as [name, value], and more says what it is told instead.
const tried = (lambda, who, known, words) => { const got = lambda(new Proxy(known, { get: (t, k) => k in t || typeof k === 'symbol' ? t[k] : fail('E651', `the lambda of ${who} asks for '${k}', and nobody knows that here`, String(k).length > 2 && nearest(String(k), words) ? `Did you mean '${nearest(String(k), words)}'?` : `It can ask for ${words.join(', ')}.`) })); if (typeof got !== 'number' && typeof got !== 'boolean' || Number.isNaN(got)) fail('E651', `the lambda of ${who} gives ${typeof got === 'number' ? 'no number' : `a ${kindOf(got)}`}`, 'It gives one number, for example ({ noise }) => 2 + 3 * noise(20).'); return lambda }

// ---------------------------------------------------------------- what follows from what has been said

// #region follows
const hex = c => `#${c.map(v => Math.round(255 * hold(v) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')}`, seen = (c, p) => color(c, p).map(v => hold(v) ** (1 / 2.2))
// Which palette suits this color? The one whose ground and whose hills come closest to it.
const suiting = ([a, b]) => { let best = null, least = Infinity; for (const [name, p] of Object.entries(palettes)) { if (name === 'Lantern Marsh' || name === 'Night Bloom') continue; const far = (c, names) => Math.min(...names.map(n => Math.hypot(...seen(c, p).map((v, i) => v - seen(n, p)[i])))), d = far(a, ['lawn', 'moss', 'turf', 'wood']) + .8 * far(a, ['cliff', 'range', 'ridge', 'bark']) + .5 * far(b, ['mint', 'foam', 'petal', 'far']); if (d < least) { least = d; best = name } } return best }
// Its colors on a map, from the soil and its light.
const mapped = ({ palette, ground }) => { const p = palettes[palette] ?? palettes['Spore Reach'], { soil } = groundOf(ground); return [hex(color(soil.tint, p)), hex(color(soil.light, p))] }
// The soil, if somebody has only said which color it has.
const soilOf = ([a, b]) => ({ soil: { kind: 'turf', tint: a, light: b, shade: { a, b: 'dark', t: .45 } } })
// How much is in the way of somebody who looks around there? Large ones count more than small ones, and those that stand close count more than those that stand far apart.
const FILLS = { giant: [.5, 12], tree: [.45, 5], rock: [.05, 6], bush: [.09, 1.8] }
const filled = layers => { let open = 1; for (const { size, apart, dense, share, patches, around } of layers) { const f = FILLS[size]; if (f) open *= 1 - f[0] * Math.min(1.4, (f[1] / apart) ** 1.3) * (typeof dense === 'number' ? hold(dense) : .45) * (patches ? .5 + .5 * share : 1) * (around ? .5 : 1) } return hold(1.15 * (1 - open)) }
// What grows there, before anybody knows where it lies. A lambda gets a place that lies at the middle of all coordinates.
const nowhere = { key: 'nowhere', i: 0, index: 0, middle: [0, 0], radius: 50, size: 1, out: [0, 1], along: [1, 0], place: (u, v) => [u, v], local: (x, z) => [x, z], luck: () => .5 }
const layersIn = grows => { if (!grows) return []; try { return stateOf(kindOf(grows) === 'biotope' ? grows : grows(nowhere))?.layers ?? [] } catch { return [] } }
const nameOf = p => { const s = stateOf(p); return s?.alias ?? s?.name ?? 'landmark' }
// #endregion

// ---------------------------------------------------------------- region()

// #region region
const number = (who, v, lo, hi, says) => typeof v === 'number' && v >= lo && v <= hi ? v : fail('E652', `.${who}(${typeof v === 'number' ? v : kindOf(v)}) is out of its range`, `It goes from ${lo} to ${hi}: ${says}.`), text = (who, v) => typeof v === 'string' && v.trim() ? v : fail('E652', `.${who}() takes a sentence or a name, not a ${kindOf(v)}`, `.${who}('…')`)
const plan = (s, more) => ({ plan: { ...s.plan, ...more } }), land = (s, more) => ({ land: { ...s.land, ...more } })
const PALETTES = Object.keys(palettes), lit = (who, v) => typeof v === 'string' ? v in palettes ? v : fail('E653', `.${who}() asks for the palette '${v}'`, hint(v, PALETTES)) : typeof v === 'function' ? v : kindOf(v) === 'object' ? (([base, own]) => ({ ...palettes[base], ...own }))((({ like = 'Spore Reach', ...own }) => { if (!(like in palettes)) fail('E653', `.${who}({ like: '${like}' }) names no palette`, hint(like, PALETTES)); for (const n in own) if (!NAMES.includes(n)) fail('E161', `a palette has no color '${n}'`, hint(n, NAMES)); return [like, Object.fromEntries(Object.entries(own).map(([n, c]) => [n, color(c, palettes[like])]))] })(v)) : fail('E653', `.${who}() takes the name of a palette, not a ${kindOf(v)}`, "Such as .light('Glass Tundra'), or .light({ like: 'Glass Tundra', lawn: '#cfe8d8' }).")
const inks = (a, b) => { for (const c of [a, b]) if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) fail('E653', `.paint() takes two colors such as '#7cc7d1', not ${typeof c === 'string' ? `'${c}'` : `a ${kindOf(c)}`}`, 'The first one is the ground, and the second one what catches the light.'); return [a, b] }
const spot = (who, p, n = 2) => Array.isArray(p) && p.length >= n && p.every(Number.isFinite) ? p : fail('E654', `.${who}() takes places as [u, v]${n > 2 ? ' with one more number' : ''}, not ${Array.isArray(p) ? `[${p}]` : `a ${kindOf(p)}`}`, 'u: meters along the edge, v: meters outwards, both from the middle of the region.')
const LIVES = { many: 3, high: 0, on: null, at: null }, LANDMARK = { key: null, title: null, at: [0, 0], high: null, near: null, room: null, turn: 0, says: null }, VIEW = { from: null, to: null, up: 4, lens: 58, wide: null, title: null, says: null, calm: null }
const options = (who, given, usual) => { if (kindOf(given) !== 'object') fail('E142', `.${who}() takes its options in braces`, `For example { ${Object.keys(usual)[0]}: … }.`); for (const k in given) if (!(k in usual)) fail('E141', `.${who}() has no option called '${k}'`, hint(k, Object.keys(usual))); return { ...usual, ...given } }

const making = api('region', {
  start: s => s,
  methods: {
    // The first half: what the plan wants to know.
    title: (s, title) => ({ title: text('title', title) }), says: (s, says) => land(s, { says: text('says', says) }),
    radius: (s, radius) => plan(s, { radius: number('radius', radius, 20, 90, 'meters from its middle to its edge') }),
    wants: (s, wants, because = null) => { if (typeof wants === 'function') tried(wants, '.wants()', Object.fromEntries(FACTS.map(k => [k, .5])), FACTS); else if (kindOf(wants) !== 'object') fail('E647', `.wants() takes a table or a lambda, not a ${kindOf(wants)}`, 'Such as .wants({ coast: 1, lee: -.5 }), or .wants(({ coast, lee }) => coast - lee).'); else for (const k in wants) if (!FACTS.includes(k)) fail('E647', `.wants() speaks of '${k}', and no place knows that`, hint(k, FACTS)); else number(`wants({ ${k}`, wants[k], -1, 1, 'none of it … much of it'); return plan(s, { wants, ...because && { because } }) },
    beside: (s, who, how = .5) => { const list = kindOf(who) === 'object' ? who : { [kindOf(who) === 'region' ? who.name : text('beside', who)]: how }; for (const k in list) number(`beside('${k}'`, list[k], -1, 1, 'far away from it … beside it'); return plan(s, { likes: { ...s.plan.likes, ...list } }) },
    thick: (s, thick) => plan(s, { thick: number('thick', thick, 0, 1, 'nothing in the way … one sees thirty meters') }), tall: (s, tall) => plan(s, { tall: number('tall', tall, -2, 60, 'meters above the black water') }),
    thirst: (s, thirst) => plan(s, { thirst: number('thirst', thirst, -2, 2, 'the water keeps away … the water comes here') }), wild: (s, wild) => plan(s, { wild: number('wild', wild, 0, 1.2, 'a straight edge … a torn one') }), hides: (s, hides) => plan(s, { hides: number('hides', hides, 0, 60, 'so many meters high is what ends a view') }),
    // The second half: its land.
    rise: (s, how) => { if (typeof how === 'number') { const y = how; return { ...land(s, { rise: () => y }), plan: { ...s.plan, tall: undefined } } } if (typeof how !== 'function') fail('E651', `.rise() takes a lambda or a number of meters, not a ${kindOf(how)}`, '.rise(({ v, noise }) => 4 + 2 * noise(20) - v / 20)'); const p = new Point(1, 0, [0, 0]); tried(how, '.rise()', Object.fromEntries(POINT.map(k => [k, p[k]])), POINT); return { ...land(s, { rise: how }), plan: { ...s.plan, tall: undefined } } },
    rock: (s, rock) => land(s, { rock: number('rock', rock, 0, 1, 'soft ground … walls where it is steep') }), shore: (s, shore) => land(s, { shore: number('shore', shore, 4, 40, 'meters from the water to where the level ground ends') }),
    ground: (s, ground) => { groundOf(ground); return land(s, { ground: typeof ground === 'string' ? { soil: ground } : ground }) }, paint: (s, a, b = a) => plan(s, { paint: inks(a, b) }),
    light: (s, day, night = null) => land(s, { palette: lit('light', day), ...night && { night: lit('light', night) } }), mist: (s, mist) => land(s, { mist: number('mist', mist, 0, 4, 'clear air … one sees a few trunks') }), air: (s, air) => land(s, { air }),
    // What grows there, who lives there, and what one sees from afar.
    grows: (s, grows) => { if (kindOf(grows) !== 'biotope' && typeof grows !== 'function') fail('E655', `.grows() takes a biotope, or a lambda that gives one, not a ${kindOf(grows)}`, "Such as .grows(biotope('Flats').bushes(kit.reed(), { apart: 2 }))."); return land(s, { grows }) },
    rhythm: (s, ...beat) => land(s, { rhythm: beat.flat().map(v => number('rhythm', v, 0, 1, 'open … thick')) }),
    lives: (s, who, ...more) => {
      if (kindOf(who) === 'part' || typeof who === 'function') { const how = options('lives', more[0] ?? {}, LIVES); number('lives({ many', how.many, 1, 24, 'one … a crowd'); how.on ??= (Array.isArray(how.high) ? how.high[0] : how.high) > 1 ? 'any' : 'land'; if (!['land', 'water', 'any'].includes(how.on)) fail('E655', `.lives() knows no ground called '${how.on}'`, "on: 'land', 'water' or 'any'."); how.at?.forEach(p => spot('lives', p)); return land(s, { living: [...s.land.living ?? [], { thing: who, ...how }] }) }
      const list = [who, ...more].flat(); for (const w of list) if (typeof w !== 'string') fail('E655', `.lives() takes a part or names, not a ${kindOf(w)}`, "Such as .lives(kit.medusa(), { many: 4, high: 6 }), or .lives('strider', 'glider')."); return land(s, { lives: [...s.land.lives ?? [], ...list] })
    },
    landmark: (s, thing, given = {}) => { if (given?.turn === 'heap' || given?.turn === 'stem') given = { ...given, turn: 'shell' }; if (kindOf(thing) !== 'part' && typeof thing !== 'function') fail('E655', `.landmark() takes a part, or a lambda that gives one, not a ${kindOf(thing)}`, "Such as .landmark(kit.needle({ height: 20 }), { at: [0, 4] })."); const how = options('landmark', given, LANDMARK); spot('landmark', how.at); if (typeof how.turn !== 'number' && how.turn !== 'shell') fail('E654', `.landmark() cannot turn ${typeof how.turn === 'string' ? `to '${how.turn}'` : `by a ${kindOf(how.turn)}`}`, "turn is a number of degrees, where 0 looks outwards, or 'stem': then it looks at the Stem."); return land(s, { marks: [...s.land.marks ?? [], { thing, ...how }] }) },
    stands: (s, thing, spots, more = {}) => { if (kindOf(thing) !== 'part') fail('E655', `.stands() takes a part, not a ${kindOf(thing)}`, '.stands(kit.greattree(), [[0, 12], [8, 20]])'); if (!Array.isArray(spots)) fail('E654', '.stands() takes a list of places', '[[0, 12], [8, 20, 90]]: u, v, and a turn in degrees.'); const { size = 'tree', thick = .5, name = nameOf(thing), ...rest } = more; return land(s, { stands: [...s.land.stands ?? [], [name, thing, size, thick, spots.map(([u, v, turn = 0, scale = 1]) => [spot('stands', [u, v]) && u, v, turn, scale]), rest]] }) },
    way: (s, ...points) => { const list = points.length === 1 && Array.isArray(points[0]?.[0]) ? points[0] : points; if (list.length < 2) fail('E654', '.way() needs at least two places', '.way([-40, 0], [0, 12], [38, -4]): from the side where one comes in to the other one.'); return land(s, { route: list.map(p => spot('way', p)) }) },
    view: (s, from, given = {}) => { const how = options('view', { ...given, from }, VIEW); spot('view', from); if (typeof how.to !== 'string' && how.to !== null) spot('view', how.to); return land(s, { views: [...s.land.views ?? [], how] }) },
    free: (s, ...spots) => land(s, { glades: [...s.land.glades ?? [], ...spots.map(p => spot('free', p, 3))] }),
  },
  gives: {
    name: s => s.name, key: s => s.name, like: s => s.like, plan: s => planned(s), record: s => recordOf(s),
    // How high is it there, before anybody knows where the region lies? For whoever tries one alone: glass.at(4, -12).
    at: s => { const f = recordOf(s).land?.({ seed: 1 }); return (u, v) => f ? f(u, v, u, v) : planned(s).rise(u, v, u, v) },
  },
  docs: {
    $: 'A district of a valley: what it wants from its place, how its ground rises, what grows there and what one sees from afar. A plan and the valley itself read the same description', title: "Its name on a map. region('Lily Bank') has the name 'lily' in all rules", says: 'One sentence about it, for whoever arrives',
    radius: 'How large it is: meters from its middle to its edge. A plan makes it a little larger or smaller', wants: 'What it wants from its place: .wants({ coast: 1, lee: -.5 }), or a lambda ({ coast, lee }) => number. There are lee, coast, calm, near, high and wet, each from 0 to 1', beside: "Whom it likes beside it, from -1 to 1: .beside('moor', .3)",
    thick: 'How much is in the way of a view, from 0 to 1. Without it, this follows from what grows', tall: 'How high it lies, about. Without it, this follows from .rise()', thirst: 'How much the water wants to come here', wild: 'How torn its edge is', hides: 'How high the things are that end a view',
    rise: 'How high its land is, in meters above the black water: a number, or a lambda ({ u, v, far, wind, across, noise, cell, i, luck }) => meters', rock: 'From 0, soft ground, to 1, steep walls', shore: 'How wide the strip of level ground at its water is, in meters', ground: "Its soil: .ground('sand'), or .ground({ soil: 'sand', patch: 'moss', share: .3, size: 8 })", paint: 'Two colors for the plan. As long as nothing else is said about its light and its ground, these follow from them',
    light: "Which palette it is printed with, and which one at night: .light('Glass Tundra', 'Night Bloom')", mist: 'How much mist lies there: 1 is a dense wood', air: 'What drifts in its air: .air({ spores: 1.4 })', grows: 'What grows there: a biotope, or a lambda (place) => biotope', rhythm: 'How thick and how open it is along the way: .rhythm(.9, .3) takes turns', lives: "Who lives there: .lives(kit.medusa(), { many: 4, high: 6 }), so many of them, so many meters above the ground. on: 'land', 'water' or 'any', at: chosen places [[u, v], …]. Or only names, for the lists beside the map: .lives('crows')",
    landmark: "What one sees from afar: .landmark(part, { at: [u, v], high: 14, near: 12, turn: 0, title, says }). turn: 0 looks outwards, 'heap' at the Heap", stands: 'Something at chosen places: .stands(part, [[u, v, turn], …], { size, room })', way: 'Its way, as places [u, v] from one side to the other. Without it, the way finds the cheapest line past its landmarks', view: "A composed view: .view([u, v], { to: 'horn', up: 6, lens: 55 })", free: 'Places where nothing grows: .free([u, v, radius])',
    name: 'The word by which rules know it', key: 'The same', like: 'Which usual region it has begun as', plan: 'What a plan reads', record: 'What the valley reads', at: 'How high is it at [u, v]?',
  },
})
// Everything that the plan reads, with the numbers that follow from the land.
const plans = new WeakMap()
function planned(s) {
  if (plans.has(s)) return plans.get(s); const { rise, grows, palette, ground } = s.land, old = s.like ? REGIONS[s.like] : NEW, own = Object.fromEntries(Object.entries(s.plan).filter(([, v]) => v !== undefined)), out = { name: s.name, ...old, ...own, title: s.title }
  const layers = layersIn(grows); if (layers.length && own.thick === undefined) out.thick = Math.round(100 * filled(layers)) / 100; if ((layers.length || own.thick !== undefined) && own.hides === undefined) out.hides = Math.round(10 * (3 * out.thick + 22 * soft(.7, 1, out.thick))) / 10
  if (rise) { const f = landOf(s)({ seed: 1 }), r = out.radius; out.rise = (u, v, d, a) => f(u, v, d * BLOWS[0] + a * BLOWS[1], d * BLOWS[1] - a * BLOWS[0]); if (own.tall === undefined) { let sum = 0; for (let k = 0; k < 60; k++) { const q = .85 * r * Math.sqrt((k + .5) / 60), t = 2.39996 * k, u = q * Math.sin(t), v = q * Math.cos(t); sum += Math.max(0, f(u, v, u, v)) } out.tall = Math.round(sum / 6) / 10 } }
  if (!own.thirst && s.plan.wants?.wet > 0) out.thirst = s.plan.wants.wet; if (!s.like && !own.paint && (ground || typeof palette === 'string')) out.paint = mapped({ palette: palette ?? suiting(NEW.paint), ground: ground ?? 'turf' })
  if (Object.keys(s.land).length || !(s.name in REGIONS)) out.record = recordOf(s); out.of = making.from(s); plans.set(s, out); return out
}
// The land of one region on one island, as a plan asks for it: u and v, and then meters downwind and across the wind, from the middle of the map (layout.js). It is the same land on which one walks later.
export function risen({ land }, { seed, i, at: [x, z], wind: [wx, wz] }) { if (!land) return null; const back = (d, a) => [d * BLOWS[0] + a * BLOWS[1], d * BLOWS[1] - a * BLOWS[0]], f = land({ seed, i, at: back(x * wx + z * wz, x * wz - z * wx) }); return (u, v, d, a) => f(u, v, ...back(d, a)) }
const gentle = y => ({ noise }) => y + (.5 + .1 * Math.abs(y)) * (2 * noise(24) - 1)          // the land of a region about which nothing has been said
// Its land as a function of the place, with random numbers of its own for every region of its kind.
const landOf = s => ({ seed = 1, i = 0, at = [0, 0] } = {}) => { const p = new Point(seed, i, at), { rise } = s.land; return (u, v, x, z) => +rise(p.put(u, v, x, z)) }
// The record that the steps of the island read. What somebody has not said is not in it.
const records = new WeakMap()
function recordOf(s) {
  if (records.has(s)) return records.get(s); const { rise, grows, marks, views, says, palette, ground, ...rest } = s.land, paint = s.plan.paint ?? (s.like ? null : NEW.paint), out = { key: s.name, like: s.like, ...s.like ? {} : { title: s.title, radius: NEW.radius, says: '', slot: null }, ...s.title && { title: s.title }, ...says && { says }, ...s.plan.radius && { radius: s.plan.radius }, ...rest }
  records.set(s, out); if (rise) out.land = landOf(s); else if (!s.like) out.land = landOf({ land: { rise: gentle(s.plan.tall ?? NEW.tall) } })
  if (palette) out.palette = palette; else if (paint && !(s.like && !s.plan.paint)) out.palette = tinted(paint); if (!s.like) out.night ??= 'Night Bloom'; const soil = ground ?? (kindOf(grows) === 'biotope' ? stateOf(grows).soil : null); if (soil) out.ground = soil; else if (paint && !palette && !s.like) out.ground = soilOf(paint)
  if (s.plan.paint) out.paint = s.plan.paint; else if (!s.like) out.paint = typeof palette === 'string' || ground ? mapped({ palette: palette ?? suiting(NEW.paint), ground: ground ?? 'turf' }) : NEW.paint
  if (grows) { out.grow = kindOf(grows) === 'biotope' ? () => grows : grows; if (!s.like) out.grows = [...new Set(layersIn(grows).filter(l => l.size !== 'cover').flatMap(l => l.who.map(nameOf)))].slice(0, 8) }
  // In the words of the small pages (pages.js): what kind of ground is it, for whoever looks for a home?
  if (!s.like) out.kind = (s.plan.thick ?? filled(layersIn(grows))) > .6 ? 'wood' : ground?.soil === 'sand' ? 'sand' : 'heath'
  if (marks) { out.marks = told => marks.map(m => markOf(m, told, marks)); out.wonders = out.marks({ i: 0, luck: () => .5 }) } if (views) out.views = views.map((v, k) => viewOf(v, k, s, out.wonders ?? []))
  return out
}
// A palette in which the ground has these two colors, and everything else suits them.
const tones = new Map(), tinted = ([a, b]) => { const key = a + b; if (tones.has(key)) return tones.get(key); const p = palettes[suiting([a, b])], A = color(a, p), B = color(b, p), D = color('dark', p), mix = (x, y, t) => x.map((v, i) => lerp(v, y[i], t)), own = { ...p, lawn: A, moss: mix(A, B, .22), turf: mix(A, D, .22), under: mix(A, D, .55), mint: mix(A, B, .7) }; tones.set(key, own); return own }
// How high a landmark is, and how much room it needs, if nobody has said it.
export const sizeOf = thing => formsFor(thing)[0]
// Whoever gives a lambda in place of a thing is told which one of its kind the region is (i), and gets numbers of its own: luck('height') from 0 to 1.
export const made = (thing, told) => typeof thing === 'function' && kindOf(thing) !== 'part' ? thing(told) : thing, luckOf = (key, seed) => name => hash(`${name} of ${key}, island ${seed}`) / 4294967296
function markOf({ thing, key, title, at, high, near, room, turn, says }, told, all) {
  const first = made(thing, told); if (kindOf(first) !== 'part') fail('E655', `the lambda of .landmark() gives a ${kindOf(first)}`, '({ i }) => kit.needle({ height: 12 + 4 * i })'); const name = key ?? nameOf(first), k = all.findIndex(m => m.thing === thing), many = all.slice(0, k).filter(m => (m.key ?? nameOf(made(m.thing, told))) === name).length, look = high === null || near === null || room === null ? sizeOf(first) : null, H = high ?? Math.round(10 * look.top) / 10
  return { key: many ? `${name} ${many + 1}` : name, title: title ?? `The ${name[0].toUpperCase()}${name.slice(1)}`, at, turn, high: H, near: near ?? Math.round(Math.max(7, .45 * H, look.crown + 4)), room: room ?? Math.round(10 * Math.min(9, Math.max(2, 1.15 * look.foot))) / 10, says: says ?? '', part: first }
}
const viewOf = ({ from, to, up, lens, wide, title, says, calm }, k, s, marks) => { const goal = typeof to === 'string' ? marks.find(m => m.key === to) ?? fail('E654', `.view() looks at '${to}', and this region has no landmark of this name`, marks.length ? hint(to, marks.map(m => m.key)) : 'Say .landmark(…) first.') : to === null ? marks[0] ?? null : null; return { key: `${s.name} ${k + 1}`, title: title ?? (goal ? goal.title : s.title), from, look: goal ? { wonder: goal.key, up } : { at: to ?? [0, 0], up }, lens, ...wide && { wide }, shape: says ?? '', frame: '', calm: calm ?? (([u, v]) => [(from[0] + u) / 2, (from[1] + v) / 2])(goal ? goal.at : to ?? [0, 0]) } }

// #region follows
// A way through a region that nobody has drawn: from here to there, past every landmark, on the side on which the straight line would pass it, and not nearer than somebody would stop to look at it.
// Something that is turned to the shell is passed on its other side, one and a half times as far away as it is high, so that there is a place where one sees both, one behind the other.
// Whoever goes on nearly where he has come in (an islet with two bridges side by side) walks once around it, or around the middle. All points are [u, v], r is the radius of the region.
// before: so many meters nearer, for whoever has the camera behind him (alone.js).
export function past(from, to, marks, r, before = 0) {
  const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz) || 1, stops = [], behind = w => Math.max(w.near + 2, 1.5 * w.high - before), share = (x, z) => hold(((x - from[0]) * dx + (z - from[1]) * dz) / (l * l), .15, .85)
  if (l < .8 * r) {
    const w = marks[0] ?? { at: [0, 0], near: .45 * r }, [u, v] = w.at, far = Math.min(w.faces ? behind(w) : 1.15 * w.near, .6 * r), a = Math.atan2(from[0] - u, from[1] - v), b = Math.atan2(to[0] - u, to[1] - v), turn = ((b - a) / TAU % 1 + 1.5) % 1 - .5 > 0 ? -1 : 1
    for (const t of [80, 140, 200, 260]) { const c = a + turn * t / 360 * TAU; stops.push([t / 360, u + far * Math.sin(c), v + far * Math.cos(c)]) }
  } else for (const w of marks) {
    const { at: [u, v], near } = w, a = w.turn / 360 * TAU, t = share(u, v), x = from[0] + t * dx, z = from[1] + t * dz, d = Math.hypot(x - u, z - v)
    if (w.faces) { const p = u - behind(w) * Math.sin(a), q = v - behind(w) * Math.cos(a), k = Math.min(1, .8 * r / Math.hypot(p, q)); stops.push([share(p * k, q * k), p * k, q * k]); continue }
    const [nx, nz] = d > .5 ? [(x - u) / d, (z - v) / d] : [-dz / l, dx / l], far = hold(d, 1.1 * near, 1.7 * near); stops.push([t, u + nx * far, v + nz * far])
  }
  if (!stops.length) stops.push([.5, (from[0] + to[0]) / 2 * .4, (from[1] + to[1]) / 2 * .4]); return [from, ...stops.sort((a, b) => a[0] - b[0]).map(([, u, v]) => [u, v]), to]
}
// Where does somebody live who has said how many of his kind there are (.lives)? At places by chance, away from each other and three meters away from every way. on: what has to be below them. The answer: [x, y, z, turn] for each.
export function spotsFor({ many, high, on, at }, { rng, radius, place, height, belongs, ways }) {
  const spots = [], up = () => Array.isArray(high) ? rng(...high) : high, put = (x, z) => spots.push([x, Math.max(0, height(x, z)) + up(), z, rng(360)]); if (at) { for (const [u, v] of at) put(...place(u, v)); return spots }
  for (let apart = 1.1 * radius / Math.sqrt(many), n = 0; spots.length < many && n < 60 * many; n++) {
    if (n % (12 * many) === 0) apart *= .75; const a = rng(TAU), q = .8 * radius * Math.sqrt(rng()), [x, z] = place(q * Math.sin(a), q * Math.cos(a)), y = height(x, z)
    if (belongs(x, z) && !(on === 'land' && y < .3) && !(on === 'water' && y > -.25) && !spots.some(p => Math.hypot(p[0] - x, p[2] - z) < apart) && !ways.some(p => Math.hypot(p[0] - x, p.at(-1) - z) < 3)) put(x, z)
  }
  return spots
}
// #endregion

const LISTS = ['paint', 'light', 'landmark', 'stands', 'way', 'view', 'rhythm', 'lives', 'free']
// region('Drowned Office') is a new one. All rules know it by the first word of its title, in small letters, or by a name of its own: region('Glass Flats', 'flats').
// region.from('moor') begins as one of the usual ones, or as another one: .from(glass, 'Blue Glass').
const wordOf = title => title.trim().toLowerCase().split(/[^\p{L}\p{N}]+/u).find(w => w && w !== 'the') ?? 'region'
const named = (title, name) => { const own = name ?? wordOf(title); if (!/^[\p{L}][\p{L}\p{N} _-]*$/u.test(own) || own === 'sea' || own === 'whorl') fail('E650', `a region cannot have the name '${own}'`, 'It is one small word, such as glass. sea and whorl are taken.'); return own }
export const region = Object.assign((title, name = null) => { if (typeof title !== 'string' || !title.trim()) fail('E650', `region() takes a name, not a ${kindOf(title)}`, "For example region('Lily Bank')."); const own = named(title, name); return making({ name: own, title: title === own ? own[0].toUpperCase() + own.slice(1) : title, like: null, plan: {}, land: {} }) }, {
  from: (what, title = null, name = null) => {
    const s = kindOf(what) === 'region' ? stateOf(what) : what in REGIONS ? { name: what, title: REGIONS[what].title, like: what, plan: {}, land: {} } : fail('E650', `there is no region called '${what}' to begin with`, hint(what, Object.keys(REGIONS)))
    return making({ ...s, ...title !== null && { title, name: named(title, name) } })
  },
  methods: making.methods, gives: making.gives, is: v => kindOf(v) === 'region',
  // The same as a table: { radius: 40, paint: ['#7cc7d1', '#c9efe9'], wants: … }. Every word is one of the methods, and a list becomes its brackets.
  said: (r, table) => {
    for (const [k, v] of Object.entries(table)) {
      if (!(k in making.methods) && !['likes', 'because', 'name', 'key'].includes(k)) fail('E141', `a region has no '${k}'`, hint(k, Object.keys(making.methods))); if (['name', 'key', 'because'].includes(k) || v === undefined) continue
      r = k === 'likes' ? r.beside(v) : k === 'wants' ? r.wants(v, table.because ?? null) : Array.isArray(v) && LISTS.includes(k) ? r[k](...v) : r[k](v)
    } return r
  },
})
// #endregion
