// Whoever wants to hear a scene. This file knows who has a voice, where they are, and where the ears are: with the camera. It makes the lists, asks the walls, and sends orders to the ears.
import { samplesOf, treeOf, chancy, RATE } from './sound.js'
import { Ears } from './ears.js'
import { Walls, screen } from './walls.js'
import { USUAL, usualPlace } from './tongues.js'
import { step } from './voices.js'
import { stateOf, kindOf, random, resolve, reader } from './core.js'
import { lap } from './watch.js'

// ---------------------------------------------------------------- the loudspeaker

// #region loudspeaker
// One loudspeaker for the whole page. A browser lets a page sound only after somebody has clicked, so nothing here runs before that.
const speaker = { context: null, orders: [], state: 'off', news: null }
export async function wake() {
  if (speaker.waking) { speaker.context?.resume?.(); return speaker.waking }
  const Kind = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!Kind) { speaker.state = 'this browser has no sound'; return false }
  let context; try { context = new Kind({ sampleRate: RATE, latencyHint: 'interactive' }) } catch { context = new Kind() } speaker.context = context; context.resume?.()
  return speaker.waking = (async () => {
    try {
      await context.audioWorklet.addModule(new URL('./sounder.js', import.meta.url).href); const node = speaker.node = new AudioWorkletNode(context, 'ears', { numberOfInputs: 0, outputChannelCount: [2] })
      node.port.onmessage = ({ data }) => { speaker.news = data }; node.connect(context.destination); speaker.post = orders => node.port.postMessage(orders); speaker.state = 'a thread of its own'
    } catch (e) {          // where the page may not start such a thread, the same program runs in between the pictures. Then a slow picture can be heard
      const ears = new Ears(context.sampleRate), node = speaker.node = context.createScriptProcessor(2048, 0, 2); node.onaudioprocess = ({ outputBuffer: b }) => ears.fill(b.getChannelData(0), b.getChannelData(1))
      node.connect(context.destination); speaker.post = orders => ears.take(orders); speaker.state = 'between the pictures'; speaker.why = e.message
    }
    speaker.post(speaker.orders.splice(0)); return true
  })()
}
let tape = null
// How loud everything is, as the visitor likes it. 1 is usual.
export const volume = { of: 1, set(v) { volume.of = v; say(['loud', 1]) } }
export const say = (...orders) => { if (volume.of !== 1) orders = orders.map(o => o[0] === 'loud' ? ['loud', o[1] * volume.of] : o); if (tape) { tape.take(orders); orders = orders.filter(o => o[0] === 'list') } if (!orders.length) return; if (speaker.post) speaker.post(orders); else if (speaker.orders.length < 4000) speaker.orders.push(...orders) }
export const sounding = () => speaker
// #endregion

// #region tape
// A film is not made in the time that it shows, so the loudspeaker cannot play along. For a film there is a second pair of ears, here in the page. It gets all orders in place of the first one, and is asked for as much sound as each picture lasts.
export function taped(ear) {
  if (!ear.on || tape) return null
  const ears = new Ears(RATE), known = new Set(), { walls } = ear; let owed = 0; speaker.post?.([['loud', 0]])
  tape = { take(orders) { for (const [word, , how] of orders) if (word === 'start' && !known.has(how.list) && !ears.shelf.has(how.list)) { const row = [...shelf.values()].find(r => r.key === how.list); if (row?.make) ears.take([['list', row.key, row.make(), row.round]]); known.add(how.list) } ears.take(orders) } }
  ear.begin(walls)
  return {
    // So many seconds more, as two lists of numbers: for the left and for the right ear.
    more(seconds) { owed += seconds * RATE; const n = Math.floor(owed + 1e-6), L = new Float32Array(n), R = new Float32Array(n); owed -= n; ears.fill(L, R); return [L, R] },
    end() { if (!tape) return; tape = null; speaker.post?.([['silence'], ['loud', 1]]); ear.begin(ear.walls) },
  }
}
// The sound that is running, as a stream, for a browser that films only what happens on the screen.
export function streamed() { const { context, node } = speaker; if (!context?.createMediaStreamDestination || !node) return null; const out = context.createMediaStreamDestination(); node.connect(out); return out.stream }
// #endregion

// ---------------------------------------------------------------- the shelf of lists

// The same sound is made once, and then its list lies on the shelf. Two sounds are the same if their programs are.
const shelf = new Map(), names = new WeakMap()
// Two lambdas can read the same and still do something else, such as t => Math.sin(tone * t) with another tone. So each of them is also asked a few times, and its answers belong to the name.
const PROBES = Array.from({ length: 24 }, (_, i) => (i * .618034 + .013) % 1)
const tried = f => { const rng = random('name of a sound'), self = {}; try { return PROBES.map((k, j) => { const v = f({ t: 20 * k * k, k, x: PROBES[(j * 7 + 5) % 24], i: Math.floor(48000 * k), n: 48000, rng, self }); return typeof v === 'number' ? +v.toPrecision(7) : ArrayBuffer.isView(v) ? text(v) : typeof v }).join() } catch { return 'no answer' } }          // a list that somebody works out later belongs to the name as well. Otherwise all such sounds are one
const text = v => typeof v === 'function' ? `${v} ${tried(v)}` : ArrayBuffer.isView(v) ? `${v.length} ${PROBES.map(k => v[Math.floor(k * v.length)])}` : Array.isArray(v) ? `[${v.map(text)}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, w]) => k + text(w))}}` : String(v)
export const nameOf = sound => { if (!names.has(sound)) names.set(sound, `${text(treeOf(sound))} ${stateOf(sound).forever}`); return names.get(sound) }
// Whoever asks for another version of a sound without chance gets the same list.
export function shelved(sound, seed = 1) {
  if (!chancy(treeOf(sound))) seed = 1; const key = `${nameOf(sound)} ${seed}`; let row = shelf.get(key)
  if (!row) { const data = samplesOf(sound, seed); shelf.set(key, row = { key: `s${made++}`, size: data.length, seconds: data.length / RATE, round: stateOf(sound).forever !== false, make: () => samplesOf(sound, seed) }); say(['list', row.key, data, row.round]) } row.used = visits; return row
}
let made = 0, visits = 0
// A long list has some millions of numbers. If all of them together are more than so many, the ones that no scene has needed for the longest time go.
const ROOM = 24e6
function tidy() { visits++; let all = 0; for (const r of shelf.values()) all += r.size; for (const [key, r] of [...shelf].sort((a, b) => a[1].used - b[1].used)) { if (all < ROOM || r.used >= visits - 1) break; all -= r.size; shelf.delete(key); say(['drop', r.key]) } }
// What sounds all the time has to go round, also if nobody has said so.
const steady = sound => kindOf(sound) === 'sound' && stateOf(sound).forever === false ? sound.forever() : sound

// #region play
// Hear one sound by itself, as the instruments of the book do. at: where it is, seen from a head that looks ahead. Without it, it is in the middle of the head.
let plays = 0
export function play(sound, how = {}) {
  wake(); Listening.current?.stop(); const row = kindOf(sound) === 'sound' ? shelved(sound, how.seed ?? 1) : given(sound, how.round), id = `play ${plays++}`
  const { head = { at: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, -1] }, tail = null, seed, round, ...rest } = how; say(['tail', tail], ['loud', 1], ['head', head], ['start', id, { list: row.key, at: null, far: 90, late: .02, ...rest }])
  return { id, seconds: row.seconds, move: to => say(['move', id, to]), stop: () => say(['stop', id]) }
}
const given = (data, round) => { const key = `given ${plays}`; say(['list', key, Float32Array.from(data), !!round], ...plays > 40 ? [['drop', `given ${plays - 40}`]] : []); return { key, seconds: data.length / RATE } }
// #endregion

// ---------------------------------------------------------------- a scene

// Ninety-Nine lies under the open sky, so nothing rings for long. But the slopes send back whatever is loud: the bell, the drum, a door, and two sticks of wood. The nearer one answers after half a second, the farther one after a second and a half.
const HALL = { long: 1.5, much: .13, bright: .40, hall: { late: .10, again: [[.52, .16, 1], [1.43, .11, 4]] } }
// #region listening
let count = 0
export class Listening {
  static current = null
  // host has a stage, a graph and a session, and it calls begin() for a new scene and step() for every picture.
  constructor(host) { Object.assign(this, { host, on: false, id: `scene ${count++}` }) }
  start() { if (Listening.current !== this) Listening.current?.stop(); Listening.current = this; this.on = true; wake().then(ok => { if (!ok) this.stop() }); this.begin(); this.host.heard?.(true) }
  // To find out what the walls are, and to work out what the nearest voices need, takes half a second and more. Whoever knows that somebody will listen soon asks for it earlier, while nobody waits: as long as the lift still goes down. It is done piece by piece, and after the helpers have brought what stands there.
  soon() { const { graph } = this.host; if (this.soon_?.graph !== graph) this.soon_ = { graph, done: this.soon__() }; return this.soon_.done }
  async soon__() {
    const { graph, stage } = this.host, s = stage?.settings, rest = () => new Promise(done => setTimeout(done, 20)), idle = () => !this.on && this.host.graph === graph; if (!graph || this.on) return
    try {
      if (s.echo !== false && this.known?.graph !== graph) { await rest(); for (let k = 0; k < 500 && stage.late_?.size && idle(); k++) await rest(); const work = Walls.slowly(graph, s); for (let since = performance.now(); idle();) { const { done, value: walls } = work.next(); if (done) { this.known = { graph, walls }; break } if (performance.now() - since > 25) { await rest(); since = performance.now() } } }
      const { at } = this.head, list = []; graph.each(n => { const v = n.part.voices?.always, sound = kindOf(v) === 'object' ? v.sound : v; if (kindOf(sound) !== 'sound') return; const m = this.middle(n), d = Math.hypot(...at.map((q, k) => q - m[k])); if (d < 1.4 * stateOf(sound).far) list.push([d, steady(sound)]) })
      for (const [, sound] of list.sort((a, b) => a[0] - b[0]).slice(0, 18)) { await rest(); if (!idle()) return; shelved(sound, 1) }
    } catch (e) { console.warn('the sound was not ready:', e.message) }
  }
  stop() { if (!this.on) return; this.on = false; if (Listening.current === this) Listening.current = null; say(...[...this.active?.keys() ?? []].map(id => ['stop', id]), ['tail', null]); this.active = null; if (this.host.session) this.host.session.ear = null; this.host.heard?.(false) }
  // The scene is let go, and nobody has to know any more who had a voice in it.
  leave() { this.stop(); for (const k of ['active', 'voices', 'words', 'todo', 'walls', 'news', 'runs', 'about', 'wholes', 'trod', 'known', 'soon_']) this[k] = null }

  // Who has a voice in this scene?
  // walls: what is known of this scene already, so that nobody has to look for it again.
  begin(walls = null) {
    if (!this.on || !this.host.graph) return; const { graph, session, stage } = this.host, s = stage.settings; if (!tape) tidy(); say(...[...this.active?.keys() ?? []].map(id => ['stop', id]))
    Object.assign(this, { active: new Map(), voices: [], words: new Map(), todo: [], walls: walls ?? (this.known?.graph === graph ? this.known.walls : null), news: [], since: 0, about: null, asked: 0, runs: null, clock: 0, named: 0, rolled: session?.rolled, called: 0 }); this.calls()
    for (const [i, sound] of (s.voices ?? (s.quiet ? [] : usualPlace(s))).entries()) for (let k = 0; k < 3; k++) this.voices.push({ around: k, sound: steady(sound), id: `${this.id} around ${i} ${k}` })
    if (session) session.ear = (node, word, at) => this.hear(node, word, at)
    if (stage.dark && !walls) say(['tail', HALL]); const land = reader(s.ground ?? s.base ?? 0); this.land = (x, z) => land(x, z); if (s.echo !== false && !this.walls) setTimeout(() => { if (this.on && this.host.graph === graph) try { this.walls = new Walls(graph, s) } catch (e) { console.warn('no walls for the sound:', e.message) } }, 250)
  }
  // Where tiles come and go while somebody walks (tiles.js), whoever stands on them comes and goes, too, and all of them have to be asked again. Somebody who was there before keeps his voice, so nothing that sounds begins anew.
  calls() {
    const { graph, stage } = this.host, s = stage.settings, was = new Map(this.voices.filter(v => v.node).map(v => [v.tag, v])), old = this.words, fresh = [], taken = new Set(); this.voices = this.voices.filter(v => !v.node); this.words = new Map()
    graph.each(n => {
      const own = n.part.voices; if (!own && (s.quiet || !USUAL[n.name] || above(n, taken))) return; if (own || USUAL[n.name]) taken.add(n)
      for (const [word, v] of Object.entries(own ?? USUAL[n.name]())) { const { sound, every } = kindOf(v) === 'object' ? v : { sound: v }; if (word === 'always' || word === 'now and then') { const tag = `${n.path} ${word}`; let v_ = was.get(tag); if (v_) v_.node = n; else fresh.push(v_ = { tag, node: n, sound: (word === 'always' ? steady : q => q)(typeof sound === 'function' ? sound(n.context) : sound), own: typeof sound === 'function', usual: !own, every, id: `${this.id} ${this.named++}`, next: null }); this.voices.push(v_) } else { if (!this.words.has(n)) this.words.set(n, new Map()); this.words.get(n).set(word, sound) } }
      if (this.words.get(n)?.has('tread') && !('feet' in (n.self ?? {}))) this.words.get(n).set('walks', old.get(n)?.get('walks') ?? { at: null, far: 0 })
    })
    // In a swarm, each one says something less often. Otherwise forty of them would never stop.
    const many = new Map(); for (const v of this.voices) if (v.usual && v.every) many.set(v.node.name, (many.get(v.node.name) ?? 0) + 1); for (const v of fresh) if (v.usual && v.every) v.every *= Math.max(1, many.get(v.node.name) / 8)
    this.whole(new Set([...this.voices.map(v => v.node), ...this.words.keys()].filter(n => n && !n.slot)))
  }
  // Is there nothing to hear in this scene, and is that no intention? So it is with a single thing on white paper. Then it needs no button.
  get mute() { const { graph, stage } = this.host, s = stage.settings; if (s.quiet || (s.voices ?? usualPlace(s)).length) return false; let any = false; graph.each(n => { any ||= !!(n.part.voices || USUAL[n.name]) }); return !any }
  // Where are the ears? With the camera. Somebody with glasses that know which way he looks can say it himself.
  get head() { if (this.host.head) return this.host.head(); const c = this.host.stage.camera; c.updateMatrixWorld(); const m = c.matrixWorld.elements; return { at: [m[12], m[13], m[14]], right: [m[0], m[1], m[2]], up: [m[4], m[5], m[6]], front: [-m[8], -m[9], -m[10]] } }

  // Where does it sound? In the middle of what one sees of a copy. Its frame can be far from there: all strings of a harp hang in the same frame, and that of a tower lies in its foot. The fourth number is how large it is.
  middle(node) {
    const own = this.ball(node); if (own) return own
    const m = node.matrix, w = this.wholes?.get(node); return w ? [0, 1, 2].map(k => m[k] * w.x + m[k + 4] * w.y + m[k + 8] * w.z + m[k + 12]).concat(w.large) : [m[12], m[13] + .3, m[14], 0]
  }
  // The ball around the shape of one copy.
  ball(node) {
    const [shape, i] = node.slot ?? [], mesh = shape && this.host.stage.meshes.get(shape), g = mesh?.whole ?? mesh?.geometry; if (!g?.attributes.position || !g.attributes.iA) return null
    const { center: c, radius } = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere), o = 4 * i, rows = ['iA', 'iB', 'iC'].map(row => g.attributes[row].array), at = rows.map(q => q[o] * c.x + q[o + 1] * c.y + q[o + 2] * c.z + q[o + 3]); at.push(radius * Math.max(...[0, 1, 2].map(k => Math.hypot(...rows.map(q => q[o + k]))))); return at.every(Number.isFinite) ? at : null
  }
  // Whoever has no shape is put together from pieces. The box around all of them says where its middle is, seen from its frame.
  whole(nodes) {
    const boxes = new Map(); this.host.graph.each(n => { if (!n.slot) return; let b = null; for (let u = n.up; u; u = u.up) if (nodes.has(u)) { b ??= this.ball(n); if (!b) return; const q = boxes.get(u); if (!q) boxes.set(u, [b.slice(0, 3).map(v => v - b[3]), b.slice(0, 3).map(v => v + b[3])]); else for (let k = 0; k < 3; k++) { q[0][k] = Math.min(q[0][k], b[k] - b[3]); q[1][k] = Math.max(q[1][k], b[k] + b[3]) } } })
    this.wholes = new Map([...boxes].map(([n, [a, z]]) => { const m = n.matrix, d = [0, 1, 2].map(k => (a[k] + z[k]) / 2 - m[12 + k]), l = [0, 4, 8].map(c => m[c] ** 2 + m[c + 1] ** 2 + m[c + 2] ** 2 || 1), [x, y, w] = [0, 4, 8].map((c, i) => (m[c] * d[0] + m[c + 1] * d[1] + m[c + 2] * d[2]) / l[i]); return [n, { x, y, z: w, large: Math.hypot(...[0, 1, 2].map(k => z[k] - a[k])) / 2 }] }))
  }
  // The same place for the rays that look for obstacles, but on the side of the ear. Otherwise a tower would hide its own voice.
  facing([x, y, z, large = 0], { at }) { const d = Math.hypot(at[0] - x, at[1] - y, at[2] - z), k = Math.min(large + .3, Math.max(0, d - .5)) / (d || 1); return large ? [x + k * (at[0] - x), y + k * (at[1] - y), z + k * (at[2] - z)] : [x, y, z] }
  // Has this copy a sound for this word? Also asked before anybody listens.
  says(node, word) { return !!(node.part.voices?.[word] ?? (!this.host.stage.settings.quiet && USUAL[node.name]?.()[word])) }
  // The visitor of the large view walks as well, and hears his own steps.
  // Whoever is faster takes longer steps. Left and right take turns, and in a dark hall a step is softer than all other things that one can hear.
  walked(x, y, z, floor = null) {
    if (!this.on || !this.active) return; const p = this.trod ?? { x, z, far: 0, pace: 1.4, t: this.clock, side: 1 }, dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz), dt = this.clock - p.t, { dark } = this.host.stage, t = this.trod = { x, z, far: far > 1 ? 0 : p.far + far, pace: dt > 0 && far < 1 ? p.pace + (Math.min(9, far / dt) - p.pace) * Math.min(1, 4 * dt) : p.pace, t: this.clock, side: p.side }
    if (t.far < (dark ? Math.min(1.3, .52 + .22 * t.pace) : .72)) return; t.far = 0; t.side = -p.side; const w = far > 1e-4 ? .10 * t.side / far : 0; this.news.push({ node: null, word: 'tread', sound: ({ on }) => dark ? step({ on: floor ?? on }).far(2.5 + .45 * Math.min(6, t.pace)) : step({ on: floor ?? on }), at: { x: x - w * dz, y, z: z + w * dx } })
  }

  // Something happens: a signal, a step, a click. at: where, if it is not where he is, and also how loud and how many times as high.
  hear(node, word, at) {
    const sound = this.words?.get(node)?.get(word); if (!sound || this.news.length > 60) return
    const made = this.host.session.made; if (made !== undefined) { const key = `${node.path} ${word} ${made}`; if ((this.heard ??= new Set()).has(key)) return; this.heard.add(key); if (this.heard.size > 400) this.heard = new Set([...this.heard].slice(200)) }          // a shared world goes back and takes some steps again. Nobody hears them twice
    const [x, y, z, large] = at ? [at.x, at.y, at.z, at.large ?? 0] : this.middle(node); this.news.push({ node, word, sound, at: { x, y, z, large, loud: at?.loud, higher: at?.higher } })
  }
  // One of them begins. Each time it is another version of the sound, a little higher or lower.
  once({ node, sound: what, at }, head) {
    const sound = typeof what === 'function' ? what({ __proto__: node?.context, at, on: this.groundAt(at), self: node?.self }) : what; if (kindOf(sound) !== 'sound') return
    const s = stateOf(sound), p = [at.x, at.y + .1, at.z, at.large ?? 0], d = Math.hypot(p[0] - head.at[0], p[1] - head.at[1], p[2] - head.at[2]); if (d > 1.3 * s.far || this.active.size > 90) return
    const n = this.asked++, rng = random(`${node?.path} ${n}`), row = shelved(sound, 1 + Math.floor(rng(4))), own = (random('voice ' + node?.path)() - .5) * 2, id = `${this.id} once ${n}`, late = rng(.02), higher = (at.higher ?? 1) * 2 ** (s.vary * 2 * (own + .5 * (rng() - .5)))
    this.active.set(id, { sound, node, once: true, until: this.clock + (row.seconds / higher + d / 343 + 3), at: p, far: s.far }); say(['start', id, { list: row.key, at: p, far: s.far, late, higher, loud: at.loud ?? 1, ...this.veil(p, head) }]); if (s.far > 24 && this.walls) this.ask(id, p)
  }
  // What does a foot come down on?
  groundAt({ x, y, z }) {
    const s = this.host.stage.settings, tint = String(s.tint?.[0] ?? ''), palette = String(s.palette ?? ''); if (s.water !== null && y < s.water + .04) return 'water'; if (s.trail && reader(s.trail)(x, z) > .5) return 'gravel'
    return /snow|ice|frost/i.test(tint + palette) ? 'snow' : /sand|dust|dune|ochre|clay/i.test(tint) ? 'sand' : /stone|slate|rock|bone/i.test(tint) ? 'stone' : /plate|steel|iron/i.test(tint) ? 'metal' : 'moss'
  }
  // How much of it comes through what stands in between?
  veil(p, head) { return this.walls ? screen(this.walls.detour(head.at, this.facing(p, head))) : {} }
  // What do the walls send back? That takes a few thousandths of a second, so it is done a little at a time, one question after the other.
  ask(id, from) { (this.runs ??= []).push({ id, from, run: null }); if (this.runs.length > 6) this.runs.splice(1, 1) }
  answer(ms) {
    const end = performance.now() + ms; while (this.walls && this.runs?.length && performance.now() < end) {
      const q = this.runs[0]; q.run ??= this.walls.answers(this.facing(q.from, this.head), this.head.at, { rays: 200, seed: 1 + this.asked % 7, own: q.own }); const { done, value } = q.run.next(); if (!done) continue
      this.runs.shift(); if (q.own) { this.room = value; say(['tail', this.host.stage.dark ? { ...HALL, long: Math.max(HALL.long, value.long), much: Math.min(.55, HALL.much + .18 * (1 - value.open) ** .5) } : value.open > .985 ? null : { long: Math.max(.2, value.long), much: Math.min(.5, .32 * (1 - value.open) ** .5), bright: .5 }]) } else if (this.active.has(q.id)) say(['move', q.id, { echoes: value.echoes }])
    }
  }
  step(dt) {
    if (!this.on || !this.active) return; const t0 = performance.now(), { session, stage } = this.host, head = this.head, orders = [['head', head]]; this.clock += dt; this.seen = t0; if (this.muted) { this.muted = false; orders.push(['loud', 1]) }
    if (session && session.rolled !== this.rolled && this.clock - this.called > .5) { this.rolled = session.rolled; this.called = this.clock; this.calls() }
    // Whoever never stops. The nearest and loudest of them get a voice of their own.
    const place = v => { const { node } = v; if (v.around !== undefined) { const a = v.around * 2.1 + .4; return [head.at[0] + 14 * Math.sin(a), head.at[1] + 3, head.at[2] + 14 * Math.cos(a)] } return this.middle(node) }, rows = this.voices.map(v => { const s = stateOf(v.sound), at = place(v), d = Math.hypot(at[0] - head.at[0], at[1] - head.at[1], at[2] - head.at[2]); return { v, s, at, d, rank: s.far / Math.max(1, d) } })
    const steady = rows.filter(r => !r.v.every && r.d < 1.4 * r.s.far * (this.active.has(r.v.id) ? 1.1 : 1)).sort((a, b) => b.rank - a.rank).slice(0, 18), stay = new Set(steady.map(r => r.v.id))
    for (const [id, a] of this.active) if (!a.once && !stay.has(id)) { orders.push(['stop', id]); this.active.delete(id) } else if (a.once && a.until < this.clock) this.active.delete(id)
    this.since++
    steady.forEach(({ v, s, at, d }, i) => {
      const live = Object.fromEntries(Object.entries(s.live).map(([k, how]) => [k, resolve(how, { __proto__: v.node?.context, self: v.node?.self, t: session?.now ?? 0, world: session, walked: stage.walked ?? 0 })])), old = this.active.get(v.id)
      if (!old) { if (performance.now() - t0 > (this.since > 1 ? 12 : 40) && !tape) return; const row = shelved(v.sound, 1 + (v.around ?? 0)), r = random('voice ' + (v.node?.path ?? v.id)); this.active.set(v.id, { at, far: s.far, live, node: v.node }); orders.push(['start', v.id, { list: row.key, at, far: s.far * (v.around === undefined ? 1 : .6), from: v.own ? (session?.now ?? 0) % row.seconds : r(row.seconds), higher: (v.own ? 1 : 2 ** (s.vary * (r() - .5) * 2)) * (live.higher ?? 1), loud: live.loud ?? 1, room: v.around === undefined ? 1 : 0, ...v.around === undefined ? this.veil(at, head) : {} }]); return }
      const moved = Math.hypot(at[0] - old.at[0], at[1] - old.at[1], at[2] - old.at[2]) > .004, changed = Object.entries(live).some(([k, w]) => Math.abs(w - old.live[k]) > .004); if (moved || changed) { orders.push(['move', v.id, { at, ...live }]); Object.assign(old, { at, live }) }
      if (this.walls && v.around === undefined && (this.since + i) % 9 === 0) orders.push(['move', v.id, this.veil(at, head)])
    })
    // Whoever says something now and then.
    for (const { v, at, d, s } of rows) if (v.every && d < 1.3 * s.far) { const r = v.rng ??= random('now ' + (v.node?.path ?? v.id)); v.next ??= this.clock + r(.3, v.every); if (this.clock > v.next) { v.next = this.clock + v.every * r(.5, 1.6); this.once({ node: v.node, sound: v.sound, at: { x: at[0], y: at[1], z: at[2], large: at[3] } }, head) } }
    // Somebody who has no feet that come down is heard whenever he has gone a step further.
    for (const [node, words] of this.words) { const w = words.get('walks'), { self } = node; if (!w || !self) continue; if ('feet' in self) { words.delete('walks'); continue } const p = self.at, q = w.at; w.at = { x: p.x, z: p.z }; if (!q) continue; const far = Math.hypot(p.x - q.x, p.z - q.z), high = p.y - this.land(p.x, p.z); if (far < 1 && high < .5) w.far += far; if (w.far > .5 * (node.context?.size ?? 1)) { w.far = 0; this.hear(node, 'tread', p) } }
    if (this.news.length) { const list = this.news.splice(0); for (const n of list.sort((a, b) => away(a.at, head.at) - away(b.at, head.at)).slice(0, 12)) this.once(n, head) }
    // A voice that has begun goes on moving with whoever has it.
    for (const [id, a] of this.active) if (a.once && a.node?.self) { const p = a.node.self.at, at = [p.x, a.at[1], p.z]; if (Math.hypot(at[0] - a.at[0], at[2] - a.at[2]) > .01 && Math.hypot(at[0] - a.at[0], at[2] - a.at[2]) < 3) { a.at = at; orders.push(['move', id, { at }]) } }
    // What does the place itself answer? Asked anew whenever the ears have moved by three meters.
    if (this.walls && (!this.about || Math.hypot(...head.at.map((q, k) => q - this.about[k])) > 3)) { this.about = head.at; this.runs = (this.runs ?? []).filter(q => !q.own); this.runs.unshift({ own: true, from: [head.at[0] + .2, head.at[1] - .4, head.at[2] + .1], run: null }) }
    say(...orders); this.answer(tape ? 500 : 3); this.spent = performance.now() - t0; lap('sound')
    this.watch ??= setInterval(() => { if (this.on && !this.muted && !tape && performance.now() - this.seen > 600) { this.muted = true; say(['loud', 0]) } }, 300)          // whoever is not drawn is not heard
  }
  // For whoever wants to know how much there is to do.
  get facts() { return { voices: this.active?.size ?? 0, known: this.voices?.length ?? 0, lists: shelf.size, room: this.room ?? null, news: speaker.news, runs: speaker.state, spent: this.spent ?? 0 } }
}
// #endregion
// Is this node a piece of something that has a voice already?
const above = (n, set) => { for (let q = n.up; q; q = q.up) if (set.has(q)) return true; return false }, away = (p, q) => Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2])
