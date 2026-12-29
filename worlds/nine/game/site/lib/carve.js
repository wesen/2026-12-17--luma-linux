// A body without an end, such as a gorge or a mountain full of caves. It is cut into tiles, and each tile has a skin of its own.
// The skins can be made by workers, on the other cores of the computer, while the page goes on drawing.
import { asks, fail, kindOf, stateOf } from './core.js'
import { tiles } from './tiles.js'
import { shape } from './shapes.js'
import { kernelOf, packed } from './kernel.js'
import { pieceOf } from './piece.js'

let bodies = 0
const cores = () => globalThis.navigator?.hardwareConcurrency ?? 4

// #region crew
// Some workers, and who of them is busy with what. ask() gives a tile to somebody who is free. If nobody is, the answer is no, and one asks again later.
class Crew {
  constructor(n) { this.all = Array.from({ length: n }, () => { const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), w = { worker, job: null, knows: new Set() }; worker.onmessage = ({ data }) => { const { job } = w; w.job = null; job.done(data) }; worker.onerror = () => { this.broken = true; w.job?.done({ error: 'the worker did not start' }) }; return w }) }
  ask(message, text, done) {
    const w = this.all.find(w => !w.job); if (!w) return false
    w.job = { done }; w.worker.postMessage({ ...message, text: w.knows.has(message.body) ? null : text }); w.knows.add(message.body); return true
  }
  get busy() { return this.all.filter(w => w.job).length }
}
const crews = new Map(), crewOf = n => { if (!crews.has(n)) crews.set(n, new Crew(n)); return crews.get(n) }
// #endregion

// #region carve
export const carve = asks('carve', { side: 16, low: 0, high: 24, cell: .5, hands: 0 }, (body, { side, low, high, cell, hands }) => {
  if (!kernelOf(body)) fail('E320', `carve() takes a kernel, not a ${kindOf(body)}`, 'For example carve(kernel(({ at, noise }) => noise(at.x / 9, at.y / 9, at.z / 9) - 0.5), { high: 30 }).')
  if (Math.abs(side / cell - Math.round(side / cell)) > 1e-9) fail('E321', `a tile of ${side} meters cannot be cut into cells of ${cell} meters`, 'The number of cells has to be whole, so that two neighbors have the same corners.')
  const how = { side, low, high, cell }, number = bodies++, here = new Map(), asked = new Set(), told = { made: 0, spent: 0, longest: 0, hands: 0 }, note = ms => { told.made++; told.spent += ms; told.longest = Math.max(told.longest, ms) }
  const crew = hands > 0 && typeof Worker !== 'undefined' ? crewOf(Math.min(hands, Math.max(1, cores() - 1))) : null, text = crew && packed(body); told.hands = crew?.all.length ?? 0
  const key = t => `${t.i},${t.j}`
  // Is the skin of this tile there already? If not, somebody begins with it, as soon as one of the workers has nothing to do.
  const before = crew && (t => {
    const k = key(t); if (here.has(k) || crew.broken) return true
    if (!asked.has(k) && crew.ask({ id: k, body: number, i: t.i, j: t.j, ...how }, text, ({ mesh, spent, error }) => { asked.delete(k); if (error) crew.broken = true; else { keep(k, mesh); note(spent) } })) asked.add(k)
    return false
  })
  // The last tiles are kept. A tile that comes nearer is made again with other details, and its rock is still the same.
  const keep = (k, mesh) => { here.delete(k); here.set(k, mesh); if (here.size > 200) here.delete(here.keys().next().value); return mesh }
  const make = t => { const k = key(t), found = here.get(k); if (found) return keep(k, found); const begun = performance.now(), mesh = pieceOf({ ...how, body }, t.i, t.j); note(performance.now() - begun); return keep(k, mesh) }
  return { shape: ({ tile }) => shape.from({ ...stateOf(shape('rock', () => ({ finished: make(tile) }))), plain: true }),          // plain: no line is drawn where two tiles meet
    tiles: (more = {}) => tiles({ side, ...more, before }), told, body }
})
// #endregion
