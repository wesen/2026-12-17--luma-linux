// Other nights, from their number: can one walk there? Every way has ground under it, none is steeper than a stair, nobody walks in the sea, the ring comes through every region and back to where one began, and one arrives on dry ground.
//   bash /home/claude/work/heavy.sh 1200 node checks/isles.mjs 2-21          about four seconds of the processor for each number. SHAPE=ring: only this shape. MAPS=/tmp/maps draws a map of each into this folder
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { island } from '../site/lib/island.js'
const [from, to] = (process.argv[2] ?? '2-21').split('-').map(Number), shape = process.env.SHAPE ?? 'any', all = [], near = (P, x, z) => { let d = 1e9; for (const p of P) { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) d = e } return Math.sqrt(d) }
for (let seed = from; seed <= (to ?? from); seed++) {
  const t = process.cpuUsage().user, faults = []; let w = null
  try {
    w = island({ seed, shape }); const { places, tables, trails, decks } = w, H = tables.height.at, ring = trails.ring, floors = new Map(), cell = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4); for (const f of decks) { const pts = f.points ?? [f.from, f.to]; if (!pts?.[0]) continue; for (const p of pts) { const k = cell(p[0], p[2]); (floors.get(k) ?? floors.set(k, []).get(k)).push(p) } }
    for (const { key, kind, points: P } of trails.all) {
      if (kind === 'ride') continue; let wet = 0, sheer = 0, off = 0, gap = 0
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[i - 1], h = H(p.x, p.z); if (q) { const run = Math.hypot(p.x - q.x, p.z - q.z), up = Math.abs(p.y - q.y); if (run > 3.2) gap++; if (run > .25 && up / run > 1.05 && !(p.deck && q.deck && p.how === 'stair')) sheer++ }
        if (p.deck || p.under || p.on === 'shell' || p.sheer) continue; if (h < -.05) wet++; if (Math.abs(h - p.y) > 1.1 && w.region(p.x, p.z) !== 'forest') off++
      }
      for (const [n, what] of [[wet, 'points in the water'], [sheer, 'points steeper than a stair'], [off, 'points above or below the land'], [gap, 'gaps']]) if (n > (what === 'gaps' ? 0 : 2)) faults.push(`${key}: ${n} ${what} of ${P.length}`)
    }
    for (const p of places) { const d = near(ring, ...p.middle); if (!p.shell && d > .9 * p.radius) faults.push(`the ring passes ${p.key} ${d.toFixed(0)} m from its middle, and its radius is ${p.radius.toFixed(0)}`) }
    { const a = ring[0], b = ring.at(-1), d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 12) faults.push(`the ring ends ${d.toFixed(0)} m from where it began`) } const [x, z] = w.start.at; if (H(x, z) < .2) faults.push('one arrives in the water')
    if (process.env.MAPS) { fs.mkdirSync(process.env.MAPS, { recursive: true }); fs.writeFileSync(`${process.env.MAPS}/${seed}.raw`, w.drawn({ width: 420 }).px) }
  } catch (e) { faults.push(`stops: ${e.message} ${e.hint ?? ''} ${(e.stack ?? '').split('\n')[1]?.trim().replace(/file:.*lib\//, '') ?? ''}`) }
  all.push({ seed, faults }); console.log(`${String(seed).padStart(3)} ${(w?.chart?.shape ?? '').padEnd(8)} ${faults.length ? faults.join(' | ') : `fine: ${Math.round(w.ring.long)} m, ${w.trails.all.length} ways`}   ${((process.cpuUsage().user - t) / 1e6).toFixed(1)} s`)
}
const bad = all.filter(q => q.faults.length); console.log(bad.length ? `isles: ${bad.length} of ${all.length} have faults: ${bad.map(q => q.seed).join(', ')}` : `isles: fine, ${all.length} islands`); if (process.env.STRICT) assert.equal(bad.length, 0)
