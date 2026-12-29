// What one hears on the long way. Everything is made here from tones and noise, there are no recordings. It works on any audio context, so a test can
// also write it into a file, without a loudspeaker.
//
// One theme of four notes goes through the whole journey: sol, la, do, mi. The small one with the lamp sings it when it wakes up. In the dark, where all music has
// stopped, it is in the steps of the wearer, one note for each. A thousand sing it when the night opens, and the giant by the sea hums it, very slowly.
import type {Vec} from '../../reverie/luma/pilot.ts'
import type {Moment} from './long.ts'
import type {Happening, Tone} from './story.ts'
import {landsAt, planned, spotOf, wayAt} from './valley.js'
import {places} from './places/index.js'
import {samplesOf} from '../lib/sound.js'
import * as library from '../lib/voices.js'

const THEME = [67, 69, 72, 76], ANSWER = [74, 72, 69, 67], hertz = (key:number) => 440 * 2 ** ((key - 69) / 12), clamp = (v:number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a:number, b:number, t:number) => a + (b - a) * t
type PlaceWhat = 'fire' | 'fall' | 'lap' | 'drops' | 'tea' | 'voices'
type Placed = {at:Vec, part:number, what:PlaceWhat, near:number, loud:number}
// near: how far the sound is as loud as it is; rise: how high above the ground it stands, so an ear hears its height as well.
const NEAR:Record<PlaceWhat, number> = {fire: 10, fall: 16, lap: 7, drops: 4, tea: .5, voices: 7}, RISE:Record<PlaceWhat, number> = {fire: .5, fall: 1, lap: .2, drops: 7, tea: .3, voices: 1.6}
/** Every sound that the files of the places put somewhere, in meters of the world and in parts of the way. */
const PLACED:Placed[] = Object.entries(places as unknown as Record<string, {sounds?: {at:number[], what:PlaceWhat, near?:number, loud?:number}[]}>).flatMap(([, p]) => (p.sounds ?? []).map(s => { const [x, z] = spotOf(s.at[0], s.at[1]); return {at: [x, planned(x, z) + RISE[s.what], z] as Vec, part: wayAt(s.at[0]).part, what: s.what, near: s.near ?? NEAR[s.what], loud: s.loud ?? 1} }))
type Underfoot = 'grass' | 'moss' | 'sand' | 'snow' | 'stone'
/** chords: two for each part, one for every second breath. All of them carry the theme. The other numbers go from 0 to 1. */
type Mood = {chords:[number[], number[]], pad:number, plucks:number, wind:number, water:number, crickets:number, birds:number, underfoot:Underfoot}
const mood = (a:number[], b:number[], pad:number, plucks:number, wind:number, water:number, crickets:number, birds:number, underfoot:Underfoot):Mood => ({chords: [a, b], pad, plucks, wind, water, crickets, birds, underfoot})
const MOODS:Record<string, Mood> = {
  hollow: mood([45, 52, 57, 60, 64], [41, 48, 57, 60, 64], .30, .05, .30, .10, .50, 0, 'moss'),
  gorge: mood([41, 53, 57, 60, 67], [48, 52, 55, 62, 67], .45, .10, .75, .15, .05, .25, 'stone'),
  pasture: mood([48, 55, 60, 64, 67], [41, 53, 60, 64, 69], .75, .42, .45, .05, .15, 1, 'grass'),
  cathedral: mood([50, 57, 60, 65, 69], [43, 55, 59, 62, 69], .50, .16, .16, .10, .05, .35, 'moss'),
  gardens: mood([43, 55, 59, 64, 69], [48, 55, 60, 64, 67], .65, .36, .30, .10, .35, .55, 'grass'),
  shallows: mood([41, 53, 57, 64, 71], [48, 55, 59, 64, 67], .55, .24, .40, .70, 0, .30, 'sand'),
  white: mood([57, 64, 69, 76, 76], [52, 64, 71, 76, 76], .12, .02, .80, 0, 0, 0, 'snow'),
  basin: mood([45, 52, 57, 60, 62], [38, 50, 57, 60, 65], .45, .06, .50, 0, .25, 0, 'sand'),
  dark: mood([33, 45, 45, 52, 52], [33, 45, 45, 52, 52], 0, 0, .14, 0, 0, 0, 'stone'),
  bloom: mood([48, 55, 59, 64, 67], [41, 53, 60, 64, 69], .90, .50, .20, .15, .60, 0, 'moss'),
  ladder: mood([43, 50, 59, 62, 67], [45, 52, 60, 64, 67], .50, .16, .25, .05, .70, 0, 'grass'),
  shore: mood([41, 53, 60, 64, 67], [48, 55, 60, 64, 72], .85, .30, .35, .90, 0, .80, 'sand'),
}
const FOOT:Record<Underfoot, [number, number, number, number]> = {grass: [1500, .7, .10, .30], moss: [700, .6, .13, .26], sand: [2600, .8, .11, .20], snow: [1900, 1.6, .16, .42], stone: [2100, 1.4, .05, .24]}          // where in the noise, how narrow, how long, how loud

/** Where one is, and what makes a sound around. at: null if it is far away. */
export type Ear = {position:Vec, ahead:Vec, moment:Moment, where:(place:string) => Vec | null}

export class Sound {
  readonly ctx:BaseAudioContext
  /** Everything that was played, for a test: name and time. */
  readonly log:[string, number][] = []
  private master:GainNode; private dry:GainNode; private echo:GainNode; private music:GainNode; private noise:AudioBuffer; private bright:AudioBuffer
  private pads:{a:OscillatorNode, b:OscillatorNode, g:GainNode}[] = []
  private padTone:BiquadFilterNode
  private wind:{f:BiquadFilterNode, g:GainNode}; private whistle:{f:BiquadFilterNode, g:GainNode}; private water:{f:BiquadFilterNode, g:GainNode}; private crickets:GainNode; private sleeper:GainNode
  private seed:number; private time = 0; private beat = 0; private walked = 0; private left = false; private spelled = 0; private quiet = 0; private later:{at:number, run:() => void}[] = []; private hopping = 0; private next = {bird: 3, cow: 6, harp: 2, choir: 4}; private loud = 1
  private active = new Map<Placed, {root:GainNode, loops:AudioBufferSourceNode[], tick:(now:number, dt:number) => void}>()
  private ambient:boolean; private placed:boolean; private onlyWhat:PlaceWhat | null
  private lists:{fire:AudioBuffer[], fall:AudioBuffer[], lap:AudioBuffer[], drops:AudioBuffer[]} = {fire: [], fall: [], lap: [], drops: []}

  constructor(ctx:BaseAudioContext, seed = 5, parts:{ambient?:boolean, placed?:boolean, only?:PlaceWhat} = {}) {
    this.ctx = ctx; this.seed = seed; this.ambient = parts.ambient !== false; this.placed = parts.placed !== false; this.onlyWhat = parts.only ?? null; const gain = (to:AudioNode, value = 0) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g }
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.knee.value = 10; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .3; limit.connect(ctx.destination)
    this.master = gain(limit, .8); this.dry = gain(this.master, 1); const room = ctx.createConvolver(); room.buffer = this.space(2.4); room.connect(gain(this.master, .55)); this.echo = gain(room, 1); this.music = gain(this.dry, 1); const more = gain(this.echo, .5); this.music.connect(more)
    // Four seconds of noise, a little darker than white noise. Wind, water and steps are cut out of it.
    const n = Math.floor(4 * ctx.sampleRate), noise = this.noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0); let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = this.roll() * 2 - 1; a = .985 * a + .12 * w; b = .8 * b + .25 * w; d[i] = .55 * a + .5 * b + .12 * w }
    for (let i = 0; i < 2000; i++) d[i] = mix(d[n - 2000 + i], d[i], i / 2000)                       // the end goes over into the beginning
    // A second noise with more air in it, for what is bright: embers, spray, steam. The first one is too dark to carry them.
    const bright = this.bright = ctx.createBuffer(1, n, ctx.sampleRate), bd = bright.getChannelData(0); let ba = 0, bb = 0; for (let i = 0; i < n; i++) { const w = this.roll() * 2 - 1; ba = .975 * ba + .13 * w; bb = .55 * bb + .4 * w; bd[i] = .3 * ba + .55 * bb + .55 * w }
    for (let i = 0; i < 2000; i++) bd[i] = mix(bd[n - 2000 + i], bd[i], i / 2000)
    // The sounds of the library are lists of numbers. They are made here, before anybody walks, and never while a step is taken.
    const want = (k:keyof typeof this.lists) => this.placed && (!this.onlyWhat || this.onlyWhat === k)
    if (want('fire')) this.lists.fire = [this.fromList(samplesOf(library.fire({lasts: 11}), 1)), this.fromList(samplesOf(library.fire({lasts: 13}), 2))]
    if (want('fall')) this.lists.fall = [this.fromList(samplesOf(library.brook({wide: 4, lasts: 13}), 1)), this.fromList(samplesOf(library.brook({wide: 2, lasts: 17}), 2))]
    if (want('lap')) this.lists.lap = [this.fromList(samplesOf(library.shore({every: 2.8, lasts: 17}), 1)), this.fromList(samplesOf(library.shore({every: 3.3, lasts: 13}), 2))]
    if (want('drops')) this.lists.drops = [this.fromList(samplesOf(library.drip({every: 1.6, large: 4.5, lasts: 23}), 1)), this.fromList(samplesOf(library.drip({every: 2.2, large: 3.2, lasts: 19}), 2))]
    const bed = (type:BiquadFilterType, f:number, q:number, skip:number) => { const s = ctx.createBufferSource(), filter = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; filter.type = type; filter.frequency.value = f; filter.Q.value = q; s.connect(filter); const g = gain(this.dry); filter.connect(g); s.start(0, skip); return {f: filter, g} }
    this.wind = bed('bandpass', 380, .6, 0); this.whistle = bed('bandpass', 1100, 14, 1.3); this.water = bed('bandpass', 800, .45, 2.1); this.sleeper = bed('lowpass', 150, .8, 3).g
    const c = ctx.createBufferSource(); c.buffer = this.evening(); c.loop = true; this.crickets = gain(this.dry); c.connect(this.crickets); c.start()
    this.padTone = ctx.createBiquadFilter(); this.padTone.type = 'lowpass'; this.padTone.frequency.value = 700; this.padTone.connect(this.music)
    for (let i = 0; i < 5; i++) { const g = gain(this.padTone), voice = (cents:number) => { const o = ctx.createOscillator(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = hertz(MOODS.hollow.chords[0][i]); o.detune.value = cents; o.connect(g); o.start(); return o }; this.pads.push({a: voice(-5 - i), b: voice(5 + i), g}) }
  }
  private roll() { this.seed = this.seed + 0x6d2b79f5 | 0; let t = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  /** How a large open place answers: noise that fades, and gets darker while it does. */
  private space(seconds:number) {
    const {sampleRate} = this.ctx, n = Math.floor(seconds * sampleRate), out = this.ctx.createBuffer(2, n, sampleRate)
    for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / sampleRate, k = Math.exp(-2.2 * t) * .8 + .03; low += (this.roll() * 2 - 1 - low) * k; d[i] = low * Math.exp(-2.5 * t) * Math.min(1, t / .02) * .6 } }
    return out
  }
  /** Three crickets, each with a tone and a pace of its own. */
  private evening() {
    const {sampleRate} = this.ctx, n = 6 * sampleRate, out = this.ctx.createBuffer(2, n, sampleRate)
    for (const [f, every, side, first] of [[3950, .75, .2, 0], [4420, 1, .85, .31], [4810, 1.5, .5, .7]]) for (let t0 = first; t0 < 5.7; t0 += every) for (let p = 0; p < 4; p++) { const from = Math.floor((t0 + p * .041) * sampleRate), long = Math.floor(.026 * sampleRate); for (let i = 0; i < long && from + i < n; i++) { const v = Math.sin(2 * Math.PI * f * i / sampleRate) * Math.sin(Math.PI * i / long) * .12; out.getChannelData(0)[from + i] += v * (1 - side); out.getChannelData(1)[from + i] += v * side } }
    return out
  }
  set volume(v:number) { this.loud = v; this.master.gain.setTargetAtTime(.8 * v, this.ctx.currentTime, .1) }

  // ---------------------------------------------------------------- single sounds
  /** A place in the world. Without one, a sound is simply there. */
  private from(at:Vec | null, near = 3):GainNode {
    const g = this.ctx.createGain(); if (!at) { g.connect(this.dry); g.connect(this.echo); return g }
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = 1; p.positionX.value = at[0]; p.positionY.value = at[1]; p.positionZ.value = at[2]; g.connect(p); p.connect(this.dry); const far = this.ctx.createGain(); far.gain.value = .7; p.connect(far); far.connect(this.echo); return g
  }
  /** One tone: up in `rise` seconds, away in about `fall`. to: the frequency it glides to. */
  private tone(to:AudioNode, f:number, when:number, peak:number, rise:number, fall:number, {type = 'sine' as OscillatorType, glide = 0, over = 0, hold = 0} = {}) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, when); if (glide) o.frequency.exponentialRampToValueAtTime(glide, when + over)
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + rise); if (hold) g.gain.setValueAtTime(peak, when + rise + hold); g.gain.setTargetAtTime(0, when + rise + hold, fall / 4); o.connect(g); g.connect(to); o.start(when); o.stop(when + rise + hold + fall * 1.8)
  }
  /** A tongue of metal: a clear tone, and a short bright one above it. */
  private pluck(to:AudioNode, key:number, when:number, peak:number, long = 2.4) { const f = hertz(key); this.tone(to, f, when, peak, .004, long); this.tone(to, f * 2.76, when, peak * .22, .002, .28); this.tone(to, f * 5.4, when, peak * .07, .001, .09) }
  /** The voice of the small one: short, round, and with a little bend upwards at the start. */
  private sing(to:AudioNode, key:number, when:number, peak:number, long = .3) { const f = hertz(key); this.tone(to, f * .86, when, peak, .02, long, {glide: f, over: .05, hold: long * .3}); this.tone(to, f * 1.72, when, peak * .24, .02, long * .7, {glide: f * 2, over: .05}) }
  private hiss(to:AudioNode, when:number, f:number, q:number, long:number, peak:number, type:BiquadFilterType = 'bandpass', buffer:AudioBuffer = this.noise) {
    const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = buffer; b.type = type; b.frequency.value = f; b.Q.value = q
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + Math.min(.02, long / 4)); g.gain.setTargetAtTime(0, when + long * .3, long * .25); s.connect(b); b.connect(g); g.connect(to); s.start(when, this.roll() * 3, long * 2); s.stop(when + long * 2)
  }
  private bird(at:Vec, when:number) {
    const to = this.from(at, 6), n = 2 + Math.floor(this.roll() * 4), base = 2100 + 1700 * this.roll(), up = this.roll() < .6; let t = when
    for (let i = 0; i < n; i++) { const f = base * (1 + .16 * (this.roll() - .5)), long = .05 + .07 * this.roll(); this.tone(to, f, t, .10, .008, long * 1.3, {glide: f * (up ? 1.28 : .78), over: long}); t += long + .05 + .05 * this.roll() }
  }
  /** Somebody very large says something, not to anybody in particular. */
  private low(at:Vec, when:number, key = 38, long = 2) {
    const to = this.from(at, 9), mouth = this.ctx.createBiquadFilter(), throat = this.ctx.createBiquadFilter(); mouth.type = 'bandpass'; mouth.frequency.setValueAtTime(240, when); mouth.frequency.linearRampToValueAtTime(520, when + long * .4); mouth.frequency.linearRampToValueAtTime(260, when + long); mouth.Q.value = 2.2; throat.type = 'lowpass'; throat.frequency.value = 260; mouth.connect(to); throat.connect(to)
    const f = hertz(key) * (1 + .1 * (this.roll() - .5)); for (const by of [mouth, throat]) this.tone(by, f * .9, when, by === mouth ? .5 : .3, .25, long * .8, {type: 'sawtooth', glide: f * 1.06, over: long * .4, hold: long * .5})
  }
  private foot(kind:Underfoot | 'water', hurry:boolean) {
    const t = this.ctx.currentTime + .01, g = this.ctx.createStereoPanner(); g.pan.value = this.left ? -.16 : .16; this.left = !this.left; g.connect(this.dry); const k = hurry ? 1.3 : 1
    if (kind === 'water') { this.hiss(g, t, 520, .7, .22, .34 * k); this.hiss(g, t + .06, 1500, .8, .30, .16 * k); this.tone(g, 260 + 80 * this.roll(), t + .09, .05, .01, .12, {glide: 520, over: .1}); return }
    const [f, q, long, loud] = FOOT[kind]; this.hiss(g, t, f * (.9 + .2 * this.roll()), q, long, loud * k); this.hiss(g, t, 130, .7, .07, .30 * k, 'lowpass'); if (kind === 'snow') for (let i = 1; i < 4; i++) this.hiss(g, t + .03 * i + .015 * this.roll(), 2600 + 900 * this.roll(), 3, .03, .20)
  }

  // ---------------------------------------------------------------- what the story does
  play({tone, at}:Happening, ear:Ear) {
    if (!tone) return
    const t = this.ctx.currentTime + .03, spot:Vec | null = at ? [at.x, ear.position[1] - 1.1, at.z] : null; this.log.push([tone, this.time]); const small = () => this.from(spot, 2.2)
    const does:Record<Tone, () => void> = {
      wake: () => { const to = small(); this.sing(to, 79, t, .10, .5); THEME.forEach((k, i) => this.sing(to, k + 12, t + 1.1 + .34 * i, .20, i === 3 ? .8 : .26)) },
      chirp: () => { const to = small(), k = this.roll() < .5 ? [79, 84] : [81, 84]; k.forEach((k, i) => this.sing(to, k, t + .15 * i, .13, .18)) },
      ask: () => { const to = small(); [79, 81, 88].forEach((k, i) => this.sing(to, k, t + .17 * i, .15, i === 2 ? .4 : .16)) },
      // It starts to sing, and is cut off. Then all music is gone.
      snuff: () => { const to = small(); this.sing(to, 79, t, .18, .2); this.sing(to, 81, t + .3, .16, .16); this.tone(to, hertz(84), t + .58, .12, .02, .5, {glide: hertz(60), over: .55}); this.hiss(this.from(spot, 3), t + .62, 300, .6, .9, .5, 'lowpass'); this.quiet = 1 },
      back: () => { const to = small(); [79, 81, 84, 88].forEach((k, i) => this.sing(to, k, t + .36 * i, .24, i === 3 ? 1.1 : .28)); this.quiet = 0 },
      // First a few, then all of them, each when it has woken up.
      crowd: () => {
        const {position: [x, y, z]} = ear
        for (let i = 0; i < 26; i++) { const a = this.roll() * 6.28, r = 4 + 16 * this.roll(), start = .4 + 11 * (i / 26) ** .8 + .5 * this.roll(), high = this.roll() < .4 ? 12 : this.roll() < .3 ? 24 : 0; this.soon(start, () => { const to = this.from([x + r * Math.sin(a), y + 2 * this.roll(), z + r * Math.cos(a)], 3), now = this.ctx.currentTime + .02, pace = .3 + .08 * this.roll(); (i % 3 === 2 ? ANSWER : THEME).forEach((k, j) => this.sing(to, k + high, now + pace * j, .07, j === 3 ? .8 : .24)) }) }
      },
      giant: () => { const to = this.from(spot, 14); this.hiss(to, t, 90, .7, 5, .4, 'lowpass'); THEME.forEach((k, i) => this.soon(2.5 + 1.9 * i, () => { const now = this.ctx.currentTime + .02, f = hertz(k - 24); this.tone(to, f, now, .17, .5, 2.6, {hold: .9}); this.tone(to, f * 2, now, .07, .7, 2.2, {type: 'triangle', hold: .7}); this.tone(to, f / 2, now, .12, .4, 2.8, {hold: .9}) })); this.soon(10.5, () => { for (let i = 0; i < 9; i++) this.soon(i * .4 * this.roll() + i * .3, () => this.bird(this.around(ear, 26, 12), this.ctx.currentTime + .02)) }) },
      chapter: () => { const {a, b, t: k} = landsAt(ear.moment.part), chord = MOODS[(k < .5 ? a : b).id].chords[0]; const to = this.from(null); chord.slice(1).forEach((key, i) => this.pluck(to, key + 12, t + .5 + .16 * i, .05, 3.6)) },
    }
    does[tone]()
  }
  private soon(seconds:number, run:() => void) { this.later.push({at: this.time + seconds, run}) }
  private around({position: [x, y, z]}:Ear, far:number, high:number):Vec { const a = this.roll() * 6.28, r = far * (.4 + .6 * this.roll()); return [x + r * Math.sin(a), y + high * this.roll(), z + r * Math.cos(a)] }

  // ---------------------------------------------------------------- sounds that stand somewhere
  /** A loop of noise through a filter, with a gain of its own. Only a source that is close gets one of these. */
  private loopTo(to:AudioNode, type:BiquadFilterType, f:number, q:number, gain:number, when:number, buffer:AudioBuffer = this.noise) {
    const ctx = this.ctx, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = gain; s.connect(b); b.connect(g); g.connect(to); s.start(when, this.roll() * 3); return {s, b, g}
  }
  /** A library list is at 48000 numbers in a second; bring it to the rate of this context. */
  private fromList(data:Float32Array) {
    const rate = this.ctx.sampleRate, k = rate / 48000, n = Math.max(1, Math.floor(data.length * k)), b = this.ctx.createBuffer(1, n, rate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) { const x = i / k, j = Math.floor(x), f = x - j; d[i] = (data[j] ?? 0) * (1 - f) + (data[j + 1] ?? 0) * f }
    return b
  }
  /** One of the library lists, looped from a point of its own, so that two of them never meet in the same place twice. */
  private loopList(to:AudioNode, b:AudioBuffer, gain:number, when:number) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = gain; s.connect(g); g.connect(to); s.start(when, this.roll() * b.duration); return {s, g}
  }
  /** The chord that sounds at a place, and has done for the last breath of the music. */
  private chordAt(part:number) { const {a, b, t} = landsAt(part), M = MOODS[(t < .5 ? a : b).id]; return M.chords[Math.floor(this.time / 22) % 2] }
  private begin(p:Placed, when:number) {
    const root = this.from(p.at, p.near); root.gain.setValueAtTime(0, when); root.gain.linearRampToValueAtTime(p.loud, when + .18)
    if (p.what === 'fire') return this.fire(root, when)
    if (p.what === 'fall') return this.fall(root, when)
    if (p.what === 'lap') return this.lap(root, when)
    if (p.what === 'drops') return this.drops(p, root, when)
    if (p.what === 'tea') return this.tea(root, when)
    return this.voices(p, root, when)
  }
  private retire(p:Placed, a:{root:GainNode, loops:AudioBufferSourceNode[], tick:(now:number, dt:number) => void}, now:number) {
    this.active.delete(p); a.root.gain.cancelScheduledValues(now); a.root.gain.setTargetAtTime(0, now, .08)
    this.soon(.45, () => { for (const s of a.loops) { try { s.stop() } catch { /* already ended */ } } try { a.root.disconnect() } catch { /* already gone */ } })
  }
  /** A fire, from the library of this world: a low breath of burning air with small stones that burst in it, in uneven clusters. Two lists of different length (10.6 and 12.6 seconds) start at different points, so the two never return together for minutes. */
  private fire(root:GainNode, when:number) {
    const a = this.loopList(root, this.lists.fire[0], .14, when), b = this.loopList(root, this.lists.fire[1], .11, when)
    return {root, loops: [a.s, b.s], tick: () => {}}
  }
  /** Falling water, from the library: two wide brooks with large drops, of different length and begun at different points. Thousands of bubbles close under the water, so nothing repeats like a recording. */
  private fall(root:GainNode, when:number) {
    const a = this.loopList(root, this.lists.fall[0], .10, when), b = this.loopList(root, this.lists.fall[1], .08, when)
    return {root, loops: [a.s, b.s], tick: () => {}}
  }
  /** Water that laps against the arches, from the library: small waves, each drawing breath and running out in bubbles. Two lists of different length keep the waves from falling into a rhythm. */
  private lap(root:GainNode, when:number) {
    const a = this.loopList(root, this.lists.lap[0], .16, when), b = this.loopList(root, this.lists.lap[1], .14, when)
    return {root, loops: [a.s, b.s], tick: () => {}}
  }
  /** Drops from high crowns into stillness, from the library: bubbles of air that close under the water and ring as they rise. Two lists of different length and large drops of different size keep them sparse and uneven. */
  private drops(p:Placed, root:GainNode, when:number) {
    const a = this.loopList(root, this.lists.drops[0], .38, when), b = this.loopList(root, this.lists.drops[1], .32, when)
    return {root, loops: [a.s, b.s], tick: () => {}}
  }
  /** A cup of tea that is still hot is almost nothing: a thin, high, wavering hiss of steam escaping the rim (band noise above four thousand swings), with no stable pitch, and now and then a tiny tick as the cup or the leaves cool. It is meant to be heard only at arm's length. */
  private tea(root:GainNode, when:number) {
    const steam = this.loopTo(root, 'bandpass', 5200, 1.5, .215, when, this.bright), thin = this.loopTo(root, 'highpass', 6500, .8, .078, when, this.bright), loops = [steam.s, thin.s]; let drift = when, next = when + 2.8 + 4 * this.roll()
    return {root, loops, tick: (now:number) => {
      if (now >= drift) { drift = now + .45 + 1.2 * this.roll(); steam.b.frequency.setTargetAtTime(4500 + 1900 * this.roll(), now, .7); steam.g.gain.setTargetAtTime(.107 + .129 * this.roll(), now, .6); thin.g.gain.setTargetAtTime(.043 + .064 * this.roll(), now, .5) }
      while (now >= next) { this.hiss(root, next, 3400 + 2800 * this.roll(), 4, .02, .172 + .129 * this.roll(), 'bandpass', this.bright); next = now + 3.5 + 5.5 * this.roll() }
    }}
  }
  /** One syllable behind a door: a voiced hump around a chord tone, coloured by a vowel filter, and sometimes a soft consonant of noise. */
  private syllable(to:AudioNode, f:number, when:number, dur:number, peak:number, unvoiced:boolean) {
    const ctx = this.ctx, o = ctx.createOscillator(), form = ctx.createBiquadFilter(), g = ctx.createGain(), f1 = 250 + 330 * this.roll(), f2 = 420 + 360 * this.roll()
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (.93 + .12 * this.roll()), when); o.frequency.linearRampToValueAtTime(f * (.92 + .16 * this.roll()), when + dur * .55); o.frequency.linearRampToValueAtTime(f * (.86 + .18 * this.roll()), when + dur)
    form.type = 'bandpass'; form.frequency.setValueAtTime(f1, when); form.frequency.linearRampToValueAtTime(f2, when + dur); form.Q.value = 1.3
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + Math.min(.025, dur * .3)); g.gain.setValueAtTime(peak * .8, when + dur * .65); g.gain.linearRampToValueAtTime(0, when + dur)
    o.connect(form); form.connect(g); g.connect(to); o.start(when); o.stop(when + dur + .02)
    if (unvoiced) this.hiss(to, when, 320 + 520 * this.roll(), 1.4, dur * .5, peak * .55)
  }
  /** People behind a closed door: several low voices talking in short syllables. The door closes a low pass over all of it (about 550 Hz), so one hears only rhythm and the colour of vowels, never a word.
   * Every syllable is tuned to a chord tone of the place, a little lower than the music; the phrases overlap now and then, pause, and never have the same length twice. */
  private voices(p:Placed, root:GainNode, when:number) {
    const door = this.ctx.createBiquadFilter(); door.type = 'lowpass'; door.frequency.value = 560; door.Q.value = .6; door.connect(root)
    let next = when + .5 + 1.6 * this.roll(); const loops:AudioBufferSourceNode[] = []
    return {root, loops, tick: (now:number) => {
      while (now >= next) {
        const chord = this.chordAt(p.part).slice(0, 4), start = next, n = 3 + Math.floor(this.roll() * 4), extra = this.roll() < .65; let t = start
        for (let i = 0; i < n; i++) { const dur = .10 + .17 * this.roll(); this.syllable(door, hertz(chord[Math.floor(this.roll() * chord.length)] + (this.roll() < .35 ? 12 : 0)), t, dur, .022 + .016 * this.roll(), this.roll() < .22); t += dur + .04 + .14 * this.roll() }
        if (extra) { let t2 = start + .14 + .55 * this.roll(); const m = 2 + Math.floor(this.roll() * 3); for (let i = 0; i < m; i++) { const dur = .11 + .16 * this.roll(); this.syllable(door, hertz(chord[Math.floor(this.roll() * chord.length)]), t2, dur, .018 + .015 * this.roll(), this.roll() < .18); t2 += dur + .05 + .11 * this.roll() } t = Math.max(t, t2) }
        next = Math.max(t, start + 1) + 1.1 + 4 * this.roll()
      }
    }}
  }

  // ---------------------------------------------------------------- one step of time
  step(dt:number, ear:Ear) {
    const {ctx} = this, now = ctx.currentTime, {moment} = ear, set = (p:AudioParam, v:number, slow = .5) => p.setTargetAtTime(v, now, slow); this.time += dt
    const {listener: l} = ctx, [x, y, z] = ear.position, [fx, fy, fz] = ear.ahead; if (l.positionX) { set(l.positionX, x, .03); set(l.positionY, y, .03); set(l.positionZ, z, .03); set(l.forwardX, fx, .03); set(l.forwardY, fy, .03); set(l.forwardZ, fz, .03) } else l.setPosition(x, y, z)
    for (const s of this.later.filter(s => s.at <= this.time)) s.run(); this.later = this.later.filter(s => s.at > this.time)
    if (this.ambient) {
    const {a, b, t} = landsAt(moment.part), A = MOODS[a.id], B = MOODS[b.id], of = (k:'pad' | 'plucks' | 'wind' | 'water' | 'crickets' | 'birds') => mix(A[k], B[k], t), M = t < .5 ? A : B
    const {breath, story} = moment, out = story.phase === 'out', asleep = story.phase === 'asleep'; if (out) this.quiet = 1; else if (story.phase !== 'leads') this.quiet = 0
    // Air and water. They breathe with the world.
    const wind = of('wind') * (out ? .8 : 1); set(this.wind.f.frequency, 240 + 420 * breath * (.5 + wind)); set(this.wind.g.gain, .20 * wind * (.3 + .7 * breath * breath)); set(this.whistle.f.frequency, 850 + 520 * breath, .9); set(this.whistle.g.gain, wind > .6 ? .5 * (wind - .6) * breath * breath : 0)
    const wave = .5 + .5 * Math.sin(this.time * .71), sea = clamp((moment.meters - 3560) / 90); set(this.water.g.gain, of('water') * (mix(.05, .025 + .16 * wave ** 3, sea) + (moment.water > .02 ? .04 : 0))); set(this.water.f.frequency, mix(820, 420 + 700 * wave, sea)); set(this.crickets.gain, of('crickets') * .22)
    const giant = ear.where('sleeper'), near = giant ? clamp(1 - (Math.hypot(giant[0] - x, giant[2] - z) - 14) / 34) : 0; set(this.sleeper.gain, near * (.03 + .16 * (.5 + .5 * Math.sin(.5 * this.time)) ** 2), .3)
    // The long chords: another one with every second breath.
    const chord = M.chords[Math.floor(this.time / 22) % 2], still = 1 - this.quiet, high = of('pad') * still * (asleep ? .5 : 1) * (story.phase === 'morning' ? 1.15 : 1); set(this.padTone.frequency, 420 + 900 * high * (.5 + .5 * breath), .8)
    this.pads.forEach(({a: o, b: p, g}, i) => { const f = hertz(chord[i]); set(o.frequency, f, .5 + .12 * i); set(p.frequency, f, .5 + .12 * i); set(g.gain, high * (i < 2 ? .060 : .034) * (.62 + .38 * Math.sin(this.time * .57 * (1 + .13 * i) + i * 2)), this.quiet ? .25 : 1.6) })
    // Single notes, on a slow beat: twenty for each breath. Sometimes they are the beginning of the theme.
    this.beat += dt / .55; if (this.beat >= 1) { this.beat %= 1; if (!this.quiet && !asleep && this.roll() < of('plucks')) { const to = this.from(null), at = now + .03, loud = .045 + .035 * this.roll(); if (this.roll() < .13) THEME.slice(0, 2 + Math.floor(this.roll() * 3)).forEach((k, i) => this.pluck(to, k, at + .55 * i, loud)); else this.pluck(to, chord[1 + Math.floor(this.roll() * 4)] + (this.roll() < .45 ? 12 : 24), at, loud) } }
    // Who is there.
    const {next} = this; for (const k of Object.keys(next) as (keyof typeof next)[]) next[k] -= dt
    if (next.bird < 0) { const many = of('birds'); next.bird = .8 + 5 * this.roll() / Math.max(.15, many); if (this.roll() < many) this.bird(this.around(ear, 30, 9), now + .03) }
    const herd = ear.where('herd') ?? ear.where('shore herd'); if (next.cow < 0) { next.cow = 7 + 16 * this.roll(); if (herd) this.low(herd, now + .03, 36 + 3 * this.roll(), 1.6 + this.roll()); else { const big = ear.where('old one') ?? ear.where('porter') ?? ear.where('raincarriers'); if (big) this.low(big, now + .03, 31, 2.8) } }
    const harp = ear.where('note'); if (next.harp < 0) { next.harp = .5 + 2.6 * this.roll(); if (harp && breath > .45) this.pluck(this.from([harp[0], harp[1] + 3, harp[2]], 14), [45, 52, 57, 59, 64, 69][Math.floor(this.roll() * 6)], now + .03, .085 * breath, 5) }
    const choir = ear.where('choir'); if (next.choir < 0) { next.choir = 5.5; if (choir) for (const k of [0, 2, 3]) { const to = this.from([choir[0], choir[1] + 4, choir[2]], 12); this.tone(to, hertz(chord[k] + 12), now + .05 + .3 * k, .045, 1.4, 2.6, {type: 'triangle', hold: 1.2}) } }
    // Steps. In the dark, each of them is the next note of the theme.
    this.walked += moment.speed * dt; if (this.walked > .74 && moment.speed > .25) {
      this.walked = 0; this.foot(moment.water > .02 ? 'water' : M.underfoot, moment.speed > 2.2)
      if (out) { const all = [...THEME, ...ANSWER], key = all[this.spelled++ % all.length] - 12; const to = this.from(null); this.pluck(to, key, now + .03, .030, 2.8); this.tone(to, hertz(key - 12), now + .03, .014, .05, 1.8) }
    } else if (moment.speed < .1) this.walked = Math.min(this.walked, .5)
    if (!out) this.spelled = 0
    // The small feet beside one's own.
    const {wick} = story, d = Math.hypot(wick.x - x, wick.z - z); if (wick.hop < .03 && this.hopping >= .03 && d < 12) this.hiss(this.from([wick.x, y - 1.5, wick.z], 1.6), now + .01, 3200, 2, .025, .22); this.hopping = wick.hop
    }
    // Sounds that stand somewhere. Far sources are only a subtraction; only within about sixty meters do they get nodes.
    if (this.placed) for (const p of PLACED) { if (this.onlyWhat && p.what !== this.onlyWhat) continue; const dx = p.at[0] - x, dz = p.at[2] - z, close = dx * dx + dz * dz < 3600, act = this.active.get(p); if (close) { const one = act ?? this.begin(p, now); if (!act) this.active.set(p, one); one.tick(now, dt) } else if (act) this.retire(p, act, now) }
  }
}
