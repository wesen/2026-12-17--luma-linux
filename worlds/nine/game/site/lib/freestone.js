// The free place among the Thousand: a low stone in one of their rows, and nobody stands on it. A red bib lies there, washed and folded. (nine/scenes/thousand.js, free, is the drawing.)
// Whoever stands still before it for about three seconds and then goes away, stays. Somebody small stands on the stone, and has the bib on. It looks where one looks oneself, a moment later, but it turns only while nobody sees it.
// It is remembered for this night (stays.js), and no word is said about it.
//   const free = freeStone(world, { at: [x, z], turn })      turn: to where the others of its row look, in radians
//   free.spots, free.bare: whoever stands here, for thousand(). free.think(now, who) once for every picture
// For photographs: world.now.stayed = 1 shows it with somebody on it.
import { crowdOf, formAt, FREE, LAID, TOP } from './smallones.js'
import { gazeFrom, turned } from './standing.js'
import { knows, lookOf, looksLike, stays, staysOf } from './stays.js'
import { unseen } from './wake.js'

// WIDE: so near one has to stand, and WAIT: for so long. AWAY: so far one has to go before somebody is there. LATE: so much later it looks where one looks. REST: so long nobody may have seen it before it turns.
const WIDE = 1.3, WAIT = 3, AWAY = 6.5, LATE = 1.1, REST = .4, hold = (v, a, b) => Math.min(b, Math.max(a, v))
// Those beside it, [to the side, up the slope]: close together in the same row, so that everybody sees that one is missing, and two behind it, who look over it. On the side of the way there is only one, and he stands a little farther back: from there one shall see the stone.
const BESIDE = [[-1.42, .06], [-.72, -.03], [.79, .38], [-.34, 1.05], [.46, 1.42]], STILL = { size: 1, lean: 0, wide: 1, heavy: 1, side: 0, tilt: 0, nod: 0, crack: false, red: false, fixed: true }

// On the plain behind the mountain (farewell.js) it stands on its stone, too. It looks to where one will go past, as if it had known. Nobody has ever seen how one of them turns, and so it is here: only when one does not see it any more, it looks after one.
const onItsStone = stage => {
  const two = crowdOf(stage, 2, { name: 'stayed, moor' }); let looks = null
  return { t: two.t, tend(_, { guest: g, eye }, { x, y, z, turn, ahead, high }) {
    if (looks === null || ahead > 0) looks = turn; else if (unseen(x, y + TOP + .25, z, .5)) looks = Math.atan2(g.x - x, g.z - z); two.set(0, { x, y, z, turn }); two.set(1, { x, y: y + TOP, z, turn: looks, size: hold(high / 1.6, .78, 1.12), red: true, nod: -.10 })
    const far = Math.hypot(eye[0] - x, eye[2] - z); two.t.put(two.rows, i => i ? formAt(far) : FREE); return { near: far < 16 }
  } }
}
looksLike('moor', () => ({ own: onItsStone, size: high => hold(high / 1.6, .78, 1.12) }))
export function freeStone(world, { at: [x, z], turn, key = 'moor' }) {
  knows(world, key, { ...lookOf('moor'), at: [x, z], facing: turn + Math.PI })
  const H = world.tables.height, y = H.at(x, z), up = [-Math.sin(turn), -Math.cos(turn)], look = gazeFrom({ at: [x, z], wide: 1e6 }, 0), S = { since: 0, high: 1.6, done: false, hid: 9 }
  const spots = [{ x, y, z, turn, own: { ...STILL, form: LAID, thick: .17 } }, { x, y: y + TOP, z, turn, own: { ...STILL, red: true, size: 0, nod: .05 } }, ...BESIDE.map(([s, b]) => { const p = x - s * up[1] + b * up[0], q = z + s * up[0] + b * up[1]; return { x: p, y: H.at(p, q), z: q, turn: Math.atan2(-p, -q), own: {} } })]
  let stone = null, me = null
  return { at: [x, z], y, spots, bare: [[x, z, 2]], think(now, who) {
    stone ??= who.find(q => q.home === spots[0]); me ??= who.find(q => q.home === spots[1]); const list = staysOf(world), g = now.guest, d = Math.hypot(g.x - x, g.z - z), yaw = look(now, LATE), hidden = unseen(x, y + TOP + .25, z, .4)
    if (!list[key] && !world.now.stayed) {
      if (d < WIDE && g.still > .5) { S.since += now.dt; if (S.since > WAIT) Object.assign(S, { done: true, high: hold(g.y - H.at(g.x, g.z), .9, 2.2) }) }
      if (S.done && d > AWAY && hidden) stays(world, key, { high: +S.high.toFixed(2), yaw: +turned(yaw ?? turn).toFixed(2) }); else { stone.form = LAID; me.size = 0; return }
    }
    // It is as tall among them as one is among people.
    const mine = list[key] ?? { high: 1.6, yaw: turn }; stone.form = FREE; if (!me.size) me.turn = mine.yaw; me.size = hold(mine.high / 1.6, .78, 1.12)
    S.hid = hidden ? S.hid + now.dt : 0; const want = yaw ?? mine.yaw; if (S.hid > REST && Math.abs(turned(want - me.turn)) > .1) me.turn = want
  } }
}
