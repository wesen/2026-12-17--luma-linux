// Does a program ask for the same as before (same.js)? Then nothing has to grow again (judge.js, ahead). If anything has changed that matters, it has to.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../site/lib/even.js'
import * as R from '../site/lib/reverie.js'
import { origins } from '../site/lib/core.js'
import { namesIn, keyOf } from '../site/lib/same.js'
import { ahead, partAndPlace } from '../site/lib/judge.js'
import { all } from '../site/lib/biotope.js'
const { stateOf } = R

// ---- The names that a program gives
assert.deepEqual(namesIn(`const a = 1, b = f(2, 3)
let { c, d: e = 4, ...g } = h, [i, , j = 5] = k
function l(m) { const n = 1 }
const o = ({ p }) => { const q = 2; return q }
// const r = 1
const s = \`x \${t} y\`
for (const u of v) w(u)
const x = /const y = 1/.test(z)
const z = 1
  + 2
class A {}
show(part())`), ['a', 'b', 'c', 'e', 'g', 'i', 'j', 'l', 'o', 's', 'x', 'z', 'A'])

// ---- As the page runs a program (lab.js)
const run = code => {
  let shown = null, values = null; const names = namesIn(code); origins.on = true
  try { new Function(...Object.keys(R), 'show', 'end', `{${code}\n;end(() => ({ ${names.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`)} }))}`)(...Object.values(R), (part, place) => { shown = [part, place] }, f => { values = f }) } finally { origins.on = false }
  return { shown, said: { code, names, values } }
}
const grownBy = code => { const { shown, said } = run(code), [, where] = all(ahead(...shown, said, R)); return stateOf(where).grows && partAndPlace(...all(ahead(...shown, said, R))).where.state.grown }
const wood = `
const rim = 12, far = 30
const way = walk([[0, 20], [4, 4], [-6, -14]], { speed: 1.5 })
const land = hills({ size: 14, height: 1.2, seed: 3 }).plus(({ at }) => ease(rim, far, at.x))
const dense = ({ way }) => way > 3 ? 0.8 : 0
show(part('p').emit(kit.traveler(), way.spots([[4, 2]])),
  place('Moss Cathedral').ground(land).walk(way).sun(20, 44).follow({ name: 'traveler', behind: way.over({}) })
    .grow(biotope('Wood').trees(kit.umbrella({ height: 4 }), { apart: 6, dense }).herbs(kit.fernlet(), { patches: 5 }), { side: 20, seed: 2 }))`
const plain = wood.replace(", behind: way.over({})", ''), first = grownBy(plain); assert(first.count('umbrella') > 5)
// Nothing that matters is another one: the same wood, down to the last object.
for (const [from, to] of [['', ''], ['.sun(20, 44)', '.sun(60, 20)'], ["way.spots([[4, 2]])", "way.spots([[9, -2]])"], ["'Moss Cathedral'", "'Coral Sky'"], ['// ', '//']]) assert(grownBy(plain.replace(from, to)) === first, `${from} -> ${to}: the wood has grown again`)
// Something that matters is another one: a rule, its lambda, a number that a lambda takes from outside, the land, the way, the seed.
for (const [from, to] of [['apart: 6', 'apart: 6.1'], ['way > 3 ?', 'way > 3.5 ?'], ['rim = 12', 'rim = 12.01'], ['height: 1.2', 'height: 1.3'], ['[4, 4]', '[4, 5]'], ['seed: 2', 'seed: 5'], ['height: 4', 'height: 4.5']]) { assert(grownBy(plain.replace(from, to)) !== first, `${from} -> ${to}: nobody has noticed`); assert(grownBy(plain) === first, 'whoever goes back to the old number finds the old wood') }

// ---- A name that nobody can look up any more: then only the same program is the same
const hidden = plain.replace('const dense = ({ way }) => way > 3 ? 0.8 : 0', 'const from = least => ({ way }) => way > least ? 0.8 : 0\nconst dense = from(3)'), kept = grownBy(hidden)
assert(grownBy(hidden) === kept); assert(grownBy(hidden.replace('.sun(20, 44)', '.sun(21, 44)')) !== kept); assert(grownBy(hidden.replace('from(3)', 'from(5)')) !== kept)

// ---- All walks of chapter 25: the same program twice is the same
const PARTS = ['grows', 'walk', 'base', 'ground', 'water', 'follow', 'trail']; let walks = 0
for (const f of fs.readdirSync('src/demos').filter(f => /25-\d\.js$/.test(f))) { const code = fs.readFileSync(`src/demos/${f}`, 'utf8'); if (!/\.grow\(/.test(code)) continue; walks++; const [a, b] = [0, 1].map(() => { const { shown, said } = run(code), s = stateOf(shown[1]); return PARTS.map(k => keyOf(s[k], said, R)) }); a.forEach((v, i) => assert.equal(v, b[i], `${f}: ${PARTS[i]} is another one in every run`)) }
assert(walks > 20); console.log(`same: ${walks} walks do not have to grow again`)
