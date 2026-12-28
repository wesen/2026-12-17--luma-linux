// What a model covers near the ground: for heights from 0.2 to 2 m, a plan of letters, one letter for each square meter. From worlds/: node studio/foot.mjs name ...
import {resolve} from 'node:path'
const {open} = await import(resolve('test/browser.mjs')), b = await open()
for (const name of process.argv.slice(2)) console.log(await b.page.evaluate(async name => {
  const R = await import('/lib/reverie.js'), C = await import('/lib/cablewood.js'), U = await import('/lib/undergrowth.js'); await R.compiler()
  const known = {...R.kit, ...R.flora, ...U.undergrown, ...C.works}, graph = R.compile(R.part('one').emit(typeof known[name] === 'function' ? known[name]() : known[name]), {seed: 11, ground: 0}), cells = new Map(); let x0 = 0, x1 = 0, z0 = 0, z1 = 0
  graph.each(n => { if (!n.shape || n.paint.marks === 'beam') return; const {position: p} = n.shape.mesh(), m = n.matrix; for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [0, 1, 2].map(q => m[q] * p[i] + m[4 + q] * p[i + 1] + m[8 + q] * p[i + 2] + m[12 + q]); if (y < .2 || y > 2) continue; const a = Math.round(x), c = Math.round(z); x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, c); z1 = Math.max(z1, c); cells.set(a + ',' + c, (cells.get(a + ',' + c) ?? 0) + 1) } })
  let s = `${name}: x ${x0}..${x1}, z ${z0}..${z1}, and 0 is marked +\n`; for (let z = z0; z <= z1; z++) { for (let x = x0; x <= x1; x++) s += x === 0 && z === 0 ? '+' : cells.has(x + ',' + z) ? '#' : '.'; s += '\n' } return s
}, name))
await b.close(); process.exit()
