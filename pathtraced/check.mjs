// Is everything in the recording? Only the place on the ground counts, as the page lets small plants sink in at the edge of what one sees. Animals move, so some of their parts are always somewhere else.
// Compares it with the places that export.mjs has fetched one by one: does every copy that stands near the visitor there also stand in scenes/walk/?
//   node check.mjs [near]      near: so many meters around the visitor, 40 without a word
import { existsSync, readFileSync, readdirSync } from 'node:fs'
const HERE = new URL('scenes/', import.meta.url), near = Number(process.argv[2] ?? 40), all = new Map(), key = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20); let copies = 0
const words = f => { const b = readFileSync(f), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); return [new Uint32Array(a), new Float32Array(a)] }, put = (f, r) => { all.set(key(f[r + 3], f[r + 11]), 1); copies++ }
for (const n of readdirSync(new URL('walk/', HERE)).filter(n => n.endsWith('.bin'))) { const [u, f] = words(new URL('walk/' + n, HERE)); for (let at = 0; at < u.length;) { const k = u[at], o = at + 2; if (k === 3) for (let i = 0; i < u[o + 8]; i++) put(f, o + 9 + 16 * i); if (k === 5) for (let i = 0; i < u[o + 8]; i++) put(f, o + 9 + 25 * i); at = o + u[at + 1] / 4 } }
console.log(`${copies} copies in the recording`); let bad = 0
for (const n of readdirSync(HERE)) {
  const dir = new URL(n + '/', HERE); if (!existsSync(new URL('scene.json', dir))) continue; const { eye, meshes } = JSON.parse(readFileSync(new URL('scene.json', dir))), file = readdirSync(dir).find(f => f.endsWith('.bin') && f !== 'numbers.bin'); if (!file) continue; const [, f] = words(new URL(file, dir)), missing = {}; let seen = 0, lost = 0
  for (const m of meshes) { if (/^(land|ground|water|sky)/.test(m.label)) continue; for (let i = 0; i < m.instances; i++) { const r = m.rowsAt / 4 + 25 * i, x = f[r + 3], z = f[r + 11]; if (!(Math.hypot(x - eye[0], z - eye[2]) < near) || !f[r] && !f[r + 1] && !f[r + 2]) continue; seen++; let hit = false; for (const a of [0, -.03, .03]) for (const b of [0, -.03, .03]) hit ||= all.has(key(x + a, z + b)); if (!hit) { lost++; missing[m.label] = (missing[m.label] ?? 0) + 1 } } }
  if (seen) console.log(`${n.padEnd(12)} ${String(seen).padStart(6)} copies, ${String(lost).padStart(4)} not in the recording  ${Object.entries(missing).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e.join(' ')).join(', ')}`); bad += lost
}
