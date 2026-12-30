// What a visitor can read, wherever it stands: all strings of the page and of every file that it loads, held against the words of the two other worlds (oldwords.mjs).
//   node checks/words.mjs            how many there are in which file
//   node checks/words.mjs explore    all of them in the files whose name contains this
//   ALL=1 node checks/words.mjs finds     every sentence in these files, to read through them
//   BOOK=1 node checks/words.mjs     also what the library says to whoever writes programs (WRITERS in oldwords.mjs)
// A line with '// not read' at its end is left out: a message for whoever writes programs, for example.
import fs from 'node:fs'
import path from 'node:path'
import { parseAst } from 'rollup/parseAst'
import { OLD, FINE, WRITERS } from './oldwords.mjs'

const lib = 'site/lib', page = fs.readFileSync('src/nine.html', 'utf8'), there = f => fs.existsSync(`${lib}/${f}`), read = f => fs.readFileSync(`${lib}/${f}`, 'utf8')
const seen = new Set(), next = [...new Set([...page.matchAll(/lib\/([\w/-]+\.js)/g)].map(m => m[1]))]; while (next.length) { const f = next.pop(); if (seen.has(f) || !there(f)) continue; seen.add(f); for (const [, g] of read(f).matchAll(/['"`](\.\.?\/[\w./-]+\.m?js)['"`]/g)) { const file = path.normalize(path.join(path.dirname(f), g)); if (!file.startsWith('..')) next.push(file) } }



const files = [...seen].filter(f => !f.includes('vendor/') && (process.env.BOOK || process.argv[2] || !WRITERS.has(f))).sort(), want = process.argv[2], found = []
for (const f of files) {
  if (want && !f.includes(want)) continue; const text = read(f), lines = text.split('\n'), starts = [0]; for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1); const line = at => { let a = 0, b = starts.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (starts[m] <= at) a = m; else b = m - 1 } return a }
  let ast; try { ast = parseAst(text) } catch (e) { console.log(`${f}: ${e.message}`); continue }
  const strings = [], walk = (n, up) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const q of n) walk(q, up); return } if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ImportExpression') return; if (n.type === 'Literal' && typeof n.value === 'string') strings.push([n.value, n.start, up]); else if (n.type === 'TemplateLiteral') { strings.push([n.quasis.map(q => q.value.cooked ?? '').join('…'), n.start, up]); walk(n.expressions, n); return } else if (n.type === 'Property' || n.type === 'PropertyDefinition') { if (n.computed) walk(n.key, n); walk(n.value, n); return } for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k], n) }
  walk(ast.body, null)
  for (const [s, at, up] of strings) {
    const l = line(at); if (/\/\/ not read\s*$/.test(lines[l])) continue; const key = up?.type === 'Property' ? up.key?.name ?? up.key?.value : null, words = /[a-z]{2,} [a-z]/i.test(s) || /^(title|name|label|says|text|words|clue|gift|touch|why|says)$/.test(key ?? '') && /^[A-Z]/.test(s); if (!words || /[{};]|gl_|vec[234]|uniform |=>|^M-?\d|px |var\(--/.test(s)) continue
    if (process.env.ALL) { found.push({ f, l: l + 1, s, w: '' }); continue } const m = OLD.exec(s.replace(FINE, '')); if (m) found.push({ f, l: l + 1, s, w: m[1] })
  }
}
const by = new Map(); for (const q of found) by.set(q.f, [...by.get(q.f) ?? [], q])
if (want || process.env.LIST) for (const [f, list] of by) { console.log(`\n${f}`); for (const q of list) console.log(`  ${String(q.l).padStart(4)}  ${q.w ? `[${q.w}] ` : ''}${q.s.replace(/\s+/g, ' ').slice(0, 260)}`) }
console.log(`${files.length} files. ${found.length} ${process.env.ALL ? 'strings' : 'strings with words of the old world'} in ${by.size} files${want ? '' : `: ${[...by].sort((a, b) => b[1].length - a[1].length).map(([f, l]) => `${f} ${l.length}`).join(', ')}`}`)
if (found.length && !want && !process.env.ALL && !process.env.BOOK) process.exitCode = 1          // nobody shall read them
