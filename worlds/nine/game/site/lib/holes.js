// The land is a height field, so it has no holes. Where a way comes out of the rock, some of it is left out (chart.js, holes).
import { axis, outer, ledge as ledgeAt, SPIRAL } from './whorl.js'
import { CEILING, FLOOR, HALF, HALL } from './school.js'
// This finds the places at which the surface of the land goes through the room of a cave. Each one is a piece of the floor of that cave: [x, y, z, half of its width, x, y, z, height of the room].
// A ninth number says how much deeper the land is left out: where a floor of boards lies on it, not even a hand's breadth of the slope may lie on the boards.
// In the wall of the shell and in its room the land is left out of the picture anyway (whorl.js, CUT). But feet would still feel it where it goes through the floor of a cave, so there it needs a hole as well.
const inShell = ({ x, y, z }) => { const [ax, az] = axis(y), q = Math.atan2(x - ax, z - az) / (2 * Math.PI) - SPIRAL.from / 360; for (let t = q - Math.floor(q); t < SPIRAL.turns + 1; t++) if (y < ledgeAt(t)) return Math.hypot(x - ax, z - az) < outer(t) - .3; return false }
export function holesOf(world) {
  const f = world.tables.height.at, down = world.options.water, out = corridorIn(world, f, down)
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
// The corridor of the School (school.js) is such a room, too. On one night in four its level place is smaller than the house, and the slope comes in through the walls. Then the house stands in the hill with one end, and one still walks through all of it.
// Beyond 21.6 meters the corridor is drawn a little higher than it is (near_, corridor.js), so a low slope does no harm there. Without any hole the whole land is cheaper to draw, so nothing is cut without a reason.
function corridorIn({ marks = [] }, f, down) {
  const w = marks.find(q => q.key === 'tenpasttwo'); if (!w) return []; const a = w.turn * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), [x, z] = w.at, at = (u, v) => [x + u * c + v * s, z - u * s + v * c], [front, back] = HALL, middle = (front + back) / 2, end = HALF - .8, y = w.y - down + FLOOR
  let comes = false; for (let u = -end; u <= end && !comes; u += .5) comes = [front, middle, back].some(v => f(...at(u, v)) > y + .05 + .2 * Math.max(0, Math.abs(u) - 21.6)); if (!comes) return []
  const [p, q] = at(-end, middle), [r, t] = at(end, middle); return [[p, y, q, (front - back) / 2 + .05, r, y, t, CEILING - FLOOR + .1, .09]]
}
// How much room there is around a point of a way. Beside a cave, in front of its mouth, it is as much as inside.
const roomOf = (p, a, b) => { const q = p.under ? p : a?.under ? a : b?.under ? b : p; return { round: Math.min(q.round ?? 1.3, 4), high: typeof q.high === 'number' ? Math.min(q.high, 5) + .3 * (q.round ?? 1) : 3.2 } }
