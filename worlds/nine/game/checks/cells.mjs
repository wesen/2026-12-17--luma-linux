// What stands beside the lines of every cell of the book. The page works it out with two pieces of lab.js, and here the same two run in Node, so that no cell can complain where a reader has done nothing wrong.
// node checks/cells.mjs [words]       with words: print every answer that contains them, or all of them with a dot
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, fetched } from './run.mjs'
import { partAndPlace } from '../site/lib/judge.js'
import { compilerReady, compiler } from '../site/lib/kernel.js'

const lab = fs.readFileSync('site/lib/lab.js', 'utf8'), between = (a, b) => { const i = lab.indexOf(a), j = lab.indexOf(b, i); assert(i >= 0 && j > i, `lab.js has no ${a} any more`); return lab.slice(i, j) }
const { kindOf, stateOf, compile } = R, drawn = what => () => ({ textContent: what }), here = await fetched('island'); if (!compilerReady()) await compiler()
const describe = new Function('kindOf', 'stateOf', 'compile', 'Reverie', 'count', 'curveOf', 'curvesOf', 'shapeOf', `${between('const round = v', '// A silhouette is shown')}; return describe`)(kindOf, stateOf, compile, R, n => n.toLocaleString('en-US'), drawn('a curve'), drawn('curves'), drawn('a black shape'))
// One value, as a paragraph beside its line.
const el = () => { let line = 0; const p = { said: '', append(...v) { p.said += v.map(x => x?.textContent ?? String(x)).join('') }, style: { getPropertyValue: () => line }, classList: { add() {} } }; return new Proxy(p, { get: (o, k) => k === 'line' ? line : o[k], set: (o, k, v) => { if (k === 'line') line = v; else o[k] = v; return true } }) }
const run = (code, id, extra) => { const all = { ...R, ...here, ...extra }; let shown = null; new Function(...Object.keys(all), 'show', `{\n${code}\n}`)(...Object.values(all), (...a) => { shown = partAndPlace(...a) }); return shown }
const work = new Function('late', 'run', 'el', 'describe', `return function () {${between('  work() {', '\n}\n').replace('  work() {', '')}`)(() => false, run, (tag, { style, class: bad }) => { const p = el(); p.line = +style.match(/\d+/)[0]; p.bad = bad === 'bad'; return p }, describe)

// In these three, the reader is shown how the library answers to a mistake.
const MISTAKES = ['cell-errors', 'cell-mix', 'cell-record']
const files = [...fs.readdirSync('src').filter(f => f.endsWith('.html')).map(f => `src/${f}`), ...fs.readdirSync('src/ch27').map(f => `src/ch27/${f}`)], wanted = process.argv[2]; let cells = 0, lines = 0; const wrong = []
const warn = console.warn; console.warn = () => {}
for (const f of files) for (const [, head, body] of fs.readFileSync(f, 'utf8').matchAll(/\{\{cell([^}]*)\}\}\r?\n?([\s\S]*?)\{\{\/cell\}\}/g)) {
  const text = body.split(/\n---/)[0].replace(/^\n+|\s+$/g, ''), out = { children: [], replaceChildren() { this.children = [] }, append(p) { this.children.push(p) } }; work.call({ editor: { text }, out, id: 'cell' }); cells++; assert(out.children.length, `${f}: a cell says nothing`)
  for (const p of out.children) { lines++; if (wanted && (wanted === '.' || p.said.includes(wanted))) console.log(`${f}${head}: ${text.split('\n')[p.line]?.slice(0, 70)}  →  ${p.said.slice(0, 150)}`); if (/inShort|\[object/.test(p.said) || (p.bad || p.said === 'undefined') && !MISTAKES.includes(head.match(/id="([^"]+)"/)?.[1])) wrong.push(`${f}${head}, line ${p.line + 1}: ${p.said.slice(0, 160)}`) }
}
console.warn = warn; assert.deepEqual(wrong, []); console.log(`cells: ${cells} with ${lines} answers, and none of them complains`)
