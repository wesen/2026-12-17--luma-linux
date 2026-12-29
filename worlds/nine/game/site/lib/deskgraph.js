// "What hangs on what": the lines of a night as a drawing. Nobody has drawn it by hand. Every line of the page says what it reads (island.js), and that is all: who comes first, who follows, and what has to be made again if somebody changes a wish.
// While the valley is made ready behind the desk, one line after the other lights up here, because it writes down what it works out and what it can keep.
import { INK, PAPER, RED, SHADE } from './inkpen.js'
import { el, calm } from './lab.js'

// How the lines are called on paper. A line without a name here keeps its own.
const TITLES = {
  sea: 'Water', wind: 'Wind', growth: 'Growth', rhythm: 'Rhythm', giants: 'Large ones', swarms: 'Small ones', years: 'Years', hour: 'Hour', exchanged: 'Exchanges', moved: 'Moved', shape: 'Shape', from: 'Wind from', layout: 'Your plan', chart: 'Chart', plan: 'Plan', rough: 'First ground', marks: 'Spots', rooms: 'Level ground', where: 'Borders', springs: 'Streams', rock: 'Rock', trails: 'Ways',
  finds: 'Small places', wonders: 'Large things', ways: 'Lines', ring: 'Ring', views: 'Views', ground: 'Ground', stood: 'Firm places', start: 'The station', regions: 'Districts', forks: 'Forks', promises: 'Promises', floors: 'Bridges', land: 'Footing', plants: 'What grows',
  height: 'Height', slope: 'Slope', wet: 'Wetness', soil: 'Soil', shore: 'To the water', lee: 'Lee', shade: 'Shade', names: 'Names',
}
// Some lines are only other words for one that is there already, and some say nothing in this valley. They are left out, and hand on what they read.
const HIDE = new Set('raise grazed thick high deep trodden region way trunk water layers brook kind trees lee shore slope soil shade pillared pillars overhead corners planted guests past hiding hideouts relics secrets crossings murmurs holes drift breath life lint shoots fibre film rust tins light warmth'.split(' ')), ONE = {}
// What a line does, in the words of this valley, where the page itself speaks of something else.
const SAYS = {
  sea: 'How high the water stands, compared with the usual height.', wind: 'How strongly it blows.', hour: 'When one arrives.', from: 'From where the wind comes, in degrees of the compass, if somebody has chosen it.',
  exchanged: 'Which districts have changed places.', moved: 'Which large things stand somewhere else, or nowhere.', rough: 'The ground before anybody has walked on it: at every point a mixture of the districts around it.', marks: 'Where the large things stand. Every district has chosen places of its own.', where: 'To which district a point belongs: the one that counts most there.', rock: 'The same mixture, half a meter from corner to corner, before anybody has touched it.',
  wonders: 'The large things on the ground, and from where one looks at them.', ring: 'The way that goes through all districts and comes back.', ground: 'What one walks on. Water has cut into it, and ways are level.', start: 'Where one gets off.', regions: 'The districts, for maps and lists.',
  plants: 'Everything that grows. Each district lets what belongs to it grow on its piece of the ground.', floors: 'Everything above the ground on which one can stand.', land: 'The ground and what lies above it together, for feet.',
}
const whole = name => ONE[name] ?? name, long = ms => ms >= 950 ? `${(ms / 1000).toFixed(1)}\u00a0s` : `${Math.round(ms)}\u00a0ms`
export const titleOf = name => TITLES[name] ?? name[0].toUpperCase() + name.slice(1)

export class DeskGraph {
  // ask(name): somebody has clicked on a line.
  constructor({ ask = () => {}, canvas = null } = {}) {
    this.canvas = canvas ?? el('canvas', { role: 'img', 'aria-label': 'What hangs on what: every line of this night, and what it reads' }); this.words = el('p', { class: 'x-hangs-says', role: 'status' }); this.el = el('div', { class: 'x-hangs' }, this.canvas, this.words); this.over = null; this.first = null; this.news = []; this.sum = { made: 0, kept: 0, ms: 0 }
    const spot = e => { const b = this.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return this.nodes?.find(n => Math.abs(n.x - x) < n.w / 2 + 3 && Math.abs(n.y - y) < n.h / 2 + 3) ?? null }
    this.canvas.addEventListener('pointermove', e => { const n = spot(e); if (n !== this.over) { this.over = n; this.canvas.style.cursor = n ? 'pointer' : ''; this.tell(); this.draw() } }); this.canvas.addEventListener('pointerleave', () => { this.over = null; this.tell(); this.draw() }); this.canvas.addEventListener('click', e => { const n = spot(e); if (n) { this.wave([n.name], false); ask(n.name) } })
  }
  // #region rows
  // Everything that reads nothing stands in the first row, and every other line one row below the last one that it waits for. Whatever hangs on the same things stands together, so that the threads cross as little as possible.
  lay(world) {
    const all = world.lines.graph(), every = this.every = new Map(all.map(q => [q.name, q])), shown = [...new Set(all.map(q => whole(q.name)).filter(n => !HIDE.has(n)))], W = this.canvas.clientWidth || 600, H = this.canvas.clientHeight || 600, rows = [], small = W < 480
    const reads = n => [...new Set((ONE_(n) ?? [n]).flatMap(k => (every.get(k)?.from ?? []).flatMap(r => HIDE.has(r) ? reads(r) : [whole(r)])))].filter(r => r !== n), level = new Map(), levelOf = n => { if (!level.has(n)) { level.set(n, 0); const f = reads(n); level.set(n, f.length ? 1 + Math.max(...f.map(levelOf)) : 0) } return level.get(n) }
    for (const name of shown) (rows[levelOf(name)] ??= []).push({ name, kind: every.get(name)?.kind ?? 'map', from: reads(name), title: titleOf(name), state: 'waits', at: -1e9, ms: 0 })
    // A row that is too full becomes two.
    const g = this.canvas.getContext('2d'), size = this.size = small ? 11 : 13, high = small ? 20 : 24, full = []; g.font = `600 ${size}px Literata, serif`; for (const r of rows) { let line = [], wide = 0; for (const n of r ?? []) { n.w = g.measureText(n.title).width + (small ? 11 : 16); n.h = high; if (wide + n.w + 8 > W - 14) { full.push(line); line = []; wide = 0 } line.push(n); wide += n.w + 8 } if (line.length) full.push(line) }
    this.nodes = full.flat(); const of = this.of = new Map(this.nodes.map(n => [n.name, n])), step = (H - 44) / Math.max(1, full.length - 1), put = r => { const sum = r.reduce((s, n) => s + n.w, 0), gap = Math.min(30, (W - 14 - sum) / Math.max(1, r.length)); let x = (W - sum - gap * (r.length - 1)) / 2; for (const n of r) { n.x = x + n.w / 2; x += n.w + gap } }
    full.forEach((r, i) => { put(r); for (const n of r) { n.y = 20 + i * step; n.row = i } }); for (const n of this.nodes) n.to = this.nodes.filter(o => o.from.includes(n.name))
    for (let pass = 0; pass < 8; pass++) for (const r of pass % 2 ? full : [...full].reverse()) { for (const n of r) { const near = [...n.from.map(f => of.get(f)), ...n.to].filter(Boolean); n.want = near.length ? near.reduce((s, o) => s + o.x, 0) / near.length : n.x } r.sort((a, b) => a.want - b.want); put(r) }
  }
  // #endregion
  // An island is shown. The first time everything waits, and later only what hangs on the change.
  show(world) {
    if (!world.lines?.graph) return false; if (world === this.world && this.nodes) { this.tell(); this.draw(); return true } const wide = this.canvas.clientWidth, names = world.lines.graph().map(q => q.name).join(); if (!this.nodes || wide && wide !== this.laid || names !== this.names) { this.lay(world); this.laid = wide; this.names = names }          // a page that is laid over the island brings lines of its own
    this.world = world; this.read = 0; this.news.length = 0; this.sum = { made: 0, kept: 0, ms: 0 }; try { this.facts = new Map((world.graph?.() ?? []).map(q => [q.name, q])) } catch { this.facts = new Map() } for (const n of this.nodes) if (n.kind === 'param') n.state = 'wish'; this.tell(); this.go(); return true
  }
  // What the island has written down since the last look: this has been worked out, and that has been kept from before.
  look() {
    const log = this.world?.lines.log ?? []; for (; this.read < log.length; this.read++) { const { name, made, ms } = log[this.read], n = this.of.get(whole(name)); if (!n || n.kind === 'param') continue; this.news.push({ n, made, ms }) }
    // One after the other, so that one can follow it, also if all of it has come at once.
    const now = performance.now(); while (this.news.length && now - (this.told ?? -1e9) > (calm ? 0 : Math.min(70, 1400 / this.news.length))) { const { n, made, ms } = this.news.shift(); if (made) { n.ms = n.at > now - 4000 && ONE_(n.name) ? n.ms + ms : ms; n.at = now; this.sum.ms += ms } if (n.state !== 'made') this.sum[made ? 'made' : 'kept']++; n.state = made ? 'made' : n.state === 'made' ? 'made' : 'kept'; n.lit = null; this.told = now; this.latest = made ? n : this.latest; this.tell(); if (!calm && !made) continue; break }
    return this.news.length > 0
  }
  followers(names) { const out = new Set(names); let more = true; while (more) { more = false; for (const n of this.nodes) if (!out.has(n.name) && n.from.some(f => out.has(f))) { out.add(n.name); more = true } } return out }
  // Something has been changed, or somebody asks what would follow from it: a wave goes from there through everything that hangs on it, row by row. real: it has been changed, and all of them wait until the island has looked at them again.
  wave(names, real = true) {
    this.marks = null;    names = names.map(whole).filter(n => this.of?.has(n)); const all = this.followers(names); if (!all.size) return; const from = Math.min(...[...all].map(n => this.of.get(n).row)), now = performance.now(); this.first = this.of.get(names[0]); this.since = now
    for (const n of this.nodes) { n.lit = all.has(n.name) ? now + (n.row - from) * 90 : null; if (real && n.lit !== null && n.kind !== 'param') n.state = 'waits' } this.tell(); this.go()
  }
  // #region mark
  // Somebody has asked in the walk why something is as it is, and wants to see the lines behind these reasons. names: one for every sentence, in the order in which they were told, or null. Each line gets the numbers of its sentences.
  // A line that is not drawn here hands on what it reads, so its number stands at the first of those that are drawn.
  drawn(name) { let list = [whole(name)]; for (let k = 0; k < 5 && list.length; k++) { const n = list.find(n => this.of.has(n)); if (n) return n; list = list.flatMap(n => this.every.get(n)?.from ?? []).map(whole) } return null }
  mark(names) {
    if (!this.of) return false; const marks = new Map(), path = names.map(n => n && this.drawn(n)); path.forEach((n, i) => { if (n) marks.set(n, [...marks.get(n) ?? [], i + 1]) }); if (!marks.size) return false; this.first = this.over = null; this.marks = marks; for (const n of this.nodes) n.lit = null
    // The threads between them: whatever lies on a way from a reason to the sentence that needs it.
    // The shortest of these ways is drawn as a thread, and the others are pale.
    const kept = path.filter(Boolean); this.ways = new Set(); this.thread = new Set(); for (let i = 0; i + 1 < kept.length; i++) { const [a, b] = [kept[i + 1], kept[i]], after = this.followers([a]), before = this.before(b); if (a === b || !after.has(b)) continue; for (const n of this.nodes) if (after.has(n.name) && before.has(n.name)) for (const f of n.from) if (after.has(f)) this.ways.add(`${f}>${n.name}`); for (const id of this.shortest(a, b)) this.thread.add(id) }
    this.tell(); this.draw(); return true
  }
  before(name) { const out = new Set([name]), todo = [name]; while (todo.length) for (const f of this.of.get(todo.pop())?.from ?? []) if (!out.has(f)) { out.add(f); todo.push(f) } return out }
  // The way from one line to another one with the fewest steps, as a list of threads.
  shortest(a, b) { const came = new Map([[b, null]]), todo = [b]; while (todo.length) { const n = todo.shift(); if (n === a) break; for (const f of this.of.get(n)?.from ?? []) if (this.of.has(f) && !came.has(f)) { came.set(f, n); todo.push(f) } } const out = []; for (let n = a; came.get(n); n = came.get(n)) out.push(`${n}>${came.get(n)}`); return out }
  // #endregion
  // It is drawn again as long as something is going on.
  go() { cancelAnimationFrame(this.frame); clearTimeout(this.timer); const step = () => { if (!this.canvas.isConnected || !this.canvas.clientWidth) return; const more = this.look(), now = performance.now(), waits = this.nodes.some(n => n.state === 'waits'), lit = this.nodes.some(n => n.lit !== null && n.lit !== undefined && now - n.lit < 4600 || now - n.at < 1700); if (this.first && now - this.since > 7000 && !lit) { this.first = null; this.tell() } this.draw(); if (more || lit) this.frame = requestAnimationFrame(step); else if (waits) this.timer = setTimeout(step, 240) }; step() }
  tell() {
    const n = this.over ?? this.first, { sum } = this, all = this.nodes?.filter(q => q.kind !== 'param').length ?? 0, ready = this.nodes?.filter(q => q.state === 'made' || q.state === 'kept').length ?? 0; if (n) {
      const after = [...this.followers([n.name])].length - 1, fact = this.facts?.get(n.name), says = SAYS[n.name] ?? fact?.says ?? '', wish = n.kind === 'param', many = fact?.many
      this.words.replaceChildren(el('b', {}, `${n.title}. `), says ? `${says} ` : '', wish ? '' : n.state === 'made' ? `Worked out in ${long(n.ms)}${many ? `, ${many.toLocaleString('en-US')} pieces` : ''}. ` : n.state === 'kept' ? 'Kept from the night before. ' : 'Nobody has asked for it yet. ', after ? `${after === 1 ? 'One other line hangs' : `${after} other lines hang`} on it.` : 'Nothing else hangs on it.'); return
    }
    if (this.marks) { const list = [...this.marks].map(([n, all]) => [Math.min(...all), all, this.of.get(n).title]).sort((a, b) => a[0] - b[0]); this.words.replaceChildren('The lines of this night behind what you have asked: ', ...list.flatMap(([, all, title], i) => [i ? ', ' : '', el('b', {}, `${all.join(' and ')} ${title}`)]), '. Click on one of them, and you see what else hangs on it.'); return }
    const lines = n => n === 1 ? 'One line' : `${n} lines`, turn = 'Turn a slider, or click on a line, and see what has to be made again.'
    this.words.textContent = !sum.made && !sum.kept ? `Every line stands below all those that it reads. ${turn}` : this.news.length || ready < all * .6 ? `The valley is made, line by line${this.latest ? `: ${this.latest.title}` : ''}. ${ready} of ${all} are ready.` : sum.made ? `${lines(sum.made)} ${sum.made === 1 ? 'has' : 'have'} been worked out just now, in ${long(sum.ms)}${sum.kept ? `. ${lines(sum.kept)} ${sum.kept === 1 ? 'is' : 'are'} the same as before and could be kept` : ''}. ${turn}` : `Nothing had to be worked out. Everything in this night has been made before. ${turn}`
  }
  draw() {
    const c = this.canvas, q = Math.min(globalThis.devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight; if (!W || !this.nodes) return; if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q) } const g = c.getContext('2d'), now = performance.now(), { over, of } = this, marks = over ? null : this.marks, rows = Math.max(...this.nodes.map(n => n.row)); if (H !== this.high_) { this.high_ = H; for (const n of this.nodes) n.y = 20 + n.row * (H - 44) / Math.max(1, rows) }          // the words below it take more room now, or less
     g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'
    const up = over ? new Set([over.name, ...over.from]) : null, down = over ? this.followers([over.name]) : null, wave = n => n.lit === null || n.lit === undefined || now < n.lit ? 0 : Math.max(0, 1 - (now - n.lit) / 4400) ** .6, fresh = n => Math.max(0, 1 - (now - n.at) / 1500)
    for (const pass of [0, 1]) for (const n of this.nodes) for (const f of n.from) {
      const a = of.get(f); if (!a) continue; const heat = over ? n === over && up.has(f) || down.has(f) && down.has(n.name) ? .9 : 0 : marks ? this.thread.has(`${f}>${n.name}`) ? .95 : this.ways.has(`${f}>${n.name}`) ? .16 : 0 : Math.min(wave(a), wave(n)); if (+(heat > .02) !== pass) continue; const y0 = a.y + a.h / 2, y1 = n.y - n.h / 2, bend = Math.max(12, (y1 - y0) * .5); g.beginPath(); g.moveTo(a.x, y0); g.bezierCurveTo(a.x, y0 + bend, n.x, y1 - bend, n.x, y1); g.globalAlpha = heat > .02 ? heat : over || marks ? .10 : n.state === 'waits' ? .22 : .42; g.lineWidth = marks && heat > .5 ? 3 : heat > .02 ? 2.2 : 1.1; g.strokeStyle = heat > .02 ? RED : INK; g.stroke()
    } g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const n of this.nodes) {
      const k = wave(n), f = fresh(n), wish = n.kind === 'param', waits = n.state === 'waits', dim = over ? !up.has(n.name) && !down.has(n.name) : marks && !marks.has(n.name) && ![...this.thread].some(id => id.startsWith(n.name + '>') || id.endsWith('>' + n.name)); g.globalAlpha = dim ? .3 : waits && k < .05 ? .5 : 1; g.beginPath(); g.roundRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h, wish ? n.h / 2 : 0); g.fillStyle = PAPER; g.fill(); const color = over === n ? RED : wish || k > .02 || f > 0 ? SHADE : null; if (color) { const was = g.globalAlpha; g.globalAlpha = was * (over === n || wish || k > .02 ? 1 : .25 + .75 * f); g.fillStyle = color; g.fill(); g.globalAlpha = was }
      g.lineWidth = k > .02 ? 2.4 : 1.4; g.strokeStyle = k > .02 ? RED : INK; if (waits) g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); g.font = `600 ${this.size}px Literata, serif`; g.fillStyle = over === n ? PAPER : INK; g.fillText(n.title, n.x, n.y + .5)
      // Whatever has taken long says how long.
      if (n.state === 'made' && n.ms >= 200 && this.size > 12 && !dim) { const t = long(n.ms); g.font = '600 10.5px Mono, monospace'; const w = g.measureText(t).width + 6, x = n.x + n.w / 2 - 2, y = n.y - n.h / 2; g.fillStyle = INK; g.fillRect(x - w / 2, y - 7, w, 13); g.fillStyle = PAPER; g.fillText(t, x, y) }
    } g.globalAlpha = 1
    // The numbers are those of the sentences, as on the map and in the world.
    if (marks) for (const [name, all] of marks) { const n = of.get(name); all.forEach((k, i) => { const r = this.size > 12 ? 9.5 : 8, x = n.x - n.w / 2 + 1 + i * (1.7 * r), y = n.y - n.h / 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = SHADE; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.font = `600 ${this.size - 1}px Literata, serif`; g.fillStyle = INK; g.fillText(k, x, y + .5) }) }
  }
}
const ONE_ = name => { const l = Object.keys(ONE).filter(k => ONE[k] === name); return l.length ? l : null }
