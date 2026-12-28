// What is going on in there? A line of numbers on the scene that moves, and behind it a panel with several pages: where the time of a
// picture goes, on the processor and on the graphics card, what is drawn, who acts, and what took long before the scene appeared.
// Everything can be copied as text. The stage, the session and the compiler call lap() at every new piece of work (watch.js), and here is the clock.
import { el, count, tempo } from './lab.js'
import { Stage } from './stage.js'
import { watch } from './watch.js'

const kept = (name, usual) => { try { return { ...usual, ...JSON.parse(localStorage.getItem(name)) } } catch { return usual } }, keep = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)) } catch {} }
const sum = list => list.reduce((a, b) => a + b, 0), mean = list => list.length ? sum(list) / list.length : 0, sorted = list => [...list].sort((a, b) => a - b), at = (list, share) => list.length ? sorted(list)[Math.min(list.length - 1, Math.floor(share * list.length))] : 0
const ms = v => v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2), large = v => v >= 1e6 ? (v / 1e6).toFixed(2) + ' M' : v >= 1e4 ? (v / 1e3).toFixed(0) + ' k' : count(Math.round(v)), megabytes = v => (v / 1048576).toFixed(v < 1e7 ? 1 : 0) + ' MB'

// The pieces of a picture in the order in which they are done, with their colors in the chart.
const PIECES = {
  step: ['the step', '#59b8d8', 'Everybody who acts looks around, decides and moves. The page “World” says who needs how long'],
  tiles: ['new tiles', '#8ff0dd', 'In a world without an edge, tiles are made ahead of the visitor'],
  live: ['live settings', '#b9a5ff', 'The lambdas in live(…), and the camera that follows somebody'],
  rows: ['rows of moving copies', '#ffc04a', 'Whoever has moved gets a new row, and everything on it as well'],
  skins: ['skins that bend', '#ff9a5a', 'The skins of bodies with joints are found again'],
  lamps: ['lamps', '#ffe28a', 'Which lamps are near, and how bright they are'],
  send: ['rows to the card', '#d9c27a', 'The rows that have changed are sent'],
  camera: ['the camera', '#cfc8e8', 'Where the camera stands, and the numbers for the print'],
  sieve: ['the sieve', '#7fd6a0', 'What nobody can see is left out (section 19.3)'],
  sun: ['map of the shadows', '#9c86c9', 'The world as the sun sees it. It is drawn again when something has moved, and otherwise for every fourth picture'],
  under: ['below the water', '#4f9fb5', 'The ground of a clear water'],
  mirror: ['mirror image', '#6fb3e0', 'The world once more, upside down, for the water'],
  scene: ['the scene itself', '#ff7fae', 'All orders for what the camera sees'],
  light: ['paths of light', '#fff0a8', 'True light: the card follows paths, and what they bring is filtered and brought to paper'],
  glow: ['glow and beams', '#f6a6c1', 'Light that spreads around bright things'],
  sound: ['the sound', '#8fd14f', 'Who is heard, and what stands in between. The numbers for the loudspeaker are made in a thread of its own (section 24.10)'],
  lines: ['pen lines', '#d23a22', 'The outlines and the strokes, for every pixel'],
  print: ['the print', '#a8442f', 'Paper, plates and dots, for every pixel'],
  copy: ['onto the page, and waiting', '#8a86a0', 'The finished picture goes into its place in the page. If the card is not ready with it, the processor waits here'],
  page: ['everything else', '#5a5672', 'Journals, questions, and the rest of the page'],
}
const CARD = new Set(['sun', 'under', 'mirror', 'scene', 'light', 'glow', 'lines', 'print']), KEEP = 240

// ---------------------------------------------------------------- two clocks

// #region clock
// The clock of the processor. lap(name) says: from now on, the time counts for name.
class Clock {
  constructor() { this.pictures = []; this.sums = {}; this.counts = {}; this.views = {}; this.name = null; this.since = 0; this.card = new CardClock(this); this.building = null }
  lap(name) {
    const now = performance.now(), was = this.name; if (was !== null) this.sums[was] = (this.sums[was] ?? 0) + now - this.since
    this.name = name ?? 'page'; this.since = now; this.card.lap(this.name); return was
  }
  tally(name, n) { this.counts[name] = (this.counts[name] ?? 0) + n }
  sifted(camera, sent, orders) { this.views[camera] = { sent: Math.round(sent), orders } }
  // What a scene has cost while it was built, line by line and surface by surface. The longest come first.
  detail() { this.lap('page'); const list = Object.entries(this.sums).filter(([k]) => /^(line|surface of|step) /.test(k)).sort((a, b) => b[1] - a[1]); this.name = null; return list }
  begin() { this.sums = {}; this.counts = {}; this.views = {}; this.name = null; this.lap('page') }
  // A picture is ready. took is the time since the one before.
  end(took, who) {
    this.lap('page'); this.card.lap(null); this.name = null; this.card.read()
    const p = { took, laps: this.sums, counts: this.counts, views: this.views, all: sum(Object.values(this.sums)), card: null }; if (who !== this.who) { this.who = who; this.pictures = [] }
    this.pictures.push(p); this.card.of = p; if (this.pictures.length > KEEP) this.pictures.shift(); return p
  }
}
// #endregion
// #region card
// The clock of the graphics card. The card works through its orders later than they are given, so a question is put between them: how long has this piece taken?
// The answer comes a few pictures later. Not every browser lets a page ask.
class CardClock {
  constructor(clock) { this.clock = clock; this.gl = Stage.card.getContext(); this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.open = null; this.asked = []; this.free = []; this.round = {} }
  lap(name) {
    const { gl, ext } = this; if (!ext) return
    if (this.open) { gl.endQuery(ext.TIME_ELAPSED_EXT); this.asked.push(this.open); this.open = null }
    if (name === null) { if (this.asked.length) this.asked.at(-1).last = true; return }
    if (CARD.has(name) && this.asked.length < 120) { const q = this.free.pop() ?? gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); this.open = { q, name } }
  }
  read() {
    const { gl, ext } = this; if (!ext) return
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) { this.free.push(...this.asked.map(a => a.q)); this.asked = []; this.round = {}; return }          // something has disturbed the clock, such as another program: these answers are worth nothing
    while (this.asked.length && gl.getQueryParameter(this.asked[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const { q, name, last } = this.asked.shift(); this.round[name] = (this.round[name] ?? 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.free.push(q)
      if (last) { const p = this.clock.pictures.find(p => !p.card); if (p) p.card = this.round; this.round = {} }
    }
  }
}
// #endregion

// ---------------------------------------------------------------- what can be known

const darkOf = who => who?.dark ?? who?.scenes?.find(s => s.dark)?.dark ?? null, stageOf = who => who?.stage ?? who?.scenes?.find(s => s.stage)?.stage ?? null, sessionOf = who => who?.session ?? who?.scenes?.find(s => s.session)?.session ?? null, viewOf = who => who?.play?.scenes ? who.el : who?.scenes ? who.scenes[0]?.el : who?.view
const sizeOf = t => { const w = t.width, h = t.height, list = Array.isArray(t.texture) ? t.texture : [t.texture]; return w * h * (sum(list.map(q => (q.format === 1028 ? 1 : 4) * ({ 1009: 1, 1016: 2, 1015: 4 }[q.type] ?? 1))) + (t.depthBuffer ? 4 : 0)) }
// How many bytes lie on the card: the surfaces, the rows of the copies, and the hidden pictures.
function bytes(stage) {
  let surfaces = 0, rows = 0; const seen = new Set(), add = g => { for (const a of [...Object.values(g.attributes), g.index]) if (a && !seen.has(a.array)) { seen.add(a.array); if (a.isInstancedBufferAttribute) rows += a.array.byteLength; else surfaces += a.array.byteLength } }
  for (const m of stage.meshes.values()) { add(m.whole ?? m.geometry); for (const k in m.sets) add(m.sets[k].g) } for (const m of stage.land.children) add(m.geometry)
  const B = stage.drawn?.B, pictures = (B ? sum(['main', 'mirror', 'under_', 'a', 'b', 'shafts', 'print', 'meter'].filter(n => B[n]).map(n => sizeOf(B[n]))) : 0) + 2048 * 2048 * 4
  return { surfaces, rows, pictures }
}
// The same part can use several surfaces, and one surface can serve several parts. So surfaces are named after those who wear them.
const nameOf = mesh => { const names = [...new Set(mesh.nodes.map(n => n.name))]; return names.slice(0, 3).join(', ') + (names.length > 3 ? ' …' : '') || 'nobody' }

// True light (lightbox.js): how far the picture is, how fast its paths are, and what its program was made for. The light box measures from the order to the answer. Where the card has a clock of its own, that one is better.
// runs keeps the last numbers for both kinds of program, so that they stand side by side when somebody has tried both.
const runs = new Map()
function lightOf(who, list) {
  const box = darkOf(who)?.box; if (!box?.on || !box.w) return null
  const a = box.about(), full = list.filter(p => p.counts.paths && p.card?.light > 0), key = [titleOf(who), a.light, a.says.lens].join(), had = runs.get(key) ?? {}, clocked = full.length > 5 ? 1000 * sum(full.map(p => p.counts.paths)) / sum(full.map(p => p.card.light)) : null
  const kind = a.general ? 'whole' : 'own', reads = box.counted ?? had[kind]?.reads ?? null; if (a.speed && a.paths >= 4) had[kind] = { paths: a.paths, seconds: a.seconds, speed: a.speed, clocked: clocked ?? had[kind]?.clocked ?? null, translated: a.translated, reads }
  if (!a.general) had.size = a.program; runs.set(key, had); return { ...a, program: had.size ?? null, runs: had, reads }
}
// #region gather
// Everything about the scene that moves, as plain data. The panel shows it, and both copies are written from it.
function gather(who, clock) {
  const list = clock.pictures.slice(-120), stage = stageOf(who), session = sessionOf(who), graph = who?.graph?.total !== undefined ? who.graph : session?.graph, took = list.map(p => p.took).filter(v => v > 0 && v < 1000)
  const timed = list.filter(p => p.card), laps = {}, card = {}; for (const name in PIECES) { const v = mean(list.map(p => sum(Object.entries(p.laps).filter(([k]) => k === name || name === 'step' && k.startsWith('step ')).map(([, t]) => t)))), c = timed.length ? mean(timed.map(p => p.card[name] ?? 0)) : null; if (v > 0 || c) { laps[name] = v; if (c !== null && CARD.has(name)) card[name] = c } }
  const actors = new Map(); for (const a of session?.agents ?? []) { const q = actors.get(a.name) ?? { name: a.name, copies: 0, resting: 0, ms: 0 }; q.copies++; if (a.still) q.resting++; actors.set(a.name, q) }
  for (const q of actors.values()) q.ms = mean(list.map(p => p.laps['step ' + q.name] ?? 0))
  const r = Stage.card, screen = (() => { const q = at(took, .2); return [240, 165, 144, 120, 90, 75, 60, 50, 30].map(f => 1000 / f).find(v => Math.abs(v - q) < .12 * v) ?? 1000 / 60 })()
  // Surfaces with the same name are added up, such as the tiles of a rock.
  const named = new Map(); for (const m of stage?.meshes.values() ?? []) { const g = m.whole ?? m.geometry, each = Math.min(g.index.count, g.drawRange.count) / 3, name = nameOf(m), q = named.get(name) ?? { name, surfaces: 0, copies: 0, all: 0 }; q.surfaces++; q.copies += m.nodes.length; q.all += each * m.nodes.length; named.set(name, q) }
  const surfaces = [...named.values()].sort((a, b) => b.all - a.all)
  return {
    pictures: list.length, took: { mean: mean(took), median: at(took, .5), slow: at(took, .95), worst: Math.max(0, ...took) }, perSecond: took.length ? 1000 / mean(took) : 0, screen, laps, card: timed.length ? card : null, processor: sum(Object.values(laps)), busy: sum(Object.values(laps)) - (laps.copy ?? 0), cards: timed.length ? sum(Object.values(card)) : null,
    slowest: list.filter(p => p.took > 1.8 * screen).sort((a, b) => b.took - a.took).slice(0, 4).map(p => { const [name, v] = Object.entries(p.laps).sort((a, b) => b[1] - a[1])[0] ?? ['page', 0]; return { took: p.took, all: p.all, name, ms: v } }),
    views: list.at(-1)?.views ?? {}, last: Object.fromEntries(['sun', 'mirror', 'eye'].map(n => [n, [...list].reverse().find(p => p.views[n])?.views[n]]).filter(([, v]) => v)), counts: { searches: mean(list.map(p => p.counts.searches ?? 0)), neighbors: mean(list.map(p => p.counts.neighbors ?? 0)) },
    size: stage?.drawn ? [stage.drawn.w, stage.drawn.h] : null, quality: tempo.quality, triangles: stage ? stage.triangles : 0, orders: stage ? stage.meshes.size : 0, surfaces, programs: r.info.programs?.length ?? 0, memory: stage ? bytes(stage) : null, heap: performance.memory?.usedJSHeapSize ?? null,
    copies: graph?.total ?? 0, lines: graph?.sites ? [...graph.sites].map(s => ({ name: s.name, copies: s.copies })).sort((a, b) => b.copies - a.copies) : [], agents: session?.agents.length ?? 0, actors: [...actors.values()].sort((a, b) => b.ms - a.ms), tiler: session?.tiler ? { count: session.tiler.count, waiting: session.tiler.waiting, made: session.tiler.made, forgotten: session.tiler.forgotten } : null, moving: stage?.moving?.length ?? 0, bright: stage?.bright?.size ?? 0,
    light: lightOf(who, list), sound: who?.ear?.on ? who.ear.facts : null, built: who?.built ?? null, sliders: who?.values && Object.keys(who.values).length ? who.values : null, clock: who?.clock ?? null,
  }
}
// #endregion
// What there is to hear, in one line. busy: how much of its time the thread of the sound needs.
const soundLine = q => [`sound: ${count(q.voices)} voices, ${count(q.lists)} lists`, q.news ? `the loudspeaker needs ${Math.round(100 * q.news.busy)}% of its thread` : '', q.room ? `an echo lasts ${q.room.long.toFixed(1)} s` : '', q.runs === 'a thread of its own' ? '' : q.runs].filter(Boolean).join(', ')
const cardName = () => { const gl = Stage.card.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) }
const titleOf = who => { const id = who?.id || who?.play?.id || 'scene', tab = who?.tabs?.length > 1 ? `, tab “${who.tabs[who.at].name}”` : '', chapter = (who?.el ?? who)?.closest?.('.chapter, article')?.id ?? ''; return `${id}${tab}${chapter ? ` (${chapter})` : ''}` }
// What is the slow part? One sentence, for people who do not want to read tables.
function verdict(d) {
  if (d.pictures < 10) return 'Give it a second.'
  const top = (o, but = []) => Object.entries(o).filter(([k]) => !but.includes(k)).sort((a, b) => b[1] - a[1])[0], [p, pv] = top(d.laps, ['copy']), slow = d.took.median > 1.25 * d.screen, name = k => PIECES[k]?.[0] ?? k
  const who = p === 'step' && d.actors[0]?.ms > 0 ? `, and in it “${d.actors[0].name}” (${d.actors[0].copies} ${d.actors[0].copies === 1 ? 'copy' : 'copies'})` : ''
  if (!slow) return `As fast as this screen asks for: a picture every ${ms(d.screen)} ms. The processor is busy for ${ms(d.busy)} of them${d.cards !== null ? `, and the card for ${ms(d.cards)}` : ''}.`
  if (d.busy > .6 * d.took.median) return `The processor is the slow one. Most of its time goes into ${name(p)}${who}: ${ms(pv)} ms for a picture.`
  if (d.cards !== null && d.cards > .6 * d.took.median) { const [c, cv] = top(d.card); return `The graphics card is the slow one. Most of its time goes into ${name(c)}: ${ms(cv)} ms for a picture. Fewer pixels help with everything that is done for every pixel.` }
  return `The processor waits for something else, most likely for the graphics card${d.cards === null ? ', which this browser does not let a page ask' : ''}. Try fewer pixels on the page “Inside”, or leave something out.`
}

// ---------------------------------------------------------------- as text

// #region report
export function report(d, who) {
  const line = (...parts) => parts.filter(v => v !== null && v !== undefined && v !== '').join('  '), pad = (v, n) => String(v).padEnd(n), num = (v, n = 8) => String(v).padStart(n), rows = []
  rows.push('Programs that write worlds: numbers of a scene', '', `scene      ${titleOf(who)}`, `when       ${new Date().toString().slice(0, 33)}`, `browser    ${navigator.userAgent}`, `card       ${cardName()}`, `computer   ${navigator.hardwareConcurrency ?? '?'} cores${navigator.deviceMemory ? `, ${navigator.deviceMemory} GB or more` : ''}, window ${innerWidth} x ${innerHeight}, ${devicePixelRatio} pixels for one of the page`)
  if (d.size) rows.push(`picture    ${d.size.join(' x ')} pixels, quality ${d.quality.toFixed(2)}${Stage.peek ? `, view ${Stage.peek}` : ''}${Stage.skip.size ? `, without ${[...Stage.skip].join(', ')}` : ''}${Stage.sieves ? '' : ', without the sieve'}`)
  if (d.sliders) rows.push(`sliders    ${JSON.stringify(d.sliders)}`)
  rows.push('', verdict(d), '', `${d.perSecond.toFixed(1)} pictures in a second. Time from one to the next, over ${d.pictures} pictures: mean ${ms(d.took.mean)} ms, median ${ms(d.took.median)}, 95% below ${ms(d.took.slow)}, longest ${ms(d.took.worst)}`, '', `${pad('milliseconds for a picture', 30)}${num('processor', 10)}${d.card ? num('card', 10) : ''}`)
  for (const k in d.laps) rows.push(`${pad('  ' + PIECES[k][0], 30)}${num(ms(d.laps[k]), 10)}${d.card && k in d.card ? num(ms(d.card[k]), 10) : ''}`)
  rows.push(`${pad('  all', 30)}${num(ms(d.processor), 10)}${d.cards !== null ? num(ms(d.cards), 10) : ''}`); if (!d.card) rows.push('  (This browser does not say how long the graphics card has taken.)')
  for (const s of d.slowest) rows.push(`  a slow picture: ${ms(s.took)} ms, ${ms(s.all)} of them on the processor, most of it for ${PIECES[s.name]?.[0] ?? s.name} (${ms(s.ms)})`)
  if (d.size) {
    rows.push('', `${pad('drawn', 14)}${num('orders', 10)}${num('triangles', 12)}`); for (const [k, n] of [['eye', 'the scene'], ['sun', 'shadows'], ['mirror', 'mirror image']]) if (d.last[k]) rows.push(`${pad('  ' + n, 14)}${num(count(d.last[k].orders), 10)}${num(count(d.last[k].sent), 12)}`)
    rows.push(`${pad('  there are', 14)}${num(count(d.orders), 10)}${num(count(Math.round(d.triangles)), 12)}`, '', 'most triangles'); for (const s of d.surfaces.slice(0, 8)) rows.push(`  ${pad(s.name.slice(0, 34), 35)}${num(count(s.copies), 8)} copies of ${num(count(s.surfaces), 4)} ${s.surfaces === 1 ? 'surface ' : 'surfaces'} ${num(count(Math.round(s.all)), 11)}`)
    rows.push('', line(`memory: surfaces ${megabytes(d.memory.surfaces)}, rows ${megabytes(d.memory.rows)}, hidden pictures ${megabytes(d.memory.pictures)}`, d.heap ? `page ${megabytes(d.heap)}` : '', `${d.programs} programs on the card`))
  }
  rows.push('', line(`world: ${count(d.copies)} copies in ${d.lines.length} lines, ${count(d.agents)} act, ${count(d.moving)} have live settings`, d.tiler ? `${d.tiler.count} tiles, ${d.tiler.waiting ? 'some are waiting' : 'none is waiting'}, ${d.tiler.made} made` : ''))
  for (const a of d.actors.slice(0, 10)) rows.push(`  ${pad(a.name, 22)}${num(count(a.copies), 7)} copies, ${count(a.resting)} at rest, ${ms(a.ms)} ms in every step`)
  if (d.counts.searches >= .5) rows.push(`  ${count(Math.round(d.counts.searches))} searches for neighbors in every step, which found ${count(Math.round(d.counts.neighbors))}`)
  if (d.light) rows.push('', ...lightText(d.light)); if (d.sound) rows.push('', soundLine(d.sound))
  if (d.built) { rows.push('', `built in ${ms(d.built.all + (d.built.picture ?? 0))} ms: ` + STAGES.filter(([k]) => d.built[k] !== undefined).map(([k, n]) => `${n} ${ms(d.built[k])}`).join(', ')); for (const [n, v] of (d.built.lines ?? []).slice(0, 10)) rows.push(`  ${pad(n, 40)}${num(ms(v), 9)} ms`) }
  return rows.join('\n') + '\n'
}
// #endregion
// The two kinds of program for true light, side by side.
const KINDS = [['own', 'for this scene'], ['whole', 'one for all']], WORK = { boxes: 'boxes', copies: 'copies', triangles: 'triangles', corners: 'corners', lamps: 'lamps' }
const lightRows = a => [['paths in a second', ...KINDS.map(([k]) => a.runs[k] ? large(a.runs[k].speed) : '')], KINDS.some(([k]) => a.runs[k]?.clocked) && ['by the clock of the card', ...KINDS.map(([k]) => a.runs[k]?.clocked ? large(a.runs[k].clocked) : '')], ['lines, to follow a path', a.program ? count(a.program.lines) : '', count(a.whole.lines)],
  ['letters', a.program ? count(a.program.letters) : '', count(a.whole.letters)], KINDS.some(([k]) => a.runs[k]?.reads) && ['reads of a path', ...KINDS.map(([k]) => a.runs[k]?.reads ? count(Math.round(a.runs[k].reads.all)) : '')], KINDS.some(([k]) => a.runs[k]?.translated > 0) && ['translated by the card, ms', ...KINDS.map(([k]) => a.runs[k]?.translated > 0 ? ms(a.runs[k].translated) : '')]].filter(Boolean)
const lightWords = a => `${count(a.paths)} of ${count(a.of)} paths for each of ${count(a.light[0] * a.light[1])} squares, ${a.light.join(' × ')}, in ${a.seconds.toFixed(1)} s of work. The print has ${a.print.join(' × ')} pixels. The card gets ${count(a.piece)} paths at a time, and up to ${a.queue} such portions wait for it.${a.news ? ` Its answer needs ${ms(a.news)} ms or more.` : ''}`
const lightReads = r => `A path reads ${count(Math.round(r.all))} times from the lists: ${Object.entries(WORK).map(([k, n]) => `${count(Math.round(r[k]))} ${n}`).join(', ')}.`
function lightText(a) {
  const pad = (v, n) => String(v).padEnd(n), num = (v, n = 16) => String(v).padStart(n)
  return ['true light', '  ' + lightWords(a), `  the program that runs now: ${a.general ? 'one for all scenes' : 'made for this scene'}`, `  ${pad('', 30)}${KINDS.map(([, n]) => num(n)).join('')}`, ...lightRows(a).map(([n, ...v]) => `  ${pad(n, 30)}${v.map(q => num(q)).join('')}`), ...(a.reads ? ['  ' + lightReads(a.reads)] : []),
    `  known before the first path: ${Object.entries(a.says).map(([k, v]) => `${k}: ${v}`).join('; ')}`, `  lists: ${count(a.lists.triangles)} triangles, ${count(a.lists.copies)} copies, ${count(a.lists.boxes)} boxes, ${count(a.lists.lamps)} lamps, ${megabytes(a.lists.bytes)}`]
}
const STAGES = [['program', 'the program', 'Your lines are read once'], ['copies', 'placing the copies', 'The lambdas are called, once for every copy'], ['ground', 'the ground', 'The land and its map'], ['surfaces', 'the surfaces', 'Shapes become triangles, and rows go to the card'], ['steps', 'the first steps', 'Five seconds of life, so that nobody is seen setting out'], ['picture', 'the first picture', 'Programs for the card are compiled, and all surfaces are sent to it']]

// Put a text on the clipboard. Where the browser does not allow it, the old way is tried, and then the text is shown, so that it can be copied by hand.
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {}
  const t = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;top:0;opacity:0' }); document.body.append(t); t.select(); let done = false; try { done = document.execCommand('copy') } catch {} t.remove(); return done
}

// ---------------------------------------------------------------- the panel

const PAGES = ['Time', 'Picture', 'Light', 'World', 'Built', 'Inside']
const LOOKS = [[null, 'the picture'], ['colors', 'only the colors'], ['triangles', 'triangles'], ['orders', 'one color for each order'], ['copies', 'one color for each copy'], ['directions', 'directions of the surfaces'], ['distance', 'distance']]
const SIZES = [[0, 'by itself'], [1, 'full'], [.5, 'half'], [.25, 'a quarter']]

class Panel {
  constructor() {
    this.wish = kept('stats', { open: false, page: 'Time' }); this.clock = watch.clock = new Clock(); this.when = 0
    this.line = el('div', { class: 'numbers' }); this.more = el('button', { type: 'button', 'aria-expanded': 'false', title: 'More numbers', onclick: () => this.open(!this.wish.open) }, '▾')
    this.copied = el('span', { class: 'copied', role: 'status' }); this.copier = el('button', { type: 'button', title: 'Copy all numbers as text', onclick: () => this.copy('text') }, 'Copy'); this.json = el('button', { type: 'button', title: 'Copy all numbers as JSON, with the last 120 pictures', onclick: () => this.copy('json') }, 'JSON')
    this.head = el('div', { class: 'stats-head' }, this.more, this.line, this.copied, this.copier, this.json, el('button', { type: 'button', title: 'Switch the numbers off', 'aria-label': 'Switch the numbers off', onclick: () => toggle(false) }, '✕'))
    this.tabs = el('div', { class: 'stats-tabs', role: 'tablist' }, ...PAGES.map(p => el('button', { type: 'button', role: 'tab', onclick: () => { this.wish.page = p; this.save(); this.fresh() } }, p)))
    this.chart = el('canvas', { class: 'stats-chart', role: 'img', 'aria-label': 'The last 120 pictures: how long the processor was busy with each, and with what' }); this.body = el('div', { class: 'stats-body' }); this.text = el('textarea', { class: 'stats-text', readonly: '', hidden: '', 'aria-label': 'All numbers as text' })
    this.el = el('div', { class: 'stats', role: 'region', 'aria-label': 'Numbers about this scene' }, this.head, this.tabs, this.chart, this.body, this.text)
    for (const n of ['pointerdown', 'wheel', 'click', 'dblclick']) this.el.addEventListener(n, e => e.stopPropagation(), { passive: true })          // the scene below does not turn
    this.grip(); this.open(this.wish.open, true)
  }
  // The panel can be dragged by its head to any place of the window. A double click puts it back.
  grip() {
    let from = null; const head = this.line; head.title = 'Drag to move, double click to put back'
    head.addEventListener('pointerdown', e => { if (e.button || !this.wish.open) return; const b = this.el.getBoundingClientRect(); from = [e.clientX - b.left, e.clientY - b.top]; head.setPointerCapture(e.pointerId); e.preventDefault() })
    head.addEventListener('pointermove', e => { if (!from) return; this.wish.at = [Math.round(e.clientX - from[0]), Math.round(e.clientY - from[1])]; this.stand() })
    head.addEventListener('pointerup', () => { if (from) this.save(); from = null }); head.addEventListener('pointercancel', () => { from = null })
    head.addEventListener('dblclick', () => { this.wish.at = null; this.save(); this.stand() }); addEventListener('resize', () => this.stand())
  }
  // Where does it stand? In the corner of a large picture. A small picture would vanish below it, so there it stands in the corner of the window.
  stand() {
    const { view } = this; if (!view) return
    const { at, open } = this.wish, st = this.el.style, beside = open && (view.clientWidth < 760 || !!at), home = beside ? document.querySelector('.theater') ?? document.body : view
    this.el.classList.toggle('beside', beside); this.el.classList.toggle('narrow', view.clientWidth < 520); if (this.el.parentElement !== home) home.append(this.el)
    if (!open || !at || innerWidth <= 760) { st.left = st.top = st.right = st.bottom = ''; return }
    st.left = Math.max(0, Math.min(innerWidth - 120, at[0])) + 'px'; st.top = Math.max(0, Math.min(innerHeight - 60, at[1])) + 'px'; st.right = st.bottom = 'auto'
  }
  save() { keep('stats', this.wish) }
  open(on, quiet) { this.wish.open = on; this.el.classList.toggle('open', on); this.more.setAttribute('aria-expanded', on); this.more.textContent = on ? '▴' : '▾'; if (!quiet) this.save(); this.stand(); this.fresh() }
  // One picture is ready.
  look(took, who) {
    const p = this.clock.end(took, who), view = viewOf(who), large = !!document.querySelector('.theater'); if (who !== this.who || view !== this.view || large !== this.large) { this.who = who; this.view = view; this.large = large; this.stand(); this.fresh() }
    if (this.wish.open && this.wish.page === 'Time') this.draw()
    const now = performance.now(); if (now - this.when > (this.wish.open ? 400 : 300)) { this.when = now; this.fresh() }
    return p
  }
  fresh() {
    const who = this.who; if (!who) return
    const d = this.now = gather(who, this.clock), n = (v, unit) => el('span', {}, el('b', {}, v), ' ' + unit)
    this.line.replaceChildren(...[n(d.perSecond.toFixed(d.perSecond < 9.95 ? 1 : 0), 'pictures/s'), n(ms(d.busy), 'ms processor'), d.cards !== null ? n(ms(d.cards), 'ms card') : null, d.last.eye ? n(count(d.last.eye.orders), 'orders') : null, d.last.eye ? n(large(d.last.eye.sent), 'triangles') : null].filter(Boolean))
    if (!this.wish.open) return
    const { page } = this.wish; [...this.tabs.children].forEach((b, i) => b.setAttribute('aria-selected', PAGES[i] === page)); this.chart.hidden = page !== 'Time'
    if (page === 'Inside') { if (this.shown !== page || this.of !== who) this.body.replaceChildren(...this.inside()) } else if (page === 'Light') this.light(d, this.shown !== page || this.of !== who); else { const top = this.body.scrollTop; this.body.replaceChildren(...this[page.toLowerCase()](d)); this.body.scrollTop = top }
    this.shown = page; this.of = who
  }
  table(head, rows, { bars } = {}) {
    const most = bars === undefined ? 0 : Math.max(1e-9, ...rows.map(r => +r[bars]?.v || 0)), cell = (c, i, tag) => { const o = c && typeof c === 'object' && !(c instanceof Node) ? c : { t: c }, td = el(tag, { class: i && !o.words ? 'n' : '', title: o.title }, ...(o.color ? [el('i', { style: `background:${o.color}` })] : []), o.t ?? ''); if (i === bars && most) td.style.setProperty('--share', `${100 * (o.v || 0) / most}%`), td.classList.add('has-share'); return td }
    return el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h, i) => cell(h, i, 'th')))), el('tbody', {}, ...rows.map(r => el('tr', { class: r.strong ? 'all' : '' }, ...r.map((c, i) => cell(c, i, 'td'))))))
  }
  time(d) {
    const v = x => ({ t: x === undefined || x === null ? '' : ms(x), v: x }), rows = Object.keys(d.laps).map(k => [{ t: PIECES[k][0], color: PIECES[k][1], title: PIECES[k][2] }, k === 'copy' ? { t: ms(d.laps[k]) } : v(d.laps[k]), ...(d.card ? [v(d.card[k])] : [])]), all = ['all', { t: ms(d.processor) }, ...(d.card ? [v(d.cards)] : [])]; all.strong = true
    return [el('p', { class: 'verdict' }, verdict(d)), this.table(['ms for a picture', 'processor', ...(d.card ? ['card'] : [])], [...rows, all], { bars: 1 }), el('p', {}, `From one picture to the next: ${ms(d.took.median)} ms, 95% below ${ms(d.took.slow)}, longest ${ms(d.took.worst)}.${d.card ? '' : ' This browser does not say how long the graphics card has taken.'}`),
      ...d.slowest.map(s => el('p', { class: 'slow' }, `${ms(s.took)} ms: ${ms(s.all)} on the processor, most of it for ${PIECES[s.name]?.[0] ?? s.name} (${ms(s.ms)})`))]
  }
  picture(d) {
    if (!d.size) return [el('p', {}, 'There is no scene here.')]
    const row = (k, n) => d.last[k] && [n, count(d.last[k].orders), large(d.last[k].sent)], all = ['there are', count(d.orders), large(d.triangles)]; all.strong = true
    return [this.table(['drawn', 'orders', 'triangles'], [row('eye', 'the scene'), row('sun', 'shadows'), row('mirror', 'mirror image'), all].filter(Boolean)), el('p', {}, `${d.size.join(' × ')} pixels, quality ${d.quality.toFixed(2)}. ${d.programs} programs on the card.`), el('p', {}, `Memory of the card: surfaces ${megabytes(d.memory.surfaces)}, rows ${megabytes(d.memory.rows)}, hidden pictures ${megabytes(d.memory.pictures)}.${d.heap ? ` Page: ${megabytes(d.heap)}.` : ''}`),
      this.table(['surface of', 'surfaces', 'copies', 'triangles'], d.surfaces.slice(0, 14).map(s => [s.name, count(s.surfaces), count(s.copies), { t: large(s.all), v: s.all }]), { bars: 3 })]
  }
  // True light. The switch and the button stay where they are, and only the numbers below them are written again.
  light(d, first) {
    const a = d.light, { who } = this, owner = who.scenes?.find(s => s.follow) ?? who
    if (first || !this.bulb?.isConnected || this.bulb.lit !== !!a) {
      const kind = (t, general) => { const i = el('input', { type: 'radio', name: 'stats-light', onchange: async () => { const { fitting } = await import('./lightbox.js'); fitting.general = this.general = general; this.clock.pictures = []; owner.follow(true) } }); i.checked = general === !!this.general; return el('label', {}, i, t) }
      this.bulb = el('div', {}, ...a ? [el('fieldset', {}, el('legend', {}, 'The program that follows the paths'), kind('one that was made for this scene', false), kind('one for all scenes', true)), this.asks = el('button', { type: 'button', class: 'wide', onclick: () => { const box = darkOf(who)?.box; if (!box?.w) return; box.counted = box.reads(100); this.fresh() } }, 'Follow 100 paths on the processor, and count what they read')] : [el('p', {}, 'This picture is drawn. True light follows paths of light instead (chapter 22).'), ...owner.follow ? [el('button', { type: 'button', class: 'wide', onclick: () => { owner.wants = true; owner.follow(true) } }, 'Follow the light of this picture')] : []])
      this.bulb.lit = !!a; this.body.replaceChildren(this.bulb, this.lamp = el('div', {}))
    }
    if (!a) return; const top = this.body.scrollTop; this.asks.hidden = !!a.reads
    this.lamp.replaceChildren(...[el('p', { class: 'verdict' }, lightWords(a)), a.reads ? el('p', {}, lightReads(a.reads)) : null, this.table(['', ...KINDS.map(([, n]) => n)], lightRows(a)), this.table(['known before the first path', { t: '', words: true }], Object.entries(a.says).map(([k, t]) => [k, { t, words: true }])), el('p', {}, `The scene as lists: ${count(a.lists.triangles)} triangles, ${count(a.lists.copies)} copies, ${count(a.lists.boxes)} boxes and ${count(a.lists.lamps)} lamps, ${megabytes(a.lists.bytes)}.`)].filter(Boolean)); this.body.scrollTop = top
  }
  world(d) {
    return [el('p', {}, `${count(d.copies)} copies, ${count(d.agents)} of them act, ${count(d.moving)} have live settings, ${count(d.bright)} glow.${d.tiler ? ` ${count(d.tiler.count)} tiles, ${count(d.tiler.made)} made, ${count(d.tiler.forgotten)} forgotten${d.tiler.waiting ? ', and some are waiting' : ''}.` : ''}`), ...d.sound ? [el('p', {}, soundLine(d.sound).replace(/^s/, 'S') + '.')] : [],
      d.actors.length ? this.table(['who acts', 'copies', 'at rest', 'ms a step'], d.actors.slice(0, 12).map(a => [a.name, count(a.copies), count(a.resting), { t: ms(a.ms), v: a.ms }]), { bars: 3 }) : el('p', {}, 'Nobody acts here.'), ...(d.counts.searches >= .5 ? [el('p', {}, `In every step, they search ${count(Math.round(d.counts.searches))} times for others, and find ${count(Math.round(d.counts.neighbors))}.`)] : []),
      this.table(['line of the program', 'copies'], d.lines.slice(0, 14).map(l => [l.name, { t: count(l.copies), v: l.copies }]), { bars: 1 })]
  }
  built(d) {
    const b = d.built, again = el('button', { type: 'button', class: 'wide', onclick: () => { this.who.restart(true); this.fresh() } }, 'Build it again, and measure every line'); if (!b) return [el('p', {}, 'Nothing is known about how this scene was built.')]
    const rows = STAGES.filter(([k]) => b[k] !== undefined).map(([k, n, title]) => [{ t: n, title }, { t: ms(b[k]), v: b[k] }]), all = ['all', { t: ms(b.all + (b.picture ?? 0)) }]; all.strong = true
    return [this.table(['before the scene appeared', 'ms'], [...rows, all], { bars: 1 }), ...(this.who.restart && this.who.tabs ? [again] : []), b.lines?.length ? this.table(['in detail', 'ms'], b.lines.slice(0, 24).map(([n, v]) => [n, { t: ms(v), v }]), { bars: 1 }) : el('p', {}, 'The numbers were switched off when this scene was built, so single lines were not measured.')]
  }
  // Another look at the picture, and switches for its parts.
  inside() {
    const redraw = () => { const s = stageOf(this.who); if (s) { s.dirtyShadow = true; s.done = undefined } if (this.who) (this.who.play ?? this.who).stale = true }, radio = (name, list, now, change) => el('fieldset', {}, el('legend', {}, name), ...list.map(([v, t]) => { const i = el('input', { type: 'radio', name: 'stats-' + name.replace(/\W/g, ''), onchange: () => { change(v); redraw() } }); i.checked = v === now; return el('label', {}, i, t) }))
    const box = (t, on, change, title) => { const i = el('input', { type: 'checkbox', onchange: () => { change(i.checked); redraw() } }); i.checked = on; return el('label', { title }, i, t) }, skip = name => on => { on ? Stage.skip.add(name) : Stage.skip.delete(name) }, stage = stageOf(this.who)
    return [radio('Show', LOOKS, Stage.peek, v => { Stage.peek = v }), el('fieldset', {}, el('legend', {}, 'Leave out'), box('shadows', Stage.skip.has('shadows'), skip('shadows')), box('mirror image', Stage.skip.has('mirror'), skip('mirror')), box('glow and beams', Stage.skip.has('glow'), skip('glow')), box('the sieve', !Stage.sieves, on => { Stage.sieves = !on }, 'Draw everything, also what nobody can see')),
      el('fieldset', {}, el('legend', {}, 'Hold'), box('hold what is drawn', !!stage?.held, on => { const s = stageOf(this.who); if (s) s.held = on ? s.camera.clone() : null }, 'Only what this camera sees now is drawn from here on. Then turn the scene, and look at it from the side')), radio('Pixels', SIZES, tempo.fixed, v => { tempo.fixed = v }),
      el('p', {}, 'Leave something out, and look at the page “Time” again: this is what it costs.')]
  }
  // The last 120 pictures, side by side.
  draw() {
    const c = this.chart, W = c.clientWidth, H = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!W || !H) return; if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) }
    const g = c.getContext('2d'), list = this.clock.pictures.slice(-120), screen = this.now?.screen ?? 1000 / 60, most = Math.max(1.35 * screen, Math.min(120, 1.15 * at(list.map(p => Math.max(p.all, Math.min(p.took, 400))), .97))), Y = v => H - v / most * (H - 4), wide = W / 120
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const names = Object.keys(PIECES)
    list.forEach((p, i) => { const x = W - (list.length - i) * wide; g.fillStyle = '#ffffff1c'; g.fillRect(x, Y(p.took), wide - .5, H); let y = 0; for (const n of names) { const v = n === 'step' ? sum(Object.entries(p.laps).filter(([q]) => q === n || q.startsWith('step ')).map(([, t]) => t)) : p.laps[n]; if (!v) continue; g.fillStyle = PIECES[n][1]; g.fillRect(x, Y(y + v), Math.max(1, wide - .5), Y(y) - Y(y + v)); y += v } })
    const cards = list.map(p => p.card ? sum(Object.values(p.card)) : null); if (cards.some(v => v !== null)) { g.strokeStyle = '#fffdf4'; g.lineWidth = 1.6; g.beginPath(); let pen = false; cards.forEach((v, i) => { if (v === null) return; const x = W - (list.length - i - .5) * wide; pen ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); pen = true }); g.stroke() }
    g.strokeStyle = '#ff6a4d'; g.lineWidth = 1.2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, Y(screen)); g.lineTo(W, Y(screen)); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff9a84'; g.font = '600 11px Mono, monospace'; g.fillText(`${ms(screen)} ms`, 4, Y(screen) - 4)
    if (cards.some(v => v !== null)) { g.fillStyle = '#fffdf4'; g.textAlign = 'right'; g.fillText('white line: the card', W - 4, 12); g.textAlign = 'left' }
  }
  async copy(how) {
    const d = gather(this.who, this.clock), text = how === 'json' ? JSON.stringify({ scene: titleOf(this.who), when: new Date().toISOString(), browser: navigator.userAgent, card: cardName(), cores: navigator.hardwareConcurrency, window: [innerWidth, innerHeight, devicePixelRatio], view: Stage.peek, without: [...Stage.skip], sieve: Stage.sieves, ...d, last: this.clock.pictures.slice(-120) }, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v, 1) : report(d, this.who)
    const done = await toClipboard(text); this.text.hidden = done; if (!done) { this.text.value = text; this.open(true); this.text.focus(); this.text.select() }
    this.copied.textContent = done ? 'copied' : 'copy the text below'; clearTimeout(this.hush); this.hush = setTimeout(() => { this.copied.textContent = '' }, 2600); return text
  }
  leave() { this.el.remove(); watch.clock = null; Stage.peek = null; Stage.skip.clear(); Stage.sieves = true; tempo.fixed = 0; if (this.general) import('./lightbox.js').then(m => { m.fitting.general = false }); const s = stageOf(this.who); if (s) { s.held = null; s.dirtyShadow = true } if (this.who) (this.who.play ?? this.who).stale = true }
}

let panel = null
export const shown = () => panel
// Switch the numbers on or off. Whether they are on is remembered.
export function toggle(on = !panel) {
  if (on && !panel) { panel = new Panel(); tempo.look = (took, who) => panel?.look(took, who); tempo.begin = () => panel?.clock.begin() } else if (!on && panel) { panel.leave(); panel = null; tempo.look = tempo.begin = null }
  keep('stats', { ...kept('stats', {}), on: !!panel }); document.documentElement.classList.toggle('with-stats', !!panel); dispatchEvent(new CustomEvent('stats', { detail: !!panel })); return !!panel
}
