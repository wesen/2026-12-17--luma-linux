// The land is a height field, so it has no holes. Where a way comes out of the rock, some of it is left out (chart.js, holes).
import { axis, outer, ledge as ledgeAt, SPIRAL } from './whorl.js'
// This finds the places at which the surface of the land goes through the room of a cave. Each one is a piece of the floor of that cave: [x, y, z, half of its width, x, y, z, height of the room].
// In the wall of the shell and in its room the land is left out of the picture anyway (whorl.js, CUT). But feet would still feel it where it goes through the floor of a cave, so there it needs a hole as well.
const inShell = ({ x, y, z }) => { const [ax, az] = axis(y), q = Math.atan2(x - ax, z - az) / (2 * Math.PI) - SPIRAL.from / 360; for (let t = q - Math.floor(q); t < SPIRAL.turns + 1; t++) if (y < ledgeAt(t)) return Math.hypot(x - ax, z - az) < outer(t) - .3; return false }
export function holesOf(world) {
  const f = world.tables.height.at, down = world.options.water, out = []
  for (const { points: P } of world.trails.all) {
    const cut = P.map((p, i) => {
      if (p.own === 'hall' && p.inside || !p.under && !P[i - 1]?.under && !P[i + 1]?.under) return false
      const { round, high } = roomOf(p, P[i - 1], P[i + 1]), a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, rx = -(b.z - a.z) / l * round, rz = (b.x - a.x) / l * round, y = p.y - down
      const seen = [[0, 0], [rx, rz], [-rx, -rz], [rz * .6, -rx * .6], [-rz * .6, rx * .6]].map(([c, d]) => f(p.x + c, p.z + d)); if (inShell(p)) return Math.min(...seen) < y + .8 && Math.max(...seen) > y - .2; return Math.min(...seen) < y + high + .6 && Math.max(...seen) > y + .1
    })
    // One piece for as long as the way goes straight.
    for (let i = 0; i < P.length; i++) {
      if (!cut[i]) continue; let j = i, fits = true
      while (fits && j + 1 < P.length && cut[j + 1]) { const a = P[i], b = P[j + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; fits = P.slice(i, j + 1).every(q => { const t = ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / l / l; return Math.abs((q.x - a.x) * (b.z - a.z) - (q.z - a.z) * (b.x - a.x)) / l < .3 && Math.abs(a.y + (b.y - a.y) * t - q.y) < .3 }); if (fits) j++ }
      const a = P[i], b = P[j === i ? Math.min(i + 1, P.length - 1) : j], rooms = P.slice(i, j + 1).map((p, k) => roomOf(p, P[i + k - 1], P[i + k + 1])); out.push([a.x, a.y - down, a.z, Math.max(...rooms.map(r => r.round)) + .15, b.x, b.y - down, b.z, Math.max(...rooms.map(r => r.high)) - .3]); if (j > i && cut[j + 1]) j--; i = j
    }
  }
  return out
}
// How much room there is around a point of a way. Beside a cave, in front of its mouth, it is as much as inside.
const roomOf = (p, a, b) => { const q = p.under ? p : a?.under ? a : b?.under ? b : p; return { round: Math.min(q.round ?? 1.3, 4), high: typeof q.high === 'number' ? Math.min(q.high, 5) + .3 * (q.round ?? 1) : 3.2 } }
