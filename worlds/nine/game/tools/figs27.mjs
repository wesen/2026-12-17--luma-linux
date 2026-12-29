// The two drawings of the sections on animals in chapter 27: six who live on the islets, as black shapes cut from their parts, and three ways to count over a square of land.
// node tools/figs27.mjs        writes them into src/ch27/food.html and near.html, between {{drawing id="…"}} and {{/drawing}}
import fs from 'node:fs'
import '../site/lib/even.js'
import { marks } from '../site/lib/islemap.js'
import { hilbert } from '../site/lib/nearby.js'
const f = v => String(+v.toFixed(1)), put = (file, id, alt, svg, caption) => { const p = new URL(`../src/ch27/${file}`, import.meta.url), s = fs.readFileSync(p, 'utf8'), text = `{{drawing id="${id}" alt="${alt}"}}\n${svg}\n--- ${caption}\n{{/drawing}}`, old = new RegExp(`\\{\\{drawing id="${id}"[\\s\\S]*?\\{\\{/drawing\\}\\}|\\{\\{${id}\\}\\}`); if (!old.test(s)) throw new Error(`${file} has no place for ${id}`); fs.writeFileSync(p, s.replace(old, () => text)) }

// #region animals
{ const who = [['dart', '20 g', 34], ['lodger', '1 kg', 36], ['gleaner', '4 kg', 40], ['fanneck', '16 kg', 62], ['lurker', '60 kg', 62], ['stalker', '81 kg', 74]], wide = 112
  const parts = who.map(([name, weight, size], i) => { const x = wide * (i + .5), k = size / 48; return `<path style="fill:var(--ink);stroke:none" transform="translate(${f(x - size / 2)} ${f(86 - size)}) scale(${+k.toFixed(3)})" d="${marks[name]}"/><text class="mid" x="${f(x)}" y="110">${name}</text><text class="mid" x="${f(x)}" y="131">${weight}</text>` })
  put('food.html', 'animals27', 'Six animals as black shapes in a row, from the lightest to the heaviest: the dart, a small flyer with two wings, the lodger under a round shell with a high point, the gleaner, a low round body with two stalks on its back, the fanneck on long legs, with a long neck, the lurker, low and with spines, with a ball on a stalk above its head, and the stalker, long and low, with bent legs and a raised tail.', `<svg viewBox="0 0 ${wide * who.length} 138">${parts.join('')}</svg>`, 'Six of those who live on our islets, and what one of them weighs. The gleaner and the lurker come in the next section.') }
// #endregion

// #region ways
{ const S = 150, G = 40, squares = [], at = (k, n, [i, j]) => [k * (S + G) + (i + .5) * S / n, (j + .5) * S / n].map(f).join(' ')
  const rows = Array.from({ length: 8 }, (_, j) => `M${at(0, 8, [0, j])}L${at(0, 8, [7, j])}`).join(''), back = Array.from({ length: 7 }, (_, j) => `M${at(0, 8, [7, j])}L${at(0, 8, [0, j + 1])}`).join('')
  squares.push(`<path class="soft dash" d="${back}"/><path d="${rows}"/>`); for (const [k, n] of [[1, 4], [2, 8]]) squares.push(`<path d="M${Array.from({ length: n * n }, (_, d) => at(k, n, hilbert(d, n))).join('L')}"/>`)
  const frames = [0, 1, 2].map(k => `<rect class="soft" x="${k * (S + G)}" y="0" width="${S}" height="${S}"/><circle class="you" cx="${at(k, k === 1 ? 4 : 8, k ? hilbert(0, k === 1 ? 4 : 8) : [0, 0]).split(' ')[0]}" cy="${at(k, k === 1 ? 4 : 8, k ? hilbert(0, k === 1 ? 4 : 8) : [0, 0]).split(' ')[1]}" r="4"/>`), words = ['row by row', 'his way after two rounds', 'after three'].map((t, k) => `<text class="mid" x="${k * (S + G) + S / 2}" y="${S + 24}">${t}</text>`)
  put('near.html', 'ways27', 'Three squares with a line that visits every small square in them. In the first one it goes from left to right, and jumps back to the left for the next row. In the second one it is a loop with corners that goes through four quarters, one after the other. In the third one each quarter is a smaller copy of the second square.', `<svg viewBox="-2 -2 ${3 * S + 2 * G + 4} ${S + 34}">${frames.join('')}${squares.join('')}${words.join('')}</svg>`, 'Three ways to count over a square of land, each beginning at the dot. His way goes through the four quarters one after the other, and in each of them it is a smaller copy of itself.') }
// #endregion
