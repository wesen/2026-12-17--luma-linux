// The table of chapter 18: a judge looks at whole worlds, made by the program of the finale, and writes down what it finds.
// nice -n 10 node test/worlds18.mjs 300        writes site/plays/worlds18.js. A world takes about two seconds of the processor, so this runs beforehand, and only once.
// node test/worlds18.mjs again                 keeps what was measured, and chooses the twelve anew.
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { PROMISES } from '../site/plays/promises18.js'
const { judge, scene, farthest, sketch } = R, root = new URL('..', import.meta.url).pathname
const program = fs.readFileSync(root + 'src/demos/world-4.js', 'utf8')
// The program of the finale, exactly as it stands on the page: world(seed) makes a world, and decide(seed) makes its six decisions.
export const { world, decide } = new Function(...Object.keys(R), 'show', `{${program}\nreturn { world, decide } }`)(...Object.values(R), () => {})
// Two worlds are as unlike as the share of their decisions that differ, plus the difference of their sketches.
export const seenAs = (picture, plan) => ({ picture, plan, unlike: other => { const names = Object.keys(plan); return names.filter(k => String(plan[k]) !== String(other.plan[k])).length / names.length + picture.unlike(other.picture) } })
export { PROMISES }
const mean = (s, f) => { const c = s.sketch().colors; let sum = 0; for (let i = 0; i < c.length; i += 3) sum += f(c[i], c[i + 1], c[i + 2]); return sum / (c.length / 3) }
export const judged = seeds => {
  let j = judge(world).seeds(seeds)
  for (const [words, test] of PROMISES) j = j.always(words, test)
  return j.measure('light', w => mean(w, (r, g, b) => .3 * r + .59 * g + .11 * b)).measure('warm', w => mean(w, (r, g, b) => r - b))
    .measure('copies', w => w.copies).measure('triangles', w => w.triangles).measure('houses', w => w.count('house')).measure('trees', w => w.share('wood')).measure('wonder', w => w.share('landmark')).measure('seen', w => w.seen('landmark'))
    .looks((w, { seed }) => ({ ...seenAs(w.sketch(), decide(seed)), by: Object.entries(w.hides('landmark'))[0] ?? ['', 0] }))
}
// 12 bits for every square: two letters.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const pack = colors => { let out = ''; for (let i = 0; i < colors.length; i += 3) { const v = [0, 1, 2].reduce((n, k) => n * 16 + Math.round(15 * colors[i + k]), 0); out += ABC[v >> 6] + ABC[v & 63] } return out }
export const unpack = text => { const out = []; for (let i = 0; i < text.length; i += 2) { const v = ABC.indexOf(text[i]) * 64 + ABC.indexOf(text[i + 1]); out.push((v >> 8) / 15, (v >> 4 & 15) / 15, (v & 15) / 15) } return out }

export const twelveOf = rows => {
  const good = rows.filter(r => r[1] === 0).map(r => ({ seed: r[0], look: seenAs(sketch(unpack(r[10])), decide(r[0])) }))
  return farthest(good, 12, (a, b) => a.look.unlike(b.look)).map(r => r.seed)
}
const file = root + 'site/plays/worlds18.js'
const save = rows => {
  const words = Object.fromEntries(Object.keys(decide(1)).map(k => [k, [...new Set(rows.map(r => String(decide(r[0])[k])))].sort()])), code = seed => Object.entries(decide(seed)).map(([k, v]) => words[k].indexOf(String(v)))
  const far = twelveOf(rows)
  console.log('twelve', far.join(', ')); for (const seed of far) console.log(String(seed).padStart(5), Object.values(decide(seed)).map(v => [v].flat()[0]).join(', '))
  fs.writeFileSync(file, `// Written by test/worlds18.mjs: what a judge found in ${rows.length} worlds of the finale of chapter 18. Do not edit by hand.
export const PROMISES = ${JSON.stringify(PROMISES.map(([words]) => words))}
export const TWELVE = ${JSON.stringify(far)}
// The decisions, and all values that they had.
export const WORDS = ${JSON.stringify(words)}
// seed, broken promises (one bit for each), light, warm, copies, triangles, houses, share of trees, share of the landmark, how much of the landmark is not hidden, the sketch (two letters for each of 160 squares), the six decisions as numbers of WORDS, and what hides most of the landmark
export const ROWS = [
${rows.map(r => '  ' + JSON.stringify([...r.slice(0, 11), code(r[0]), r[12]])).join(',\n')},
]
`)
}
if (process.argv[1].endsWith('worlds18.mjs')) {
  if (process.argv[2] === 'again') save((await import(file)).ROWS)
  else {
    const n = +process.argv[2] || 300, j = judged(n), t = Date.now()
    while (!j.work(20000).done) console.log(j.work(0).tried, 'worlds', Math.round((Date.now() - t) / 1000) + ' s')
    console.log(j.print())
    const short = v => +v.toPrecision(3)
    save(j.list.map(r => [r.seed, PROMISES.reduce((m, [words], k) => m + (r.broken.includes(words) ? 1 << k : 0), r.error ? 1 << 7 : 0), short(r.values.light ?? 0), short(r.values.warm ?? 0), r.values.copies ?? 0, r.values.triangles ?? 0, r.values.houses ?? 0, short(r.values.trees ?? 0), short(r.values.wonder ?? 0), short(r.values.seen ?? 0), r.look ? pack(r.look.picture.colors) : '', null, r.look ? [r.look.by[0], short(r.look.by[1])] : ['', 0]]))
  }
}
