// Which animals of the book can live in a table, and what stands in the way of the others? Written to checks/readable20.json.     node test/readable20.mjs
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { partAndPlace } from '../site/lib/judge.js'
import { NOBODY } from '../site/plays/crowd20.js'
await R.compiler()
const dir = 'src/demos/', rows = []; let scenes = 0
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && !/^(flyway|lake20|buds|trek)/.test(f))) {
  const code = fs.readFileSync(dir + f, 'utf8'); let shown = null; try { new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, b) => shown = partAndPlace(a, b)) } catch { continue }
  if (!shown) continue; const s = shown.where.state, land = s.ground ?? s.base ?? 0
  try { const g = R.compile(shown.part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, budget: 200000 }), run = new R.Tables(g, { height: R.reader(land), land, water: s.water ?? -Infinity, choices: { least: 1 } }); if (!run.agents.length) continue; run.tick(1 / 60, NOBODY); scenes++; for (const T of run.tables) rows.push([f, T.name, T.n, '']); for (const l of run.left) rows.push([f, l.name, l.n, l.why.replace(/\. It stands here:.*/, '')]) } catch { continue }
}
fs.writeFileSync('checks/readable20.json', JSON.stringify({ date: '2026-12-23', scenes, rows })); const many = rows.filter(r => r[2] >= 20), yes = many.filter(r => !r[3]); console.log(scenes, 'scenes,', rows.length, 'kinds in scenes,', rows.filter(r => r[2] === 1).length, 'alone;', many.length, 'with 20 or more,', yes.length, 'of them readable'); for (const r of many) console.log(r.join(' | ').slice(0, 170))
