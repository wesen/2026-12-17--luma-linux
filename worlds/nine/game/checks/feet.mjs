// Can one walk everywhere? The feet of the game view go along every way of the large world, in both directions, and then across the wild land, without a page and without a picture.
// node checks/feet.mjs ['{"seed":2}'] [more]     more: tell every place at which somebody stops
import { atlas } from '../site/lib/atlas.js'
import { reader } from '../site/lib/reverie.js'
import { Feet, Net, solids, waysOver, handholds, wayOut } from '../site/lib/feet.js'
import { stateOf } from '../site/lib/core.js'
const given = JSON.parse(process.argv[2] ?? '{}'), more = process.argv.includes('more'), t0 = performance.now(), world = atlas(given), height = reader(world.land), feet = new Feet({ land: world.land, height, level: 0, near: solids(world.grown.layers, world.trunks), holes: world.holes, roof: world.roofs, leads: waysOver(world), holds: handholds(world), out: wayOut(world, height) })
let failed = 0; const ok = (name, yes, says = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, says) }, SPEED = 2.4
console.log(`the world stands after ${Math.round(performance.now() - t0)} ms`)

// Go after a point that runs ahead on the way, as somebody does who looks where he goes. Whoever does not come on for three seconds is stuck, is written down, and goes on two meters farther.
function follow(points, name, quiet = false) {
  const long = [0]; points.forEach((p, i) => { if (i) long.push(long[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[2] - points[i - 1][2])) }); const all = long.at(-1), at = s => { let i = 1; while (i < long.length - 1 && long[i] < s) i++; const k = Math.min(1, Math.max(0, (s - long[i - 1]) / (long[i] - long[i - 1] || 1))); return [0, 1, 2].map(q => points[i - 1][q] + (points[i][q] - points[i - 1][q]) * k) }
  let s = 0, best = 0, since = 0, fell = 0, slid = 0, time = 0; const stuck = [], [x, y, z] = at(0); feet.put(x, z, y + .3); let vx = 0, vz = 0
  while (s < all - 1 && time < all / SPEED * 4 + 60) {
    // A bend can be so narrow that the way comes back to where one stands. Then only the next piece counts.
    let goal = at(Math.min(all, s + .8)); if (Math.hypot(goal[0] - feet.x, goal[2] - feet.z) < .9) goal = at(s); const [gx, gy, gz] = goal, d = Math.hypot(gx - feet.x, gz - feet.z) || 1, k = 1 - Math.exp(-9 * .05); vx += ((gx - feet.x) / d * SPEED - vx) * k; vz += ((gz - feet.z) / d * SPEED - vz) * k; feet.go(.05, vx, vz); time += .05; while (s < all && Math.hypot(at(s)[0] - feet.x, at(s)[2] - feet.z) < 1 && Math.abs(at(s)[1] - feet.y) < 1.4) s += .2          // in a winding stair, the way lies above itself
    if (feet.air) fell++; if (Math.hypot(...feet.slip) > .4) slid++; if (feet.y < gy - 3.5) { stuck.push([s, 'fell', feet.x, feet.y, feet.z, gy]); s += 3; const p = at(s); feet.put(p[0], p[2], p[1] + .3); vx = vz = 0; since = time; best = s; continue }
    if (quiet && time - since > .8 && Math.round(time * 20) % 14 === 0) feet.jump()          // whoever follows the lights jumps when a step is too high for him
    if (s > best + .4) { best = s; since = time } else if (time - since > 3) { stuck.push([s, 'stuck', feet.x, feet.y, feet.z, gy]); s += 2; const p = at(s); feet.put(p[0], p[2], p[1] + .3); vx = vz = 0; since = time; best = s }
  }
  if (quiet) return { stuck, all, time }
  ok(name, !stuck.length, `${Math.round(all)} m in ${Math.round(time)} s${fell ? `, ${(fell * .05).toFixed(1)} s in the air` : ''}${slid ? `, ${(slid * .05).toFixed(1)} s sliding` : ''}${stuck.length ? `, stops at ${stuck.length} places` : ''}`)
  if (more || stuck.length < 5) for (const [m, how, ...q] of stuck) console.log(`       ${how} after ${Math.round(m)} m, in ${world.region(q[0], q[2])}, at ${q.slice(0, 3).map(v => v.toFixed(1)).join(', ')}, the way is at ${q[3].toFixed(1)}`)
}
for (const w of world.ways) { if (w.how.includes('ride')) { let from = 0; w.how.forEach((h, i) => { if (h === 'ride' || i === w.how.length - 1) { if (i - from > 6) follow(w.points.slice(from, i), `${w.key}, on foot from ${from} to ${i}`); from = i + 1 } }) } else { follow(w.points, w.key); follow([...w.points].reverse(), `${w.key}, back`) } }

// The lights that show the way: from the shore to every wonder, and from there to the next one. Whoever follows them has to arrive.
{
  const net = new Net(world, height, feet.near), t = performance.now(); let from = [world.start.at[0], height(...world.start.at), world.start.at[1]], slow = 0; const lost = [], inside = ([x, , z]) => (world.trunks ?? []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r + .4)
  for (const w of world.wonders) { const goal = [w.at[0], w.y ?? height(...w.at), w.at[1]], q = performance.now(), way = net.way(from, goal, { near: w.near * .8, high: Math.max(6, w.high * .6) }); slow = Math.max(slow, performance.now() - q); if (!way) { lost.push(`${w.key}: there is no way`); continue } const { stuck, all } = follow(way, w.key, true), end = Math.hypot(feet.x - goal[0], feet.z - goal[2]); if (stuck.some(q => Math.hypot(q[2] - goal[0], q[4] - goal[2]) > 4) || end > w.near) lost.push(`${w.key}: ${Math.round(all)} m, stops at ${stuck.length} places, ends ${end.toFixed(0)} m away${stuck[0] ? ` (${stuck[0].slice(2, 5).map(v => v.toFixed(1)).join(', ')} in ${world.region(stuck[0][2], stuck[0][4])}, the way is at ${stuck[0][5].toFixed(1)})` : ''}`); if (!inside(way.at(-1))) from = way.at(-1) }
  ok('the lights lead to all wonders', !lost.length, `${world.wonders.length} wonders, the longest search takes ${Math.round(slow)} ms`); for (const l of lost) console.log('       ' + l); void t
}

// Nothing that carries is only a picture: whoever swims, or stands in the water, goes straight at the nearest low boards or stair, and stands on it after twenty seconds. Nobody swims out farther than twenty meters. And whoever only walks does not fall from boards.
{
  let q = 11; const rng = () => (q = q * 16807 % 2147483647) / 2147483647, decks = (stateOf(world.land).decks ?? []).filter(d => !d.under && typeof d.from?.[0] === 'number'), low = decks.filter(d => Math.min(d.from[1], d.to[1]) < .85 && Math.max(d.from[1], d.to[1]) > .2), { out } = feet
  const spot = (d, x, z) => { const dx = d.to[0] - d.from[0], dz = d.to[2] - d.from[2], l = Math.hypot(dx, dz) || 1e-9, t = Math.max(0, Math.min(1, ((x - d.from[0]) * dx + (z - d.from[2]) * dz) / l / l)), w = Math.max(-d.wide / 2 + .3, Math.min(d.wide / 2 - .3, ((x - d.from[0]) * dz - (z - d.from[2]) * dx) / l)); return [d.from[0] + dx * t + dz / l * w, d.from[1] + (d.to[1] - d.from[1]) * t, d.from[2] + dz * t - dx / l * w] }
  let tried = 0, got = 0, most = 0; const lost = []; for (let n = 0; n < 8000 && tried < 200 && low.length; n++) {
    const d = low[Math.floor(rng() * low.length)], a = rng() * 6.2832, r = 2 + 9 * rng(), t = rng(), x = d.from[0] + (d.to[0] - d.from[0]) * t + r * Math.sin(a), z = d.from[2] + (d.to[2] - d.from[2]) * t + r * Math.cos(a); if (height(x, z) > -.5) continue; feet.put(x, z, 0); if (feet.y > .1) continue
    let goal = null, far = 12; for (const o of low) { const p = spot(o, x, z), l = Math.hypot(p[0] - x, p[2] - z); if (p[1] < .85 && p[1] > .2 && l < far) { far = l; goal = p } } if (!goal || far < 1.4) continue; let free = true; for (let k = 1; k < 12; k++) { const u = k / 12, X = x + (goal[0] - x) * u, Z = z + (goal[2] - z) * u; if (height(X, Z) > .3 && feet.point(X, Z, .5) === height(X, Z) || feet.near(X, Z).some(o => o.top > 1 && Math.hypot(o.x - X, o.z - Z) < o.wide + .6)) free = false } if (!free) continue; tried++          // a wall or a pillar between them is another matter
    for (let s = 0; s < 20; s += .05) { const gx = goal[0] - feet.x, gz = goal[2] - feet.z, l = Math.hypot(gx, gz); if (l < .4 && feet.y > .1) break; feet.go(.05, gx / (l || 1) * SPEED, gz / (l || 1) * SPEED) } if (feet.y > .1) got++; else lost.push(goal.map(v => v.toFixed(1)).join(', ')) }
  if (low.length) ok('out of the water onto whatever lies low', got >= tried * .97, `${got} of ${tried} swimmers`); if (lost.length && (more || got < tried * .97)) console.log('       not onto ' + lost.slice(0, 6).join(' | '))
  let n = 0; for (let k = 0; k < 4000 && n < 60; k++) { const a = rng() * 6.2832, r = Math.sqrt(rng()) * world.reach * .9, x = r * Math.sin(a), z = r * Math.cos(a), o = height(x, z) < -1 && out(x, z); if (!o || o[2] > 8) continue; feet.put(x, z, 0); if (!feet.swims) continue; n++; const b = rng() * 6.2832; let own = 0; for (let t = 0; t < 60 && feet.swims; t += .1) { feet.go(.1, SPEED * Math.sin(b), SPEED * Math.cos(b)); const w = out(feet.x, feet.z); if (w) own = Math.max(own, w[2]) } if (own > 20) most++ } if (n) ok('nobody swims out too far', most <= n * .04, `${n - most} of ${n} swimmers stay within 20 m of a way out`)
  const level = decks.filter(d => Math.hypot(d.to[0] - d.from[0], d.to[2] - d.from[2]) > 1.5 && Math.abs(d.to[1] - d.from[1]) < .4), down = []; n = 0; for (let k = 0; k < 160; k++) { const d = level[Math.floor(rng() * level.length)]; if (!d) break; const y = (d.from[1] + d.to[1]) / 2; feet.put((d.from[0] + d.to[0]) / 2, (d.from[2] + d.to[2]) / 2, y + .2); if (Math.abs(feet.y - y) > .3) continue; n++; let a = rng() * 6.2832; for (let s = 0; s < 40; s += .05) { if (rng() < .02) a += (rng() - .5) * 2.4; const top = feet.y, firm = feet.boards; feet.go(.05, Math.sin(a) * SPEED, Math.cos(a) * SPEED); if (feet.air) { const at = [feet.x, top, feet.z]; for (let i = 0; i < 100 && feet.air; i++) feet.go(.05, 0, 0); if (firm && (top - feet.y > 1.4 || feet.swims)) { down.push(at.map(v => v.toFixed(1)).join(', ')); break } } } }
  if (n) ok('whoever walks stays on the boards', down.length <= n * .02, `${n - down.length} of ${n} visitors, forty seconds each`); if (down.length > n * .02) console.log('       falls at ' + down.slice(0, 6).join(' | '))
}

// Across the land without any way: from many points in all directions, and with a turn now and then. Nobody may end in a hole out of which no direction leads, not even with a jump.
// Nobody begins inside of a pillar, and nobody gets into one: from all sides, half a minute long against its walls. They begin outside of its base.
const within = (x, z, more = .4) => (world.pillars ?? []).some(({ at: [a, b], wide, deep }) => Math.abs(x - a) < wide / 2 + more && Math.abs(z - b) < deep / 2 + more)
if (world.pillars?.length) {
  const got = []; let tried = 0; for (const p of world.pillars) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, r = 20, x = p.at[0] + r * Math.sin(a), z = p.at[1] + r * Math.cos(a); if (within(x, z, 2)) continue; tried++; feet.put(x, z); for (let s = 0; s < 30; s += .05) { const b = Math.atan2(p.at[0] - feet.x, p.at[1] - feet.z) + .5 * Math.sin(s * .7 + i); feet.go(.05, Math.sin(b) * SPEED, Math.cos(b) * SPEED); if (within(feet.x, feet.z, -.6)) { got.push(p.at); break } } }
  ok('nobody gets into a pillar', !got.length, `${tried} visitors${got.length ? `, ${got.length} are in: ${[...new Set(got.map(String))].join(' and ')}` : ''}`)
}
let n = 0, far = 0; const traps = [], rng = (() => { let q = 7; return () => (q = q * 16807 % 2147483647) / 2147483647 })()
while (n < 260) {
  const x = (rng() * 2 - 1) * world.reach, z = (rng() * 2 - 1) * world.reach; if (!world.region(x, z) || height(x, z) < .2 || within(x, z)) continue; n++; feet.put(x, z); let a = rng() * 7, vx = 0, vz = 0
  for (let i = 0; i < 1200; i++) { if (i % 90 === 0) a += (rng() - .5) * 2.4; if (i % 300 === 150) feet.jump(); vx += (Math.sin(a) * SPEED - vx) * .36; vz += (Math.cos(a) * SPEED - vz) * .36; const p = feet.x, q = feet.z; feet.go(.05, vx, vz); far += Math.hypot(feet.x - p, feet.z - q); if (!Number.isFinite(feet.y)) throw new Error('nowhere') }
  // Is there a way out? Eight directions, three meters are enough, and half of it for whoever swims, because he is slower.
  const here = { x: feet.x, z: feet.z, y: feet.y }; let out = false; for (let k = 0; k < 8 && !out; k++) for (const jumps of [false, true]) { Object.assign(feet, here, { air: false, rise: 0, slip: [0, 0] }); for (let i = 0; i < 60; i++) { if (jumps && i % 20 === 5) feet.jump(); feet.go(.05, Math.sin(k / 8 * 6.283) * SPEED, Math.cos(k / 8 * 6.283) * SPEED) } if (Math.hypot(feet.x - here.x, feet.z - here.z) > (feet.swims ? 1.5 : 3)) { out = true; break } } if (!out) traps.push(here)
}
ok('across the wild land', traps.length === 0, `${n} visitors, a minute each, ${(far / n).toFixed(0)} m on average${traps.length ? `, ${traps.length} ended in a trap` : ''}`); for (const q of traps.slice(0, more ? 99 : 6)) console.log(`       in ${world.region(q.x, q.z)}, at ${[q.x, q.y, q.z].map(v => v.toFixed(1)).join(', ')}`)
// Where something climbs on a wall, one gets up there, and down again. From the foot of forty such places, a minute long against the wall.
{
  let tried = 0, up = 0, most = 0, lost = 0; const all = world.grown.layers.filter(l => /climber/.test(l.name)).flatMap(l => Array.from({ length: l.rows.length / 10 }, (_, i) => [l.rows[10 * i], l.rows[10 * i + 2]])); for (let i = 0; i < all.length && tried < 40; i += 7) {
    const [x, z] = all[i]; let a = 0, best = 0; for (let k = 0; k < 16; k++) { const b = k / 16 * 6.283, d = height(x + 1.6 * Math.sin(b), z + 1.6 * Math.cos(b)) - height(x - 1.6 * Math.sin(b), z - 1.6 * Math.cos(b)); if (d > best) { best = d; a = b } } if (best < 4) continue; tried++; const u = Math.sin(a), v = Math.cos(a); feet.put(x - 1.8 * u, z - 1.8 * v); const y0 = feet.y; let top = y0
    for (let s = 0; s < 60; s += .05) { feet.go(.05, 2.4 * u, 2.4 * v); top = Math.max(top, feet.y) } if (top > y0 + 3.5) up++; most = Math.max(most, top - y0); for (let s = 0; s < 12; s += .05) feet.go(.05, -2.4 * u, -2.4 * v); if (feet.y < height(feet.x, feet.z) - 2.5 && !world.holes.length || !Number.isFinite(feet.y)) lost++
  } ok('up the walls on which something climbs', tried < 5 || up > tried * .5 && !lost, `${up} of ${tried} walls, at most ${most.toFixed(0)} m`)
}
console.log(failed ? `${failed} failed` : 'all fine', `after ${Math.round(performance.now() - t0)} ms`); process.exit(failed ? 1 : 0)
