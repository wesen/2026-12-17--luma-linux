// Compiles the pieces of a body ahead of time: node tools/skins.mjs writes site/lib/skin-bytes.js. With --check it only compares.
import fs from 'node:fs'
import { compiler, graphOf, smaller, withSlopes, wasmOf, inputsOf, copyOf } from '../site/lib/kernel.js'
import { read } from '../site/lib/read.js'
import { LEAVES, JOINS } from '../site/lib/skin-words.js'
await compiler()
const AT = ['at.x', 'at.y', 'at.z'], list = [], takes = {}
const graph = text => graphOf(text, read(text))
for (const [name, text] of Object.entries(LEAVES)) {
  const f = smaller(graph(text), { opened: true }), g = withSlopes(graph(text), AT)
  list.push({ name, f, vary: AT }, { name: name + 'S', f: g, vary: AT }); takes[name] = [inputsOf(f).filter(n => !AT.includes(n)), inputsOf(g).filter(n => !AT.includes(n))]
}
const D = { a: ['ax', 'ay', 'az'], b: ['bx', 'by', 'bz'] }
for (const [name, text] of Object.entries(JOINS)) {
  const f = smaller(graph(text), { opened: true }), g = withSlopes(graph(text), ['-', '-', '-'], D), two = inputsOf(f).includes('b')
  list.push({ name, f, vary: two ? ['a', 'b'] : ['a'] }, { name: name + 'S', f: g, vary: two ? ['a', ...D.a, 'b', ...D.b] : ['a', ...D.a] })
}
const t = performance.now(), bytes = wasmOf(list, { pages: 16 }), text = `// Written by tools/skins.mjs from skin-words.js: ${list.length} programs, ${bytes.length} bytes of WebAssembly. takes: the order in which each reads its numbers.\nexport const takes = ${JSON.stringify(takes)}\nexport const bytes = '${Buffer.from(bytes).toString('base64')}'\n`
if (process.argv.includes('--check')) { if (fs.readFileSync(new URL('../site/lib/skin-bytes.js', import.meta.url), 'utf8') !== text) { console.log('skin-bytes.js is not what tools/skins.mjs writes'); process.exit(1) } console.log('skin-bytes.js ok') }
else { fs.writeFileSync(new URL('../site/lib/skin-bytes.js', import.meta.url), text); console.log(list.length, 'programs,', bytes.length, 'bytes, in', Math.round(performance.now() - t), 'ms') }
