// The numbers and claims of chapter 4, checked against the library and against its running world.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, scene, source, demo } from './run.mjs'
const { hills, mound, ground, terrain, onFloor, outOf, seek, hit, unit, field, points, grid, Session, reader, kit } = R
const t = fs.readFileSync('src/ch4.html', 'utf8'), says = (...list) => { for (const s of list) assert(t.includes(s), `the chapter no longer says "${s}"`) }
const near = (a, b, e = 1e-6, what = '') => assert(Math.abs(a - b) < e, `${what} ${a} is not ${b}`), away = { at: { x: 99, y: 0, z: 99 }, on: false }
const same = (a, b, e = .005) => a.forEach((v, i) => near(v, b[i], e)), dist = (a, b) => Math.hypot(a.x - b[0], a.z - b[1])
// A program in the library's own running world, with the ground and the water of its place, as on the page.
const world = code => { const s = scene(code), S = s.where.state; return { ...s, land: S.ground, session: new Session(s.graph, { height: reader(S.ground ?? 0), water: S.water ?? -Infinity }) } }
const walk = (w, name, goal, seconds, each = () => {}) => {
  const me = w.graph.find(name)[0].self; me.goal = { x: goal[0], z: goal[1] }; let still = 0, k = 0
  for (; k < seconds * 60 && me.goal && still < 90; k++) { const from = { ...me.at }; w.session.tick(1 / 60, away); still = Math.hypot(me.at.x - from.x, me.at.z - from.z) < 1e-4 ? still + 1 : 0; each(me, from) }
  return { at: me.at, there: !me.goal, left: dist(me.at, goal), seconds: k / 60, me }
}
const change = (code, a, b) => { assert(code.includes(a), 'no such line: ' + a); return code.replaceAll(a, b) }
const part = id => { const a = t.indexOf(`id="${id}"`), b = t.indexOf('<h2 ', a + 1); return t.slice(a, b < 0 ? undefined : b) }        // the text of one section
const code = id => [...part(id).matchAll(/\{\{js\}\}\n([\s\S]*?)\n\{\{\/js\}\}/g)].map(m => m[1])

// ------------------------------------------------------------------------------------------ somebody to move
{ // A force made from the speed that is missing.
  const push = (v, way = 50) => seek({ speed: 1.8 })({ self: { at: { x: 0, y: 0, z: 0 }, velocity: { x: v, y: 0, z: 0 }, goal: { x: way, z: 0 } } }).x
  says('At the start the force is strong', 'the force only gives back what the air takes away'); near(push(1.8), 1.5 * 1.8); assert(push(0) > 3 * push(1.8)); assert(push(0) > push(.9) && push(.9) > push(1.8) && push(3.6) < 0)
  says('In the last meter before the goal the speed that it wants becomes smaller and smaller'); near(push(0, 1), push(0, 50)); near(push(0, .5), push(0, 50) / 2); assert(push(1.8, .3) < 0)
}
const isle = [-7.2, 3.8], top = [3.4, -5]
{ // Nothing holds this traveler: they keep their height, through a stone, over the water, into the hill.
  const w = world(source('walk-1')), rock = reader(w.land), me = w.graph.find('traveler')[0].self, y = me.at.y, stones = w.graph.find('boulder').map(n => n.matrix); let fast = 0, hitStone = 9, over = 0, inside = 0, off = 0
  const start = [me.at.x, me.at.z]
  const a = walk(w, 'traveler', isle, 12, s => { near(s.at.y, y, 1e-9); fast = Math.max(fast, s.speed); for (const m of stones) hitStone = Math.min(hitStone, Math.hypot(s.at.x - m[12], s.at.z - m[14])); if (rock(s.at.x, s.at.z) < 0) over++; off = Math.max(off, Math.abs((s.at.x - start[0]) * (isle[1] - start[1]) - (s.at.z - start[1]) * (isle[0] - start[0])) / Math.hypot(isle[0] - start[0], isle[1] - start[1])) })
  assert(a.there && y > .5, 'reaches the islet above the water'); assert(hitStone < .2, 'passes through a stone ' + hitStone); assert(over > 40, 'crosses the water'); assert(off < .01, 'on a straight line'); near(fast, 1.8, .05)
  const b = walk(w, 'traveler', top, 16, s => { near(s.at.y, y, 1e-9); inside = Math.max(inside, rock(s.at.x, s.at.z) - s.at.y) }); assert(b.there && inside > 2, 'disappears in the hill'); assert(source('walk-1').includes('seek({ speed: 1.8 })'))
}
{ // What a constraint receives and what happens to the speed.
  says('It receives `self`, whose `at` is the new position, and `from`, the position before the step', 'keeps only the speed that it really had', 'has none')
  const me = keep => { const w = world(`show(part('a').emit(part('b').act(() => ({ x: 6, y: 0, z: 0 })).keep(keep), points([[0, 0]])), place().ground(0))`.replace('keep(keep)', `keep(${keep})`)); const b = w.graph.find('b')[0].self; for (let k = 0; k < 30; k++) w.session.tick(1 / 60, away); return b }
  const free = me('({ self: { at } }) => at'), half = me('({ self: { at }, from }) => ({ x: (at.x + from.x) / 2, y: 0, z: 0 })'), held = me('({ from }) => from')
  assert(free.velocity.x > 1.5 && half.velocity.x < .3 * free.velocity.x && half.velocity.x > 0); near(held.velocity.x, 0, 1e-12); near(held.at.x, 0, 1e-12)
}

// ------------------------------------------------------------------------------------------ a mesh of triangles
{ const rock = hills({ size: 7, height: 3, layers: 3, seed: 11 }), gap = n => 100 * ground(rock).area(12, n).gap; assert(fs.readFileSync('site/plays/net.js', 'utf8').includes('size = 12, rock = hills({ size: 7, height: 3, layers: 3, seed: 11 })'))
  says('With 64 squares the largest gap in the playground is 0.9 centimeters'); assert.equal(gap(64).toFixed(1), '0.9')
  says('the gap between the mesh and the field shrinks to about a quarter'); for (const n of [24, 32, 48]) assert(gap(n) / gap(2 * n) > 3.3 && gap(n) / gap(2 * n) < 4.7, n + ': ' + gap(n) / gap(2 * n))
  says('four times as many triangles'); assert.equal(ground(rock).area(12, 20).triangles, 4 * ground(rock).area(12, 10).triangles)
  let few = 3; while (gap(few) >= 3) few++; assert.equal(few, 35, 'the task of the playground has an answer: ' + few)
  const g = demo('chase').where.state.ground, wide = 44 / 160; says('the squares are 28 centimeters wide, and the gap still reaches 15 centimeters'); near(wide, .28, .006); assert(g.gap > .145 && g.gap < .16, 'gap ' + g.gap); assert.equal(g.triangles, 2 * 160 * 160)
  // A place draws exactly the triangles on which a body stands.
  for (const land of [ground(rock).area(12, 9), g]) { const { position: P, index } = land.sheet, n = land.triangles; let k = 0; for (let q = 0; q < n; q += Math.ceil(n / 400)) { const v = [0, 1, 2].map(i => index[q * 3 + i]), w = [.2, .5, .3], p = [0, 1, 2].map(c => w.reduce((s, a, i) => s + a * P[v[i] * 3 + c], 0)); near(land.floor.at(p[0], p[2]), p[1], 1e-6); k++ } assert(k > 100) }
  assert(/sheet = kindOf\(s\.ground\) === 'ground' \? s\.ground\.sheet/.test(fs.readFileSync('site/lib/stage.js', 'utf8')), 'the stage draws the sheet')
}

// ------------------------------------------------------------------------------------------ one square, by hand
const [A, B, C, D] = [1.2, 2, .6, 2.2], rock = field(({ at: { x, z } }) => 1.2 + .8 * x - .6 * z + .8 * x * z), square = ground(rock).area(1, 1).center(.5, .5)
const first = (u, v) => A + u * (B - A) + v * (C - A), second = (u, v) => D + (1 - u) * (C - D) + (1 - v) * (B - D)
{ says('1.35 / 0.5 is 2.7', 'square number 2, counted from 0, and 0.7 of a square'); near(1.35 / .5, 2.7)
  same([rock.at(0, 0), rock.at(1, 0), rock.at(0, 1), rock.at(1, 1)], [A, B, C, D], 1e-9); says('Take a = 1.2, b = 2.0, c = 0.6 and d = 2.2')
  const [one, two] = code('floor'); near(new Function('a', 'b', 'c', 'd', 'u', 'v', 'let height; ' + one + '; return height')(A, B, C, D, .25, .5), 1.1); near(new Function('a', 'b', 'c', 'd', 'u', 'v', 'let height; ' + two + '; return height')(A, B, C, D, .75, .5), 1.7)
  says('1.2 + 0.25 × 0.8 + 0.5 × (−0.6) = 1.1', '2.2 + 0.25 × (−1.6) + 0.5 × (−0.2) = 1.7', 'The first formula would give 1.5', '20 centimeters too low'); near(first(.75, .5), 1.5); near(second(.75, .5) - first(.75, .5), .2)
  near(square.floor.at(.25, .5), 1.1); near(square.floor.at(.75, .5), 1.7); near(rock.at(.75, .5), 1.8); near(square.gap, .2, .001); near(ground(rock).area(1, 10).center(.5, .5).gap, .002, 1e-5)
  for (let k = 0; k <= 10; k++) near(first(k / 10, 1 - k / 10), second(k / 10, 1 - k / 10), 1e-9, 'both formulas agree on the diagonal')
  const src = fs.readFileSync('site/plays/facet.js', 'utf8'); assert(src.includes('h = [1.2, 2, .6, 2.2]') && src.includes('p = [.25, .5]'), 'the playground starts with the numbers of the text')
  says('Without it, the mesh is 16 meters wide and has 64 squares', 'so each square is 30 centimeters wide'); assert.equal(ground(rock).triangles, 2 * 64 * 64); near(30 / 100, .3)
}
{ // The constraint of the text, and the library's own.
  const src = code('floor').find(c => c.includes('const stand')), g = ground(hills({ seed: 4 })), stand = new Function('land', src + '; return stand')(g), rule = onFloor(g)
  for (const [x, z] of [[1, 2], [-3, .4], [5, -6]]) { const self = { at: { x, y: 9, z } }, a = stand({ self, from: { x, z } }), b = rule({ self, from: { x, z } }); same([a.x, a.y, a.z], [b.x, b.y, b.z], 1e-9); near(a.y, g.floor.at(x, z), 1e-9) }
  const a = source('walk-1').split('\n'), b = source('walk-2').split('\n'), fresh = b.filter(l => !a.includes(l)); says('Two new lines: `const land = ground(rock)…` and `.keep(onFloor(land))`. The place gets the same `land`'); assert.deepEqual(fresh.map(l => l.trim()), ['const land = ground(rock).area(30, 100)', '.keep(onFloor(land))', "place('Coral Sky').ground(land).water(0)"])
  const w = world(source('walk-2')); let high = 0; const r = walk(w, 'traveler', top, 14, s => { near(s.at.y, w.land.floor.at(s.at.x, s.at.z), 1e-9); high = Math.max(high, s.at.y) }); assert(r.there && high > 3.2, 'the traveler climbs to ' + high); assert(!/y:/.test(source('walk-2').match(/const walker[\s\S]*?\n\n/)[0]), 'no upward force')
}
{ // Large triangles: the feet touch what is drawn, the islet is gone, and with the field in the picture they sink.
  says('folded from triangles that are 3 meters wide', 'Almost nothing is left of the islet, because only one corner of the grid falls on it, at its edge', 'stands half a meter deep in the ground')
  const w = world(change(source('walk-2'), 'area(30, 100)', 'area(30, 10)')), g = w.land, rockAt = g.source.at; near(30 / 10, 3); walk(w, 'traveler', top, 14, s => near(s.at.y, g.floor.at(s.at.x, s.at.z), 1e-9))
  const dry = f => { let n = 0, k = 0; for (let a = 0; a < 6.28; a += .05) for (let r = 0; r < 1.8; r += .05) { n++; k += f(isle[0] + r * Math.sin(a), isle[1] + r * Math.cos(a)) > 0 } return k / n }; assert(rockAt(...isle) > .9 && dry(rockAt) > .8 && dry(g.floor.at) < .1, 'what is left of the islet ' + dry(g.floor.at)); let corners = 0; for (let x = -15; x <= 15; x += 3) for (let z = -15; z <= 15; z += 3) corners += Math.hypot(x - isle[0], z - isle[1]) < 1.8 && rockAt(x, z) > 0; assert.equal(corners, 1)
  near(rockAt(...top) - g.floor.at(...top), .5, .08, 'depth at the top')
}

// ------------------------------------------------------------------------------------------ which way the ground faces
{ const l = Math.hypot(.8, 1, .6); says('`[-0.8, 1, 0.6]`', '√(0.64 + 1 + 0.36) = 1.41', '`[-0.57, 0.71, 0.42]`', '√(0.64 + 0.36) = 1', '45 degrees', '√(9 + 16) = 5', '(0.6, 0.8)'); near(l, 1.41, .005); same(unit([-.8, 1, .6]), [-.57, .71, .42]); same(unit([3, 4]), [.6, .8], 1e-9); near(Math.hypot(...unit([-.8, 1, .6])), 1, 1e-9)
  same(square.facing(.25, .5), [-.57, .71, .42]); near(square.slope.at(.25, .5), 1, 1e-6); near(Math.atan(1) * 180 / Math.PI, 45); same(square.facing(.75, .5), unit([-(D - C), 1, -(D - B)]), 1e-9); near(D - C, 1.6); near(D - B, .2)
  const src = fs.readFileSync('site/plays/normal.js', 'utf8'); assert(src.includes('v = { east: .8, south: -.6 }'))
  // The arrow really stands at a right angle to the ground, in both directions.
  const g = ground(hills({ seed: 7 })), e = .001; for (const [x, z] of [[1.03, 2.02], [-3.02, .41]]) { const n = g.facing(x, z), r = [e, g.floor.at(x + e, z) - g.floor.at(x, z), 0], s = [0, g.floor.at(x, z + e) - g.floor.at(x, z), e]; near(n[0] * r[0] + n[1] * r[1], 0, 1e-9); near(n[1] * s[1] + n[2] * s[2], 0, 1e-9) }
}
{ // Four tabs, one change each: the angle between a leaf and the direction in which the ground faces.
  const L = [1, 2, 3, 4].map(n => source('lean-' + n)), lines = c => c.split('\n').map(l => l.trim()), fresh = (a, b) => lines(b).filter(l => l && !l.startsWith('//') && !lines(a).includes(l)); assert.deepEqual(fresh(L[0], L[1]), ['.emit(scale, grid(22, 22, { gap: 0.52 }).lean(hill))']); assert(fresh(L[1], L[2]).every(l => /^\.(turn|tilt)\(/.test(l)) && fresh(L[1], L[2]).length === 2); assert.equal(L[3].replace(/\/\/ It crawls[\s\S]*?(?=show\()/, '').replace(/  \.emit\(creeper[^\n]*\n/, ''), L[2], 'the fourth tab adds the creepers and nothing else')
  const angles = (n, k = source(n)) => { const s = scene(k), g = s.where.state.ground, out = []; s.graph.each(c => { if (c.name !== 'scale') return; const m = c.matrix, l = Math.hypot(m[4], m[5], m[6]), f = g.facing(m[12], m[14]); out.push([Math.acos(Math.min(1, (m[4] * f[0] + m[5] * f[1] + m[6] * f[2]) / l)) * 180 / Math.PI, m[5] / l]) }); return out }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length; assert(angles('lean-1').every(q => q[1] > .999), 'straight up'); assert(mean(angles('lean-1').map(q => q[0])) > 15); assert(angles('lean-2').every(q => q[0] < .1), 'at a right angle to the ground'); assert(angles('lean-3').every(q => Math.abs(q[0] - 76) < .1), 'by 76 degrees from its own up'); says('`.tilt(76)` lays the leaf down by 76 degrees from its own up')
  assert(angles('', change(L[2], '.tilt(76)', '.tilt(0)')).every(q => q[0] < .1), 'tilt(0) looks like the second tab'); const half = angles('', change(L[1], '.lean(hill)', '.lean(hill, 0.5)')).map(q => q[0]), whole = angles('lean-1').map(q => q[0]); assert(mean(half) > .4 * mean(whole) && mean(half) < .6 * mean(whole), 'half of the slope')
  // Downhill: the leaf points away from the middle, and down.
  { const s = demo('lean-3'); let down = 0, n = 0; s.graph.each(c => { if (c.name !== 'scale') return; const m = c.matrix; n++; down += m[4] * m[12] + m[6] * m[14] > 0 && m[5] < .5 }); assert(down / n > .97, 'leaves that point downhill ' + down / n); assert(n > 470) }
  const lies = keep => { const w = world(change(L[3], 'onFloor(hill, { lean: 1 })', keep)); for (let k = 0; k < 600; k++) w.session.tick(1 / 60, away); return w.graph.find('creeper').map(n => { const m = n.from, l = Math.hypot(m[4], m[5], m[6]), f = w.land.facing(n.self.at.x, n.self.at.z); near(n.self.at.y, w.land.floor.at(n.self.at.x, n.self.at.z), 1e-6); return [(m[4] * f[0] + m[5] * f[1] + m[6] * f[2]) / l, m[5] / l] }) }
  assert(lies('onFloor(hill, { lean: 1 })').every(q => q[0] > .97), 'a creeper lies on the slope'); assert(lies('onFloor(hill)').every(q => q[1] > .9999), 'without lean it stays upright')
}

// ------------------------------------------------------------------------------------------ too steep, too deep
{ // No limit without being asked, and a limit in both directions.
  const wall = field(({ at: { x } }) => x > 0 ? 5 : 0), step = (rule, a, b) => rule({ self: { at: { x: b, y: 0, z: 0 } }, from: { x: a, y: wall.at(a, 0), z: 0 } }); says('The traveler climbs everything now, even a wall', 'Without them there is no limit', '`steepest` is the largest slope that it accepts, up or down')
  near(step(onFloor(wall), -.01, .01).y, 5); near(step(onFloor(wall, { steepest: 1 }), -.01, .01).x, -.01); near(step(onFloor(wall, { steepest: 1 }), .01, -.01).x, .01)
  const land = ground(hills({ size: 11, height: 3.2, layers: 3, seed: 4 })), keep = onFloor(land, { steepest: .5, deepest: .3 }), sea = { water: .2 }; let halves = 0, stays = 0
  for (let k = 0; k < 4000; k++) { const r = R.random('s' + k), from = { x: r(-7.5, 7.5), z: r(-7.5, 7.5) }; from.y = land.floor.at(from.x, from.z); const at = { x: from.x + r(-.1, .1), y: 0, z: from.z + r(-.1, .1) }, p = keep({ self: { at }, from, world: sea }), way = Math.hypot(p.x - from.x, p.z - from.z); assert(Math.abs(p.y - from.y) <= .5 * way + 1e-5, 'too steep'); assert(.2 - p.y <= Math.max(.3, .2 - from.y) + 1e-9, 'too deep'); if (way === 0) stays++; else if (p.x === from.x || p.z === from.z) halves++ } assert(halves > 100 && stays > 20)
  { const pit = field(({ at: { x } }) => -1 - .2 * x), rule = onFloor(pit, { deepest: .3 }); near(rule({ self: { at: { x: -.1, y: 0, z: 0 } }, from: { x: 0, y: -1, z: 0 }, world: { water: 0 } }).x, -.1, 1e-9, 'whoever is in too deep may leave'); near(rule({ self: { at: { x: .1, y: 0, z: 0 } }, from: { x: 0, y: -1, z: 0 }, world: { water: 0 } }).x, 0, 1e-9) }
}
{ // The walker in twelve lines: stopping is worse than sliding.
  const src = fs.readFileSync('site/plays/tinywalk.js', 'utf8'), old = src.match(/const CODE = `([\s\S]*?)`/)[1], halves = code('steep')[0].split('\n').map(l => '  ' + l).join('\n') + '\n', better = old.replace(/  if \(free\(x, z\)\) return \{ x, z \}\n  return at[^\n]*\n/, halves); assert.notEqual(old, better)
  const land = hills({ size: 8, height: 5.2, layers: 3, seed: 33 }), goal = { x: 4.6, z: -3.8 }, starts = [[-5.6, 5], [-2, 5.6], [1.6, 5.4], [5, 5], [-6, 1], [-5.6, -3]]; assert(src.includes(JSON.stringify(starts).replaceAll(',', ', ')))
  const home = c => { const rule = new Function('draw', c.replace('draw(step)', 'return step'))(); return starts.filter(([x, z]) => { let a = { x, z }; for (let k = 0; k < 420; k++) { const b = rule(a, goal, land.at); if (b.x === a.x && b.z === a.z) break; a = b } return Math.hypot(a.x - goal.x, a.z - goal.z) < .25 }).length }
  says('Four of the six get stuck', 'five of the six arrive', 'in place of the last two `return` lines', 'A walker in twelve lines'); assert.equal(home(old), 2); assert.equal(home(better), 5); const n = old.trim().split('\n').filter(l => l.trim() && !/^\s*\/\//.test(l)).length; assert.equal(n, 12, n + ' lines'); assert(old.includes('8 cm up or down in a step of 10 cm\n  // is a slope of 0.8'))
}
{ // The experiments on the island, in the order of the note.
  const go = (changes, ...goals) => { const w = world(changes.reduce((c, [a, b]) => change(c, a, b), source('walk-3'))); return goals.map(g => { const r = walk(w, 'traveler', g, 40); return { ...r, at: { ...r.at } } }) }, start = [-.6, 4.6]
  for (const water of [[-3, -5], [-4, -4], [-3, -6], [-5, -5]]) { const [hill, lake, wade] = go([], top, water, isle); assert(hill.there, 'finds a way to the top'); assert(!lake.there && lake.at.y > .9 && lake.left > .9, 'stops above the bank'); assert(!wade.there && wade.left > 2 && wade.at.y < -.25 && wade.at.y >= -.3 - 1e-9, 'stops in the shallow water') }
  says('From there, click on the water between the hill and the animal in the lake: they stop at the edge of the steep bank', 'they stop where the water is 0.3 meters deep', 'Now set `deepest` to 1.5', 'this time they reach the islet', 'Last, lower `steepest` to 0.3: the click on the hill ends halfway'); assert(go([['value: 0.3', 'value: 1.5']], isle)[0].there, 'wades to the islet')
  { const [r] = go([['value: 0.3', 'value: 1.5'], ['value: 0.8', 'value: 0.3']], top), whole = Math.hypot(start[0] - top[0], start[1] - top[1]); assert(!r.there && r.left > .35 * whole && r.left < .65 * whole, 'halfway: ' + r.left + ' of ' + whole) }
  const w = world(source('walk-4')); for (const [g, y] of [[top, 3], [[-6, -7], -1]]) { const r = walk(w, 'creeper', g, 40); assert(r.there && (y > 0 ? r.at.y > y : r.at.y < y), 'the old creeper goes everywhere ' + JSON.stringify(r.at)) } says('it climbs a slope of 2 and wades through water that is 3 meters deep', '`brake: 3` lets it slow down 3 meters before its goal'); assert(source('walk-4').includes('steepest: 2, deepest: 3, lean: 1, wide: 2.5') && source('walk-4').includes('seek({ speed: 1.4, brake: 3 })'))
}
{ // The map: a third, then nearly all. And every way can be walked back.
  const src = fs.readFileSync('site/plays/reachable.js', 'utf8'), N = 90, size = 22, sea = -.6, cell = size / (N - 1), land = ground(hills({ size: 9, height: 9, layers: 4, seed: 34 }).plus(mound({ at: [5, -5], height: 3, radius: 3 }))).area(size, N - 1); assert(src.includes('seed: 34') && src.includes('start = [66, 28]') && src.includes('steepest: .7, deepest: .3'))
  const h = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h.push(land.floor.at((i / (N - 1) - .5) * size, (j / (N - 1) - .5) * size)); const rows = Math.ceil(N * 11 / 16), y0 = Math.floor((N - rows) / 2), shown = k => Math.floor(k / N) >= y0 && Math.floor(k / N) < y0 + rows
  const spread = (from, s) => { const got = new Uint8Array(N * N); got[from] = 1; const todo = [from]; while (todo.length) { const q = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const i = q % N + a, j = Math.floor(q / N) + b, k = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || got[k] || Math.abs(h[k] - h[q]) > s * cell * Math.hypot(a, b) || sea - h[k] > .3) continue; got[k] = 1; todo.push(k) } } return got }
  const share = s => { const g = spread(28 * N + 66, s); let a = 0, b = 0; h.forEach((y, k) => { if (y >= sea && shown(k)) { b++; a += g[k] } }); return a / b }; near(share(.7), .33, .03); assert(share(.75) > .95, 'nearly all ' + share(.75)); says('With `steepest` at 0.7, a third of the dry land is in reach. At 0.75 it is nearly all of it', 'every way on it can also be walked back')
  const g = spread(28 * N + 66, .7), far = [...g.keys()].filter(k => g[k] && h[k] >= sea); for (const k of [far[0], far.at(-1), far[far.length >> 1]]) assert(spread(k, .7)[28 * N + 66], 'the way back')
}

// ------------------------------------------------------------------------------------------ things in the way
const push = (at, stones, d = .8) => outOf('stone', d)({ self: { at: { ...at, y: 0 } }, others: () => stones })
{ says('x = 1.2', '(−0.5, 0.3)', '√(0.25 + 0.09) = 0.58', '(−0.69, 0.41)', 'x = 1.31, z = 0.41'); const stone = [{ x: 2, z: 0 }], a = push({ x: 1.5, z: 0 }, stone), b = push({ x: 1.5, z: .3 }, stone); near(a.x, 1.2); near(a.z, 0); same([b.x, b.z, Math.hypot(.5, .3), b.x - 2, b.z], [1.31, .41, .58, -.69, .41]); assert(fs.readFileSync('site/plays/push.js', 'utf8').includes('want = { x: 1.5, z: .3 }')); near(push({ x: 1, y: 0, z: 0 }, stone).x, 1)
  // Two stones: after four rounds the body stands where both allow it. After one round it does not.
  const two = [{ x: 2, z: -.6 }, { x: 2, z: .6 }], p = push({ x: 1.7, z: .05 }, two), off = two.map(s => Math.hypot(p.x - s.x, p.z - s.z)); assert(off.every(d => d > .79), off.join()); says('the rule goes around the stones four times', 'the notch where the two dashed circles meet'); assert(fs.readFileSync('site/lib/ground.js', 'utf8').includes('for (let round = 0; round < 4; round++)'))
  { let { x, z } = { x: 1.7, z: .05 }; for (const o of two) { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .8) { x = o.x + dx / l * .8; z = o.z + dz / l * .8 } } assert(Math.hypot(x - two[0].x, z - two[0].z) < .75, 'one push can undo the other') }
  // A gap that is narrower than twice the distance is closed, a wider one is open.
  const passes = gap => { const self = { at: { x: -.3, y: 0, z: .07 }, velocity: { x: 0, y: 0, z: 0 }, goal: { x: 4.4, z: .07 } }, force = seek({ speed: 1.5 }), list = [{ x: 2, z: -gap / 2 }, { x: 2, z: gap / 2 }]; for (let k = 0; k < 900 && self.goal; k++) { const f = force({ self }), v = self.velocity, from = self.at, keep = Math.exp(-1.5 / 60); v.x = (v.x + f.x / 60) * keep; v.z = (v.z + f.z / 60) * keep; self.at = push({ x: from.x + v.x / 60, z: from.z + v.z / 60 }, list); v.x = (self.at.x - from.x) * 60; v.z = (self.at.z - from.z) * 60 } return !self.goal }
  says('A gap that is narrower than twice the distance is closed'); assert(!passes(1.4) && !passes(1.5) && passes(1.7) && passes(1.8)); let gap = 8; while (!passes(gap / 10)) gap++; assert(gap === 16 || gap === 17, 'the narrowest gap of the playground ' + gap / 10)
}
{ // Nine cells hold every stone that is near enough.
  const r = R.random('cells'); for (let k = 0; k < 20000; k++) { const a = [r(-5, 5), r(-5, 5)], turn = r(7), d = r(1) ** .5 * .999, b = [a[0] + d * Math.sin(turn), a[1] + d * Math.cos(turn)]; assert(Math.abs(Math.floor(a[0]) - Math.floor(b[0])) < 2 && Math.abs(Math.floor(a[1]) - Math.floor(b[1])) < 2) } says('must then be in the cell of the walker or in one of the eight around it')
}
{ // The gathering.
  const w = world(source('crowd')), all = w.graph.find('traveler'), stones = w.graph.find('monolith').map(n => n.matrix), feet = w.graph.find('foot').map(n => n.matrix); says('Twenty-six travelers', '`foot` is a piece of the machine, and `hull` is its ring', 'a few of them still overlap'); assert.equal(all.length, 26); assert.equal(feet.length, 5); assert.equal(w.graph.find('hull').length, 1); assert(w.graph.find('moss').length > 40)
  for (const n of all) n.self.goal = { x: 0, z: 2.4 }; for (let k = 0; k < 900; k++) { w.session.tick(1 / 60, away); for (const n of all) { for (const m of stones) assert(Math.hypot(n.self.at.x - m[12], n.self.at.z - m[14]) > .77, 'inside a stone'); for (const m of feet) assert(Math.hypot(n.self.at.x - m[12], n.self.at.z - m[14]) > .97, 'inside a foot'); near(n.self.at.y, w.land.floor.at(n.self.at.x, n.self.at.z), 1e-9) } }
  let over = 0, pairs = 0; all.forEach((a, i) => all.slice(i + 1).forEach(b => { pairs++; const s = n => Math.hypot(n.matrix[0], n.matrix[1], n.matrix[2]); over += Math.hypot(a.self.at.x - b.self.at.x, a.self.at.z - b.self.at.z) < .27 * (s(a) + s(b)) })); assert(over > 0 && over < .12 * pairs, `${over} of ${pairs} pairs overlap`); assert(all.filter(n => Math.hypot(n.self.at.x, n.self.at.z - 2.4) < 3).length === 26, 'all of them come')
  // The floor is the last constraint, everywhere.
  for (const f of ['crowd', 'chase', 'sleeper-3', 'sleeper']) for (const m of source(f).matchAll(/\.keep\([\s\S]*?\n(?=  \.on|\n)/g)) if (m[0].includes('outOf')) assert(m[0].lastIndexOf('onFloor') > m[0].lastIndexOf('outOf('), f + ': the floor comes last'); says('The floor comes last')
}

// ------------------------------------------------------------------------------------------ a picture is a window
const rad = Math.PI / 180, strip = (distance, lens) => 2 * distance * Math.tan(lens / 2 * rad)
{ near(new Function('distance', 'lens', 'let strip; ' + code('window')[0] + '; return strip')(8, 40), strip(8, 40)); says('a strip that is 5.8 meters high', '3 / 5.8 of it, which is 52%', '26%', 'The tangent of 20 degrees is 0.364', '2 × 8 × 0.364 = 5.8', '8, 16 and 24 meters'); near(strip(8, 40), 5.8, .05); near(Math.tan(20 * rad), .364, .0005); assert.deepEqual([8, 16, 24].map(d => Math.round(100 * 3 / strip(d, 40))), [52, 26, 17]); near(strip(16, 40), 2 * strip(8, 40)); assert(fs.readFileSync('site/plays/window.js', 'utf8').includes('v = { lens: 40, far: 8, keep: false }, depth = [0, -8, -16], tall = 3'))
  const src = fs.readFileSync('src/strips/lens.mjs', 'utf8'), shots = [...src.matchAll(/panel\((\d+), ([\d.]+)\)/g)].map(m => [+m[1], +m[2]]); says('The camera is 3, 7 and 20 meters away', '13 meters behind the traveler', 'one of 12 is a telescope'); assert.deepEqual(shots.map(q => q[0]), [3, 7, 20]); for (const [d, l] of shots) near(strip(d, l), 4.2, .03, 'the strip at the traveler'); assert(src.includes('points([[1.4, -13, 20]])')); near(shots[2][1], 12)
  says('lenses between 45 and 50 degrees'); const used = [...t.matchAll(/files="([^"]+)"/g)].flatMap(m => m[1].split(',').map(q => q.split(':')[1])), lenses = used.flatMap(f => [...source(f).matchAll(/\.lens\((\d+)\)/g)].map(m => +m[1])); assert.equal(lenses.length, used.length); assert.equal(Math.min(...lenses), 45); assert.equal(Math.max(...lenses), 50)
}

// ------------------------------------------------------------------------------------------ where did you click?
{ says('falls by 0.364 meters in every meter', '0.69 × 0.364 = 0.25', '1.6 × 0.364 = 0.58', '0.34 × 0.58 = 0.20', '5 / 0.25 = 20 meters', '20 × 0.20 = 4 meters', 'a quarter of a millimeter'); near(1.6 * .364, .58, .005); near(.34 * .58, .2, .005); near(.69 * .364, .25, .002); near(5 / .25, 20); near(.25 / 2 ** 10, .00025, 1e-5)
  const src = fs.readFileSync('site/plays/pixels.js', 'utf8'), p = src.match(/let p = \[([\d.]+), ([\d.]+)\]/).slice(1).map(Number), tan = Math.tan(20 * rad), down = (2 * p[1] - 1) * tan, right = (2 * p[0] - 1) * tan * 1.6; assert(src.includes('lens = 40, high = 5, wide = 1.6')); same([2 * p[1] - 1, 2 * p[0] - 1, right, down, 5 / down, 5 / down * right], [.69, .34, .2, .25, 20, 4], .02)
  const land = hills({ size: 9, height: 2, seed: 3 }); let grown = 0
  for (let k = 0; k < 200; k++) { const r = R.random('ray' + k), from = [r(-3, 3), r(4, 7), r(6, 9)], to = [r(-4, 4), -1, r(-4, 2)], d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), p = hit(land, from, unit(d)); assert(p); near(land.at(p.x, p.z), from[1] + d[1] / l * p.far, .004); near(Math.hypot(p.x - from[0], p.z - from[2]), Math.hypot(d[0], d[2]) / l * p.far, 1e-9) }
  assert.equal(hit(land, [0, 9, 0], unit([0, 1, -1])), null); assert.equal(hit(land, [0, 9, 0], [0, -1, 0], { reach: 2 }), null); says('or `null` if the ray meets nothing', '`reach` is how far `hit` looks', 'steps that grow with the distance'); { const seen = []; hit(field(({ at: { z } }) => { seen.push(z); return -99 }), [0, 5, 0], [0, 0, -1], { reach: 40 }); assert(Math.abs(seen[2] - seen[1]) < Math.abs(seen.at(-1) - seen.at(-2)) / 3, 'longer steps farther away') }
  // A thin rock between two readings is missed.
  const thin = field(({ at: { z } }) => Math.abs(z + 5.1) < .1 ? 9 : 0); near(hit(thin, [0, 5, 0], unit([0, -1, -4]), { step: 2, grow: 0 }).z, -20, .01, 'a thin rock is missed'); near(hit(thin, [0, 5, 0], unit([0, -1, -4]), { step: .05, grow: 0 }).z, -5, .01, 'small steps find it')
}
{ // The mast finds the traveler in most of the country, and there is a shadow behind the hill.
  const w = world(source('watch')), land = w.land, lamp = [-4, land.floor.at(-4, -10) + 6.6, -10], sees = (x, z) => { const head = [x, land.floor.at(x, z) + .9, z], way = head.map((v, i) => v - lamp[i]), far = Math.hypot(...way); return !hit(land, lamp, unit(way), { reach: far }) }; says('Is there a place where the lamp cannot find you?')
  assert(sees(-3.4, 4.6), 'it finds the traveler at the start'); let dark = 0, all = 0; for (let x = -7; x <= 7; x += .5) for (let z = -5; z <= 7; z += .5) { all++; dark += !sees(x, z) } assert(dark / all > .05 && dark / all < .5, 'hidden share ' + dark / all)
  const r = walk(w, 'traveler', [3.4, 1.4], 30); assert(r.there && !sees(r.at.x, r.at.z), 'a hidden place that can be reached on foot'); const bulb = w.graph.find('lamp').map(n => n.matrix).find(m => Math.hypot(m[12] + 4, m[14] + 10) < 1); near(bulb[13], lamp[1], .35, 'the ray starts at the lamp')
}

// ------------------------------------------------------------------------------------------ a camera that follows
{ const left = (rate, s) => Math.exp(-rate * s); says('so the same camera moves four times as often on the fast one', '`Math.exp(-6 / 60)` = 0.905', '0.905 × 0.905 = 0.819', '`Math.exp(-6 / 30)` is 0.819 too', '`Math.exp(-3)` = 0.05', '95% is closed', 'needs six seconds to close as much'); near(120 / 30, 4); near(left(6, 1 / 60), .905, .0005); near(.905 * .905, .819, .0005); near(left(6, 1 / 30), .819, .0005); near(left(3, 1), .05, .0005); near(left(.5, 6), left(3, 1))
  const line = code('camera')[0], move = new Function('eye', 'goal', 'rate', 'dt', line + '; return eye'); near(move(move(0, 1, 6, 1 / 60), 1, 6, 1 / 60), move(0, 1, 6, 1 / 30), 1e-12); near(move(0, 1, 3, 1), .95, .001)
  assert(/follow: asks\('follow', \{ behind: 5, above: 1\.6, rate: 3, turn: \.5, height: 1, side: 0 \}/.test(fs.readFileSync('site/lib/stage.js', 'utf8')), 'the rates of the library'); assert(source('chase').includes(".follow('traveler', { behind: 6, above: 1.2 })")); says('6 meters behind the traveler and 1.2 meters above their head'); let half = 9; for (let r = 1; r <= 15; r += .5) if (Math.abs(left(r, .5) - .5) < .04) half = r; near(half, 1.5, .01, 'the task of the playground')
}
{ // The country: the ground takes over the cells of the rain, and the plants read the water.
  const w = world(source('chase')), g = w.land; says('takes over the cells of the rain for its squares', '`at.flow` and `at.slope`', 'A living one, a coneback, eats to the left of them'); assert.equal(g.triangles, 2 * 160 * 160); const flow = reader(w.where.state.habitat.flow), slope = reader(w.where.state.habitat.slope); w.graph.each(c => { if (c.name === 'reed') { const f = flow(c.matrix[12], c.matrix[14]); assert(f > .42 && f < .6, 'a reed away from the water ' + f) } if (c.name === 'canopy' && c.parent?.name === 'country') assert(slope(c.matrix[12], c.matrix[14]) < .6) }); assert(w.graph.find('reed').length > 20)
  const beast = w.graph.find('coneback')[0], bones = w.graph.find('ribs')[0].matrix; assert(beast.matrix[12] < bones[12] - 5, 'the grazer is to the left of the ribs'); const a = { ...beast.self.at }; for (let k = 0; k < 60 * 60; k++) w.session.tick(1 / 60, away); assert(Math.hypot(beast.self.at.x - a.x, beast.self.at.z - a.z) > .5, 'it walks between two meals')
  const s = world(source('chase')), r = walk(s, 'traveler', [1.4, -4.4], 30); assert(r.there, 'the ribs can be reached'); 
  // The arrow keys drive the same force.
  const push = seek({ speed: 2 })({ self: { at: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } }, pointer: { steer: { x: 0, z: -1 } } }); assert(push.z < -5 && Math.abs(push.x) < 1e-9)
}

// ------------------------------------------------------------------------------------------ the sleeper
{ const S = ['sleeper-1', 'sleeper-2', 'sleeper-3', 'sleeper'].map(source); S.slice(1).forEach((b, k) => { const old = S[k].split('\n'), lost = old.filter(l => !b.includes(l.trim())).map(l => l.trim()); assert(lost.every(l => /show\(|from\(|kit\.traveler|place\(|walker/.test(l)), `tab ${k + 2} drops ${lost.join(' / ')}`) })
  const s = demo('sleeper'), g = s.where.state.ground; says('a sum of five mounds in a row', '40 meters wide, with squares of 20 centimeters', 'About 1,100 leaves'); assert.equal([...source('sleeper').matchAll(/bump\(-?[\d.]+, /g)].length, 5); assert.equal(g.triangles, 2 * 200 * 200); near(40 / 200, .2); const n = s.count('scale'); assert(n > 1050 && n < 1150, n + ' scales'); assert.equal(s.count('creeper') > 5 && s.count('picker'), 5); assert.equal(s.count('relic'), 1)
  const tail = Math.atan2(-11 - 9.6, 5 + 3); let good = 0, lie = 0; s.graph.each(c => { if (c.name !== 'scale') return; const m = c.matrix, l = Math.hypot(m[4], m[5], m[6]), f = g.facing(m[12], m[14]); assert(m[13] > -.05, 'a scale under water'); good += m[4] * Math.sin(tail) + m[6] * Math.cos(tail) > .5 * Math.hypot(m[4], m[6]); near(Math.acos((m[4] * f[0] + m[5] * f[1] + m[6] * f[2]) / l) / rad, 74, .2); lie++ }); assert(good / lie > .97, 'scales that point to the tail ' + good / lie); says('every leaf is turned that way')
  assert.equal(s.count('fin'), 8); let row = 0; s.graph.each(c => { if (c.name === 'fin') { const m = c.matrix; assert(m[5] > 0 && m[13] > .5); row += m[4] * Math.sin(tail) + m[6] * Math.cos(tail) > 0 } }); assert.equal(row, 8, 'the fins lean to the tail')
}
{ // The walk to the head, and where it ends with other limits.
  const eye = [8.4, -1.6], end = limit => walk(world(change(source('sleeper-3'), 'steepest: 1.1', 'steepest: ' + limit)), 'traveler', eye, 40), all = end(1.1), some = end(.3), few = end(.2); assert(all.there, 'from the tail to the head'); says('With 0.3 the walk ends on the highest mound, with 0.2 at the foot of the second one'); assert(!some.there && dist(some.at, [-1.5, 1]) < 2.2 && some.at.y > 2, 'on the highest mound ' + JSON.stringify(some.at)); assert(!few.there && dist(few.at, [-7, 3.4]) > 1.6 && dist(few.at, [-7, 3.4]) < 3 && few.at.x < -7, 'at the foot of the second ' + JSON.stringify(few.at))
  const w = world(source('sleeper')), fins = w.graph.find('fin').map(n => n.matrix), pod = w.graph.find('pod')[0].matrix; const r = walk(w, 'traveler', eye, 40, m => { for (const f of fins) assert(Math.hypot(m.at.x - f[12], m.at.z - f[14]) > .5, 'through a fin'); assert(Math.hypot(m.at.x - pod[12], m.at.z - pod[14]) > 1.15) }); assert(r.there)
  // The lids: closed when nobody is there, open when somebody stands two meters away.
  const lid = far => far > 6 ? -58 : Math.min(74, 140 - 33 * far); assert(source('sleeper').includes('guest ? Math.min(74, 140 - 33 * guest.far) : -58')); near(lid(2), 74); near(lid(6), -58)
  for (const p of w.graph.find('picker')) assert(p.part.acts.length); for (let k = 0; k < 60 * 25; k++) w.session.tick(1 / 60, away); assert(w.graph.find('picker').filter(p => fins.some(f => Math.hypot(p.self.at.x - f[12], p.self.at.z - f[14]) < .4)).length >= 1, 'a picker sits on a fin'); for (const c of w.graph.find('creeper')) assert(c.self.at.y > -.05, 'the cleaners stay dry')
}

// ------------------------------------------------------------------------------------------ table, exercises
{ const table = t.slice(t.indexOf('<h3>New in the library</h3>'), t.indexOf('<div class="keep">')); for (const [, name] of table.matchAll(/<td>`(?:kit\.)?\.?(\w+)/g)) assert(name in R || name in kit || new RegExp(`\\b${name}\\b`).test(fs.readFileSync('site/lib/core.js', 'utf8') + fs.readFileSync('site/lib/stage.js', 'utf8')), name + ' is in the library'); for (const n of ['floor', 'slope', 'facing', 'gap', 'triangles', 'area', 'center']) assert(square[n] !== undefined, n); for (const n of ['creeper', 'relic', 'watcher', 'sparks']) assert(kit[n], n) }
const answers = [...t.slice(t.indexOf('id="exercises-4"')).matchAll(/\{\{js\}\}([\s\S]*?)\{\{\/js\}\}/g)].map(m => m[1].trim())
{ const w = world(change(source('walk-2'), '  .keep(onFloor(land))', '  ' + answers[0] + '\n  .keep(onFloor(land))')), r = walk(w, 'traveler', [20, 4], 15); near(Math.hypot(r.at.x, r.at.z), 7, .02); near(r.at.y, w.land.floor.at(r.at.x, r.at.z), 1e-9) }
{ const code2 = change(source('walk-2'), "show(part('island')", answers[1] + "\n\nshow(part('island')\n  .emit(swimmer, points([[-5, -4]]))"), w = world(code2), me = w.graph.find('medusa')[0].self, a = { ...me.at }; let way = 0; for (let k = 0; k < 60 * 90; k++) { const b = { ...me.at }; w.session.tick(1 / 60, away); way += Math.hypot(me.at.x - b.x, me.at.z - b.z); if (k) { near(me.at.y, 0, 1e-9); assert(w.land.floor.at(me.at.x, me.at.z) < -.5, 'the swimmer stays in deep water') } } assert(way > 3, 'and it moves ' + way) }
{ const h = [1, 3, 2, 2]; near(1 + .5 * 2 + .5 * 1, 2.5); near((h[1] + h[2]) / 2, 2.5); near((h[0] + h[3]) / 2, 1.5); near(ground(field(({ at: { x, z } }) => h[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)])).area(1, 1).floor.at(0, 0), 2.5) }
{ const w = world(change(source('walk-2'), '  .keep(onFloor(land))', '  .keep(onFloor(land))\n  ' + answers[2])); walk(w, 'traveler', top, 3); const n = w.graph.find('spore').length; assert(n >= 11 && n <= 13, n + ' spores in 3 seconds'); for (let k = 0; k < 60 * 14; k++) w.session.tick(1 / 60, away); assert.equal(w.graph.find('spore').length, 0, 'they remove themselves') }
says('about 28.6 meters', '6 × 0.839 / 0.176'); near(Math.tan(40 * rad), .839, .0005); near(Math.tan(10 * rad), .176, .0005); near(6 * .839 / .176, 28.6, .05); near(strip(28.6, 20), strip(6, 80), .02)
says('Eighty steps', 'nine halvings'); assert.equal(40 / .5, 80); assert(.5 / 2 ** 9 < .001 && .5 / 2 ** 8 > .001)

// Every program and every instrument that the chapter names is there.
for (const m of t.matchAll(/files="([^"]+)"/g)) for (const f of m[1].split(',')) assert(fs.existsSync(`src/demos/${f.split(':')[1]}.js`), f)
for (const m of t.matchAll(/\{\{play [^}]*kind="(\w+)"/g)) assert(fs.existsSync(`site/plays/${m[1]}.js`), m[1])
assert.equal([...t.matchAll(/\{\{demo /g)].length, 8); assert.equal([...t.matchAll(/\{\{play /g)].length, 11)
console.log('chapter 4: every number holds')
