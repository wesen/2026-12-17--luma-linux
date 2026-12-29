// Every thing of Ninety-Nine with every operation, at three strengths, fixed and alive: is every number a number, does it stand on the ground (only an eye may look out of it from below), how many triangles is it, and how long does it take?
//   node checks/wares.mjs              all of them                node checks/wares.mjs chest,cup eyed,haired
import '../site/lib/even.js'
import { compile, part, aloft, stateOf } from '../site/lib/core.js'
import { surfacesOf } from '../site/lib/pieces.js'
import { shelf } from '../site/lib/wares.js'
import '../site/lib/household.js'
import '../site/lib/wrongs.js'
import { operations, recordOf } from '../site/lib/wrongs.js'
import { LYING } from '../site/lib/laidout.js'
const [, , a = '', b = ''] = process.argv, has = (list, n) => !list || list.split(',').includes(n), faults = [], rows = [], once = aloft([[0, 0, 0]])
const look = (thing, name) => { let n = 0, low = 1e9, bad = 0; for (const { mesh: { position: P, index }, matrix: m } of surfacesOf(part('all').emit(thing, once), 1)) { n += index.length / 3; for (const v of m) if (!Number.isFinite(v)) bad++; for (let i = 0; i < P.length; i += 3) { const y = m[1] * P[i] + m[5] * P[i + 1] + m[9] * P[i + 2] + m[13]; if (!Number.isFinite(y + P[i] + P[i + 2])) bad++; else if (y < low) low = y } for (const v of index) if (!(v >= 0 && v < P.length / 3)) bad++ } if (bad) faults.push(`${name}: ${bad} numbers are none`); if (low < (/^eyed/.test(name) ? -.3 : -.045) && low > -40) faults.push(`${name}: ${low.toFixed(3)} below the ground`); return n }
for (const make of shelf()) {
  const { name } = make.about; if (!has(a, name)) continue; const row = [name, look(make(), name)]; if (!make.about.says || !make.about.numbers) faults.push(`${name} has no sentence or no numbers`)
  // Every number that one can turn, at both of its ends.
  for (const [k, v] of Object.entries(make.about.numbers)) for (const q of Array.isArray(v) ? [v[1], v[2]] : typeof v === 'boolean' ? [!v] : []) try { look(make({ [k]: q }), `${name}({ ${k}: ${q} })`) } catch (e) { faults.push(`${name}({ ${k}: ${q} }): ${e.message}`) }
  for (const op of operations()) {
    const o = op.about.name; if (!has(b, o)) continue; const t = performance.now(); let most = 0
    for (const strength of [0, .5, 1]) try { const made = op(make(), { strength }), n = look(made, `${o}(${name}, ${strength})`); most = Math.max(most, n); if (!strength && made !== make() && stateOf(made) !== stateOf(make())) faults.push(`${o}(${name}) is not the ordinary thing at 0`) } catch (e) { faults.push(`${o}(${name}, ${strength}): ${e.message} ${(e.stack ?? '').split('\n')[1]?.trim() ?? ''}`) }
    try { look(op(make()), `${o}(${name}) alive`) } catch (e) { faults.push(`${o}(${name}) alive: ${e.message} ${(e.stack ?? '').split('\n')[1]?.trim() ?? ''}`) } row.push(`${most}/${Math.round(performance.now() - t)}`)
  } rows.push(row)
}
// What lies in the Dry River says by heart how large it is (laidout.js). Is that true?
if (!a) for (const [, , row] of LYING) for (const [name, make, , , [[x0, x1], high, [z0, z1]]] of row) { if (name === 'empty') continue; const { lo, hi } = recordOf(make()).box, off = Math.max(...[[lo[0], x0], [hi[0], x1], [hi[1], high], [lo[2], z0], [hi[2], z1]].map(([p, q]) => Math.abs(p - q))); if (off > .04) faults.push(`laid ${name}: its measures are wrong by ${off.toFixed(2)} m`) }
const heads = ['', 'plain', ...operations().map(o => o.about.name).filter(n => has(b, n))]; console.log(heads.map((h, i) => h.padStart(i ? 11 : 10)).join('')); for (const r of rows) console.log(r.map((v, i) => String(v).padStart(i ? 11 : 10)).join(''))
console.log(faults.length ? `${faults.length} faults:\n  ${faults.slice(0, 60).join('\n  ')}` : 'no faults')
void compile; process.exitCode = faults.length ? 1 : 0
