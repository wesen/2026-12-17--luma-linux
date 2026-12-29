// What somebody has seen. Whoever stands before a large thing, a small place or somebody who lives here for the first time has a picture of it from then on, which was taken by itself at this moment. Nobody is told about it. The pictures lie in the album (picturebook.js).
// The words come from the field guide (notes.js), and for everything that has no page there, from here.
import { forget as forgetLilies } from './plantedhere.js'
import { Album } from './picturebook.js'
import { RULES } from './rulebook.js'
import * as field from './notes.js'
import { signs } from './signs.js'
import * as small from './finds.js'
import { GIFTS, drawingOf } from './gifts.js'
import { JOURNAL } from './underwords.js'
import { clockAt } from './nights.js'
import { shelf } from './shelf.js'

// ---------------------------------------------------------------- what things are called

// The words stand in the field guide (notes.js) and in the small places (finds.js). Every page has two halves: what one sees by lamp, and what one sees without one. A page without a second half says that nothing on it is alive.
// Whoever writes these pages says that they belong to this world. Pages of another world get into no journal, and no message names what they are about.
const { noteOf } = field, { finds: FINDS } = small
export const KNOWN = { kinds: { ...field }.WORLD === 'Ninety-Nine', finds: { ...small }.WORLD === 'Ninety-Nine' || Object.values(FINDS).every(f => f.lamp) }
// The page of a thing: { key, title, group, lamp, dark, text, sign }, and null if nobody has written about it. The large pieces of the building have no page of this kind (BUILT).
export function pageOf(name) { const n = KNOWN.kinds && name ? noteOf(name) : null; return !n || n.group === 'built' ? null : { ...n, all: n.text, sign: signOf(n.key) ?? signOf(name) } }
// The black shape of whoever has a page (signs.js). A place beside the ways is called `find …`, and seven of them are pages of one small book.
export const signOf = key => signs[key] ?? signs[key?.replace(/\d+$/, '')] ?? null
// That of a large thing. Whatever has none is a ring.
export const markOf = w => signs[`large ${w.key}`] ?? signOf(w.name) ?? signs.monolith
// A black shape as a drawing. In its own box it stands on the lower edge, as things stand on the ground. fit: it fills the drawing instead, so that low and small things can be seen as well.
export const boxOf = path => { const n = path.match(/-?\d*\.?\d+/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2), [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)], s = Math.max(b - a, d - c, 6) * 1.04; return [(a + b - s) / 2, (c + d - s) / 2, s, s].map(v => v.toFixed(1)).join(' ') }
export function shapeOf(path, attrs = {}, fit = false) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', fit && path ? boxOf(path) : '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); for (const k in attrs) s.setAttribute(k, attrs[k]); s.innerHTML = path ? `<path fill-rule="evenodd" d="${path}"/>` : ''; return s }
// How the wonders of this world are called, and the large pieces that it is built of. Nobody writes a page about these.
export const titles = new Map(), BUILT = { shell: { title: 'The Heap' }, spans: { title: 'The way' }, waters: { title: 'The water' } }
// The thing to which a copy belongs: a leaf to its tree, a wheel to its cart. The innermost one that has a page. But whatever a landmark is built of belongs to the landmark, except for those who live in it.
export function thingOf(node) {
  if (node?.grown) return { node, name: pageOf(node.name) ? node.name : node.kind }          // what has grown: by its layer, if that has a page, and otherwise by its kind
  let inner = null; for (let a = node; a?.up; a = a.up) { if (a.alias === 'landmark') return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: 'landmark', title: a.part.title ?? a.name }; if (titles.has(a.name)) return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: a.name, title: titles.get(a.name) }; if (a.name in BUILT && !a.up.up) return inner && inner.node !== a ? inner : { node: a, name: a.name, title: BUILT[a.name].title }; if (!inner && !(a.name in BUILT && !a.up.up)) for (const n of [a.name, a.alias]) if (pageOf(n)) { inner = { node: a, name: n }; break } }
  if (inner) return inner; let a = node; while (a?.up?.up) a = a.up; return a?.up ? { node: a, name: a.alias } : null
}

// The first sentence of what somebody has written about a place. Regions and landmarks of one's own may have none.
export const opening = says => says?.match(/^[^.]*\./)?.[0] ?? says ?? ''
// What one can find beside the ways: the small places (finds.js).
export const offPage = key => KNOWN.finds ? FINDS[key] ?? null : null

// ---------------------------------------------------------------- the journal

const KEY = 'ninety-nine-register', two = v => String(Math.floor(v)).padStart(2, '0')
export const clockOf = hour => { const h = clockAt(hour); return `${two(h)}:${two(60 * (h % 1))}` }          // after midnight one counts on: 25:14
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }

export class Logbook {
  // go(at): what the walk has to do when somebody wants to go back to a place. close(): when he has seen enough.
  constructor({ go = () => {}, close = () => {} } = {}) {
    this.rules_ = (() => { try { return JSON.parse(localStorage.getItem('ninety-nine-rules')) ?? {} } catch { return {} } })()
    Object.assign(this, { go, close, own: [], ...{ wonders: {}, things: {}, finds: {}, gifts: {} }, ...read() }); this.album = new Album({ close: () => this.close() }); this.el = this.album.el; this.fetch()
  }
  // A new world. What was found before stays, because a fern is a fern in every world.
  begin(world) { this.world = world; titles.clear(); for (const w of world.wonders) titles.set(w.key, w.title) }
  // The walk is over. Only what was found stays, and nothing of the world or of the walk.
  leave() { Object.assign(this, { go() {}, close() {}, world: null, been: null, forgot: null }); this.album.draws([]) }
  // With a shelf for the pictures (shelf.js), only the words are written here.
  store() { const bare = shelf.works ? list => Object.fromEntries(Object.entries(list).map(([k, { picture, other, ...e }]) => { void picture; return [k, other ? { ...e, other: { by: other.by, mark: other.mark } } : e] })) : list => list; try { localStorage.setItem(KEY, JSON.stringify({ wonders: bare(this.wonders), things: bare(this.things), finds: bare(this.finds), gifts: this.gifts })); return true } catch { return false } }
  // The pictures from the last visit come a moment after the words. Whatever still lies in the small store goes onto the shelf.
  async fetch() {
    const all = await shelf.all(); if (!all) return; for (const kind of ['wonders', 'things', 'finds']) for (const [k, e] of Object.entries(this[kind])) { const a = `${kind}/${k}/a`, b = `${kind}/${k}/b`; if (e.picture) shelf.put(a, e.picture); else if (all.has(a)) e.picture = all.get(a); if (e.other?.picture) shelf.put(b, e.other.picture); else if (e.other && all.has(b)) e.other.picture = all.get(b) } this.store(); this.again()
  }
  // The memory of a browser is small. If it is full, the oldest pictures go first, and the words stay.
  keep() { if (this.store() || shelf.works) return; for (const list of [this.things, this.wonders, this.finds]) for (const k in list) { if (!list[k].picture) continue; const { picture } = list[k]; delete list[k].picture; const fits = this.store(); (this.lent ??= {})[k] = picture; if (fits) return } for (const list of [this.wonders, this.finds]) for (const k in list) { if (!list[k].other?.picture) continue; list[k].other.picture = null; if (this.store()) return } }
  has(kind, key) { return kind === 'things' ? this.saw(key) : key in this[kind] }
  saw(name) { const p = pageOf(name); return !!p && p.key in this.things }
  // shot: { url, mark }, the picture, and how good it is (wander.js).
  add(kind, key, { region = null, hour = 12, at = null, shot = null, picture = shot?.url ?? null, by = undefined } = {}) { this[kind][key] = { region, hour, at: at?.map(v => Math.round(v)), picture, ...shot && { mark: +shot.mark.toFixed(2) }, by, when: Date.now() }; shelf.put(`${kind}/${key}/a`, picture); this.keep(); this.again() }
  // The other half of a thing: how it looks in the dark, if it was seen by lamp, and the other way around.
  half(kind, key, by) { const e = this[kind][key]; return !!e?.by && !e.other && (e.by === 'dark') !== (by === 'dark') }
  other(kind, key, shot, by) { const e = this[kind][key]; if (!e) return; e.other = { picture: shot.url, mark: +shot.mark.toFixed(2), by }; shelf.put(`${kind}/${key}/b`, shot.url); this.keep(); this.again() }
  // The half of a page that belongs to this light, or null. An entry from an older journal does not know by which light it was made.
  side(kind, key, by) { const e = this[kind][key]; return !e ? null : !e.by || (e.by === 'dark') === (by === 'dark') ? e : e.other ?? null }
  // A better picture takes the place of the old one.
  better(kind, key, by, shot) { const e = this[kind][key], q = this.side(kind, key, by); if (!q || !shot || q.picture && shot.mark < (q.mark ?? 0) + .04) return; q.picture = shot.url; q.mark = +shot.mark.toFixed(2); shelf.put(`${kind}/${key}/${q === e ? 'a' : 'b'}`, shot.url); this.keep(); this.again() }
  picture(url, about) { this.own.push({ url, when: Date.now(), ...about }); this.again() }
  drop(url) { this.own = this.own.filter(p => p.url !== url); this.again() }
  forget() { shelf.clear(); Object.assign(this, { wonders: {}, things: {}, finds: {}, gifts: {}, rules_: {}, lent: {} }); this.forgot?.(); this.been?.forget(); forgetLilies(); this.store(); this.again() }

  show(on) { if (on) this.album.draws(this.list); this.album.show(on) }
  again() { if (!this.el.hidden) this.album.draws(this.list) }
  // Everything that somebody has seen, the newest first. In a white night one sees whoever it is. By the light of a lantern it was a thing, and has the name and the sentence of a thing.
  get list() {
    const { world } = this, out = [], put = (kind, k, { title, thing = null, word = null, lamp = null, dark = null, says = null, sign, act = null }) => { const e = this[kind][k], lit = !!e.by && e.by !== 'dark' && !e.other; out.push({ key: `${kind} ${k}`, title: lit && thing || title, word, text: (lit ? lamp ?? says : dark ?? says ?? lamp) ?? '', src: e.picture ?? this.lent?.[k] ?? null, other: e.other?.picture ?? null, sign, act, when: e.when ?? 0 }) }
    for (const w of world?.wonders ?? []) if (this.wonders[w.key]) put('wonders', w.key, { ...w, sign: markOf(w), act: [JOURNAL.back, () => this.go(w)] })
    const had = new Set(); for (const n of Object.keys(this.things)) { const q = pageOf(n); if (q && !had.has(q.key)) { had.add(q.key); put('things', n, { ...q, says: q.told }) } }
    for (const k of Object.keys(this.finds)) { const q = offPage(k); if (q) put('finds', k, { ...q, sign: signOf(`find ${k}`) ?? signOf(k) }) }
    for (const r of RULES) if (this.rules_[r.n]) out.push({ key: `rule ${r.n}`, title: '', text: r.text, when: this.rules_[r.n] })
    for (const k of Object.keys(GIFTS)) if (this.gifts[k]) out.push({ key: `gift ${k}`, title: GIFTS[k].title, text: matchMedia('(pointer: coarse)').matches ? GIFTS[k].touch ?? GIFTS[k].says : `${GIFTS[k].says} (${GIFTS[k].key})`, drawing: drawingOf(k), when: this.gifts[k] })
    for (const p of this.own) out.push({ key: p.url, title: '', text: '', src: p.url, film: p.film, act: [JOURNAL.save, says => p.save(says)], when: p.when })
    return out.sort((a, b) => b.when - a.when)
  }
  // The pages of the small book that somebody has found: { n: when }. rule(n) enters one.
  rule(n) { if (this.rules_[n]) return false; this.rules_[n] = Date.now(); try { localStorage.setItem('ninety-nine-rules', JSON.stringify(this.rules_)) } catch {} this.again(); return true }
}
