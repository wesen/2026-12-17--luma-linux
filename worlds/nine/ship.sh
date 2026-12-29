#!/bin/bash
# Puts the page of Ninety-Nine into an empty folder, so that any web server can show it, also in a folder of its own such as https://example.org/ninety-nine/. From worlds/:
#   nine/ship.sh ../tmp/ship
# In there is what the page needs, and nothing else: index.html, the library, fonts, pictures, and the licenses. Nothing is published.
# nine/game/checks/page.mjs opens the result in Chrome and in Firefox, and walks in it.
set -e
[ $# = 1 ] || { sed -n 2,5p "$0" | sed 's/^# \?//'; exit 1; }
mkdir -p "$1"; to=$(cd "$1" && pwd); [ -z "$(ls -A "$to")" ] || { echo "$to is not empty."; exit 1; }
cd "$(dirname "$0")/game"; node pack-nine.mjs page          # writes site/nine.html from src/nine.html
node --input-type=module - "$to" <<'JS'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { transformSync } from 'esbuild'
const to = process.argv[2], lib = 'site/lib', read = f => fs.readFileSync(`${lib}/${f}`, 'utf8'), put = (f, text) => { fs.mkdirSync(path.dirname(`${to}/${f}`), { recursive: true }); fs.writeFileSync(`${to}/${f}`, text) }

// Every file stays a file of its own, with all of its names. The library reads the text of its own rules, and a program that joins files gives new names to some of what stands there.
// ANY: whatever a file names comes along, also what it loads later or gives to a helper. BEFORE: only what has to be there before it can begin.
const ANY = /['"`](\.\.?\/[\w./-]+\.js)['"`]/g, BEFORE = /(?:^|[;\s}])(?:import|export)\b[^'"`;()]*['"](\.\.?\/[\w./-]+\.js)['"]/g, LATER = /import\(['"](\.\/[\w./-]+\.js)['"]\)/g
const named = (f, how) => [...read(f).matchAll(how)].map(m => path.join(path.dirname(f), m[1])).filter(g => !g.startsWith('..') && fs.existsSync(`${lib}/${g}`))
const reach = (first, how) => { const all = new Set(first); for (const f of all) for (const g of named(f, how)) all.add(g); return [...all] }
const files = reach(['nine.js'], ANY).sort(), shown = new Set(files.flatMap(f => [...read(f).matchAll(/fetch\(new URL\(['"]\.\/([\w./-]+)['"]/g)].map(m => m[1])))          // shown: somebody reads the text of this file

// Lines with nothing but a comment stay at home, but not those about a license. esbuild says whether it is still the same program. If not, the file stays as it is.
const says = text => { try { return transformSync(text, { minifyWhitespace: true, legalComments: 'none', logLevel: 'silent' }).code } catch { return null } }
const bare = f => { const text = read(f), less = text.replace(/^[ \t]*\/\/(?!.*(?:licen[sc]e|copyright|\(c\)|freely usable|`)).*\n/gim, ''), program = says(text); if (program === null) throw new Error(`${f} is no program`); return !shown.has(f) && says(less) === program ? less : text }
const texts = new Map(files.map(f => [f, bare(f)])), hash = createHash('sha256'); for (const [f, text] of texts) hash.update(f).update(text)
// Every version has a folder of its own, so that no browser mixes new files with old ones that it has kept.
const home = `lib-${hash.digest('hex').slice(0, 8)}`; for (const [f, text] of texts) put(`${home}/${f}`, text)

// A browser finds out which files it needs only after it has read those before them. So the page says it at once: first what the title needs, and when that is there, the valley.
const title = reach(['nine.js'], BEFORE), valley = reach([...named('nine.js', LATER).filter(f => f !== 'storeroom.js'), 'worker.js', ...named('worker.js', LATER)], BEFORE).filter(f => !title.includes(f))
const swap = (text, a, b) => { if (text.split(a).length !== 2) throw new Error(`the page should say '${a}' once`); return text.replace(a, () => b) }
let page = fs.readFileSync('site/nine.html', 'utf8'); page = swap(page, 'src="lib/nine.js"', `src="${home}/nine.js"`)
page = swap(page, '</head>', `${title.map(f => `<link rel="modulepreload" href="${home}/${f}">`).join('\n')}\n</head>`)
page = swap(page, '</body>', `<script type="module">addEventListener('load', () => { for (const f of '${valley.map(f => f.slice(0, -3)).join(' ')}'.split(' ')) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: '${home}/' + f + '.js', fetchPriority: 'low' })) })</script>\n</body>`)
put('index.html', page)

fs.cpSync('site/vendor', `${to}/vendor`, { recursive: true }); fs.cpSync('site/pictures', `${to}/pictures`, { recursive: true })
for (const [, f] of page.matchAll(/(fonts\/[\w-]+\.woff2)/g)) put(f, fs.readFileSync(`site/${f}`)); for (const f of ['NotoSerif', 'Literata', 'Roboto', 'JetBrainsMono', 'three', 'fdlibm']) put(`licenses/${f}.txt`, fs.readFileSync(`licenses/${f}.txt`))
for (const [, f] of page.matchAll(/(?:src|href)="(?!data:)([^"]+)"/g)) if (!fs.existsSync(`${to}/${f}`)) throw new Error(`missing: ${f}`)
const all = fs.readdirSync(to, { recursive: true }).filter(f => fs.statSync(`${to}/${f}`).isFile()), sum = g => (all.reduce((s, f) => s + g(fs.readFileSync(`${to}/${f}`)), 0) / 1e6).toFixed(1)
const kept = files.filter(f => texts.get(f) === read(f) && /^[ \t]*\/\//m.test(texts.get(f)))
console.log(`${all.length} files, ${sum(b => b.length)} MB, ${sum(b => gzipSync(b).length)} MB on their way through the net, in ${to}${kept.length ? `\nwith their comments: ${kept.join(' ')}` : ''}`)
JS
