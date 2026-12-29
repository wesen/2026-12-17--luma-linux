// The light at some places, as lines that you can copy into `sky` and `moods` of your chapter. A list of your own should begin and end with them, so that nothing jumps.
// It also says in which direction the trail goes there. A sun with the same turn stands straight ahead. From worlds/:
//   node studio/sky.mjs <meters> ...
import './help.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {skyAt, wayAt} = await import(pathToFileURL(resolve('luma/valley.js'))), f = v => String(+v.toFixed(2)).replace(/^(-?)0\./, '$1.')
for (const m of process.argv.slice(2).map(Number)) { const s = skyAt(wayAt(m).part), a = wayAt(m - 2), b = wayAt(m + 2), way = Math.atan2(b.x - a.x, a.z - b.z) * 180 / Math.PI, side = ((s.sun[0] - way) % 360 + 540) % 360 - 180; console.log(`sky:   [${m}, ${s.sun.map(f).join(', ')}, ${f(s.mist)}],`.padEnd(46), `moods: [${m}, '${s.t < .5 ? s.a : s.b}'],`, s.t > .02 && s.t < .98 ? `   here '${s.a}' goes over into '${s.b}' (${Math.round(100 * s.t)}%). Better begin or end where only one of them holds.` : '', `\n       The trail goes towards ${Math.round(way)}, so this sun stands ${Math.abs(side) < 3 ? 'straight ahead' : `${Math.round(Math.abs(side))} degrees to the ${side < 0 ? 'left' : 'right'}`}. For a sun straight ahead: turn ${Math.round(way)}.`) }
