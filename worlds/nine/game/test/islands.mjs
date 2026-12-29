// The first islands of the usual layout on one sheet, to look at: do they look like places that somebody would want to sail to, and is each of them different from all others?
// node test/islands.mjs out.png              the first 24, six in a row, 330 pixels each
// node test/islands.mjs out.png 1-6 500 3    others, larger, three in a row. WAY=0 leaves out the round trip
import '../site/lib/even.js'
import fs from 'node:fs'
import { layout } from '../site/lib/layout.js'
import { drawnPlan, sheet } from '../site/lib/planmap.js'
import { png } from './peek.mjs'

const [, , out = 'islands.png', list = '1-24', wide = '330', row = '6'] = process.argv, seeds = list.includes('-') ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))(list.split('-').map(Number)) : list.split(',').map(Number)
const W = +wide, cols = Math.min(+row, seeds.length), foot = 30, all = sheet(W * cols, (W + foot) * Math.ceil(seeds.length / cols), [244, 233, 210])
// Letters of five by seven squares, column by column, as numbers whose bits say which squares are black.
const FONT = Object.fromEntries('0 3e5149453e|1 00427f4000|2 4261514946|3 2141454b31|4 1814127f10|5 2745454539|6 3c4a494930|7 0171090503|8 3649494936|9 064949291e|a 2054545478|b 7f48444438|c 3844444420|d 384444487f|e 3854545418|f 087e090102|g 0c5252523e|h 7f08040478|i 00447d4000|j 2040443d00|k 7f10284400|l 00417f4000|m 7c04180478|n 7c08040478|o 3844444438|p 7c14141408|q 081414187c|r 7c08040408|s 4854545420|t 043f444020|u 3c4040207c|v 1c2040201c|w 3c4030403c|x 4428102844|y 0c5050503c|z 4464544c44|, 0050300000|- 0808080808'.split('|').map(t => [t[0], t.slice(2).match(/../g).map(h => parseInt(h, 16))]))
const write = (text, x, y, k, ink) => { for (const t of text) { (FONT[t] ?? []).forEach((v, i) => { for (let j = 0; j < 7; j++) if (v >> j & 1) for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) all.dot(x + i * k + a, y + j * k + b, ink, 1) }); x += 6 * k } }
for (const [i, seed] of seeds.entries()) {
  const plan = layout().at(seed), x = (i % cols) * W, y = Math.floor(i / cols) * (W + foot), text = `${seed}  ${plan.shape}${plan.style && !/\d/.test(plan.style) ? `, ${plan.style}` : ''}`
  all.lay(drawnPlan(plan, { width: W, way: process.env.WAY !== '0' }), x, y); write(text, x + Math.round((W - text.length * 12) / 2), y + W + 4, 2, [59, 48, 64]); if (plan.faults.length) console.log(seed, plan.shape, plan.faults.join('; '))
}
const rgb = new Uint8Array(all.w * all.h * 3); for (let q = 0; q < all.w * all.h; q++) for (let k = 0; k < 3; k++) rgb[3 * q + k] = all.px[4 * q + k]
fs.writeFileSync(out, png(rgb, all.w, all.h)); console.log(`${seeds.length} islands in ${out}`)
