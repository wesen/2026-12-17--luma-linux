// The dark look: would the card take all of its programs, and do the numbers that everybody shares fit together? No browser, five seconds.
// node checks/gloom.mjs          test/glsl.mjs reads the programs as a card would: names, types, calls. It says what is wrong and in which line
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { check } from '../test/glsl.mjs'
import { WORDS } from '../site/lib/stage.js'
import { gloom, darkness, passing, handLight, beat, mood, moodOf, hallFor } from '../site/lib/gloom.js'
import { LEVELS, KIND, masonAt } from '../site/lib/vault.js'
import { seenLand, colored } from '../site/lib/charted.js'
import { dressed } from '../site/lib/planted.js'
import { lanesOf } from '../site/lib/lanes.js'
import { groundOf, SOILS, ROCKS } from '../site/lib/soils.js'
import { engrave, onlyMarks } from '../site/lib/press.js'
import { felt } from '../site/lib/dark.js'
import { Gleam, lightsOf } from '../site/lib/gleam.js'
import { growths } from '../site/lib/growths.js'
import { cast, palettes } from '../site/lib/reverie.js'
import { WIDE } from '../site/lib/thicket.js'

const say = [], near = (a, b, e, what = '') => assert(Math.abs(a - b) <= e, `${what}: ${a} is not ${b}`)

// ---- Programs. With every drawing of the land at once, and as they are on a floor with only a few of them.
{ const kit = gloom({ seed: 7 }), rework = t => kit.shared(t), bare = kit.surface(rework(WORDS.SURFACE.replace('uniform mat4 sunView,viewMatrix;', 'uniform mat4 sunView;'))), needs = (soils, rocks) => ({ whole: true, needs: { soils: new Set(soils.map(s => SOILS[s].way)), rocks: new Set(rocks.map(r => ROCKS[r].way)) } })
  kit.vault.build({}, {}, rework(WORDS.SHARED)); const [closed, open] = kit.vault.meshes.map(m => m.material), hung = kit.vault.strung.material
  const list = { surface: bare, 'surface with regions': colored(bare, { first: 'region_=floor(vData.x);' }), land: seenLand(bare, { whole: true }), 'land with holes': seenLand(bare, { open: 'uniform int holed;bool away(vec3 p){return holed>3&&p.x>9.;}' }), 'land of slabs and mats': seenLand(bare, needs(['slabs', 'grating', 'mat'], ['facade'])), 'land of dust and rubble': seenLand(bare, needs(['oxide', 'rubble', 'lint'], ['slats', 'beds'])), plants: dressed(bare, { regions: true, whole: true }), 'plants of this world': dressed(bare, { regions: true, whole: true, marks: kit.worn.casts }), 'parts of this world': colored(onlyMarks(bare, kit.worn.parts), { first: 'region_=floor(vData.x);' }), 'a crowd that wears one mark': onlyMarks(colored(bare, { first: 'region_=floor(vData.x);' }), [0]), 'a crowd with two': onlyMarks(colored(bare, { first: 'region_=floor(vData.x);' }), [4, 10]),'plants in one palette': dressed(bare),
    water: kit.water(rework(WORDS.WATER.replace('uniform mat4 mirrorView,viewMatrix;', 'uniform mat4 mirrorView;'))), hall: closed.fragmentShader, trusses: open.fragmentShader, cables: hung.fragmentShader, lines: kit.ink(rework(WORDS.SHARED)).replace('//PEN', () => 'uniform mat3 world;' + engrave(kit.press).pen.text), 'how light it is': kit.sight }
  for (const words of ['bool drawn_=', 'if(glow>.002)lamp*=', 'look==19.)']) assert(bare.includes(words), `the surface has lost '${words}': somebody has changed the text in which the look puts it`)
  const wrong = Object.entries(list).flatMap(([name, text]) => check(text, { name })).concat(check(closed.vertexShader, { name: 'corners of the hall', vertex: true }), check(hung.vertexShader, { name: 'corners of cables', vertex: true }))
  assert.equal(wrong.length, 0, `the card would refuse this:\n${wrong.slice(0, 12).join('\n')}`); say.push(`${Object.keys(list).length + 2} programs, the longest has ${Math.max(...Object.values(list).map(t => t.length)).toLocaleString('en-US')} letters`) }

// ---- The Passing: dark for ten minutes, then the lamp runs from wall to wall, softly at both ends and never with a jump.
{ let last = passing(9), lit = 0; for (let h = 9; h < 15; h += .002) { const p = passing(h); near(p[2], last[2], .02, `the light at ${h}`); if (last[2] > 0 && p[2] > 0) near(p.where[2], last.where[2], 1.5, 'its way'); lit += p[2] > 0 ? .002 : 0; last = p } near(lit, 3, .05, 'how long it is there'); assert.equal(passing(2)[2], 0); assert(passing(12)[2] === 1 && passing(12).where[2] < 1 && passing(12)[1] > 80); assert(passing(10.4).near > .9 && passing(8).near === 0) }

// ---- What lives closes in the lamp, wakes when it is gone, and a lamp stays a lamp.
{ const d = darkness(); assert.equal(d.lit(0, 0, -5), 0); Object.assign(d.lamp, { on: true, at: [0, 1.4, 0], to: [0, 0, -1] }); assert(d.lit(0, 1.4, -5) > .9 && d.lit(0, 1.4, 5) === 0 && d.lit(0, 1.4, -40) === 0 && handLight(d.lamp, 6, 1.4, -5) < .05)
  assert(felt(d, .9, 0, 1.4, -5) < .01 && felt(d, .9, 0, 1.4, 9) === .9 && felt(d, mood.lamp(1), 0, 1.4, -5) === 1 && felt(d, mood.basks(1), 0, 1.4, -5) > .95 && felt(d, mood.basks(1), 0, 1.4, 9) < .1)
  for (const name of Object.keys(mood)) assert.equal(moodOf(mood[name](.9)), name); assert.equal(d.awake(0, 0), 1); Object.assign(d, { flare: 1 }); d.great.at = [27, 319, 0]; assert(d.awake(0, 10) < .01 && d.awake(0, 390) === 1) }
// The pulse runs outwards, twelve meters in a second, and comes back every nine seconds.
{ const t = 100, r = 50; near(beat(r, 0, t), beat(r + 12, 0, t + 1), 1e-9, 'the pulse'); near(beat(r, 0, t), beat(r, 0, t + 9), 1e-9, 'its round') }

// ---- The hall: the same for the same number, another one for another number. No pillar stands on the land, every bridge lies on a level, and the great lamp hits nothing.
for (const seed of [1, 7, 42, 4000]) {
  const { rows, pillars, cables } = hallFor({ seed }); assert.deepEqual(hallFor({ seed }).rows.length, rows.length); assert.notDeepEqual(hallFor({ seed: seed + 1 }).pillars, pillars)
  for (const [x, z] of pillars) assert(Math.hypot(x, z) > 235, `a pillar of number ${seed} stands at ${x}, ${z}`); assert(rows.length > 700 && rows.length < 1450, `number ${seed} has ${rows.length} boxes`)
  for (const r of rows.filter(r => r.kind === KIND.bridge)) assert(LEVELS.includes(r.at[1]), `a bridge lies ${r.at[1]} meters high`)
  for (const r of rows.filter(r => r.kind === KIND.tower)) assert(Math.abs(r.at[0] - 27) - r.half[0] > 13 || r.at[1] + r.half[1] < 300, 'the great lamp would hit a tower'); for (const c of cables) assert(c.every(Number.isFinite) && c[6] > 0)
  if (seed === 7) say.push(`number 7 has ${rows.length} boxes, ${pillars.length} pillars and ${cables.length} cables`)
}
for (let t = 0; t < 4000; t += 97) for (const { at, half, turn } of masonAt(t, { side: 1, seed: 3 })) assert(at.every(Number.isFinite) && half.every(v => v > 0) && at[1] > 20 && at[1] < 320 && Math.abs(at[2]) < 330 && Math.abs(Math.hypot(...turn) - 1) < 1e-9, `the mason at ${t} s`)

// ---- The light of all plants: whatever glows is found in the form of a plant, and the air around the visitor is filled from it.
{ const plant = cast(growths.fusefruit(), { seed: 3 }), list = lightsOf(plant); assert(list.length && list.length <= 12 && list.every(l => l.power > 0 && Math.hypot(l.x, l.y, l.z) < 2 && l.tint)); assert.equal(lightsOf({ levels: [] }), null, 'a plant without any form')
  const row = new Float32Array(WIDE), gleam = new Gleam({}); row.set([4, 0, -3, 2]); const stage = { camera: { position: { x: 0, y: 2, z: 0 } }, palette: palettes.Understorey, settings: {}, meshes: new Map(), planted: { thicket: { beds: [{ on: true, cells: [4, 0, -3, 0, 2, 0, 1, 0], rows: row, form: [0], made: [plant] }] } } }
  for (let i = 0; i < 400 && (i < 1 || gleam.work.length); i++) gleam.tend(stage); assert.equal(gleam.near.many, list.length, 'lights that have arrived'); assert.equal(gleam.far.many, list.length)
  const { n, cell, data, at } = gleam.near, bright = (x, y, z) => { const [i, j, k] = [x - at.x, y - at.y, z - at.z].map(v => Math.floor(v / cell)), o = 4 * (n * (gleam.near.m * k + j) + i); return data[o] + data[o + 1] + data[o + 2] }, [q] = list; assert(bright(4 + 2 * q.x, 2 * q.y + .3, -3 + 2 * q.z) > 60, 'light beside a fruit'); assert.equal(bright(-14, 1, 14), 0, 'and none far away') }

// ---- Laid ways: one meter along the way is one meter, and the right side is the right side.
{ const P = Array.from({ length: 40 }, (_, i) => ({ x: 10 + 5 * Math.sin(i * .12), z: 20 - i * .8, wide: 2.4 })), { map, at } = lanesOf([{ kind: 'trodden', points: P }], { x0: -30, z0: -30, side: 80 }), n = at.w, D = map.image.data; let many = 0
  for (let k = 5; k < 35; k++) { const { x, z } = P[k], o = 4 * (Math.round(z + 30) * n + Math.round(x + 30)); assert(D[o + 3] === fround(1.2), 'half of its width'); assert(Math.abs(D[o + 1]) < 1.3, 'beside its middle'); many++ } assert.equal(many, 30); function fround(v) { return Math.fround(v) } }

// ---- Soils by name, and ways of plates.
for (const soil of ['slabs', 'grating', 'concrete', 'rubble', 'oxide', 'lint', 'mat', 'mire']) assert(groundOf({ soil }).soil.way > 11); assert.deepEqual(groundOf({ soil: 'slabs', way: { kind: 'plates', cable: true } }).way, { tint: 'stone', kind: 'plates', cable: true }); assert.equal(groundOf({ way: 'wood' }).way.kind, 'trodden'); assert.throws(() => groundOf({ way: { kind: 'gold' } }))
console.log(say.join('\n'))
