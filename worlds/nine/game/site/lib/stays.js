// In every district one place is free. Whoever stands still in it for a while, and goes on, stays there: as tall as he is, in his coat, and with the one measure of this district that is wrong.
//   staysAt(world, { key: 'fen', at: [x, z], facing, measure: { arm: … } })     for the moves of a region: { key, at, y, turn, part }. pose: if he does not stand there, but sits or lies. size(high): how large he is, if he has to fit into something. wrong: he looks so much to the side of where one looks oneself, in radians. thin: how thin he is (standing.js). thing: a function that gives what he sits on, standing at height 0 with him in the middle, looking to +z
// Nobody sees him come. He is there as soon as one has gone on and does not look. From then on he looks where one looks oneself, a moment later. So one can walk around him, and never sees more than the back of a head.
// It is remembered: whoever comes back to this night finds himself there. No word is said about it, and nothing counts it.
import { keeper } from './tenants.js'
import { gazeFrom, personOf, standingOn, turned } from './standing.js'
import { unseen } from './wake.js'

const KEY = 'ninety-nine-stays', hold = (v, a, b) => Math.min(b, Math.max(a, v))
// Everybody of all nights, as the browser has kept them: { "3": { fen: { high: 1.62, yaw: .3 }, … }, … }. It can be anything: whatever is no night, or nobody with a height, is left out here. Otherwise one wrong thing in it would keep everybody from staying, for good.
const isList = v => !!v && typeof v === 'object' && !Array.isArray(v), only = (list, is) => Object.fromEntries(Object.entries(list).filter(([, v]) => is(v)))
export const sound = all => isList(all) ? Object.fromEntries(Object.entries(only(all, isList)).map(([night, list]) => [night, only(list, me => isList(me) && Number.isFinite(me.high))])) : {}
export const read = () => { try { return sound(JSON.parse(localStorage.getItem(KEY))) } catch { return {} } }
// #region kept
// Who has stayed in this night: { fen: { high: 1.62, yaw: .3 }, … }. world.now.stays is the same list, for whoever wants to know.
export const staysOf = world => world.now.stays ??= { ...read()[world.seed ?? 1] }
// How those look who stay in this night, for whoever wants to meet them once more (farewell.js): { measure, pose, size, thin, thing: what they sit on, mane: { far } their hair reaches the floor (hairdown.js) }.
// Every district in which somebody can stay has to say it, or he is missing on the plain at the end. size(high, his entry in staysOf). near: up to so many meters he has his finest form, for somebody of usual size. at, facing: where the free place is and where one looks there, for the check that tries out all of them (checks/everyplace.mjs). own(stage, face): for whoever is no standing person with one other measure (climb.js, freestone.js). It gives { t, tend(t, now, p) }, and p says where he stands: { x, y, z, turn, ahead: so many meters until he is in front of the window, high }.
export const kindsOf = world => world.now.kinds ??= new Map()
// The same, said once for all nights: people from other nights stand on the plain, too, and some of their districts do not exist in this one. how: a function that gives { measure, pose, size, thin, thing, mane, … }.
const looks = new Map(); export const looksLike = (key, how) => { looks.set(key, how); return how }, lookOf = key => looks.get(key)?.() ?? {}
export const knows = (world, key, how = {}) => kindsOf(world).set(key, { measure: {}, pose: {}, size: high => high / EYES, thin: 0, thing: null, mane: null, own: null, at: null, facing: 0, ...how })
// Everybody who has stayed, in this order, and not the one on the platform. world.now.stayed: for photographs somebody is in every place that is free.
export const everybody = world => world.now.stayed ? [...kindsOf(world).keys()] : Object.keys(staysOf(world)).filter(k => kindsOf(world).has(k))
export function stays(world, key, how = {}) { staysOf(world)[key] = how; try { const all = read(); (all[world.seed ?? 1] ??= {})[key] = how; localStorage.setItem(KEY, JSON.stringify(all)) } catch {} }
// #endregion

// #region stays
// wait: so long one has to stand still. away: so far one has to go before he is there. late: so much later he does what one does. EYES: how high the eyes of somebody of 1.7 meters are.
const EYES = 1.6, once = new Map(), made = (key, m, pose) => { if (!once.has(key)) once.set(key, personOf(m, { pose })); return once.get(key) }
export function staysAt(world, { key, at: [x, z], y, facing = 0, measure = {}, pose = {}, size = high => high / EYES, wide = .62, wait = 3, away = 8, late = 1.2, wrong = 0, thin = 0, thing = null, mane = null }) {
  knows(world, key, { measure, pose, size, thin, thing, mane, at: [x, z], facing }); const stage_ = stage => {
    const S = { since: 0, high: EYES, yaw: 0, done: false }, look = gazeFrom({ at: [x, z], wide: 1e6 }, 0)          // where one looks, wherever one is
    return [standingOn(stage, [[x, y, z, facing * 180 / Math.PI, 0]], { person: made(key, { wear: 'coat', seed: 5, ...measure }, pose), name: `stays ${key}`, does(q, now) {
      const list = staysOf(world), g = now.guest, d = Math.hypot(g.x - x, g.z - z), yaw = look(now, late); if (!list[key] && !world.now.stayed) {
        q.size = 0; if (d < wide && g.still > .5) { S.since += now.dt; if (S.since > wait) { S.done = true; S.high = hold(g.y - y, .9, 2.2); S.yaw = turned(Math.atan2(g.look[0], g.look[2]) - facing) } }
        if (S.done && d > away && unseen(x, y + 1, z, 1)) stays(world, key, { high: +S.high.toFixed(2), yaw: +S.yaw.toFixed(2) }); else return
      }
      const mine = list[key] ?? { high: EYES, yaw: 0 }; if (!q.size) q.yaw = mine.yaw ?? 0; q.size = size(mine.high); q.thin = thin
      const off = turned(turned((yaw ?? 0) + wrong - facing) - q.yaw); q.yaw = turned(q.yaw + hold(4 * off, -2.2, 2.2) * now.dt); q.nod += hold((look.state.down - q.nod) * 4, -1.1, 1.1) * now.dt
    } })]
  }
  return { key: `stays ${key}`, at: [x, z], y, turn: 0, part: keeper(`stays ${key}`, stage_, world) }
}
// #endregion
