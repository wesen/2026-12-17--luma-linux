// What the net of ways needs besides the ground (net.js, trails.js): pontoons and crates in the water, ducts, a pipe that has fallen, a crossing on cables, and the signs that somebody has left along a trail.
// Every maker gets a run of points { x, y, z, … } around its own middle. All of it is steel (steel.js), and only the crust on the hidden pontoons is alive.
import { part, asks, aloft } from './core.js'
import { corridor, railing, FAR } from './spans.js'
import { Steel, built, framesOf, lineOf, bundle, cable, tube, random, unit, cross, shape, add, sub, UP, hold, lerp } from './steel.js'

const once = aloft([[0, 0, 0]]), TAU = 2 * Math.PI, P = (f, side, up = 0) => [f.p[0] + f.right[0] * side, f.p[1] + up, f.p[2] + f.right[2] * side], three = p => [p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]]
const steel = (name, made, far = []) => part(name).shape(built(name, made, undefined, far)).marks('steel').tint('slate').shade('dark')

// #region stepstones
// What floats, one step apart, none of it quite in line: pontoons, crates, a drum on its side, a plate on two floats. The points are the places where a foot stands.
// pale: a hidden row. Along its edges a crust has grown that one sees only in the dark.
export const stepstones = asks('stepstones', { seed: 1, pale: false }, (list, { seed, pale }) => {
  const rng = random('floats' + seed), spots = list.map((p, i) => { const q = list[Math.min(list.length - 1, i + 1)], o = list[Math.max(0, i - 1)], turn = Math.atan2(q.x - o.x, q.z - o.z) + rng(-.22, .22), s = [Math.cos(turn), 0, -Math.sin(turn)], a = [Math.sin(turn), 0, Math.cos(turn)]; return { p: add([p.x, p.y, p.z], s, rng(-.12, .12)), s, a, kind: Math.floor(rng() * 4.99), wide: rng(.42, .55), deep: rng(.40, .50), tip: rng(-.03, .03) } })
  const floats = steel('floats', (k, share) => {
    for (const { p, s, a, kind, wide, deep, tip } of spots) {
      const r = add(s.map(v => v * wide), UP, tip), f = a.map(v => v * deep), top = -.02; if (share < .3) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(add(add(p, r, u), f, v), UP, top)); k.in('foam').quad(...c); if (share > .1) { k.in('slate'); for (let j = 0; j < 4; j++) { const e = c[(j + 1) % 4]; k.quad(c[j], e, add(e, UP, -.5), add(c[j], UP, -.5)) } } continue }
      if (kind === 0) { k.in('slate').box(add(p, UP, top - .30), r, [0, .28, 0], f, { kind: 700 }); k.in('foam').box(add(p, UP, top - .03), r.map(v => v * 1.05), [0, .035, 0], f.map(v => v * 1.05)); for (const u of [-1, 1]) k.in('stone').box(add(add(p, UP, top - .32), r, u * 1.02), s.map(v => v * .03), [0, .27, 0], f.map(v => v * .16)) }
      else if (kind === 1) { k.in('slate').box(add(p, UP, top - .02), r.map(v => v * 1.08), [0, .025, 0], f.map(v => v * 1.08)); for (const u of [-1, 1]) for (let j = 0; j < 6; j++) { const c = add(add(p, r, u * .62), UP, top - .22), q = (t, z) => add(add(add(c, s, Math.cos(t) * .19), UP, Math.sin(t) * .19), a, z * deep * 1.1), t = j / 6 * TAU, v = (j + 1) / 6 * TAU; k.in(u < 0 ? 'stone' : 'dark').quad(q(t, 1), q(t, -1), q(v, -1), q(v, 1)); if (j < 2) k.quad(q(j * Math.PI, 1), q(j * Math.PI + TAU / 6, 1), q(j * Math.PI + TAU / 3, 1), q(j * Math.PI + TAU / 2, 1)).quad(q(j * Math.PI + TAU / 2, -1), q(j * Math.PI + TAU / 3, -1), q(j * Math.PI + TAU / 6, -1), q(j * Math.PI, -1)) } }
      else { const h = kind === 2 ? .36 : .26; k.in('slate').box(add(p, UP, top - h), r, [0, h, 0], f, { kind: kind === 3 ? 100 : 0 }); k.in('foam'); for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const m = add(add(add(p, r, u), f, v), UP, top - .02); u ? k.box(m, s.map(v => v * .035), [0, .035, 0], f.map(v => v * 1.03)) : k.box(m, r.map(v => v * 1.03), [0, .035, 0], a.map(v => v * .035)) } if (share > .3) for (const u of [-1, 1]) for (const v of [-1, 1]) k.in('stone').box(add(add(add(p, r, u), f, v), UP, top - h), s.map(v => v * .035), [0, h, 0], a.map(v => v * .035)) }
    }
    // A line along which they are moored.
    k.in('dark'); if (share > .3) for (let i = 1; i < spots.length; i++) cable(k, add(spots[i - 1].p, spots[i - 1].s, -.42), add(spots[i].p, spots[i].s, -.42), .16, .02, { pieces: 3 })
  }, FAR)
  const all = part('stepstones').emit(floats, once); if (!pale) return all
  return all.emit(part('crust').marks('leaf').tint('mint').shade('moss').glow(.55).shape(built('crust', k => { const rng = random('crust' + seed); for (const { p, s, a, wide, deep } of spots) for (let j = 0; j < 9; j++) { const side = Math.floor(rng() * 4), t = rng(-1, 1), [u, v] = [[1, t], [-1, t], [t, 1], [t, -1]][side], m = add(add(add(p, s, u * wide * 1.02), a, v * deep * 1.02), UP, -.03 - .10 * rng()), r = .03 + .05 * rng() ** 2; k.box(m, s.map(q => q * r), [0, r * .6, 0], a.map(q => q * r)) } })), once)
})
// #endregion

// #region cave
// A duct or a corridor below the ground. Each point says how much room there is: round is half of its width, high the height of the ceiling. open: does it come out at its beginning and at its end?
// land: a function of (x, z). Where it comes out, its walls end at the land, and there is no ceiling above that.
export const cave = asks('cave', { seed: 1, open: [true, true], land: null, tint: null, shade: null, floor: null, damp: null }, (list, { seed, open, land }) =>
  part('cave').emit(steel('duct', (k, share) => { const some = share > .3 ? list : list.filter((_, i) => i % 2 === 0 || i === list.length - 1); corridor(k, some.map(three), { room: i => ({ round: some[i].round * 1.03, high: some[i].high + .25 * Math.max(0, some[i].round - 1.5) }), land, open, seed, ribs: share > .3 ? 2.4 : 1e9, near: share > .3 }) }, [[.25, 70]]), once))
// #endregion

// #region hollowlog
// A pipe as high as a room that has broken off and lies here. One walks through it on a grating. Here and there its back has rusted through. long: in meters, wide: half of the room inside. It lies along z, and one walks on y = 0.
export const hollowlog = asks('hollowlog', { long: 18, wide: 1.5, seed: 1 }, ({ long, wide, seed }) => {
  const N = 14, middle = wide * .72, R = wide * 1.04, rings = Math.max(4, Math.round(long / 1.1))
  return part('hollowlog').emit(steel('deadpipe', (k, share) => {
    const rng = random('deadpipe' + seed), near = share > .3, holes = Array.from({ length: 3 }, () => [rng(.15, .85) * long, rng(.3, .7) * Math.PI, rng(.7, 1.3)]), end = j => .5 + .6 * Math.abs(Math.sin(j * 2.3 + seed)), at = (i, j, r) => { const a = (j % N) / N * TAU, z = lerp(-long / 2 + (i === 0 ? end(j % N) - .6 : 0), long / 2 - (i === rings ? end((j + 5) % N) - .6 : 0), i / rings); return [r * Math.cos(a), middle + r * Math.sin(a), z] }
    for (let i = 0; i < rings; i++) for (let j = 0; j < N; j++) { const a = (j + .5) / N * TAU, z = (i + .5) / rings * long; if (holes.some(([q, b, r]) => Math.hypot(z - q, (a - b) * R) < r)) continue; const uv = [[i * .1, j], [i * .1, j + 1], [i * .1, j + 1], [i * .1, j]]; k.in('stone').quad(at(i, j, R + .09), at(i, j + 1, R + .09), at(i + 1, j + 1, R + .09), at(i + 1, j, R + .09), uv); k.in('under').quad(at(i, j + 1, R), at(i, j, R), at(i + 1, j, R), at(i + 1, j + 1, R), uv) }
    for (let i = 0; i <= Math.floor(long / 5); i++) { const z = -long / 2 + 1 + i * (long - 2) / Math.floor(long / 5), ring = (j, r, d) => { const a = j / N * TAU; return [r * Math.cos(a), middle + r * Math.sin(a), z + d] }; k.in('foam'); for (let j = 0; j < N; j++) k.quad(ring(j, R + .26, -.09), ring(j + 1, R + .26, -.09), ring(j + 1, R + .26, .09), ring(j, R + .26, .09)).quad(ring(j, R, .09), ring(j, R + .26, .09), ring(j + 1, R + .26, .09), ring(j + 1, R, .09)).quad(ring(j + 1, R, -.09), ring(j + 1, R + .26, -.09), ring(j, R + .26, -.09), ring(j, R, -.09)) }
    const F = framesOf(lineOf([[0, 0, -long / 2 + .5], [0, 0, 0], [0, 0, long / 2 - .5]]), 1.2, { most: 4.8 }), w = Math.min(1.5, wide); k.in('slate').deck(F, w, 0, { kind: 100 }); for (const s of [-1, 1]) k.in('foam').strip(F, s * w / 2, -.03, .05, .09)
    if (near) for (let i = 0; i < 5; i++) { const z = rng(-.42, .42) * long, a = rng(.6, Math.PI - .6), o = [R * Math.cos(a), middle + R * Math.sin(a), z]; k.in('dark'); cable(k, o, add(o, [rng(-.3, .3), -rng(.4, 1.1), rng(-.3, .3)]), 0, .02, { pieces: 3 }) }
  }), once)
})
// #endregion

// #region leaningtrunk
// A pipe that has fallen against something, and has stayed like that. Somebody has welded rungs onto it, because one goes up there. The points are where the feet stand.
export const leaningtrunk = asks('leaningtrunk', { thick: 1.0, seed: 1 }, (list, { thick, seed }) => {
  const line = lineOf(list.map(three)), L = line.long, r = thick
  const stem = lineOf([add(line.at(0), line.frame(0).ahead, -2.6), ...list.map(three), add(line.at(L), line.frame(L).ahead, 2)].map(p => [p[0], p[1] - r - .05, p[2]]))
  return part('leaningtrunk').emit(part('stem').shape(tube(Array.from({ length: 12 }, (_, i) => stem.at(i / 11 * stem.long)), r).sides(12).steps(Math.max(12, Math.round(L / 1.6)))).marks('steel').tint('stone').shade('dark'), once).emit(steel('rungs', (k, share) => {
    const rng = random('rungs' + seed), n = Math.round(L / .55); for (let i = 0; i < n; i++) { if (rng() < .06) continue; const f = line.frame((i + .5) / n * L); k.in('foam').beam(P(f, -.42 - .06 * rng(), -.012), P(f, .42 + .06 * rng(), -.012), .07, .06) }
    for (let d = 1; d < stem.long; d += 5.2) { const f = stem.frame(d), at = (a, q, o) => add(add(add(f.p, f.right, Math.cos(a) * q), f.up, Math.sin(a) * q), f.ahead, o); k.in('stone'); for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, b = (j + 1) / 12 * TAU; if (Math.sin((a + b) / 2) > .8) continue; k.quad(at(a, r + .2, -.1), at(a, r + .2, .1), at(b, r + .2, .1), at(b, r + .2, -.1)).quad(at(a, r, .1), at(b, r, .1), at(b, r + .2, .1), at(a, r + .2, .1)).quad(at(b, r, -.1), at(a, r, -.1), at(a, r + .2, -.1), at(b, r + .2, -.1)) } }
    // Its lower end is open, and what was in it has come out.
    const f = stem.frame(0); for (let i = 0; i < 9 && share > .3; i++) { const a = rng(TAU), q = r * rng(.2, .8), o = add(add(f.p, f.right, Math.cos(a) * q), f.up, Math.sin(a) * q), e = add(add(o, f.ahead, -rng(.8, 2.4)), f.right, rng(-.9, .9)); e[1] -= rng(.2, .8); k.in(i % 3 ? 'dark' : 'slate'); cable(k, o, e, .1, .05, { pieces: 4, sides: 4 }) }
    const side = rng() < .5 ? 1 : -1, R = framesOf(line, 2.4); k.in('stone'); R.forEach((g, i) => { k.beam(P(g, side * .55, -.3), P(g, side * .62, .95), .045, .045, { up: g.ahead }); if (i) cable(k, P(R[i - 1], side * .62, .93), P(g, side * .62, .93), .1 + .15 * rng(), .02, { pieces: 4 }) })
  }), once)
})
// #endregion

// #region ropeway
// Planks and plates that hang on two cables, with two more for the hands. Here and there one is missing, and none is of the same kind as the next one.
export const ropeway = asks('ropeway', { wide: 1.3, seed: 1, hands: true }, (list, { wide, seed, hands }) => {
  const line = lineOf(list.map(three)), L = line.long, w = wide / 2
  return part('ropeway').emit(steel('hanging', (k, share) => {
    const rng = random('hanging' + seed), near = share > .3, step = .44, n = Math.floor(L / step), many = Math.max(2, Math.round(L / 1.8)), top = (i, s) => P(line.frame(L * i / many), s * (w + .07), 1 - .09 * (i % 2))
    if (!near) { const m = Math.max(2, Math.round(L / (share < .1 ? 5 : 1.7))), at = (i, s) => P(line.frame(i / m * L), s * w, 0); for (let i = 0; i < m; i++) k.in(['stone', 'slate', 'under'][i % 3]).quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)); if (hands) for (const s of [-1, 1]) for (let i = 0; i < m; i++) k.in('stone').beam(add(at(i, s), UP, .95), add(at(i + 1, s), UP, .95), share < .1 ? .1 : .06) }
    for (let i = 0; i < n && near; i++) { const f = line.frame((i + .5) * step), kind = rng(); if (rng() < .045) continue; const half = w * (1 + .14 * (rng() - .5)), a = f.ahead, turn = .10 * (rng() - .5), r = add(add(f.right.map(v => v * half), a, turn), UP, .04 * (rng() - .5)), m = add(P(f, .05 * (rng() - .5), -.035), UP, 0); k.in(kind < .2 ? 'foam' : kind < .6 ? 'stone' : kind < .9 ? 'slate' : 'under').box(m, r, [0, .026, 0], unit([a[0], a[1], a[2]]).map(v => v * -step * .43), { kind: kind > .6 && kind < .78 ? 100 : 0 }) }
    if (near) for (const s of [-1, 1]) for (let i = 0; i < many; i++) { const f = line.frame(L * i / many), g = line.frame(L * (i + 1) / many); k.in('slate').beam(P(f, s * w * .86, -.10), P(g, s * w * .86, -.10), .05, .05); if (!hands) continue; k.in('stone').beam(top(i, s), top(i + 1, s), .035, .035); k.beam(P(f, s * w * .9, -.1), top(i, s), .02, .02, { up: f.ahead }); if (near && i % 2) k.beam(P(f, s * w * .9, -.1), top(i + 1, s), .014, .014, { up: f.ahead }) }
    // Where it is fastened: two posts at each end, and cables that go on into the ground.
    for (const e of [0, L]) { const f = line.frame(e), out = e ? 1 : -1; for (const s of [-1, 1]) { k.in('foam').beam(P(f, s * (w + .14), -.5), P(f, s * (w + .14), 1.35), .13, .13, { up: f.ahead }); if (near) k.in('slate').beam(P(f, s * (w + .14), 1.25), add(P(f, s * (w + .3), -.6), f.ahead, out * 1.7), .035, .035) } k.in('stone').beam(P(f, -w - .14, 1.3), P(f, w + .14, 1.3), .07, .07) }
  }, FAR), once)
})
// #endregion

// #region crossing
// What lies over a cut, so that one can go across: a pipe, a mast that has fallen, or slabs of concrete. from and to are the places on both edges where a foot steps on it.
export const crossing = asks('crossing', { kind: 'trunk', seed: 1 }, ([from, to], { kind, seed }) => {
  const long = Math.hypot(to[0] - from[0], to[2] - from[2]), line = lineOf([add(from, sub(to, from), -.9 / long), from, from.map((v, i) => (v + to[i]) / 2), to, add(to, sub(to, from), .9 / long)]), L = line.long
  return part('crossing').emit(steel('crossing', (k, share) => {
    const rng = random('crossing' + seed), F = framesOf(line, 1.2, { most: 4.8 }), near = share > .3
    if (kind === 'slab') { const n = Math.max(2, Math.round(L / 3.2)); for (let i = 0; i < n; i++) { const a = line.at(i / n * L), b = line.at((i + 1) / n * L), f = line.frame((i + .5) / n * L), o = rng(-.12, .12), m = add(add(a.map((v, j) => (v + b[j]) / 2), f.right, o), UP, -.19); k.in('stone').box(m, f.right.map(v => v * .8), [0, .18, 0], sub(a, b).map(v => v * .492), { kind: 700 }) } for (const s of [-1, 1]) k.in('slate').strip(F, s * .5, -.52, .2, .3) }
    else if (kind === 'bone') {          // a mast of bars, on its side, with planks on it
      const n = Math.max(3, Math.round(L / 1.3)), at = (i, s, u) => P(line.frame(i / n * L), s * .5, u); for (const [s, u] of [[-1, -.06], [1, -.06], [0, -.78]]) k.in(u < -.5 ? 'stone' : 'foam').strip(F, s * .5, u, .09, .09); for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.in('slate').beam(at(i, s, -.06), at(i + 1, 0, -.78), .045, .045).beam(at(i, 0, -.78), at(i + 1, s, -.06), .045, .045)
      for (let d = .2; d < L; d += .5) { if (rng() < .08) continue; const f = line.frame(d); k.in(rng() < .5 ? 'slate' : 'stone').box(P(f, .04 * (rng() - .5), -.02), add(f.right.map(v => v * .56), f.ahead, .05 * (rng() - .5)), [0, .022, 0], f.ahead.map(v => v * -.2)) }
    } else { const r = .62, N = 12, c = (f, a, q, o = 0) => add(add(P(f, Math.cos(a) * q, -r - .02 + Math.sin(a) * q), UP, 0), f.ahead, o); for (let i = 1; i < F.length; i++) for (let j = 0; j < N; j++) { const a = j / N * TAU, b = (j + 1) / N * TAU; k.in('stone').quad(c(F[i - 1], a, r), c(F[i], a, r), c(F[i], b, r), c(F[i - 1], b, r)) } for (const d of [.5, L / 2, L - .5]) { const f = line.frame(d); k.in('foam'); for (let j = 0; j < N; j++) { const a = j / N * TAU, b = (j + 1) / N * TAU; if (Math.sin((a + b) / 2) > .8) continue; k.quad(c(f, a, r + .15, -.08), c(f, a, r + .15, .08), c(f, b, r + .15, .08), c(f, b, r + .15, -.08)).quad(c(f, a, r, .08), c(f, b, r, .08), c(f, b, r + .15, .08), c(f, a, r + .15, .08)).quad(c(f, b, r, -.08), c(f, a, r, -.08), c(f, a, r + .15, -.08), c(f, b, r + .15, -.08)) } } for (let d = .4; d < L; d += .5) { const f = line.frame(d); k.in('foam').beam(P(f, -.3, -.01), P(f, .3, -.01), .05, .05) } }
    if (near) { const s = rng() < .5 ? 1 : -1; k.in('stone'); for (const e of [.8, L - .8]) { const f = line.frame(e); k.beam(P(f, s * .72, -.6), P(f, s * .72, 1), .05, .05, { up: f.ahead }) } cable(k, P(line.frame(.8), s * .72, .96), P(line.frame(L - .8), s * .72, .96), .05 * L, .022, { pieces: 6 }) }
  }), once)
})
const KINDS = { forest: 'trunk', fen: 'trunk', terraces: 'slab', landing: 'bone', sands: 'bone' }
export const kindOfCrossing = of => KINDS[of] ?? 'slab'
// #endregion

// #region signs
// What somebody has left beside a trail, so that others find it: three nuts as large as a plate on top of each other, a rag on a rod, a rod that is bent and points ahead. Each of them is one form of a layer that grows.
const sign = (name, made) => part(name).marks('steel').tint('slate').shade('dark').shape(built(name, made))
const nuts = sign('cairnlet', k => { for (const [r, h, y, x, t] of [[.27, .15, 0, 0, .1], [.20, .13, .15, .03, .5], [.14, .11, .28, -.02, .9]]) { const at = (a, u, q = r) => [x + Math.cos(a + t) * q, y - .03 + u, Math.sin(a + t) * q]; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, b = (j + 1) / 6 * TAU; k.in('stone').quad(at(b, 0), at(a, 0), at(a, h), at(b, h)); k.in('foam').quad(at(b, h), at(a, h), at(a, h, r * .5), at(b, h, r * .5)); k.in('dark').quad(at(a, h, r * .5), at(b, h, r * .5), at(b, 0, r * .5), at(a, 0, r * .5)) } } })
const ragstick = part('ragstick').emit(sign('stick', k => k.in('stone').beam([0, -.2, 0], [.02, 1.3, .02], .035, .035).beam([.01, 1.0, .01], [.2, 1.22, .04], .025, .025)), once)
  .emit(part('rag').marks('skin').tint('foam').shade('slate').sway(.5).shape(shape('rag', () => { const k = new Steel(['foam']), at = (i, j) => { const u = i / 5; return [.02 + .44 * u, 1.20 - .1 * u - j * .11 * (1 - .4 * u) - .05 * Math.sin(5 * u), .06 * Math.sin(6 * u + j)] }; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); return k.s })), once)
const bent = sign('twigmark', k => k.in('stone').beam([-.1, .03, -.5], [0, .07, -.05], .035, .035).beam([0, .07, -.05], [.03, .55, .3], .035, .035).beam([.03, .55, .3], [.02, .62, .55], .035, .035).in('foam').box([.02, .62, .57], [.05, 0, 0], [0, .05, 0], [0, 0, .05]))
export const SIGNS = [nuts, ragstick, bent]
// Where they stand along a way: [x, z, turn, which of them], every 17 to 24 meters, once on this side and once on the other.
export function signsAlong(points, seed) {
  const rng = random('signs' + seed), out = []; let next = rng(5, 11), gone = 0
  for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i]; gone += Math.hypot(b.x - a.x, b.z - a.z); if (gone < next || b.deck || b.on === 'shell') continue; next = gone + rng(17, 24); const turn = Math.atan2(b.x - a.x, b.z - a.z), s = out.length % 2 ? 1 : -1, d = rng(.75, 1.05); out.push([b.x + s * d * Math.cos(turn), b.z - s * d * Math.sin(turn), turn, Math.floor(rng() * 2.999)]) }
  return out
}
// #endregion
export { bundle, cross, hold, railing }
