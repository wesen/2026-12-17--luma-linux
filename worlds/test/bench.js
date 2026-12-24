// Runs in the browser, for pixels.mjs, profile.mjs and looks.mjs: builds a scene the way the book does, draws it, and times it.
import '/lib/even.js'
const far = { at: { x: 99, y: 0, z: 99 }, on: false }
export const middle = v => +[...v].sort((a, b) => a - b)[v.length >> 1].toFixed(2)

/** A scene of the book: code that ends with show(part, place). `lib` is where the library is served. */
export async function build(code, { lib = '/lib', lens = 0, print = null, two = false } = {}) {
  const R = await import(lib + '/reverie.js'), { partAndPlace } = await import(lib + '/judge.js'), { watch } = await import(lib + '/watch.js')
  await R.compiler()
  let got; const names = Object.keys(R)
  new Function(...names, 'show', `{${code}\n}`)(...names.map(n => R[n]), (thing, where, more) => { got = { ...partAndPlace(thing, where), more } })
  if (lens) got.where = got.where.lens(lens)
  if (print) got.where = got.where.print(R.prints[print] ?? print)
  const s = got.where.state, graph = R.compile(got.part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, ...got.more })
  const stage = new (two ? (await import('/luma/eyes.js')).TwoEyes : R.Stage)(got.where), session = stage.session = R.sessionFor(got, graph, { height: R.reader(s.ground ?? s.base ?? 0), land: s.ground ?? s.base ?? 0, water: s.water ?? -Infinity })
  if (session.agents.length) session.warm(1.5)
  stage.show(graph); session.onChange = () => stage.show(graph); stage.tick(2, 1 / 60, far)
  return { R, stage, graph, session, watch, canvas: Object.assign(document.createElement('canvas'), { width: 1, height: 1 }) }
}
export function drop({ stage }) { stage.dispose() }

/** The finished picture. ordered: see Stage.ordered. The old library does not know it. */
export function picture({ R, stage, canvas }, w, h, ordered = true) {
  R.Stage.ordered = ordered; stage.dirtyShadow = true; stage.draw(canvas, w, h); R.Stage.ordered = true
  return canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
}
/** How many pixels differ by more than 2 of 255 steps, in percent, and the largest difference. */
export function differ(a, b) {
  let n = 0, most = 0
  for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 2) n++; if (d > most) most = d }
  return { share: 400 * n / a.length, most }
}

let ext
const card = R => { const gl = R.Stage.card.getContext(); ext ??= gl.getExtension('EXT_disjoint_timer_query_webgl2'); return gl }
const answer = (gl, q) => new Promise(done => { const ask = () => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) ? done(gl.getParameter(ext.GPU_DISJOINT_EXT) ? null : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6) : setTimeout(ask, 0); ask() })

/**
 * Milliseconds on the graphics chip for each pass, by the library's own laps. Pictures are queued without a pause, two ahead:
 * a chip that rests between samples lowers its clock, and then everything looks slower than it is. All variants take turns.
 */
export async function passes({ R, stage, canvas, watch }, w, h, rounds, variants) {
  const gl = card(R), all = Object.fromEntries(Object.keys(variants).map(k => [k, {}])), line = []
  let open = null, asked = []
  const close = () => { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); asked.push(open); open = null } }
  const lap = name => { const was = open?.name ?? null; close(); if (name) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); open = { q, name } } return was }
  const take = async () => { const { k, mine, warm } = line.shift(), sum = { all: 0 }; for (const { q, name } of mine) { const v = await answer(gl, q); gl.deleteQuery(q); if (v !== null) { sum[name] = (sum[name] ?? 0) + v; sum.all += v } } if (!warm) for (const n in sum) (all[k][n] ??= []).push(sum[n]) }
  for (let r = -2; r < rounds; r++) for (const [k, set] of Object.entries(variants)) {
    set(R.Stage, stage); stage.tick(2 + r / 60, 1 / 60, far); stage.dirtyShadow = true
    watch.clock = { lap, tally() {}, sifted() {} }; lap('page'); stage.draw(canvas, w, h); close(); watch.clock = null; gl.flush()
    line.push({ k, mine: asked, warm: r < 0 }); asked = []
    if (line.length > 2) await take()
  }
  while (line.length) await take()
  R.Stage.ordered = true
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, t]) => [n, middle(t)]).filter(([, t]) => t > .04))]))
}
/** Milliseconds on the processor for one step of the world and one picture. The picture is tiny, so nobody waits for the chip. */
export async function frames({ R, stage, canvas }, n, ordered = true) {
  const steps = [], draws = []; R.Stage.ordered = ordered
  for (let i = 0; i < n; i++) { const a = performance.now(); stage.tick(9 + i / 60, 1 / 60, far); const b = performance.now(); stage.draw(canvas, 192, 120); steps.push(b - a); draws.push(performance.now() - b); if (i % 8 === 7) await new Promise(r => setTimeout(r, 4)) }
  R.Stage.ordered = true; return { step: middle(steps), draw: middle(draws), orders: stage.told.orders }
}

const light = (d, i) => (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255
/**
 * Draws the scene for a left and a right eye, 63 mm apart, in one print. Then it follows every visible point of the left picture into the
 * right one: both should show the same there. What differs is what the two eyes would argue about. The numbers are in percent of full light.
 */
export function eyes(one, print, w, h, apart = .063) {
  const { R, stage, canvas } = one, gl = R.Stage.card.getContext(), s = stage.settings, was = { style: s.style, eyes: stage.eyes }
  const d = s.look.map((v, i) => v - s.from[i]), far_ = Math.hypot(...d), right = [-d[2], 0, d[0]].map(v => v / Math.hypot(d[0], d[2]) * apart / 2)
  s.style = print
  const shot = side => {
    const move = p => p.map((v, i) => v + side * right[i]); stage.eyes = { from: move(s.from), look: move(s.look), lens: s.lens, exact: true }
    const data = picture(one, w, h).slice(), dist = new Float32Array(4 * w * h), { B } = stage.drawn
    R.Stage.card.setRenderTarget(B.main); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, dist); gl.readBuffer(gl.COLOR_ATTACHMENT0); R.Stage.card.setRenderTarget(null)
    return { data, dist, url: canvas.toDataURL('image/jpeg', .9) }
  }
  const L = shot(-1), Q = shot(1), focal = h / 2 / Math.tan(s.lens * Math.PI / 360); let argue = 0, seen = 0, lit = 0, dark = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = 4 * (y * w + x), l = light(L.data, i); lit += l; if (l < .06) dark++
    const z = L.dist[4 * ((h - 1 - y) * w + x) + 3]; if (z > 500) continue
    const X = x - focal * apart / z, x0 = Math.floor(X), k = X - x0; if (x0 < 0 || x0 > w - 2) continue
    if (Math.abs(Q.dist[4 * ((h - 1 - y) * w + x0) + 3] - z) > .02 * z || Math.abs(Q.dist[4 * ((h - 1 - y) * w + x0 + 1) + 3] - z) > .02 * z) continue          // hidden from the right eye
    const j = 4 * (y * w + x0); argue += Math.abs(l - (light(Q.data, j) * (1 - k) + light(Q.data, j + 4) * k)); seen++
  }
  Object.assign(stage, { eyes: was.eyes }); s.style = was.style
  return { url: L.url, argue: +(100 * argue / seen).toFixed(1), light: +(100 * lit / w / h).toFixed(0), clear: +(100 * dark / w / h).toFixed(0) }
}
