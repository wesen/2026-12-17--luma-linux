// The page of Ninety-Nine: dist-nine/ holds index.html, the fonts, and the library in as few files as possible. Nothing of the book goes along.
// node pack-nine.mjs          writes site/nine.html (to try it out) and dist-nine/ (to publish); with the word page only the first one
import fs from 'node:fs'
import path from 'node:path'
import { powers } from './site/lib/exact.js'
import { COVER } from './site/lib/ninelook.js'
import { COVER as WORDS_ } from './site/lib/underwords.js'
import * as INKS from './site/lib/inkpen.js'

const from = 'site', to = 'dist-nine', lib = path.resolve(from, 'lib'), page = fs.readFileSync('src/nine.html', 'utf8').replace('/*COVER*/', () => COVER.trim()).replace(/\{\{(\w+)\}\}/g, (_, k) => WORDS_[k] ?? INKS[k]);          // the words stand in underwords.js, the styles in ninelook.js, the colors in inkpen.js
 if (process.argv[2] === 'page') { fs.writeFileSync(`${from}/nine.html`, page); process.exit(0) } fs.writeFileSync(`${from}/nine.html`, page)
const { rollup } = await import('rollup'); fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(`${to}/lib`, { recursive: true }); fs.writeFileSync(`${to}/index.html`, page)

// The browsers round a ** b in different ways, so the library says Math.pow(a, b), for which there is a function of its own (exact.js).
const evenly = (code, file) => /\/lib\/[\w-]+\.js$/.test(file) && !file.endsWith('/exact.js') ? powers(code) : code
// What the page asks for by name stays a file of its own: its own program, and whatever is loaded later or in a worker. Everything else is joined.
const there = f => fs.existsSync(`${lib}/${f}`), read = f => fs.readFileSync(`${lib}/${f}`, 'utf8'), named = new Set([...page.matchAll(/lib\/([\w-]+\.js)/g)].map(m => m[1])), whole = new Set(), seen = new Set(), next = [...named], call = f => { if (there(f)) { named.add(f); next.push(f) } }
while (next.length) {
  const f = next.pop(); if (seen.has(f)) continue; seen.add(f)
  for (const [, how, g] of read(f).matchAll(/(import\(|fetch\(new URL\(|new URL\()?\s*['"`](\.\.?\/[\w./-]+\.m?js)['"`]/g)) { const file = path.normalize(path.join(path.dirname(f), g)); if (file.startsWith('..') || !there(file)) continue; if (how) call(file); else next.push(file); if (how?.startsWith('fetch')) whole.add(file) }
}
for (const f of whole) for (const [, g] of read(f).matchAll(/from ['"]\.\/([\w-]+\.js)['"]/g)) call(g)
const full = (f, by) => path.isAbsolute(f) || !by ? f : path.resolve(path.dirname(by), f), outside = f => f.includes('/vendor/') || whole.has(path.relative(lib, f)), SMALL = { transform: (code, id) => ({ code: evenly(code, id), map: null }), name: 'evenly' }
const made = await rollup({ input: Object.fromEntries([...named].filter(f => !whole.has(f)).map(f => [f.slice(0, -3), `${lib}/${f}`])), plugins: [SMALL], preserveEntrySignatures: 'allow-extension', external: (f, by) => outside(full(f, by)), onwarn: w => { if (!['CIRCULAR_DEPENDENCY', 'UNUSED_EXTERNAL_IMPORT'].includes(w.code)) throw new Error(w.message) } })
const { output } = await made.write({ dir: `${to}/lib`, format: 'es', entryFileNames: '[name].js', chunkFileNames: 'with-[name].js', paths: f => (f.includes('/vendor/') ? '../vendor/' : './') + path.basename(f) }); await made.close(); for (const f of whole) fs.copyFileSync(`${lib}/${f}`, `${to}/lib/${f}`)
// Three.js, the fonts, and their licenses.
fs.cpSync(`${from}/vendor`, `${to}/vendor`, { recursive: true }); fs.mkdirSync(`${to}/fonts`); for (const [, f] of page.matchAll(/fonts\/([\w-]+\.woff2)/g)) fs.copyFileSync(`${from}/fonts/${f}`, `${to}/fonts/${f}`)
fs.cpSync(`${from}/pictures`, `${to}/pictures`, { recursive: true }); fs.mkdirSync(`${to}/licenses`); for (const f of ['NotoSerif.txt', 'Literata.txt', 'Roboto.txt', 'JetBrainsMono.txt', 'three.txt', ...fs.existsSync('licenses/fdlibm.txt') ? ['fdlibm.txt'] : []]) fs.copyFileSync(`licenses/${f}`, `${to}/licenses/${f}`)
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])

const all = walk(to); console.log(`${all.length} files, ${(all.reduce((s, f) => s + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB in ${to}/, ${output.length + whole.size} of them the library`); if (all.length > 500) throw new Error('too many files for one version')
for (const f of new Set([...page.matchAll(/(?:src|href)="((?:fonts|lib)\/[^"]+)"/g)].map(m => m[1]))) if (!fs.existsSync(`${to}/${f}`)) throw new Error(`missing: ${f}`)
{ const about = page.match(/name="claude:search" content="([^"]+)"/)[1]; if (about.length > 600) throw new Error('the description of the page is too long') }
// Words of the book that a visitor could still read. They do no harm to the program, so this only counts them, with the files in which they stand: WORDS=1 node pack-nine.mjs lists them.
{
  const WORDS = /\b(island|islands|sea|the Whorl|chapter|chapters|book|sun|moon|beach|shore|sky)\b/i, found = new Map(); for (const f of fs.readdirSync(lib).filter(f => f.endsWith('.js') && seen.has(f))) for (const l of read(f).split('\n')) { if (/^\s*\/\//.test(l)) continue; for (const m of l.replace(/\s\/\/ .*$/, '').matchAll(/(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) if (/ /.test(m[2]) && !/[{};=<>]|\$\{/.test(m[2]) && WORDS.test(m[2])) (found.get(f) ?? found.set(f, []).get(f)).push(m[2]) }
  console.log(`words of the book in ${found.size} files: ${[...found].sort((a, b) => b[1].length - a[1].length).slice(0, 14).map(([f, l]) => `${f} ${l.length}`).join(', ')}`); if (process.env.WORDS) for (const [f, l] of found) for (const w of l) console.log(`${f}: ${w}`)
}
