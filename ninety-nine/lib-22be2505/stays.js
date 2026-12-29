import { keeper } from './tenants.js'
import { gazeFrom, personOf, standingOn, turned } from './standing.js'
import { unseen } from './wake.js'

const KEY = 'ninety-nine-stays', hold = (v, a, b) => Math.min(b, Math.max(a, v))
const isList = v => !!v && typeof v === 'object' && !Array.isArray(v), only = (list, is) => Object.fromEntries(Object.entries(list).filter(([, v]) => is(v)))
export const sound = all => isList(all) ? Object.fromEntries(Object.entries(only(all, isList)).map(([night, list]) => [night, only(list, me => isList(me) && Number.isFinite(me.high))])) : {}
export const read = () => { try { return sound(JSON.parse(localStorage.getItem(KEY))) } catch { return {} } }
export const staysOf = world => world.now.stays ??= { ...read()[world.seed ?? 1] }
export const kindsOf = world => world.now.kinds ??= new Map()
const looks = new Map(); export const looksLike = (key, how) => { looks.set(key, how); return how }, lookOf = key => looks.get(key)?.() ?? {}
export const knows = (world, key, how = {}) => kindsOf(world).set(key, { measure: {}, pose: {}, size: high => high / EYES, thin: 0, thing: null, mane: null, own: null, at: null, facing: 0, ...how })
export const everybody = world => world.now.stayed ? [...kindsOf(world).keys()] : Object.keys(staysOf(world)).filter(k => kindsOf(world).has(k))
export function stays(world, key, how = {}) { staysOf(world)[key] = how; try { const all = read(); (all[world.seed ?? 1] ??= {})[key] = how; localStorage.setItem(KEY, JSON.stringify(all)) } catch {} }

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
