// Every ready-made print on one scene: a picture, its cost, how much light it sends into the eye, and how much the two eyes would disagree.
//   node test/looks.mjs scene lens folder [print ...]            the prints of the library
//   node test/looks.mjs --glasses scene lens folder [look ...]   the looks made for two eyes, luma/looks.js
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {open, root} from './browser.mjs'

const args = process.argv.slice(2), glasses = args[0] === '--glasses' && !!args.shift()
const [scene = 'garden-3', lens = '29', out, ...some] = args, code = await readFile(`${root}/scenes/${scene}.js`, 'utf8')
const bench = await open({width: 1920, height: 1200}), W = 1920, H = 1200
const prints = await bench.page.evaluate(async ([code, lens, glasses]) => { window.one = await window.bench.build(code, {lens}); window.sheets = glasses ? (await import('/luma/looks.js')).LOOKS : window.one.R.prints; return Object.keys(window.sheets) }, [code, +lens, glasses])
if (out) await mkdir(out, {recursive: true})
const rows = {}
for (const print of some.length ? some : prints) {
  const got = await bench.page.evaluate(async ([print, W, H]) => {
    const b = window.bench, one = window.one, e = b.eyes(one, window.sheets[print], W, H)
    one.stage.settings.style = window.sheets[print]
    const {now} = await b.passes(one, W, H, 5, {now: S => { S.ordered = true }})
    return {...e, ms: +((now.lines ?? 0) + (now.print ?? 0)).toFixed(1)}
  }, [print, W, H])
  if (out) await writeFile(`${out}/${scene}-${glasses ? 'glasses-' : ''}${print}.jpg`, Buffer.from(got.url.split(',')[1], 'base64'))
  rows[print] = {'lines + print, ms': got.ms, 'eyes disagree, %': got.argue, 'light, %': got.light, 'see-through, %': got.clear}
}
await bench.close()
console.log(scene, glasses ? 'for two eyes' : ''); console.table(rows); if (bench.wrong.length) console.log(bench.wrong)
process.exit(0)
