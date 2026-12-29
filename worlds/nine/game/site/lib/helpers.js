// Helpers: workers on the other cores of the computer, which make casts and large maps while the page goes on drawing. Without them, or if one of them cannot start, everything is made where it is needed.
// many: how many of them there may be. The page of the book says it (lab.js). In a test nobody helps, so that a picture is complete at once.
// rest: after so many seconds without work, a helper goes home.
import { isExact } from './exact.js'

export const helpers = { many: 0, broken: false, rest: 20, get here() { return all.length } }
const all = [], waiting = [], later = []
const DEEP = 2                                                // so many jobs lie before a helper at most. While he works on one, the next one is there already, so he never waits for a page that is busy with a picture

// #region help
// Ask for one cast. pack(told) is called when somebody has time, and gives plain data, or nothing if nobody wants the cast any more. done() gets the answer, or null if nobody can help.
// told: a map that belongs to this helper. Whoever tells him something that he will need again writes it down there (elsewhere.js).
// soon: somebody needs it for the next picture. Whatever is not needed so soon comes after everything else, and with 'first' it goes before all others: the one thing that a picture is about comes before the grass around it.
// key: what is to be made. If two pictures ask for the same thing, the second one waits until the first one has got it, and then asks again.
const asked = new Map()
// far(): how far away is it now? Whatever is nearest is made first, so that nobody who has just come to a place sees half of it hang in the air.
// what: what kind of work it is, a 'cast' (cast.js), a map of a 'page' (melt.js), a 'line' of a page that a helper has as well (elsewhere.js), or a 'film' (films.js).
export function help(pack, done, key = null, soon = true, far = null, what = 'cast') {
  if (key && asked.has(key)) { asked.get(key).push([pack, done, key, soon, far, what]); return }
  if (key) asked.set(key, []); (soon === 'first' ? { push: job => waiting.unshift(job) } : soon ? waiting : later).push({ pack, far, what, done: key ? made => { const others = asked.get(key); asked.delete(key); try { done(made) } finally { for (const o of others) help(...o) } } : done }); go()
}
// The nearest one. Whoever says nothing about it is as good as here, and among equals the first one comes first.
const next = list => { let k = 0, least = Infinity; for (let i = 0; i < list.length; i++) { const d = list[i].far?.() ?? 0; if (d < least) { least = d; k = i } } return list.splice(k, 1)[0] }
function go() {
  while (waiting.length + later.length) {
    if (helpers.broken) { for (const { done } of [...waiting.splice(0), ...later.splice(0)]) done(null); return }
    let w = all.reduce((a, b) => b.leaves || a && b.jobs.length >= a.jobs.length ? a : b, null); if ((!w || w.jobs.length) && all.length < helpers.many) w = hire() ?? w; if (helpers.broken) continue; if (!w || w.jobs.length >= DEEP) return
    const { pack, done, what } = waiting.length ? next(waiting) : next(later); let job = null; try { job = pack(w.told); if (job) w.worker.postMessage({ id: 0, [what]: job }) } catch (e) { console.error(e); job = null; w.told.clear() } if (job) w.jobs.push(done); else done(null)
  }
}
// #region rest
// A helper who has made an island holds some fifty megabytes in Firefox: the programs, what he has been told, and what he has worked out. He holds them as long as he is there, also if nobody asks him for anything any more.
// So whoever has had nothing to do for a while goes home, and all of it is free again. If there is work later, somebody else is hired. The first one in the list always gets the next job, so if there is little to do, he does it alone, and the others can go.
let watch = null
const home = w => { w.worker.terminate(); all.splice(all.indexOf(w), 1) }
const watching = () => { if (watch || !all.length) return; watch = setTimeout(() => { watch = null; const now = performance.now(); for (const w of [...all]) if (!w.jobs.length && now - w.free > 1000 * helpers.rest) home(w); watching() }, 1000); watch.unref?.() }
// This page is made. Whoever has loaded it for that gets no other work, and goes home when his last job is done. What is left to do needs helpers who know less, and they are not half as large.
export function relieve(name) { for (const w of [...all]) if (w.told.has(name)) { w.leaves = true; if (!w.jobs.length) home(w) } go() }
// #endregion
function hire() {
  try {
    const worker = new Worker(isExact() ? new URL('./evenworker.js', import.meta.url) : new URL('./worker.js', import.meta.url), { type: 'module' }), w = { worker, jobs: [], told: new Map(), free: performance.now() }
    worker.onmessage = ({ data }) => { const done = w.jobs.shift(); w.free = performance.now(); if (data.error) console.error(data.error); done?.(data.error ? null : data.made); if (w.leaves && !w.jobs.length) home(w); go() }
    worker.onerror = () => { helpers.broken = true; for (const h of all) for (const done of h.jobs.splice(0)) done(null); go() }; all.push(w); watching(); return w
  } catch { helpers.broken = true; return null }
}
// Whoever will need helpers soon can wake all of them, so that they have loaded their programs by then. pack(told) gives each of them something to begin with, or nothing.
export function wake(pack, what) { while (all.length < helpers.many && !helpers.broken) if (!hire()) return; for (const w of all) { const job = pack(w.told); if (!job) continue; w.jobs.push(null); w.worker.postMessage({ id: 0, [what]: job }) } }
// #endregion
