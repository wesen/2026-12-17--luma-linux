// Does the drawing order change the picture? Draws scenes in both orders and compares every pixel.
//   node test/pixels.mjs                              the scenes in scenes/, with several prints
//   node test/pixels.mjs --old DIR a.js b.js ...      this library against the one in DIR (which holds lib/ and vendor/)
// Endless lands build as much as fits into a few milliseconds, so on a busy computer they differ from themselves. SELF=1 compares DIR with DIR to find out.
import assert from 'node:assert/strict'
import {readdir, readFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {open, root} from './browser.mjs'

const args = process.argv.slice(2), old = args[0] === '--old' ? args.splice(0, 2)[1] : undefined
const own = !args.length, files = own ? (await readdir(root + '/scenes')).map(f => `${root}/scenes/${f}`) : args
const prints = own ? ['ink', 'paint', 'manga', 'woodcut'] : [null], ALLOWED = .002                          // percent of all pixels
let bench = await open({old}), bad = 0, same = 0, skipped = 0
const names = []
for (const file of files) for (const print of prints) {
  const code = await readFile(file, 'utf8'), name = basename(file, '.js') + (print ? ' in ' + print : '')
  const work = bench.page.evaluate(async ([code, print, old, self]) => {
    const b = window.bench, W = 960, H = 600
    let one, two
    try { one = await b.build(code, {print, lib: self ? '/old/lib' : '/lib'}); two = old ? await b.build(code, {print, lib: '/old/lib'}) : one } catch (e) { return {skip: String(e.message).slice(0, 120)} }
    try { return b.differ(b.picture(one, W, H, true).slice(), b.picture(two, W, H, false)) } finally { b.drop(one); if (two !== one) b.drop(two) }
  }, [code, print, !!old, !!process.env.SELF]).catch(e => ({skip: 'page: ' + e.message.slice(0, 120)}))
  const got = await Promise.race([work, new Promise(r => setTimeout(() => r({slow: true}), 40000))])
  if (got.slow || got.skip) { skipped++; names.push(`${name}: ${got.skip ?? 'longer than 40 s'}`); if (got.slow || got.skip?.startsWith('page')) { await bench.close(); bench = await open({old}) } continue }
  const ok = got.share <= ALLOWED
  ok ? same++ : bad++
  if (!ok || own) console.log(`${ok ? 'same     ' : 'DIFFERENT'} ${name}: ${got.share.toFixed(4)}% of the pixels, by ${got.most} at most`)
}
console.log(`${same} the same, ${bad} different, ${skipped} skipped`)
for (const n of names) console.log('  skipped', n)
if (bench.wrong.length) console.log('errors in the page:', [...new Set(bench.wrong)].slice(0, 8))
const {wrong} = bench; await bench.close()
if (own) { assert.equal(bad + skipped, 0); assert.deepEqual(wrong, []) }
process.exit(bad ? 1 : 0)
