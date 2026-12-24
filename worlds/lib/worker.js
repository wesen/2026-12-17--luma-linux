// A worker: a second program that runs beside the page, on another core. It gets the text of a kernel and the number of a tile, and sends back triangles.
import { compiler, unpacked } from './kernel.js'
import { pieceOf } from './piece.js'

const bodies = new Map()                                       // kernels that were sent before, by their number
onmessage = async ({ data: { id, body, text, ...how } }) => {
  try {
    await compiler()
    if (text) bodies.set(body, unpacked(text))
    const begun = performance.now(), mesh = pieceOf({ ...how, body: bodies.get(body) }, how.i, how.j)
    postMessage({ id, mesh, spent: performance.now() - begun }, Object.values(mesh).map(a => a.buffer))          // the lists change their owner, and nothing is copied
  } catch (e) { postMessage({ id, error: String(e.message ?? e) }) }
}
