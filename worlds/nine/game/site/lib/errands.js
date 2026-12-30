// Things that are on their way somewhere, alone, on an ordinary night: a pair of sandals that runs along a lane, left, right, left, as if somebody wore them. They go to and fro on a piece of a way, some meters at a time, and between that they stand still for a long while.
// By lantern they stand still, and the toes point at him. Whoever stands still in the dark is looked at from below: they come, stop two steps before him, wait, and go on around him.
//   errands([{ way: [[x, y, z], …], kind: 0 }], { made: kindsOf([{ thing: sandals(), size: 1.1, gait: 'patter' }]), world })
import { random } from './core.js'
import { Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { GAIT } from './gaits.js'
import { boundAt, hears, seenAt, Waker, writes } from './wake.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
// #region errands
// ways: [{ way, kind, luck, pace }]. kind: which of the bodies. pace: how fast it is, in meters in a second.
export function errandsOn(stage, ways, { made, seed = 1 }) {
  const rng = random('errands ' + seed), many = ways.length, rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'errands', bodies: made.bodies, many, motion: GAIT, rows: 4, luck: Float32Array.from({ length: 4 * many }, () => rng()) })
  const who = ways.map(({ way, kind = 0, luck = rng(), pace = 1.5 }, i) => { const far = [0]; for (let k = 1; k < way.length; k++) far.push(far[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][2] - way[k - 1][2])); return { i, d: made.list[kind], kind, way, far, long: far.at(-1), s: rng(0, far.at(-1)), dir: rng() < .5 ? 1 : -1, v: 0, pace, wait: rng(1, 4), x: 0, y: 0, z: 0, turn: null, phase: rng(), side: 0, luck, wake: new Waker({ luck, slow: 1 + rng() }), up: 0, meets: 0, seen: false, step: 0, runs: rng(3, 8) } })
  const at = (w, s) => { let a = 0, b = w.far.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (w.far[m] <= s) a = m; else b = m } const u = hold((s - w.far[a]) / (w.far[b] - w.far[a] || 1)), p = w.way[a], q = w.way[b]; return [...p.map((v, k) => lerp(v, q[k], u)), Math.atan2(q[0] - p[0], q[2] - p[2])] }
  return { t, who, tend(_, { dt: passed, fresh, dark, guest, says }) {
    let any = false, close = false; const lamp = glares(dark.lamp); for (const w of who) {
      const [x, y, z, a] = at(w, w.s), dx = guest.x - (w.turn === null ? x : w.x), dz = guest.z - (w.turn === null ? z : w.z), far = Math.hypot(dx, dz); w.seen = far < 70; if (!w.seen) continue; any = true; if (far < 15) close = true; const dt = hears(dark, w.x, w.z) ? 0 : passed, state = w.wake.step(fresh ? 0 : dt, Math.max(lamp && far < 14 ? 1 : 0, dark.flare > .1 ? 1 : 0, boundAt(dark, w.x, w.y, w.z)), Math.max(.12, dark.night ?? 1)), to = Math.atan2(dx, dz)
      // It runs, stops, listens, and runs on. If he stands still, it comes to him first, and goes around him afterwards.
      const ahead = short(to - (a + (w.dir < 0 ? Math.PI : 0))), comes = Math.abs(ahead) < .9 && far < 2.2 && guest.still > 1.2 && w.meets < 3.4; if (comes) w.meets += dt; else if (far > 6) w.meets = 0; w.wait -= dt; if (w.wait < -w.runs) { w.wait = rng() < .3 ? rng(1, 3) : rng(9, 26); w.runs = rng(3, 8) } const goes = state > .9 && w.wait < 0 && !comes; w.v = towards(w.v, goes ? w.pace : 0, dt, goes ? 5 : 12); w.s += w.v * w.dir * dt; if (w.s < .2 || w.s > w.long - .2) { w.s = hold(w.s, .2, w.long - .2); w.dir = -w.dir; w.wait = rng(1, 4) }
      const beside = far < 1.6 && !comes ? .75 : 0; w.side = towards(w.side, beside, dt, 3); const goal = state < .5 && far < 12 ? to : comes ? to : a + (w.dir < 0 ? Math.PI : 0), c = Math.cos(a), e = Math.sin(a); w.x = x + w.side * c; w.y = y; w.z = z - w.side * e; if (w.turn === null || fresh) w.turn = goal; else if (state >= .5 || seenAt(w.x, w.y, w.z, .3) <= 0) w.turn += hold(short(goal - w.turn), -6 * dt, 6 * dt)          // by lantern they turn only while he does not look
      const was = Math.floor(2 * w.phase); w.phase += w.v * dt / (2 * .16 / .6); if (Math.floor(2 * w.phase) !== was && w.v > .3) says?.push(['patter', w.x, w.y, w.z]); if (w.v > .6 && far < 14 && Math.floor(w.phase / 3) !== w.step) { w.step = Math.floor(w.phase / 3); writes(dark, 'step', [w.x, w.y + .3, w.z], { loud: .25 * (1 - far / 14), long: .5 }) }
      w.up = towards(w.up, state > .5 ? 1 : 0, dt, 7); rows[0].set([w.x, w.z, w.turn, w.y + .01], 4 * w.i); rows[1].set([w.phase, w.d.way, 0, 1], 4 * w.i); rows[2].set([.8 * w.up, hold(short(to - w.turn), -.7, .7), -.4, w.up * hold(w.v / .8, .02, 1)], 4 * w.i); rows[3].set([w.d.wide, w.d.long, .16, w.d.float ?? 0], 4 * w.i)
    }
    if (!any) return { on: false }; t.put(rows, i => !who[i].seen ? -1 : 2 * who[i].kind + (Math.hypot(who[i].x - guest.x, who[i].z - guest.z) < 10 ? 0 : 1)); return { near: close }
  } }
}
export const errands = (ways, how) => keeper('errands', stage => [errandsOn(stage, ways, how)], how.world)
// #endregion
