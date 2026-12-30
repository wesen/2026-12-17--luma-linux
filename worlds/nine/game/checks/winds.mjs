// Every island has a wind of its own. Does everybody who knows of the wind know this one: the breath, what it carries, what bends, what lies in the lee? And does the map lie as its plan, so that the wind comes from where somebody has set it?
// node checks/winds.mjs          some seconds, no island is made. FULL=1 makes one and looks at what has grown there (through heavy.sh)
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { WIND, blownBy, breathOf, breathing, windIn } from '../site/lib/breath.js'
import { island } from '../site/lib/island.js'
import { sheetOf } from '../site/lib/drawnmap.js'
import { sunAt } from '../site/lib/world-scene.js'
import { specks, wayOf } from '../site/lib/plume.js'
const say = [], near = (a, b, e, what = '') => assert(Math.abs(a - b) <= e, `${what} ${a} is not ${b}`), DEG = Math.PI / 180, compass = ([x, z]) => (Math.atan2(x, -z) / DEG + 360) % 360, apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180)

// ---- The usual island has the west wind, and lies on its map as it is.
{ const w = island({ seed: 1 }), s = sheetOf(w); assert.equal(windIn(w), WIND); assert.deepEqual(breathOf(w).wind.to, WIND); assert.deepEqual([s.turn, s.reach, s.middle], [0, 240, [0, 0]]); assert.deepEqual(s.lies([3, -7]), [3, -7]); assert.deepEqual(s.at([0, 0]), [.5, .5]); assert.deepEqual(sunAt(9, undefined), sunAt(9)); assert.equal(blownBy(WIND), 0)
  const usual = breathing(), told = breathing({ to: WIND }); for (const [x, z] of [[100, 20], [-90, 40], [10, -150]]) assert.equal(usual.drift(x, z), told.drift(x, z)) }

// ---- On all others: the wind comes from where it has been set, seen on the map. The forest lies where the drift falls, and the moor where nothing does.
const falls = []; for (const [seed, shape, from] of [[2, 'any', null], [3, 'any', 40], [5, 'any', 135], [7, 'any', 200], [12, 'any', 70], [12, 'any', 160], [12, 'any', 250], [14, 'any', 20], [18, 'spiral', 70], [19, 'ring', 300]]) {
  const w = island({ seed, shape, from }), s = sheetOf(w), breath = breathOf(w), { chart } = w, comes = compass(s.lies(breath.wind.to).map(v => -v)); near(apart(comes, from ?? chart.plan.from), 0, .01, `island ${seed}: the wind on the map`); near(Math.hypot(...breath.wind.to), 1, 1e-9)
  // The sheet and the island know the same points, and the whole land lies on the sheet.
  for (const p of [[0, 0], [31, -80], [-120, 44]]) { const q = s.from(s.at(p)); near(q[0], p[0], 1e-9); near(q[1], p[1], 1e-9) } for (const p of chart.places) { const [u, v] = s.at(p.at); assert(u > .04 && u < .96 && v > .04 && v < .96, `${p.key} of island ${seed} lies at ${u.toFixed(2)}, ${v.toFixed(2)}`); const [sx, sz] = chart.plan.shell.at, own = chart.plan.places.find(q => q.key === p.key).at; near(s.lies(p.at)[0], own[0] - sx, 1e-6); near(s.lies(p.at)[1], own[1] - sz, 1e-6) }
  // The sun rises in the northeast of the map.
  const [rises] = sunAt(6, chart.turn), a = rises * DEG; near(apart(compass(s.lies([Math.sin(a), -Math.cos(a)])), sunAt(6)[0]), 0, .01, 'the sun at six')
  const [wood, moor] = ['forest', 'moor'].map(n => { const p = chart.places.find(q => q.name === n); return p ? breath.drift(...p.at) : null }); if (wood !== null && moor !== null) falls.push([seed, wood, moor])
  // What the shell breathes out goes with this wind.
  const { W, G, list } = specks(breath, { many: { specks: 300, lines: 0 } }); let x = 0, z = 0; for (const { from: [px, py, pz, b], luck, r0 } of list) { const p = wayOf(px, py, pz, b, r0, ...luck, 30, W, G); x += p[0]; z += p[2] } near(apart(compass([x, z]), compass(breath.wind.to)), 0, 12, `the plume of island ${seed}`)
}
const mean = k => falls.reduce((t, q) => t + q[k], 0) / falls.length; assert(falls.every(([, wood, moor]) => wood > moor) && mean(1) > .45 && mean(2) < .12, `the drift on forest and moor: ${JSON.stringify(falls)}`); say.push(`the drift on forest and moor: ${falls.map(([n, a, b]) => `${n}: ${a.toFixed(2)} ${b.toFixed(2)}`).join(', ')}`)

// ---- What has grown there bends with the wind, and the maps of a page know it as well.
if (process.env.FULL) {
  const w = island({ seed: 12, shape: 'any', from: 70 }), by = blownBy(windIn(w)), turns = []; for (const l of w.grown.layers) if (l.name === 'silver grass') for (let i = 0; i < l.rows.length; i += 10) turns.push(l.rows[i + 3] / DEG)
  assert(turns.length > 50); const x = turns.reduce((s, a) => s + Math.sin(a * DEG), 0), z = turns.reduce((s, a) => s + Math.cos(a * DEG), 0), mean = Math.atan2(x, z) / DEG; near(apart(mean, 90 + by), 0, 6, 'the silver grass'); say.push(`${turns.length} tufts of silver grass bend with it`)
  const m = w.lines.get('drift'), b = breathOf(w); for (const p of w.places) near(m.at(...p.middle), b.drift(...p.middle), 1e-9, 'the map of the drift'); const why = w.why('region', 'forest'); assert(why)
}
console.log(say.map(s => '  ' + s).join('\n')); console.log('winds: fine')
