// The slow measurements behind chapter 21, about five minutes. They are written into facts21.json, and checks/ch21.mjs compares the text with them.
// node checks/facts21.mjs [name of one of them]          The library of before is taken from the history of this repository.
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { R, source } from './run.mjs'
import { partAndPlace } from '../site/lib/judge.js'
import { make } from '../test/anything.mjs'
import { slips } from '../test/slips.mjs'
const BEFORE = '7f7d686', old = `/tmp/library-${BEFORE}`, file = 'checks/facts21.json', facts = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, only = process.argv[2]
if (!fs.existsSync(`${old}/site/lib`)) { fs.mkdirSync(old, { recursive: true }); execSync(`git archive ${BEFORE} site/lib site/vendor | tar -x -C ${old}`) }
const Old = await import(`${old}/site/lib/reverie.js`), far = { at: { x: 99, y: 0, z: 99 }, on: false }
const open = (R, name) => { let s; new Function(...Object.keys(R), 'show', `{${source(name)}\n}`)(...Object.values(R), (t, w) => { s = R.kindOf(t) === 'scene' ? [t.part, t.place] : [t, w ?? R.place()] }); const w = s[1].state; return { part: s[0], compile: (values = {}) => R.compile(s[0], { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, values }) } }
const mark = g => { const l = []; g.each(n => l.push(n.path + n.matrix.map(v => v.toFixed(6)).join() + JSON.stringify(n.paint))); return l.sort().join('\n') }

const measure = {
  // Move a slider, or build a new world with its value: is it the same? Random descriptions, three moves each.
  sliders() {
    const run = (R, programs) => { const anything = make(R), { compile, random } = R; let same = 0, all = 0; for (let seed = 1; seed <= programs; seed++) { let root, g; try { root = anything(seed); g = compile(root) } catch { continue } const r = random('moves ' + seed), values = {}
      for (let k = 0; k < 3; k++) { const n = r.pick(['tall', 'many', 'kind']), v = n === 'tall' ? +r(0, 2).toFixed(2) : n === 'many' ? r.int(0, 4) : r.pick(['one', 'two']); values[n] = v; all++; let a, b; try { g.update({ [n]: v }); a = mark(g) } catch (e) { a = 'E ' + e.message } try { b = mark(compile(root, { values })) } catch (e) { b = 'E ' + e.message } if (a === b) same++; else break; if (a.startsWith('E ')) break } } return { same, all } }
    return { before: run(Old, 200), now: run(R, 1000) }
  },
  // The small interpreter and compile(), for random descriptions.
  unfold() {
    const anything = make(R); let same = 0, programs = 0, copies = 0, worst = 0
    for (let seed = 1; seed <= 400; seed++) { let g, root; try { root = anything(seed); g = R.compile(root, { seed }) } catch { continue } programs++; const mine = new Map(R.unfold(root, { p: g.values, seed }).map(c => [c.address, c])); let ok = mine.size === g.total
      g.each(c => { copies++; const m = mine.get(c.path); if (!m) { ok = false; return } const d = Math.max(...c.matrix.map((v, k) => Math.abs(v - m.matrix[k]))); worst = Math.max(worst, d); if (d > 0 || c.paint.tint !== m.said.tint || c.paint.grain !== m.said.grain) ok = false }); if (ok) same++ }
    return { same, programs, copies, worst }
  },
  // All addresses in the scenes of chapters 1 to 18, and how many pairs of them share a number.
  names() {
    const used = new Set(); for (let n = 1; n <= 18; n++) for (const m of fs.readFileSync(`src/ch${n}.html`, 'utf8').matchAll(/\{\{demo[^}]*files="([^"]+)"/g)) m[1].split(',').forEach(f => used.add(f.split(':')[1]))
    const all = new Map(), paths = new Set(); let copies = 0, scenes = 0, within = 0, pairs = 0
    for (const name of used) { let g; try { g = open(R, name).compile() } catch { continue } if (!g.tree) continue; scenes++; const here = new Map(); g.each(n => { copies++; const h = R.hash('1' + n.path + ':size'); if (here.has(h) && here.get(h) !== n.path) within++; here.set(h, n.path); if (paths.has(n.path)) return; paths.add(n.path); if (all.has(h)) pairs++; else all.set(h, n.path) }) }
    return { scenes, copies, addresses: paths.size, pairs, within }
  },
  // Birds: the same start, with steps of two lengths, and with their rules in two orders. The distance of the bird that is farthest from its double.
  flocks() {
    const { part, wander, away, match, orb, scatter, compile, Session } = R, A = wander(3), B = away('bird', 5, 1.4), C = match('bird', 1.5, 3), D = ({ self }) => ({ x: -.4 * self.at.x, z: -.4 * self.at.z })
    const world = acts => new Session(compile(part('w').emit(part('bird').shape(orb({ size: .1 })).lift(1).act(...acts), scatter(24, { radius: 5 })), { seed: 1 })), gap = (p, q) => Math.max(...p.agents.map((a, i) => Math.hypot(...['x', 'y', 'z'].map(k => a.self.at[k] - q.agents[i].self.at[k]))))
    const steps = {}, orders = {}; { const p = world([A, B, C, D]), q = world([A, B, C, D]); for (let s = 1; s <= 20; s++) { for (let k = 0; k < 30; k++) p.tick(1 / 30, far); for (let k = 0; k < 60; k++) q.tick(1 / 60, far); steps[s] = gap(p, q) } }
    { const p = world([A, B, C, D]), q = world([D, C, B, A]); for (let s = 1; s <= 60; s++) { for (let k = 0; k < 30; k++) { p.tick(1 / 30, far); q.tick(1 / 30, far) } orders[s] = gap(p, q) } }
    return { steps: { 1: steps[1], 10: steps[10], 20: steps[20] }, orders: { 1: orders[1], 20: orders[20], 60: orders[60] } }
  },
  // The first scene of chapter 18, after its slider has moved: how many lamps are farther than half a meter from any land?
  lamps() {
    const run = R => { const g = open(R, 'isles-1').compile(), lost = () => { const V = []; for (const n of g.find('land')) { const q = n.shape.mesh().position; for (let i = 0; i < q.length; i += 3) V.push(R.point(n.matrix, [q[i], q[i + 1], q[i + 2]])) } return g.find('lamp').filter(l => Math.min(...V.map(v => Math.hypot(v[0] - l.matrix[12], v[1] - l.matrix[13], v[2] - l.matrix[14]))) > .5).length }; const before = lost(); g.update({ first: 21 }); return { lamps: g.find('lamp').length, before, after: lost() } }
    return { old: run(Old), now: run(R) }
  },
  // A thousand slips of the keyboard.
  async slips() { const names = JSON.parse(fs.readFileSync('test/slips.json')); return { before: await slips(`${old}/site/lib`, 1000, names), now: await slips(`${process.cwd()}/site/lib`, 1000, names) } },
}
for (const [name, run] of Object.entries(measure)) { if (only && only !== name) continue; const t = Date.now(); facts[name] = await run(); console.log(name, JSON.stringify(facts[name]), Math.round((Date.now() - t) / 1000) + ' s'); fs.writeFileSync(file, JSON.stringify(facts, null, 1) + '\n') }
