// Somebody who walks along the ways of a valley, with the feet of the game view, without a page and without a picture (feet.mjs, valleys.mjs).
import { reader } from '../site/lib/reverie.js'
import { Feet, handholds, solids, wayOut, waysOver } from '../site/lib/feet.js'

const SPEED = 2.4
export const feetOf = (world, height = reader(world.land)) => new Feet({ land: world.land, height, level: 0, near: solids(world.grown.layers, world.trunks), holes: world.holes, roof: world.roofs, leads: waysOver(world), holds: handholds(world), out: wayOut(world, height) })
// Every way of a valley that is walked, in both directions: [name, points].
export const linesOf = world => world.ways.flatMap(w => { if (!w.how.includes('ride')) return [[w.key, w.points], [`${w.key}, back`, [...w.points].reverse()]]; const out = []; let from = 0; w.how.forEach((h, i) => { if (h === 'ride' || i === w.how.length - 1) { if (i - from > 6) out.push([`${w.key}, on foot from ${from} to ${i}`, w.points.slice(from, i)]); from = i + 1 } }); return out })
// Go after a point that runs ahead on the way, as somebody does who looks where he goes. Whoever does not come on for three seconds is stuck, is written down, and goes on two meters farther.
export function walks(feet, points, { jumps = false } = {}) {
  const long = [0]; points.forEach((p, i) => { if (i) long.push(long[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[2] - points[i - 1][2])) }); const all = long.at(-1), at = s => { let i = 1; while (i < long.length - 1 && long[i] < s) i++; const k = Math.min(1, Math.max(0, (s - long[i - 1]) / (long[i] - long[i - 1] || 1))); return [0, 1, 2].map(q => points[i - 1][q] + (points[i][q] - points[i - 1][q]) * k) }
  let s = 0, best = 0, since = 0, fell = 0, slid = 0, time = 0; const stuck = [], [x, y, z] = at(0); feet.put(x, z, y + .3); let vx = 0, vz = 0
  while (s < all - 1 && time < all / SPEED * 4 + 60) {
    // A bend can be so narrow that the way comes back to where one stands. Then only the next piece counts.
    let goal = at(Math.min(all, s + .8)); if (Math.hypot(goal[0] - feet.x, goal[2] - feet.z) < .9) goal = at(s); const [gx, gy, gz] = goal, d = Math.hypot(gx - feet.x, gz - feet.z) || 1, k = 1 - Math.exp(-9 * .05); vx += ((gx - feet.x) / d * SPEED - vx) * k; vz += ((gz - feet.z) / d * SPEED - vz) * k; feet.go(.05, vx, vz); time += .05; const near = time - since > 1 ? 2.1 : 1.4; while (s < all && Math.hypot(at(s)[0] - feet.x, at(s)[2] - feet.z) < 1 && Math.abs(at(s)[1] - feet.y) < near) s += .2          // in a winding stair, the way lies above itself. But whoever stands on the last board and sees the way go on below him takes one more step
    if (feet.air) fell++; if (Math.hypot(...feet.slip) > .4) slid++; if (feet.y < gy - 3.5) { stuck.push([s, 'fell', feet.x, feet.y, feet.z, gy]); s += 3; const p = at(s); feet.put(p[0], p[2], p[1] + .3); vx = vz = 0; since = time; best = s; continue }
    if (jumps && time - since > .8 && Math.round(time * 20) % 14 === 0) feet.jump()          // whoever follows the lights jumps when a step is too high for him
    if (s > best + .4) { best = s; since = time } else if (time - since > 3) { stuck.push([s, 'stuck', feet.x, feet.y, feet.z, gy]); s += 2; const p = at(s); feet.put(p[0], p[2], p[1] + .3); vx = vz = 0; since = time; best = s }
  }
  return { stuck, all, time, fell: fell * .05, slid: slid * .05 }
}
