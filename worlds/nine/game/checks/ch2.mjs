// The numbers and claims of chapter 2, checked against the library.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, scene, source, demo } from './run.mjs'
const { hills, terrain, trace, mound, field, reader } = R, t = fs.readFileSync('src/ch2.html', 'utf8'), says = (...list) => list.forEach(s => assert(t.includes(s), `the chapter no longer says "${s}"`))
const near = (a, b, d, what) => assert(Math.abs(a - b) <= d, `${what}: ${a} instead of ${b}`)
const noise = hills({ size: 9, height: 3.6, layers: 5, seed: 9 }), rock = noise.plus(mound({ at: [0, -3], height: 2.2, radius: 4.7 })).minus(({ at }) => 0.1 * at.z), land = terrain(rock).carve(.1).steps(320)
const each = (b, visit) => { for (let j = 1; j < b.n - 1; j++) for (let i = 1; i < b.n - 1; i++) visit(j * b.n + i, i, j) }
const steepest = (b, q) => Math.max(...[...b.around].map((d, k) => (b.h[q] - b.h[q + d]) / (b.far[k] * b.cell)))

// 2.1 Rough ground
{ let lo = 9, hi = -9; for (let x = -8; x <= 8; x += .125) for (let z = -8; z <= 8; z += .125) { const v = noise.at(x, z); lo = Math.min(lo, v); hi = Math.max(hi, v) } says('a little more than 4 meters above the lowest', 'about 9 meters apart'); assert(hi - lo > 4.1 && hi - lo < 4.6) }

// 2.2 Which way is down
says('its slope is 0.5'); assert.equal(Math.hypot(.3, .4), .5)
const drops = g => { let sum = 0; const groups = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const p = trace(g, [i * 2.15, j * 2.15]); for (let k = 1; k < p.length; k++) sum += Math.hypot(p[k][0] - p[k - 1][0], p[k][2] - p[k - 1][2]); const e = p.at(-1), q = groups.find(q => Math.hypot(q.p[0] - e[0], q.p[2] - e[2]) < .7); q ? q.n++ : groups.push({ p: e, n: 1 }) } groups.sort((a, b) => b.n - a.n); return { mean: sum / 49, most: groups[0].n, end: groups[0].p } }
const a = drops(rock), b = drops(land)
says('Forty-nine drops', '2.2 meters on average'); assert.equal(a.mean.toFixed(1), '2.2')
const pits = b => { let n = 0; each(b, q => { if (!b.around.some(d => b.h[q + d] < b.h[q])) n++ }); return n }
says('this block has 62'); assert.equal(pits(terrain(rock).steps(0).basin), 62)

// 2.3 Every drop at once
{ const N = 9, small = field(({ at: { x, z } }) => 3 - .34 * z - .12 * Math.abs(x) + .55 * hills({ size: 2.7, height: 1, layers: 2, seed: 8 }).at(x, z)), b = terrain(small).area(N - 1, N - 1).rain(1).carve(0).slide(99).steps(5).basin, q = 3 * N + 4
  assert(fs.readFileSync('site/plays/cells.js', 'utf8').includes('pick = 3 * N + 4')); const ways = [...b.around].map((d, k) => ({ d, fall: b.h[q] - b.h[q + d], slope: (b.h[q] - b.h[q + d]) / b.far[k] })).filter(w => w.slope > 0), sum = ways.reduce((s, w) => s + w.slope ** 4, 0), all = ways.reduce((s, w) => s + w.slope, 0), corner = ways.find(w => w.d === N + 1), right = ways.find(w => w.d === 1)
  says('lies 0.53 meters lower', '1.41 cells away', 'a slope of 0.38', 'a slope of 0.21', 'little more than a third', '82% goes down to the right and 8% to the right', 'sixteen times as much')
  assert.equal(corner.fall.toFixed(2), '0.53'); assert.equal(corner.slope.toFixed(2), '0.38'); assert.equal(right.slope.toFixed(2), '0.21'); assert.equal(Math.round(100 * corner.slope ** 4 / sum), 82); assert.equal(Math.round(100 * right.slope ** 4 / sum), 8); near(corner.slope / all, .37, .03, 'the share by slope alone'); assert.equal(2 ** 4, 16) }
says('16 meters with 128 cells', '12.5 centimeters'); { const s = R.stateOf(terrain(rock)); assert.equal(s.size, 16); assert.equal(s.cells, 128); assert.equal(s.size / s.cells, .125) }
says('About 30 cells give 0.5, about 60 give 0.6, and every further 0.1 doubles the count', 'above 0.62'); { const f = c => Math.log(1 + c) / 7; near(f(30), .5, .012, 'flow of 30 cells'); near(f(60), .6, .015, 'flow of 60 cells'); near(f(250) - f(125), .1, .002, 'a doubling') }
// An even slope: far from the top, the flow is what the count promises.
{ const even = terrain(field(({ at }) => -.2 * at.z)).carve(0).steps(400), f = even.flow.at(0, -8 + 40 * .125); near(f, Math.log(1 + 40) / 7, .02, 'the flow 40 cells below the top') }

// 2.4 Water that carries
says('13 are left after 320 steps', 'deeper than 2 centimeters', 'Of the 62 pits'); assert.equal(pits(land.basin), 13)
{ const b = land.basin, n = b.n, w = new Float32Array(n * n).fill(Infinity), open = []; const push = q => { let lo = 0, hi = open.length; while (lo < hi) { const m = lo + hi >> 1; w[open[m]] < w[q] ? lo = m + 1 : hi = m } open.splice(lo, 0, q) }; for (let i = 0; i < n; i++) for (const q of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (w[q] === Infinity) { w[q] = b.h[q]; push(q) } while (open.length) { const q = open.shift(), i = q % n; for (const d of b.around) { const e = q + d; if (e < 0 || e >= n * n || Math.abs(e % n - i) > 1 || w[e] !== Infinity) continue; w[e] = Math.max(b.h[e], w[q]); push(e) } } const deep = Math.max(...w.map((v, q) => v - b.h[q])); assert(deep <= .0201, 'the deepest pit is ' + deep) }
says('more than twice as far, and 23 of them now end at the same point: where the largest river leaves the block'); assert(b.mean / a.mean > 2.1, 'ratio ' + b.mean / a.mean); assert.equal(b.most, 23); assert(Math.max(Math.abs(b.end[0]), Math.abs(b.end[2])) > 7.7, 'the common end is not at the edge: ' + b.end)
says('It should be zero, and it is, apart from rounding'); assert(Math.abs(land.balance) < 1e-3); assert(Math.abs(terrain(hills({ size: 9, height: 4, seed: 9 })).carve(.1).steps(60).balance) < 1e-3); assert.equal(rock.minus(land).at(1, 1), rock.at(1, 1) - land.height.at(1, 1))
{ const code = fs.readFileSync('site/plays/line.js', 'utf8').match(/const CODE = `([\s\S]*?)`/)[1], rule = text => new Function('draw', text.replace('draw(step)', 'return step'))(), n = 64, bumps = hills({ size: 9, height: 2.4, layers: 4, seed: 5 }), holes = h => h.filter((x, i) => i > 0 && i < n - 1 && x < h[i - 1] && x < h[i + 1]).length
  const run = (step, steps) => { let s = { h: Array.from({ length: n }, (_, i) => 7 * (1 - i / (n - 1)) + (i < n - 1 ? bumps.at(i / 2, 0) : 0)), w: Array(n).fill(0), load: Array(n).fill(0) }; const foot = s.h[n - 1], seen = [holes(s.h)]; for (let k = 0; k < steps; k++) { s = step(s, { rain: .02, carve: .5, settle: .2 }); s.w[n - 1] = s.load[n - 1] = 0; s.h[n - 1] = foot; seen.push(holes(s.h)) } return { s, seen } }
  const good = run(rule(code), 600), fall = (a, b) => (good.s.h[a] - good.s.h[b]) / (b - a); assert(good.seen[0] >= 3); assert.equal(good.seen.at(-1), 0); assert(fall(2, 20) > fall(44, 62), 'steep above, gentle below')
  says('`slope * 4` instead of `slope / 4`', 'After 60 steps the hole is 21 kilometers deep'); assert(code.includes('slope / 4')); near(Math.min(...run(rule(code.replace('slope / 4', 'slope * 4')), 60).s.h) / -1000, 21, .5, 'the hole after 60 steps, in kilometers'); assert(Math.min(...run(rule(code), 60).s.h) > -.1)
  const lines = code.trim().split('\n').filter(l => l.trim() && !/^\s*\/\//.test(l)).length; says('A river in twenty lines'); assert(lines >= 18 && lines <= 21, lines + ' lines') }

// 2.5 Slopes that give way
says('close to 0.65', 'about 33 degrees'); assert.equal(Math.tan(33 * Math.PI / 180).toFixed(2), '0.65')
{ const plateau = hills({ size: 6, height: 3, layers: 3, seed: 30 }).plus(({ at: { x, z } }) => Math.hypot(x, z) < 4.5 ? 3.5 - 0.1 * z : 0), top = (s, steps) => { const b = terrain(plateau).area(16, 64).carve(.03).slide(s).steps(steps).basin; let m = 0; each(b, (q, i, j) => { if (i > 1 && j > 1 && i < b.n - 2 && j < b.n - 2) m = Math.max(m, steepest(b, q)) }); return m }
  says('At 0.3, the steepest place still has a slope of 0.42 after 900 steps', '3.5 meters high'); assert.equal(top(.3, 900).toFixed(2), '0.42'); for (const [s, most] of [[.3, .4], [.7, .76], [1.4, 1.45], [3, 3.05]]) assert(top(s, 1500) < most, `slide ${s} after 1500 steps: ${top(s, 1500)}`) }
{ const cut = (t, z) => t.height.at(-4.375, z), W = terrain(rock).carve(.1).slide(99).steps(320), B = land; let q = 3.5; for (let z = 4; z < 5.5; z += .125) if (cut(W, z) < cut(W, q)) q = z; const wall = t => Math.min(cut(t, q - .125), cut(t, q + .125)) - cut(t, q); assert(wall(W) > .33, 'the slot is not one cell wide'); assert(wall(B) < .2); console.log('the stream that water alone makes: walls of', wall(W).toFixed(2), 'm beside its lowest cell, with slides', wall(B).toFixed(2), 'm') }
{ const s = R.stateOf(terrain(rock)), usual = { steps: 200, carve: .06, rain: .02, settle: .1, slide: 1.2 }; for (const [k, v] of Object.entries(usual)) { assert.equal(s[k], v); assert(new RegExp(`<td>\`${k}\`</td><td>[^<]*</td><td>${v}</td>`).test(t), `the table has no usual value ${v} for ${k}`) }
  says('exactly as much as twice the `carve`'); const p = terrain(rock).rain(.04).carve(.03).basin.h, q = terrain(rock).basin.h; assert(p.every((v, i) => v === q[i]))
  // Wet ground that is more than 85 centimeters wide in every direction: valley floors and lakes.
  const broad = t => { const b = t.basin, n = b.n, r = 3, wet = q => Math.log(1 + b.flow[q] / .02) / 7 > .62; let c = 0; for (let j = r; j < n - r; j++) for (let i = r; i < n - r; i++) { let ok = true; for (let v = -r; ok && v <= r; v++) for (let u = -r; ok && u <= r; u++) if (u * u + v * v <= r * r && !wet((j + v) * n + i + u)) ok = false; c += ok } return c / n / n }, u = terrain(rock), m = broad(u)
  assert(m > .015); assert(broad(u.settle(.001)) < .1 * m, 'settle 0.001 leaves valley floors'); assert(broad(u.carve(.005)) < .05 * m, 'carve 0.005 leaves valleys'); assert(broad(u.steps(20)) < .05 * m); assert(broad(u.carve(.6)) > 4 * m); assert(broad(u.steps(2500)) > 4 * m); assert(broad(u.settle(1)) > .6 * m) }

// 2.7 Other rock
{ const f = hills({ size: 9, height: 5, layers: 4, seed: 21 }), swirl = hills({ size: 7, height: 1, seed: 4 }), far = (p, q) => { let m = 0; for (let x = -7; x < 7; x += .5) for (let z = -7; z < 7; z += .5) m = Math.max(m, Math.abs(p.at(x, z) - q.at(x, z))); return m }
  says('`warp` can change places with the others, and nothing happens'); assert(far(f.warp(swirl, 5).fold(1), f.fold(1).warp(swirl, 5)) < 1e-9); assert(far(f.warp(swirl, 5).terrace(.9, .85), f.terrace(.9, .85).warp(swirl, 5)) < 1e-9); assert(far(f.fold(1).terrace(.9, .85), f.terrace(.9, .85).fold(1)) > .1); says('The remaining 15% are wall'); const ramp = field(({ at }) => at.x).terrace(.9, .85); assert.equal(ramp.at(.42 * .9, 0), 0); assert.equal(ramp.at(.58 * .9, 0), .9) }

// 2.8 Who grows where
{ const F = reader(land.flow), S = .125, N = 123, wet = [], big = new Uint8Array(N * N), seen = new Uint8Array(N * N), side = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) wet.push(F((i - 61) * S, (j - 61) * S) > .62)
  let river = []; for (let q = 0; q < N * N; q++) if (wet[q] && !seen[q]) { const l = [q]; seen[q] = 1; for (let k = 0; k < l.length; k++) for (const [a, b] of side) { const u = l[k] % N + a, v = (l[k] / N | 0) + b, r = v * N + u; if (u >= 0 && v >= 0 && u < N && v < N && wet[r] && !seen[r]) { seen[r] = 1; l.push(r) } } if (l.length > river.length) river = l } river.forEach(q => big[q] = 1)
  const shore = river.filter(q => side.some(([a, b]) => { const u = q % N + a, v = (q / N | 0) + b; return u >= 0 && v >= 0 && u < N && v < N && !big[v * N + u] })).map(q => [(q % N - 61) * S, ((q / N | 0) - 61) * S])
  const covered = name => { const l = []; demo(name).graph.each(c => c.name === 'reed' && l.push([c.matrix[12], c.matrix[14]])); return shore.filter(([x, z]) => l.some(([a, b]) => Math.hypot(a - x, b - z) < .5)).length / shore.length }, one = covered('life-1'), two = covered('life-2')
  says('Half of the shore of the large river has no reed within half a meter', 'Five sixths of the shore now have a reed'); near(one, .5, .06, 'shore with reeds, first try'); near(two, 5 / 6, .05, 'shore with reeds, by dampness'); console.log('shore with a reed within half a meter:', one.toFixed(2), 'then', two.toFixed(2)) }
says('In the river it is 0.9', 'it is 0.15'); near(land.flow.at(2, 5), .9, .04, 'flow in the river'); near(land.flow.at(2.5, 5), .15, .01, 'flow beside it'); near(land.flow.at(5, 5), .15, .03, 'flow on dry ground'); assert(land.damp.at(2.5, 5) > 2 * land.damp.at(5, 5))
says('`at.damp > 0.45 && at.flow < 0.6`'); assert(source('life-2').includes('at.damp > 0.45 && at.flow < 0.6')); says('between 0.46 and 0.62'); assert(source('life-1').includes('at.flow > 0.46 && at.flow < 0.62')); says('That makes six rules', 'more than two centimeters of soil'); assert.equal(source('life-4').match(/\.emit\(grows\(/g).length, 6); assert(source('life-4').includes('at.soil > 0.02'))

// 2.9 The valley
{ const v = source('valley'), count = (code, list = ['reed', 'fiddlehead', 'pagoda', 'trumpet', 'grass', 'boulder']) => { const s = scene(code), out = Object.fromEntries(list.map(n => [n, 0])); s.graph.each(c => { if (c.up?.name === 'valley' && c.name in out) out[c.name]++ }); return out }, now = count(v), dry = count(v.replace('.steps(260)', '.steps(0)')), low = count(v.replace('.slide(1.5)', '.slide(0.4)'))
  says('Which two plants disappear'); for (const n in now) assert.equal(dry[n] === 0, ['reed', 'fiddlehead'].includes(n), `${n} without rain: ${dry[n]}`)
  says('Which plants lose their ground, and which gain some'); assert(low.pagoda < now.pagoda / 2, 'towers ' + low.pagoda); assert(low.reed > 1.5 * now.reed, 'reeds ' + low.reed)
  says('`seed: 23` in the third line', '`.steps(260)`', '`.slide(1.5)`', '`.area(48, 168)`', '`.extent(22)`'); assert(v.split('\n')[2].includes('seed: 23')); for (const w of ['.steps(260)', '.slide(1.5)', '.area(48, 168)', '.extent(22)']) assert(v.includes(w)) }

// 2.10 and 2.11 Cost and tiles
says('state after every 20 steps', 'After 5 steps the news has traveled 5 cells'); {
  const N = 25, base = hills({ size: 7, height: 4, layers: 4, seed: 12 }).plus(({ at: { x, z } }) => -.12 * x - .1 * z), run = (poke, n) => terrain(field(({ at: { x, z } }) => base.at(x, z) + (Math.abs(x) < .01 && Math.abs(z) < .01 ? poke : 0))).area(24, 24).rain(.3).carve(.3).slide(.8).steps(n).basin.h
  for (const n of [1, 2, 3, 5, 8, 11]) { const p = run(0, n), q = run(.4, n); let far = 0; p.forEach((v, i) => { if (Math.abs(v - q[i]) > 1e-7) far = Math.max(far, Math.abs(i % N - 12), Math.abs(Math.floor(i / N) - 12)) }); assert(far <= n, `after ${n} steps the change is ${far} cells away`); if (n === 5) assert.equal(far, 5) } }
says('For 12 steps it is 13 cells'); {
  const side = 8, cells = 64, cell = side / cells, crack = (seed, n, b) => { const r = hills({ size: 6, height: 5, layers: 5, seed }), tile = x => terrain(r).center(x, 0).area(side + 2 * b * cell, cells + 2 * b).rain(.3).carve(.3).slide(.8).steps(n).height, L = tile(-4), Q = tile(4); let w = 0; for (let i = 0; i < 65; i++) { const z = -4 + i * 8 / 64; w = Math.max(w, Math.abs(L.at(0, z) - Q.at(0, z))) } return w }
  // The experiment gives the rule for every setting of the slider: a post remains at n cells, and none at n + 1.
  assert(source('tiles').includes('gap(c) > 0')); for (let n = 1; n <= 14; n++) { assert(crack(12, n, n) > 0, `no crack with ${n} steps and ${n} cells`); assert.equal(crack(12, n, n + 1), 0) }
  for (const seed of [1, 2, 3]) assert.equal(crack(seed, 12, 13), 0); const ten = crack(12, 12, 10); says('At 10 cells the crack', 'half a centimeter'); near(100 * ten, .5, .1, 'the crack at 10 cells, in centimeters') }
says('301 cells wide', '146 cells wide', '21,316 cells for the 4,096'); assert.equal(64 + 2 * 41, 146); assert.equal(146 ** 2, 21316); assert.equal(64 ** 2, 4096); assert(1 - 4096 / 21316 > .8)

// The solutions run, and do what the exercises ask.
const code = [...t.slice(t.indexOf('id="exercises-2"')).matchAll(/\{\{js\}\}([\s\S]*?)\{\{\/js\}\}/g)].map(m => m[1])
{ const inside = text => { const land = new Function(...Object.keys(R), `${text.replace(/show\([\s\S]*$/, '')}\nreturn land`)(...Object.values(R)); let blue = 0, all = 0, low = 9; for (let x = -1.1; x <= 1.1; x += .1) for (let z = -1.1; z <= 1.1; z += .1) if (Math.hypot(x, z) < 1.1) { all++; blue += land.flow.at(x, z) > .62; low = Math.min(low, land.height.at(x, z)) } return { blue: blue / all, low } }
  scene(code[0]); const lake = inside(code[0].replace('crater.under(notch)', 'crater')), cut = inside(code[0]), shallow = inside(code[0].replace('? 1.8', '? 2.6')); says('at about 2.35 meters', 'down to 2.6 meters changes nothing', '1.8 meters high inside the notch'); near(lake.low, 2.35, .02, 'the floor of the crater'); assert(lake.blue > .4); assert(cut.blue < .15, 'the notch leaves ' + cut.blue); near(shallow.blue, lake.blue, .02, 'the shallow notch') }
{ const lit = source('life-1'), before = '\n  .emit(reed'; assert(scene(lit.replace(before, '\n  ' + code[1].trim() + before)).count('lily') > 5, 'no lilies') }
{ scene(code[2]); const isle = new Function(...Object.keys(R), `${code[2].replace(/show\([\s\S]*$/, '')}\nreturn land`)(...Object.values(R)), b = isle.basin, ends = [0, 0, 0, 0]; each(b, (q, i, j) => { if (Math.log(1 + b.flow[q] / .02) / 7 > .62) { if (i === 1) ends[0]++; if (i === b.n - 2) ends[1]++; if (j === 1) ends[2]++; if (j === b.n - 2) ends[3]++ } }); assert(ends.every(n => n > 0), 'rivers of the island end on the sides ' + ends) }
says('Only six.'); assert.equal(scene(source('valley').replace('\n  .emit(kit.traveler()', '\n  ' + code[3].trim() + '\n  .emit(kit.traveler()')).count('lantern') - demo('valley').count('lantern'), 6)
console.log('chapter 2: every number holds')
