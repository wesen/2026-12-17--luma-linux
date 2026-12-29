// Is a swarm in a table still the same swarm? Distances between twins, and what a swarm is like, for many seeds. Kept in checks/alike20.json.     node test/alike20.mjs
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { swarm, NOBODY } from '../site/plays/crowd20.js'
import { Together, Tables } from '../site/lib/tables.js'
await R.compiler()
const HERE = 'checks/alike20.json', out = fs.existsSync(HERE) ? JSON.parse(fs.readFileSync(HERE)) : {}, keep = (name, v) => { out[name] = v; fs.writeFileSync(HERE, JSON.stringify(out, null, 1)); console.log(name, JSON.stringify(v)) }, only = process.argv[2]?.split(',')
const make = (Kind, n = 160, { seed, without = [], ...how } = {}) => { const [part, where] = swarm(R, n, how), s = where.state, land = s.ground ?? s.base ?? 0; return new Kind(R.compile(part, { seed: seed ?? s.seed, ground: land, habitat: s.habitat, budget: 1e6 }), { height: R.reader(land), land, water: -Infinity, choices: { without } }) }
const rows = run => { const T = run.tables?.find(t => t.name === 'dart'); if (T) { const d = T.data; return Array.from({ length: T.n }, (_, i) => ({ x: d['at.x'][i], y: d['at.y'][i], z: d['at.z'][i], vx: d['velocity.x'][i], vy: d['velocity.y'][i], vz: d['velocity.z'][i] })) } return run.graph.find('dart').map(({ self: { at: a, velocity: v } }) => ({ x: a.x, y: a.y, z: a.z, vx: v.x, vy: v.y, vz: v.z })) }
const gap = (a, b) => { const A = rows(a), B = rows(b), d = A.map((p, i) => Math.hypot(p.x - B[i].x, p.y - B[i].y, p.z - B[i].z)); return { most: Math.max(...d), mean: d.reduce((p, q) => p + q) / d.length } }
const part1 = (a, b, seconds) => { const list = []; for (let k = 1; k <= seconds * 60; k++) { a.tick(1 / 60, NOBODY); b.tick(1 / 60, NOBODY); if (k % 30 === 0) list.push([k / 60, +gap(a, b).mean.toPrecision(3), +gap(a, b).most.toPrecision(3)]) } return list }
// What is a swarm like? Mean speed, distance to the nearest one, distance to the tower, and how much they agree about the direction.
const like = run => { const P = rows(run); let speed = 0, near = 0, tower = 0, a = 0, b = 0, c = 0; for (const p of P) { const v = Math.hypot(p.vx, p.vy, p.vz) || 1; speed += v; a += p.vx / v; b += p.vy / v; c += p.vz / v; tower += Math.hypot(p.x - 1.6, p.z + 2); let d = Infinity; for (const q of P) if (q !== p) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); near += d } const n = P.length; return [speed / n, near / n, tower / n, Math.hypot(a, b, c) / n] }
const over = (Kind, how) => { const all = []; for (let seed = 1; seed <= 12; seed++) { const run = make(Kind, 160, { ...how, seed }), sum = [0, 0, 0, 0]; let n = 0; for (let k = 1; k <= 1500; k++) { run.tick(1 / 60, NOBODY); if (k > 300 && k % 10 === 0) { like(run).forEach((v, i) => { sum[i] += v }); n++ } } all.push(sum.map(v => v / n)) } const mean = [0, 1, 2, 3].map(i => all.reduce((p, q) => p + q[i], 0) / all.length), spread = [0, 1, 2, 3].map(i => Math.sqrt(all.reduce((p, q) => p + (q[i] - mean[i]) ** 2, 0) / (all.length - 1) / all.length)); return { mean: mean.map(v => +v.toPrecision(4)), error: spread.map(v => +v.toPrecision(2)) } }
// How many pairs have another answer to 'nearer than 1.5?' or 'nearer than 3?' in the second swarm
const answers = (a, b) => { const A = rows(a), B = rows(b), far = (P, i, j) => Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y, P[i].z - P[j].z); let n = 0; for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) { const p = far(A, i, j), q = far(B, i, j); if (p < 1.5 !== q < 1.5 || p < 3 !== q < 3) n++ } return n }
const JOBS = {
  // The same two programs for a whole minute
  minute: () => { const a = make(Together), b = make(Tables, 160, { without: ['four at once'] }); return part1(a, b, 60).filter(([t]) => t % 5 === 0) },
  // The same table with its rows turned around: the last flyer stands in the first row
  turned: () => { const a = make(Tables), b = make(Tables); b.agents.reverse(); const list = []; for (let k = 1; k <= 1200; k++) { a.tick(1 / 60, NOBODY); b.tick(1 / 60, NOBODY); if (k % 150) continue; const A = rows(a), B = rows(b).reverse(), d = A.map((p, i) => Math.hypot(p.x - B[i].x, p.y - B[i].y, p.z - B[i].z)); list.push([k / 60, +Math.max(...d).toPrecision(3)]) } return list },
  // A nudge of a thousandth of a millimeter: how much farther apart are twins after three seconds than after one, and has any pair of neighbors another answer by then?
  slowly: () => { const a = make(Tables, 160, { without: ['four at once'] }), b = make(Tables, 160, { without: ['four at once'] }); a.tick(1 / 60, NOBODY); b.tick(1 / 60, NOBODY); b.tables[0].data['at.x'][80] += 1e-6; const list = []; for (let k = 1; k <= 360; k++) { a.tick(1 / 60, NOBODY); b.tick(1 / 60, NOBODY); if (k % 30 === 0) list.push([k / 60, +gap(a, b).mean.toPrecision(3), answers(a, b)]) } return list },
  sixtyfour: () => { const a = make(Together), b = make(Tables, 160, { without: ['four at once'] }); return part1(a, b, 10).at(-1) },
  thirtytwo: () => part1(make(Tables, 160, { without: ['four at once'] }), make(Tables), 20),
  nudged: () => { const a = make(Tables, 160, { without: ['four at once'] }), b = make(Tables, 160, { without: ['four at once'] }); a.tick(1 / 60, NOBODY); b.tick(1 / 60, NOBODY); b.tables[0].data['at.x'][80] += 1e-6; return part1(a, b, 20) },
  twice: () => { const a = make(Tables), b = make(Tables); return part1(a, b, 20).at(-1) },
  neighbors: () => { const r = {}; for (const n of [160, 1000, 5000]) { const run = make(Tables, n); let all = 0; for (let k = 0; k < 120; k++) run.tick(1 / 60, NOBODY); const P = rows(run); for (const p of P) for (const q of P) if (p !== q && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 3) all++; r[n] = +(all / n).toFixed(1) } return r },
  tablesLike: () => over(Tables, {}), togetherLike: () => over(Together, {}), looserLike: () => over(Tables, { same: .5 }), widerLike: () => over(Tables, { room: 2 }),
}
for (const [name, f] of Object.entries(JOBS)) if (!only || only.includes(name)) keep(name, f())
