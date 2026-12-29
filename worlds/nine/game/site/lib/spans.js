// What the ways of a floor need where there is no ground: gratings on posts, stairs that hang on a wall, a bridge that spans what nobody has measured, a pipe that one can walk on, corridors, and the roof over the Nave.
// All of it follows lines of points [x, y, z], as the net of ways gives them, and is built with steel.js. Every edge that one walks along is paler than the rest, because the lamp finds it first.
import { part, asks, noise, aloft, points as spots } from './core.js'
import { orb } from './shapes.js'
import { soft, TAU } from './earth.js'
import { Steel, built, framesOf, lineOf, bundle, cable, tube, random, unit, cross, shape, Sheet, add, sub, long as far, UP, hold, lerp } from './steel.js'

const once = aloft([[0, 0, 0]]), P = (f, side, up = 0) => [f.p[0] + f.right[0] * side, f.p[1] + up, f.p[2] + f.right[2] * side]
// A box with six flat sides, around a middle, along three directions.
const crate = (s, p, a, b, c, u = 0, v = 0) => { for (const [n, e, f] of [[a, b, c], [a.map(q => -q), c, b], [b, c, a], [b.map(q => -q), a, c], [c, a, b], [c.map(q => -q), b, a]]) { const m = add(p, n), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => s.vertex(add(add(m, e, i), f, j), u, v)); s.index.push(q[0], q[1], q[2], q[0], q[2], q[3]) } }
// The usual coat of steel. Its colors stand in the surface itself. FAR: a way that is farther away than this many meters is drawn more simply, with this share of detail. Nobody can count its steps there, and there are a hundred of them.
export const FAR = [[.25, 60], [.08, 120]]
const steel = (name, made, far = []) => part(name).shape(built(name, made, undefined, far)).marks('steel').tint('slate').shade('dark')

// #region railing
// A railing along frames: posts, a rail for the hand and one for the knee. Some of it has been missing for a long time, and there somebody has put a chain.
// open: [x, y, z, radius], where another way leaves. Nothing is in the way there.
export const railing = (k, frames, side, { high = 1.06, rng = Math.random, gaps = .1, tint = 'stone', chain = true, share = 1, open = [] } = {}) => {
  const s = Math.sign(side) || 1, free = (e, f) => open.length && open.some(([x, y, z, r]) => { const a = P(e, side), b = P(f, side); return Math.hypot((a[0] + b[0]) / 2 - x, (a[2] + b[2]) / 2 - z) < r + .35 && Math.abs((a[1] + b[1]) / 2 - y) < 2.4 }); let gone = false
  // From far away only the line of the hand is left, a little thicker than it is, and some of the posts.
  if (share < .3) { const thick = share < .1 ? .13 : .085, step = share < .1 ? 4 : 2, F = frames.filter((_, i) => i % step === 0 || i === frames.length - 1); F.forEach((f, i) => { if (share > .1) k.in(tint).beam(P(f, side, -.02), P(f, side, high), .06, .06, { up: f.ahead }); if (i) k.in('foam').beam(P(F[i - 1], side, high), P(f, side, high), thick, thick) }); return k }
  frames.forEach((f, i) => {
    k.in(tint).beam(P(f, side, -.02), P(f, side, high), .05, .05, { up: f.ahead })
    if (!i) return; const e = frames[i - 1], was = gone; gone = !was && rng() < gaps; if (free(e, f)) return
    if (gone) { if (chain) { k.in('slate'); cable(k, P(e, side, high - .06), P(f, side, high - .06), .26, .018, { pieces: 5 }); cable(k, P(e, side, high * .52), P(f, side, high * .52), .2, .018, { pieces: 5 }) } return }
    k.in('foam').beam(P(e, side, high), P(f, side, high), .055, .05); k.in(tint).beam(P(e, side, high * .52), P(f, side, high * .52), .032, .032); k.beam(P(e, side + s * .02, .06), P(f, side + s * .02, .06), .014, .13)
  })
  return k
}
// #endregion

// #region boards
// Gratings from one point to the next, on posts, with a railing on one side. foot: how far the posts reach down. rail: which side has the railing, 1 right, -1 left, 0 none. stair: steps in place of plates, on brackets that go into the wall.
export const boards = asks('boards', { wide: 2.2, foot: 2.4, rail: 1, seed: 1, stair: false, open: [] }, (list, { wide, foot, rail, seed, stair, open }) => {
  const line = lineOf(list), L = line.long, w = wide / 2
  return steel('boards', (k, share) => {
    const rng = random('walk' + seed), near = share > .3, F = framesOf(line, 1.2, { most: near ? 4.8 : 12 }), R = framesOf(line, stair ? 1.6 : 2.4)
    if (!near && stair) { slope(k, line, w - .04, -.03, share, 'slate'); for (const s of [-1, 1]) k.in(s === rail ? 'foam' : 'stone').strip(F, s * w, -.05, .08, .30) }
    else if (stair) {
      const rise = Math.abs(list.at(-1)[1] - list[0][1]), n = Math.max(2, Math.round(Math.max(rise / .2, L / .42)))
      for (let i = 0; i < n; i++) { const f = line.frame((i + .5) / n * L), a = unit([f.ahead[0], 0, f.ahead[2]]), m = P(f, 0, -.03), deep = Math.min(.17, L / n * .56), up = f.ahead[1] >= 0 ? -1 : 1; k.in('slate').box(m, f.right.map(v => v * (w - .04)), [0, .022, 0], a.map(v => v * -deep), { kind: 0 }); k.in('foam').box(add(add(m, a, up * deep), UP, .004), f.right.map(v => v * (w - .04)), [0, .034, 0], a.map(v => v * -.022), { open: true }) }
      for (const s of [-1, 1]) k.in(s === rail ? 'foam' : 'stone').strip(F, s * w, -.05, .06, .30)
      // Brackets: from the side of the railing below the steps into the wall.
      if (near) R.forEach((f, i) => { if (i % 2) return; const s = -(rail || 1); k.in('slate').beam(P(f, -s * w, -.24), P(f, s * (w + .7), -.24), .09, .12); k.beam(P(f, -s * w * .8, -.28), P(f, s * (w + .5), -1.15), .07, .07) })
    } else {
      k.in('slate').deck(F, wide - .08, -.012, { kind: 100 }); k.in('dark').deck(F, wide - .08, -.07, { below: true })
      for (const s of [-1, 1]) k.in('foam').strip(F, s * w, -.075, .07, .21)
      // Across below the plates, posts, and one brace in every field.
      if (near) for (let d = 1.2; d < L; d += 2.4) { const f = line.frame(d); k.in('dark').beam(P(f, -w, -.15), P(f, w, -.15), .08, .12) }
      const n = Math.max(1, Math.round(L / (share < .1 ? 9.6 : 4.8))), legs = Array.from({ length: n }, (_, i) => line.frame((i + .5) / n * L))
      if (foot > .6) legs.forEach((f, i) => { for (const s of [-1, 1]) k.in('slate').beam(P(f, s * (w - .02), -.1), P(f, s * (w + .02), -foot), .13, .13, { up: f.ahead }); k.in('dark').beam(P(f, -w, -.34), P(f, w, -.34 - Math.min(1.5, foot * .5)), .05, .05); const g = legs[i + 1]; if (g && near) k.beam(P(f, -(rail || 1) * w, -.26), P(g, -(rail || 1) * w, -.3 - Math.min(1.4, foot * .5)), .045, .045) })
      // A pipe and a bundle of cables have used the way as well.
      if (near && L > 5) { k.in('stone').strip(F, -(rail || 1) * (w - .3), -.34, .17, .17); k.in('dark').strip(F, -(rail || 1) * (w - .56), -.27, .1, .06) }
      if (near && rail && L > 9 && rng() < .7) { const f = line.frame(L * rng(.25, .75)), o = P(f, rail * (w + .05), .72), a = f.ahead; k.in('foam'); k.quad(...[[-.3, -.2], [.3, -.2], [.3, .2], [-.3, .2]].map(([u, v]) => add(add(o, a, u * -rail), UP, v)).reverse(), [[500, 0], [500.6, 0], [500.6, .4], [500, .4]]).quad(...[[-.3, -.2], [.3, -.2], [.3, .2], [-.3, .2]].map(([u, v]) => add(add(o, a, u * -rail), UP, v))) }
    }
    if (rail) railing(k, R, rail * (w + .03), { rng, gaps: stair ? .04 : .11, share, open })
    // On the other side only an edge that somebody can feel with a foot.
    if (rail && near && !stair) for (let d = .6; d < L; d += 4.8) { const f = line.frame(d); k.in('stone').beam(P(f, -rail * w, 0), P(f, -rail * w, .34), .05, .05, { up: f.ahead }) }
  }, FAR)
})
// #endregion

// #region stairway
// A stair for far away: steps without sides, three at a time, or only a slope with a pale line across it now and then.
const slope = (k, line, w, up, share, tint) => {
  const L = line.long, n = Math.max(1, Math.round(L / (share < .1 ? 4.5 : 1.35))); for (let i = 0; i < n; i++) { const e = line.frame(i / n * L), g = line.frame((i + 1) / n * L), m = P(line.frame((i + .5) / n * L), 0, up)
    if (share < .1) { k.in(tint).quad(P(e, -w, up), P(g, -w, up), P(g, w, up), P(e, w, up)); continue }
    const lift = Math.abs(g.p[1] - e.p[1]) / 2, a = unit([g.p[0] - e.p[0], 0, g.p[2] - e.p[2]]), deep = Math.hypot(g.p[0] - e.p[0], g.p[2] - e.p[2]) / 2 + .03, s = g.p[1] >= e.p[1] ? -1 : 1, c = (q, r, h) => add(add(add(m, e.right, q * w), a, r * s * deep), UP, h); k.in(tint).quad(c(-1, s, 0), c(-1, -s, 0), c(1, -s, 0), c(1, s, 0))
    k.in('foam'); const f = [c(-1, 1, -2 * lift - .05), c(1, 1, -2 * lift - .05), c(1, 1, 0), c(-1, 1, 0)], b = [c(-1, 1, -.09), c(1, 1, -.09), c(1, 1, .02), c(-1, 1, .02)]; k.in(tint).quad(...s < 0 ? f : [f[1], f[0], f[3], f[2]]); k.in('foam').quad(...(s < 0 ? b : [b[1], b[0], b[3], b[2]]).map(q => add(q, a, s * .02))) }
}
// A stair on the ground. of: 'concrete' (cast in one piece, with a wall on both sides), 'steel' (plates on two beams) or 'crates' (whatever was there, one step a little higher than the last). rail: which side has a railing, 0 none.
export const stairway = asks('stairway', { wide: 2, of: 'concrete', rail: 1, seed: 1, open: [] }, (list, { wide, of, rail, seed, open }) => {
  const line = lineOf(list), L = line.long, w = wide / 2
  return steel('stairway', (k, share) => {
    const rng = random('stairway' + seed), near = share > .3, rise = list.slice(1).reduce((n, p, i) => n + Math.abs(p[1] - list[i][1]), 0), n = Math.max(2, Math.round(of === 'crates' ? L / .75 : Math.max(rise / .19, L / .55))), flat = v => unit([v[0], 0, v[2]]), whole = of !== 'crates'
    if (!near) slope(k, line, whole ? w - .06 : w * .84, -.012, share, whole && of === 'steel' ? 'slate' : 'stone')
    for (let i = 0; i < n && near; i++) {
      const f = line.frame((i + .5) / n * L), g = line.frame((i + 1) / n * L), e = line.frame(i / n * L), a = flat(f.ahead), deep = Math.hypot(g.p[0] - e.p[0], g.p[2] - e.p[2]) / 2 + .03, up = f.ahead[1] >= 0 ? -1 : 1, m = P(f, 0, -.012), high = Math.min(.9, Math.abs(g.p[1] - e.p[1]) + (of === 'steel' ? .03 : .5))
      if (of === 'crates') { const t = rng(-.16, .16), r = add(f.right, a, t).map(v => v * w * rng(.72, .95)), b = add(a, f.right, -t).map(v => v * -deep * 1.02), h = .3 + .5 * rng(); k.in(rng() < .5 ? 'slate' : 'stone').box(add(m, UP, -h), r, [0, h, 0], b, { kind: rng() < .3 ? 100 : 0 }); k.in('foam').box(add(add(m, b, up * -.97), UP, -.02), r.map(v => v * 1.02), [0, .03, 0], a.map(v => v * -.03)); continue }
      if (of === 'steel') { k.in('slate').box(add(m, UP, -.02), f.right.map(v => v * (w - .05)), [0, .02, 0], a.map(v => v * -deep), { kind: 100 }) } else k.in('stone').box(add(m, UP, -high / 2), f.right.map(v => v * (w - .1)), [0, high / 2, 0], a.map(v => v * -deep), { kind: 700 })
      k.in('foam').box(add(add(m, a, up * (deep - .03)), UP, .004), f.right.map(v => v * (w - (of === 'steel' ? .05 : .1))), [0, .022, 0], a.map(v => v * -.032), { open: true })
    }
    const F = framesOf(line, 1.2, { most: near ? 4.8 : 12 }); if (of !== 'crates') for (const s of [-1, 1]) k.in(of === 'steel' ? 'foam' : 'stone').strip(F, s * w, of === 'steel' ? -.05 : -.02, of === 'steel' ? .06 : .24, of === 'steel' ? .30 : .52, { kind: of === 'steel' ? 0 : 700 })
    if (rail && of !== 'crates' && L > 2) railing(k, framesOf(line, 1.9), rail * (w + (of === 'steel' ? .03 : 0)), { rng, high: of === 'steel' ? 1.06 : 1.16, gaps: near ? .06 : 0, share, open })
  }, FAR)
})
// #endregion

// #region rootway
// A bridge over nothing: long, thin, and deeper in its middle than at its ends. Two beams above, one below, and bars between them.
export const rootway = asks('rootway', { wide: 2.4, seed: 1, hang: 9, open: [] }, (list, { wide, seed, hang, open }) => {
  const line = lineOf(list), L = line.long, w = wide / 2, deep = Math.min(3.6, 1.1 + L * .055), low = d => -.5 - deep * Math.sin(Math.PI * hold(d / L)) ** .7
  const truss = steel('truss', (k, share) => {
    const rng = random('truss' + seed), near = share > .3, n = Math.max(3, Math.round(L / (near ? 2.6 : share < .1 ? 7.8 : 5.2))), at = i => line.frame(i / n * L), F = framesOf(line, 1.2, { most: near ? 5.2 : 12 })
    k.in('slate').deck(F, wide - .1, -.012, { kind: 100 }); k.in('dark').deck(F, wide - .1, -.08, { below: true }); for (const s of [-1, 1]) k.in('foam').strip(F, s * w, -.09, .10, .26)
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1), m = line.frame((i + .5) / n * L), q = P(m, 0, low((i + .5) / n * L)), last = i ? P(line.frame((i - .5) / n * L), 0, low((i - .5) / n * L)) : null
      if (last) k.in('stone').beam(last, q, .15, .15); for (const s of [-1, 1]) k.in('slate').beam(P(a, s * w, -.2), q, .07, .07).beam(q, P(b, s * w, -.2), .07, .07); if (near) k.in('dark').beam(P(a, -w, -.2), P(a, w, -.2), .09, .13).beam(P(a, -w, -.21), P(b, w, -.21), .045, .045)
    }
    const R = framesOf(line, 2.6); railing(k, R, w + .04, { rng, gaps: .08, share, open }); if (near) R.forEach((f, i) => { k.in('stone').beam(P(f, -w - .04, -.1), P(f, -w - .04, 1), .05, .05, { up: f.ahead }); if (i && near) { k.in('slate'); cable(k, P(R[i - 1], -w - .04, .97), P(f, -w - .04, .97), .10 + .22 * rng(), .02, { pieces: 4 }) } })
    // What hangs below it, and ends somewhere.
    for (let i = 0; i < hang && near; i++) { const f = line.frame(rng(.08, .92) * L), o = P(f, rng(-w, w), -.3), down = 1.5 + 8 * rng() ** 2; k.in('dark'); cable(k, o, add(o, [rng(-.7, .7), -down, rng(-.7, .7)]), -.12 * down * rng(), .03, { pieces: 4 }) }
    for (let i = 0; i < 2; i++) { const a = rng(.05, .3), b = rng(.6, .95), s = i ? 1 : -1; k.in('dark'); cable(k, P(line.frame(a * L), s * w, -.3), P(line.frame(b * L), s * w * .6, -.3), 1.5 + 2.5 * rng(), .045, { pieces: near ? 12 : 6 }) }
  }, FAR)
  return part('rootway').emit(truss, once)
})
// #endregion

// #region pipeline
// A pipe as thick as a room, with flanges, on legs that reach down to the land. Somebody has put gratings and a railing on it. land(x, z) says where the legs have to end.
export const pipeline = asks('pipeline', { round: 1.55, wear: .75, seed: 1, open: [] }, (list, land, { round, seed, open }) => {
  const line = lineOf(list), L = line.long, low = list.map(([x, y, z]) => [x, y - round - .3, z]), rings = Math.max(2, Math.round(L / 6.4))
  const frame = steel('pipeframe', (k, share) => {
    const rng = random('pipe' + seed), near = share > .3, F = framesOf(line, 1.2, { most: near ? 4.8 : 12 }), R = framesOf(line, 2.4), w = .8, side = rng() < .5 ? 1 : -1
    // Flanges, and on every second one bolts.
    for (let i = 0; i <= rings; i++) { const f = line.frame(i / rings * L), c = add(f.p, UP, -round - .3), n = near ? 16 : 8, at = (a, r, d) => add(add(add(c, f.right, Math.cos(a) * round * r), f.up, Math.sin(a) * round * r), f.ahead, d); k.in(i % 3 ? 'stone' : 'foam'); for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU; k.quad(at(a, 1.17, -.13), at(a, 1.17, .13), at(b, 1.17, .13), at(b, 1.17, -.13)).quad(at(a, 1, .13), at(b, 1, .13), at(b, 1.17, .13), at(a, 1.17, .13)).quad(at(b, 1, -.13), at(a, 1, -.13), at(a, 1.17, -.13), at(b, 1.17, -.13)) } }
    k.in('slate').deck(F, 2 * w - .08, -.012, { kind: 100 }); for (const s of [-1, 1]) k.in('foam').strip(F, s * w, -.06, .06, .16); railing(k, R, side * (w + .02), { rng, gaps: .14, share, open })
    if (near) R.forEach((f, i) => { if (i % 2) return; for (const s of [-1, 1]) k.in('dark').beam(P(f, s * w, -.1), P(f, s * w * .9, -.62), .07, .07, { up: f.ahead }) })
    for (let d = 7; d < L - 6; d += rng(11, 15)) { const f = line.frame(d), y = land(f.p[0], f.p[2]), high = f.p[1] - y; if (high < 3.2) continue; const out = s => 1.5 + high * .12, top = s => P(f, s * round * .86, -round - .5), foot = s => P(f, s * out(s), -high - 1.4), mid = (s, u) => top(s).map((v, i) => lerp(v, foot(s)[i], u)); for (const s of [-1, 1]) k.in('slate').beam(top(s), foot(s), .26, .26, { up: f.ahead }); k.in('dark').beam(mid(-1, .06), mid(1, .06), .24, .3).beam(mid(-1, .1), mid(1, .85), .10, .10).beam(mid(1, .1), mid(-1, .85), .10, .10); if (high > 6) k.beam(mid(-1, .85), mid(1, .85), .14, .14) }
  }, FAR)
  return part('pipeline').emit(part('pipe').shape(tube(low, round).sides(14).steps(Math.round(L / 2.4))).marks('steel').tint('stone').shade('dark'), once).emit(frame, once)
})
// #endregion

// #region corridor
// A corridor along a line: a floor, walls and a ceiling, all of them flat, with corners cut off, and a rib every few meters. room(i) says how much room there is at a point: { round: half of its width, high }.
// land: a height above which there is no wall, because the corridor comes out there. open: does it go on at its beginning and at its end? gaps: [x, y, z, radius], where somebody can go out through the wall.
export function corridor(k, list, { room, land = null, open = [true, true], gaps = [], seed = 1, ribs = 2.4, near = true, plate = true } = {}) {
  const rng = random('corridor' + seed), n = list.length, dir = i => { const a = list[Math.max(0, i - 1)], b = list[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l] }
  const ring = (i, more = 0) => { const p = list[i], [ax, , az] = dir(i), { round, high } = room(i), w = round + more, h = high + more * .6, c = Math.min(.55, w * .34, h * .22), at = (s, u) => { let y = p[1] + u, bare = false; if (land && u > .1) { const most = Math.max(p[1] - .3, land(p[0] - az * s, p[2] + ax * s) + .05); if (y > most) { y = most; bare = true } } return Object.assign([p[0] - az * s, y, p[2] + ax * s], { bare }) }; return [at(-w, -.06 - more), at(w, -.06 - more), at(w, h - c), at(w - c, h), at(-w + c, h), at(-w, h - c)] }
  const cut = (a, b, c, d) => { const m = a.map((v, i) => (v + b[i] + c[i] + d[i]) / 4); return gaps.some(([x, y, z, r]) => Math.hypot(m[0] - x, .6 * (m[1] - y), m[2] - z) < r + .25) }
  let d = 0, last = -9; const rows = list.map((_, i) => ring(i)), ribAt = []
  for (let i = 0; i < n; i++) {
    if (i) d += Math.hypot(list[i][0] - list[i - 1][0], list[i][2] - list[i - 1][2]); if (d - last >= ribs - .3) { ribAt.push(i); last = d }
    if (!i) continue; const a = rows[i - 1], b = rows[i], e = d - Math.hypot(list[i][0] - list[i - 1][0], list[i][2] - list[i - 1][2])
    for (let j = 0; j < 6; j++) { const l = (j + 1) % 6; if (a[j].bare && b[j].bare && a[l].bare && b[l].bare || j && cut(a[j], b[j], b[l], a[l])) continue; const h0 = [0, 0, 2.4, 3, 5, 7.4][j], h1 = h0 + [2.4, 2.4, .7, 2, .7, 2.4][j]; k.in(j === 0 ? 'under' : j === 1 || j === 5 ? 'slate' : 'dark').quad(a[j], a[l], b[l], b[j], [[700 + e, h0], [700 + e, h1], [700 + d, h1], [700 + d, h0]]) }
  }
  // Where it does not go on, there is a wall.
  open.forEach((go, end) => { if (go) return; const r = rows[end ? n - 1 : 0]; k.in('slate'); const q = end ? r : [...r].reverse(); k.quad(q[0], q[1], q[2], q[5], [[700, 0], [703, 0], [703, 2.4], [700, 2.4]]).quad(q[5], q[2], q[3], q[4], [[700, 2.4], [703, 2.4], [702.4, 3], [700.6, 3]]) })
  // Ribs: frames that stand a hand's breadth in front of the wall.
  for (const i of ribAt) { const r = ring(i, -.09), [ax, , az] = dir(i), deep = [ax * .11, 0, az * .11]; if (r.slice(2).every(q => q.bare)) continue; for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]) { if (r[a].bare && r[b].bare || cut(r[a], r[b], r[a], r[b])) continue; k.in('stone').beam(r[a], r[b], .2, .2, { up: [ax, 0, az] }) } void deep }
  if (plate) { const F = framesOf(lineOf(list), 1.2, { most: 4.8 }), wide = Math.min(1.5, 1.5 * Math.min(...list.map((_, i) => room(i).round))); k.in('slate').deck(F, wide, .015, { kind: 100 }); for (const s of [-1, 1]) k.in('foam').strip(F, s * wide / 2, -.01, .05, .07) }
  // Two pipes and a tray with cables, on one side below the ceiling.
  if (near) { const s = rng() < .5 ? 1 : -1; for (const [u, v, t, c] of [[.80, .80, .16, 'stone'], [.86, .66, .10, 'slate'], [.90, .52, .07, 'dark']]) { let before = null; for (let i = 0; i < n; i++) { const p = list[i], [ax, , az] = dir(i), { round, high } = room(i), m = [p[0] - az * s * round * u, p[1] + high * v, p[2] + ax * s * round * u]; const out = land && m[1] > land(m[0], m[2]) - .2 || gaps.some(([x, y, z, r]) => Math.hypot(m[0] - x, m[2] - z) < r + .4); if (before && !out) k.in(c).beam(before, m, t, t); before = out ? null : m } } }
  return k
}
// What closes a passage from above: the land as it was before the way was cut, and below it a corridor. over(x, z) is the old height.
export const covered = asks('covered', { wide: 3.2, high: 3, tint: 'stone', land: ['lawn', 'under', 'stone'], gaps: [] }, (list, over, { wide, high, land, gaps }) => {
  const line = lineOf(list), n = Math.max(2, Math.round(line.long / .8)), lid = shape('lid', () => { const s = new Sheet(), m = 8; for (let i = 0; i <= n; i++) { const f = line.frame(i / n * line.long); for (let j = 0; j <= m; j++) { const v = (j / m * 2 - 1) * wide * .8, p = add(f.p, f.right, v); s.vertex([p[0], Math.max(over(p[0], p[2]) + .05, f.p[1] + high + .5), p[2]], 1, 0) } } s.weave(0, n + 1, m + 1, false); s.index.reverse(); return s })
  return part('covered').emit(part('lid').shape(lid).marks('land').tint(land[0]).shade(land[1]).fade(land[2]), once)
    .emit(steel('corridor', (k, share) => corridor(k, list, { room: () => ({ round: wide * .56, high: high + .15 }), gaps, seed: Math.round(list[0][0] * 7 + list[0][2]), ribs: share > .3 ? 2.4 : 1e9, near: share > .3 }), [[.25, 70]]), once)
})
// #endregion

// #region nave
// The roof of the Nave: slabs on beams over the pit, and many of them are gone. In the middle is the largest hole. Cables hang from all of it, and most of them are cut.
export const rootroof = asks('rootroof', { wide: 25, y: 29.5, eye: 4.6, holes: .3, seed: 4, hang: 60, ground: null }, (at, { wide, y, eye, holes, seed, hang, ground }) => {
  const S = 4, sag = d => y + 1.4 * (1 - (d / wide) ** 2) - .9 * soft(eye + 5, eye, d), top = (x, z) => { const d = Math.hypot(x, z); return ground ? lerp(sag(Math.min(d, wide)), ground(x, z) + .1, soft(.72 * wide, 1.0 * wide, d)) : sag(Math.min(d, wide)) }
  const gone = (i, j) => { const x = (i + .5) * S, z = (j + .5) * S, d = Math.hypot(x, z); return d > wide + 1.5 || d < eye + 1.2 || d < wide * .86 && noise(i * .9 + 3, j * .9 + seed) > 1 - holes * 1.15 * (1 - .45 * d / wide) }, put = ([x, h, z]) => [at[0] + x, h, at[1] + z], N = Math.ceil(wide / S) + 1
  return part('rootroof').emit(steel('slabs', (k, share) => {
    const rng = random('nave' + seed), near = share > .3
    for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
      if (gone(i, j)) continue; const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => [a * S, top(a * S, b * S), b * S]), loose = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => gone(i + a, j + b)).length, drop = loose > 1 && rng() < .5 ? rng(.3, 1.1) : 0, tip = Math.floor(rng() * 4), q = c.map(([x, h, z], n) => put([x, h - (n === tip ? drop : n === (tip + 1) % 4 ? drop * .6 : 0), z])), low = q.map(p => add(p, UP, -.42)), uv = [[700 + i * S, j * S], [700 + i * S, j * S + S], [704 + i * S, j * S + S], [704 + i * S, j * S]].map(([a, b]) => [a + 64, b + 64])
      k.in('under').quad(...q, uv); k.in('slate').quad(low[0], low[3], low[2], low[1], [uv[0], uv[3], uv[2], uv[1]]); k.in('foam'); for (let e = 0; e < 4; e++) k.quad(q[e], low[e], low[(e + 1) % 4], q[(e + 1) % 4], [[700, 0], [700, .42], [704, .42], [704, 0]])
    }
    // Beams along both axes, every eight meters. In the middle they are broken off, and the iron sticks out.
    for (const turn of [0, 1]) for (let i = -3; i <= 3; i++) { const o = i * 8, half = Math.sqrt(Math.max(0, (wide + 2) ** 2 - o * o)); if (half < 5) continue; const p = (u, up = 0) => { const x = turn ? o : u, z = turn ? u : o; return put([x, top(x, z) - .42 - .5 - .12 * turn + up, z]) }, gap = Math.abs(o) < eye + 1 ? eye + rng(.4, 1.6) : 0, runs = gap ? [[-half, -gap], [gap, half]] : [[-half, half]]
      for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / 6)); for (let s = 0; s < n; s++) { const u = lerp(a, b, s / n), v = lerp(a, b, (s + 1) / n); k.in('stone').beam(p(u), p(v), .55, .9, { open: s > 0 && s < n - 1 }) } if (gap && near) for (let s = 0; s < 5; s++) { const e = Math.abs(a) === gap ? a : b, q = p(e, rng(-.3, .3)), to = -Math.sign(e) * rng(.5, 1.5); k.in('slate').beam(q, turn ? add(q, [rng(-.3, .3), -rng(0, .7), to]) : add(q, [to, -rng(0, .7), rng(-.3, .3)]), .035, .035) } } }
    for (let i = 0; i < hang; i++) { const a = rng(TAU), d = Math.sqrt(rng(.02, .95)) * wide, x = d * Math.sin(a), z = d * Math.cos(a), down = 1.5 + 13 * rng() ** 2.2, w = rng(-.8, .8), o = put([x, top(x, z) - .9, z]); k.in(i % 3 ? 'dark' : 'slate'); cable(k, o, add(o, [w, -down, rng(-.8, .8)]), 0, i % 7 ? .035 : .10, { pieces: 3, sides: i % 7 ? 3 : 5 }) }
    for (let i = 0; i < 14; i++) { const a = rng(TAU), b = a + rng(1.2, 3), r = wide * rng(.5, .9), p = put([r * Math.sin(a), top(r * Math.sin(a), r * Math.cos(a)) - .8, r * Math.cos(a)]), q = put([r * Math.sin(b), top(r * Math.sin(b), r * Math.cos(b)) - .8, r * Math.cos(b)]); k.in('dark'); cable(k, p, q, rng(1, 4.5), .05, { pieces: 12 }) }
  }), once)
})
// #endregion

// #region chamber
// The first room of the Stem: walls of plates between ribs, a ceiling that draws in towards a ring, and three windows without glass. doors: [degrees, half of the width, height]. windows: [degrees, height, half of the width].
export const chamber = asks('chamber', { wide: 7.4, high: 10.5, doors: [], windows: [], ribs: 14 }, (at, { wide, high, doors, windows, ribs }) => {
  const [x0, y0, z0] = at, R = h => wide * Math.cos(Math.asin(hold(h / high) ** (1 / 1.05))) ** .62, levels = [0, 2.1, 4.2, 6.2, 8, 9.4, 10.2], off = (a, b) => ((a - b) % 360 + 540) % 360 - 180
  const open = (a, h, r) => doors.some(([d, w, t]) => Math.abs(off(a, d)) / 360 * TAU * r < w + .25 && h < t + .1) || windows.some(([d, y, w]) => Math.abs(off(a, d)) / 360 * TAU * r < w && Math.abs(h - y) < w)
  const p = (deg, h, out = 0) => { const a = deg / 360 * TAU, m = Math.round(deg / 360 * ribs * 2) / 2, c = Math.cos(((deg / 360 * ribs + .5) % 1 - .5) * TAU / ribs) / Math.cos(TAU / ribs / 2); void m; const r = (Math.max(.9, R(h)) + out) * c; return [x0 + r * Math.sin(a), y0 + h - (h === 0 ? .5 : 0), z0 + r * Math.cos(a)] }
  return part('chamber').emit(steel('room', (k, share) => {
    const parts = 8, near = share > .3          // every plate has eight columns, and the holes are made of whole ones
    for (const out of [0, .9]) for (let l = 0; l < levels.length - 1; l++) { const rows = [levels[l], (levels[l] * 2 + levels[l + 1]) / 3, (levels[l] + 2 * levels[l + 1]) / 3, levels[l + 1]]; for (let q = 0; q < 3; q++) for (let i = 0; i < ribs; i++) {
      const cells = Array.from({ length: parts }, (_, j) => open((i + (j + .5) / parts) * 360 / ribs, (rows[q] + rows[q + 1]) / 2, wide)); let j = 0
      while (j < parts) { if (cells[j]) { j++; continue } let e = j; while (e < parts && !cells[e]) e++; const a = (i + j / parts) * 360 / ribs, b = (i + e / parts) * 360 / ribs, h = rows[q], g = rows[q + 1], ca = [p(a, h, out), p(b, h, out), p(b, g, out), p(a, g, out)], u = j / parts * 3.3, v = e / parts * 3.3, uv = [[700 + u, h], [700 + v, h], [700 + v, g], [700 + u, g]]; k.in(out ? 'stone' : l > 3 ? 'under' : 'slate'); out ? k.quad(ca[0], ca[1], ca[2], ca[3], uv) : k.quad(ca[1], ca[0], ca[3], ca[2], [uv[1], uv[0], uv[3], uv[2]]); j = e }
    } }
    // Ribs from the floor up to the ring, and a band at every height where plates meet.
    for (let i = 0; i < ribs; i++) { const a = i * 360 / ribs; for (let l = 0; l < levels.length - 1; l++) { const m = (levels[l] + levels[l + 1]) / 2; if (open(a, m, wide) || open(a, levels[l] + .3, wide)) continue; k.in('stone').beam(p(a, levels[l], -.06), p(a, levels[l + 1], -.06), .3, .34, { up: [Math.sin(a / 360 * TAU), 0, Math.cos(a / 360 * TAU)] }) } }
    if (near) for (const [l, h] of levels.entries()) if (l && l < 6) for (let i = 0; i < ribs * 2; i++) { const a = i * 180 / ribs, b = a + 180 / ribs; if (open(a + 90 / ribs, h - .1, wide) || open(a + 90 / ribs, h + .15, wide)) continue; k.in(l === 2 ? 'foam' : 'slate').beam(p(a, h, -.03), p(b, h, -.03), .16, .2) }
    // Frames of the doors and windows, as deep as the wall.
    for (const [d, w, t] of doors) { const e = (w + .25) / wide / TAU * 360; for (const s of [-1, 1]) k.in('foam').beam(p(d + s * e, 0, .45), p(d + s * e, t + .1, .45), 1.1, .16, { up: [Math.cos(d / 360 * TAU), 0, -Math.sin(d / 360 * TAU)] }); k.beam(p(d - e, t + .15, .45), p(d + e, t + .15, .45), 1.1, .2) }
    for (const [d, y, w] of windows) { const e = w / wide / TAU * 360; for (const s of [-1, 1]) { k.in('foam').beam(p(d + s * e, y - w, .45), p(d + s * e, y + w, .45), 1.1, .16, { up: [Math.cos(d / 360 * TAU), 0, -Math.sin(d / 360 * TAU)] }); k.beam(p(d - e, y + s * w, .45), p(d + e, y + s * w, .45), 1.1, .16) } }
  }), once)
})
// #endregion
export { lineOf, bundle, crate, orb, spots, Steel, far, sub, cross }
