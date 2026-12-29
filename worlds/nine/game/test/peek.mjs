// A quick look at scenes without a browser: a small rasterizer with ink lines, a sun shadow and mist.
// node test/peek.mjs out.png width cols file[:turn[:tilt]] …      options by env: BLACK=1 (silhouettes only), T=seconds, RATIO=height by width, SET='hour=18.5,…' (sliders)
// It follows the lambdas of chapter 16 for light, air, water and sky, with the sky in place of a true mirror.
import fs from 'node:fs'
import zlib from 'node:zlib'
import * as R from '../site/lib/reverie.js'
import { partAndPlace } from '../site/lib/judge.js'
import { withGrowth } from '../site/lib/biotope.js'
import { here, missing, fetched } from '../site/lib/later.js'
for (const f of process.argv) { const file = f.split(':')[0]; if (file.endsWith('.js') && fs.existsSync(file)) await fetched(missing(fs.readFileSync(file, 'utf8'))) }
if (process.argv.some(f => fs.existsSync(f.split(':')[0]) && f.includes('.js') && /\b(kernel|carve|engine)\(/.test(fs.readFileSync(f.split(':')[0], 'utf8')))) await R.compiler()
const { compile, reader, palettes, kindOf, point } = R
const pal = await import('../site/lib/palettes.js'), { inScript, slidersOf, BARE } = await import('../site/lib/light.js'), { placed } = await import('../site/lib/stage.js')
const SET = Object.fromEntries((process.env.SET ?? '').split(',').filter(Boolean).map(q => { const [k, v] = q.split('='); return [k, isNaN(v) ? v : +v] }))
// The settings of a place that are lambdas, as they are at this moment, also on the way to another place.
export const moment = (s, values, t = 0) => { const now = placed(s, { p: slidersOf(values), t, walked: R.instant.walked }); return { ...now, mist: s.without?.includes('air') ? 0 : now.mist, values } }
const [, , out, W0 = 480, cols = 2, ...files] = process.argv, W = +W0, H = Math.round(W * +(process.env.RATIO ?? .625)), BLACK = !!process.env.BLACK, T = +(process.env.T ?? 0), SS = +(process.env.SS ?? 1), WAY = process.env.WAY          // WAY=straw: the trodden ways in this color, on a ground of moss, for looking whether one can see them
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export function load(code, values = SET) {
  let shown
  const all = { ...R, ...here }; new Function(...Object.keys(all), 'show', `{${code}\n}`)(...Object.values(all), (thing, where) => { shown = partAndPlace(thing, where) })
  const s = shown.where.state, graph = compile(withGrowth(shown.part, s), { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, values })
  const session = new R.Session(graph, { height: reader(s.ground ?? s.base ?? 0), water: s.water ?? -Infinity })
  if (graph.roaming?.size) { let n = 0; do { session.tiler.step(1e9) } while (session.tiler.waiting && n++ < 9) }
  return { s, graph, session, exposure: shown.exposure, film: shown.film }
}
// Let the world run for some seconds, with a goal for whoever listens to clicks.
export function run({ graph, session }, seconds, goal) {
  const far = { at: { x: 99, y: 0, z: 99 }, on: false }, hear = session.agents.filter(a => a.part.ons.click)
  if (goal) for (const a of hear.length ? hear : session.agents.filter(a => a.part.keeps.length)) a.self.goal = { x: goal[0], y: 0, z: goal[1] }
  session.budget = 1e9
  for (let k = 0; k < seconds * 30; k++) session.tick(1 / 30, far)
}
// Where the camera of place().follow() stands when it has come to rest.
export function chase({ s, graph }) {
  if (!s.follow) return s
  const { name, behind, above, height } = s.follow, who = graph.find(name)[0]; if (!who) return s
  const m = who.matrix, at = who.self?.at ?? { x: m[12], y: m[13], z: m[14] }, turn = who.self?.heading ?? Math.atan2(m[8], m[10]), look = [at.x, at.y + height, at.z], long = Math.hypot(behind, above), side = -behind / long
  const back = [side * Math.sin(turn), above / long, side * Math.cos(turn)], hill = R.hit(s.ground ?? s.base ?? -99, look, back, { reach: long }), free = hill ? Math.max(.25, (hill.far - .3) / long) : 1
  return { ...s, look, from: look.map((q, i) => q + back[i] * long * free) }
}
function settleLive(graph, t) {
  // Work out live settings at time t, and move everything below.
  graph.each(n => { if (!n.live?.length) return; const c = n.context; c.t = t; c.since = 1e6; c.self = n.self ?? n; c.near = () => []; c.player = c.pointer; for (const name of n.live) { const MOVES = ['turn', 'tilt', 'roll', 'lift', 'push', 'size', 'follow']; const v = R.resolve(n.part.set[name], c); (MOVES.includes(name) ? n.move : n.paint)[name] = v } })
  const inv = m => { // affine inverse
    const [a, b, c2, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c2 * C || 1e-12
    const r = [A / D, (c2 * h - b * i) / D, (b * f - c2 * e) / D, 0, B / D, (a * i - c2 * g) / D, (c2 * d - a * f) / D, 0, C / D, (b * g - a * h) / D, (a * e - b * d) / D, 0, 0, 0, 0, 1]
    r[12] = -(r[0] * x + r[4] * y + r[8] * z); r[13] = -(r[1] * x + r[5] * y + r[9] * z); r[14] = -(r[2] * x + r[6] * y + r[10] * z); return r }
  const go = (n, before, moved) => { const old = n.matrix; if (moved || n.live?.length || n.placed) n.matrix = graph.settle(n); const m = moved || n.live?.length > 0 || !!n.placed; for (const l of n.lines) for (const k of l.kids) { if (m) k.from = R.multiply(n.matrix, R.multiply(inv(old), k.from)); go(k, old, m) } }
  go(graph.tree, null, false)
}
function camera(s, turn = 0, tilt = 0, w = W, h = H) {
  let from = s.from, look = s.look
  const d = sub(from, look), r = Math.hypot(...d), a = Math.atan2(d[0], d[2]) + turn, own = Math.asin(d[1] / r), b = clamp(own + tilt, s.exact ? Math.min(-.12, own) : -.12, 1.5)
  const eye = [look[0] + r * Math.sin(a) * Math.cos(b), look[1] + r * Math.sin(b), look[2] + r * Math.cos(a) * Math.cos(b)]
  const floor = s.ground; if (floor !== null) eye[1] = Math.max(eye[1], reader(floor)(eye[0], eye[2]) + .35); if (s.water !== null) eye[1] = Math.max(eye[1], s.water + .25)
  const z = unit(sub(eye, look)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(s.lens * Math.PI / 360)
  return { eye, x, y, z, f, w, h, to: p => { const q = sub(p, eye), c = -dot(q, z); return [(dot(q, x) * f / c / (w / h) * .5 + .5) * w, (.5 - dot(q, y) * f / c * .5) * h, c] } }
}
// A surface with a color of its own at every corner: light, dark and how much of it, as the stage works them out.
function stained({ list, share }, C, S) {
  const m = list.length, n = share.length / m, light = new Float32Array(3 * n), dark = new Float32Array(3 * n), much = new Float32Array(n), c = list.map(C), d = list.map(S)
  for (let i = 0; i < n; i++) { let sum = 0; for (let j = 0; j < m; j++) { const w = share[i * m + j]; sum += w; for (let k = 0; k < 3; k++) { light[3 * i + k] += w * c[j][k]; dark[3 * i + k] += w * d[j][k] } } much[i] = Math.min(1, sum); if (sum) for (let k = 0; k < 3; k++) { light[3 * i + k] /= sum; dark[3 * i + k] /= sum } }
  return { light, dark, much }
}
export function draw({ s: given, graph }, {  turn = 0, tilt = 0, w = W * SS, h = H * SS, black = BLACK } = {}) {
  R.instant.t = T; const s = moment(given, graph.values, T), P = typeof s.palette === 'string' ? palettes[s.palette] : s.palette, power = s.sun[2] ?? 1, off = k => s.without?.includes(k), scene = { palette: P, values: graph.values, t: T }
  const own = Object.fromEntries(['light', 'air', 'haze', 'water', 'sky'].map(k => [k, off(k) ? BARE[k] : s.own?.[k]]).filter(([, v]) => v !== undefined && v !== null)), run = {}
  let below = null, above = null; const more = { mirror: { here: () => above }, bottom: { here: () => below } }; for (const k in own) run[k] = inScript(k, own[k], { ...scene, more })
  const spotAt = (pos, dir, far) => ({ far, sunward: dot(dir, sun), 'at.x': pos[0], 'at.y': pos[1], 'at.z': pos[2], t: T })
  const C = v => pal.color(v, P), S = v => pal.shadowOf(v, P), cam = camera(s, turn, tilt, w, h)
  const [sa, sh] = s.sun.slice(0, 2).map(d => d * Math.PI / 180), sun = [Math.sin(sa) * Math.cos(sh), Math.sin(sh), -Math.cos(sa) * Math.cos(sh)]
  const depth = new Float32Array(w * h).fill(1e9), id = new Int32Array(w * h).fill(-1), col = new Float32Array(w * h * 3), nor = new Float32Array(w * h * 3), glowing = new Float32Array(w * h)
  const objs = [], glass = []
  graph.each(n => { if (!n.shape || n.paint.marks === 'beam') return; if (n.paint.marks === 'glass') { glass.push(n); return } let m; try { m = n.shape.mesh() } catch (e) { console.log('no surface:', [...(function* () { for (let a = n; a; a = a.up) yield a.name })()].join(' < '), '|', e.message.slice(0, 80)); return } const p = n.paint; const tint = p.tint ?? 'stone'; objs.push({ m, M: n.matrix, tint: C(tint), shade: p.shade !== undefined ? C(p.shade) : S(tint), tip: C(p.fade ?? tint), glow: p.glow ?? 0, land: p.marks === 'land', plain: n.shape.plain, mossy: p.marks === 'mossy' || p.marks === 'stone', hue: m.hue && stained(m.hue, C, S) }) })
  // Twelve lamps, chosen as on the stage: always the one farthest from those that are chosen already.
  const lamps = [], bright = []; if (!off('lamps')) graph.each(n => { const within = () => { for (let a = n; a; a = a.up) if (s.lamps.includes(a.name)) return true }; if (n.shape && n.paint.glow > .02 && (!s.lamps || within())) bright.push({ at: [n.matrix[12], n.matrix[13], n.matrix[14]], glow: n.paint.glow, tint: C(n.paint.tint ?? 'light') }) })
  while (lamps.length < Math.min(12, bright.length)) { let best = bright[0], far = -1; if (lamps.length) for (const b of bright) { const d = Math.min(...lamps.map(l => Math.hypot(...sub(l.at, b.at)))); if (d > far) { far = d; best = b } } lamps.push(best) }
  const lampColor = [0, 1, 2].map(k => lamps.reduce((q, l) => q + l.tint[k], 0) / Math.max(1, lamps.length)), lampK = Math.min(1.6, bright.length / Math.max(1, lamps.length) * .5 + .5), night = 1 - .72 * smooth(.1, .42, dot(C('sky'), [.3, .59, .11]))
  const lampsAt = (pos, N) => { let q = 0; for (const l of lamps) { const d = sub(l.at, pos), r = Math.hypot(...d); if (r < 4) q += l.glow * lampK * (1 - r / 4) ** 2 * (.35 + .65 * smooth(-.1, .5, dot(N, d) / Math.max(r, .01))) * 1.5 } const c = lampColor.map(v => v * q); return c.map(v => v / (1 + .3 * (c[0] + c[1] + c[2])) * night) }
  if (s.ground !== null) {
    const g = reader(s.ground), N = 260, wet = reader(s.wet ?? 0), trail = reader(s.trail ?? 0), position = [], index = [], normal = [], along = [], R0 = 95
    const at = i => { const u = i / N * 2 - 1; return Math.sign(u) * (Math.abs(u) * 20 + (R0 - 20) * Math.abs(u) ** 3.2) }
    const sheet = kindOf(s.ground) === 'ground' ? s.ground.sheet : null
    if (sheet) { for (const v of sheet.position) position.push(v); for (const v of sheet.index) index.push(v); for (let i = 0; i < position.length; i += 3) { const [x, , z] = position.slice(i, i + 3), e = .1; normal.push(...unit([(g(x - e, z) - g(x + e, z)) / (2 * e), 1, (g(x, z - e) - g(x, z + e)) / (2 * e)])); along.push(1 + clamp(trail(x, z))) } }
    else for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = at(i), z = at(j), r = Math.hypot(x, z), fade = 1 - .85 * clamp((r - 26) / 30), e = .1; position.push(x, g(x, z) * fade, z); normal.push(...unit([(g(x - e, z) - g(x + e, z)) / (2 * e), 1, (g(x, z - e) - g(x, z + e)) / (2 * e)])); along.push(1 + clamp(trail(x, z))) }
    if (!sheet) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; index.push(a, c, b, b, c, d) }
    const [t, sh2, rk] = s.tint; objs.push({ m: { position, normal, along, index }, M: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], tint: C(t), shade: C(sh2), tip: C(rk), glow: 0, land: true, plain: true, base: true })
  }
  // shadows: depth from the sun
  const SN = 700, ext = s.extent * 1.3, sx = unit(cross([0, 1, 0], sun)), sy = cross(sun, sx), smap = new Float32Array(SN * SN).fill(-1e9), look = s.look
  const toSun = p => { const q = sub(p, [look[0], 0, look[2]]); return [(dot(q, sx) / ext * .5 + .5) * SN, (dot(q, sy) / ext * .5 + .5) * SN, dot(q, sun)] }
  if (!black) for (const o of objs) { if (o.base) continue; const { position: p, index: I } = o.m, n = p.length / 3, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = toSun(point(o.M, [p[3 * i], p[3 * i + 1], p[3 * i + 2]])); q[3 * i] = v[0]; q[3 * i + 1] = v[1]; q[3 * i + 2] = v[2] }
    tri(I, q, SN, SN, (x, y, z) => { const k = y * SN + x; if (z > smap[k]) smap[k] = z }, false) }
  let no = 0
  for (const o of objs) {
    const { position: p, index: I, normal: nn, along } = o.m, n = p.length / 3, q = new Float32Array(n * 3), wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), M = o.M, near = .1
    const s2 = [0, 4, 8].map(k => M[k] ** 2 + M[k + 1] ** 2 + M[k + 2] ** 2 || 1e-9)
    for (let i = 0; i < n; i++) { const v = point(M, [p[3 * i], p[3 * i + 1], p[3 * i + 2]]), c = cam.to(v); q[3 * i] = c[0]; q[3 * i + 1] = c[1]; q[3 * i + 2] = c[2]; wp[3 * i] = v[0]; wp[3 * i + 1] = v[1]; wp[3 * i + 2] = v[2]
      const a = nn[3 * i] / s2[0], b = nn[3 * i + 1] / s2[1], d = nn[3 * i + 2] / s2[2], N = unit([M[0] * a + M[4] * b + M[8] * d, M[1] * a + M[5] * b + M[9] * d, M[2] * a + M[6] * b + M[10] * d]); wn[3 * i] = N[0]; wn[3 * i + 1] = N[1]; wn[3 * i + 2] = N[2] }
    const me = o.plain ? 0 : ++no
    tri(I, q, w, h, (x, y, z, a, b, c, i, j, k) => {
      const at = y * w + x; if (z >= depth[at] || z < near) return
      depth[at] = z; id[at] = me; if (black) return
      const u = along[i] * a + along[j] * b + along[k] * c; let N = [0, 1, 2].map(d => wn[3 * i + d] * a + wn[3 * j + d] * b + wn[3 * k + d] * c); const pos = [0, 1, 2].map(d => wp[3 * i + d] * a + wp[3 * j + d] * b + wp[3 * k + d] * c)
      if (dot(N, sub(cam.eye, pos)) < 0 && !o.land) N = N.map(v => -v)
      let t = o.tint, sh = o.shade, lit = dot(N, sun), open = power; const facing = lit
      if (o.hue) { const { light: L, dark: D, much } = o.hue, w = much[i] * a + much[j] * b + much[k] * c, at3 = (A, d) => A[3 * i + d] * a + A[3 * j + d] * b + A[3 * k + d] * c; t = mix(mix(t, o.tip, smooth(.25, 1, u)), [0, 1, 2].map(d => at3(L, d)), w); sh = mix(sh, [0, 1, 2].map(d => at3(D, d)), w); if (o.mossy) { const g = smooth(.45, .9, N[1]) * .7; t = mix(t, C('moss'), g); sh = mix(sh, C('under'), g) } } else
      if (o.land) { const steep = smooth(.75, .55, N[1]); t = mix(t, o.tip, steep); if (WAY) { t = mix(C('moss'), t, .35); sh = mix(C('under'), sh, .35) } if (u > 1) t = mix(t, C(WAY ?? 'petal'), (u - 1) * (WAY ? .95 : .75)) } else { t = mix(t, o.tip, smooth(.25, 1, u)); if (o.mossy) { const g = smooth(.45, .9, N[1]) * .7; t = mix(t, C('moss'), g); sh = mix(sh, C('under'), g) } }
      if (off('shadows')) ; else if (lit > .02 && smap.length) { const e = toSun([pos[0] + N[0] * .06, pos[1] + N[1] * .06, pos[2] + N[2] * .06]), X = e[0] | 0, Y = e[1] | 0; if (X > 0 && Y > 0 && X < SN && Y < SN && smap[Y * SN + X] > e[2] + .12) lit = open = 0 }
      const l = smooth(.02, .22, lit) * power; const shine = lamps.length ? lampsAt(pos, N) : [0, 0, 0]; let cc = mix(sh, t, .12 + .88 * l).map((v, k) => v + (t[k] * .9 + .03) * shine[k]);
      if (run.light) { const v = unit(sub(cam.eye, pos)), far = Math.hypot(...sub(cam.eye, pos)); cc = run.light({ ...spotAt(pos, v.map(q => -q), far), tint: t, shade: sh, facing, sunlit: open, right: N[0], top: N[1], front: N[2], aslant: 1 - Math.abs(dot(N, v)), lamps: shine.map(v => .9 * v), grain: 0, usual: cc }) } cc = mix(cc, t.map(v => Math.min(1.3, v * 1.15 + .12)), clamp(o.glow))
      col.set(cc, at * 3); nor.set(N, at * 3); glowing[at] = o.glow
    }, true)
  }
  // glass: a line where one looks along it, a little sky, and a bright window on the side of the sun. It lies over the finished picture.
  const over = new Float32Array(w * h * 4), C0 = C
  for (const n of glass) {
    const { position: p, index: I, normal: nn, along } = n.shape.mesh(), M = n.matrix, N = p.length / 3, q = new Float32Array(N * 3), wp = [], wn = []
    for (let i = 0; i < N; i++) { const v = point(M, [p[3 * i], p[3 * i + 1], p[3 * i + 2]]), c = cam.to(v); q.set(c, 3 * i); wp.push(v); wn.push(unit([0, 1, 2].map(k => M[k] * nn[3 * i] + M[k + 4] * nn[3 * i + 1] + M[k + 8] * nn[3 * i + 2]))) }
    tri(I, q, w, h, (x, y, z, a, b, c, i, j, k) => {
      const at = y * w + x; if (z > depth[at] || z < .1) return
      const pos = [0, 1, 2].map(d => wp[i][d] * a + wp[j][d] * b + wp[k][d] * c), v = unit(sub(cam.eye, pos)); let m = unit([0, 1, 2].map(d => wn[i][d] * a + wn[j][d] * b + wn[k][d] * c)); if (dot(m, v) < 0) m = m.map(e => -e)
      const f = dot(m, v), right = unit(cross([0, 1, 0], v)), side = dot(unit([m[0], 0, m[2]]), right) * Math.sign(dot(sun, right) + 1e-4), u = along[i] * a + along[j] * b + along[k] * c
      let A = .05 + .42 * (1 - f) ** 2.4, C = mix(C0('foam'), C0('sky'), .65), shine = smooth(.52, .56, side) * (1 - smooth(.70, .74, side)) * smooth(.1, .16, u) * (1 - smooth(.8, .88, u)) * (1 - smooth(.55, .95, Math.abs(m[1])))
      C = mix(C, C0('light'), shine); A = Math.max(A, .62 * shine); const line = 1 - smooth(.13, .2, f); C = mix(C, C0('ink'), line); A = Math.max(A, .82 * line)
      const o = over[at * 4 + 3], t = A + o * (1 - A); for (let d = 0; d < 3; d++) over[at * 4 + d] = t ? (C[d] * A + over[at * 4 + d] * o * (1 - A)) / t : 0; over[at * 4 + 3] = t
    }, true)
  }
  const px = new Uint8Array(w * h * 3), haze = C('haze'), sky = C('sky'), sunC = C('sun'), cliff = C('cliff'), ink = C('ink'), water = C('water'), foam = C('foam'), deep = C('deep')
  const skyAt = d => { const up = clamp(d[1]); let c = mix(haze, mix(haze, sky, .62), smooth(0, .16, up)); c = mix(c, sky, smooth(.08, .55, up)); const k = Math.max(0, dot(d, sun)); c = c.map((v, i) => v + sunC[i] * (.2 * k ** 6 + .3 * k ** 48) * power); if (s.planet) { const [pt, ph, ps] = s.planet, a = pt * Math.PI / 180, e = ph * Math.PI / 180, q = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], ang = Math.acos(clamp(dot(d, q), -1, 1)); if (ang < ps) c = mix(C('petal'), haze, .5) } if (Math.acos(clamp(k, -1, 1)) < .075) c = mix(c, sunC, power); return c }
  const heaven = d => { const c = skyAt(d); return run.sky ? run.sky({ way: d, turn: Math.atan2(d[0], -d[2]) * 180 / Math.PI, height: Math.asin(clamp(d[1], -1, 1)) * 180 / Math.PI, fromSun: Math.acos(clamp(dot(d, sun), -1, 1)) * 180 / Math.PI, t: T, usual: c }) : c }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y * w + x, dir = unit([0, 1, 2].map(k => cam.x[k] * ((x + .5) / w * 2 - 1) * (w / h) / cam.f + cam.y[k] * (1 - (y + .5) / h * 2) / cam.f - cam.z[k])), fore = -dot(dir, cam.z)
    let c, z = depth[at], hitWater = null
    if (black) { const v = id[at] > 0 ? 20 : id[at] === 0 ? 150 : 240; px.fill(v, at * 3, at * 3 + 3); continue }
    if (s.water !== null && dir[1] < 0) { const t = (cam.eye[1] - s.water) / -dir[1]; if (t * fore < z) hitWater = t }
    const air = (c, t) => { const p = cam.eye.map((v, k) => v + dir[k] * t), low = Math.exp(-Math.max(0, p[1]) * .1), a = clamp(1 - Math.exp(-s.mist * (Math.max(0, (t - 7) * .026) ** 1.5 * (.55 + .45 * low)))) * (s.far ? 1 : 0), q = spotAt(p, dir, t), share = run.air ? clamp(run.air({ ...q, usual: a })) : a, usual = mix(mix(cliff, haze, .45), skyAt(unit([dir[0], Math.max(dir[1], 0) * .5, dir[2]])), smooth(.15, .85, share)); return share < .004 ? c : mix(c, run.haze ? run.haze({ ...q, share, beyond: skyAt(dir), usual }) : usual, share) }
    if (hitWater !== null) { const under = z < 1e8 ? z / fore - hitWater : 9; c = mix(foam, water, smooth(0, .5, under)); c = mix(c, deep, smooth(.5, 3, under) * .6); above = heaven([dir[0], -dir[1], dir[2]]); below = z < 1e8 ? [col[at * 3], col[at * 3 + 1], col[at * 3 + 2]] : deep; c = mix(c, above, .45); if (run.water) c = run.water({ ...spotAt(cam.eye.map((v, k) => v + dir[k] * hitWater), dir, hitWater), deep: under * Math.abs(dir[1]), aslant: 1 - Math.abs(dir[1]), usual: c }); c = air(c, hitWater) }
    else if (z > 1e8) c = heaven(dir)
    else { c = [col[at * 3], col[at * 3 + 1], col[at * 3 + 2]]; c = air(c, z / fore)
      // ink where depth, identity or direction jumps
      let e = 0; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const b = Y * w + X; if (depth[b] > z * 1.06 + .1 || id[b] !== id[at] && depth[b] > z - .001) e = Math.max(e, 1); else if (nor[b * 3] * nor[at * 3] + nor[b * 3 + 1] * nor[at * 3 + 1] + nor[b * 3 + 2] * nor[at * 3 + 2] < .55) e = Math.max(e, .55) }
      if (e) c = mix(c, air(ink, z / fore), e * .8) }
    if (over[at * 4 + 3]) c = mix(c, [over[at * 4], over[at * 4 + 1], over[at * 4 + 2]], over[at * 4 + 3])
    for (let k = 0; k < 3; k++) px[at * 3 + k] = Math.round(255 * clamp(c[k]) ** (1 / 2.2))
  }
  return { px, w, h, tris: objs.reduce((t, o) => t + o.m.index.length / 3, 0) }
}
function tri(I, q, w, h, put, persp) {
  for (let t = 0; t < I.length; t += 3) {
    const i = I[t], j = I[t + 1], k = I[t + 2], x0 = q[3 * i], y0 = q[3 * i + 1], z0 = q[3 * i + 2], x1 = q[3 * j], y1 = q[3 * j + 1], z1 = q[3 * j + 2], x2 = q[3 * k], y2 = q[3 * k + 1], z2 = q[3 * k + 2]
    if (persp && (z0 < .1 || z1 < .1 || z2 < .1)) continue
    const D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(D) < 1e-9) continue
    const a0 = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), a1 = Math.min(w - 1, Math.floor(Math.max(x0, x1, x2) - .5)), b0 = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), b1 = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2) - .5))
    for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) {
      const px = x + .5, py = y + .5; let b = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / D, c = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / D, a = 1 - b - c
      if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue
      if (persp) { const iz = a / z0 + b / z1 + c / z2, z = 1 / iz; put(x, y, z, a / z0 * z, b / z1 * z, c / z2 * z, i, j, k) } else put(x, y, a * z0 + b * z1 + c * z2, a, b, c, i, j, k)
    }
  }
}
export function png(px, w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(px.buffer, px.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1) }
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = table[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 }
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))])
}
export function shrink({ px, w, h }, k) { if (k === 1) return { px, w, h }; const W = w / k, H = h / k, o = new Uint8Array(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += px[((y * k + j) * w + x * k + i) * 3 + c]; o[(y * W + x) * 3 + c] = s / k / k } return { px: o, w: W, h: H } }
export { settleLive }
if (process.argv[1]?.endsWith('peek.mjs')) {
  const n = files.length, C = Math.min(+cols, n), Rr = Math.ceil(n / C), big = new Uint8Array(W * C * H * Rr * 3).fill(255)
  for (const [k, item] of files.entries()) {
    const [f, turn = 0, tilt = 0] = item.split(':'), t0 = Date.now()
    try {
      const sc = load(fs.readFileSync(f, 'utf8')), t1 = Date.now(), go = process.env.WALK?.split(',').map(Number); if (go) run(sc, go.at(-1), go.length > 1 ? go : null); if (T || go) settleLive(sc.graph, T || go.at(-1)); sc.s = chase(sc)
      const r = draw(sc, { turn: +turn, tilt: +tilt }), im = shrink(r, SS), X = k % C * W, Y = Math.floor(k / C) * H
      for (let y = 0; y < H; y++) big.set(im.px.subarray(y * W * 3, (y + 1) * W * 3), ((Y + y) * W * C + X) * 3)
      console.log(f.split('/').at(-1), sc.graph.total, 'copies', Math.round(r.tris / 1000) + 'k tris', 'compile', t1 - t0, 'draw', Date.now() - t1)
    } catch (e) { console.log(f, 'FAILED', e.message, e.hint ?? '', e.stack?.split('\n')[1]) }
  }
  fs.writeFileSync(out, png(big, W * C, H * Rr))
}
