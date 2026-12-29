import './samemath.js'
import { compiler, unpacked } from './kernel.js'
import { pieceOf } from './piece.js'
import { madeElsewhere, listsOf } from './cast.js'
import { doneElsewhere, buffersOf } from './melt.js'

const bodies = new Map()                                       // kernels that were sent before, by their number
let turn = Promise.resolve(); onmessage = event => { turn = turn.then(() => work(event)) }
async function work({ data: { id, body, text, cast, page, line, film, ...how } }) {
  try {
    if (line) { const { saidElsewhere } = await import('./elsewhere.js'), [made, lists] = await saidElsewhere(line); postMessage({ id, made }, lists); return }
    if (page) { const made = doneElsewhere(page); postMessage({ id, made }, buffersOf(made)); return }
    if (cast) { const made = madeElsewhere(cast); postMessage({ id, made }, listsOf(made)); return }
    if (film) { const { shot, listsOf } = await import('./filmwork.js'), made = shot(film); postMessage({ id, made }, listsOf(made)); return }
    await compiler()
    if (text) bodies.set(body, unpacked(text))
    const begun = performance.now(), mesh = pieceOf({ ...how, body: bodies.get(body) }, how.i, how.j)
    postMessage({ id, mesh, spent: performance.now() - begun }, Object.values(mesh).map(a => a.buffer))          // the lists change their owner, and nothing is copied
  } catch (e) { postMessage({ id, error: String(e.message ?? e) }) }
}
