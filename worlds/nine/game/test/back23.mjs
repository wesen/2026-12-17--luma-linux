// Can every world of the book go back? Run, make a copy, run on, go back, run on again: is it the same world, to the last bit?
// node test/back23.mjs [name,name]     → checks/back23.json
import '../site/lib/even.js'
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { partAndPlace } from '../site/lib/judge.js'
await R.compiler(); R.mover.pace = Infinity          // as in a shared world: whoever learns to walk is done with it in the first step
const dir = 'src/demos/', only = process.argv[2]?.split(','), far = { at: { x: 99, y: 0, z: 99 }, on: false }, B = new Float64Array(1), U = new Uint32Array(B.buffer)
export const print = run => { let h = 2166136261; const eat = v => { B[0] = v; h = Math.imul(h ^ U[0], 16777619); h = Math.imul(h ^ U[1], 16777619) }, seen = new Set(), look = v => { if (typeof v === 'number') eat(v); else if (typeof v === 'boolean') eat(+v); else if (v && typeof v === 'object' && !(v.lines && v.part) && !seen.has(v)) { seen.add(v); if (v instanceof Map) v.forEach(look); else if (ArrayBuffer.isView(v)) v.forEach(eat); else for (const k in v) look(v[k]) } }; for (const n of run.agents) { eat(n.path.length); look(n.self) } for (const T of run.tables ?? []) for (const p of T.changes) T.data[p].forEach(eat); return h >>> 0 }
let n = 0; const bad = [], broke = []
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && (!only || only.includes(f.slice(0, -3))))) {
  const code = fs.readFileSync(dir + f, 'utf8'); if (!/\.act\(|kit\.|tables/.test(code) || /\bshare\(/.test(code)) continue; let s = null
  try { new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, b) => s = partAndPlace(a, b)); if (!s) continue; const w = s.where.state, land = w.ground ?? w.base ?? 0, g = R.compile(s.part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, budget: 200000 }); if (g.roaming?.size) continue
    const run = R.sessionFor(s, g, { height: R.reader(land), land, water: w.water ?? -Infinity }); if (!run.agents.length || run.agents.length > 600) continue; let births = 0; const { spawn, remove } = run; run.spawn = (...a) => { births++; return spawn.apply(run, a) }; run.remove = (...a) => { births++; return remove.apply(run, a) }
    const go = k => { for (let i = 0; i < k; i++) run.tick(1 / 60, far) }; go(100); const was = run.save(), h0 = print(run); births = 0; go(80); const h1 = print(run); run.back(was); const h2 = print(run); go(80); const h3 = print(run); n++; if (births) { broke.push(f + ' (comes and goes)'); continue } if (h0 !== h2 || h1 !== h3) bad.push(`${f.slice(0, -3)}${h0 !== h2 ? ' (not even back)' : ''}`) } catch (e) { broke.push(`${f} ${e.message.slice(0, 80)}`) }
}
console.log(n, 'worlds,', bad.length, 'cannot go back:', bad.join(', ')); console.log(broke.length, 'left out:', broke.join(' | ').slice(0, 1500))
if (!only) fs.writeFileSync('checks/back23.json', JSON.stringify({ date: new Date().toISOString().slice(0, 10), worlds: n, cannot: bad, leftOut: broke.map(b => String(b).slice(0, 160)) }, null, 1))
