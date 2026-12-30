// Everything in the storeroom: can it be made, is it as large as the storeroom believes, and can two operations be done to it, one after the other?
//   node checks/stock.mjs            looks                node checks/stock.mjs write      measures everything and writes site/lib/stockboxes.js
import '../site/lib/even.js'
import fs from 'node:fs'
import { stock, wrongKeys, wrongOf, itemOf, SCOPE } from '../site/lib/stock.js'
import { recordOf } from '../site/lib/wrongs.js'
import { surfacesOf } from '../site/lib/pieces.js'
import { read, write } from '../site/lib/recipe.js'
const writes = process.argv.includes('write'), faults = [], boxes = {}, keys = wrongKeys(); let n = 0
for (const g of stock()) for (const q of g.items) {
  const t = performance.now(); try {
    if (q.text) { if (!writes) { const n = surfacesOf(new Function(...Object.keys(SCOPE), `return (${q.text})`)(...Object.values(SCOPE)), 1).length; if (!n) faults.push(`${q.name} is empty`) } continue }
    const { lo, hi } = recordOf(q.make({})).box, own = [...lo, ...hi].map(v => Math.round(v * 100) / 100); boxes[q.key] = own; if (!writes && (!q.box || own.some((v, i) => Math.abs(v - q.box[i]) > .02 * Math.max(1, Math.abs(v))))) faults.push(`${q.key}: is ${own.join(' ')}, and not ${q.box?.join(' ')}. Run node checks/stock.mjs write`)
    if (!q.name || !q.says) faults.push(`${q.key} has no ${q.name ? 'sentence' : 'name'}`)
    // Two of the nine, others for every thing, and the same way as a visitor does it: through the text of a program.
    if (!writes) { const [a, b] = [keys[n % 9], keys[(n * 4 + 3) % 9]], text = `${b}(${a}(${q.key}({ seed: 2 }), { strength: 1 }), { strength: 1 })`.replace(/\(\{ seed: 2 \}\)/, 'seed' in (q.make.options ?? {}) ? '({ seed: 2 })' : '()'), r = read(text, { things: k => !!itemOf(k), wrongs: k => keys.includes(k) }); if (!r || !read(write(r), { things: k => !!itemOf(k), wrongs: k => keys.includes(k) })) faults.push(`${text} cannot be read`); const thing = r.wrongs.reduce((p, w) => wrongOf(w.name).make(p, { strength: 1 }), q.make('seed' in (q.make.options ?? {}) ? { seed: 2 } : {})), tris = surfacesOf(thing, 1).reduce((s, m) => s + m.mesh.index.length / 3, 0); if (!(tris > 0)) faults.push(`${text} is empty`); const ms = Math.round(performance.now() - t); if (ms > 1500 || tris > 120000) console.log(text.padEnd(60), Math.round(tris), 'triangles', ms, 'ms') } n++
  } catch (e) { faults.push(`${q.key}: ${e.message} ${(e.stack ?? '').split('\n')[1]?.trim() ?? ''}`) }
}
if (writes) { fs.writeFileSync(new URL('../site/lib/stockboxes.js', import.meta.url), `// How large everything in the storeroom is, as it usually is: [x, y, z of its lowest corner, x, y, z of its highest one], in meters. Written by checks/stock.mjs, and nobody else.\nexport const BOXES = {\n${Object.entries(boxes).map(([k, b]) => `  ${k}: [${b.map(v => String(v).replace(/^(-?)0\./, '$1.')).join(', ')}],`).join('\n')}\n}\n`); console.log(Object.keys(boxes).length, 'boxes') }
console.log(faults.length ? `${faults.length} faults:\n  ${faults.join('\n  ')}` : `${n} things, no faults`); process.exit(faults.length ? 1 : 0)
