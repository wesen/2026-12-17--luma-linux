import { crowdOf, formAt, FREE, LAID, TOP } from './smallones.js'
import { gazeFrom, turned } from './standing.js'
import { knows, lookOf, looksLike, stays, staysOf } from './stays.js'
import { unseen } from './wake.js'

const WIDE = 1.3, WAIT = 3, AWAY = 6.5, LATE = 1.1, REST = .4, hold = (v, a, b) => Math.min(b, Math.max(a, v))
const BESIDE = [[-1.42, .06], [-.72, -.03], [.79, .38], [-.34, 1.05], [.46, 1.42]], STILL = { size: 1, lean: 0, wide: 1, heavy: 1, side: 0, tilt: 0, nod: 0, crack: false, red: false, fixed: true }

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
    const mine = list[key] ?? { high: 1.6, yaw: turn }; stone.form = FREE; if (!me.size) me.turn = mine.yaw; me.size = hold(mine.high / 1.6, .78, 1.12)
    S.hid = hidden ? S.hid + now.dt : 0; const want = yaw ?? mine.yaw; if (S.hid > REST && Math.abs(turned(want - me.turn)) > .1) me.turn = want
  } }
}
