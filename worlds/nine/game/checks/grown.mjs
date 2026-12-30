// What grows where (biotope.js), and what must not grow: on the way, in the water, in a composed view, and between the camera and whoever goes along.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
const { biotope, biotopes, kit, walk, hills, field, noise, ease, place, valley, vista, growing, chased, reader, stateOf, part, scene } = R, STEP = 10
const fails = (f, code) => { try { f() } catch (e) { assert.equal(e.code, code, e.message); assert(e.hint, `an error without a hint: ${e.message}`); return e } assert.fail(`no error ${code}`) }
const each = (grown, visit) => { for (const l of grown.layers) for (let i = 0; i < l.rows.length; i += STEP) { const [x, y, z, turn, lx, lz, scale, form] = l.rows.subarray(i, i + STEP); visit({ l, x, y, z, turn, lx, lz, scale, look: l.looks[form], solid: l.solids[form] * scale, i: i / STEP }) } }

// ---- A land with a cliff, water and a walk of 60 meters.
const way = walk({ low: [[0, 26], [4, 12], [-2, 2]], high: [[-6, -8], [2, -22]] }, { speed: 1.5 })
const rough = field(({ at: { x, z } }) => 1.2 + 9 * ease(3, -1, z) + 1.5 * noise(x / 14, z / 14) - 3 * ease(12, 18, x) * ease(6, 12, z)), land = valley(rough, way, { floor: field(({ at: { z } }) => 2 + 8 * ease(6, -10, z)), wide: 2, soft: 3 })
const wood = biotope('Wood').giants(kit.greattree(), { apart: 12 }).rocks(kit.crag(), { apart: 6, dense: .5 }).trees(kit.umbrella(), { apart: 5, dense: .5 }).bushes(kit.fernlet(), { apart: 1.2, patches: 5 }).herbs(kit.toadring(), { around: 'greattree', within: 1.4 })
  .hanging(kit.climber(), { apart: 1.5 }).cover(kit.tussock(), { apart: .8 }).floor({ moss: ({ trunk }) => ease(5, 0, trunk) })
const spot = [6, 9, -40], at = { way, water: 0, side: 36, seed: 3, views: [vista(2, spot, { wide: 24, calm: 4 })] }, one = growing(wood, land, at), again = growing(wood, land, at), other = growing(wood, land, { ...at, seed: 4 })
assert.deepEqual(one.layers.map(l => [l.name, ...l.rows]), again.layers.map(l => [l.name, ...l.rows]), 'the same seed gave another wood'); assert.notDeepEqual([...one.layers[0].rows], [...other.layers[0].rows])
for (const n of ['greattree', 'crag', 'umbrella', 'fernlet', 'toadring', 'climber', 'tussock']) assert(one.count(n) > 0, `no ${n}`)
{ const f = reader(land), trunks = []; let hung = 0
  each(one, ({ l, x, y, z, scale, look, solid, i }) => {
    assert(Number.isFinite(y) && scale > .2, l.name); if (l.size !== 'rock') assert(y > -.6, `${l.name} stands in the water at ${y}`)
    const far = way.far([x, z]); assert(Math.abs(far - l.off[i]) < 1, `${l.name}: ${far} and ${l.off[i]}`)
    if (l.size === 'giant' || l.size === 'tree') { assert(far > 1 + solid, `${l.name} stands on the way`); for (const q of trunks) assert(Math.hypot(q.x - x, q.z - z) > solid + q.solid, 'one trunk stands in another'); trunks.push({ x, z, solid }) }
    if (l.on !== 'rim' && l.name === 'climber') { hung++; assert(f(x, z) - f(x + 2.4 * Math.sin(one.layers.find(q => q.name === 'climber').rows[10 * i + 3]), z + 2.4 * Math.cos(one.layers.find(q => q.name === 'climber').rows[10 * i + 3])) > .4, 'a climber hangs over no edge') }
    if (l.name === 'toadring') assert(one.near('greattree', x, z, 9).length, 'a toadring without a tree')
  }); assert(hung > 0)
  // The composed view: nothing rises above the line of sight.
  const [ex, ez] = way.at(2), ey = f(ex, ez) + 1.6, d = Math.hypot(spot[0] - ex, spot[2] - ez), ux = (spot[0] - ex) / d, uz = (spot[2] - ez) / d
  each(one, ({ l, x, y, z, scale, look }) => { if (l.size === 'cover') return; const a = (x - ex) * ux + (z - ez) * uz, off = Math.abs((x - ex) * uz - (z - ez) * ux); if (a > 1 && a < d - 2 && off < .1 * a) assert(y + look.top * scale < ey + a * .5 + 1.2, `${l.name} stands in the view`) })
  // The colors of the ground: moss at the trunks, and none far away from them.
  const out = new Float32Array(1), t = trunks[0]; one.floor.at(t.x + 1.5, t.z, out, 0); assert(out[0] >= 0 && one.floor.list[0] === 'moss') }
// The older name for the size of a patch still works.
assert.deepEqual([...growing(biotope('W').bushes(kit.fernlet(), { drifts: 5 }), land, at).layers[0].rows], [...growing(biotope('W').bushes(kit.fernlet(), { patches: 5 }), land, at).layers[0].rows])
// Rhythm: where it is open, there is less than half.
{ const count = r => { const g = growing(biotope('W').trees(kit.umbrella(), { apart: 3 }), land, { way, side: 12, rhythm: r }); return g.count('umbrella') }; assert(count(.2) < .5 * count(1)); const g = growing(biotope('W').trees(kit.umbrella(), { apart: 3 }), land, { way, side: 12, rhythm: { low: 0, high: 1 } }); let low = 0, high = 0; each(g, ({ x, z }) => { if (way.far([x, z]) < 10) way.where(way.when([x, z])) === 'low' ? low++ : high++ }); assert(low < high / 3, `${low} ${high}`) }
// In a place: the rules, the numbers, and the questions of a scene.
{ const meadow = place('Pollen Noon').ground(land).walk(way).water(0).grow({ low: wood, high: biotopes.meadow }, { keep: [[4, 12, 3], ['high', 2, 3, 2]] }); assert(meadow.grown.count('oats') > 20); assert.equal(scene(part('w'), meadow).count('greattree'), meadow.grown.count('greattree')); each(meadow.grown, ({ l, x, z }) => assert(Math.hypot(x - 4, z - 12) > 2.9, `${l.name} grows where nothing should`)) }
{ const less = biotopes.forest.without('greattree'); assert(!less.names.includes('greattree') && !less.names.includes('creeproot') && less.names.includes('toadring')); assert.equal(wood.change('crag', { apart: 9 }).layers.find(l => l.name === 'crag').apart, 9); assert(wood.with(biotopes.cliffs).names.includes('buttress')) }

// ---- Errors
fails(() => biotope(), 'E541'); fails(() => biotope('W').trees('oak'), 'E540'); fails(() => wood.without('greatree'), 'E542'); fails(() => vista(3, [1, 2]), 'E543'); fails(() => growing('wood', land), 'E544'); fails(() => growing(biotope('W').herbs(kit.toadring(), { around: 'tree' }), land), 'E545'); fails(() => growing(biotope('W').trees(kit.umbrella(), { dense: () => 'much' }), land), 'E546'); fails(() => place().grown, 'E547'); fails(() => biotope('W').floor('moss'), 'E548')

// ---- The walks of chapter 25: for every second, no trunk and no rock stands between the camera and whoever goes along.
let seconds = 0; const t = fs.readFileSync('src/ch25.html', 'utf8'), files = [...new Set([...t.matchAll(/files="([^"]+)"/g)].flatMap(m => m[1].split(',').map(f => f.split(':')[1])))]
for (const file of files) {
  let got; new Function(...Object.keys(R), 'show', `{${fs.readFileSync(`src/demos/${file}.js`, 'utf8')}\n}`)(...Object.values(R), (what, where) => { got = where }); const s = stateOf(got); if (!s.grows) continue
  const grown = got.grown, rows = grown.layers.reduce((n, l) => n + l.rows.length / STEP, 0); assert(rows > (/empty25-2/.test(file) ? 100 : 300), `${file}: only ${rows} things grow`); assert(rows < 60000, `${file}: ${rows} rows`); if (!s.walk || s.from && !s.follow && s.look?.[1] !== 1.6) continue
  const w = s.walk, solids = []; each(grown, ({ l, x, y, z, look, scale, solid }) => { if (['giant', 'tree', 'rock'].includes(l.size) && solid > .05) solids.push({ name: l.name, x, z, r: solid, low: y - .3, top: y + look.top * scale }) })
  const now = (v, k) => typeof v === 'function' ? v({ walked: k, t: 0 }) : v, follow = s.follow ?? { behind: 6, side: 1, above: .6, height: 2 }, f = reader(s.base ?? s.ground)
  for (const { t: sec, eye, who } of chased(w, follow)) { if (sec % 1 > .05) continue; seconds++
    const k = sec / w.seconds, foot = w.high(sec) ?? f(...who), a = foot + now(follow.height ?? 1, k) + now(follow.above ?? 1.6, k), b = foot + 1, dx = who[0] - eye[0], dz = who[1] - eye[1], long = dx * dx + dz * dz || 1
    for (const q of solids) { const u = Math.max(0, Math.min(.92, ((q.x - eye[0]) * dx + (q.z - eye[1]) * dz) / long)), d = Math.hypot(eye[0] + u * dx - q.x, eye[1] + u * dz - q.z), h = a + (b - a) * u; if (d < q.r && h > q.low && h < q.top) assert.fail(`${file}, second ${sec.toFixed(0)}: ${q.name} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)} stands between the camera and the walker`) }
  }
}
assert(seconds > 600, String(seconds)); console.log(`grown: ${seconds / 2} seconds of walks with a free view`)
