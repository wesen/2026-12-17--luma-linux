// How long do the lists of a scene and a ray take in plain JavaScript? node test/rays24.mjs name name
import { R, demo } from '../checks/run.mjs'
import { lists, first } from '../site/lib/trace.js'
for (const name of process.argv.slice(2)) {
  const t0 = performance.now(), s0 = demo(name), s = s0.where.state, t1 = performance.now(), L = lists(s0.graph, s), t2 = performance.now(), rng = R.random('rays'), count = { boxes: 0, triangles: 0 }, N = 3000; let hits = 0, far = 0
  for (let i = 0; i < N; i++) { const y = rng(-1, 1), a = rng(2 * Math.PI), r = Math.sqrt(1 - y * y), h = first(L, [...s.from], [r * Math.cos(a), y, r * Math.sin(a)], { count }); if (h) { hits++; far += h.far } }
  const t3 = performance.now(); console.log(name.padEnd(12), 'build', (t1 - t0).toFixed(0), 'lists', (t2 - t1).toFixed(0), 'ms', L.count.tris, 'tris', L.count.copies, 'copies; ray', ((t3 - t2) / N * 1000).toFixed(1), 'µs; hits', (hits / N).toFixed(2), 'mean', (far / hits).toFixed(1), 'm; boxes', (count.boxes / N).toFixed(0), 'tris', (count.triangles / N).toFixed(0))
}
