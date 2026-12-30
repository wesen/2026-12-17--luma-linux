// What do the walls of a scene answer? node test/walls24.mjs cave choir-3 …
import { demo } from '../checks/run.mjs'
import { Walls, screen, behind } from '../site/lib/walls.js'
for (const name of process.argv.slice(2)) {
  const sc = demo(name), s = sc.where.state, t0 = performance.now(), W = new Walls(sc.graph, s), t1 = performance.now(), ear = [...s.from], you = [ear[0] + .2, ear[1] - .3, ear[2]]
  const own = W.now(you, ear, { own: true, rays: 260 }), t2 = performance.now(), look = s.look.map((v, k) => v - ear[k]), l = Math.hypot(...look), far = ear.map((v, k) => v + look[k] / l * 12); far[1] = Math.max(1, far[1]); const other = W.now(far, ear, {}), t3 = performance.now(), more = W.detour(ear, far), t4 = performance.now()
  console.log(name.padEnd(12), `${W.lists.count.copies} large copies, ${W.lists.count.tris} triangles in ${(t1 - t0).toFixed(0)} ms. Own clap: ${own.echoes.length} echoes, strength ${own.strength.toFixed(3)}, open ${own.open.toFixed(2)}, ${own.mean.toFixed(1)} m between walls, gone after ${own.long.toFixed(2)} s (${(t2 - t1).toFixed(0)} ms). From 12 m: strength ${other.strength.toFixed(3)} against ${(1 / 12).toFixed(3)} (${(t3 - t2).toFixed(0)} ms), detour ${more.toFixed(2)} m (${(t4 - t3).toFixed(1)} ms)`); console.log('   ', own.echoes.slice(0, 7).map(e => `${(e[0] * 1000).toFixed(0)} ms ${e[1].toFixed(3)} way ${e[2]} ${e[3].toFixed(2)}`).join(', '))
}
console.log('behind a screen, detour 1 m:', [60, 120, 250, 500, 1000, 2000, 4000].map(f => `${f} Hz ${(20 * Math.log10(behind(f, 1))).toFixed(1)} dB`).join(', '), JSON.stringify(screen(1)), JSON.stringify(screen(.1)))
