// Measure the curves for the strips under the walks (site/lib/strips.js), for every scene with strip="…", or with measured="…" if its strip stands somewhere else. node tools/curves.mjs [name…]
// The numbers go into src/curves.json, so that nobody's computer has to measure what everybody sees.
import fs from 'node:fs'
import { R, source } from '../checks/run.mjs'
import { stripOf, shut } from '../site/lib/outlook.js'
const file = 'src/curves.json', old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, asked = process.argv.slice(2), out = {}
for (const f of fs.readdirSync('src').filter(f => /^ch.*\.html$/.test(f))) for (const [, , rows, files] of [...fs.readFileSync('src/' + f, 'utf8').matchAll(/\{\{demo ([^}]*?)(?:strip|measured)="([^"]+)"[^}]*?files="([^"]+)"/g)]) for (const name of files.split(',').map(q => q.split(':')[1])) {
  if (asked.length && !asked.includes(name) && old[name]) { out[name] = old[name]; continue }
  const t = performance.now(); out[name] = shut(await stripOf(...given(name), rows.split(' '))); console.log(name, rows, Math.round(performance.now() - t), 'ms')
}
function given(name) { let got; new Function(...Object.keys(R), 'show', `{${source(name)}\n}`)(...Object.values(R), (part, place) => { got = { part, place } }); return [R.stateOf(got.place).walk, got] }
fs.writeFileSync(file, '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log(Object.keys(out).length, 'programs,', fs.statSync(file).size, 'bytes')
