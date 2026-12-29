// Run a demo without drawing it, and count.
import '../site/lib/even.js'          // the page computes with its own sines and powers, so the checks do the same
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { partAndPlace } from '../site/lib/judge.js'
import { here, fetched } from '../site/lib/later.js'
export { fetched }          // await fetched('island') before a demo that names it
export { R }
export const source = name => fs.readFileSync(`src/demos/${name}.js`, 'utf8')
export const lines = name => source(name).trimEnd().split('\n').length        // as the editor shows them, empty lines included
export function scene(code) {
  let shown
  const all = { ...R, ...here }; new Function(...Object.keys(all), 'show', `{${code}\n}`)(...Object.values(all), (thing, where) => { shown = partAndPlace(thing, where) })
  const s = shown.where.state, graph = R.compile(shown.part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, values: {} })
  return { ...shown, graph, count: name => { let n = 0; graph.each(c => c.name === name && n++); return n } }
}
export const demo = name => scene(source(name))
export const text = file => fs.readFileSync(file, 'utf8').replace(/<[^>]+>/g, '')
