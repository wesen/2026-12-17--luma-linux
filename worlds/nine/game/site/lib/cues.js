// Two tips, in small letters. The first one says how one walks. It stands there until somebody walks, and never comes again.
// The second one is about the lantern. One arrives without light, because by the light of a lantern everybody here is only a thing. So it comes only when somebody seems to be afraid, or lost, and stands still. When he walks on, it goes.
// The sentences stand in underwords.js (LABELS): the first one for whoever has keys, the second one for a finger.
import { el } from './lab.js'
import { LABELS } from './underwords.js'

const KEY = 'ninety-nine-cues', known = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []) } catch { return new Set() } })(), store = () => { try { localStorage.setItem(KEY, JSON.stringify([...known])) } catch {} }
// keys: how many words at the beginning of the sentence are keys. when: is it needed now? done: has somebody done it? gone: he has not done it, and it goes all the same. rests: so many seconds it does not come again then.
const CUES = [
  { name: 'walk', keys: 4, says: LABELS.walk, when: w => w.idle > 1.2, done: w => w.far > .8 },
  { name: 'lamp', keys: 1, says: LABELS.lamp, when: w => w.idle > .5 && (w.flees > 1 || w.lost), gone: w => w.far - w.from > 4, rests: 120, act: walk => walk.light_(true) },
]
// He walks faster than this only if he runs (m/s), and turns faster than this only if he wants to see at once what is behind him. After so many seconds he should have come farther than from here to there, if he has walked so far.
const RUNS = 3.6, WHIRLS = 2.4, WHILE = 80, HERE = 16, WALKED = 60, EACH = 4

export class Cues {
  constructor(walk) {
    Object.assign(this, { walk, el: el('button', { type: 'button', class: 'u-cue', tabindex: '-1', onclick: () => { this.shown?.act?.(walk); walk.hold() } }), far: 0, idle: 0, flees: 0, lost: false, trail: [], t: 0, on: false, shown: null, last: null, rest: new Map() }); this.touch = matchMedia('(pointer: coarse)').matches
  }
  begin() { this.on = true; this.idle = this.far = 0 }
  // Somebody has done it.
  did(name) { if (!known.has(name)) { known.add(name); store() } if (this.shown?.name === name) this.hide() }
  hide() { this.shown = null; this.el.classList.remove('on', 'x-does') }
  lit() { this.flees = 0; this.trail = []; this.did('lamp') }
  // Is he afraid? Somebody large was near him, or many looked at him, and he has run away, or turned round very quickly. Is he lost? He has walked for more than a minute, and stands where he stood before.
  minds(dt, went, turned) {
    const { walk, trail } = this, dark = walk.world.now?.dark, fear = (dark?.dread ?? 0) > .38 || (dark?.watched ?? 0) > 5; this.flees = fear && (went > RUNS || turned > WHIRLS) ? Math.min(3, this.flees + dt) : Math.max(0, this.flees - dt / 12)
    this.t += dt; if (this.t - (trail.at(-1)?.t ?? -1e9) < EACH) return; const { x, z } = walk.at; trail.push({ t: this.t, x, z, far: this.far }); while (trail.length > WHILE / EACH + 1) trail.shift(); const [a] = trail; this.lost = this.t - a.t > WHILE - EACH && this.far - a.far > WALKED && Math.hypot(x - a.x, z - a.z) < HERE && performance.now() - (walk.wrote ?? 0) > 1000 * WHILE
  }
  step(dt) {
    if (!this.on || !dt) return; const { walk, last } = this, v = walk.at; this.last = [v.x, v.z, v.turn]; if (last) { const d = Math.hypot(v.x - last[0], v.z - last[1]), t = Math.abs(Math.atan2(Math.sin(v.turn - last[2]), Math.cos(v.turn - last[2]))); if (d < 3) this.far += d; this.idle = d > .002 ? 0 : this.idle + dt; this.minds(dt, d < 3 ? d / dt : 0, t / dt) }
    for (const c of CUES) if (!known.has(c.name) && c.done?.(this)) this.did(c.name)
    const quiet = walk.papers || walk.sits || walk.lamp.on || !walk.deed.hidden || walk.press_?.hidden === false || walk.el.classList.contains('x-wordless'); if (this.shown) { if (quiet || this.shown.gone?.(this)) { this.rest.set(this.shown.name, this.t + (this.shown.rests ?? 0)); this.flees = 0; this.trail = []; this.hide() } return } if (quiet) return
    const next = CUES.find(c => !known.has(c.name) && !(this.rest.get(c.name) > this.t) && c.when(this)); if (!next) return; this.shown = next; this.from = this.far; const words = next.says[+this.touch].split(' '), n = this.touch ? 0 : next.keys; this.el.replaceChildren(...n ? [el('span', {}, ...words.slice(0, n).map(k => el('kbd', {}, k)))] : [], words.slice(n).join(' ')); this.el.classList.add('on'); this.el.classList.toggle('x-does', !!next.act)
  }
}
