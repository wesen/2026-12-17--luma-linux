// What leads to a hidden place. From somewhere beside a way it goes over the ground, around a corner, and up to a gap in a wall: prints of boots or labels with numbers, which one sees by lamp, or beads and a cable with a pulse, which one sees in the dark. Not every hidden place has something like this, and no floor has all of them.
import { part, aloft, random } from './core.js'
import { tiles } from './tiles.js'
import { solids } from './feet.js'
import { nook, FLOOR, STUFF, mood } from './corner.js'

// boots and labels are seen by lamp, beads and cable in the dark, and a matchbox now and then in both.
export const LEADS = { camp: 'boots', mill: 'beads', sprouts: 'beads', bright: 'beads', counted: 'labels', drawers: 'labels', heart: 'cable', mirror: 'cable', model: 'boxes', slides: 'boots' }
Object.assign(STUFF, { bead: { marks: 'plain', tint: 'mint', shade: 'mint', glow: mood.shy(.9), tone: 'white' } })

// #region path
// The shortest line on foot from the front of a place to the next way: a search over squares of one meter, no step higher than a foot takes, and around everything else that stands there.
// near: what stops a foot there, from solids() in feet.js.
export function pathTo(world, p, { far = 58, near = () => [] } = {}) {
  const H = (x, z) => world.tables.height.at(x, z), n = 2 * far + 1, [X, Z] = p.front.map(Math.round), key = (i, j) => (j + far) * n + i + far, from = new Int32Array(n * n).fill(-2), goal = new Set(), full = [...world.finds, ...world.hideouts].map(q => [...q.at, q.room + (q === p ? .3 : .6)]), list = [[0, 0]]; from[key(0, 0)] = -1
  for (const w of world.ways) if (w.kind === 'trodden' || w.kind === 'trail') for (const [x, y, z] of w.points) { const i = Math.round(x) - X, j = Math.round(z) - Z; if (Math.abs(i) <= far && Math.abs(j) <= far && Math.abs(H(x, z) - y) < .7) goal.add(key(i, j)) } if (!goal.size) return null
  for (let k = 0; k < list.length; k++) {
    const [i, j] = list[k], q = key(i, j); if (goal.has(q)) { const out = []; for (let r = q; r >= 0; r = from[r]) out.push([X + r % n - far, Z + Math.floor(r / n) - far]); return out.map(([x, z]) => [x, H(x, z), z]) } const h = H(X + i, Z + j)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const I = i + a, J = j + b; if (Math.abs(I) > far || Math.abs(J) > far) continue; const r = key(I, J); if (from[r] !== -2) continue; const x = X + I, z = Z + J, g = H(x, z); if (Math.abs(g - h) > (a && b ? .8 : .6) || g < (world.options.water ?? 0) + .1 || full.some(([u, w, d]) => (u - x) ** 2 + (w - z) ** 2 < d * d) || near(x, z).some(q => q.top > g + .5 && q.y < g + 2 && Math.hypot(q.x - x, q.z - z) < q.wide + .45)) continue; from[r] = q; list.push([I, J]) }
  } return null
}
// #endregion

// #region leadsTo
// Which of them has something that leads to it, and where does it lie? [{ key, kind, points }], from near the way to the gap. It does not begin on the way itself, but some steps beside it.
const known = new WeakMap()
export function leadsTo(world, { share = .62, grown = null } = {}) {
  if (known.has(world)) return known.get(world); const rng = random('leads ' + (world.seed ?? 1)), near = solids(grown?.layers ?? [], world.trunks ?? []), out = []
  for (const p of world.hideouts ?? []) { const kind = LEADS[p.key], luck = rng(); if (!kind || luck > share) continue; const path = pathTo(world, p, { near }); if (!path || path.length < 8) continue
    // The corners of the squares are made round.
    let line = path.slice(3); for (let r = 0; r < 3; r++) line = line.map((q, i) => i && i < line.length - 1 ? [0, 1, 2].map(k => k === 1 ? q[1] : (line[i - 1][k] + 2 * q[k] + line[i + 1][k]) / 4) : q); out.push({ key: p.key, kind, points: line.map(([x, , z]) => [x, world.tables.height.at(x, z), z]) }) }
  known.set(world, out); return out
}
// #endregion

// #region leads
// Every square of 16 meters has what lies in it as one thing.
export function leads(world, { about = 'traveler', grown = null } = {}) {
  const cells = new Map(), side = 16, put = (x, y, z, make) => { const i = Math.floor(x / side), j = Math.floor(z / side), k = `${i},${j}`; cells.has(k) || cells.set(k, []); cells.get(k).push(h => make(h, x - (i + .5) * side, y, z - (j + .5) * side)) }
  for (const { key, kind, points } of leadsTo(world, { grown })) {
    const rng = random('lead ' + key); let long = 0, n = 0; const every = { boots: .72, beads: 1.15, labels: 2.6, cable: 1, boxes: 6.5 }[kind]
    if (kind === 'cable') { for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]]; put(...a, (h, x, y, z) => h.pipe('cable', [[x, y + .03, z], [x + b[0] - a[0], b[1] + .03, z + b[2] - a[2]]], .022, 4, false)) } continue }
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], d = Math.hypot(b[0] - a[0], b[2] - a[2]); long += d; if (long < every) continue; long = 0; n++; const turn = Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI, s = n % 2 ? 1 : -1, [x, y, z] = b, off = kind === 'boots' ? .11 : .18 * rng(-1, 1), u = Math.cos(turn / 57.29578) * off * s, w = -Math.sin(turn / 57.29578) * off * s, m = n
      put(x + u, y, z + w, (h, X, Y, Z) => { const F = FLOOR(X, Z, turn + 180, Y); if (kind === 'boots') h.sole('soot', F, [0, 0], 5 * s, .28, { left: s < 0 }); else if (kind === 'beads') h.lathe('bead', [X, Y, Z], [0, 1, 0], [[0, .016], [.010, .022], [.022, .014], [.026, 0]], 6); else if (kind === 'labels') { h.plate('paper', F, -.07, -.035, .07, .035, .004); h.write('soot', m, { ...F, at: [F.at[0] - F.v[0] * .022, F.at[1], F.at[2] - F.v[2] * .022] }, .044, { middle: true, w: .007, off: .007 }) } else h.at({ at: [X, Y, Z], turn: turn + rng(-40, 40) }, h => { h.box('paper', [-.032, 0, -.019], [.032, .014, .019], 'd'); h.box('worn', [-.026, .002, .019], [.026, .012, .030], 'd') }) })
    }
  }
  if (!cells.size) return null; const made = new Map(); return part('leads').emit(part('few').emit(c => { const k = `${c.tile.i},${c.tile.j}`, list = cells.get(k); if (!list) return part('few'); if (!made.has(k)) made.set(k, nook(h => list.forEach(f => f(h)), 'lead ' + k)); return part('few').emit(made.get(k), aloft([[(c.tile.i + .5) * side - c.at.x, -c.at.y, (c.tile.j + .5) * side - c.at.z]])) }), tiles({ side, near: 34, about }))
}
// #endregion
