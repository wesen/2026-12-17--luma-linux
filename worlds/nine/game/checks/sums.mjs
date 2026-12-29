// Does every small calculation in the text come out, with the numbers as they are printed there? "16 / 3 = 5.33", "2 · 2 · 2 = 8", "20 × 0.7⁸ = 1.15"
// node checks/sums.mjs [part of a file's name]       with a name: print what has been found
import assert from 'node:assert/strict'
import fs from 'node:fs'
const N = '\\d[\\d,]*(?:\\.\\d+)?(?:\\^\\d+)?', UNIT = '(?:\\s?(?:kg|km|ms|MB|GB|g|m|s|h|%)(?![\\w]))?', OP = '\\s*[/·×*+−–-]\\s*'
const RE = new RegExp(`(?<![\\w.,^])((?:[−-]\\s?)?${N}(?:${UNIT}${OP}${N})+)${UNIT}\\s*=\\s*([−-]?\\d[\\d,]*(?:\\.\\d+)?)(?![\\w^])`, 'g')
// Listings are programs and have checks of their own. A cell of a table ends where the next one begins.
const told = html => html.replace(/\{\{(js|cell)[^}]*\}\}[\s\S]*?\{\{\/\1\}\}/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<(\/td|\/th|\/p|\/li|\/tr|br)[^>]*>/g, ' | ').replace(/<sup>(\d+)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&minus;/g, '−').replace(/`/g, '')
// Only whole calculations: what stands before must not belong to it, such as "π ×" or "(13 − 10) /", and neither what comes after, such as "− 20 × t".
const whole = (text, m) => !/[·×*/+√^(=−-]\s*$|\)\s*$/.test(text.slice(0, m.index)) && !/^\s*[·×*/+−-]\s*[\w(]/.test(text.slice(m.index + m[0].length))
export const sums = html => { const text = told(html); return [...text.matchAll(RE)].filter(m => whole(text, m)).map(m => { const v = new Function('return ' + m[1].replace(/,/g, '').replace(/[a-zA-Z%]/g, '').replace(/[·×]/g, '*').replace(/[−–]/g, '-').replace(/\^/g, '**'))(), end = m[2].replace(/,/g, '').replace('−', '-'), half = .5 * 10 ** -(end.split('.')[1] ?? '').length; return { said: m[0], v, right: Math.abs(v - end) <= half + 1e-9 } }) }

const OPEN = []          // a calculation that does not come out, and that somebody still has to look at
const files = [...fs.readdirSync('src').filter(f => f.endsWith('.html')).map(f => `src/${f}`), ...fs.readdirSync('src/ch27').map(f => `src/ch27/${f}`)], wanted = process.argv[2], wrong = []; let n = 0
for (const f of files) for (const { said, v, right } of sums(fs.readFileSync(f, 'utf8'))) { n++; if (wanted && f.includes(wanted)) console.log(`${f}: ${said}   (${+v.toPrecision(6)})`); if (!right && !OPEN.includes(said)) wrong.push(`${f}: ${said}, and it is ${+v.toPrecision(5)}`) }
assert.equal(sums('<td>20 / 5.3 = 3.75</td>')[0].right, false); assert.deepEqual(wrong, []); assert(n > 150); console.log(`sums: ${n} calculations in the text, and every one of them comes out`)
