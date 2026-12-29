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


const { noteOf } = field, { finds: FINDS } = small
export const KNOWN = { kinds: { ...field }.WORLD === 'Ninety-Nine', finds: { ...small }.WORLD === 'Ninety-Nine' || Object.values(FINDS).every(f => f.lamp) }
export function pageOf(name) { const n = KNOWN.kinds && name ? noteOf(name) : null; return !n || n.group === 'built' ? null : { ...n, all: n.text, sign: signOf(n.key) ?? signOf(name) } }
// The black shape of whoever has a page (signs.js). A place beside the ways is called `find …`, and seven of them are pages of one small book.
export const signOf = key => signs[key] ?? signs[key?.replace(/\d+$/, '')] ?? null
export const markOf = w => signs[`large ${w.key}`] ?? signOf(w.name) ?? signs.monolith
export const boxOf = path => { const n = path.match(/-?\d*\.?\d+/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2), [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)], s = Math.max(b - a, d - c, 6) * 1.04; return [(a + b - s) / 2, (c + d - s) / 2, s, s].map(v => v.toFixed(1)).join(' ') }
export function shapeOf(path, attrs = {}, fit = false) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', fit && path ? boxOf(path) : '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); for (const k in attrs) s.setAttribute(k, attrs[k]); s.innerHTML = path ? `<path fill-rule="evenodd" d="${path}"/>` : ''; return s }
export const titles = new Map(), BUILT = { shell: { title: 'The Heap' }, spans: { title: 'The way' }, waters: { title: 'The water' } }
export function thingOf(node) {
  if (node?.grown) return { node, name: pageOf(node.name) ? node.name : node.kind }          // what has grown: by its layer, if that has a page, and otherwise by its kind
  let inner = null; for (let a = node; a?.up; a = a.up) { if (a.alias === 'landmark') return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: 'landmark', title: a.part.title ?? a.name }; if (titles.has(a.name)) return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: a.name, title: titles.get(a.name) }; if (a.name in BUILT && !a.up.up) return inner && inner.node !== a ? inner : { node: a, name: a.name, title: BUILT[a.name].title }; if (!inner && !(a.name in BUILT && !a.up.up)) for (const n of [a.name, a.alias]) if (pageOf(n)) { inner = { node: a, name: n }; break } }
  if (inner) return inner; let a = node; while (a?.up?.up) a = a.up; return a?.up ? { node: a, name: a.alias } : null
}

export const opening = says => says?.match(/^[^.]*\./)?.[0] ?? says ?? ''
export const offPage = key => KNOWN.finds ? FINDS[key] ?? null : null


const KEY = 'ninety-nine-register', two = v => String(Math.floor(v)).padStart(2, '0')
export const clockOf = hour => { const h = clockAt(hour); return `${two(h)}:${two(60 * (h % 1))}` }          // after midnight one counts on: 25:14
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }

export class Logbook {
  constructor({ go = () => {}, close = () => {} } = {}) {
    this.rules_ = (() => { try { return JSON.parse(localStorage.getItem('ninety-nine-rules')) ?? {} } catch { return {} } })()
    Object.assign(this, { go, close, own: [], ...{ wonders: {}, things: {}, finds: {}, gifts: {} }, ...read() }); this.album = new Album({ close: () => this.close() }); this.el = this.album.el; this.fetch()
  }
  begin(world) { this.world = world; titles.clear(); for (const w of world.wonders) titles.set(w.key, w.title) }
  leave() { Object.assign(this, { go() {}, close() {}, world: null, been: null, forgot: null }); this.album.draws([]) }
  store() { const bare = shelf.works ? list => Object.fromEntries(Object.entries(list).map(([k, { picture, other, ...e }]) => { void picture; return [k, other ? { ...e, other: { by: other.by, mark: other.mark } } : e] })) : list => list; try { localStorage.setItem(KEY, JSON.stringify({ wonders: bare(this.wonders), things: bare(this.things), finds: bare(this.finds), gifts: this.gifts })); return true } catch { return false } }
  async fetch() {
    const all = await shelf.all(); if (!all) return; for (const kind of ['wonders', 'things', 'finds']) for (const [k, e] of Object.entries(this[kind])) { const a = `${kind}/${k}/a`, b = `${kind}/${k}/b`; if (e.picture) shelf.put(a, e.picture); else if (all.has(a)) e.picture = all.get(a); if (e.other?.picture) shelf.put(b, e.other.picture); else if (e.other && all.has(b)) e.other.picture = all.get(b) } this.store(); this.again()
  }
  keep() { if (this.store() || shelf.works) return; for (const list of [this.things, this.wonders, this.finds]) for (const k in list) { if (!list[k].picture) continue; const { picture } = list[k]; delete list[k].picture; const fits = this.store(); (this.lent ??= {})[k] = picture; if (fits) return } for (const list of [this.wonders, this.finds]) for (const k in list) { if (!list[k].other?.picture) continue; list[k].other.picture = null; if (this.store()) return } }
  has(kind, key) { return kind === 'things' ? this.saw(key) : key in this[kind] }
  saw(name) { const p = pageOf(name); return !!p && p.key in this.things }
  add(kind, key, { region = null, hour = 12, at = null, shot = null, picture = shot?.url ?? null, by = undefined } = {}) { this[kind][key] = { region, hour, at: at?.map(v => Math.round(v)), picture, ...shot && { mark: +shot.mark.toFixed(2) }, by, when: Date.now() }; shelf.put(`${kind}/${key}/a`, picture); this.keep(); this.again() }
  half(kind, key, by) { const e = this[kind][key]; return !!e?.by && !e.other && (e.by === 'dark') !== (by === 'dark') }
  other(kind, key, shot, by) { const e = this[kind][key]; if (!e) return; e.other = { picture: shot.url, mark: +shot.mark.toFixed(2), by }; shelf.put(`${kind}/${key}/b`, shot.url); this.keep(); this.again() }
  side(kind, key, by) { const e = this[kind][key]; return !e ? null : !e.by || (e.by === 'dark') === (by === 'dark') ? e : e.other ?? null }
  better(kind, key, by, shot) { const e = this[kind][key], q = this.side(kind, key, by); if (!q || !shot || q.picture && shot.mark < (q.mark ?? 0) + .04) return; q.picture = shot.url; q.mark = +shot.mark.toFixed(2); shelf.put(`${kind}/${key}/${q === e ? 'a' : 'b'}`, shot.url); this.keep(); this.again() }
  picture(url, about) { this.own.push({ url, when: Date.now(), ...about }); this.again() }
  drop(url) { this.own = this.own.filter(p => p.url !== url); this.again() }
  forget() { shelf.clear(); Object.assign(this, { wonders: {}, things: {}, finds: {}, gifts: {}, rules_: {}, lent: {} }); this.forgot?.(); this.been?.forget(); forgetLilies(); this.store(); this.again() }

  show(on) { if (on) this.album.draws(this.list); this.album.show(on) }
  again() { if (!this.el.hidden) this.album.draws(this.list) }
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
  rule(n) { if (this.rules_[n]) return false; this.rules_[n] = Date.now(); try { localStorage.setItem('ninety-nine-rules', JSON.stringify(this.rules_)) } catch {} this.again(); return true }
}
