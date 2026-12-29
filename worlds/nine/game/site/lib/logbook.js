// The journal of the game view. Whoever sees a wonder, a plant or an animal for the first time gets a page about it, with a picture that was taken by itself at this moment.
// The words come from the field guide (notes.js), and for everything that has no page there, from here. Nothing is a duty, and nothing counts down: it only says how much there still is.
import { forget as forgetLilies } from './plantedhere.js'
import { leaves } from './registerpage.js'
import { RULES } from './rulebook.js'
import { el, icon } from './lab.js'
import * as field from './notes.js'
import { signs } from './signs.js'
import * as small from './finds.js'
import { GIFTS, drawingOf } from './gifts.js'
import { sheetOf } from './drawnmap.js'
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
  // tell: what the walk has to do when the reader asks for something: go(at), close(), leave(chapter).
  constructor({ go = () => {}, close = () => {}, chapter = () => {}, map = null } = {}) {
    this.rules_ = (() => { try { return JSON.parse(localStorage.getItem('ninety-nine-rules')) ?? {} } catch { return {} } })()
    Object.assign(this, { go, close, chapter, map, own: [], met: new Map(), ...{ wonders: {}, things: {}, finds: {}, gifts: {} }, ...read() })
    const tab = (key, name) => el('button', { type: 'button', role: 'tab', id: `x-tab-${key}`, 'aria-controls': 'x-pages', onclick: () => this.turn(key) }, name)
    this.tabs = Object.fromEntries(Object.entries(JOURNAL.tabs).map(([k, name]) => [k, tab(k, name)])); for (const k of ['grows', 'lives', 'left']) this.tabs[k].hidden = !KNOWN.kinds
    this.pages = el('div', { class: 'x-pages', id: 'x-pages', role: 'tabpanel', tabindex: '0' })
    this.el = el('section', { class: 'x-journal', role: 'dialog', 'aria-label': JOURNAL.title, hidden: '' }, el('header', {}, el('h2', {}, JOURNAL.title), this.count = el('p', {}), el('button', { type: 'button', class: 'x-shut', 'aria-label': JOURNAL.shut, onclick: () => this.close() }, icon('M4 4l10 10M14 4L4 14'))), el('div', { class: 'x-tabs', role: 'tablist', 'aria-label': 'Parts of the register' }, ...Object.values(this.tabs)), this.pages)
    this.fetch(); this.at = 'wonders'; for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) this.el.addEventListener(n, e => e.stopPropagation(), { passive: true })          // once, and not in every walk: a listener would hold on to the walk
  }
  // A new world. What was found before stays, because a fern is a fern in every world.
  begin(world) { if (this.world !== world) { this.met = new Map(); this.listed = null } this.world = world; titles.clear(); for (const w of world.wonders) titles.set(w.key, w.title) }
  // The walk is over. Only what was found stays, and nothing of the world or of the walk.
  leave() { Object.assign(this, { go() {}, close() {}, chapter() {}, map: null, world: null, been: null, listed: null, forgot: null }); this.pages.replaceChildren() }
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
  picture(url, about) { this.own.unshift({ url, ...about }); if (!this.el.hidden && this.at === 'own') this.turn('own') }
  drop(url) { this.own = this.own.filter(p => p.url !== url); if (!this.el.hidden && this.at === 'own') this.turn('own') }
  forget() { shelf.clear(); this.wonders = {}; this.things = {}; this.finds = {}; this.gifts = {}; this.lent = {}; this.forgot?.(); this.been?.forget(); forgetLilies(); this.store(); this.turn(this.at) }

  // Somebody lives near here. Only those who have come near count as inhabitants, whether the reader has seen them or not: nobody shall look for an animal that is not there.
  meets(name) { if (this.met.has(name)) return; this.met.set(name, this.world?.region(...(this.world.now?.at ?? [0, 0])) ?? null); this.listed = null }
  // How many of all things has somebody seen? Only those count that have an entry.
  sum() { const { all, world } = this, kinds = KNOWN.kinds ? [...all.grows, ...all.lives, ...all.left] : [], finds = KNOWN.finds ? world?.finds ?? [] : [], has = (list, is) => list.filter(is).length; return [has(all.wonders, w => this.wonders[w.key]) + has(kinds, n => this.saw(n)) + has(finds, f => this.finds[f.key]), all.wonders.length + kinds.length + finds.length] }
  // What is there to be found in this world, by kind, and in which region? What grows is taken from the world as it has grown.
  get all() {
    const { world } = this; if (this.listed?.world === world) return this.listed; const regions = world?.regions ?? [], in_ = new Map(), put = (n, key) => { const page = !world.wonders.some(w => w.key === n) && pageOf(n); if (page) (in_.get(page.title) ?? in_.set(page.title, { name: n, group: page.group, in: new Set() }).get(page.title)).in.add(key) }
    if (world?.grown) for (const l of world.grown.layers) put(thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }).name, l.of); if (!world?.grown) for (const r of regions) for (const n of r.grows) put(n, r.key); for (const [n, key] of this.met) put(n, key)
    const of = group => [...in_.values()].filter(q => q.group === group).map(q => q.name); return this.listed = { world, wonders: world?.wonders ?? [], grows: of('grows'), lives: of('lives'), left: of('left'), where: n => in_.get(pageOf(n)?.title)?.in ?? new Set() }
  }
  show(on) { this.el.hidden = !on; if (on) { this.turn(this.at); this.aim(); this.pages.focus({ preventScroll: true }) } }
  // On a phone, the row of tabs is longer than the screen.
  aim() { this.tabs[this.at].scrollIntoView?.({ block: 'nearest', inline: 'center' }) }
  // The page that lies open is written anew, because something has just been seen. Whoever reads in it stays where he was.
  again() { if (this.el.hidden) return; const { pages } = this, top = pages.scrollTop, held = pages.contains(document.activeElement); this.turn(this.at); pages.scrollTop = top; if (held && !pages.contains(document.activeElement)) pages.focus({ preventScroll: true }) }
  turn(key) {
    if (!this.tabs[key]) key = 'wonders'; const other = key !== this.at; this.at = key; if (other) this.aim(); for (const k in this.tabs) this.tabs[k].setAttribute('aria-selected', String(k === key)); const { all } = this, [seen, many] = this.sum(); this.count.textContent = seen ? JOURNAL.count(seen, many) : JOURNAL.empty
    this.pages.className = key === 'places' ? 'x-pages x-places' : 'x-pages'; this.pages.replaceChildren(...key === 'wonders' ? this.wonderPages(all.wonders) : key === 'own' ? this.ownPages() : key === 'off' ? this.offPages() : key === 'rules' ? this.rulePages() : key === 'places' ? this.placePages() : this.thingPages(key, all[key])); this.pages.scrollTop = 0
  }
  face(entry, sign, title) { const src = entry?.picture ?? this.lent?.[title]; return el('div', { class: 'x-face' }, src ? el('img', { src, alt: '' }) : shapeOf(sign, {}, true)) }
  where({ region, hour, at: seen }) { const r = this.world?.regions.find(q => q.key === region), at = seen && (this.world ? sheetOf(this.world).lies(seen) : seen); return [r?.title ?? null, clockOf(hour), at ? `${Math.round(Math.abs(at[0]))}\u00a0m\u00a0${at[0] < 0 ? 'west' : 'east'}, ${Math.round(Math.abs(at[1]))}\u00a0m\u00a0${at[1] < 0 ? 'north' : 'south'}` : null].filter(Boolean).join(' · ') }
  // Entries as pages of the register (registerpage.js): one thing on a page. missing: so many of them nobody has met yet.
  sheets(list, chapter, missing = 0) { return leaves(list, { chapter, missing }) }
  // page: { title, lamp, dark, text }. A thing that has only one half (dark is null) shows one picture, whatever light it was seen by.
  panel(kind, key, { title, thing = null, word = null, told = null, does = null, text = '', lamp = null, dark = undefined, sign, act = null }) { const e = this[kind][key]; return { key, title, thing, word, told, does, text, lamp, dark, sign, act, by: dark === null ? undefined : e?.by, other: e?.other ? { src: e.other.picture ?? null, by: e.other.by } : null, src: e?.picture ?? this.lent?.[key] ?? null, where: this.where(e), when: e?.when ?? 0 } }
  wonderPages(list) {
    const known = list.filter(w => this.wonders[w.key]).map(w => this.panel('wonders', w.key, { title: w.title, text: w.says, dark: w.dark, sign: markOf(w), act: [JOURNAL.back, () => this.go(w)] })).sort((a, b) => a.when - b.when), rest = list.filter(w => !this.wonders[w.key])
    return this.sheets(known, 'wonders', rest.length)
  }
  thingPages(group, names) {
    const mine = new Map(); for (const n of Object.keys(this.things)) { const q = pageOf(n); if (q?.group === group && !mine.has(q.key)) mine.set(q.key, this.panel('things', n, q)) } const found = [...mine.values()].sort((a, b) => a.when - b.when), rest = names.filter(n => !this.saw(n))
    return this.sheets(found, group, rest.length)
  }
  // What lies beside the ways. How much of it there still is, the journal says only to those who ask.
  offPages() {
    const { world, been } = this, places = Object.keys(this.finds).filter(offPage), ways = been?.found ?? [], long = w => Math.round(w.points.reduce((s, p, i) => i ? s + Math.hypot(p[0] - w.points[i - 1][0], p[2] - w.points[i - 1][2]) : 0, 0)), where = k => world?.regions.find(r => r.key === k)?.title, much = el('p', { role: 'status' })
    const things = Object.keys(GIFTS).filter(k => this.gifts[k]); return [things.length ? el('ul', { class: 'x-shelf-of', 'aria-label': 'What you have found' }, ...things.map(k => el('li', {}, drawingOf(k), el('b', {}, GIFTS[k].title), el('span', {}, matchMedia('(pointer: coarse)').matches ? GIFTS[k].touch ?? GIFTS[k].says : GIFTS[k].says)))) : '', ...!places.length ? [] : this.sheets([...places.map(k => { const q = offPage(k); return this.panel('finds', k, { title: q.title, text: q.says, lamp: q.lamp, dark: q.dark, sign: signOf(`find ${k}`) ?? signOf(k) }) })].sort((a, b) => a.when - b.when), 'off'),
      ...ways.length ? [el('div', { class: 'x-rest' }, el('p', {}, JOURNAL.ways), el('ul', { class: 'x-list' }, ...ways.map(w => el('li', {}, el('b', {}, w.title), ` ${w.kind === 'hidden' && w.gift ? `${w.gift[0].toUpperCase()}${w.gift.slice(1)}.` : w.clue} `, el('i', {}, [where(w.region), `${long(w)} m`].filter(Boolean).join(', '))))))] : [],
      el('div', { class: 'x-rest x-ask' }, ...places.length + ways.length ? [] : [el('span', {}, `${JOURNAL.off} `)], el('button', { type: 'button', class: 'x-link', onclick: e => { const all = world?.finds?.length ?? 0, hid = (world?.ways ?? []).filter(w => w.kind === 'trail' || w.kind === 'hidden').length, mine = (world?.finds ?? []).filter(f => this.finds[f.key]).length; much.textContent = JOURNAL.muchOf(all, hid, mine, ways.length); e.target.remove() } }, JOURNAL.much), much)]
  }
  // The pages of the small book that somebody has found: { n: when }. rule(n) enters one. Those that nobody has found are lines without a word.
  rule(n) { if (this.rules_[n]) return false; this.rules_[n] = Date.now(); try { localStorage.setItem('ninety-nine-rules', JSON.stringify(this.rules_)) } catch {} this.again(); return true }
  rulePages() { const found = RULES.filter(r => this.rules_[r.n]); return [el('p', { class: 'n-tale' }, JOURNAL.rules(found.length, RULES.length)), el('ol', { class: 'n-rules' }, ...RULES.map(r => el('li', this.rules_[r.n] ? {} : { class: 'n-unknown', 'aria-label': JOURNAL.rest }, this.rules_[r.n] ? r.text : '')))] }
  ownPages() { return this.own.length ? this.sheets([...this.own].reverse().map((p, i) => ({ key: p.url, title: p.film ? 'Film' : `Picture ${i + 1}`, text: '', where: this.where(p), src: p.url, film: p.film, act: [JOURNAL.save, e => p.save(words => { e.target.textContent = words })] })), 'pictures') : [el('p', { class: 'x-rest' }, JOURNAL.own[+matchMedia('(pointer: coarse)').matches])] }
  placePages() {
    const { all, world } = this, dots = (n, of) => el('i', { class: 'x-dots', role: 'img', 'aria-label': `${n} of ${of}` }, ...Array.from({ length: of }, (_, i) => el('b', i < n ? { class: 'on' } : {})))
    const rows = (world?.regions ?? []).map((r, i) => { const w = all.wonders.filter(q => q.region === r.key), n = w.filter(q => this.wonders[q.key]).length, names = [...all.grows, ...all.lives, ...all.left].filter(n => all.where(n).has(r.key)), k = names.filter(q => this.saw(q)).length; return el('li', {}, el('h3', {}, el('small', {}, String(i + 1).padStart(2, '0')), ' ', r.title), w.length ? dots(n, w.length) : '', names.length ? dots(k, names.length) : '') })
    return [this.map ? this.map() : '', el('ul', { class: 'x-places' }, ...rows), el('p', { class: 'x-rest' }, el('button', { type: 'button', class: 'x-link', onclick: () => this.forget() }, JOURNAL.forget), ' ', JOURNAL.forgets)].filter(Boolean)
  }
}
