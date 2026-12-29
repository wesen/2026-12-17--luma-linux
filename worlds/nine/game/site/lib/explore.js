// The game view: one large world, and everything that the book is about in it. It has a desk with a drawn map, where the reader changes the world, a walk through this world (wander.js),
// and a register of what he has seen (logbook.js). The page loads all of it only when somebody opens it. The world itself comes from the atlas.
import './reverie.js'          // the whole library first, so that its files find each other in the order that they are used to
import { el, icon, perform, calm, run, Editor } from './lab.js'
import { palettes } from './palettes.js'
import { random } from './core.js'
import { atlas, island } from './atlas.js'
import { Host, Wander, MapSheet, FONT, SIGN } from './wander.js'
import { TROUBLE } from './underwords.js'
import { KNOWN, Logbook, pageOf, signOf, markOf, shapeOf, thingOf, clockOf } from './logbook.js'
import { play } from './listen.js'
import { helpers, relieve } from './helpers.js'
import { letGo } from './held.js'
import { poured_ } from './cast.js'
import { awake } from './elsewhere.js'
import { planOn } from './plandraw.js'
import { DeskGraph } from './deskgraph.js'
import { DeskWhy } from './deskwhy.js'
import { DeskPlan } from './deskplan.js'
import { sheetOf } from './drawnmap.js'
import { floorCode, floorOf, readFloor } from './floorcode.js'
import { floorName } from './floornames.js'
import { Train } from './train.js'
import { Day } from './day.js'
import { INK, PAPER, stroke, through } from './inkpen.js'
import { dressed, WORN } from './ninelook.js'
import { SHIFT } from './shift.js'
import { asked, islandOf, markOf as textMark, withOption, withAll, withParam, programOf, PLANS } from './ownplan.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t
const kept = (name, usual) => { try { return JSON.parse(localStorage.getItem(name)) ?? usual } catch { return usual } }, keep = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)) } catch {} }
const USUAL = atlas.options, RANGES = atlas.ranges, NAMES = Object.keys(RANGES)
// Some lines of an island are called otherwise than the option that sets them.
const KEYS = { sea: 'water', pillared: 'pillars', shape: 'shape', from: 'from', exchanged: 'regions', moved: 'wonders', planted: 'trees', wind: 'wind', growth: 'growth', rhythm: 'rhythm', giants: 'giants', swarms: 'swarms', years: 'years', hour: 'hour' }
// What the options are called here. Whatever has no name of its own keeps the one that it has.
const HERE = { water: { title: 'Water', says: 'How high the water stands, compared with the usual height' }, wind: { title: 'Wind', says: 'How strongly it blows' }, years: { title: 'Years', says: 'How long nobody has lived here' }, hour: { title: 'Hour', says: 'When one arrives. After midnight one counts on: the hour of the ox is from 25 to 27' }, giants: { title: 'Large ones', says: 'How many of the large ones there are' }, swarms: { title: 'Small ones', says: 'How many of the small ones there are' }, rhythm: { title: 'Rhythm', says: 'How much thick and open places differ along the ways' } }
const GROUPS = { land: 'Ground, water, air', grows: 'What grows', lives: 'Who lives here', time: 'Time' }

// ---------------------------------------------------------------- a world as a program

// The same world as a program: only what is different from the usual one.
const shorten = v => typeof v === 'number' ? String(+v.toFixed(3)) : Array.isArray(v) ? `[${v.map(shorten).join(', ')}]` : typeof v === 'string' ? `'${v}'` : String(v)
export function written(given) {
  const rows = [`  seed: ${given.seed ?? USUAL.seed},`]; if (given.shape) rows.push(`  shape: '${given.shape}',`); if (given.from !== undefined && given.from !== null) rows.push(`  from: ${given.from},`); for (const n of NAMES) if (given[n] !== undefined && Math.abs(given[n] - USUAL[n]) > 1e-9) rows.push(`  ${n}: ${shorten(given[n])},`)
  for (const n of ['regions', 'wonders']) { const all = Object.entries(given[n] ?? {}); if (all.length) rows.push(`  ${n}: { ${all.map(([k, v]) => `${k}: ${shorten(v)}`).join(', ')} },`) }
  if (given.trees?.length) rows.push(`  trees: ${shorten(given.trees)},`)
  return `const world = night({\n${rows.join('\n')}\n})\n\nshow(...world.scene())`
}
const between = text => { const from = text.indexOf('night('); if (from < 0) return null; let deep = 0; for (let i = from + 5; i < text.length; i++) { if ('({['.includes(text[i])) deep++; else if (')}]'.includes(text[i]) && !--deep) return [from, i + 1] } return null }

// ---------------------------------------------------------------- names, and worlds to begin with

// Every night has a number, and a name that always belongs to it (nights.js).
export const nameOf = seed => `Night ${seed}`
// Programs that make a night otherwise: other districts, or a small page that is laid over it (ownplan.js).
const BEGIN = PLANS
// Where a slider stands: -1 is its lower end, 0 the usual value and 1 its upper end.
const stand = (name, k) => { const { min, max, step } = RANGES[name] ?? {}, u = USUAL[name]; if (min === undefined) return undefined; const v = k < 0 ? mix(u, min, -k) : mix(u, max, k); return +(Math.round(v / step) * step).toFixed(4) }
const STARTS = [
  ['As it is', 'As the number makes it.', {}, {}],
  ['A week of rain', 'The fields and the lane are one. Everything that likes water is there.', { water: .8, growth: .5, swarms: .5 }, {}],
  ['A dry year', 'One sees what lay below the fields.', { water: -1, growth: -.72, wind: .7, giants: -.5 }, {}],
  ['Long after', 'Nobody has come for a long time, and everything else has.', { years: 1, growth: .9, giants: 1, rhythm: -.4 }, {}],
  ['Lilies', 'Everything is open, and the air is full of paper wings.', { swarms: 1, growth: .4, wind: -.6 }, {}],
]
const startOf = ([, , moves, fixed]) => ({ ...Object.fromEntries(Object.entries(moves).map(([n, k]) => [n, stand(n, k)]).filter(([, v]) => v !== undefined)), ...Object.fromEntries(Object.entries(fixed).filter(([n]) => n in RANGES)) })

// ---------------------------------------------------------------- a small picture of a region

// #region vignette
// A small picture of a district: a line for the ground, on it one large thing as a black shape, and far away from it something that grows. Everything else is paper. It is always the same one in the same night.
// knows(w): has he met this large thing? If not, only what grows stands there.
const GROWS = { landing: 'reed', fen: 'fieldhair', forest: 'braidtree', terraces: 'persimmon', throat: 'ivy', hollow: 'lily', whorl: 'lidcap', yard: 'gourd', moor: 'lily', sands: 'bamboo' }
export function vignette(canvas, world, region, knows = () => true) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext('2d'), rng = random(`vignette ${world.seed ?? 7} ${region.key}`), floor = .80 * H, wonder = world.wonders.find(w => w.region === region.key && knows(w)), side = rng() < .5 ? .30 : .70, low = Array.from({ length: 6 }, (_, i) => [W * (i / 5 * 1.04 - .02), floor + rng(-.016, .016) * H]), at = x => { const i = clamp(x / W * 5, 0, 4.999), k = Math.floor(i); return mix(low[k][1], low[k + 1][1], i - k) }
  const stands = (d, x, high, flip) => { if (!d) return; const s = high / 48; g.save(); g.translate(x, at(x) + .012 * H); g.scale(flip ? -s : s, s); g.translate(-24, -47); g.fillStyle = INK; g.fill(new Path2D(d), 'evenodd'); g.restore() }
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); stroke(g, through(low, 9), .020 * H, { ends: [1, 1], rough: .3, rng }); if (wonder) stands(markOf(wonder), W * side, .66 * H, side > .5)
  const one = signOf(GROWS[region.key] ?? rng.pick(Object.values(GROWS))); for (const [x, high] of wonder ? [[1 - side - .05, .15], [1 - side + .04, .11]] : [[.34, .2], [.42, .26], [.66, .15]]) stands(one, W * (x + rng(-.02, .02)), high * H, rng() < .5); return canvas
}
// #endregion

// ---------------------------------------------------------------- the desk

// Something large that nobody has met yet: an empty ring.
const crossed = () => { const s = shapeOf('M24 11A13 13 0 1 0 24.01 11Z'); s.classList.add('x-crossed'); return s }, world_ = (world, key) => { const { title } = world.regions.find(r => r.key === key) ?? {}; return title ? title.replace(/^The /, 'the ') : 'the water' }
// Whoever has asked once to see everything is asked no more.
const ALL = { on: (() => { try { return localStorage.getItem('ninety-nine-all') === 'yes' } catch { return false } })(), set(on) { this.on = on; try { on ? localStorage.setItem('ninety-nine-all', 'yes') : localStorage.removeItem('ninety-nine-all') } catch {} } }
class Desk {
  constructor(view) {
    this.view = view; this.sheet = new MapSheet('The map of this night'); const push = (words, act, more = {}) => el('button', { type: 'button', class: 'x-push', onclick: act, ...more }, words)
    this.name = el('h1', {}); this.about = el('p', { class: 'x-lead' }); this.seed = el('input', { type: 'number', min: 1, max: 999999999, 'aria-label': 'The number of this night', onchange: () => this.change({ seed: Math.max(1, Math.round(+this.seed.value) || 1) }) })
    this.starts = el('div', { class: 'x-starts', role: 'group', 'aria-label': 'Other states of this night' }, ...STARTS.map((s, i) => { const c = el('canvas', { 'aria-hidden': 'true' }), b = el('button', { type: 'button', title: s[1], onclick: () => this.begin(i) }, c, el('span', {}, s[0])); b.face = c; return b }))
    this.rows = Object.fromEntries(NAMES.map(n => [n, this.slider(n)])); const groups = Object.entries(GROUPS).map(([g, title]) => { const list = NAMES.filter(n => RANGES[n].group === g); return list.length ? el('fieldset', {}, el('legend', {}, title), ...list.map(n => this.rows[n].el)) : null }).filter(Boolean)
    this.editor = new Editor('This night as a program. You can edit it.', (text, ms) => { clearTimeout(this.timer); this.timer = setTimeout(() => this.read(text), ms) }); this.fault = el('p', { class: 'problem', role: 'status', hidden: '' }); this.told = el('p', { class: 'x-told', role: 'status' })
    this.program = el('details', { class: 'x-fold' }, el('summary', {}, 'As a program'), el('p', {}, 'These lines make this night. A slider changes a number, and a number moves its slider. Numbers can be dragged.'), ...'plan' in USUAL ? [el('p', {}, 'Programs to begin with:'), el('div', { class: 'x-texts' }, ...BEGIN.map(q => el('button', { type: 'button', class: 'x-push', title: q.says, onclick: () => this.begins(q) }, q.title)))] : [], el('div', { class: 'desk small' }, el('pre', {}, this.editor.code), this.fault))
    this.paste = el('input', { type: 'text', class: 'field', placeholder: 'A code from somebody else', 'aria-label': 'A code from somebody else', spellcheck: 'false', oninput: () => { const given = readFloor(this.paste.value); this.told.textContent = !this.paste.value ? '' : given ? 'Here it is.' : 'This is no code of a night.'; if (given) this.change(given, true) } })
    this.go = el('button', { type: 'button', class: 'x-go', onclick: () => view.goIn() }, el('span', {}, 'Take the last train'), icon('M3 9h11M10 4l5 5-5 5')); this.stages = el('ol', { class: 'x-stages', hidden: '', 'aria-label': 'What is ready' }, ...['land', 'water', 'plants', 'animals'].map(n => el('li', { 'data-of': n }, `The ${n}`)))
    this.card = el('div', { class: 'x-region-card', hidden: '', role: 'region', 'aria-label': 'About this place' }); this.me = el('i', { class: 'x-start', 'aria-hidden': 'true' })
    // The same island in two drawings: as a map, and as lines that read each other. The second one is there as soon as an island knows its own lines (island.js).
    this.plan = 'shape' in USUAL ? new DeskPlan({ change: more => this.change(more), own: 'plan' in USUAL ? () => this.own() : null }) : null;
    this.graph = new DeskGraph({ ask: name => this.rows[KEYS[name]]?.el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }) }); const side = (key, words) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(key === 'map'), onclick: () => this.turn(key) }, words); this.tabs = { map: side('map', 'The map'), hangs: side('hangs', 'What hangs on what') }; this.sides = el('div', { class: 'x-sides', role: 'tablist', hidden: '' }, ...Object.values(this.tabs))
    this.el = el('div', { class: 'x-desk' },
      el('div', { class: 'x-left' }, el('div', { class: 'x-frame' }, this.sheet.el, this.graph.el, this.card, this.sides), this.under = el('p', { class: 'x-under' })),
      el('div', { class: 'x-right' }, el('div', { class: 'x-board' },
        el('header', {}, push('Back', () => view.leave(), { class: 'x-back' }), this.name, this.about, el('div', { class: 'x-seed' }, el('label', {}, 'Night ', this.seed), push('Any night', () => this.change({ seed: 1 + Math.floor(Math.random() * 9999), ...'shape' in USUAL && { shape: 'any', from: null } })))),
        this.starts, el('div', { class: 'x-groups' }, this.plan?.el ?? '', this.page = el('fieldset', { hidden: '' }), ...groups), this.program,
        el('details', { class: 'x-fold' }, el('summary', {}, 'Copy this night'), el('p', {}, 'A short code holds everything that you have changed. Whoever has it comes to the same night.'), el('div', { class: 'x-copy' }, this.code = el('code', {}), this.copies = push('Copy the code', () => this.copy())), this.paste, this.told)),
        el('footer', {}, this.trouble = el('div', { class: 'x-trouble', role: 'alert', hidden: '' }), this.stages, this.go)))
    this.shows(ALL.on); this.drags(); new ResizeObserver(() => { if (this.world && this.sheet.el.clientWidth && Math.abs(this.sheet.el.clientWidth - (this.wide ?? 0)) > 3) { this.wide = this.sheet.el.clientWidth; this.sheet.draw(this.world) } }).observe(this.sheet.el)
  }
  // A slider with its usual value marked below the line. A click on the mark goes back to it.
  slider(n, r = { ...RANGES[n], ...HERE[n], usual: USUAL[n] }, set = v => this.change({ [n]: v })) {
    const out = el('output', {}), at = v => 100 * (v - r.min) / (r.max - r.min), input = el('input', { type: 'range', min: r.min, max: r.max, step: r.step, 'aria-label': r.title, title: r.says, oninput: () => set(+input.value) }), mark = el('button', { type: 'button', class: 'x-usual', tabindex: '-1', title: 'As usual', 'aria-label': `${r.title} as usual`, style: `--at:${at(r.usual) / 100}`, onclick: () => set(r.usual) })
    const says = v => n === 'hour' ? clockOf(v) : `${+(+v).toFixed(2)}${r.unit ?? ''}`, state = { el: el('label', { class: 'x-row-of' }, el('span', {}, r.title), el('span', { class: 'x-track' }, input, mark), out), set(v) { input.value = v; out.textContent = says(v); input.style.setProperty('--fill', `${at(v)}%`); state.el.classList.toggle('moved', Math.abs(v - r.usual) > 1e-9) } }; return state
  }
  // The pages that somebody has laid over the island may have params. They get sliders as well, and these write into the program.
  laid(world) {
    const { own } = this.given, list = own ? programOf(own).over.flatMap(p => p.lines).filter(l => l.kind === 'param' && typeof l.how.min === 'number' && typeof l.how.max === 'number') : [], id = list.map(l => l.name).join()
    if (id !== this.laid_) { this.laid_ = id; this.params = new Map(list.map(({ name, how }) => [name, this.slider(name, { title: name, min: how.min, max: how.max, step: how.step ?? 'any', says: how.says ?? `A param of your page: .param('${name}', …)`, usual: world.get(name) }, v => this.begins({ text: withParam(this.given.own, name, v) }))])); this.page.replaceChildren(el('legend', {}, 'Your page'), ...[...this.params.values()].map(r => r.el)); this.page.hidden = !id }
    for (const { name } of list) this.params.get(name).set(world.get(name))
  }

  // The map, or what hangs on what.
  // Somebody has asked in the walk why something is as it is. Here are the lines behind these reasons, with the numbers of the sentences.
  behind(names) { this.turn('hangs'); this.graph.mark(names) }
  turn(key) { this.side = key; this.el.classList.toggle('x-hanging', key === 'hangs'); for (const k in this.tabs) this.tabs[k].setAttribute('aria-selected', String(k === key)); if (key === 'hangs' && this.world) this.graph.show(this.world); this.shut?.() }

  // ---------------------------------------------------------------- what is different

  get given() { return this.view.given }
  // Something has been changed: by a slider, by hand on the map, by the program, or by a code. all: nothing stays of what was there before.
  change(more, all = false, from = null) {
    const next = all ? { ...more } : { ...this.given, ...more }; if (!all && next.own) { if (('shape' in more || 'from' in more) && programOf(next.own).plan) delete next.own; else for (const n of ['seed', ...NAMES, 'shape', 'from']) if (n in more && more[n] !== undefined) next.own = withOption(next.own, n, more[n]) } for (const n of NAMES) if (next[n] !== undefined && Math.abs(next[n] - USUAL[n]) < 1e-9) delete next[n]; for (const n of ['shape', 'from']) if (next[n] === null || next[n] === undefined) delete next[n]; if (!next.shape) delete next.from
    // Trees belong to one island. And on land of another shape, nothing of what has been moved by hand is where it was.
    if (!all && ['seed', 'shape', 'from'].some(n => n in more && (next[n] ?? USUAL[n] ?? null) !== (this.given[n] ?? USUAL[n] ?? null))) { delete next.trees; if (next.shape !== this.given.shape || next.shape) { delete next.wonders; delete next.regions } } for (const n of ['regions', 'wonders', 'trees']) if (next[n] && !Object.keys(next[n]).length) delete next[n]
    const was = this.given, other = [...NAMES, 'shape', 'from', 'own', 'regions', 'wonders', 'trees'].filter(n => JSON.stringify(was[n] ?? USUAL[n] ?? null) !== JSON.stringify(next[n] ?? USUAL[n] ?? null)); this.view.given = next; this.view.broken = null; this.view.remember(); this.show(from); if (this.side === 'hangs') { this.graph.wave(other.map(n => Object.keys(KEYS).find(k => KEYS[k] === n) ?? n)) }
  }
  // A starting point keeps the island, with its number, its shape and its program, and sets everything else. Only the first one leads back to ours.
  begin(i) { this.change(this.start(i), true) }
  start(i) {
    const { seed = USUAL.seed, shape, from, own } = this.given; if (!i) return { seed, ...shape && { shape }, ...from !== undefined && { from } }; const set = startOf(STARTS[i])
    return { seed, ...shape && { shape }, ...from !== undefined && { from }, ...own && { own: withAll(own, set, Object.fromEntries(NAMES.map(n => [n, USUAL[n]]))) }, ...set }
  }
  // Show the world as it is now: the map at once and coarse, and a moment later as fine as it can be.
  show(from = null) {
    const g = this.given, seed = g.seed ?? USUAL.seed; this.name.replaceChildren(el('small', {}, nameOf(seed)), floorName(seed)); this.seed.value = seed; for (const n of NAMES) this.rows[n].set(g[n] ?? USUAL[n]); if (from !== 'program') this.write(); this.code.textContent = g.own ? 'This night has a program of its own, and no code can hold it. Send the program.' : floorCode(g); this.copies.textContent = g.own ? 'Copy the program' : 'Copy the code'
    this.fine(); const mine = JSON.stringify(this.pure(g)), ours = !g.own && mine === '{}'; this.starts.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String((i || !g.shape && !g.own) && mine === JSON.stringify(this.pure(startOf(STARTS[i])))))); this.starts.firstChild.lastChild.textContent = ours ? STARTS[0][0] : 'As it was'; this.about.textContent = STARTS.find((s, i) => i && mine === JSON.stringify(this.pure(startOf(s))))?.[1] ?? 'The valley as it lies tonight. Change what you like, and then take the train.'
    this.go.firstChild.textContent = this.view.walk && !this.view.stale ? 'Go on' : 'Take the last train'; cancelAnimationFrame(this.soon); this.soon = requestAnimationFrame(() => { this.draw(true); clearTimeout(this.later); this.later = setTimeout(() => this.draw(false), 260) })
  }
  pure({ seed, trees, shape, from, own, ...rest }) { void trees; void shape; void from; void own; return Object.fromEntries(Object.entries(rest).filter(([n, v]) => v !== USUAL[n]).sort(([a], [b]) => a < b ? -1 : 1)) }
  // If the island cannot be drawn, it cannot be made either, and the desk says so.
  draw(quick) { try { this.drawn(quick) } catch (e) { console.error(e); this.view.broken = JSON.stringify(this.given); this.fails(e) } }
  drawn(quick) {
    let world; const key = JSON.stringify(this.given); try { world = this.world?.made === key ? this.world : this.view.ready?.key === key ? this.view.ready.world : Object.assign(islandOf(this.given), { made: key }) } catch (e) { if (!this.given.own) throw e; const { own, ...rest } = this.given; void own; this.view.given = rest; this.drawn(quick); this.fails(e, true); return } this.world = world; this.sides.hidden = !world.lines?.graph; this.plan?.show({ ...this.given, own: this.given.own && programOf(this.given.own).plan ? this.given.own : null }, world); this.laid(world); const says = world.chart?.plan?.says; if (says) this.about.textContent = says; if (this.side === 'hangs') { this.graph.show(world); if (!quick) this.view.ahead(); return } if (!this.sheet.el.clientWidth) return; const t0 = performance.now(); this.sheet.draw(world, { quick }); this.took = performance.now() - t0; this.signs(); this.steps(); this.why?.draw(); if (this.open_ && !this.why?.box) this.region(this.open_, true); if (!quick) { this.view.ahead(); this.faces() }
  }
  // As long as the walk through this island waits, its map shows where one has been.
  steps() { const { walk, stale } = this.view, waits = walk && !stale; this.sheet.trail(waits ? walk.been.steps : [], waits ? { at: [walk.at.x, walk.at.z], turn: walk.at.turn } : null, waits ? walk.been : null) }
  // The small maps on the buttons of the starting points show what each of them would make of this island. Nothing has to be worked out for that, because its land stays the same: only the sea, the growth and the light are others. The first one shows ours, as a picture.
  faces() {
    const { world } = this, { seed, shape, from, own } = this.given, key = JSON.stringify([seed, shape, from, own, this.given.regions, this.given.wonders]); if (key === this.faced) return; this.faced = key
    ;[...this.starts.children].forEach((b, i) => {
      const c = b.face
      setTimeout(() => { if (this.faced !== key) return; const set = startOf(STARTS[i]), other = Object.create(world, { options: { value: { ...world.options, ...Object.fromEntries(NAMES.map(n => [n, set[n] ?? USUAL[n]])) } }, now: { value: { hour: set.hour ?? USUAL.hour } } }); c.width = c.height = 150; try { planOn(c, other, { quick: true, frame: false }) } catch (e) { console.warn(e.message) } }, 90 * (i + 1))
    })
  }
  // Something has gone wrong, or nothing comes any more. One sentence says so, and nobody has to wait: there is always a way back to our island. e: what went wrong, or null if it only takes very long. left: the island stands there without its program.
  fails(e, left = false) {
    const own = !!this.given.own || left; this.trouble.replaceChildren(el('p', {}, el('b', {}, e ? 'This night does not work out. ' : 'This night takes much longer than usual. '), e ? own ? `Something in its program goes wrong: ${e.message.replace(/[.]?$/, '.')}${left ? ' The map shows it without the program.' : ''}` : 'Something went wrong while it was made, and it is not your fault.' : 'Perhaps something has gone wrong, and you need not wait for it.'), ...left ? [] : [el('button', { type: 'button', class: 'x-push', onclick: () => { this.view.giveUp(); this.begin(0) } }, 'Back to the usual night')]); this.trouble.hidden = false; this.el.classList.toggle('x-lost', !!e && !left); if (e) this.trouble.title = e.message; this.trouble.scrollIntoView?.({ block: 'nearest' })
  }
  fine() { this.trouble.hidden = true; this.trouble.removeAttribute('title'); this.el.classList.remove('x-lost') }
  write() { const { own } = this.given; if (own) { if (this.editor.text !== own) this.editor.write(own); this.edited = true; this.fault.hidden = true; return } const now = written(this.given), old = this.editor.text; if (old && this.edited) { const a = between(old), b = between(now); if (a && b) { this.editor.write(old.slice(0, a[0]) + now.slice(...b) + old.slice(a[1])); this.fault.hidden = true; return } } this.editor.write(now); this.edited = false; this.fault.hidden = true }
  // The program was changed by hand. It runs, and whatever it gives to atlas() or island() moves the sliders. If it brings a plan of its own, its text is the island (ownplan.js).
  read(text) {
    let got = null; try { got = asked(text) } catch (e) { this.fault.hidden = false; this.fault.replaceChildren(el('b', {}, `${e.line > 0 ? `Line ${e.line}: ` : ''}${e.message}`), ...e.hint ? [el('br'), e.hint] : []); return }
    if (!got) { this.fault.hidden = false; this.fault.textContent = `The program has to call night({ … }).`; return } this.fault.hidden = true; this.edited = true; this.change({ ...got.given, ...(got.plan || got.over.length) && { own: text } }, true, 'program')
  }
  begins({ text }) { this.editor.write(text); this.read(text) }
  // The field for a plan of one's own is that of the program. Whoever has none yet gets one to begin with.
  own() { this.program.open = true; this.program.setAttribute('open', ''); if (!this.given.own) this.begins(BEGIN[0]); this.program.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }) }
  async copy() { const text = this.given.own ?? floorCode(this.given); let done = true; try { await navigator.clipboard.writeText(text) } catch { const t = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' }); this.el.append(t); t.select(); try { done = document.execCommand('copy') } catch { done = false } t.remove() } this.say(done ? 'Copied.' : 'The browser does not allow it. Select the code by hand.') }
  say(text) { this.told.textContent = text }

  // ---------------------------------------------------------------- on the map

  // Does he know this large thing? The plan at the door keeps the others to itself: an empty ring stands for each of them. Whoever wants to build may see everything, and a program of one's own has no secrets.
  knows(w) { return ALL.on || !!this.given.own || this.view.book.has('wonders', w.key) }
  shows(on) {
    ALL.set(on); this.under.replaceChildren(on ? 'Carry something large elsewhere, drag the name of a place onto another one, or click it. ' : 'An empty ring is something large that you have not met yet. ', el('button', { type: 'button', class: 'x-link', onclick: () => this.shows(!ALL.on) }, on ? 'Hide what I have not met' : 'Show everything'))
    if (this.world && this.sheet.el.clientWidth) { const { open_ } = this; this.shut(); this.signs(); if (open_) this.region(open_, true) }
  }
  signs() {
    const { world, sheet } = this, names = new Map([...sheet.marks.querySelectorAll('.x-region')].map(b => [b.dataset.key, b])), stones = new Map([...sheet.marks.querySelectorAll('.x-sign')].map(b => [b.dataset.key, b])), focus = document.activeElement
    const spots = sheet.spread(world.regions, world.wonders, FONT(), SIGN())
    for (const r of world.regions) { let b = names.get(r.key); if (!b) { b = el('button', { type: 'button', class: 'x-region', 'data-key': r.key }, el('i', {}, String(world.regions.indexOf(r) + 1).padStart(2, '0')), r.title); sheet.marks.append(b) } names.delete(r.key); if (this.held?.b !== b) sheet.set(b, spots.get(r.key)); b.setAttribute('aria-label', `${r.title}: what it is, and who lives there`) } names.forEach(b => b.remove())
    for (const w of world.wonders) { const met = this.knows(w); let b = stones.get(w.key); if (b && b.classList.contains('x-unseen') === met) b = null; if (!b) { b = el('button', { type: 'button', class: met ? 'x-sign' : 'x-sign x-unseen', 'data-key': w.key }, met ? shapeOf(markOf(w)) : crossed(), el('span', {}, met ? w.title : 'Not met yet')); sheet.marks.append(b) } else stones.delete(w.key); if (this.held?.b !== b) sheet.put(b, w.at); b.setAttribute('aria-label', `${met ? w.title : 'Something large that you have not met yet'}. Arrow keys carry it, and Delete takes it away`) } stones.forEach(b => b.remove())
    if (!this.me.isConnected) sheet.marks.append(this.me); const { walk, spot, stale } = this.view, q = walk?.at ?? spot, stays = !!q && (walk && !stale || !!world.region(q.x, q.z)); sheet.put(this.me, stays ? [q.x, q.z] : world.start.at); this.me.classList.toggle('here', stays);          // whoever stood where there is sea now begins at the shore again
    if (focus?.isConnected === false) focus.focus?.()
  }
  // Can a wonder stand there? On land, and not in the middle of another one.
  allows(key, [x, z]) { const { world } = this; return world.region(x, z) !== null && !world.wonders.some(w => w.key !== key && Math.hypot(w.at[0] - x, w.at[1] - z) < world.reach * .09) }
  // Two regions exchange their places. regions: { moor: 'sands' } means that the moor lies where the sands usually lie, so whoever has been moved before keeps the place that he has now.
  swap(a, b) { if (a === b) return; const at = k => this.given.regions?.[k] ?? k, next = { ...this.given.regions, [a]: at(b), [b]: at(a) }; this.change({ regions: Object.fromEntries(Object.entries(next).filter(([k, v]) => k !== v)) }) }
  drags() {
    const box = this.sheet.marks, over = e => document.elementsFromPoint(e.clientX, e.clientY).find(n => n.matches?.('.x-region') && n !== this.held?.b)
    box.addEventListener('pointerdown', e => { const b = e.target.closest('.x-region, .x-sign'); if (!b || e.button) return; this.held = { b, x: e.clientX, y: e.clientY, far: 0, sign: b.classList.contains('x-sign') }; b.setPointerCapture(e.pointerId) })
    box.addEventListener('pointermove', e => {
      const h = this.held; if (!h) return; h.far = Math.max(h.far, Math.hypot(e.clientX - h.x, e.clientY - h.y)); if (h.far < 5) return; e.preventDefault(); h.b.classList.add('held'); const at = this.sheet.place(e); h.at = at; this.sheet.put(h.b, at); box.querySelectorAll('.goal').forEach(n => n.classList.remove('goal'))
      if (h.sign) { const fits = this.allows(h.b.dataset.key, at); h.b.classList.toggle('no', !fits) } else over(e)?.classList.add('goal')
    })
    const drop = e => {
      const h = this.held; if (!h) return; this.held = null; h.b.classList.remove('held', 'no'); box.querySelectorAll('.goal').forEach(n => n.classList.remove('goal')); const { key } = h.b.dataset
      if (h.far < 5) { if (e.type === 'pointerup') h.sign ? this.wonder(key) : this.region(key) } else if (h.sign && e.type === 'pointerup' && this.allows(key, h.at)) this.carry(key, h.at); else if (!h.sign && e.type === 'pointerup') { const goal = over(e); this.signs(); if (goal) this.swap(key, goal.dataset.key) } else this.signs(); h.b.dataset.moved = h.far < 5 ? '' : '1'
    }
    box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop)
    box.addEventListener('click', e => { const b = e.target.closest('.x-region, .x-sign'); if (!b) { const free = this.card.hidden && this.world.why; this.shut(); if (free) this.spot(this.sheet.place(e)); return } if (e.detail === 0) b.classList.contains('x-sign') ? this.wonder(b.dataset.key) : this.region(b.dataset.key) })
    box.addEventListener('keydown', e => { const b = e.target.closest('.x-sign'); if (!b) return; const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], w = this.world.wonders.find(q => q.key === b.dataset.key), s = this.world.reach / 36; if (by && w) { e.preventDefault(); const [x, z] = sheetOf(this.world).stands(by), at = [w.at[0] + x * s, w.at[1] + z * s]; if (this.allows(w.key, at)) this.carry(w.key, at) } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.take(b.dataset.key) } })
    this.el.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('[contenteditable]')) { e.stopPropagation(); if (!this.card.hidden) this.shut(); else if (this.view.walk) this.view.goIn(); else this.view.leave() } })
  }
  carry(key, at) { this.change({ wonders: { ...this.given.wonders, [key]: at.map(v => Math.round(v * 2) / 2) } }) }
  take(key) { this.change({ wonders: { ...this.given.wonders, [key]: false } }); this.shut() }
  shut() { this.card.hidden = true; this.open_ = null; this.hush?.(); this.why?.stop(); this.sheet.marks.querySelectorAll('[aria-current]').forEach(b => b.removeAttribute('aria-current')) }
  // The card about something lies on the other side of the map.
  aside(at) { this.card.classList.toggle('x-there', this.sheet.at(at)[0] < .5) }
  mark(key) { this.sheet.marks.querySelectorAll('button').forEach(b => b.dataset.key === key ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')) }

  // What a region is: a small picture, a sentence, who lives there, and what one hears.
  region(key, quiet = false) {
    const { world } = this, r = world.regions.find(q => q.key === key); if (!r) return; this.why?.stop(); this.open_ = key; this.mark(key); this.aside(r.at); const c = el('canvas', { width: 620, height: 300, role: 'img', 'aria-label': `A small picture of ${r.title}` }); vignette(c, world, r, w => this.knows(w))
    // A region of one's own has no list of what grows there. As soon as it has grown, one sees it.
    const own = !r.grows.length && world.lines?.values.has('plants') ? world.grown.layers.filter(l => l.of === key).map(l => thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }).name) : [], list = !KNOWN.kinds ? [] : [...new Set([...r.lives, ...r.grows, ...own])].filter(n => pageOf(n) && signOf(n)), met = list.filter(n => ALL.on || own.length || this.view.book.saw(n)).slice(0, 9), more = list.length > met.length && !ALL.on ? list.length - met.length : 0, others = world.regions.filter(q => q.key !== key), pick = el('select', { 'aria-label': `Let ${r.title} change places`, onchange: () => { if (pick.value) this.swap(key, pick.value) } }, el('option', { value: '' }, 'Change places with …'), ...others.map(q => el('option', { value: q.key }, q.title)))
    this.card.replaceChildren(el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Close', onclick: () => this.shut() }, icon('M4 4l10 10M14 4L4 14')), c, el('h2', {}, r.title), el('p', {}, r.says), el('ul', { class: 'x-who' }, ...met.map(n => el('li', { title: pageOf(n).title }, shapeOf(signOf(n)), el('span', {}, pageOf(n).title))), more ? el('li', { class: 'x-unseen' }, crossed(), el('span', {}, met.length ? `${more} more that you have not met` : `${more} that you have not met yet`)) : ''), el('div', { class: 'x-acts' }, el('button', { type: 'button', class: 'x-push', onclick: () => this.hear(r) }, 'Hear it'), this.asks({ kind: 'region', key, name: r.title, at: [r.at[0], 0, r.at[1]] }), ...world.chart ? [] : [pick])); this.card.hidden = false; if (!quiet) this.hear(r)
  }
  wonder(key) {
    const w = this.world.wonders.find(q => q.key === key); if (!w) return; this.why?.stop(); this.open_ = null; this.hush?.(); this.mark(key); this.aside(w.at); if (!this.knows(w)) { this.card.replaceChildren(el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Close', onclick: () => this.shut() }, icon('M4 4l10 10M14 4L4 14')), el('div', { class: 'x-shade x-unseen' }, crossed()), el('h2', {}, 'Not met yet'), el('p', {}, `Something large stands here${w.region ? `, in ${world_(this.world, w.region)}` : ''}. You find out what it is when you stand before it.`), el('div', { class: 'x-acts' }, el('button', { type: 'button', class: 'x-push', onclick: () => { this.shows(true); this.wonder(key) } }, 'Show everything'))); this.card.hidden = false; return } const found = this.view.book.wonders[key], face = found?.picture ? el('img', { src: found.picture, alt: '' }) : el('div', { class: 'x-shade' }, shapeOf(markOf(w), {}, true))
    this.card.replaceChildren(el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Close', onclick: () => this.shut() }, icon('M4 4l10 10M14 4L4 14')), face, el('h2', {}, w.title), el('p', {}, w.says), el('div', { class: 'x-acts' }, el('button', { type: 'button', class: 'x-push', onclick: () => this.take(key) }, 'Take it away'), this.asks({ kind: 'wonder', key, name: w.title, says: w.says, at: [w.at[0], 0, w.at[1]], wonder: w }), ...this.given.wonders?.[key] ? [el('button', { type: 'button', class: 'x-push', onclick: () => { const { [key]: _, ...rest } = this.given.wonders; this.change({ wonders: rest }) } }, 'Put it back')] : [])); this.card.hidden = false
  }
  // "Why is it here?" The chain of reasons takes the place of the button.
  asks(q) { if (!this.world.why) return ''; const b = el('button', { type: 'button', class: 'x-push', onclick: () => { this.hush?.(); const box = (this.why ??= new DeskWhy(this)).ask(q); this.card.querySelectorAll('canvas, .x-shade, img, .x-who').forEach(n => n.remove()); b.closest('.x-acts').replaceWith(box) } }, 'Why is it here?'); return b }
  // Any point of the map can be asked, too.
  spot(at) {
    const { world } = this, r = world.regions.find(q => q.key === world.region(...at)), box = (this.why ??= new DeskWhy(this)).ask({ kind: r ? 'land' : 'water', key: 'land', name: r ? 'The ground' : 'The water', says: '', at: [at[0], 0, at[1]] }); this.open_ = null; this.mark(null); this.aside(at)
    this.card.replaceChildren(el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Close', onclick: () => this.shut() }, icon('M4 4l10 10M14 4L4 14')), el('h2', {}, r ? r.title : 'The water'), box); this.card.hidden = false
  }
  // Some seconds of what one hears there. Only after a click, and softly.
  hear(r) { this.hush?.(); let list = []; try { list = (r.voices?.() ?? []).map((s, i) => play(s, { loud: [.5, .3, .35][i] ?? .3 })) } catch (e) { console.error(e) } const off = setTimeout(() => this.hush?.(), 9000); this.hush = () => { clearTimeout(off); list.forEach(p => p.stop()); this.hush = null } }

  // ---------------------------------------------------------------- while a world is made

  making(on) { this.el.classList.toggle('x-making', on); this.stages.hidden = !on; this.go.disabled = on; if (on) this.stages.querySelectorAll('li').forEach(l => l.classList.remove('done')) }
  tell(name) { this.stages.querySelector(`[data-of=${name}]`)?.classList.add('done') }
}

// ---------------------------------------------------------------- the view

class Explore {
  constructor() {
    if (!document.getElementById('x-look')) document.head.append(Object.assign(el('style', { id: 'x-look' }), { textContent: dressed(LOOK) + WORN }))
    this.given = {}; this.hooks = {}; this.book = new Logbook(); this.el = el('div', { class: 'explore', role: 'region', 'aria-label': 'A night' }); this.el.view = this; this.desk = new Desk(this); this.shelf = el('div', { class: 'x-shelf', 'aria-hidden': 'true' }); this.el.append(this.desk.el, this.shelf)
  }
  // From the title page: straight down to a floor, or to its plan. Whoever comes back to the same floor goes on where he was.
  begin(given) { if (JSON.stringify(given) !== JSON.stringify(this.given)) { this.given = given; this.stale = true; this.spot = null } if (!this.on) { this.on = true; this.el.classList.remove('at-desk'); document.body.append(this.el); document.documentElement.classList.add('in-explore'); this.workers(true) } }
  // While somebody still looks at the title, his floor is begun already, in small steps, and mostly by the helpers. Whoever turns the number begins another one a moment later.
  soon(given, ms = 400) {
    clearTimeout(this.idle); if (this.on || this.making) return; awake('island'); if (JSON.stringify(given) !== JSON.stringify(this.given)) { this.given = given; this.stale = true; this.spot = null; this.ready = null }
    this.idle = setTimeout(() => { if (!this.on && !this.making && !this.walk) try { this.prepare() } catch (e) { console.warn(e.message) } }, ms)
  }
  // Whoever asks for another floor while the lift is still going down gets it afterwards.
  async enter(given) { if (this.making) { this.next = given; this.lift?.yields?.('back'); return } this.next = null; this.begin(given); return this.goIn() }
  drawing(given) { this.begin(given); perform(() => {}); this.toDesk(); this.remember() }
  // Back to the title page. The walk stays as it is, for a while.
  leave() { this.on = false; this.walk?.rest(); this.workers(false); clearTimeout(this.idle); this.desk.hush?.(); this.walk?.actor.who.ear.stop(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.el.remove(); document.documentElement.classList.remove('in-explore', 'in-theater'); this.release(); this.ready = null; this.nothing(); this.hooks.leave?.() }
  // While somebody is still at the desk, the island is made ready behind it, in pieces of some milliseconds: land, water, and everything that grows. Whoever changes something begins a new one, and the old one is simply not gone on with.
  ahead() { clearTimeout(this.idle); if (!this.making && !(this.walk && !this.stale) && this.on && this.at === 'desk' && this.broken !== JSON.stringify(this.given)) this.idle = setTimeout(() => this.prepare(), helpers.many > 1 && !helpers.broken ? 300 : 1400) }          // with helpers, the desk does not feel it
  prepare(tell = null) {
    const key = JSON.stringify(this.given); if (this.ready?.key !== key) {
      const world = this.desk.world?.made === key ? this.desk.world : Object.assign(islandOf(this.given), { made: key }), token = this.ready = { key, world, told: [], tell: null, hurry: false, seen: -1, still: 0 }; token.gone = new Promise((_, no) => { token.giveUp = no }); token.gone.catch(() => {})
      token.steps = 0; const pause = () => new Promise(done => { token.steps++; if (this.ready === token) setTimeout(done, token.hurry ? 0 : 14) }); token.done = world.prepare(n => { token.told.push(n); performance.mark?.(`ride ${n}`); token.tell?.(n) }, pause, () => this.ready === token).then(async w => { await pause(); token.over = true; return w })
      token.done.catch(e => { token.over = true; if (this.ready !== token || this.making) return; if (!e.quiet) console.error(e); this.ready = null; this.broken = key; this.desk.fails(e) }); this.watch(token)
    }
    const { ready } = this; if (tell) { ready.hurry = true; ready.tell = tell; ready.told.forEach(tell); this.watch(ready) } return ready
  }
  // Does it go on? Every line that is finished says so, and every small step on the way there. If none comes for a long time, the desk says that, so that nobody waits for ever. Only the time counts in which somebody looks at the page.
  patience = 120
  watch(token) {
    clearTimeout(token.eye); token.eye = setTimeout(() => {
      if (this.ready !== token || token.over || !this.on) return; const n = token.told.length + (token.world.lines?.log?.length ?? 0) + token.steps; if (n !== token.seen) { Object.assign(token, { seen: n, still: 0 }); if (token.slow) { token.slow = false; this.desk.fine() } } else if (!document.hidden && (token.still += 2) >= this.patience && !token.slow) { token.slow = true; if (this.at === 'desk') this.desk.fails(null); else token.giveUp(new Error('it takes too long')) } this.watch(token)
    }, 2000)
  }
  // The first picture has to come, and then all that stands near it. If nothing comes for two minutes in which somebody looks at the page, it never will.
  comes(what) { let clock, left = this.patience; return Promise.race([what, new Promise((_, no) => { clock = setInterval(() => { if (!document.hidden && --left < 0) no(new Error('there is no picture')) }, 1000) })]).finally(() => clearInterval(clock)) }
  // Somebody does something else for a while.
  quiet() { clearTimeout(this.idle); if (!this.on && !this.making) this.giveUp() }
  // Nobody waits any more for the island that is being made.
  giveUp() { this.ready?.giveUp?.(Object.assign(new Error('somebody has gone back'), { quiet: true })); this.ready = null }
  remember() { void keep; if (this.walk && !this.making) this.stale = JSON.stringify(this.given) !== this.made; clearTimeout(this.naming); this.naming = setTimeout(() => { if (this.on) this.name() }, 400) }
  // At the desk, helpers have the island's program ready, and one may think for a minute before one moves the next slider. In the walk nobody makes an island. Then they go, and the page lets go of the islands from before. In Firefox that is 200 megabytes. The casts of all plants stay, because whoever changes something wants most of them again.
  workers(desk) { helpers.rest = desk ? 60 : 20; if (desk) awake('island'); else { relieve('island'); letGo(poured_); this.walk?.world.lines?.tidy() } }
  toDesk() { this.at = 'desk'; this.workers(true); this.desk.graph.marks = null; this.walk?.rest(); this.el.classList.add('at-desk'); this.el.classList.remove('at-walk'); this.desk.show(); this.desk.go.focus({ preventScroll: true }) }
  // Go in. A walk that waits goes on where it was. If something has been changed, the world is made again, and one stands at the same place.
  async goIn() {
    if (this.making) return; if (this.walk && !this.stale) { perform(() => {}); this.el.classList.remove('at-desk'); this.el.classList.add('at-walk'); this.at = 'walk'; this.walk.wake(); this.workers(false); return }
    this.making = true; const { desk } = this, mapped = this.el.classList.contains('at-desk'); this.release(); const at = this.spot; let to = null; desk.shut(); perform(() => {})
    // Whoever comes from the title or from the map takes the last train. It stands over everything until the night is there.
    const lift = this.lift = new (this.stays ? Day : Train)(this.el, this.given.seed ?? USUAL.seed), tell = name => lift.tell(name); this.at = 'walk'; this.el.classList.remove('at-desk'); this.el.classList.add('at-walk')
    let host = null; const key = JSON.stringify(this.given); try {
      host = new Host(); const { world, done, gone } = this.prepare(tell); this.made = key; this.shelf.append(host.view); await Promise.race([done, gone]); await host.make(world, tell); this.ready = null; const mark = n => performance.mark?.(`ride ${n}`); mark('made')
      if (!this.on) { lift.leave(); host.dispose(); return } const walk = this.walk = new Wander(host, this); if (at && world.region(at.x, at.z)) { Object.assign(walk.at, { x: at.x, z: at.z, turn: at.turn, y: walk.floor(at.x, at.z, at.y - walk.wish.high) + walk.wish.high }); if (at.given === this.made) world.now.hour = at.hour } else if (this.given.hour === undefined) world.now.hour = SHIFT.from; this.stale = false; if (this.stays && world.now.train) Object.assign(world.now.train, { here: false, away: 0 }); if (this.el.classList.contains('x-first')) this.el.classList.remove('x-first')
      mark('walker'); walk.first.then(() => mark('first picture')); await this.comes(Promise.race([walk.first.then(() => walk.settled()), walk.trouble])); mark('settled'); const { ear } = walk.actor.who, hears = () => { if (!ear.on && !this.hushed) try { ear.start() } catch (e) { console.warn(e.message) } }; if (!this.hushed) await ear.soon(); mark('sounds'); lift.opened = hears; lift.face = walk.canvas; await lift.arrive(); mark('arrived'); hears(); walk.hold(); walk.welcome(); this.workers(false); walk.trouble.catch(() => { if (this.walk === walk && this.on && this.at === 'walk') walk.leave(TROUBLE.breaks) })
    } catch (e) {
      // The train stops where there is no station, says so, and waits for what one wants to do. Whoever has changed something at the map gets back to it.
      if (!e.quiet) console.error(e); try { host?.dispose() } catch {} if (this.walk) this.release(); this.ready = null; this.broken = key; const none = /webgl|context/i.test(e.message); if (!e.quiet && this.on) to = await lift.stuck(none ? TROUBLE.webgl : this.stays ? TROUBLE.stays : TROUBLE.stops, [...none ? [] : [[TROUBLE.next((this.given.seed ?? USUAL.seed) % 99 + 1), 'next']], [mapped ? TROUBLE.desk : TROUBLE.home, 'back']])
      lift.leave(); if (this.on && to !== 'next' && !this.next) if (mapped || e.quiet) { this.toDesk(); if (!e.quiet) setTimeout(() => { if (this.on && !this.making) desk.fails(e) }) } else this.leave()
    } finally { this.making = false; this.lift = null }
    const other = this.next ?? (to === 'next' ? floorOf((this.given.seed ?? USUAL.seed) % 99 + 1) : null); if (other && this.on) { const done = this.enter(other); this.remember(); return done }
  }
  // Another night. Whoever stays does not take the train: a day goes by.
  further() { if (this.making) return; this.given = floorOf((this.given.seed ?? USUAL.seed) + 1); this.stale = true; this.release(); this.spot = null; this.remember(); this.stays = true; return this.goIn().finally(() => { this.stays = false }) }
  get code() { return floorCode(this.given) }
  // Let a world go, with everything that it holds in the memory and on the graphics card. Only where one stood is kept, so that one comes back to the same place.
  release() { const { walk } = this; if (!walk) return; this.spot = { ...walk.at, hour: walk.hour, given: this.made }; walk.end(); walk.actor.who.dispose(); this.walk = null; this.stale = true }
  // Not even the answers that the next island would take over from this one.
  nothing() { this.desk.world = null; island.forget(); letGo() }
  // Which island is it? The same one at another hour, or with other trees that somebody has planted, is still the same.
  get place() { const { hour, trees, own, ...rest } = this.given; void hour; void trees; return floorCode(rest) + (own ? `~own-${textMark(own)}` : '') }
  // The code of this world in the address, so that it can be sent to somebody.
  name() { this.hooks.changed?.(this.given) }
}
let view = null
// The page of Ninety-Nine. hooks: leave() goes back to the title, changed(given) hears of another floor.
export const floorView = (hooks = {}) => { view ??= new Explore(); view.hooks = hooks; return view }
// Somebody has come near the door. Helpers load the island, too, so that they can begin at once.
export const soon = () => awake('island')

// ---------------------------------------------------------------- how it looks

const LOOK = `
html.in-explore{overflow:hidden}.explore{position:fixed;inset:0;z-index:58;background:var(--bg);color:var(--ink);font:17px/1.5 Literata,Georgia,serif}.explore [hidden]{display:none!important}
.x-shelf{position:absolute;left:0;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden}.explore .theater{z-index:1;background:#171233}.explore:not(.at-desk) .x-desk{display:none}
.x-desk{position:absolute;inset:0;z-index:2;display:grid;grid-template-columns:auto minmax(380px,1fr);background:var(--bg)}
.x-left{padding:clamp(14px,2.4vh,26px) 0 clamp(10px,1.6vh,18px) clamp(14px,2vw,30px);display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px;align-content:center}.x-frame{position:relative;align-self:center;width:min(calc(100vh - 92px),62vw);aspect-ratio:1;border:3px solid var(--rule);background:#fbf2dc;overflow:hidden}
.x-hangs{position:absolute;inset:0;display:none;background:#fbf2dc;color:#1d1838;grid-template-rows:minmax(0,1fr) auto}.x-hanging .x-hangs{display:grid}.x-hanging .x-map{visibility:hidden}.x-hangs canvas{width:100%;height:100%;display:block}.x-hangs-says{margin:0;padding:8px 16px 12px;border-top:3px solid #1d1838;background:#fffdf4;font:500 15.500px/1.4 Literata,serif;min-height:4.6em}.x-sides{position:absolute;left:-3px;top:-3px;display:flex;z-index:7}.x-sides button{border:3px solid #1d1838;margin-right:-3px;background:#fffdf4;color:#1d1838;font:700 14px/1.2 Syne,sans-serif;padding:7px 13px;cursor:pointer}.x-sides [aria-selected=true]{background:#1d1838;color:#fffdf4}.x-hangs canvas{padding-top:38px;box-sizing:border-box}
.x-map{position:relative;width:100%;height:100%}.x-map>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.x-marks{position:absolute;inset:0;touch-action:pan-y}.x-marks button{touch-action:none}.x-ink{pointer-events:none}.x-under{margin:0;font-size:15.5px;color:var(--soft)}
.x-region{position:absolute;transform:translate(-50%,-50%);border:0;background:none;padding:4px 7px;font:800 clamp(12px,1.05vw,16px)/1.1 Syne,sans-serif;color:#1d1838;white-space:nowrap;cursor:grab;text-shadow:0 0 3px #fbf2dc,0 0 3px #fbf2dc,0 0 6px #fbf2dc,1px 1px 0 #fbf2dc,-1px -1px 0 #fbf2dc}button.x-region:hover,.x-region[aria-current],.x-region.goal{color:#d23a22}.x-region.goal{outline:2px dashed #d23a22;outline-offset:2px}.x-region.held{cursor:grabbing;z-index:4;background:#fffdf4;border:2px solid #1d1838}span.x-region{cursor:default;pointer-events:none}
.x-sign{position:absolute;width:clamp(30px,3.1vw,44px);height:clamp(30px,3.1vw,44px);transform:translate(-50%,-78%);border:0;background:none;padding:0;cursor:grab;z-index:2}.x-sign svg{width:100%;height:100%;display:block;overflow:visible}.x-sign path{fill:#1d1838;stroke:#fff6df;stroke-width:5;paint-order:stroke;stroke-linejoin:round;transition:fill .15s}.x-sign span{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);background:#fffdf4;color:#1d1838;border:2px solid #1d1838;padding:2px 8px;font:700 13px/1.35 Syne,sans-serif;white-space:nowrap;opacity:0;pointer-events:none}.x-sign:hover,.x-sign:focus-visible,.x-sign.held{z-index:5}.x-sign:hover path,.x-sign:focus-visible path,.x-sign[aria-current] path{fill:#d23a22}.x-sign:hover span,.x-sign:focus-visible span,.x-sign.held span{opacity:1}.x-sign.held{cursor:grabbing;transform:translate(-50%,-92%) scale(1.18)}.x-sign.no path{fill:#9a90a8}
.x-start{position:absolute;width:22px;height:22px;margin:-11px;border-radius:50%;border:3px solid #d23a22;pointer-events:none}.x-start::after{content:"";position:absolute;inset:4px;border-radius:50%;background:#d23a22}.x-making .x-start::before{content:"";position:absolute;inset:-3px;border-radius:50%;border:3px solid #d23a22;animation:x-ring 1.4s ease-out infinite;will-change:transform,opacity}@keyframes x-ring{0%{transform:scale(1);opacity:1}100%{transform:scale(4);opacity:0}}
.x-region-card{position:absolute;left:14px;bottom:14px;width:min(340px,calc(100% - 28px));max-height:calc(100% - 28px);overflow-y:auto;background:#fffdf4;color:#1d1838;border:3px solid #1d1838;z-index:8;scrollbar-width:thin}.x-region-card.x-there{left:auto;right:14px}.x-region-card>canvas,.x-region-card>img,.x-shade{display:block;width:100%;height:auto;border-bottom:3px solid #1d1838}.x-region-card>img{aspect-ratio:3/2;object-fit:cover}.x-shade{background:#efe5cd;display:grid;place-items:center;padding:12px}.x-shade svg{width:120px;height:120px;fill:#1d1838}.x-region-card h2{font-size:23px;margin:12px 16px 4px}.x-region-card p{margin:0 16px 10px;font-size:16px;line-height:1.45}
.x-who{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 4px;list-style:none;margin:0 12px 10px;padding:0}.x-who li{display:grid;justify-items:center;text-align:center;font:500 12px/1.2 Literata,serif;gap:2px}.x-who svg{width:30px;height:30px;fill:#1d1838}.x-acts{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 16px 14px}.x-acts a{color:#b02a15;font:600 15px/1.3 Syne,sans-serif}.x-region-card select{background:#fffdf4;color:#1d1838;border:2px solid #1d1838;font:600 14px/1.2 Syne,sans-serif;height:38px;max-width:190px}.x-region-card .x-push{background:#fffdf4;color:#1d1838;border-color:#1d1838}
.x-shut{position:absolute;right:0;top:0;width:42px;height:42px;border:0;border-left:3px solid #1d1838;border-bottom:3px solid #1d1838;background:#fffdf4;color:#1d1838;cursor:pointer;z-index:3;display:grid;place-items:center}.x-shut svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.6}.x-shut:hover{background:#1d1838;color:#fffdf4}
.x-push{border:2px solid var(--rule);background:none;color:var(--ink);padding:7px 13px;min-height:38px;cursor:pointer;font:600 15px/1.2 Syne,sans-serif}.x-push:hover{background:var(--ink);color:var(--bg)}.x-region-card .x-push:hover{background:#1d1838;color:#fffdf4}
.x-right{display:grid;grid-template-rows:minmax(0,1fr) auto;min-height:0}.x-board{overflow-y:auto;padding:clamp(14px,2.6vh,30px) clamp(18px,3vw,46px) 12px;scrollbar-width:thin}.x-board>*{max-width:560px}.x-board h1{font-size:clamp(34px,4vw,60px);line-height:.95;margin:.28em 0 .16em}.x-lead{margin:0 0 14px;font-size:18px;line-height:1.42;min-height:2.84em}
.x-back{border:0!important;padding:0;min-height:0;font:600 15px/1.3 Syne,sans-serif;color:var(--red);background:none}.x-back::before{content:"← "}.x-back:hover{background:none;color:var(--ink)}.x-seed{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;font:600 15px/1.2 Syne,sans-serif}.x-seed input{width:6.4em;height:38px;font:500 15px/1 Mono,monospace;border:2px solid var(--rule);background:var(--bg);color:var(--ink);padding:0 8px;margin-left:6px}
.x-starts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:20px 0 6px}.x-starts button{border:0;background:none;color:var(--ink);padding:0;cursor:pointer;text-align:left;font:600 13px/1.2 Syne,sans-serif;display:grid;gap:5px;align-content:start}.x-starts canvas{display:block;width:100%;aspect-ratio:1;border:3px solid var(--rule);background:#fbf2dc}.x-starts button:hover canvas{border-color:var(--red)}.x-starts [aria-pressed=true] canvas{outline:3px solid var(--red);outline-offset:-1px;border-color:var(--red)}.x-starts [aria-pressed=true]{color:var(--red)}
.x-groups fieldset{border:0;margin:14px 0 0;padding:0}.x-groups legend{font:800 16px/1.3 Syne,sans-serif;padding:0;margin-bottom:1px}.x-row-of{display:grid;grid-template-columns:minmax(84px,max-content) minmax(0,1fr) 78px;gap:14px;align-items:center;font:500 16px/1.2 Literata,serif}.x-row-of output{font:500 14px/1 Mono,monospace;text-align:right;color:var(--soft);white-space:nowrap}.x-row-of.moved output{color:var(--red)}.x-track{position:relative;display:block;height:34px}
.x-track input[type=range]{-webkit-appearance:none;appearance:none;position:absolute;inset:0;width:100%;height:34px;margin:0;background:linear-gradient(var(--red),var(--red)) 0 50%/var(--fill,50%) 4px no-repeat,linear-gradient(var(--rule),var(--rule)) 0 50%/100% 2px no-repeat;cursor:pointer}.x-track input::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--panel);border:3px solid var(--ink);cursor:grab}.x-track input::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:var(--panel);border:3px solid var(--ink);cursor:grab}.x-track input::-moz-range-track{background:none}
.x-usual{position:absolute;left:calc(9px + (100% - 18px)*var(--at));bottom:-1px;width:18px;height:11px;margin-left:-9px;border:0;padding:0;background:none;cursor:pointer}.x-usual::after{content:"";position:absolute;left:5px;top:1px;border:4px solid transparent;border-bottom:7px solid var(--soft);border-top:0}.x-usual:hover::after{border-bottom-color:var(--red)}
.x-fold{border-top:2px solid var(--rule);padding:10px 0;margin-top:16px}.x-fold+.x-fold{margin-top:0;border-bottom:2px solid var(--rule)}.x-fold summary{font:700 16px/1.3 Syne,sans-serif;cursor:pointer}.x-fold p{margin:.5em 0;font-size:15.5px;line-height:1.45}.x-fold .desk pre{min-height:0;max-height:300px}.x-copy{display:flex;gap:10px;align-items:stretch;margin-bottom:10px}.x-copy code{flex:1;background:var(--night);color:var(--code);padding:9px 12px;font-size:14px;overflow-wrap:anywhere;user-select:all}.x-told:empty{display:none}
.x-right footer{border-top:3px solid var(--rule);padding:14px clamp(18px,3vw,46px);display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;background:var(--panel)}.x-go{display:flex;align-items:center;justify-content:center;gap:16px;border:3px solid var(--rule);background:var(--red);color:var(--bg);font:800 24px/1 Syne,sans-serif;padding:15px 30px;cursor:pointer;min-width:210px}.x-go svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2}.x-go:hover{background:var(--ink);color:var(--bg)}.x-go:disabled{background:none;color:var(--soft);cursor:progress}
.x-lost .x-map,.x-lost .x-hangs canvas{opacity:.3}.x-trouble{flex:1 0 100%;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;border-left:6px solid var(--red);padding:2px 0 2px 14px}.x-trouble[hidden]{display:none}.x-trouble p{flex:1 1 280px;margin:0;font:500 16px/1.4 Literata,serif}.x-trouble b{font:700 16px/1.4 Syne,sans-serif}.x-stages{display:grid;grid-template-columns:auto auto;gap:4px 20px;list-style:none;margin:0;padding:0;font:600 15px/1.4 Syne,sans-serif;order:2}.x-stages li{color:var(--soft);display:flex;gap:7px;align-items:center}.x-stages li::before{content:"";width:12px;height:12px;border:2px solid currentColor;border-radius:50%}.x-stages .done{color:var(--ink)}.x-stages .done::before{background:var(--teal)}
@keyframes x-pale{from{opacity:0}}
.x-walk .desk-bar{display:none}.x-walk.x-camera .desk-bar{display:flex}.x-walk .desk-bar .close{display:none}@media(min-width:1100px){html.with-panel .x-desk{right:432px}}.x-walk .house>.note{display:none}.x-walk .house>.shut{display:none}.x-walk .ring{border-color:#fffdf4c0;background:#17123340}
.x-over,.x-veil,.x-hud{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.x-over{z-index:1}.x-veil{z-index:1;opacity:0}.x-hud{z-index:3;color:#fffdf4}.x-hud>*{position:absolute}.x-hud button,.x-card{pointer-events:auto}
.x-compass{left:50%;top:8px;width:min(560px,64vw);height:58px;margin-left:calc(min(560px,64vw)/-2)}
.x-title{left:clamp(20px,5vw,84px);bottom:19vh;max-width:min(820px,86vw);opacity:0}.x-title h2{margin:0;font-size:clamp(38px,6.6vw,96px);line-height:.94;color:#fffdf4;-webkit-text-stroke:0;text-shadow:0 0 1px #1d1838,2px 2px 0 #1d1838,-1px -1px 0 #1d1838,1px -1px 0 #1d1838,-1px 1px 0 #1d1838,0 3px 0 #1d1838,0 0 26px #1d183866}.x-title p{margin:.55em 0 0;font:500 clamp(17px,1.6vw,22px)/1.4 Literata,serif;max-width:34em;color:#fffdf4;text-shadow:0 0 2px #1d1838,1px 1px 0 #1d1838,-1px -1px 0 #1d1838,1px -1px 0 #1d1838,-1px 1px 0 #1d1838,0 0 14px #1d1838}
.x-title.on{animation:x-name 6.6s ease both}.x-title.x-land h2{font-size:clamp(28px,4vw,58px)}@keyframes x-name{0%{opacity:0;transform:translateY(14px)}12%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
.x-news{left:18px;bottom:20px;display:grid;gap:7px;justify-items:start;max-width:min(430px,calc(100vw - 36px))}.x-news p{margin:0;display:flex;gap:10px;align-items:center;background:#fffdf4;color:#1d1838;border:2px solid #1d1838;padding:5px 13px 6px 8px;font:500 15px/1.35 Literata,serif;animation:x-in .5s ease both;transition:opacity .8s}.x-news .gone{opacity:0}.x-news svg{flex:none;width:32px;height:32px;fill:#1d1838}.x-news b{font:700 15px/1.3 Syne,sans-serif;margin-right:.45em}@keyframes x-in{from{opacity:0;transform:translateY(10px)}}
.x-hint{left:50%;top:118px;transform:translateX(-50%);margin:0;background:#1d1838d9;color:#fffdf4;padding:7px 16px;font:600 15px/1.4 Syne,sans-serif;text-align:center;max-width:calc(100vw - 32px);width:max-content;opacity:0;transition:opacity .5s}.x-hint.on{opacity:1}
.x-deed{left:50%;bottom:17vh;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:#fffdf4;color:#1d1838;border:3px solid #1d1838;padding:8px 18px 9px 10px;min-height:46px;cursor:pointer;font:700 18px/1.2 Syne,sans-serif}.x-deed kbd{font:600 15px/1 Mono,monospace;border:2px solid #1d1838;border-radius:4px;padding:4px 7px}.x-deed:hover{background:#1d1838;color:#fffdf4}.x-deed:hover kbd{border-color:currentColor}@media(pointer:coarse){.x-deed kbd{display:none}.x-deed{padding-left:18px}}
.x-belt{right:14px;bottom:14px;display:flex;gap:0;transition:opacity .6s}.x-tool{display:grid;justify-items:center;gap:3px;min-width:58px;padding:7px 7px 5px;border:2px solid #1d1838;margin-left:-2px;background:#fffdf4;color:#1d1838;cursor:pointer;font:600 12px/1.1 Syne,sans-serif}.x-tool svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.x-tool[aria-pressed=true]{background:#1d1838;color:#fffdf4}@media(hover:hover){.x-tool:hover{background:#1d1838;color:#fffdf4}}.x-tool-desk{margin-left:8px;background:#d23a22;color:#fffdf4}
.x-idle .x-belt{opacity:0;pointer-events:none}.x-idle .x-belt *{pointer-events:none!important}.x-shows .x-compass,.x-shows .x-belt,.bare .x-hud,.films .x-hud,.films .x-over{display:none}.x-reads .x-hud,.x-reads .tray,.x-reads .x-over{visibility:hidden}
.x-card{background:#fffdf4;color:#1d1838;border:3px solid #1d1838;padding:11px 16px 12px;width:min(430px,calc(100vw - 28px));font:500 16px/1.42 Literata,serif}.x-card header{display:flex;gap:9px;align-items:center;margin-bottom:5px}.x-card header svg{width:22px;height:22px;fill:none;stroke:#d23a22;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.x-card h2{font-size:21px;margin:0;flex:1}.x-card a{color:#b02a15;font:600 14px/1.3 Syne,sans-serif;pointer-events:auto}.x-card p{margin:0 0 .5em}.x-card p:last-child{margin:0}.x-says{border-top:2px solid #1d1838;margin-top:9px;padding-top:8px;font-size:15.5px;min-height:3em}.x-beside{display:grid;grid-template-columns:132px minmax(0,1fr);gap:14px;align-items:center}.x-rose{width:132px;height:132px;display:block}.x-telling>.x-says{border-top:0;margin-top:0;padding-top:0}.x-linked{align-items:start}.x-chain{list-style:none;margin:0 0 7px;padding:0;display:grid;gap:7px;max-height:min(30vh,270px);overflow-y:auto;scrollbar-width:thin}.x-chain li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;font-size:15.5px;line-height:1.36;animation:x-in .45s ease both}.x-chain i{font-style:normal;color:#5b5478;font-size:14px}.x-number{width:24px;height:24px;border:2px solid #1d1838;border-radius:50%;background:#ffc04a;color:#1d1838;font:700 13px/1 Syne,sans-serif;padding:0;display:grid;place-items:center;pointer-events:auto}button.x-number{cursor:pointer}button.x-number:hover{background:#d23a22;color:#fffdf4}.x-open .x-number{border-style:dashed;background:#fffdf4}.x-says>.x-linked{border-top:0;margin-top:0;padding-top:0;min-height:0}.x-card .x-link{color:#b02a15;pointer-events:auto;font-size:14.5px}
@media(max-width:760px){}
.x-card .x-push{background:#fffdf4;color:#1d1838;border-color:#1d1838;pointer-events:auto}.x-card .x-push:hover{background:#1d1838;color:#fffdf4}.x-card .x-push:disabled{opacity:.4;pointer-events:none}
.x-asked{font:700 17px/1.3 Syne,sans-serif;margin:0 0 8px!important}
.x-web{display:block;width:100%;height:auto;overflow:visible;color:currentColor;fill:currentColor}.x-web .x-back{fill:#fffdf4;stroke:#1d1838;stroke-width:2}@keyframes x-goes{to{stroke-dashoffset:-16}}.x-says .x-acts{margin:8px 0 0;gap:8px}.x-try{background:#d23a22!important;color:#fffdf4!important}.x-try:hover{background:#1d1838!important}
.x-shapes{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr));gap:6px;margin:4px 0 10px}.x-shape{border:2px solid var(--rule);background:#fbf2dc;color:#1d1838;padding:4px 2px 5px;cursor:pointer;display:grid;justify-items:center;gap:2px;font:600 10.7px/1.2 Syne,sans-serif}.x-shape svg{width:100%;max-width:52px;aspect-ratio:1;fill:#1d1838}.x-shape:hover{border-color:var(--red)}.x-shape:hover svg{fill:#d23a22}.x-shape[aria-pressed=true]{outline:3px solid var(--red);outline-offset:-1px;border-color:var(--red)}.x-shape.x-chance{outline-style:dashed}.x-winds{display:grid;grid-template-columns:86px minmax(0,1fr);gap:16px;align-items:center}.x-winds p{margin:0 0 8px;font-size:15.500px;line-height:1.42}.x-wind{position:relative;display:block;width:86px;height:86px;cursor:grab;touch-action:none}.x-wind svg{width:100%;height:100%;display:block}.x-wind circle{fill:#fbf2dc;stroke:#1d1838;stroke-width:3}.x-wind path{stroke:#1d1838;stroke-width:2;fill:none}.x-wind text{font:700 13px Syne,sans-serif;text-anchor:middle;fill:#8a7f9c}.x-needle path{fill:#1d1838;stroke-linejoin:round}.x-needle path+path{fill:none;stroke-width:3}.x-wind.moved .x-needle path{fill:#d23a22;stroke:#d23a22}.x-wind.moved .x-needle path+path{fill:none}.x-wind input{position:absolute;inset:0;opacity:0;pointer-events:none}.x-wind:has(input:focus-visible) circle{stroke:#d23a22}.x-wind.x-fixed{opacity:.5;pointer-events:none}@media(max-width:700px){.x-shapes{grid-template-columns:repeat(4,minmax(0,1fr))}}
.x-asked-here{margin:0 16px 14px}.x-asked-here .x-says{border-top:0;margin:0;padding:0}.x-asked-here .x-chain{max-height:min(38vh,330px)}.x-asked-here .x-acts{margin:0}.x-region-card .x-try:hover{background:#1d1838!important}.x-asked-here>p{margin:0;font-size:16px}.x-asks{z-index:1}
.x-folded{position:absolute;z-index:6;inset:0;display:grid;place-content:center;justify-items:center;gap:0;background:#17123399;color:#1d1838}.x-folded .x-map{width:min(80vh,calc(100vw - 24px));height:min(80vh,calc(100vw - 24px));border:3px solid #1d1838;background:#fbf2dc;box-shadow:0 0 0 10px #fffdf4,0 0 0 13px #1d1838}.x-legend{margin:22px 0 0;background:#fffdf4;border:2px solid #1d1838;padding:4px 14px;font:600 15px/1.45 Syne,sans-serif}.x-folded .x-shut{border:3px solid #1d1838;right:-13px;top:-13px}.x-sheet{position:relative}
.x-journal{position:absolute;z-index:7;inset:clamp(8px,3.4vh,34px) max(8px,calc(50vw - 610px));display:grid;grid-template-rows:auto auto minmax(0,1fr);background:var(--panel);color:var(--ink);border:3px solid var(--ink);box-shadow:0 0 0 3px var(--panel),0 0 0 6px var(--ink)}.x-journal header{display:flex;flex-wrap:wrap;gap:2px 22px;align-items:baseline;padding:16px 60px 8px 26px}.x-journal header h2{font-size:clamp(26px,3vw,40px);margin:0}.x-journal header p{margin:0;font-size:16px;color:var(--soft)}
.x-tabs{display:flex;gap:0;overflow-x:auto;padding:0 26px;border-bottom:3px solid var(--rule);scrollbar-width:none}.x-tabs button{flex:none;border:0;background:none;color:var(--soft);font:600 16px/1.2 Syne,sans-serif;padding:9px 0 11px;margin-right:24px;cursor:pointer}.x-tabs button:hover{color:var(--ink)}.x-tabs [aria-selected=true]{color:var(--ink);box-shadow:inset 0 -4px 0 var(--red)}
.x-pages{overflow-y:auto;padding:22px 26px 30px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:26px 26px;align-content:start;outline:0;scrollbar-width:thin}.x-face{border:3px solid var(--ink);background:#efe5cd;aspect-ratio:3/2;overflow:hidden;display:grid;place-items:center}.x-face img{width:100%;height:100%;object-fit:cover;display:block}.x-face svg{width:50%;height:70%;fill:#1d1838}.x-journal .x-acts{margin:0;font-size:15px}.x-link,.x-journal .x-acts a{border:0;background:none;padding:0;color:var(--red);font:600 15px/1.4 Syne,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.x-rest{grid-column:1/-1;font-size:16px;color:var(--soft)}.x-rest>p{margin:0 0 10px;font:700 16px/1.3 Syne,sans-serif;color:var(--ink)}.x-rest ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:14px 10px}.x-rest li{display:grid;justify-items:center;gap:5px;text-align:center;font:500 13px/1.25 Literata,serif}.x-rest svg{width:50px;height:50px;fill:var(--soft);opacity:.5}
.x-gift{left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 20px;align-items:center;width:min(480px,calc(100vw - 32px));background:#fffdf4;color:#1d1838;border:3px solid #1d1838;box-shadow:0 0 0 5px #fffdf4,0 0 0 8px #1d1838;padding:18px 24px 20px 20px;position:absolute;pointer-events:none;animation:x-give .9s cubic-bezier(.2,.8,.3,1) both;transition:opacity .6s}.x-gift.gone{opacity:0}.x-gift svg{grid-row:1/3;width:104px;height:104px}.x-gift h2{font-size:28px;line-height:1.05;margin:0;align-self:end}.x-gift p{margin:0;font:500 17px/1.42 Literata,serif;align-self:start}@keyframes x-give{from{opacity:0;transform:translate(-50%,-38%)}}
@keyframes x-hum{to{transform:scale(1.25)}}
.x-pocket{right:14px;bottom:74px;display:flex;gap:8px}.x-use{width:46px;height:46px;border:2px solid #1d1838;background:#fffdf4;padding:3px;cursor:pointer;display:grid;place-items:center}.x-use svg{width:36px;height:36px}@media(hover:hover){.x-use:hover{background:#ffc04a}}.x-leap{display:none;right:16px;bottom:140px;width:62px;height:62px;border-radius:50%;border:3px solid #1d1838;background:#fffdf4;color:#1d1838;padding:0;place-items:center;touch-action:none}.x-leap svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}@media(pointer:coarse){.x-leap{display:grid}}.x-idle .x-pocket{opacity:0;pointer-events:none}.x-pocket,.x-leap{transition:opacity .6s}
.x-calm .x-hud>:not(.x-title){opacity:0!important;pointer-events:none;transition:opacity 1.2s}.x-title.x-hushed{left:0;right:0;bottom:23vh;max-width:none;text-align:center}.x-title.x-hushed h2{font-size:clamp(26px,3.4vw,46px)}.x-title.x-hushed.on{animation:x-name 7s ease both}
.x-shelf-of{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:18px 26px;border-bottom:5px solid var(--ink);padding:0 0 14px;margin:0 0 4px;list-style:none}.x-shelf-of li{display:grid;grid-template-columns:86px minmax(0,1fr);gap:2px 14px;align-items:end}.x-shelf-of svg{grid-row:1/3;width:86px;height:86px;margin-bottom:-14px;stroke:var(--ink)!important}.x-shelf-of b{font:700 18px/1.2 Syne,sans-serif}.x-shelf-of span{font-size:15px;line-height:1.38;align-self:start;color:var(--soft)}
.x-walk .tray{bottom:80px;max-height:calc(100% - 230px);transition:opacity .6s}.x-idle .tray{opacity:0;pointer-events:none}.x-list{list-style:none;margin:0;padding:0;display:grid!important;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))!important;gap:12px 26px!important}.x-list li{display:block!important;text-align:left!important;font:500 16px/1.45 Literata,serif!important;color:var(--ink)}.x-list b{font:700 17px/1.3 Syne,sans-serif}.x-list i{color:var(--soft);font-style:normal;font-size:14.5px}.x-ask p{font:500 16px/1.5 Literata,serif!important;max-width:44em;margin:6px 0 0!important}.x-spot{position:absolute;width:19px;height:19px;transform:translate(-50%,-60%)}.x-spot svg{width:100%;height:100%;display:block;overflow:visible}.x-spot path{fill:#a5432f;stroke:#fff6df;stroke-width:7;paint-order:stroke;stroke-linejoin:round}.x-pages.x-places{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.x-pages.x-places .x-map{aspect-ratio:1;height:auto;border:3px solid var(--ink)}.x-places ul,ul.x-places{list-style:none;margin:0;padding:0;display:grid;gap:9px;align-content:start}.x-places li{border-bottom:1px solid var(--rule);padding-bottom:7px}.x-places h3{font-size:17px;margin:0}.x-places li p{margin:0;font-size:15px;line-height:1.5;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;color:var(--soft)}.x-dots{display:inline-flex;gap:3px;flex-wrap:wrap}.x-dots b{width:9px;height:9px;border:1.5px solid var(--ink);border-radius:50%}.x-dots .on{background:var(--red);border-color:var(--red)}.x-journal .x-sign,.x-folded .x-sign{cursor:pointer}
.x-walk .x-journal [role=tabpanel]:focus-visible{outline:0}.x-walk .ring{z-index:4}
@media(max-width:940px){.x-desk{grid-template-columns:auto minmax(290px,1fr)}.x-frame{width:min(calc(100vh - 92px),55vw)}}
@media(pointer:coarse) and (min-width:701px){.x-news{bottom:auto;top:78px}}
@media(max-width:700px),(max-aspect-ratio:1/1){.x-desk{display:block;overflow-y:auto;padding-bottom:82px}.explore:not(.at-desk) .x-desk{display:none}.x-left{padding:0;display:block}.x-frame{width:100vw;max-width:none;border-width:0 0 3px;aspect-ratio:1;max-height:none}.x-under{padding:9px 16px 0;font-size:15px}.x-right{display:block}.x-board{overflow:visible;padding:12px 16px 18px}.x-board>*{max-width:none}.x-right footer{position:fixed;left:0;right:0;bottom:0;padding:10px 16px;z-index:9}.x-go{flex:1;padding:13px 20px;font-size:21px}.x-starts{grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:104px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.x-lead{min-height:0}.x-region-card{position:fixed;left:8px;right:8px;bottom:8px;width:auto;max-height:74vh;z-index:12}.x-making .x-go{display:none}.x-stages{flex:1;grid-template-columns:repeat(4,auto);justify-content:space-between;align-items:center;min-height:53px;font-size:13px;gap:4px 8px}}
@media(max-width:700px){.x-chain{max-height:17vh}.x-linked{grid-template-columns:96px minmax(0,1fr);gap:10px}.x-linked .x-rose{width:96px;height:96px}.x-chain li{font-size:14.500px}.x-walk .tray{bottom:60px;right:8px}.x-seed{gap:8px 10px}.x-seed input{width:5em}.x-seed .x-push{padding-inline:10px}.x-region{font-size:11.5px;padding:3px}.x-sign{width:30px;height:30px}.x-compass{width:calc(100vw - 128px);left:12px;margin-left:0;top:6px}.x-belt{left:0;right:0;bottom:0;justify-content:space-between}.x-tool{min-width:0;flex:1 1 0;padding:8px 1px 7px;font-size:10.5px;border-width:2px 1px 0;margin:0}.x-tool-lead,.x-tool-sit,.x-tool-sound{display:none}.x-camera .x-belt{flex-wrap:wrap}.x-camera .x-tool{flex:1 0 20%}.x-camera .x-tool-lead,.x-camera .x-tool-sit,.x-camera .x-tool-sound{display:grid}.x-tool-desk{margin:0}.x-title{bottom:34vh}.x-news{bottom:auto;top:76px;left:10px;right:10px}.x-news p{font-size:14px;padding:4px 10px 4px 6px}.x-news svg{width:26px;height:26px}.x-hint{top:112px;font-size:14px}.x-camera .x-hint{top:112px}.x-walk .ring{bottom:78px;left:16px}.x-idle .ring{opacity:.55}.x-card{width:100%;border-width:3px 0 0;padding:9px 14px 10px;font-size:15px;line-height:1.36;max-height:38vh;overflow-y:auto}.x-gift{grid-template-columns:84px minmax(0,1fr);gap:2px 14px;padding:14px 16px 15px 14px}.x-gift svg{width:84px;height:84px}.x-gift h2{font-size:22px}.x-gift p{font-size:16px}.x-shelf-of{gap:14px}.x-pocket{bottom:62px;right:10px}.x-leap{bottom:120px}.x-says{font-size:14.5px;min-height:0}.x-journal{inset:0;border:0;box-shadow:none}.x-journal header{padding:12px 54px 6px 16px}.x-tabs{padding:0 16px}.x-tabs button{margin-right:18px;font-size:15px}.x-pages{padding:16px}.x-pages.x-places{grid-template-columns:minmax(0,1fr)}}
@media(max-height:640px) and (min-aspect-ratio:1/1){.x-board h1{font-size:34px}.x-starts canvas{aspect-ratio:3/2;object-fit:cover}}
@media(max-height:500px) and (min-width:701px){.x-under{display:none}.x-frame{width:min(calc(100vh - 28px),50vw)}.x-right footer{padding-block:8px}.x-go{padding:9px 20px;font-size:19px;min-width:160px}.x-card{max-height:calc(100vh - 160px);overflow-y:auto;width:360px}.x-title{bottom:26vh}.x-title h2{font-size:42px}.x-journal header{padding-block:8px 2px}}
@media(pointer:coarse){.x-tool{min-height:50px}}
@media(prefers-reduced-motion:reduce){.x-title.on{opacity:1}}
`
