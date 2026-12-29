// What has grown, and a land from tables, counted without a graphics card: how many triangles and orders a picture costs, that far forms are really simpler, that nobody is lost, and that the land has no holes.
import assert from 'node:assert/strict'
import { R, scene, source } from './run.mjs'
import * as T from '../site/vendor/three.module.min.js'
import { Thicket, sidesOf, WIDE } from '../site/lib/thicket.js'
import { posed, upTo } from '../site/lib/cast.js'
import { paints } from '../site/lib/pieces.js'
import { chartOf, TILE } from '../site/lib/chart.js'
import { rowOf } from '../site/lib/planted.js'
import { SOILS, ROCKS, groundOf } from '../site/lib/soils.js'
import { palettesOf, mixtureAt, regional } from '../site/lib/regional.js'
const { cast, chart, kit, part, points, place, hills, reader, stateOf, kindOf } = R
const near = (a, b, e = 1e-6, what = '') => assert(Math.abs(a - b) <= e, `${what} ${a} is not ${b}`), fails = (f, code) => { try { f() } catch (e) { assert.equal(e.code, code, e.message); assert(e.hint, 'an error without a hint: ' + e.message); return } assert.fail('no error ' + code) }
const view = (from, look, { lens = 55, wide = 1.6 } = {}) => { const c = new T.PerspectiveCamera(lens, wide, .08, 460); c.position.set(...from); c.lookAt(...look); c.updateMatrixWorld(); c.updateProjectionMatrix(); return { planes: sidesOf(new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements), eye: from } }
const words = []

// ---- A cast is one surface, and every form of it is simpler than the one before.
{
  const list = { elder: [kit.elder({ height: 21, leaves: 5 }), 15000], treefern: [kit.treefern(), 5000], canopy: [kit.canopy(), 9000], greattree: [kit.greattree(), 15000], boulder: [kit.boulder({ size: 1.8 }), 1100], grass: [kit.grass({ length: .7 }), 560], coneback: [kit.coneback(), 6000] }
  for (const [name, [thing, most]] of Object.entries(list)) {
    const c = cast(thing, { triangles: most }), L = c.levels; assert.equal(kindOf(c), 'shape'); assert(L[0].n <= most, `${name}: ${L[0].n} > ${most}`); assert(L.length > 2, name); for (let i = 1; i < L.length; i++) assert(L[i].n < .8 * L[i - 1].n && L[i].far > L[i - 1].far, `${name}, form ${i}`)
    // Every number of a corner fits into its place, every triangle has three corners that exist, and the thing keeps its height, whatever the distance.
    let high = 0; for (const l of L.slice(0, 4)) { const f = l.form, p = posed(f, c.size, l.far); assert.equal(f.index.length / 3, l.n); let top = 0, far = 0; for (let i = 0; i < f.index.length; i++) assert(f.index[i] < f.corners); for (let i = 0; i < p.position.length; i += 3) { top = Math.max(top, p.position[i + 1]); far = Math.max(far, Math.hypot(p.position[i], p.position[i + 2])) } for (let i = 0; i < f.who.length; i += 2) assert(paints[f.who[i]], name); high ||= top; assert(top > .86 * high && top < 1.12 * high, `${name} is ${top.toFixed(2)} high at ${l.far.toFixed(0)} m, and was ${high.toFixed(2)}`); assert(far < 1.4 * c.wide + .5) }
    // Whoever stands farther away than the form was made for draws only the first part of its list.
    const f = L[0].form; assert.equal(upTo(f, 0), f.index.length); let old = Infinity; for (let d = 0; d < 200; d += 10) { const n = upTo(f, d); assert(n <= old && n % 3 === 0); old = n }
    words.push(`${name} ${c.full} -> ${L.slice(0, 5).map(l => `${l.n} at ${l.far.toFixed(0)} m`).join(', ')}`)
  }
  // It is a shape like any other.
  const bush = part('bush').shape(cast(kit.spray(), { triangles: 300 })), s = R.scene(part('wood').emit(bush, points([[0, 0], [2, 1]])), place()); assert.equal(s.count('bush'), 2); assert(s.triangles <= 600); fails(() => cast(3), 'E190'); fails(() => cast(part('nothing')).levels, 'E190')
}

// ---- The dense forest: what a picture costs, all around, from the height of eyes.
{
  const shown = scene(source('dense26')), { grown, ground } = shown.where.state, floor = reader(ground), t = new Thicket(grown), sum = { rows: 0, triangles: 0, orders: 0 }; assert.equal(t.count, grown.layers.reduce((n, l) => n + l.rows.length / 10, 0)); assert(t.count > 6000)
  for (let turn = 0; turn < 8; turn++) {
    const [x, z] = [2.4, 33.5], a = turn * Math.PI / 4, eye = [x, floor(x, z) + 1.7, z], v = view(eye, [x + Math.sin(a), eye[1] + .06, z + Math.cos(a)]), all = t.choose(v), { triangles, orders, rows } = t.sent.eye; assert(triangles < 300000, `${triangles} triangles`); assert(orders < 130, `${orders} orders`); sum.triangles = Math.max(sum.triangles, triangles); sum.orders = Math.max(sum.orders, orders); sum.rows = Math.max(sum.rows, rows)
    // Nobody who is in the middle of the picture may be missing: we ask for every row by hand.
    const drawn = new Set(all.flatMap(o => Array.from({ length: o.n }, (_, i) => o.rows[i * WIDE + 8]))); for (const bed of t.beds) for (let r = 0; r < bed.n; r++) { const [px, py, pz] = bed.rows.subarray(r * WIDE), d = Math.hypot(px - eye[0], pz - eye[2]); if (d > .5 * bed.reach || d < 1) continue; const inside = [0, 1, 2, 3, 4, 5].every(s => { const q = v.planes.subarray(4 * s, 4 * s + 4); return q[0] * px + q[1] * (py + .2) + q[2] * pz + q[3] > 0 }); if (inside) assert(drawn.has(bed.rows[r * WIDE + 8]), `${bed.name} at ${d.toFixed(0)} m is missing`) }
    // The sun and the mirror take simpler forms, and leave small things out.
    t.choose({ ...v, pass: 'mirror', coarse: 2 }); assert(t.sent.mirror.triangles < .75 * triangles + 4000)
  }
  const v = view([2.4, floor(2.4, 33.5) + 1.7, 33.5], [0, 3, 18]); t.choose(v); const usual = t.sent.eye.triangles; t.choose({ ...v, ratio: 2 }); assert(t.sent.eye.triangles < .72 * usual, 'half of the pixels take fewer triangles')
  t.bed('elder').on = false; const with_ = usual; t.choose(v); assert(t.sent.eye.triangles < with_); t.bed('elder').on = true
  // From a number to a plant, and back.
  const MIX = 5184445, code = (row, thing) => Number(BigInt.asUintN(23, BigInt(row * 32 + 1 + thing) * BigInt(MIX))) / 8388608; for (const row of [0, 7, 4711, t.count - 1]) for (const thing of [0, 29]) { const q = rowOf(Math.fround(code(row, thing))); assert.deepEqual(q, { row, thing }); const who = t.whose(row); assert(who.layer.rows.length > 10 * who.row) } assert.equal(rowOf(0), null); assert.equal(t.whose(t.count), null)
  // Trunks are solid.
  const elder = grown.layers.find(l => l.name === 'elder'), [ex, , ez] = elder.rows, wide = elder.solid * elder.rows[6], [ax, az] = t.aside(ex + .3, ez, .35); near(Math.hypot(ax - ex, az - ez), wide + .35, .7, 'pushed aside'); assert.deepEqual(t.aside(500, 500), [500, 500])
  words.push(`dense forest: ${t.count} rows, at most ${sum.triangles} triangles in ${sum.orders} orders, ${sum.rows} rows in a picture`)
}

// ---- Somebody small stands beside the goal of a view (chapter 25). Nothing of their size stands around them, and a slow computer draws them, too, although they are 42 meters away.
{
  const g = scene(source('vista25-2')).where.state.grown, frame = g.layers.find(l => l.name === 'frame'), [x, , z] = frame.rows.subarray(-10), t = new Thicket(g), all = t.choose({ ...view([0, 2.6, 15], [0, 8, -32], { lens: 50 }), reach: .5 }); near(Math.hypot(x, z - 15), 42, 1, 'so far away')
  assert(all.some(o => Array.from({ length: o.n }, (_, i) => o.rows.subarray(i * WIDE, i * WIDE + 3)).some(q => Math.abs(q[0] - x) < .01 && Math.abs(q[2] - z) < .01)), 'nobody stands beside the bones'); for (const l of g.layers) if (l.name !== 'frame' && l.size !== 'cover') for (let i = 0; i < l.rows.length; i += 10) assert(Math.hypot(l.rows[i] - x, l.rows[i + 2] - z) > 2.5, `${l.name} stands beside whoever stands there`)
}

// ---- A land from tables.
{
  const land = hills({ size: 17, height: 6, seed: 4 }).terrace(2, .6), c = chart(land, { side: 200, region: ({ at }) => at.x < 0 ? 1 : 2, wet: .2 }), C = chartOf(c).finish(), f = reader(land), g = reader(c); assert.equal(kindOf(c), 'field'); assert.equal(C.n, 401)
  for (let i = 0; i < 300; i++) { const x = Math.round((i * 7.7 % 190 - 95) * 2) / 2, z = Math.round((i * 13.3 % 190 - 95) * 2) / 2; near(g(x, z), f(x, z), 1e-4, 'on a corner of the table') } assert.equal(C.regionAt(-5, 3), 1); assert.equal(C.regionAt(5, 3), 2); assert.equal(chartOf(c.plus(1)), null); assert.equal(chartOf(land), null)
  // The pieces cover the land in front of the eye once: every point in the view lies in one piece and only one.
  for (let turn = 0; turn < 4; turn++) {
    const a = turn * Math.PI / 2 + .3, eye = [10, g(10, 5) + 1.6, 5], v = view(eye, [10 + Math.sin(a), eye[1], 5 + Math.cos(a)]), P = C.pieces(v), n = P.length / 5; assert(n > 3 && n < 260, `${n} pieces`)
    for (let k = 0; k < 400; k++) { const d = 2 + 80 * (k / 400), b = a + (k * .618 % 1 - .5) * .7, x = 10 + d * Math.sin(b), z = 5 + d * Math.cos(b); if (Math.max(Math.abs(x), Math.abs(z)) > 98) continue; const i = (x - C.x0) / C.cell, j = (z - C.z0) / C.cell; let in_ = 0; for (let q = 0; q < P.length; q += 5) { const w = TILE * P[q + 2]; if (i >= P[q] && i < P[q] + w && j >= P[q + 1] && j < P[q + 1] + w) in_++ } assert.equal(in_, 1, `the point ${x.toFixed(1)}, ${z.toFixed(1)} lies in ${in_} pieces`) }
    for (let q = 0; q < P.length; q += 5) { assert(P[q + 3] >= 0 && P[q + 3] <= 1); assert(P[q + 4] > 0) }
  }
  // Decks come along, tables of somebody else are taken as they are, and mistakes are told.
  const bridge = R.floors(land, R.deck([0, 9, 0], [0, 9, 10], { wide: 2 })), d = chart(bridge, { side: 60 }); assert(stateOf(d).decks.length === 1); const own = chart({ height: { cell: 1, n: 21, v: new Float32Array(441).fill(3) } }); assert.equal(own.at(2.2, 1.1), 3); assert.equal(chartOf(own).side, 20)
  fails(() => chart([1, 2]), 'E560'); fails(() => chart(land, { side: 1e5 }), 'E561')
}

// ---- Regions: every soil and every rock can be asked for, mistakes are told, and colors go over from day to night.
{
  for (const soil of Object.keys(SOILS)) assert.equal(groundOf({ soil }).soil.way, SOILS[soil].way); for (const rock of Object.keys(ROCKS)) assert(groundOf({ rock }).rock.tint); assert.equal(groundOf('sand').soil.tint, 'wood'); assert.equal(groundOf({ soil: { kind: 'sand', tint: 'petal' } }).soil.tint, 'petal'); fails(() => groundOf('sandd'), 'E563'); fails(() => groundOf({ sol: 'sand' }), 'E563')
  fails(() => regional([]), 'E565'); fails(() => regional([{ palette: 'Moss' }]), 'E565'); fails(() => regional([{ colour: 1 }]), 'E565'); fails(() => regional([{ air: { petal: 1 } }]), 'E567'); fails(() => place().adrift({ petals: 9 }), 'E567')
  const w = stateOf(place().wisps([{ smoke: [4, -8] }]).wisps([{ midges: [1, 1.6, 2], size: 1.4, much: () => .5 }])).wisps; assert.equal(w.length, 2); assert.equal(w[1].kind, 'midges'); assert.equal(w[0].much, 1)          // points at the ground, and points at a height of their own
  fails(() => place().wisps({ smoke: [1, 2] }), 'E568'); fails(() => place().wisps([{ smok: [1, 2] }]), 'E568'); fails(() => place().wisps([{ smoke: [1] }]), 'E568'); fails(() => place().wisps([{ smoke: [1, 2], sise: 2 }]), 'E568')
  const r = regional([{ palette: 'Moss Cathedral', night: 'Night Bloom' }, 'Coral Sky']), day = palettesOf(r, { hour: 12 }), dusk = palettesOf(r, { hour: 19 }), night = palettesOf(r, { hour: 23 }); assert.notEqual(day.key, night.key); assert.notEqual(dusk.key, night.key); assert.equal(day.list.length, 2); const sky = p => R.color('sky', p.list[0]); near(sky(night)[0], R.color('sky', 'Night Bloom' in R.palettes ? R.palettes['Night Bloom'] : 0)[0], 1e-9); assert.equal(palettesOf(r, { hour: 12.1 }).list[0], day.list[0], 'the same colors are the same list')
  const c = chartOf(chart(0, { side: 100, region: ({ at }) => at.x < 0 ? 0 : 1 })), at = mixtureAt(c, [0, 0, 0], 2), far = mixtureAt(c, [40, 0, 0], 2); near(at[0] + at[1], 1, 1e-9); assert(at[0] > .25 && at[1] > .25); assert.equal(far[1].toFixed(6), '1.000000')
}
// ---- Blocks: everything that stands still, in squares. Who moves, glows by a lambda, has a self or waits for a click is not among them, and nobody gets lost.
{ const { still, blocksOf, poured, awayFrom, Blocks, MANY } = await import('../site/lib/blocks.js'), { upTo } = await import('../site/lib/cast.js'), { part, points, orb, stone, live, kit, compile, aloft, one } = R
  const rock = stone({ width: 1, height: 1, depth: 1 }), yard = part('yard').emit(part('rock').shape(rock).tint('stone'), points(Array.from({ length: 60 }, (_, i) => [(i % 10) * 7 - 31, Math.floor(i / 10) * 9 - 20, 40 * i])))
    .emit(part('top').shape(orb({ size: 1 })).turn(live(({ t }) => t)).emit(part('rider').shape(orb({ size: .3 })), one()), points([[1, 1]])).emit(part('dog').state({ tired: 0 }).shape(orb({ size: .5 })), points([[2, 2]])).emit(part('bell').on('click', () => {}).shape(orb({ size: .5 })), points([[3, 2]])).emit(part('hill').shape(orb({ size: 30 })), points([[0, -60]])).emit(kit.beam(), points([[0, 0]]))
  const graph = compile(yard, { seed: 1 }), calm = [], rest = new Set(); graph.each(n => { if (n.live.length || n.up?.stirs) n.stirs = true; if (still(n)) calm.push(n); else if (n.shape) rest.add(n.name) }); assert.equal(calm.length, 61); assert.deepEqual([...rest].sort(), ['beam', 'bell', 'dog', 'rider', 'top'])
  const [small, large] = blocksOf(calm, 12); assert.equal(small.reduce((n, b) => n + b.nodes.length, 0), 61); assert.equal(large.reduce((n, b) => n + b.nodes.length, 0), 61); assert.equal(small.filter(b => b.key.startsWith('alone')).length, 1); assert(small.every(b => large.includes(b.within)) && large.length < small.length / 3)
  // A block costs less and less with the distance. Near by only those triangles are gone that lie within one millimeter of their neighbors' plane.
  const b = small.find(b => b.nodes.length === 4) ?? small[0], full = b.nodes.reduce((n, q) => n + q.shape.mesh().index.length / 3, 0), shape = poured(b), left = d => { let l = shape.levels.length - 1; while (l > 0 && shape.levels[l].far > d) l--; return upTo(shape.levels[l].form, d) / 3 }; assert(left(0) > .2 * full && left(0) <= full, `${left(0)} of ${full}`); assert(left(200) < .05 * full); let was = Infinity; for (const d of [0, 2, 5, 12, 30, 70, 150, 400]) { assert(left(d) <= was); was = left(d) } near(awayFrom(b, b.at[0] + shape.wide + 5, b.at[2]), 5, 1e-6); assert.equal(awayFrom(b, b.at[0], b.at[2]), 0)
  // The keeper: numbers for every thing, a large square in place of its small ones from far away, and an open block when somebody leaves.
  const keeper = new Blocks(12, () => {}), asked = []; keeper.ask = q => asked.push(q); const [singles, done] = keeper.set(calm, x => x < 0 ? 1 : 0); assert.equal(singles.length, 61); assert.equal(done.length, 0); assert.equal(asked.length, small.length + large.length); assert(asked.findIndex(q => q.holds) === small.length, 'large squares come last'); for (const q of asked) { poured(q, q.holds ? keeper.far : 1); q.shape.levels.forEach(l => l.form); keeper.number(q); q.done = true }
  for (const q of keeper.small.values()) q.nodes.forEach((n, k) => assert.equal(keeper.whose(q.first + k), n)); keeper.choose(0, 0, 1); assert([...keeper.large.values()].every(q => q.off === (awayFrom(q, 0, 0) < 24))); for (const q of keeper.small.values()) assert.equal(q.off, !q.within.off, 'one of both is drawn'); keeper.choose(500, 0, 1); assert([...keeper.large.values()].every(q => !q.off))
  { const [none, all] = keeper.set(calm, x => x < 0 ? 1 : 0); assert.equal(none.length, 0); assert.equal(all.length, small.length + large.length); assert.equal(asked.length, small.length + large.length, 'nothing is made twice') } const first = [...keeper.small.values()].find(q => q.nodes.length > 1), gone = keeper.open(first); assert.deepEqual(gone, [first, first.within]); assert(first.nodes.every(n => n.block === null)); assert.equal(keeper.small.has(first.key), false); assert(first.within.holds.every(q => q === first || !q.off))
  fails(() => R.place('Spore Reach').blocks(2), 'E573'); assert.equal(MANY, 4); words.push(`blocks: ${calm.length} things in ${small.length} squares and ${large.length} large ones, ${full} triangles near by, ${left(60)} from 60 m`) }
// ---- A thing without a surface, such as a mark that says where nobody can walk. Nobody draws it, also when the eye stands in it.
{ const speck = R.shape('speck', () => ({ position: [0, 0, 0, .001, 0, 0, 0, .001, 0], along: [0, 0, 0], across: [0, 0, 0], index: [0, 1, 2] })), rows = Float32Array.from([0, 0, 0, 0, 0, 0, 1, 0, 0, 0]), t = new Thicket({ kind: 'grown', layers: [{ name: 'mark', size: 'rock', forms: [R.part('mark').shape(speck)], seeds: [1], rows, off: new Float32Array(1), solid: 1, solids: [1], sway: 0, reach: .01 }], count: () => 1 })
  t.beds[0].cast(0); assert.equal(t.beds[0].made[0].far.length, 0); t.choose({ planes: Array.from({ length: 24 }, (_, i) => i % 4 === 3 ? 1e9 : 0), eye: [0, 0, 0] }); assert.equal(t.sent.eye.rows, 0); assert.equal(t.near([0, 0]).length, 0) }
// ---- The lenses on the land: every one of them has a color of its own in the program, also where the land has holes.
{ const { seenLand } = await import('../site/lib/charted.js'), bare = 'in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw,vPace;vec2 vAt;flat in vec4 vData;\nvoid main(){\n  if(look==1.){\n  }\n  // #region light\n  float rim=pow(1.,2.);\n  // #endregion\n}'
  for (const open of ['', 'bool away(vec3 p){return false;}']) for (const [lens, color] of [[null, null], ['regions', 'some(region_+3.)'], ['forms', 'ramp(log2(size_))'], ['cells', 'fract('], ['net', 'netted(vP.xz)']]) { const t = seenLand(bare, { open, lens }); assert.equal(t.includes('vec3 look_='), !!lens, `${lens}`); if (lens) assert(t.slice(t.indexOf('vec3 look_=')).split(';')[0].includes(color), `the lens ${lens} has no color for the land`); assert.equal(t.includes('vec3 netted(vec2 p)'), lens === 'net'); assert.equal(t.includes('if(away(vP))discard;'), !!open); if (lens) assert.equal(t.split('vec3 ramp(').length, 2, `${lens}: ramp is written ${t.split('vec3 ramp(').length - 1} times`) } }
console.log(words.join('\n')); console.log('dense: ok')
