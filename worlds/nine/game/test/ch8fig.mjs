// The drawings of chapter 8 are worked out from the library, so that they cannot disagree with it.
// node test/ch8fig.mjs   writes them into src/ch8.html, in place of the old ones.
import fs from 'node:fs'
import { silhouette, wonders } from '../site/lib/reverie.js'
const f = 'src/ch8.html', ten = [
  ['village', 'guests', 'An old wheel with houses in its rim, held by two trees'], ['choir', 'nave', 'Two rows of bowed stalks in a lake'], ['two', 'repeat', 'Two giant skeletons that lean on each other'],
  ['doors', 'repeat', 'A pointed shell with a lit door on every turn'], ['note', 'repeat', 'A horn with strings'], ['down', 'room', 'A pit with a spiral way and a ring of stones'],
  ['flower', 'hour', 'A dry flower as high as a house'], ['garden', 'hour', 'A piece of meadow that hangs below a float'], ['ship', 'guests', 'A ship that trees have lifted'], ['eye', 'look', 'A tree that divides and closes again']]
const n = v => +v.toFixed(1)

// Black squares, joined along each row.
const cells = (s, x, y, size) => { const c = size / s.cells; let d = ''; s.rows.forEach((row, j) => { for (let i = 0; i < row.length;) { if (row[i] !== '#') { i++; continue } let k = i; while (row[k] === '#') k++; d += `M${n(x + i * c)} ${n(y + j * c)}h${n((k - i) * c)}v${n(c + .15)}h${n(-(k - i) * c)}z`; i = k } }); return d }
// Black shapes stand on light paper in both themes, because the reader counts black squares.
const ink = 'style="fill:#1d1838;stroke:none"', paper = 'style="fill:#fffdf4;stroke:none"'

// A table with a row for each landmark: its black shape, its name, its name in programs, and what it is.
const table = () => {
  const row = ([name, section, what]) => `<tr><td><svg viewBox="-3 -3 50 50" width="48" height="48" role="img" aria-label="The black shape of ${wonders[name]().title}"><rect x="-3" y="-3" width="50" height="50" ${paper}/><path ${ink} d="${cells(silhouette(wonders[name](), { cells: 44 }), 0, 0, 44)}"/></svg></td><td><a href="#${section}">${wonders[name]().title}</a><br><span style="white-space:nowrap">\`wonders.${name}()\`</span></td><td>${what}</td></tr>`
  return `<!--ten--><table class="ten">
<thead><tr><th>Shape</th><th>Name, also in programs</th><th>What it is</th></tr></thead>
<tbody>
${ten.map(row).join('\n')}
</tbody>
</table><!--/ten-->`
}

export const GATE = ['.###.', '##.##', '#...#', '#...#', '#...#'], TREE = ['.###.', '#####', '..#..', '..#..', '..#..']
const grids = () => {
  const c = 19, sheet = x => `<rect x="${x}" y="34" width="${5 * c}" height="${5 * c}" ${paper}/>`, net = x => `<path class="soft" style="stroke:#5b5478" d="${[0, 1, 2, 3, 4, 5].map(k => `M${x} ${34 + k * c}h${5 * c}M${x + k * c} 34v${5 * c}`).join('')}"/>`
  const fill = (x, test, style) => { let d = ''; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (test(i, j)) d += `M${x + i * c} ${34 + j * c}h${c}v${c}h${-c}z`; return `<path style="${style}" d="${d}"/>` }
  const a = (i, j) => GATE[j][i] === '#', b = (i, j) => TREE[j][i] === '#', dark = 'fill:#1d1838;stroke:none', red = 'fill:#d23a22;stroke:none'
  const A = silhouette(GATE), B = silhouette(TREE), only = [...Array(25).keys()].filter(q => a(q % 5, q / 5 | 0) !== b(q % 5, q / 5 | 0)).length, either = [...Array(25).keys()].filter(q => a(q % 5, q / 5 | 0) || b(q % 5, q / 5 | 0)).length
  return `{{drawing alt="Three grids of five by five squares. A gate, a tree with a trunk, and both on top of each other. In the third grid, ten red squares belong to only one of them, and seven black ones to both."}}
<svg viewBox="0 0 600 142"><text x="20" y="20">gate: ${A.black}</text>${sheet(20)}${fill(20, a, dark)}${net(20)}<text x="170" y="20">tree: ${B.black}</text>${sheet(170)}${fill(170, b, dark)}${net(170)}<text x="320" y="20">both</text>${sheet(320)}${fill(320, (i, j) => a(i, j) && b(i, j), dark)}${fill(320, (i, j) => a(i, j) !== b(i, j), red)}${net(320)}<text x="432" y="66">only one: ${only}</text><text x="432" y="90">at least one: ${either}</text><text x="432" y="118">${only} / ${either} = ${(only / either).toFixed(2)}</text></svg>
--- Two shapes on a grid of 5 × 5 squares, and how different they are. Red squares belong to only one of the two.
{{/drawing}}`
}

const line = () => {
  // 100 meters are 520 units wide, and heights are drawn twice as large as distances.
  const X = d => 34 + d * 5.2, Y = h => 178 - h * 5.2
  const high = d => 9.6 * Math.exp(-(((d - 40) / 8) ** 2)) + 2 / (1 + Math.exp(-(d - 80) / 4))
  const ground = 'M' + Array.from({ length: 54 }, (_, k) => `${n(X(2 * k))} ${n(Y(high(2 * k)))}`).join('L')
  return `{{drawing alt="A cut through the land. An eye on the left, a hill in the middle and a tower on the right. A straight red line runs from the eye over the top of the hill and meets the tower near its tip. Only the piece of the tower above the line is visible."}}
<svg viewBox="0 0 620 214"><path class="tint" d="${ground}V${Y(-2)}H${X(0)}z"/><path d="${ground}"/><path style="fill:var(--ink);stroke:none" d="M${X(97)} ${Y(2)}L${X(99.2)} ${Y(26)}h${1.6 * 5.2}L${X(103)} ${Y(2)}z"/><path style="fill:#ff8fb4;stroke:none" d="M${X(98.8)} ${Y(21.6)}L${X(99.2)} ${Y(26)}h${1.6 * 5.2}L${X(101.2)} ${Y(21.6)}z"/><line class="red" x1="${X(0)}" y1="${Y(1.6)}" x2="${X(98.8)}" y2="${Y(21.6)}"/><circle class="you" cx="${X(0)}" cy="${Y(1.6)}" r="6"/><path class="soft dash" d="M${X(40)} ${Y(9.6)}V${Y(-2)}M${X(100)} ${Y(2)}V${Y(-2)}"/><text x="12" y="${Y(1.6) - 14}">1.6</text><text class="mid" x="${X(40)}" y="${Y(9.6) - 16}">9.6</text><text class="mid" x="${X(40)}" y="206">40 m</text><text class="mid" x="${X(100)}" y="206">100 m</text><text class="end" x="${X(96.6)}" y="${Y(21.6) - 14}">21.6</text><text x="${X(102.4)}" y="${Y(24)}">4.4</text></svg>
--- One hill hides 82 of 100 parts of a tower. Heights are in meters. The pink piece above the line is all that can be seen.
{{/drawing}}`
}

if (process.argv[1]?.endsWith('ch8fig.mjs')) {
  let s = fs.readFileSync(f, 'utf8')
  for (const [mark, start, end, make] of [['@@TEN@@', '<!--ten-->', '<!--/ten-->', table], ['@@GRIDS@@', '{{drawing alt="Three grids', '{{/drawing}}', grids], ['@@LINE@@', '{{drawing alt="A cut through the land.', '{{/drawing}}', line]]) {
    if (s.includes(mark)) { s = s.replace(mark, () => make()); continue }
    const a = s.indexOf(start), b = s.indexOf(end, a); if (a < 0) throw new Error('no drawing: ' + mark)
    s = s.slice(0, a) + make() + s.slice(b + end.length)
  }
  fs.writeFileSync(f, s); console.log('a table and two drawings')
}
