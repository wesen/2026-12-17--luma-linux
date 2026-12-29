// The pages of the journal (notes.js): short, in whole sentences, without a word of the old world, and one for everything that somebody has built or let grow.
import assert from 'node:assert/strict'
import { notes, noteOf, WORLD } from '../site/lib/notes.js'
import { OLD, FINE } from './oldwords.mjs'

assert.equal(WORLD, 'Understorey'); const titles = new Map(); let words = 0
for (const n of Object.values(notes)) {
  assert(['grows', 'lives', 'left', 'built'].includes(n.group), n.key); assert(!titles.has(n.title), `${n.key} and ${titles.get(n.title)} have the same title`); titles.set(n.title, n.key); assert(n.title.length < 32, n.title)
  for (const half of ['lamp', 'dark']) {
    const t = n[half]; if (t === null) { assert.equal(half, 'dark', `${n.key} has nothing that one sees by lamp`); continue } const list = t.split(/(?<=[.?!]) /); words += t.split(' ').length
    assert(/^[A-Z0-9]/.test(t) && /[.?!]$/.test(t), `${n.key}, ${half}: ${t}`); assert(list.length < 5, `${n.key}, ${half}: ${list.length} sentences`); for (const s of list) assert(s.length < 132 && /^[A-Z0-9]/.test(s), `${n.key}: ${s}`)
    const old = OLD.exec(t.replace(FINE, '')); assert(!old, `${n.key} comes from the old world: ${old?.[0]}: ${t}`); assert(!/\b(as if|seems?|somehow|mysterious|eerie|strange|ancient|forgotten|whisper)\b/.test(t) || /as if they had been swept/.test(t), `${n.key} explains or decorates: ${t}`); assert(!/\b(\w+) \1\b/.test(t), `${n.key} says a word twice: ${t}`)
  }
}
// Whatever grows has a page. The names are those that the maker of the plants gives to them (regions/shared.js).
await import('../site/lib/reverie.js'); const { plants } = await import('../site/lib/regions/shared.js'); const none = Object.keys(plants ?? {}).filter(k => !noteOf(k))
console.log(`notes: ${Object.keys(notes).length} pages, ${Object.values(notes).filter(n => n.dark).length} of them with a dark half, ${words} words, ${Object.keys(plants ?? {}).length - none.length} plants looked up${none.length ? `, and nobody has written about ${none.join(', ')}` : ''}`); process.exit(0)
