// Where does the time go? Milliseconds for each pass on the graphics chip, before and after the change of the drawing order,
// and for one frame on the processor. One scene takes about ten seconds. Run nothing else on the chip meanwhile.
//   node test/profile.mjs [scene] [lens in degrees] [width] [height] [print]
import {readFile, readdir} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {loadavg} from 'node:os'
import {open, root} from './browser.mjs'

const [scene = 'garden-3', lens = '0', width = '1920', height = '1200', print = ''] = process.argv.slice(2)
const file = scene.endsWith('.js') ? scene : `${root}/scenes/${scene}.js`, code = await readFile(file, 'utf8')
const cards = (await readdir('/sys/class/drm').catch(() => [])).map(c => `/sys/class/drm/${c}/gt_act_freq_mhz`), clock = [], watch = setInterval(() => { for (const c of cards) try { clock.push(+readFileSync(c, 'utf8')) } catch { /* not this one */ } }, 100)
const busy = loadavg()[0]
if (busy > 3) console.log(`The computer is busy with something else (load ${busy.toFixed(1)}). These times will be too long.`)
const bench = await open()
const got = await bench.page.evaluate(async ([code, lens, w, h, print]) => {
  const b = window.bench, one = await b.build(code, {lens, print: print || null}), order = on => S => { S.ordered = on }
  await b.passes(one, w, h, 2, {warm: order(true)})
  const chip = await b.passes(one, w, h, 12, {before: order(false), after: order(true)})
  await b.frames(one, 40)
  return {chip, processor: {before: await b.frames(one, 120, false), after: await b.frames(one, 120, true)}}
}, [code, +lens, +width, +height, print])
clearInterval(watch); await bench.close()
const names = [...new Set(Object.values(got.chip).flatMap(Object.keys))].sort((a, b) => (got.chip.before[b] ?? 0) - (got.chip.before[a] ?? 0))
console.log(`${scene}, lens ${+lens || 'of the scene'}, ${width}x${height}${print ? ', ' + print : ''}. Chip at ${clock.sort((a, b) => a - b)[clock.length >> 1]} MHz (median)`)
console.table(Object.fromEntries(names.map(n => [n, {before: got.chip.before[n], after: got.chip.after[n]}])))
console.log('processor:', JSON.stringify(got.processor))
if (bench.wrong.length) console.log(bench.wrong)
process.exit(0)
