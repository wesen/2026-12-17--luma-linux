// The usual light at some places, as lines that you can copy into `sky` and `moods` of compose.js. A list of your own should begin and end with them, so that nothing jumps. From worlds/:
//   node studio/sky.mjs <meters> ...
import './help.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {skyAt, wayAt} = await import(pathToFileURL(resolve('luma/valley.js'))), f = v => String(+v.toFixed(2)).replace(/^(-?)0\./, '$1.')
for (const m of process.argv.slice(2).map(Number)) { const s = skyAt(wayAt(m).part); console.log(`sky:   [${m}, ${s.sun.map(f).join(', ')}, ${f(s.mist)}],`.padEnd(46), `moods: [${m}, '${s.t < .5 ? s.a : s.b}'],`, s.t > .02 && s.t < .98 ? `   here '${s.a}' goes over into '${s.b}' (${Math.round(100 * s.t)}%). Better begin or end where only one of them holds.` : '') }
