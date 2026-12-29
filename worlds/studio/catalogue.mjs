// The models of the library. From worlds/:
//   node studio/catalogue.mjs --names [part of a name]           lists them with their options. Those with "kit." can be used in cast.js as they are, the others have to be imported from the file that is named.
//   node studio/catalogue.mjs --colors name ...                  which names of colors a model uses, for `swap`
//   node studio/catalogue.mjs <folder> <palette> [name ...]      a picture of each, in the colors of a chapter, with height, width and triangles
//   node studio/catalogue.mjs <folder> <palette> <k>/<n>         only every n-th of all, so that several of these can run at once
import './help.mjs'
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
if (process.argv[2] === '--names') {
  const {kit} = await import(pathToFileURL(resolve('lib/reverie.js'))), all = new Map(); for (const f of await readdir('lib')) if (f.endsWith('.js')) for (const [, name, options] of (await readFile('lib/' + f, 'utf8')).matchAll(/asks\('kit\.(\w+)', (\{[^}]*\})/g)) if (!all.has(name)) all.set(name, [f, options.replace(/\s+/g, ' ')])
  for (const [name, [f, options]] of [...all].sort()) if (name.includes(process.argv[3] ?? '')) console.log((kit[name] ? 'kit.' + name : name).padEnd(20), options, kit[name] ? '' : `   import from ../lib/${f}`); process.exit()
}
if (process.argv[2] === '--colors') {
  const {open} = await import(resolve('test/browser.mjs')), b = await open({width: 200, height: 200})
  for (const name of process.argv.slice(3)) console.log(name.padEnd(16), await b.page.evaluate(async name => {
    const R = await import('/lib/reverie.js'), C = await import('/lib/cablewood.js'), U = await import('/lib/undergrowth.js'), G = await import('/lib/growths.js'), {compile} = await import('/lib/graph.js').catch(() => R); await R.compiler()
    let make = {...R.kit, ...R.flora, ...G.growths, ...U.undergrown, ...C.works}[name]; if (!make) { const own = (await import('/luma/cast.js')).KINDS[name]; if (!own) return 'there is no such model, and no such kind in cast.js'; make = () => own.make(0, 1) }
    const found = new Set(), graph = (compile ?? R.compile)(R.part('one').emit(typeof make === 'function' ? make({}) : make, R.points([[0, 0]])), {seed: 1})
    graph.each(node => { const list = node.shape?.mesh?.().hue?.list; if (list) list.forEach(c => found.add(String(c).split('@')[0])); else for (const c of [node.paint?.tint]) if (typeof c === 'string') found.add('(' + c + ')') }); return [...found].join(' ')
  }, name).catch(e => e.message.slice(0, 160))); await b.close(); process.exit()
}
const wanted = process.argv.slice(4), share = /^\d+\/\d+$/.test(wanted[0] ?? '') ? wanted.shift() : '0/1', [out, palette] = process.argv.slice(2), names = wanted, [k, n] = share.split('/').map(Number), {open} = await import(resolve('test/browser.mjs')), b = await open({width: 400, height: 400})
await mkdir(out, {recursive: true}); const rows = [], end = Date.now() + 80000
const known = await b.page.evaluate(async () => { await import('/luma/valley.js'); const R = await import('/lib/reverie.js'), C = await import('/lib/cablewood.js'), U = await import('/lib/undergrowth.js'); await R.compiler(); window.R = R; window.known = {...R.kit, ...R.flora, ...U.undergrown, ...C.works}; return Object.keys(window.known) }), all = names.length ? names : known
for (const [i, name] of all.entries()) {
  if (i % n !== k) continue; if (Date.now() > end) { console.log('no time left at', name); break }
  try {
    const r = await b.page.evaluate(async ([name, palette]) => {
      const {R, known} = window, made = typeof known[name] === 'function' ? known[name]() : known[name], where = R.place(palette).lens(30), graph = R.compile(R.part('one').emit(made), {seed: 3, ground: 0})
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], tri = 0, count = 0
      graph.each(n => { if (!n.shape || n.paint.marks === 'beam') return; const {position: p, index} = n.shape.mesh(), m = n.matrix; tri += index.length / 3; count++; for (let i = 0; i < p.length; i += 9) for (let q = 0; q < 3; q++) { const v = m[q] * p[i] + m[4 + q] * p[i + 1] + m[8 + q] * p[i + 2] + m[12 + q]; lo[q] = Math.min(lo[q], v); hi[q] = Math.max(hi[q], v) } })
      const mid = lo.map((v, q) => (v + hi[q]) / 2), r = Math.hypot(...lo.map((v, q) => (hi[q] - v) / 2)), stage = new R.Stage(where), c = Object.assign(document.createElement('canvas'), {width: 320, height: 320}), d = r / Math.sin(15 * Math.PI / 180) * 1.02
      stage.session = R.sessionFor(null, graph, {height: () => 0, land: 0, water: -Infinity}); stage.show(graph); stage.tick(2, 1 / 60, {at: {x: 99, y: 0, z: 99}, on: false})
      Object.assign(stage.settings, {from: [mid[0] + d * .42, mid[1] + d * .16, mid[2] + d * .89], look: mid, lens: 30}); stage.aim?.(); stage.dirtyShadow = true; stage.draw(c, 320, 320); const url = c.toDataURL('image/jpeg', .85); stage.dispose()
      return {url, high: hi[1], low: lo[1], wide: hi[0] - lo[0], deep: hi[2] - lo[2], tri, count}
    }, [name, palette])
    await writeFile(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); rows.push([name, r.high.toFixed(1), r.wide.toFixed(1), r.deep.toFixed(1), Math.round(r.tri), r.count].join('\t'))
  } catch (e) { rows.push(name + '\tFAILED ' + e.message.slice(0, 90).replace(/\n/g, ' ')); console.log(`${name} could not be drawn: ${e.message.slice(0, 400)}`) }
}
await writeFile(`${out}/list-${k}.tsv`, rows.join('\n') + '\n'); console.log(rows.length, 'models'); await b.close(); process.exit()
