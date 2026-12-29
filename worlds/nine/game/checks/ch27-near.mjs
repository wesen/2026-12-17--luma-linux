// Section 8 of chapter 27, "Where are they now?": whole animals come out of the numbers, nobody is lost on the way and back, and every number that the text states is worked out again.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../site/lib/even.js'
import { random } from '../site/lib/core.js'
import { Table } from '../site/lib/systems.js'
import { animal, community } from '../site/lib/ecology.js'
import { everybody, hilbert, along, Everybody } from '../site/lib/nearby.js'
import { islet } from '../site/lib/islet.js'
import * as pages from '../site/lib/pages.js'
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b)), `${a} is not ${b}`), page = islet.with(pages.food()).with(pages.animals()), life = page.make().get('life'), wide = page.size(400, 128).make().get('life'), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

// #region way
// Hilbert's way comes to every square once, and never jumps.
for (const side of [2, 8, 64]) { const seen = new Set(); let last = null; for (let d = 0; d < side * side; d++) { const p = hilbert(d, side); assert(p.every(v => Number.isInteger(v) && v >= 0 && v < side)); seen.add(p[1] * side + p[0]); if (last) assert.equal(Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]), 1); last = p } assert.equal(seen.size, side * side) }
// A map whose side is no power of two is seen completely, too.
{ const t = new Table(50, 37); t.v.fill(.01); const { way, all } = along(t); assert.equal(new Set(way).size, 37 * 37); near(all, 37 * 37 * .01 * t.cell ** 2, 1e-4) }
// #endregion

// #region whole
// As many as the life says, rounded, for every number of the world. And everybody stands where his kind lives.
for (const l of [life, wide]) for (const name of ['lodger', 'fanneck', 'dart']) for (let seed = 1; seed <= 12; seed++) { const s = everybody(l, name, { seed, roam: 0 }), n = l.count()[name]; assert.equal(s.many, Math.round(n)); const all = Array.from({ length: s.many }, (_, k) => s.at(k, 12)); for (const p of all) { const q = s.day.cellAt(...p); assert([0, 1, -1].some(a => [0, 1, -1].some(b => s.day.v[q + a + b * s.day.n] > 0)), `${name} stands where nobody lives`) } assert.deepEqual(everybody(l, name, { seed, roam: 0 }).at(1, 12), all[1]) }
// Counted from the beginning of the way, they stand at a half, one and a half, two and a half of the sum.
{ const s = everybody(life, 'lodger', { seed: 0, roam: 0 }), { sums, way } = s.up; for (let k = 0; k < s.many; k++) { const at = sums.findIndex(v => v > (k + .5) * s.up.all / s.many) - 1; assert(far(s.at(k, 20), s.day.point(way[at])) <= s.day.cell * .71) } }
// Circles that cover the land without gaps: together, they find everybody exactly once.
{ const s = everybody(wide, 'lodger'), found = new Map(); for (let x = -200; x < 200; x += 10) for (let z = -200; z < 200; z += 10) for (const a of s.near([x + 5, z + 5], 7.1, 20)) if (a.x >= x && a.x < x + 10 && a.z >= z && a.z < z + 10) found.set(a.k, (found.get(a.k) ?? 0) + 1); assert.equal(found.size, s.many); assert([...found.values()].every(n => n === 1)) }
// For large numbers only the squares around the eye are asked, and the answer is the same as if everybody had been asked.
{ const s = everybody(wide, 'midge', { per: 700 }), eye = [40, -20], R = 25; assert(s.many > 6000); const some = s.near(eye, R, 19).map(a => a.k).sort((a, b) => a - b), all = []; for (let k = 0; k < s.many; k++) if (far(s.at(k, 19), eye) < R) all.push(k); assert.deepEqual(some, all); assert(all.length > 100) }
// #endregion

// #region away
// Whoever has been left somewhere goes home: half of the way in a quarter of an hour.
{ const s = everybody(life, 'lodger', { roam: 0 }), home = s.at(5, 20), left = [home[0] + 8, home[1]]; s.left(5, left, 20); near(far(s.at(5, 20), left), 0, 1e-6); near(far(s.at(5, 20.25), home), 4, 1e-6); near(far(s.at(5, 20 + 5 / 60), home), 6.3, 1e-2); near(far(s.at(5, 21), home), .5, 1e-6); s.at(5, 24); assert.equal(s.away.size, 0); assert.deepEqual(s.at(5, 24), home)
  // Left again on his way home, he goes on from there.
  s.left(5, left, 25); s.left(5, [home[0], home[1] + 3], 25.1); near(far(s.at(5, 25.1), [home[0], home[1] + 3]), 0, 1e-6); near(far(s.at(5, 25.35), home), 1.5, 1e-6) }
// Somebody walks about, meets, frightens, leaves and eats for a long time: the account comes out even at every step, and nobody who has been eaten ever comes back.
for (let seed = 1; seed <= 6; seed++) { const s = everybody(wide, 'lodger', { seed }), r = random('walk ' + seed), seen = new Map(), eaten = new Set(); let eye = [40, -20], hour = 19; for (let t = 0; t < 600; t++) { eye = [Math.min(110, Math.max(10, eye[0] + r(-6, 6))), Math.min(20, Math.max(-90, eye[1] + r(-6, 6)))]; hour += r(0, .1); const now = s.near(eye, 20, hour), ids = new Set(now.map(a => a.k)); for (const k of ids) assert(!eaten.has(k)); for (const a of now) seen.set(a.k, [a.x + r(-1, 1), a.z + r(-1, 1)]); for (const [k, p] of seen) if (!ids.has(k)) { s.left(k, p, hour); seen.delete(k) } if (now.length && r() < .02) { const k = r.pick(now).k; s.taken(k); eaten.add(k); seen.delete(k) } const { all, near: n, far: f, taken } = s.account(eye, 20, hour); assert.equal(n + f + taken, all); assert.equal(all, 140); assert.equal(taken, eaten.size); assert.equal(s.alive, 140 - eaten.size) } assert(eaten.size > 2) }
// Those who sleep elsewhere go there when it gets dark, everybody to a place of his own, and nobody of them is in two places.
{ const l = islet.with(pages.food()).once('life', community([animal('fanneck', { weighs: 1 }).lives(({ kind }) => kind === 'heath').sleeps(({ kind }) => kind === 'wood').awake('day').eats('plants')])).make().get('life'), s = everybody(l, 'fanneck', { roam: 0 }), K = page.make().get('kind'), at = h => Array.from({ length: s.many }, (_, k) => K.at(...s.at(k, h))); assert(s.many > 8); assert(at(12).every(w => w === 'heath' || w === 'sand' || w === 'reeds')); assert(at(23).every(w => w !== 'sand' && w !== 'sea') && at(23).filter(w => w === 'wood').length > .8 * s.many); const steps = []; for (let k = 0; k < s.many; k++) for (let h = 0; h < 24; h += .05) steps.push(far(s.at(k, h), s.at(k, h + .05))); assert(Math.max(...steps) < 8, `somebody jumps ${Math.max(...steps)} meters in three minutes`) }
assert.throws(() => everybody(life, 'lodger').taken(99), e => e.code === 'E740'); assert.throws(() => everybody(community([animal('a', { weighs: 1 }).eats('grass')]).over([{ name: 'x', size: 1e4, grass: 1 }]), 'a'), e => e.code === 'E741')
// #endregion

// #region text
{ const text = fs.readFileSync(new URL('../src/ch27/near.html', import.meta.url), 'utf8'), plain = text.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), says = (...words) => { for (const w of words) assert(plain.includes(w), `the text does not say: ${w}`) }, wood = page.make().get('kind').share('wood') * 128 ** 2 * life.where('lodger', 19).cell ** 2
  assert.equal(Math.round(life.count().lodger), 24); assert.equal((life.count().lodger / wood).toFixed(2), '0.03'); assert.equal((life.count().midge / 1e6).toFixed(1), '1.2'); says('0.03 on every square meter of the wood', 'We could put 24 animals into the wood and be done, but not 1.2 million midges')
  // The line of the page, as it is printed. It is the same as asking for them oneself, and it follows when the breath changes.
  { const line = text.match(/\{\{js\}\}\n([\s\S]*?)\{\{\/js\}\}/)[1], own = new Function('islet', 'everybody', `return islet${line}`)(page, everybody), w = own.make(), all = w.get('lodgers'), alone = everybody(life, 'lodger'); assert.equal(all.many, 24); assert.deepEqual(all.at(5, 19), alone.at(5, 19)); assert.equal(own.make().change({ breath: .6 }).get('lodgers').many, 10); const v = w.change({ breath: 1.3 }); v.get('lodgers'); assert(v.made.includes('lodgers')); says('`lodgers.at(5, 19)` is where number 5 is') }
  const map = life.where('lodger', 19), r = random('dice'), rolls = Array.from({ length: 600 }, () => { let n = 0; for (const v of map.v) if (v && r() < v * map.cell ** 2) n++; return n }).sort((a, b) => a - b); assert(Math.abs(rolls[30] - 17) <= 1 && Math.abs(rolls[570] - 33) <= 1, `dice: ${rolls[30]} to ${rolls[570]}`); says('one time there are 17 lodgers on the islet, and another time 33')
  // The table of the text, by its own rule.
  const row = name => [...text.match(new RegExp(`<tr><td>${name}</td>(.*?)</tr>`))[1].matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]), many = row('How many live on it').map(Number), stand = many.map(() => []); let sum = 0, n = 0; const sums = many.map((v, q) => { sum += v; while (sum > n + .5) stand[q].push(`no. ${n++}`); return sum.toFixed(1) }); assert.deepEqual(row('Sum so far').map(v => (+v).toFixed(1)), sums); assert.deepEqual(row('Who stands there'), stand.map(l => l.join(' and '))); assert.equal(n, 3); says('The numbers make 3 together, and three stand there')
  // The cell, as it is printed.
  const code = text.match(/\{\{cell id="whole-cell"\}\}\n([\s\S]*?)\n---/)[1], lines = code.split('\n'), whole = new Function('islet', 'pages', lines.slice(0, -2).join('\n') + '\nreturn [whole, life]')(islet, pages); assert(lines.every(l => l.length < 62), 'a line of the worksheet is too long'); assert.equal(whole[0](whole[1].where('lodger', 19)).length, 24); assert.equal(whole[0](whole[1].where('fanneck', 12)).length, 2)
  // The drawing: his way in it is the way of the library, and rows are rows.
  { const paths = [...text.match(/\{\{drawing id="ways27"[\s\S]*?\{\{\/drawing\}\}/)[0].matchAll(/<path d="M([^"]*)"/g)].map(m => m[1].split('L').map(p => p.split(' ').map(Number))).slice(1); assert.equal(paths.length, 2); for (const [k, n] of [[0, 4], [1, 8]]) { const P = paths[k], step = 150 / n; assert.equal(P.length, n * n); P.forEach((p, d) => { const [i, j] = hilbert(d, n); assert(far(p, [190 * (k + 1) + (i + .5) * step, (j + .5) * step]) < .1) }) } }
  // How many have another one within two meters? The same map with dice, row by row as in the cell, and on Hilbert's way; each of them 200 times.
  const cells = Array.from(map.v, (v, q) => [...map.point(q), v * map.cell ** 2]).filter(c => c[2] > 0), ways = {
    dice: i => { const d = random(`dice ${i}`); return cells.filter(c => d() < c[2]) },
    rows: i => { const list = []; let sum = random(`rows ${i}`)() - .5; for (const c of cells) { sum += c[2]; while (sum > list.length + .5) list.push(c) } return list },
    his: i => { const s = everybody(life, 'lodger', { seed: i + 1, roam: 0 }); return Array.from({ length: s.many }, (_, k) => s.at(k, 19)) },
  }, beside = Object.fromEntries(Object.entries(ways).map(([name, f]) => { let close = 0, all = 0; for (let i = 0; i < 200; i++) { const list = f(i); all += list.length; close += list.filter(a => list.some(b => b !== a && far(a, b) < 2)).length } return [name, close / all] }))
  assert(Math.abs(beside.dice - 1 / 3) < .04 && Math.abs(beside.rows - 1 / 4) < .03 && Math.abs(beside.his - 1 / 10) < .03, `closer than two meters: ${JSON.stringify(beside)}`); says('a third of the lodgers have another one within two meters if dice place them, a quarter if we go row by row, and a tenth on his way')
  { const s = everybody(life, 'lodger'), k = 5, [x, z] = s.at(k, 19.5), away = [x + 8, z]; s.left(k, away, 19.5); const own = everybody(life, 'lodger'), gap = h => far(s.at(k, h), own.at(k, h)); near(gap(19.5), 8, 1e-6); near(gap(19.75), 4, 1e-6); near(gap(20.5), .5, 1e-6); s.taken(k); assert.equal(s.alive, 23); assert(!s.near(own.at(k, 19), 3, 19).some(a => a.k === k)) } says('he is 8 meters away from his place', 'Every quarter of an hour, half of the way is gone. After an hour there are 8 / 2 / 2 / 2 / 2 = 0.5 meters left', 'number 5 is missing from then on')
  const next = life.begin(k => k === 'lodger' ? 23 : undefined); assert.equal(next.of('lodger')[0], 23); assert(next.lasts); console.log(`another one within two meters: ${Object.entries(beside).map(([k, v]) => `${k} ${(100 * v).toFixed(0)} %`).join(', ')}`) }
// #endregion
// #region scene
// The scene graze27, for a minute and with a traveler who walks through the wood: 24 numbers at every step, an animal under each one that is near, none under those who are far away, and no light ever jumps.
{ const R = await import('../site/lib/reverie.js'), { partAndPlace } = await import('../site/lib/judge.js'), code = fs.readFileSync(new URL('../src/demos/graze27.js', import.meta.url), 'utf8'); let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (part, where) => { shown = partAndPlace(part, where) })
  const s = shown.where.state, begin = circle => { const graph = R.compile(shown.part, { seed: s.seed, ground: s.ground, habitat: s.habitat, values: { circle } }); return { graph, session: new R.Session(graph, { height: R.reader(s.ground), water: 0 }) } }, away = { at: { x: 99, y: 0, z: 99 }, on: false }, { graph, session } = begin(7), who = graph.find('traveler')[0], K = page.make().get('kind'), r = random('scene'); assert.deepEqual(Object.keys(graph.params), ['circle']); assert.equal(graph.find('spark').length, 80)
  let last = null, came = 0, went = 0, most = 0, was = new Set(), astray = 0; for (let k = 0; k < 60 * 30; k++) {
    if (k % 210 === 0) { let p; do p = [r(8, 27), r(-12, 9)]; while (K.at(...p) !== 'wood'); who.self.goal = { x: p[0], y: 0, z: p[1] } } session.tick(1 / 30, away); const eye = who.self.at, lights = graph.find('number'), bodies = new Set(graph.find('lodger')); assert.equal(lights.length, 24); assert.equal(lights.filter(q => q.self.body).length, bodies.size)
    const spots = lights.map(q => [q.self.at.x, q.self.at.z]); lights.forEach((q, i) => { const d = far(spots[i], [eye.x, eye.z]); assert(q.self.body ? d < 9.2 : d > 6.8, `number ${i} at ${d.toFixed(1)} m`); if (last) assert(far(spots[i], last[i]) < .2, `number ${i} jumps`); if (q.self.body && !['wood', 'reeds'].includes(K.at(...spots[i]))) astray++ }); last = spots
    for (const b of bodies) if (!was.has(b)) came++; for (const b of was) if (!bodies.has(b)) went++; was = bodies; most = Math.max(most, bodies.size) }
  assert(came > 12 && went > 8 && most < 14 && astray < 200, `${came} came, ${went} went, ${most} at a time, ${astray} steps outside of the wood`); const wider = begin(20); for (let k = 0; k < 30; k++) wider.session.tick(1 / 30, away); const now = begin(7); for (let k = 0; k < 30; k++) now.session.tick(1 / 30, away); assert.equal(wider.graph.find('number').length, 24); assert(wider.graph.find('lodger').length > 2 * now.graph.find('lodger').length)
  const text = fs.readFileSync(new URL('../src/ch27/near.html', import.meta.url), 'utf8'); for (const w of ['Every light is one of the 24 numbers', 'within seven meters of him', 'becomes a number again at nine meters', 'always 24 lights']) assert(text.includes(w), w); { const [x, z] = [who.self.at.x, who.self.at.z]; for (const q of graph.find('spark')) near(far([q.self.at.x, q.self.at.z], [x, z]), 7, .02) } assert(/value: 7 /.test(code) && /p\.circle \+ 2\)/.test(code) && /19 \+ t \/ 60/.test(code)); console.log(`graze27: ${came} animals came out of the numbers in a minute, and ${went} went back`) }
// #endregion
console.log('ch27-near: ok')
