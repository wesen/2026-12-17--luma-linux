import { isExact } from './exact.js'

export const helpers = { many: 0, broken: false, rest: 20, get here() { return all.length } }
const all = [], waiting = [], later = []
const DEEP = 2                                                // so many jobs lie before a helper at most. While he works on one, the next one is there already, so he never waits for a page that is busy with a picture

const asked = new Map()
export function help(pack, done, key = null, soon = true, far = null, what = 'cast') {
  if (key && asked.has(key)) { asked.get(key).push([pack, done, key, soon, far, what]); return }
  if (key) asked.set(key, []); (soon === 'first' ? { push: job => waiting.unshift(job) } : soon ? waiting : later).push({ pack, far, what, done: key ? made => { const others = asked.get(key); asked.delete(key); try { done(made) } finally { for (const o of others) help(...o) } } : done }); go()
}
const next = list => { let k = 0, least = Infinity; for (let i = 0; i < list.length; i++) { const d = list[i].far?.() ?? 0; if (d < least) { least = d; k = i } } return list.splice(k, 1)[0] }
function go() {
  while (waiting.length + later.length) {
    if (helpers.broken) { for (const { done } of [...waiting.splice(0), ...later.splice(0)]) done(null); return }
    let w = all.reduce((a, b) => b.leaves || a && b.jobs.length >= a.jobs.length ? a : b, null); if ((!w || w.jobs.length) && all.length < helpers.many) w = hire() ?? w; if (helpers.broken) continue; if (!w || w.jobs.length >= DEEP) return
    const { pack, done, what } = waiting.length ? next(waiting) : next(later); let job = null; try { job = pack(w.told); if (job) w.worker.postMessage({ id: 0, [what]: job }) } catch (e) { console.error(e); job = null; w.told.clear() } if (job) w.jobs.push(done); else done(null)
  }
}
let watch = null
const home = w => { w.worker.terminate(); all.splice(all.indexOf(w), 1) }
const watching = () => { if (watch || !all.length) return; watch = setTimeout(() => { watch = null; const now = performance.now(); for (const w of [...all]) if (!w.jobs.length && now - w.free > 1000 * helpers.rest) home(w); watching() }, 1000); watch.unref?.() }
export function relieve(name) { for (const w of [...all]) if (w.told.has(name)) { w.leaves = true; if (!w.jobs.length) home(w) } go() }
function hire() {
  try {
    const worker = new Worker(isExact() ? new URL('./evenworker.js', import.meta.url) : new URL('./worker.js', import.meta.url), { type: 'module' }), w = { worker, jobs: [], told: new Map(), free: performance.now() }
    worker.onmessage = ({ data }) => { const done = w.jobs.shift(); w.free = performance.now(); if (data.error) console.error(data.error); done?.(data.error ? null : data.made); if (w.leaves && !w.jobs.length) home(w); go() }
    worker.onerror = () => { helpers.broken = true; for (const h of all) for (const done of h.jobs.splice(0)) done(null); go() }; all.push(w); watching(); return w
  } catch { helpers.broken = true; return null }
}
export function wake(pack, what) { while (all.length < helpers.many && !helpers.broken) if (!hire()) return; for (const w of all) { const job = pack(w.told); if (!job) continue; w.jobs.push(null); w.worker.postMessage({ id: 0, [what]: job }) } }
