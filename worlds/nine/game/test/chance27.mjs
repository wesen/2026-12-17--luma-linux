// Chance writes pages, and each of them is worked out as it is written, melted, and four places at a time. All three have to give the same world.
// node test/chance27.mjs [first number] [how many] [save] : a page whose worlds differ is printed. save writes the result into checks/chance27.json (a thousand pages take some minutes). Four at a time, numbers have seven digits. So a place may differ if it lies on a border, and only a few may.
import '../site/lib/melt.js'
import { atlas, downhill, farFrom } from '../site/lib/systems.js'
import { ease, told } from '../site/lib/core.js'
const WORDS = ['sea', 'sand', 'wood', 'heath'], SIZE = 48, FINE = 49
const dice = seed => { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// #region grammar
// A rule as text. Every fifth page is risky: it may draw the root of a negative number, or divide by zero. know: what stands on the page above it, by what it is. used: the names that have to stand in its brackets.
export function pageOf(seed) {
  const r = dice(seed), risky = seed % 5 === 0, pick = l => l[Math.floor(r() * l.length)], lines = [], know = { number: ['wind', 'sea'], word: [], list: [] }; let used
  const use = n => (used.add(n), n), constant = () => pick(['0', '1', '0.5', '2', '0.1', '3.7', '12', '0.25', '-1', '-3']), chance = p => r() < p
  const num = d => {
    if (d <= 0 || chance(.15)) { const k = r(); if (k < .22) return use(pick(['x', 'z'])); if (k < .4) { use('noise'); return `noise(${pick([3, 5, 9, 14, 26])}${chance(.4) ? `, ${pick([1, 2, 3])}` : ''})` } if (k < .75 && know.number.length) return use(pick(know.number)); if (k < .85 && know.list.length) { const l = use(pick(know.list)); return chance(.5) ? `${l}.near(${pick([2, 4, 6.5])})` : `Math.min(50, ${l}.far)` } return constant() }
    const k = r(), a = () => num(d - 1); return k < .3 ? `(${a()} ${pick(['+', '-'])} ${a()})` : k < .42 ? `(${a()} * ${constant()})` : k < .5 ? `(${a()} / (1 + Math.abs(${a()})))` : k < .57 ? `(${a()} / ${pick(['2', '4', '30', '3'])})` : k < .64 ? `Math.${pick(['max', 'min'])}(${a()}, ${a()})` : k < .69 ? `Math.abs(${a()})` : k < .75 ? `Math.${pick(['sin', 'cos'])}(${a()} * 0.2)`
      : risky && k < .77 ? pick([`Math.sqrt(${a()})`, `(${a()} / ${a()})`]) : k < .79 ? `Math.floor(${a()})` : k < .83 ? `Math.hypot(${a()}, ${a()})` : k < .9 ? `ease(${pick(['-6, 12', '0, 1', '8, -2', '0.2, 0.7'])}, ${a()})` : `(${yes(d - 1)} ? ${a()} : ${a()})`
  }
  const yes = d => { const k = r(); if (k < .2 && know.word.length) { const w = use(pick(know.word)); return chance(.75) ? `${w} ${pick(['===', '!=='])} '${pick(WORDS)}'` : `['${pick(WORDS)}', '${pick(WORDS)}'].includes(${w})` } if (d > 0 && k < .5) return `(${yes(d - 1)} ${pick(['&&', '||'])} ${yes(d - 1)})`; if (d > 0 && k < .57) return `!(${yes(d - 1)})`; return `${num(Math.min(d, 2) - 1)} ${pick(['<', '>', '<=', '>='])} ${num(0)}` }
  const word = d => d > 0 ? `${yes(1)} ? ${chance(.3) ? `(${word(d - 1)})` : `'${pick(WORDS)}'`} : ${word(d - 1)}` : `'${pick(WORDS)}'`
  const rule = make => { used = new Set(); let body; if (chance(.35)) { const a = num(2); know.number.push('a_'); const b = make(); know.number.pop(); used.delete('a_'); body = `{\n    const a_ = ${a}\n    ${chance(.4) ? `if (${yes(1)}) return ${make()}\n    ` : ''}return ${b}\n  }` } else { body = make(); if (body[0] === '{') body = `(${body})` } used.delete('a_'); return `({ ${[...used].join(', ')} }) => ${body}` }
  for (let k = 0, n = 4 + Math.floor(r() * 5); k < n; k++) {
    const t = r(), name = 'line' + k; if (t < .5) { lines.push(['map', name, rule(() => num(3))]); know.number.push(name) } else if (t < .72) { lines.push(['map', name, rule(() => word(1 + Math.floor(r() * 3)))]); know.word.push(name) }
    else if (t < .78) { lines.push(['map', name, rule(() => yes(2))]); know.number.push(name) } else if (t < .84 && know.number.length > 2) { const of = pick(know.number.slice(2)); lines.push(['map', name, chance(.5) ? `downhill('${of}')` : `farFrom(({ ${of} }) => ${of} > 1)`]); know.number.push(name) }
    else { lines.push(['things', name, rule(() => chance(.5) ? yes(2) : `ease(0, 1, ${num(2)})`), chance(.15) ? '{ apart: 4, best: 2 }' : `{ apart: ${pick([2, 3, 4])} }`]); know.list.push(name) }
  }
  return lines
}
// #endregion
const words = { ease, told, downhill, farFrom }, build = lines => lines.reduce((p, [kind, name, text, how = '{}']) => { const rule = new Function(...Object.keys(words), `return ${text}`)(...Object.values(words)), more = new Function(`return ${how}`)(); return kind === 'map' ? p.map(name, rule) : p.things(name, null, rule, more) }, atlas('Chance').size(SIZE, FINE).param('wind', 30, { min: 0, max: 90 }).param('sea', 1.5, { min: 0, max: 4 }))

// How many places differ, although they do not lie on a border? A place lies on a border if the page itself, as it is written, says something else there as soon as its params and its width are a millionth larger or smaller.
// Or it compares a number with itself, once out of a table and once not: 3.7 with seven digits is a little larger than 3.7. There, the rules are asked without any table (exact), and who agrees with them is right.
const far = (page, chosen, name, a, c, world) => { const near = new Uint8Array(a.v.length), other = (t, q) => a.words ? t.value(q) !== a.value(q) : Math.abs(t.v[q] - a.v[q]) > 1e-3 * (1 + Math.abs(a.v[q])); for (const e of [-2e-6, -3e-7, 3e-7, 2e-6]) { const p = { wind: 30, sea: 1.5, ...chosen }, w = page.size(SIZE * (1 + e), FINE).make({ wind: p.wind * (1 - e), sea: p.sea * (1 + e) }, { by: 'written' }), t = w.get(name); for (let q = 0; q < near.length; q++) if (other(t, q)) near[q] = 1 } let n = 0; for (let q = 0; q < near.length; q++) if (!near[q] && other(c, q)) { let e = world.exact(name, ...a.point(q)); if (typeof e === 'boolean') e = +e; if (a.words ? e !== c.value(q) : Math.abs(e - c.v[q]) > 1e-3 * (1 + Math.abs(e))) n++ } return n }

// chance(first, many): the result as numbers, and the text of every page that is wrong.
export function chance(first, many, print = console.log) {
let bad = 0, pages = 0, melted = 0, compared = 0, refused = 0; const slack = { places: 0, all: 0 }
for (let seed = first; seed < first + many; seed++) {
  // On a land that is the same on both sides, the last digit decides to which side the rain runs. So whatever hangs on it is compared in JavaScript only.
  // The same holds for a list in which one thing stands elsewhere, because two places were equally good up to the eighth digit.
  const lines = pageOf(seed), page = build(lines).seed(seed % 7), rain = new Set(); for (const l of page.lines) if (l.rule?.away?.called === 'downhill' || l.reads.some(n => rain.has(n))) rain.add(l.name); const show = why => { bad++; print(`\npage ${seed}: ${why}\n${lines.map(l => `  .${l[0]}('${l[1]}', ${l[2]}${l[3] ? ', ' + l[3] : ''})`).join('\n')}`) }
  for (const chosen of [{}, { wind: 71, sea: .4 }]) {
    const [w, js, four] = ['written', 'js', 'four'].map(by => page.make(chosen, { by })), get = (v, n) => { try { return v.get(n) } catch (e) { if (!/^E7/.test(e.code)) throw Object.assign(e, { page: seed }); return e.code } }; let stop = false
    for (const [kind, name] of lines) {
      const [a, b, c] = [w, js, four].map(v => get(v, name)); if (typeof a === 'string' || typeof b === 'string' || typeof c === 'string') { if (a !== b || typeof c === 'string' && c !== a) show(`${name} is ${typeof a === 'string' ? a : 'fine'} as written, ${typeof b === 'string' ? b : 'fine'} melted, and ${typeof c === 'string' ? c : 'fine'} four at a time`); refused++; stop = true; break }
      compared++; if (js.asked[name].melts?.length) melted++
      if (kind === 'things') { const s = l => l.map(p => `${p.id} ${p.turn} ${p.size}`), A = s(a), B = s(b), C = new Set(s(c)); if (A.join() !== B.join()) { show(`${name} stands at other places when it is melted (${a.length}, ${b.length})`); stop = true; break } if (rain.has(name)) continue; const off = A.filter(q => !C.has(q)).length + Math.abs(C.size - A.length); if (off) { rain.add(name); for (const l of page.lines) if (l.reads.some(n => rain.has(n))) rain.add(l.name) } if (off > Math.max(2, .04 * A.length)) { show(`${name}: ${off} of ${A.length} things differ four at a time`); stop = true; break } continue }
      let off = 0, wrong = -1; for (let q = 0; q < a.v.length; q++) { if (a.value(q) !== b.value(q)) { wrong = q; break } if (rain.has(name)) continue; if (a.words ? a.value(q) !== c.value(q) : Math.abs(a.v[q] - c.v[q]) > 1e-3 * (1 + Math.abs(a.v[q]))) off++ }
      if (wrong >= 0) { show(`${name} is ${b.value(wrong)} when it is melted, and ${a.value(wrong)} as written`); stop = true; break } slack.places += off; slack.all += a.v.length; if (off > .03 * a.v.length && far(page, chosen, name, a, c, w) > .01 * a.v.length) { show(`${name}: ${off} of ${a.v.length} places differ four at a time`); stop = true; break }
    }
    if (stop) break
  }
  pages++
}
return { bad, pages, compared, melted, refused, slack, says: `${pages} pages, ${compared} lines compared, ${melted} of them with others melted in, ${refused} pages without an answer somewhere, ${slack.places} of ${slack.all.toLocaleString('en-US')} places differ four at a time; ${bad} pages are wrong` }
}
if (process.argv[1]?.endsWith('chance27.mjs')) { const [first = 1, many = 200] = process.argv.slice(2).map(Number), all = chance(first, many); console.log(all.says); process.exitCode = all.bad ? 1 : 0
  if (process.argv[4] === 'save') { const { pages, compared, melted, refused, bad, slack } = all; (await import('node:fs')).writeFileSync(new URL('../checks/chance27.json', import.meta.url), JSON.stringify({ date: new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10), first, pages, compared, melted, refused, places: slack.places, all: slack.all, bad }, null, 1) + '\n') } }
