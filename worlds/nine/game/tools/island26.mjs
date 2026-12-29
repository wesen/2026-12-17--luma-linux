// What the instruments of chapter 26 have to know about the island, worked out once: the ring and how far one sees from it, the net of ways, what calls from where, and a coarse map for the race.
// node tools/island26.mjs writes site/lib/island26.js and the map site/figs/map26.webp. Run it again whenever the land or the ways have changed. checks/ch26b.mjs compares.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { atlas } from '../site/lib/atlas.js'
import { calls } from '../site/lib/finds.js'
import { callers } from '../site/lib/murmurs.js'
import { drawnMap } from '../site/lib/drawnmap.js'
const world = atlas({}), H = (x, z) => world.tables.height.at(x, z), EYE = 1.6, FAR = 120, round = (v, k = 1) => Math.round(v * k) / k

// ---- Whatever hides something: the trunks and crowns of trees, high bushes, rocks. In cells of 8 meters.
const cells = new Map(), key = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8), put = b => { const r = b.r; for (let a = Math.floor((b.x - r) / 8); a <= Math.floor((b.x + r) / 8); a++) for (let c = Math.floor((b.z - r) / 8); c <= Math.floor((b.z + r) / 8); c++) { const k = a * 1000 + c; (cells.get(k) ?? cells.set(k, []).get(k)).push(b) } }
for (const l of world.grown.layers) for (let i = 0; i < l.rows.length; i += 10) {
  const [x, y, z, , , , k, form] = l.rows.subarray(i, i + 10), look = l.looks[form] ?? l.looks[0], top = look.top * k, crown = look.crown * k; if (l.size === 'cover' || l.size === 'hanging' || top < 1.2) continue
  if (l.size === 'giant' || l.size === 'tree') { put({ x, z, r: Math.max(.2, (look.foot || look.thick) * k), low: y - 1, high: y + top * .6 }); put({ x, z, r: crown * .8, low: y + top * .45, high: y + top }) } else put({ x, z, r: crown * .7, low: y - 1, high: y + top * .9 })
}
// Can one see from here to there? The land, and what stands on it.
export function sees([ax, ay, az], [bx, by, bz]) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5), ux = (bx - ax) / d, uz = (bz - az) / d; let last = null
  for (let i = 1; i < n; i++) {
    const s = i * d / n, x = ax + ux * s, z = az + uz * s, y = ay + (by - ay) * s / d; if (H(x, z) > y) return s
    const k = key(x, z); if (k !== last) { last = k; for (const b of cells.get(k) ?? []) { const t = (b.x - ax) * ux + (b.z - az) * uz; if (t < 1 || t > d - 1) continue; if (Math.abs((b.x - ax) * uz - (b.z - az) * ux) > b.r) continue; const h = ay + (by - ay) * t / d; if (h > b.low && h < b.high) return Math.max(t - b.r, .5) } }
  }
  return Infinity
}
const AXIS = [[0, 45, 0], [2, 60, 2], [4, 76, 4]], shellFrom = (x, y, z) => Math.hypot(x, z) < 62 || AXIS.some(p => { const s = sees([x, y, z], p); if (s === Infinity) return true; const d = Math.hypot(p[0] - x, p[2] - z); return Math.hypot(x + (p[0] - x) * s / d, z + (p[2] - z) * s / d) < 50 })          // whatever stops the look that near the middle is the shell itself
const around = (x, y, z) => { let sum = 0; const n = 32; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, far = sees([x, y, z], [x + FAR * Math.sin(a), y, z + FAR * Math.cos(a)]); sum += Math.min(FAR, far) } return sum / n }

// ---- The ring, one point for every three seconds: where, how far one sees on the average of all directions, the region, and whether one sees the shell.
const { ring } = world, regions = world.regions.map(r => r.key), walk = []
for (let s = 0; s <= ring.seconds; s += 3) { const [x, z] = ring.at(s), y = (ring.high(s) ?? H(x, z)) + EYE, on = Math.hypot(x, z) < 52 && y > 14; walk.push([round(x, 10), round(z, 10), Math.round(around(x, y, z)), regions.indexOf(world.region(x, z)), +(on || shellFrom(x, y, z))]) }

// ---- The ways, with as few points as possible: whatever lies less than a meter beside the straight line can go.
const thin = (list, most) => { if (list.length < 3) return list; const [a, b] = [list[0], list.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; let far = 0, at = 0; list.forEach((p, i) => { const d = l < .5 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l; if (d > far) { far = d; at = i } }); return far < most ? [a, b] : [...thin(list.slice(0, at + 1), most).slice(0, -1), ...thin(list.slice(at), most)] }
const ways = world.ways.map(w => ({ kind: w.kind === 'ride' ? 'trodden' : w.kind, ring: w.ring, says: w.clue ?? '', points: thin(w.points.map(p => [p[0], p[2]]), .8).map(p => p.map(v => round(v, 10))) }))

// ---- What calls: for points eight meters apart, off the trodden ways.
const things = [...world.wonders.map(w => ({ key: w.key, at: [w.at[0], w.at.at(-1)], high: w.high, near: w.near })), ...callers(world), ...world.murmurs], sight = (x, z) => world.region(x, z) === 'forest' ? 24 : 200, list = [], index = new Map(), of = (c, what) => { const id = what + c.key; if (!index.has(id)) { const t = what === 'find' ? world.finds.find(f => f.key === c.key) : things.find(f => f.key === c.key), at = t.at.length > 2 ? [t.at[0], t.at[2]] : t.at; index.set(id, list.length); list.push([...at.map(v => round(v, 10)), what === 'find' ? c.by : world.wonders.some(w => w.key === c.key) ? 'landmark' : 'sign']) } return index.get(id) }
const STEP = 8, SIDE = 27, near = (x, z) => { let d = 99; for (const w of ways) if (w.kind === 'trodden') for (let i = 1; i < w.points.length; i++) { const [a, b] = [w.points[i - 1], w.points[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-6, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)); d = Math.min(d, Math.hypot(a[0] + t * (b[0] - a[0]) - x, a[1] + t * (b[1] - a[1]) - z)) } return d }
const wild = []; let asked = 0, answered = 0
for (let b = -SIDE; b <= SIDE; b++) for (let a = -SIDE; a <= SIDE; a++) { const x = a * STEP, z = b * STEP; if (!world.region(x, z) || H(x, z) < .1 || world.tables.wet.at(x, z) > .5) { wild.push(0); continue } const got = calls({ at: [x, z], finds: world.finds, wonders: things, height: H, sight, within: 40 }).slice(0, 5).map(c => [of(c, c.what), Math.round(c.far)]); if (near(x, z) > 10) { asked++; answered += got.length > 0 } wild.push(got.length ? got.flat() : -1) }

// ---- A coarse map for the race: cells of six meters. Can one walk there, how far does one see, does one see the shell, and where does the water flow?
const CELL = 6, N = 72, half = N * CELL / 2, digit = v => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.max(0, Math.min(35, Math.round(v)))]; let land = '', open = '', shell = '', high = ''
const wayOf = (x, z) => world.ways.some(w => w.kind !== 'hidden' && w.points.some(p => Math.hypot(p[0] - x, p[2] - z) < 3.4))
for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
  const x = (a + .5) * CELL - half, z = (b + .5) * CELL - half, y = H(x, z), steep = Math.hypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4, on = wayOf(x, z), wet = world.tables.wet.at(x, z), dry = world.region(x, z) && y > -.5
  const walks = on || dry && steep < 1.05 && Math.hypot(x, z) > 40; land += !walks ? '#' : on ? 'w' : wet > .4 ? '~' : '.'; open += walks ? digit(around(x, y + EYE, z) / 4) : '0'; shell += walks && shellFrom(x, y + EYE, z) ? '1' : '0'; high += Math.max(0, Math.min(1295, Math.round((y + 1) * 5))).toString(36).padStart(2, '0')
}
const streams = world.flows.streams.map(s => thin(s.points.map(p => [p[0], p[2]]), 1).map(p => p.map(v => round(v, 1)))), village = world.wonders.find(w => w.key === 'village').at, top = walk.reduce((q, p, i) => (ring.high(3 * i) ?? 0) > q[1] ? [i, ring.high(3 * i)] : q, [0, 0])
const facts = { seed: world.seed, seconds: Math.round(ring.seconds), meters: Math.round(ring.long), ways: ways.length, all: Math.round(world.ways.reduce((n, w) => n + w.points.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - w.points[i][0], p[2] - w.points[i][2]), 0), 0)), forks: world.forks.length, finds: world.finds.length, wonders: world.wonders.length, plants: world.grown.layers.reduce((n, l) => n + l.rows.length / 10, 0), kinds: new Set(world.grown.layers.map(l => l.name)).size, top: 3 * top[0], high: Math.round(top[1]), sees: Math.round(100 * walk.filter(p => p[4]).length / walk.length), calls: Math.round(100 * answered / asked), village: [village[0], village.at(-1)].map(v => round(v, 10)), start: walk[0].slice(0, 2) }
fs.writeFileSync('site/lib/island26.js', `// Written by tools/island26.mjs. Do not change it by hand.
export const facts = ${JSON.stringify(facts)}
// Along the ring, every three seconds: x, z, how far one sees, the region, does one see the shell?
export const regions = ${JSON.stringify(world.regions.map(r => [r.key, r.title, r.color, r.at.map(v => Math.round(v))]))}
export const ring = ${JSON.stringify(walk)}
export const ways = ${JSON.stringify(ways)}
export const streams = ${JSON.stringify(streams)}
// What one notices from points of the wild land that lie ${STEP} meters apart, from ${-SIDE * STEP} to ${SIDE * STEP}: 0 is no land, -1 is silence, otherwise a number of the list and how far it is, again and again.
export const signs = ${JSON.stringify(list)}
export const wild = { step: ${STEP}, side: ${SIDE}, list: ${JSON.stringify(wild)} }
// Cells of ${CELL} meters: # nobody walks there, w a way, ~ water; how far one sees, in steps of four meters; whether one sees the shell; how high it is, with two characters for each cell, in steps of 20 centimeters.
export const grid = { cell: ${CELL}, n: ${N}, land: '${land}', open: '${open}', shell: '${shell}', high: '${high}' }
`)
if (!process.env.DATA) { const bare = new Proxy(world, { get: (o, k) => k === 'trails' ? { ring: [], all: [] } : Reflect.get(o, k, o) }), m = drawnMap(bare, { width: 1000 }); fs.writeFileSync('/tmp/map26.raw', m.px); execFileSync('python3', ['-I', '-c', `from PIL import Image; Image.frombytes('RGBA',(1000,1000),open('/tmp/map26.raw','rb').read()).convert('RGB').save('site/figs/map26.webp',quality=80,method=6)`]) }
console.log(JSON.stringify(facts), fs.statSync('site/lib/island26.js').size, 'bytes', fs.statSync('site/figs/map26.webp').size, 'bytes for the map')
