// The waves against the formula: a wall from one side of the land to its middle, a source on one side, and an ear on the other.
import { Air, level } from '../site/lib/air.js'
import { behind } from '../site/lib/walls.js'
const W = 300, H = 220, cell = .125, at = (air, [x, y]) => air.at(x / cell, y / cell)
export function screened(hertz, { high = 13, from = [11, 18], ear = [26.5, 18], thick = .4 } = {}) {
  const wall = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(x * cell - 18.75) < thick / 2 && y * cell > high) wall[y * W + x] = 1
  const measured = air => level(air, at(air, from), at(air, ear), hertz), free = measured(new Air(W, H, cell)), shut = measured(new Air(W, H, cell, wall)), more = Math.hypot(18.75 - from[0], from[1] - high) + Math.hypot(ear[0] - 18.75, ear[1] - high) - Math.hypot(ear[0] - from[0], ear[1] - from[1]); return { waves: shut / free, formula: behind(hertz, more), more }
}
// The wall of the instrument in chapter 24, with the source and the ear where they are at the beginning.
export async function inPlay(hertz, land = 'a wall') {
  const { W, H, CELL, LANDS, around } = await import('../site/plays/waves24.js'), rock = new Uint8Array(W * H), from = [50, 88], ear = [172, 88]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (LANDS[land](x * CELL, y * CELL)) rock[y * W + x] = 1
  const measured = air => level(air, air.at(...from), air.at(...ear), hertz), more = around(rock, from, ear); return { waves: measured(new Air(W, H, CELL, rock)) / measured(new Air(W, H, CELL)), formula: behind(hertz, more), more }
}
// Writes all of it into checks/waves24.json. That takes half a minute.
if (process.argv[1]?.endsWith('screen24.mjs')) {
  const fs = await import('node:fs'), walls = {}, play = {}; for (const high of [17, 15, 13]) for (const f of [40, 80, 160, 320]) { const r = walls[`${high} ${f}`] = screened(f, { high }); console.log(`detour ${r.more.toFixed(2)} m, ${f} Hz: waves ${(100 * r.waves).toFixed(1)}%, formula ${(100 * r.formula).toFixed(1)}%`) }
  for (const f of [30, 40, 80, 160, 320]) { const r = play[f] = await inPlay(f); console.log(`the wall of the instrument, detour ${r.more.toFixed(2)} m, ${f} Hz: waves ${(100 * r.waves).toFixed(1)}%, formula ${(100 * r.formula).toFixed(1)}%`) }
  fs.writeFileSync('checks/waves24.json', JSON.stringify({ date: new Date().toISOString().slice(0, 10), walls, play }, null, 1))
}
