// Small white labels that say which key or which gesture does something. Each of them comes when it is needed for the first time, and goes for ever as soon as somebody has done it.
// The sentences stand in underwords.js (LABELS): the first one for whoever has keys, the second one for a finger.
import { el } from './lab.js'
import { LABELS } from './underwords.js'
import { until } from './shift.js'

const KEY = 'ninety-nine-cues', known = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []) } catch { return new Set() } })(), store = () => { try { localStorage.setItem(KEY, JSON.stringify([...known])) } catch {} }
const darkOf = w => w.walk.world.now?.dark ?? {}, near = (w, far) => { const { at, world } = w.walk; return [...world.wonders, ...world.relics ?? []].some(q => Math.hypot(q.at[0] - at.x, q.at[1] - at.z) < far) }
// The great lamp is away. Labels about the lamp and the dark (dark: true) say nothing true while it passes.
const away = w => (darkOf(w).flare ?? 0) < .04
// keys: how many words at the beginning of the sentence are keys. long: it stays for so many seconds, if nobody does it. when: is it needed now? done: has somebody done it? tool: the button that does it, for a finger. It shows itself as long as the label is there.
const CUES = [
  { name: 'rails', says: LABELS.rails, long: 6, when: w => { const h = (3 - w.walk.hour + 24) % 24; return h < .22 } },          // the hour of the ox
  { name: 'cock', says: LABELS.cock, long: 6, when: w => { const h = until(w.walk.hour); return h > 0 && h < .22 } },
  { name: 'off', dark: true, says: LABELS.off, long: 5, when: w => w.was === true && !w.walk.lamp.on },
  { name: 'on', dark: true, says: LABELS.on, long: 5, when: w => w.was === false && w.walk.lamp.on },
  { name: 'walk', keys: 4, says: LABELS.walk, long: 1e9, when: w => w.idle > 1.2, done: w => w.far > 1.6 && w.turned > .3 },
  { name: 'calm', says: LABELS.calm, long: 9, when: w => (darkOf(w).dread ?? 0) > .62, done: w => w.eased },
  // Whoever has lost his way is told how to ask the lights, and if it happens again, that somebody can go ahead.
  { name: 'lights', keys: 1, lost: true, says: LABELS.lights, when: w => w.lost, done: w => !!w.walk.lights?.goal },
  { name: 'lead', keys: 1, lost: true, says: LABELS.lead, tool: 'lead', when: w => w.lost, done: w => !!w.walk.led_ },
  { name: 'lamp', dark: true, keys: 1, says: LABELS.lamp, when: w => w.far > 13 },
  { name: 'still', dark: true, says: LABELS.still, long: 6, when: w => darkOf(w).noise > .5 && !w.walk.lamp.on && w.dark > 3 },
  { name: 'half', dark: true, says: w => LABELS.half[w.walk.lamp.on ? 'lamp' : 'dark'], long: 8, when: w => { const { by, book, world, at } = w.walk; return !!by && by !== 'pass' && w.far > 20 && world.wonders.some(q => book.wonders[q.key]?.by && !book.wonders[q.key].other && (book.wonders[q.key].by === 'dark') === (by === 'dark') && Math.hypot(q.at[0] - at.x, q.at[1] - at.z) < q.near) }, done: w => Object.values(w.walk.book.wonders).some(e => e.other) },
  { name: 'run', keys: 1, says: LABELS.run, when: w => w.far > 60, done: w => w.fast > 1 },
  { name: 'close', says: LABELS.close, when: w => w.idle > 2.4 && w.far > 30 && near(w, 12), done: w => w.walk.close > .5 },
  // As soon as something stands in the journal, and a moment after one has read what it is.
  { name: 'journal', keys: 1, says: LABELS.journal, tool: 'journal', when: w => w.paged > 2.5, done: w => !w.walk.book.el.hidden },
  // At the first place where the way divides.
  { name: 'map', keys: 1, says: LABELS.map, tool: 'more', when: w => w.far > 8 && (w.far > 150 || (w.walk.world.forks ?? []).some(f => Math.hypot(f.at[0] - w.walk.at.x, f.at[2] - w.walk.at.z) < 6)), done: w => !w.walk.mapping.hidden },
]

export class Cues {
  constructor(walk) { Object.assign(this, { walk, el: el('p', { class: 'u-cue', role: 'status' }), far: 0, idle: 0, turned: 0, fast: 0, dark: 0, paged: 0, still: 0, fell: false, path: 0, track: [], backs: [], on: false, shown: null, rest: 0, last: null, was: null }); this.touch = matchMedia('(pointer: coarse)').matches }
  begin() { this.on = true; this.idle = this.far = this.turned = 0 }
  // Somebody has done it.
  did(name) { if (known.has(name)) return; known.add(name); store(); if (this.shown?.name === name) this.hide() }
  // It has been taken away before its time. Whoever could read it for three seconds, all in all, does not get it once more. How one walks stays until somebody walks.
  enough(name) { if (name === 'walk') return; const spent = this.spent ??= {}; if ((spent[name] = (spent[name] ?? 0) + this.shows) > 3) this.did(name) }
  hide() { const { tool } = this.shown ?? {}; if (tool) this.walk.tools[tool].classList.remove('x-asked'); this.shown = null; this.rest = 2.2; this.el.classList.remove('on') }
  // lamp: whether it was on before somebody has touched it. So the labels about it come only after that.
  lit(was) { this.was = was; this.rest = Math.min(this.rest, .5); this.did('lamp') }
  // He has stood still with a light while it was at its worst.
  get eased() { return (darkOf(this).dread ?? 0) > .35 && this.walk.lamp.on && this.idle > 5 }
  // Has he lost his way? He has gone back twice on the last 150 meters, has stood still for forty seconds, or has fallen into the water.
  get lost() { return this.fell || this.still > 40 || this.backs.filter(p => this.path - p < 150).length > 1 }
  // Going back means: against the way that he has come, and beside his own steps. A stair that turns around at every landing does not count.
  strays(dt, dx, dz, d) {
    const { walk, track, going = [0, 0] } = this, { feet_: F, at: v } = walk, busy = walk.papers || walk.sits || walk.led_ || walk.press_?.hidden === false; this.going = going; if (busy) { this.still = this.idle = 0; return } this.still = d > .002 ? 0 : this.still + dt; if (!F) return
    if (!F.air) { if (F.y > F.level - .1) { this.dry = F.y; this.dried = this.path } else if (F.y < F.level - .3 && this.dry - F.y > 1.1 && this.path - this.dried < 6) { this.fell = true; this.dry = undefined } } if (!(d > .002 && d < 3)) return
    this.path += d; if (this.path - (track.at(-1)?.[3] ?? -9) > 1) { track.push([v.x, F.y, v.z, this.path]); if (track.length > 160) track.shift() }
    if ((dx * going[0] + dz * going[1]) / d > -.3) { const k = Math.min(1, d / 5); this.against = 0; going[0] += (dx / d - going[0]) * k; going[1] += (dz / d - going[1]) * k; return } if ((this.against = (this.against ?? 0) + d) < 3.5) return
    this.against = 0; going[0] = dx / d; going[1] = dz / d; if (track.some(([x, y, z, p]) => this.path - p > 4.5 && Math.hypot(x - v.x, y - F.y, z - v.z) < 1.8)) this.backs.push(this.path)
  }
  step(dt) {
    if (!this.on) return; const { walk } = this, v = walk.at, { last } = this; this.last = [v.x, v.z, v.turn]; this.dark = walk.lamp.on ? 0 : this.dark + dt; if (last) { const d = Math.hypot(v.x - last[0], v.z - last[1]); if (d < 3) this.far += d; this.idle = d > .002 ? 0 : this.idle + dt; this.strays(dt, v.x - last[0], v.z - last[1], d); this.turned += Math.abs(v.turn - last[2]) % 6.28; if (walk.held.has('ShiftLeft') || walk.held.has('ShiftRight')) this.fast += d }
    const { wonders, finds, things } = walk.book; this.paged = [wonders, finds, things].some(q => Object.keys(q).length) ? this.paged + dt : 0; for (const c of CUES) if (!known.has(c.name) && c.done?.(this)) this.did(c.name)
    // While the name of a place stands there, a label waits: both of them at once would be too much, and they would lie on each other.
    if (walk.title.classList.contains('on')) { if (this.shown) { this.enough(this.shown.name); this.hide() } this.rest = Math.max(this.rest, .5); return }
    const quiet = walk.papers || walk.sits || walk.led_ || !walk.deed.hidden || walk.el.classList.contains('x-calm') || walk.el.classList.contains('x-wordless'); if (this.shown) { this.shows += dt; const { long = 9, name, tool } = this.shown; if (tool && this.touch) walk.stir(true); if (quiet || this.shows > long || this.shown.dark && !away(this)) { if (this.shows > long) this.did(name); else this.enough(name); this.hide() } return } if ((this.rest -= dt) > 0 || quiet) return
    const says = c => typeof c.says === 'function' ? c.says(this) : typeof c.says === 'string' ? c.says : c.says[+this.touch], next = CUES.find(c => !known.has(c.name) && (!c.dark || away(this)) && says(c) && c.when(this)); if (!next) return; this.shown = next; this.shows = 0; this.el.classList.toggle('x-above', next.name === 'walk'); if (next.tool) walk.tools[next.tool].classList.add('x-asked'); if (next.lost) { this.fell = false; this.still = 0; this.backs = [] }
    const words = says(next).split(' '), n = this.touch ? 0 : next.keys ?? 0; this.el.classList.toggle('keyed', n > 0); this.el.replaceChildren(...n ? [el('span', {}, ...words.slice(0, n).map(k => el('kbd', {}, k.replace('.', ''))))] : [], words.slice(n).join(' ')); this.el.classList.add('on')
  }
}
