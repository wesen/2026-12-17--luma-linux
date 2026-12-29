// Somebody follows whoever walks up among the Thousand. He has an ordinary coat, an ordinary body and an ordinary head, and all the rest of him is legs. (nine/scenes/thousand.js, between, is the drawing.)
// He was not there before. While one is among them he stands at the foot of the slope, where one has come from. He moves only while nobody sees him, and each time he is nearer.
// Then there are five small ones between him and the visitor, then twelve, then twenty, shoulder to shoulder, and all that one sees of them is their backs. He stops behind them, and bends over them. He does not get past.
// Whoever goes on up and looks back from the last row sees nobody, and all of them stand in their rows again. Only one of them is late, and stands in the middle of the way.
// Whoever goes towards him is let through. But then he is not there any more.
//   const story = between(place, world, who)      who: everybody on the slope (thousand.js, whoIs). story.think(now) once for every picture, story.him: { x, y, z, size, … }, story.people(stage): he himself, for a keeper
// For photographs: world.now.between = 1 … 5 shows him as he comes nearer, 6 the slope when he has gone.
import { FACE } from './necks.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'
import { looms, seenAt, visitor } from './wake.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// #region measures
// far: so many meters he is behind the visitor. n: so many of them stand between the two, wall: so many meters from the visitor. The first number of him is only a guess: he stands at the foot of the slope then, wherever that is.
export const STAGES = [null, { far: 27, n: 0 }, { far: 19, n: 0 }, { far: 14, n: 5, wall: 5.4 }, { far: 10.5, n: 12, wall: 4.9 }, { far: 7, n: 20, wall: 4.5 }]
// TALL: how high he is. LEAST: nobody ever comes closer to him than that. SHOULDER: from the middle of one of them to the middle of the next.
export const TALL = 5.3, LEAST = 4, SHOULDER = .205
// CLIMBED: so far one has to be among them before he comes. SEEN, UNSEEN: so long somebody has to have looked at him, and so long to have looked away, before he is nearer. PATIENT: if nobody looks at all, he does not wait longer than that. FOLLOWS: if one goes on, he comes along when one is so many meters farther away than he wants it. TOP: from the last row on he is gone. HEAP: how wide the Heap is at its foot, for whoever is black and does not want to stand before something black.
const CLIMBED = 14, SEEN = .4, UNSEEN = .45, PATIENT = 17, FOLLOWS = 4.5, TOP = 178, HEAP = 58, REST = 90
// #endregion

// #region him
// Two of him: one who stands upright, and one who bends over. With such legs one has to put them far apart for that, like a giraffe. Nobody ever sees how the one becomes the other.
const LEGS = TALL - 1.7 + .82, MEASURES = { wear: 'coat', leg: LEGS, seed: 6, plain: false, cut: { seam: true }, face: { ...FACE, open: .34, brows: .30, old: .12, smile: .02, seed: 6 } }, POSES = [{ weight: .5, stoop: 9, feet: [[.17, 0, .02, 6], [-.17, 0, -.02, -6]] }, { hips: [0, LEGS - .27, -.3], feet: [[1.25, 0, .1, 12], [-1.25, 0, .1, -12]], lean: [66, 0], stoop: 28 }]
let him_ = null; const persons = () => him_ ??= POSES.map(pose => personOf(MEASURES, { pose, more: headed(MEASURES.face) }))
// #endregion

export function between(place, world, who, { kind = () => 1 } = {}) {
  const H = world.tables.height, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rOf = (x, z) => { const [u, v] = place.local(x, z); return Math.hypot(u, v + 155) }
  const him = { x: NaN, y: 0, z: NaN, turn: 0, size: 0, nod: 0, yaw: 0, bends: false }, S = { stage: 0, seen: 0, hid: 9, since: 0, calm: 0, inside: 0, from: null, trail: [], side: 0, late: null, out: 0, last: null, forced: null }
  const sees = (x, y, z) => Math.max(seenAt(x, y + .3, z, .4), seenAt(x, y + 2, z, .4), seenAt(x, y + 3.6, z, .5), seenAt(x, y + TALL - .3, z, .5)) >= .02

  // #region come
  // Where has one come from? The direction to the place on one's own trail that is so many meters away. If the trail is not as long as that, it goes on like its beginning, and without any trail it goes down to the foot.
  const back = (g, d) => { for (let i = S.trail.length - 1; i >= 0; i--) if (far(S.trail[i], g) >= d) return Math.atan2(S.trail[i].x - g.x, S.trail[i].z - g.z); const a = S.trail[0]; return a && far(a, g) > 5 ? Math.atan2(a.x - g.x, a.z - g.z) : Math.atan2(-g.x, -g.z) }
  // A place for him, d meters from the visitor. He is black, so he never stands before the Heap: then he is a little to the side of the way on which one has come. free: nobody else stands there.
  function place_(g, d, foot = false) {
    const heap = Math.atan2(-g.x, -g.z), least = Math.asin(hold(HEAP / Math.max(1, Math.hypot(g.x, g.z)), 0, .95)) + .10, a = back(g, d), off = turned(a - heap), side = S.side ||= Math.abs(off) > .06 ? Math.sign(off) : sideOf(g, heap), from = Math.abs(off) < least ? heap + side * least : a, turns = Math.abs(off) < least ? side : 0
    // At the foot: the first place in this direction that is not on the slope any more.
    if (foot && Math.abs(turned(from - heap)) < 1.4) { const f = [Math.sin(from), Math.cos(from)]; d = 14; while (d < 44 && rOf(g.x + d * f[0], g.z + d * f[1]) > 110) d += .5 }
    let best = null, least_ = 1e9; for (const k of [0, 1, 2, 3, 4, 5, 6]) for (const s of turns ? [turns] : [1, -1]) for (const e of [0, .5, -.5, 1]) { const q = from + s * .05 * k, x = g.x + (d + e) * Math.sin(q), z = g.z + (d + e) * Math.cos(q), y = H.at(x, z), room = Math.min(...who.map(o => Math.hypot(o.home.x - x, o.home.z - z))), costs = k + 2 * Math.abs(e) + (room < .45 ? 30 : 0) + (y < .3 ? 200 : 0) + ((world.wonders ?? []).some(w => Math.hypot(w.at[0] - x, w.at[1] - z) < 4) ? 90 : 0) + (clear([g.x, g.y, g.z], [x, y + 3, z]) ? 0 : 60); if (costs < least_) { least_ = costs; best = { x, y, z } } } return best
  }
  // On the side where the way goes on at the foot of the slope.
  const sideOf = (g, heap) => { const [a, b] = place.place(20, -45); return Math.sign(turned(Math.atan2(a - g.x, b - g.z) - heap)) || 1 }
  const clear = (a, b) => { for (let t = .15; t < .95; t += .1) if (H.at(a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])) > a[1] + t * (b[1] - a[1])) return false; return true }
  // #endregion

  // #region wall
  // n of them stand in a line across the line from him to the visitor, and look at him. Whoever is nearest goes. One with a red bib is among them, if there is one not far away.
  function gather(g, n, d) {
    const a = Math.atan2(him.x - g.x, him.z - g.z), [fx, fz] = [Math.sin(a), Math.cos(a)], mx = g.x + d * fx, mz = g.z + d * fz, near = who.filter(q => !q.fixed && !q.home.own && q.looks === undefined).map(q => [Math.hypot(q.home.x - mx, q.home.z - mz), q]).sort((p, q) => p[0] - q[0]), list = near.slice(0, n).map(q => q[1])
    if (n > 5 && !list.some(q => q.red)) { const red = near.slice(n).find(([r, q]) => q.red && r < 16); if (red) list[n - 1] = red[1] }
    for (const q of who) if (q.to && !list.includes(q)) q.to = null
    // Nobody crosses the way of anybody else.
    const across = q => (q.home.x - mx) * fz - (q.home.z - mz) * fx; list.sort((p, q) => across(p) - across(q)).forEach((q, i) => { const s = (i - (n - 1) / 2) * SHOULDER + .014 * Math.sin(5.1 * q.i), t = .022 * Math.sin(3.7 * q.i), x = mx + s * fz + t * fx, z = mz - s * fx + t * fz; q.to = { x, y: H.at(x, z), z, turn: Math.atan2(him.x - x, him.z - z) + .05 * Math.sin(2.3 * q.i), s } }); S.wall = list
  }
  // All of them go home. One is late.
  const home = late => { for (const q of who) if (q.to) q.to = null; if (!late || !S.wall?.length) return; const q = S.late = S.wall.find(p => p.red) ?? S.wall[S.wall.length >> 1], w = wayAt(q.home); if (w) q.to = { ...w, y: H.at(w.x, w.z), turn: Math.atan2(him.x - w.x, him.z - w.z) } }
  // The middle of the way, nearest to a place.
  const wayAt = p => { let best = null, least = 1e9; for (const w of world.ways ?? []) for (const q of w.points) { const d = Math.hypot(q[0] - p.x, q.at(-1) - p.z); if (d < least) { least = d; best = { x: q[0], z: q.at(-1) } } } return best }
  // #endregion

  // #region think
  const stands_ = (g, stage) => {
    const p = place_(g, STAGES[stage].far, stage === 1); if (!p) return false; if (!S.forced && (sees(p.x, p.y, p.z) || him.size && sees(him.x, him.y, him.z))) return false
    Object.assign(him, p, { size: 1, bends: stage === 5, turn: Math.atan2(g.x - p.x, g.z - p.z) }); him.nod = hold(Math.atan2(p.y + TALL - .2 - g.y, far(p, g)), .20, .7); Object.assign(S, { stage, seen: 0, hid: 0, since: 0, from: { x: g.x, z: g.z }, placed: far(p, g) }); const { n, wall } = STAGES[stage]; if (n) gather(g, n, wall); else home(false); return true
  }, leaves = (late = true) => { if (S.stage && S.stage < 6) home(late); him.size = 0; S.stage = 6; S.out = 0 }
  function think(now) {
    if (S.last === now.t) return; S.last = now.t; const { guest: g, dt } = now, asked = world.now?.between; S.forced = asked !== undefined && asked !== null
    const last = S.trail.at(-1); if (now.fresh || last && far(last, g) > 9) { S.trail.length = 0; if (!S.forced) { S.stage = 0; him.size = 0; for (const q of who) q.to = null } } if (!last || !S.trail.length || far(last, g) > .8) { S.trail.push({ x: g.x, z: g.z }); if (S.trail.length > 110) S.trail.shift() }
    // For a photograph everything stands at once where it belongs, seen from wherever the visitor is.
    if (S.forced) { const at = `${asked} ${g.x.toFixed(1)} ${g.z.toFixed(1)}`; if (S.shown !== at) { S.shown = at; S.side = 0; if (asked >= 6 || asked < 1) { if (asked >= 6) { stands_(g, 5); leaves() } else { home(false); him.size = 0; S.stage = 0 } } else stands_(g, Math.floor(asked)) } return }
    const r = rOf(g.x, g.z), among = kind(g.x, g.z) > .4; S.inside = among ? S.inside + dt : 0
    if (him.size) { if (sees(him.x, him.y, him.z)) { S.seen += dt; S.hid = 0 } else S.hid += dt; S.since += dt; looms(now.dark, .8 * soft(30, 8, far(him, g))) }
    const { stage } = S, d = him.size ? far(him, g) : 0
    // Nobody is there. He comes when one has gone in among them, and does not look back.
    if (!stage) { const first = S.trail[0]; if (among && S.inside > 5 && first && far(first, g) > CLIMBED && r < TOP - 12) { S.side = 0; stands_(g, 1) } return }
    // He has gone. He only comes back when one has been away for a long time.
    if (stage === 6) { const away = !S.late || far(S.late, g) > 55; if (away && S.late) { S.late.to = null; S.late = null } S.out = among || r < 200 && r > 100 ? 0 : S.out + dt; if (S.out > REST && !S.late) S.stage = 0; return }
    if (S.hid < UNSEEN) return
    // Whoever goes towards him does not find him. And whoever has come to the last row, or is far away from him, sees nobody either.
    if (d < S.placed - 1.6 || r > TOP || d > 34 && stage > 1 || !among && far(S.from, g) > 12) { leaves(); return }
    if (stage < 5 && (S.seen > SEEN || S.since > PATIENT && stage < 3)) { if (stands_(g, stage + 1)) now.says.push(['sole', him.x, him.y + .1, him.z]) } else if (stage < 5 && d > STAGES[stage].far + FOLLOWS) stands_(g, stage)
  }
  // #endregion

  // #region people
  // While he is there nobody comes closer to him than four meters, and nobody gets through the wall (thousand.js makes them solid).
  const people = stage => persons().map((person, k) => standingOn(stage, [[0, 0, 0, 0, 0]], { person, name: k ? 'he bends over them' : 'the one with the legs', far: 200, near: 13, middle: 32, solid: () => LEAST + (k ? .8 : 0) - .32, does(q, now) { think(now); const { high } = visitor(); Object.assign(q, { stout: Math.min(.12, .0039 * Math.tan(high) * q.far * (1.45 - .75 * soft(4, 40, q.far))), x: him.x, y: him.y, z: him.z, turn: him.turn, nod: him.nod, yaw: him.yaw, size: him.size && him.bends === !!k ? 1 : 0 }) } }))
  // #endregion
  return { S, him, think, people, get forced() { return S.forced } }
}
