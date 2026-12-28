// How the histories of saga.js speak: numbers, the regions, the signs of the peoples.
const low = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '), tens = { 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'a hundred', 110: 'a hundred and ten', 120: 'a hundred and twenty', 130: 'a hundred and thirty' }
export const num = n => low[n] ?? tens[n] ?? String(n), nth = n => 'first second third fourth fifth sixth seventh eighth ninth tenth'.split(' ')[n] ?? 'last', Up = t => t[0].toUpperCase() + t.slice(1)

// #region words
// How one speaks about the regions. The names on the map came later than the peoples. where: in it. to: into it. why: a reason to live there that holds for everybody.
const REGIONS = {
  landing: { in: 'on the beach', the: 'the beach', to: 'down to the beach', why: 'where one sees who comes over the water' }, fen: { in: 'in the fen', the: 'the fen', to: 'to the fen', why: 'where the fish are' },
  forest: { in: 'in the forest', the: 'the forest', to: 'into the forest', why: 'where there is always wood' }, terraces: { in: 'on the terraces', the: 'the terraces', to: 'up to the terraces', why: 'where the water is warm' },
  throat: { in: 'in the gorge', the: 'the gorge', to: 'into the gorge', why: 'where no storm gets in' }, hollow: { in: 'in the hollow', the: 'the hollow', to: 'down into the hollow', why: 'where it is never cold' },
  whorl: { in: 'at the shell', the: 'the shell', to: 'to the shell', why: 'where they had always wanted to live' }, yard: { in: 'among the old machines', the: 'the old machines', to: 'to the old machines', why: 'where there was a roof for everybody' },
  moor: { in: 'on the moor', the: 'the moor', to: 'up to the moor', why: 'where one sees far' }, sands: { in: 'in the sands', the: 'the sands', to: 'into the sands', why: 'where the ground is dry' },
}
// Where something that belongs to one region lies on an island that does not have it.
const LIKE = { fen: ['terraces', 'throat', 'landing'], terraces: ['throat', 'forest', 'fen'], forest: ['fen', 'terraces', 'moor'], throat: ['terraces', 'moor', 'forest'], moor: ['sands', 'terraces', 'yard'], sands: ['moor', 'landing'], yard: ['moor', 'landing', 'sands'], hollow: ['whorl'], landing: ['sands', 'fen', 'moor'] }
export const WORDS = { in: {}, the: {}, to: {}, why: {}, In: k => Up(WORDS.in[k] ?? k), like: k => LIKE[k] ?? [] }
// A new region says itself how one speaks about it, with words: { in, the, to, why }. Otherwise its title has to do.
export const learn = (key, { title = key, words = REGIONS[key] } = {}) => { const name = title.replace(/^The /, 'the '); WORDS.in[key] = words?.in ?? `in ${name}`; WORDS.the[key] = words?.the ?? name; WORDS.to[key] = words?.to ?? `to ${name}`; WORDS.why[key] = words?.why ?? 'where nobody else lived' }
for (const k in REGIONS) learn(k)
export const IN = WORDS.in, THE = WORDS.the, TO = WORDS.to
// #endregion

// A list in an order by chance. .sort(() => rng() - .5) would do the same, but every engine sorts in its own way and asks chance a different number of times. Then the same number would give another history in every browser.
// So the order is worked out here: first a run that is in order already, and then everybody else is put into it, by halving.
export const shuffled = (list, rng) => {
  const a = [...list], n = a.length, less = () => rng() - .5; if (n < 2) return a
  let run = 2; const down = less() < 0; for (let i = 2; i < n; i++, run++) { const o = less(); if (down ? o >= 0 : o < 0) break } if (down) a.splice(0, run, ...a.slice(0, run).reverse())
  for (let i = run; i < n; i++) { const p = a[i]; let l = 0, r = i; while (l < r) { const m = l + (r - l >> 1); if (less() < 0) r = m; else l = m + 1 } a.splice(i, 1); a.splice(l, 0, p) }
  return a
}
// #region signs
export const SIGNS = [
  { sign: 'comb', of: 'the comb', name: 'comb', cut: 'a comb', tint: 'flower' }, { sign: 'ring', of: 'the ring', name: 'ring', cut: 'a ring with a dot', tint: 'sun' }, { sign: 'wave', of: 'the wave', name: 'wave', cut: 'a wave', tint: 'water' },
  { sign: 'leaf', of: 'the leaf', name: 'leaf', cut: 'a leaf', tint: 'moss' }, { sign: 'dots', of: 'the two dots', name: 'two-dot', cut: 'two dots', tint: 'petal' }, { sign: 'strokes', of: 'the three strokes', name: 'three-stroke', cut: 'three strokes', tint: 'wine' },
]
// they: "the comb people". People: "The people with the comb". is: "is" or "are", as the sign needs it.
export const they = p => `the ${p.name} people`, They = p => `The ${p.name} people`, People = p => `The people with ${p.of}`, mine = p => ({ sign: p.sign, tint: p.tint }), are = t => / dots$| strokes$/.test(t) ? 'are' : 'is'
// A drawing in chalk is a trace with a sentence of signs.
export const chalk = (sentence, says, more = {}) => ({ key: 'chalk', sentence, says, ...more })
// #endregion
// How one speaks about a person: girl or boy.
const kind = (girl, boy) => p => p.kind === 'boy' ? boy : girl
export const he = kind('she', 'he'), his = kind('her', 'his'), him = kind('her', 'him'), hers = kind('hers', 'his'), self = kind('herself', 'himself')
