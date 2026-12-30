// What stands between a sound and an ear, and what sends it back. The rays are those of the true light (trace.js), only what they carry is another thing.
import { lists, first, inBoxes } from './trace.js'
import { random } from './core.js'
import { MARKS } from './press.js'
export const AIR = 343
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], size = a => Math.hypot(a[0], a[1], a[2]), along = (o, d, t) => [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]]

// How much of a sound comes back from a surface, first of its deep and then of its high tones. The marks decide it, as they decide what a surface is made of.
const NAMES = Object.keys(MARKS), HARD = [.96, .92], BACK = { stone: HARD, agate: HARD, opal: HARD, iron: HARD, metal: HARD, glass: HARD, pane: HARD, plain: [.9, .8], land: [.75, .45], bark: [.88, .7], mossy: [.6, .22], leaf: [.6, .3], crown: [.55, .25], cap: [.75, .4], skin: [.7, .4] }

// #region largest
// Everything that is large and stands still, as [shape, copy], and the shape is a plain one. The largest come first, and when there are enough triangles, the others are left out. Nobody shall wait for the walls.
function largest(graph, least = .8) {
  const found = [], seen = new Set(), out = []; let many = 0; graph.each(n => { if (!n.shape || n.self || n.live?.length || ['film', 'veil', 'beam'].includes(n.paint.marks)) return; const m = n.matrix, r = reachOf(n.shape.mesh()) * Math.hypot(m[4], m[5], m[6]); if (r >= least) found.push([r, n]) }); found.sort((a, b) => b[0] - a[0])
  for (const [, n] of found.slice(0, 2500)) { const shape = plainly(n.shape); if (!seen.has(shape)) { if (many > 5e4) continue; seen.add(shape); many += shape.mesh().index.length / 3 } out.push([shape, n]) } return out
}
// #endregion
// #region walls
// Only what is large and stands still counts. A wave of 340 hertz is a meter long, and it takes no notice of a leaf.
export class Walls {
  // The same in small steps, for a page that has to go on in between: whatever takes long is worked out shape by shape, and after that the walls themselves are quick.
  static *slowly(graph, settings) { for (const [shape] of largest(graph)) { inBoxes(shape.mesh()); yield } return new Walls(graph, settings) }
  constructor(graph, settings) {
    const all = largest(graph), large = { each: f => { for (const [shape, n] of all) f(shape === n.shape ? n : Object.create(n, { shape: { value: shape } })) } }
    this.water = settings.water ?? -Infinity; this.lists = lists(large, settings, { coarse: true }); this.marks = new Map(); const L = this.lists
    this.back = Array.from({ length: L.count.copies }, (_, k) => BACK[NAMES[L.copies[44 * k + 36] % 32 | 0]] ?? BACK.plain)
  }
  // The first thing on the way from o in the direction d. The water sends back everything.
  meet(o, d, reach = 400) {
    const h = first(this.lists, o, d, { reach }), wet = d[1] < -1e-6 && o[1] > this.water ? (this.water - o[1]) / d[1] : Infinity
    if (wet < (h?.far ?? reach)) return { far: wet, face: [0, 1, 0], back: HARD }
    if (!h) return null
    const L = this.lists, C = L.copies, i = 12 * h.tri, k = 44 * h.copy, T = L.sides, G = 16 * h.copy, a = [T[i + 4], T[i + 5], T[i + 6]], b = [T[i + 8], T[i + 9], T[i + 10]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = L.doors
    let f = [0, 1, 2].map(j => D[G + j] * n[0] + D[G + 4 + j] * n[1] + D[G + 8 + j] * n[2]); const l = size(f) || 1, turn = f[0] * d[0] + f[1] * d[1] + f[2] * d[2] > 0 ? -1 : 1; f = f.map(v => turn * v / l)
    return { far: h.far, face: f, back: this.back[h.copy] }
  }
  free(a, b) { const d = minus(b, a), l = size(d); if (l < .3) return true; const u = d.map(v => v / l), h = first(this.lists, along(a, u, .05), u, { reach: l - .1 }); return !h || h.far > l - .35 }
  // #region detour
  // How much longer is the way around whatever stands between a and b? 0: nothing does. The way goes over a point above the obstacle or beside it, and the shortest one counts.
  detour(a, b) {
    if (this.free(a, b)) return 0
    const d = minus(b, a), l = size(d), u = d.map(v => v / l), hit = first(this.lists, a, u, { reach: l })?.far ?? l / 2, back = first(this.lists, b, u.map(v => -v), { reach: l })?.far ?? l / 2, m = along(a, u, (hit + Math.max(hit, l - back)) / 2), side = [-u[2], 0, u[0]]; let best = Infinity
    for (const way of [[0, 1, 0], side, side.map(v => -v)]) for (const far of [.3, .6, 1, 1.6, 2.5, 4, 6.5, 10, 16, 26]) {
      const p = along(m, way, far), more = size(minus(p, a)) + size(minus(b, p)) - l; if (more >= best) break; if (this.free(a, p) && this.free(p, b)) { best = more; break } }
    return Math.min(best, 30)
  }
  // #endregion
  // #region answers
  // What do the walls send back, if a sound of strength 1 sounds at the place from? Rays go out from the ear. Wherever one meets a wall, it asks whether the sound can be seen from there, and then it goes on in another direction.
  // This is how the light was found in chapter 22, with one difference: here it counts how long the way was. The answer is a list of echoes, each as [seconds on the way, how much, which way, how much of the high tones].
  *answers(from, ear, { rays = 260, turns = 5, seed = 1, own = false, paths = null } = {}) {
    const rng = random(`answers ${seed}`), bins = new Map(), step = .005; let went = 0, met = 0, left = 0, kept = 0
    for (let r = 0; r < rays; r++) {
      const y = 1 - 2 * (r + .5) / rays, a = r * 2.399963 + seed, q = Math.sqrt(1 - y * y); let o = ear, d = [q * Math.cos(a), y, q * Math.sin(a)], way = wayOf(d), low = 1, high = 1, far = 0; const track = [ear]
      for (let t = 0; t < turns; t++) {
        const h = this.meet(o, d); if (!h || far + h.far > 1000) { left++; break } far += h.far; if (own) { went += h.far; met++; kept += Math.log(h.back[0]) }
        o = along(along(o, d, h.far), h.face, .03); low *= h.back[0]; high *= h.back[1]; if (paths) track.push(o)
        const s = minus(from, o), l = size(s), c = (s[0] * h.face[0] + s[1] * h.face[1] + s[2] * h.face[2]) / l
        if (c > 0 && this.free(o, from)) { const e = 4 * c / (rays * Math.max(1, l * l)), k = Math.round((far + l) / AIR / step) * 8 + way, b = bins.get(k) ?? [0, 0]; b[0] += e * low * low; b[1] += e * high * high; bins.set(k, b); if (paths && t < 2) paths.push([...track, from]) }
        const z = Math.sqrt(1 - rng()), w = rng(2 * Math.PI), p = Math.sqrt(1 - z * z) * Math.cos(w), v = Math.sqrt(1 - z * z) * Math.sin(w), [e1, e2] = beside(h.face); d = [0, 1, 2].map(j => p * e1[j] + v * e2[j] + z * h.face[j])          // a rough wall sends it anywhere, most of it straight out
      }
      if (r % 16 === 15) yield
    }
    const all = [...bins].map(([k, [e, h]]) => [Math.floor(k / 8) * step + rng(step), Math.sqrt(e), k % 8, Math.max(.12, Math.min(1, Math.sqrt(h / e)))]), whole = all.reduce((n, e) => n + e[1] ** 2, 0), best = all.sort((a, b) => b[1] - a[1]).slice(0, 26), part = best.reduce((n, e) => n + e[1] ** 2, 0), k = part ? Math.sqrt(whole / part) : 0
    const echoes = best.map(([t, m, w, h]) => [t, m * k * (rng() < .5 ? -1 : 1), w, h]).sort((a, b) => a[0] - b[0])
    // long: how many seconds go by until a sound is a thousandth of itself. After every turn a little is lost, and whatever goes to the sky does not come back.
    const mean = met ? went / met : 0, lost = met ? -Math.log(1 - left / (left + met)) - 2 * kept / met : 9
    return { echoes, strength: Math.sqrt(whole), long: met ? Math.min(9, 13.8 * mean / AIR / Math.max(lost, .02)) : 0, open: left / rays, mean }
  }
  // #endregion
  now(from, ear, how) { const run = this.answers(from, ear, how); for (;;) { const { done, value } = run.next(); if (done) return value } }
}
// #endregion
// A sound does not see how finely something has been carved. A shape with many triangles is made plain: its corners are gathered in the cells of a grid, and one of each cell stays.
const PLAIN = new WeakMap(), plainly = shape => { if (!PLAIN.has(shape)) { const mesh = shape.mesh(); PLAIN.set(shape, mesh.index.length / 3 <= 1200 ? shape : (made => ({ mesh: () => made }))(gathered(mesh))) } return PLAIN.get(shape) }
function gathered({ position: P, normal: N, along, across, index: I }) {
  const cell = Math.min(1.5, Math.max(.1, reachOf({ position: P }) / 24)), place = new Map(), to = new Int32Array(P.length / 3), stay = []
  for (let i = 0; i < to.length; i++) { const key = Math.round(P[3 * i] / cell) + 4096 * (Math.round(P[3 * i + 1] / cell) + 4096 * Math.round(P[3 * i + 2] / cell)); let q = place.get(key); if (q === undefined) { place.set(key, q = stay.length); stay.push(i) } to[i] = q }
  const index = []; for (let t = 0; t < I.length; t += 3) { const a = to[I[t]], b = to[I[t + 1]], c = to[I[t + 2]]; if (a !== b && b !== c && c !== a) index.push(a, b, c) }
  const three = L => Float32Array.from({ length: 3 * stay.length }, (_, k) => L[3 * stay[Math.floor(k / 3)] + k % 3]), one = L => Float32Array.from(stay, i => L[i]); return { position: three(P), normal: three(N), along: one(along), across: one(across), index: Uint32Array.from(index) }
}
const REACH = new WeakMap(), reachOf = mesh => { if (!REACH.has(mesh)) { const P = mesh.position; let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, P[i] ** 2 + P[i + 1] ** 2 + P[i + 2] ** 2); REACH.set(mesh, Math.sqrt(r)) } return REACH.get(mesh) }
const wayOf = d => Math.abs(d[1]) > .8 ? d[1] > 0 ? 6 : 7 : (Math.round(Math.atan2(d[0], -d[2]) / (Math.PI / 3)) + 6) % 6
const beside = n => { const a = Math.abs(n[0]) > .7 ? [0, 1, 0] : [1, 0, 0], x = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]], l = size(x), e = x.map(v => v / l); return [e, [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]]] }

// #region screen
// What is left of a tone behind an obstacle, if the way around it is more meters longer? Maekawa has measured it with walls in 1968: a wave that is long against the detour hardly notices it.
export const behind = (hertz, more) => more <= 0 ? 1 : 1 / Math.sqrt(3 + 40 * more * hertz / AIR)
// The same as a filter: how much of the deep tones is left, and above how many hertz more is lost.
export function screen(more) {
  if (more <= 0) return { hush: 1, dull: 20000 }
  const low = behind(120, more), high = behind(2000, more) / low; return { hush: low, dull: Math.max(150, 2000 / Math.sqrt(Math.max(1 / high - 1, .01))) }
}
// #endregion
