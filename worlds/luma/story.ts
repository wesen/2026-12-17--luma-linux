// The Long Waking: what happens along the way. Only rules, no graphics and no sound, so a whole journey can be walked in a test.
//
// Before dawn, a small animal with a lamp wakes up beside the wearer and comes along. In the dark, a tall one that cannot bear lights puts it out, and the
// wearer goes on alone, while the ground glows under each step. When the night opens, the small one is there again, with a thousand others. At dawn, by the
// sea, the hill that lay on the horizon opens its eyes. Nothing has to be done for any of this except to walk, and nothing can be missed for good.
import {LENGTH, MIDDLES, CHAPTERS, chapterAt, quietAt, showsAt, wayAt} from './valley.js'

export type Spot = {x:number, z:number, heading:number}
/** Where the wearer is and what they do. far: how far from the way. turn: the direction they look in, 0 is -z. still: for how many seconds they have been standing. */
export type Now = {dt:number, x:number, z:number, turn:number, meters:number, far:number, part:number, still:number, sees:boolean}
export type Tone = 'wake' | 'chirp' | 'ask' | 'snuff' | 'back' | 'crowd' | 'giant' | 'chapter'
export type Happening = {tone?:Tone, title?:string, text?:string, at?:Spot}
type Phase = 'asleep' | 'leads' | 'out' | 'again' | 'morning'

const M = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, MIDDLES[i]])) as Record<string, number>
/** The places of the story, in meters of the way. */
export const MARKS = {nest: 8, stands: M.dark - 26, out: M.dark - 38, hint: M.dark + 34, again: M.bloom - 74, crowd: M.bloom - 66, giant: LENGTH - 52}
const QUICK = 3.3, shortWay = (a:number) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (now:number, to:number, dt:number, rate:number) => now + (to - now) * (1 - Math.exp(-dt * rate))
/** A place beside the way: off meters to the right of whoever walks towards the sea. */
export const beside = (meters:number, off:number):Spot => { const w = wayAt(meters); return {x: w.x + off * Math.cos(w.turn), z: w.z - off * Math.sin(w.turn), heading: w.turn + Math.PI} }

export class Story {
  phase:Phase = 'asleep'
  /** The companion. light: how bright its lamp is. hop: how high it is above the ground at this moment. */
  wick = {...beside(MARKS.nest, 2.6), light: 0, ready: 0, hop: 0, going: false}
  /** The tall one. there: it can be seen. */
  tall = {...beside(MARKS.stands, 1.9), there: true, bends: 0}
  /** How far the giant has opened its eyes, from 0 to 1. */
  awake = 0
  private told = new Set<string>()
  private clock = 0
  private waits = 0
  private out = 0
  /** How long the small one has stood before the tall one. */
  private close = 0
  private side = 1
  private ahead = 1
  private last = 0
  private spoke = 0

  /** Goes to some place of the story, when the wearer jumps there. What lies before it counts as told. */
  place(meters:number) {
    this.phase = meters < MARKS.nest + 6 ? 'asleep' : meters < MARKS.out - 12 ? 'leads' : meters < MARKS.again ? 'out' : meters < MARKS.giant ? 'again' : 'morning'
    const asleep = this.phase === 'asleep', out = this.phase === 'out', at = asleep ? beside(MARKS.nest, 2.6) : out ? beside(MARKS.out + 3, 1.1) : beside(Math.min(LENGTH, meters + 4), 1.4)
    Object.assign(this.wick, at, {light: asleep || out ? 0 : 1, ready: asleep || out ? 0 : 1, hop: 0, going: false})
    Object.assign(this.tall, beside(MARKS.stands, 1.9), {there: this.phase === 'asleep' || this.phase === 'leads', bends: 0}); this.out = out ? 9 : 0
    this.awake = this.phase === 'morning' ? 1 : 0; this.last = meters; this.waits = 0; this.close = 0; this.told = new Set(CHAPTERS.filter((_, i) => MIDDLES[i] < meters - 90).map(c => c.id))
    if (meters > MARKS.again) for (const k of ['woke', 'snuffed', 'hint', 'again', 'crowd']) this.told.add(k); else if (meters > MARKS.out) for (const k of ['woke', 'snuffed']) this.told.add(k); else if (!asleep) this.told.add('woke')
  }
  private once(name:string, ...all:Happening[]) { if (this.told.has(name)) return []; this.told.add(name); return all }

  step(now:Now):Happening[] {
    const {wick} = this, {dt, meters} = now, news:Happening[] = []; this.clock += dt
    const moved = meters - this.last; if (Math.abs(moved) > .6) { this.ahead = Math.sign(moved); this.last = meters }
    // The name of a part stands above the way when one comes into it. The dark has none.
    const c = chapterAt(now.part); if (this.phase !== 'asleep' && c.says && !(c.id === 'hollow') && !(c.id === 'bloom' && !this.told.has('crowd'))) news.push(...this.once(c.id, {tone: 'chapter', title: c.title, text: c.says, at: wayAhead(meters, 13)}))
    const near = Math.hypot(wick.x - now.x, wick.z - now.z)
    if (this.phase === 'asleep') {
      // It wakes when somebody comes near, or looks at it for a while, or after some time by itself.
      this.waits += near < 3.4 ? dt * 3 : now.sees ? dt * 1.5 : dt * .22
      if (this.waits > 3) { wick.ready = Math.min(1, wick.ready + dt / 2.6); if (wick.ready >= 1) { this.phase = 'leads'; this.waits = 0; news.push(...this.once('woke', {tone: 'wake', at: {...wick}}, {title: CHAPTERS[0].title, text: 'It has been waiting for somebody to walk with.', at: wayAhead(Math.max(meters, MARKS.nest), 12)})) } }
      return news
    }
    if (this.phase === 'leads' && (meters > MARKS.out - 12 || this.tall.bends > 0)) this.meet(now, news)
    else if (this.phase === 'out') this.alone(now, news)
    else this.lead(now, near, news)
    // It has learned something in the dark: beside somebody who cannot bear light it turns its lamp down, until it has gone past.
    const later = this.phase === 'again' || this.phase === 'morning', quiet = later ? Math.min(quietAt(meters + (near < 9 ? 5 * this.ahead : 0)), showsAt(meters)?.light ?? 1) : 1
    if (this.phase !== 'out') { wick.light = ease(wick.light, this.out ? 0 : quiet, dt, this.out ? 1.4 : 2.2); if (later) wick.ready = ease(wick.ready, .3 + .7 * quiet, dt, 1.6) }
    if (this.phase === 'again') {
      if (meters > MARKS.crowd) news.push(...this.once('crowd', {tone: 'crowd'}))
      if (meters > MARKS.giant) { this.phase = 'morning'; news.push(...this.once('giant', {tone: 'giant'}, {title: 'You thought it was a hill.', text: 'Good morning.', at: wayAhead(meters, 14, 2.6)})) }
    }
    if (this.phase === 'morning') { const open = this.awake; this.awake = Math.min(1, open + dt / 9); if (meters > LENGTH - 12) news.push(...this.once('end', {title: 'The way also leads back.', text: 'It is never the same way twice.', at: wayAhead(LENGTH - 14, 13)})) }
    return news
  }

  /** It runs ahead, waits, looks back. Whoever leaves the way is followed. Whoever stands for long gets a visit. */
  private lead(now:Now, near:number, news:Happening[]) {
    // Sometimes it has found something, and stands there until you have seen it as well.
    const {dt, meters} = now, off = now.far > 9, shows = off ? null : showsAt(meters), visits = !shows && now.still > 7
    let to:Spot
    if (shows) to = shows
    else if (visits) to = {x: now.x - 1.7 * Math.sin(now.turn - .35), z: now.z - 1.7 * Math.cos(now.turn - .35), heading: 0}
    else if (off) to = {x: now.x - 3 * Math.sin(now.turn - .6), z: now.z - 3 * Math.cos(now.turn - .6), heading: 0}
    else to = beside(Math.max(0, Math.min(LENGTH, meters + this.ahead * 6)), 1.35 * this.side)
    const far = Math.hypot(to.x - this.wick.x, to.z - this.wick.z); this.waits -= dt
    // It does not walk all the time. It waits until it is worth it, and then it goes at once.
    const {wick} = this; if (!wick.going && (far > (shows || visits ? .5 : 3.2) || !shows && near < 1.1) && this.waits < 0) { wick.going = true; if (Math.floor(this.clock) % 5 === 0) this.side = -this.side }
    if (wick.going) { this.go(to, dt, near > 7 ? QUICK * 2.2 : near > 4 ? QUICK * 1.5 : QUICK); if (far < .35) { wick.going = false; this.waits = .5 } }
    else { wick.hop = 0; wick.heading = turnTo(wick.heading, shows ? shows.heading : Math.atan2(now.x - wick.x, now.z - wick.z), dt * (shows ? 2.5 : 5)) }        // it looks at whom it waits for, or at what it has found
    if (this.clock - this.spoke > (visits ? 6 : 14) && !wick.going && near < 9) { this.spoke = this.clock; news.push({tone: visits ? 'ask' : 'chirp', at: {...wick}}) }
  }
  /** It runs into the dark, towards something that it takes for a tree. */
  private meet(now:Now, news:Happening[]) {
    const {dt, meters} = now, to = beside(MARKS.stands - 2.2, .5), {wick, tall} = this; this.go(to, dt, 2.4)
    if (Math.hypot(to.x - wick.x, to.z - wick.z) < 1.2) { wick.hop = 0; wick.heading = turnTo(wick.heading, Math.atan2(tall.x - wick.x, tall.z - wick.z), dt * 3); this.close += dt; if (meters > MARKS.stands - 13 || this.close > 3 || tall.bends > 0) { tall.bends = Math.min(1, tall.bends + dt / 3.2); if (tall.bends >= 1) { this.out += dt; wick.ready = Math.max(0, 1 - this.out / 1.5) } } }
    if (this.out && !this.told.has('snuffed')) news.push(...this.once('snuffed', {tone: 'snuff', at: {...wick}}))
    if (this.out > 2.6 || meters > MARKS.stands + 6) { this.phase = 'out'; this.out = Math.max(this.out, 2.6); wick.ready = 0; wick.light = 0; if (!this.told.has('snuffed')) news.push(...this.once('snuffed', {tone: 'snuff', at: {...wick}})) }
  }
  /** The tall one goes away, and the lamp stays dark. */
  private alone(now:Now, news:Happening[]) {
    const {dt, meters} = now, {wick, tall} = this; wick.light = ease(wick.light, 0, dt, 2); wick.ready = 0; wick.hop = 0; this.out += dt; tall.bends = Math.max(0, tall.bends - dt / 4)
    if (tall.there && this.out > 5) { const w = wayAt(MARKS.stands), a = w.turn - 1.25; tall.x -= .55 * dt * Math.sin(a); tall.z -= .55 * dt * Math.cos(a); tall.heading = turnTo(tall.heading, a + Math.PI, dt * .6); if (this.out > 34) tall.there = false }
    if (meters > MARKS.hint) news.push(...this.once('hint', {text: 'The ground remembers where you step.', title: '', at: wayAhead(meters, 9)}))
    if (meters > MARKS.again) {
      this.phase = 'again'; this.out = 0; tall.there = false; Object.assign(wick, beside(meters - 7, -1.2), {ready: 1, light: .1, going: true}); this.side = -1
      news.push(...this.once('again', {tone: 'back', at: {...wick}}, {title: 'It was not gone.', text: 'It was only dark.', at: wayAhead(meters, 12)}))
    }
  }
  private go(to:Spot, dt:number, quick:number) {
    const {wick} = this, dx = to.x - wick.x, dz = to.z - wick.z, far = Math.hypot(dx, dz); if (far < .02) { wick.hop = 0; return }
    const l = Math.min(far, quick * Math.min(1, .25 + far / 1.6) * dt); wick.x += dx / far * l; wick.z += dz / far * l
    wick.heading = turnTo(wick.heading, Math.atan2(dx, dz), dt * 9); wick.hop = .13 * Math.abs(Math.sin(this.clock * 9.5)) * Math.min(1, far)
  }
}
const turnTo = (a:number, b:number, most:number) => { const d = shortWay(b - a); return a + Math.max(-most, Math.min(most, d)) }
/** Where a text stands: some meters ahead on the way, turned to whoever comes. */
const wayAhead = (meters:number, far:number, aside = 0):Spot => { const m = wayAt(Math.min(LENGTH, meters + far)), here = wayAt(meters), w = {x: m.x + aside * Math.cos(m.turn), z: m.z - aside * Math.sin(m.turn)}; return {x: w.x, z: w.z, heading: Math.atan2(here.x - w.x, here.z - w.z)} }
