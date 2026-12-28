// A cut through the land, across the way: the height of each meter, to find a ledge or the foot of a wall. From worlds/:
//   node studio/cut.mjs <meters> [from] [to]        from and to: meters to the right of the way, usually -25 to 25
import './help.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {planned, spotOf} = await import(pathToFileURL(resolve('luma/valley.js'))), [m, from = -25, to = 25] = process.argv.slice(2).map(Number)
for (let off = from; off <= to; off++) { const y = planned(...spotOf(m, off)), next = planned(...spotOf(m, off + .5)), was = planned(...spotOf(m, off - .5)), steep = Math.abs(next - was); console.log(String(off).padStart(4), y.toFixed(1).padStart(6), 'm ', '#'.repeat(Math.max(0, Math.round(y * 2))), y < 0 ? '~ water' : steep < .35 && y > 3 ? '<- a ledge' : '', off === 0 ? '<- the way' : '') }
