// Who answers when the breath comes by: flowers that open, and medusas that rise. Both follow from the time and from the place where they are, so nobody has to tell them, and nobody has to remember anything.
import { part, asks, arrangement, identity, random, ring } from './core.js'
import { blade, orb, tube, turned } from './shapes.js'
import * as kit from './kit.js'
import { clockOf, gaze, poured, puppet } from './giants.js'
import { put } from './stride.js'
import { lerp, soft, TAU } from './earth.js'

// ---------------------------------------------------------------- what stands everywhere, but is only there near the visitor

// Where is the eye of the picture? Without one, as in a test, whoever is called traveler counts.
export const eyeOf = (session, out = [0, 0, 0]) => {
  const stage = session?.audience, seen = stage?.graph && gaze(stage).from; if (seen) { out[0] = seen[0]; out[1] = seen[1]; out[2] = seen[2]; return out }
  const who = session?.graph?.find('traveler')[0], at = who?.self?.at; if (at) { out[0] = at.x; out[1] = at.y + 1.6; out[2] = at.z } else if (who) { out[0] = who.matrix[12]; out[1] = who.matrix[13] + 1.6; out[2] = who.matrix[14] } return out
}

// #region pool
// The land is cut into cells, and the number of a cell says who lives there. A few copies serve all of them: whoever stands in a cell that is left behind goes to one that has just come near.
// The last meters before it is gone, a thing gets small, so nobody sees it come or go.
//   cell, reach, room   how wide a cell is, how far one sees them, and how many there are at most
//   who(x, z, rng)      who lives in the cell around x, z? { x, y, z, turn, size, … }, or null for nobody. The same cell always gives the same answer
//   pieces              [{ part, place(one, t, out, k) }]: the frame of a piece in the world. k: how much of its size is left at this distance
//   stirs(t)            true while something moves. Otherwise the pieces are only placed again when the eye has moved
export function pool(name, { cell = 5, reach = 24, room = 40, seed = 1, who, pieces, stirs = () => false }) {
  const known = new Map(), slots = Array.from({ length: room }, () => null), spots = [], eye = [1e9, 0, 1e9], last = [1e9, 1e9], run = { t: 0, slots, stirred: true, odd: 1 }, NOWHERE = put(identity(), 0, -400, 0, 0, 1, 0, 0, 0, 1, 1e-3)
  const at = (i, j) => { const key = i + ',' + j; if (known.has(key)) return known.get(key); if (known.size > 6000) known.clear(); const rng = random(`${name} ${seed} ${key}`), one = who((i + rng(.12, .88)) * cell, (j + rng(.12, .88)) * cell, rng); if (one) { one.key = key; one.far = 0 } known.set(key, one); return one }
  // The colors of a copy belong to the region where it stands, and it changes its place. A light that can change is what makes the stage ask for them again.
  slots.forEach((_, s) => pieces.forEach((q, p) => { const frame = Float64Array.from(NOWHERE); spots.push({ s, q, frame, spot: { m: Array.from(NOWHERE), i: s, n: room, id: s * pieces.length + p, part: q.part, pose: () => frame } }) }))
  function choose([x, , z]) {
    const near = [], n = Math.ceil(reach / cell), a = Math.floor(x / cell), b = Math.floor(z / cell)
    for (let j = b - n; j <= b + n; j++) for (let i = a - n; i <= a + n; i++) { const one = at(i, j); if (one && (one.far = Math.hypot(one.x - x, one.z - z)) < reach) near.push(one) }
    if (near.length > room) near.sort((p, q) => p.far - q.far).splice(room)
    const stay = new Set(near); for (let s = 0; s < room; s++) if (slots[s] && !stay.delete(slots[s])) slots[s] = null
    for (const one of stay) slots[slots.indexOf(null)] = one
    run.edge = near.length === room ? near.at(-1).far : reach          // where too many live, those that are farthest are the smallest
  }
  function pose(t) { run.t = t; for (const { s, q, frame } of spots) { const one = slots[s]; if (one) q.place(one, t, frame, soft(run.edge, run.edge * .78, one.far)); else if (frame[13] !== -400) for (let k = 0; k < 16; k++) frame[k] = NOWHERE[k] } }
  const act = ({ self, world, t: own }) => {
    const t = clockOf(world, own); if (t === run.last) return; run.last = t; const [x, , z] = eyeOf(world, eye), moved = Math.hypot(x - last[0], z - last[1]) > .4; run.stirred = moved || stirs(t, eye); if (!run.stirred) return
    if (moved) { choose(eye); last[0] = x; last[1] = z } pose(t); run.odd = -run.odd; self.at.y = run.odd * 3e-6
  }
  return { part: part(name).state({}).act(act).emit(part('pieces'), arrangement.from({ label: 'pieces', refs: [], roams: null, makes: [...new Set(pieces.map(q => q.part.name))], frames: () => spots.map(s => s.spot) })), run, at, choose, pose, spots }
}
// #endregion

// ---------------------------------------------------------------- flowers

// #region cups
// A flower that is closed all day. When the breath comes by it opens within four seconds, and its heart shines. It stays open for as long as something falls out of the air.
// It is one form that is drawn narrow and tall, or wide and flat, so a meadow of them costs as much as two flowers.
const head = () => poured('cup head', 520, () => {
  const leaf = (long, wide, curl) => blade({ length: long, width: wide, curl, belly: .56, fold: .2 }).steps(6), petal = part('petal').marks('leaf').tone('white')
  return part('head')
    .emit(petal.shape(leaf(1, .60, .34)).tint('petal').fade('light').shade('red').tilt(46), ring(7, { radius: .07 }))
    .emit(petal.shape(leaf(.74, .40, .3)).tint('flower').fade('petal').shade('wine').tilt(27).turn(26), ring(7, { radius: .05 }))
    .emit(part('heart').shape(turned([[.05, .02], [.17, .10], [.20, .24], [.12, .36], [0, .40]]).ridges(7, .08).sides(14).steps(7)).tint('light').fade('sun').shade('flower').glow(1))
    .emit(part('thread').shape(tube([[0, .2, 0], [.04, .5, 0], [.16, .78, 0]], u => .022 - .008 * u).sides(4)).tint('light').shade('petal').turn(9).emit(part('grain').shape(orb({ size: .12, detail: 0 })).tint('light').fade('sun').glow(1).follow([.16, .78, 0])), ring(6, { radius: .04 }))
})
const foot = () => poured('cup stem', 150, () => part('foot').emit(part('stem').shape(tube([[0, -.1, 0], [.05, .35, .02], [-.03, .7, .04], [0, 1, 0]], u => .035 - .012 * u).sides(5)).marks('skin').tint('moss').shade('under').fade('petal')).emit(part('blade').shape(blade({ length: .62, width: .16, curl: .9, fold: .3 }).steps(4)).marks('leaf').tint('moss').shade('under').fade('mint').tilt(34), ring(3, { radius: .03 })))
export const cups = asks('cups', { room: 36, reach: 24, seed: 1, share: null }, ({ breath, height, trail = () => 0, region = () => null, keep = [] }, { room, reach, seed, share }) => {
  const SHARE = share ?? { forest: .45, terraces: .55, fen: .5, landing: .16, hollow: .6, throat: .3, whorl: .3 }
  const who = (x, z, rng) => {
    const much = (SHARE[region(x, z)] ?? 0) * soft(.05, .3, breath.drift(x, z)); if (rng() > much) return null
    const y = height(x, z), sx = height(x + .4, z) - height(x - .4, z), sz = height(x, z + .4) - height(x, z - .4); if (y < -1.5 || Math.hypot(sx, sz) > .7 || trail(x, z) > .12 || keep.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return null          // not in deep water, not on a wall, not on a way, and not where somebody wants to keep a place free
    const floats = y < .06, tall = floats ? .16 : rng(.4, 1.05); return { x, y: floats ? .02 : y - .03, z, turn: rng(TAU), lean: rng(-.16, .16), size: rng(.8, 1.45), tall, wait: rng(0, 2.6), floats }
  }
  // How far is it open, from 0 to 1? Everybody waits for a moment of its own.
  const open = (one, t) => breath.answer(one.x, one.z, t - one.wait)
  const g = pool('cups', { cell: 3.4, reach, room, seed, who, pieces: [
    { part: foot(), place: (one, t, out, k) => put(out, one.x, one.y, one.z, one.lean, 1, .5 * one.lean, Math.sin(one.turn), 0, Math.cos(one.turn), Math.max(1e-3, k * one.tall)) },
    { part: head(), place: (one, t, out, k) => {
      const o = open(one, t), s = Math.max(1e-3, k * one.size * .42), l = Math.hypot(one.lean, 1, .5 * one.lean), up = k * one.tall * .985; put(out, one.x + up * one.lean / l, one.y + up / l, one.z + up * .5 * one.lean / l, one.lean, 1, .5 * one.lean, Math.sin(one.turn), 0, Math.cos(one.turn), 1)
      const wide = s * lerp(.20, 1.22, o), high = s * lerp(1.28, .84, o); for (const q of [0, 1, 2, 8, 9, 10]) out[q] *= wide; for (const q of [4, 5, 6]) out[q] *= high
    } },
  ], stirs: (t, [x, , z]) => { const s = breath.since(x, z, t); return s > -8 && s < 74 } })
  return { ...g, open, who }
})
// #endregion

// ---------------------------------------------------------------- medusas

// #region medusas
// They hang low in the shade, folded, and nobody thinks of them. When the breath comes, they beat their way up into what it carries. A minute later they are down again.
// homes: [x, z, how high they rise, how large]. height: the ground. In between they drift around their home on a loop of their own.
export const medusas = asks('medusas', { seed: 1 }, ({ breath, height, homes }, { seed }) => {
  const bell = poured('medusa bell', 1700, () => part('bell').emit(kit.medusa({ size: 1, threads: 11 })))
  return homes.map(([hx, hz, rise = 10, size = 1.2], i) => {
    const rng = random(`medusa ${seed} ${i}`), a = rng(TAU), wide = rng(1.6, 3.4), pace = rng(.05, .09), wait = rng(0, 5), beat = rng(1.5, 2.1)
    const moment = (t, run) => {
      const o = breath.answer(hx, hz, t - wait), up = o * o * (3 - 2 * o), q = a + pace * t, x = hx + wide * Math.sin(q) + .8 * Math.sin(2.3 * q + 1), z = hz + wide * Math.cos(1.31 * q), floor = Math.max(0, height(x, z))
      const p = run.at; p.x = x; p.z = z; p.turn = .2 * t * pace * 9 + a; p.y = floor + size * (1.75 + .18 * Math.sin(.6 * t + a)) + up * rise + up * .5 * Math.sin(beat * t); run.open = o; p.up[0] = .12 * Math.sin(.5 * t + a) * (.3 + o); p.up[2] = .12 * Math.cos(.43 * t + a) * (.3 + o); p.up[1] = Math.sqrt(1 - p.up[0] ** 2 - p.up[2] ** 2)
    }
    return puppet('medusa', { size, wide: 3 * size, far: 60 + 50 * size, moment, pieces: [{ part: bell, i, place(run, out) { const b = Math.sin(beat * run.t), o = run.open ?? 0, r = 1 + (.05 + .09 * o) * b - .16 * (1 - o), h = 1 - (.05 + .10 * o) * b + .10 * (1 - o); put(out, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1); for (const q of [0, 1, 2, 8, 9, 10]) out[q] *= r; for (const q of [4, 5, 6]) out[q] *= h } }] })
  })
})
// #endregion
