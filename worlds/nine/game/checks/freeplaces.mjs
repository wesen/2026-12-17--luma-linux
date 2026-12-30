// Is there a free place in every district of every night, and does one get there on foot? No page and no picture: the feet of the game go from the nearest way into the place, straight ahead, and if something stands there, on the way that the lights would show.
// Whoever is not known to the ending (knows in stays.js) is missing on the white plain, and no message says so. So this also fails if a district does not say who can stay in it.
// The School is only asked for its door: the hook hangs in a corridor that never ends, and corridor.mjs walks through that. everyplace.mjs does all of it in the finished page, for one night. From worlds/:
//   studio/far.sh nine/game/checks/freeplaces.mjs ../tmp/free [first night] [last night]          all 99 of them in about a minute and a half on uu. Without uu: node nine/game/checks/freeplaces.mjs ../tmp/free 1 3
//   … ../tmp/free 1 99 better          for every night with a fault it also tries the other shapes of a valley, and says which one is good in everything: the station, the ways (valleys.mjs) and the free places. It belongs into the table BETTER in valleys.js
import { fork } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import { atlas } from '../site/lib/atlas.js'
import { standOf } from '../site/lib/climb.js'
import { compile } from '../site/lib/core.js'
import { Net } from '../site/lib/feet.js'
import { ROOM, toWorld } from '../site/lib/lookout.js'
import { plots } from '../site/lib/regions/terraces.js'
import { reader } from '../site/lib/reverie.js'
import { kindsOf } from '../site/lib/stays.js'
import { valleyOf } from '../site/lib/valleys.js'
import { housesOf } from '../site/lib/village.js'
import { ROOM as WAITING } from '../site/lib/waitroom.js'
import { sceneOf } from '../site/lib/world-scene.js'
import { hindered, judged, stopsIn } from './valleys.mjs'
import { feetOf, walks } from './walker.mjs'
const better = process.argv.includes('better') || !!process.env.BETTER, [folder, first = 1, last = first] = process.argv.slice(2).filter(v => v !== 'better'), mine = process.env.NIGHTS?.split(',').map(Number), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// How near one has to come. The rest is .62 (stays.js)
const WIDE = { landing: .56, throat: .44, forest: .75, whorl: .60, moor: 1.3, sands: .85, terraces: 1.1, yard: 1.2 }

export function night(given) {
  const world = atlas(given), high = reader(world.land), feet = feetOf(world, high), faults = [], sea = world.options.water; compile(sceneOf(world, { grows: [] })[0], { seed: 1 }).each(() => {}); const kinds = kindsOf(world)
  const ways = world.ways.flatMap(w => w.points), arrives = (points, at) => { walks(feet, points); let [vx, vz] = [0, 0]; for (let t = 0; t < 4 && far([feet.x, feet.z], at) > .1; t += .05) { const d = far([feet.x, feet.z], at) || 1; vx = (at[0] - feet.x) / d * Math.min(2.4, 4 * d); vz = (at[1] - feet.z) / d * Math.min(2.4, 4 * d); feet.go(.05, vx, vz) } return far([feet.x, feet.z], at) }
  for (const p of world.places) {
    const key = p.like ?? p.key, q = kinds.get(key), wide = WIDE[key] ?? .62; if (!q) { faults.push(`${key}: the ending does not know who stays there`); continue } if (!q.at) { faults.push(`${key}: it does not say where its free place is`); continue }
    let goal = q.at; if (key === 'yard') { const w = world.wonders.find(o => o.key === 'tenpasttwo'), a = w.turn * Math.PI / 180; goal = [w.at[0] - 1.75 * Math.sin(a), w.at[1] - 1.75 * Math.cos(a)] }
    const near = [...ways].sort((a, b) => far([a[0], a.at(-1)], goal) - far([b[0], b.at(-1)], goal))[0], from = [near[0], near.at(-1)]; let line = [[from[0], near.length > 2 ? near[1] : high(...from), from[1]], [goal[0], high(...goal), goal[1]]], left = 0
    // Into the waiting room one comes from the platform, where its fourth wall is missing. The nearest way may pass behind it.
    if (key === 'landing') { const [x, z] = p.place(WAITING.at[0], WAITING.at[1] + WAITING.front + 2.2); line = [[x, high(x, z), z], line[1]] }
    if (key === 'terraces') { const h = housesOf(plots, world).find(h => h.own === 'window'), to = toWorld(standOf(h, p, sea)), F = ROOM.floor, [W, D] = ROOM.half, { x, from: a, to: b } = ROOM.stair, z = ROOM.door[2]; const inside = [[x, 0, a + 1.2], [x, 0, a + .3], [x, F, b], [x, F, z], [-W + .4, F, z], [-1.3, F, -.6], [0, F, D - 1.2], [0, F, ROOM.free[2]]].map(v => { const [e, y, g] = to(v); return [e, y - sea, g] }); line = [...(h.steps ?? [[16.9, -1.8], [-1.9, 35.1]].map(q => p.place(...q))).map(([x, z]) => [x, high(x, z), z]), ...inside] }
    left = arrives(line, goal); let how = 'straight ahead'
    if (left > wide && key !== 'terraces') { const net = new Net(world, high, feet.near), way = net.way(line[0], line[1], { near: 1, high: 3 }); how = way ? 'around something' : 'there is no way'; if (way) left = arrives(way, goal) }
    if (left > wide) faults.push(`${key}: one stops ${left.toFixed(1)} m before it (${how}), at ${[feet.x, feet.y, feet.z].map(v => v.toFixed(1)).join(', ')}. The place is at ${goal.map(v => v.toFixed(1)).join(', ')}, ${far(from, goal).toFixed(1)} m beside a way`)
    else if (feet.swims) faults.push(`${key}: one swims there`)
  }
  return { places: world.places.length, known: kinds.size, faults }
}
// The first shape in which the station is good, nobody is hindered on any way, and one gets to every free place.
const SHAPES = ['round', 'crescent', 'ring', 'ridge', 'twins', 'scatter', 'spiral']
function shapeFor(n) { const tried = {}; for (let i = 0; i < SHAPES.length; i++) { const shape = SHAPES[(n + i) % SHAPES.length], given = { seed: n, shape }, station = judged(given); if (station.length) { tried[shape] = station[0]; continue } const stops = hindered(stopsIn(atlas(given))); if (stops) { tried[shape] = `${stops} on the ways`; continue } const { faults } = night(given); if (faults.length) { tried[shape] = faults[0].split(':')[0] + ' ' + faults[0].split(':')[1].slice(0, 40); continue } return shape } return tried }
if (import.meta.filename !== process.argv[1]) { /* somebody only wants to ask for one night */ } else if (mine) { for (const n of mine) { let r; try { r = night(valleyOf(n)); if (better && n > 1 && r.faults.length) r.better = shapeFor(n) } catch (e) { r = { places: 0, known: 0, faults: [String(e.stack).slice(0, 300)] } } process.send([n, r]) } process.exit(0) } else {
  const nights = Array.from({ length: +last - +first + 1 }, (_, i) => +first + i), hands = Math.min(nights.length, Math.max(1, Math.min(14, Math.floor(os.availableParallelism() / 2)))), t0 = performance.now(), all = {}
  await Promise.all(Array.from({ length: hands }, (_, h) => new Promise(done => { const list = nights.filter((_, i) => i % hands === h), c = fork(import.meta.filename, [], { env: { ...process.env, NIGHTS: list.join(), BETTER: better ? '1' : '' } }); c.on('message', ([n, r]) => { all[n] = r; for (const f of r.faults) console.log(`night ${n}, ${f}`); if (r.better) console.log(typeof r.better === 'string' ? `     better: ${n}: '${r.better}'` : `     no shape is good for ${n}: ${JSON.stringify(r.better)}`) }); c.on('exit', code => { if (code) console.log(`the one who had ${list.join(', ')} gave up: ${code}`); done() }) })))
  const got = Object.values(all), bad = got.filter(r => r.faults.length).length; if (folder) { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(`${folder}/free.json`, JSON.stringify(all, null, 1)) }
  console.log(`${bad || got.length < nights.length ? `${bad} nights with faults` : 'all fine'}: ${got.reduce((s, r) => s + r.places, 0)} districts in ${got.length} nights (${((performance.now() - t0) / 1000).toFixed(0)} s)`); process.exitCode = bad || got.length < nights.length ? 1 : 0
}
