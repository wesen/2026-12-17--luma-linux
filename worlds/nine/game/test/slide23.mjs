// How far does a friend move between two pictures of MY window, when his deeds arrive late? Once as the world has it, and once as it is drawn.
// node test/slide23.mjs [json]
import '../site/lib/even.js'
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
await R.compiler()
const { part, place, share, wire, kit, flora, points, hills, stateOf, compile, reader } = R, land = hills({ size: 15, height: 1, seed: 12 }), where = place('Vermilion Basin').ground(land), scene = part('clearing').emit(kit.boulder(), points([[4.4, -2.4], [-4.8, -2]]))
const trial = (delay, vary, later) => {
  let T = 0; const w = wire({ delay, vary }); w.now = () => T; const garden = share(scene, where).visitors(2).things({ flower: flora.posy }).later(later).over(w), worlds = ['anna', 'ben'].map((name, i) => { const s = stateOf(garden), W = stateOf(garden.place), g = compile(garden.part, { seed: W.seed, ground: W.ground, habitat: W.habitat }); return share.from({ ...s, memo: {}, me: name, name, older: -i, clock: () => T + i * 1700 }).open(g, { height: reader(W.ground), land: W.ground, water: -Infinity }) }), [a, b] = worlds
  const go = () => { T += 1000 / 60; for (const o of worlds) o.tick(1 / 60) }; for (let i = 0; i < 400; i++) go(); const ben = () => a.here.find(n => n.self.taken === 'ben'), at = () => { const n = ben(), { x, z } = n.self.at, [dx, , dz] = n.slip ?? [0, 0, 0]; return [[x, z], [x + dx, z + dz]] }
  let last = at(); const world = [], drawn = []; let own = 0, lastOwn = null
  for (const [x, z] of [[5, 3], [-5, 2], [4, 6], [-3, 7], [0, 1], [6, 6], [-6, 6], [1, 3]]) { b.do('click', { at: { x, y: 0, z } }); for (let i = 0; i < 70; i++) { go(); const now = at(); world.push(Math.hypot(now[0][0] - last[0][0], now[0][1] - last[0][1])); drawn.push(Math.hypot(now[1][0] - last[1][0], now[1][1] - last[1][1])); last = now; const p = b.seat.self.at; if (lastOwn) own = Math.max(own, Math.hypot(p.x - lastOwn.x, p.z - lastOwn.z)); lastOwn = { ...p } } }
  const cm = l => +(100 * Math.max(...l)).toFixed(1); return { delay, vary, later, world: cm(world), drawn: cm(drawn), own: +(100 * own).toFixed(1), back: a.stats.back }
}
const rows = [[150, 0, 0], [150, 0, 6], [120, 40, 6], [120, 40, 12]].map(q => trial(...q)); for (const r of rows) console.log(JSON.stringify(r)); if (process.argv[2]) fs.writeFileSync('checks/slide23.json', JSON.stringify(rows, null, 1)); process.exit(rows[0].drawn < rows[0].world / 2 ? 0 : 1)
