// A worker: a second program that runs beside the page, on another core. It gets the text of a kernel and the number of a tile, and sends back triangles.
// Or it gets the surfaces of a plant, and sends back a cast with all its forms (cast.js). Or the compiled rule of a page and some rows of its map, and sends back the numbers for them (melt.js).
// Or it gets the name of a line of a page that both sides have, with what has been worked out already, and sends back what this line says (elsewhere.js). Or it gets the measures of people in all their poses, and sends back their bodies (filmwork.js).
import './samemath.js'
import { compiler, unpacked } from './kernel.js'
import { pieceOf } from './piece.js'
import { madeElsewhere, listsOf } from './cast.js'
import { doneElsewhere, buffersOf } from './melt.js'

const bodies = new Map()                                       // kernels that were sent before, by their number
// One after the other, also if one of them has to load something first. Whoever waits for the answers counts on their order.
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
