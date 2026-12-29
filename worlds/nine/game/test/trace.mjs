// Trace scenes with the processor: the text of site/lib/paths.js, compiled as C++ (test/trace/host.cpp). For compositions, finished prints and films.
// node test/trace.mjs out.png width paths columns src/demos/a.js[:turn[:tilt]] …      T=seconds, WALK=x,z,seconds as for test/peek.mjs, NOISE=.05 MOST=1024 (more paths where it is restless), RAW=folder (keep the hidden pictures for test/develop.mjs), PLAIN=1 (light only, without ink)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, execSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { load, moment, run, chase, png } from './peek.mjs'
import { reader, resolve, multiply } from '../site/lib/reverie.js'
import { lists, weather, keyOf, gainOf } from '../site/lib/trace.js'
import { follower } from '../site/lib/paths.js'
import { WORDS, strokesOf } from '../site/lib/stage.js'
import { prints } from '../site/lib/prints.js'
import { kindOf } from '../site/lib/core.js'
import { NAMES, palettes, color } from '../site/lib/palettes.js'
import { written, slidersOf, DIRECTIONS } from '../site/lib/light.js'
import { listOf, BASE } from '../site/lib/press.js'

const here = path.dirname(new URL(import.meta.url).pathname), work = process.env.TRACE_WORK ?? path.join(os.tmpdir(), 'true-light')
// One program for every sky. It is compiled once and kept. change: a lambda that gets the text of the paths and returns another one, for experiments: chance instead of the fair dice (WILD), or other addresses for all pixels (salted).
export const WILD = t => t.replace(/vec2 dice\(uint use\)\{[^}]*\}\n/, 'vec2 dice(uint use){uint v=mixed(mixed(address+use*0x9e3779b9u)+path*0x2545f491u);return vec2(float(v>>8u),float(mixed(v+1u)>>8u))/16777216.;}\n')
export const salted = n => t => t.replace(/(vec2 dice[^}]*?)address/, `$1mixed(address+${n}u)`)
// The lines in C++ that bring the numbers from a file into the uniforms of a program.
export const valuesOf = text => [...text.matchAll(/uniform (?:highp )?(float|int|vec[234]) ([^;]+);/g)].flatMap(m => m[2].split(',').map(n => [m[1], n.trim()])).map(([type, name]) => { const [, n, many] = name.match(/^(\w+)(?:\[(\d+)\])?$/), size = { float: 1, int: 1, vec2: 2, vec3: 3, vec4: 4 }[type]; return many ? `if (given.count("${n}")) for (size_t i = 0; i < given["${n}"].size() && i < ${many * size}; i++) ((float *)${n})[i] = given["${n}"][i];` : type === 'int' ? `${n} = int(num("${n}"));` : `if (given.count("${n}")) { auto &v = given["${n}"]; for (size_t i = 0; i < v.size() && i < ${size}; i++) ((float *)&${n})[i] = v[i]; } else memset((void *)&${n}, 0, sizeof ${n});` }).join('\n')
export function program(sky = null, change = t => t) {
  fs.mkdirSync(work, { recursive: true })
  const tools = sky ? BASE.replace(/fwidth\(d\)/g, '1e-3') + DIRECTIONS + '\nfloat lum(vec3 c){return dot(c,vec3(.3,.59,.11));}\nfloat lum(float c){return c;}\n' : ''
  // The noise stands in noise.h as well, with the same numbers, but faster (checks/ch22.mjs compares them).
  const quicker = t => t.replace(/float hash\(vec2 p\)\{.*\n/, '').replace(/float noise\(vec2 p\)\{.*\n/, '#include "noise.h"\n').replace(/float fbm\(vec2 p\)\{.*\n/, '')
  const text = change((quicker(WORDS.SHARED).replace('precision highp float;', '') + '\nuniform float perPixel,usual[16],skyline,rise;\n' + tools + follower({ sky })).replace(/\/\/AIR|\/\/END|\/\/SKY|\/\/NEAREST/g, ''))
  const inc = valuesOf(text)
  const host = fs.readFileSync(path.join(here, 'trace/host.cpp'), 'utf8'), glsl = fs.readFileSync(path.join(here, 'trace/glsl.h'), 'utf8'), fast = fs.readFileSync(path.join(here, 'trace/noise.h'), 'utf8'), id = createHash('sha1').update(text + host + glsl + fast).digest('hex').slice(0, 12), bin = path.join(work, 'host-' + id)
  if (!fs.existsSync(bin)) {
    const dir = path.join(work, 'src-' + id); fs.mkdirSync(dir, { recursive: true })
    for (const [n, t] of [['paths.inc', text], ['values.inc', inc], ['host.cpp', host], ['glsl.h', glsl], ['noise.h', fast]]) fs.writeFileSync(path.join(dir, n), t)
    execFileSync('g++', ['-O3', '-march=native', '-ffast-math', '-fno-finite-math-only', '-fsingle-precision-constant', '-fno-tree-loop-distribute-patterns', '-fno-math-errno', '-std=c++17', '-pthread', '-w', 'host.cpp', '-o', bin], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'] })
  }
  return bin
}
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
// The camera of the stage (stage.js, aim).
export function cameraOf(s, w, h, turn = 0, tilt = 0) {
  const d = s.from.map((v, i) => v - s.look[i]), r = Math.hypot(...d), a = Math.atan2(d[0], d[2]) + +turn, own = Math.asin(d[1] / r), b = clamp(own + +tilt, s.exact ? Math.min(-.12, own) : -.12, 1.5)
  const eye = [s.look[0] + r * Math.sin(a) * Math.cos(b), s.look[1] + r * Math.sin(b), s.look[2] + r * Math.cos(a) * Math.cos(b)]
  if (s.ground !== null) eye[1] = Math.max(eye[1], reader(s.ground)(eye[0], eye[2]) + .35); if (s.water !== null) eye[1] = Math.max(eye[1], s.water + .25)
  const z = unit(eye.map((v, i) => v - s.look[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x), lens = w / h < 1.25 ? Math.min(75, s.lens * Math.sqrt(1.5 / (w / h))) : s.lens, th = Math.tan(lens * Math.PI / 360)
  return { eye, camX: x, camY: y, camZ: z, tanHalf: [th * w / h, th] }
}
export const hashId = p => { let h = 7; for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p.charCodeAt(i), 16777619); h ^= h >>> 15; return ((Math.imul(h, 2246822507) ^ h >>> 13) >>> 0) / 4294967296 }
// Everything that the program needs for one picture, as a file.
export function write(file, { s, graph, w, h, t = 3, turn, tilt, how = {}, paths = 16, most = 0, noise = 0, first = 0, bounces = 6, lens = [0, 1], made, camera, hidden = 1, cut = 12, every = 1, looks = 16, chance = false, press = null }) {
  const L = lists(graph, s, { made, lamps: how.lamps ?? 1, boxed: false }); if (chance) { L.count.lamps = 0; for (let i = 41; i < L.copies.length; i += 44) L.copies[i] = -1 }      // chance: nobody asks the lamps, so paths have to find them
  const P = L.palette, cam = camera ?? cameraOf(s, w, h, turn, tilt), W = Math.round(w / every), H = Math.round(h / every), px = 2 * cam.tanHalf[1] / H, sky = s.own?.sky && !s.without?.includes('sky') ? written('sky', s.own.sky) : null
  const name = typeof s.palette === 'string' ? s.palette : 'a day', strokes = strokesOf(press ?? (kindOf(s.style) === 'press' ? s.style : prints.ink), w, h)          // the hidden pictures are made for the press that will print them
  const v = { ...Object.fromEntries(NAMES.map(n => ['c_' + n, color(n, P)])), ...weather(s, P, how), time: t, wind: 1, gap: strokes.gap, perPixel: px, skySeed: (hashId(name + s.seed + (s.home ?? s.from).join()) * 60) | 0, usual: strokes.usual,
    across_: cam.camX.map(q => q * px), up_: cam.camY.map(q => q * px), eye: cam.eye, camX: cam.camX, camY: cam.camY, camZ: cam.camZ, tanHalf: cam.tanHalf, size: [W, H], fine: [w, h], looks, lensing: lens, lampCount: L.count.lamps, turnsMost: bounces, cut, paths, most, noise, first, hidden, ...sky ? { ofSky: listOf(sky.numbers, { values: graph.values, t }) } : {} }
  const text = Buffer.from(Object.entries(v).map(([k, q]) => `${k} ${[q].flat().map(n => Object.is(n, -0) ? 0 : +n).join(' ')}`).join('\n')), sizes = Buffer.alloc(20); sizes.writeInt32LE(text.length, 0)
  const counts = Buffer.alloc(16); [L.tris, L.corners, L.copies, L.lamps].forEach((a, i) => counts.writeInt32LE(a.length, 4 * i))
  const fd = fs.openSync(file, 'w'); for (const b of [sizes.subarray(0, 4), text, counts, ...[L.tris, L.corners, L.copies, L.lamps].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]) if (b.length) fs.writeSync(fd, b); fs.closeSync(fd)
  return { sky, L, cam, P, values: v }
}
// The light has w by h pixels, and the hidden pictures of the printer have W by H.
export function read(file) {
  const b = fs.readFileSync(file), [w, h, W, H] = [0, 4, 8, 12].map(i => b.readInt32LE(i)), all = new Float32Array(b.buffer, b.byteOffset + 16, (b.length - 16) / 4), n = 4 * w * h, N = 4 * W * H
  return { w, h, W, H, ...Object.fromEntries(['light', 'color', 'count'].map((k, i) => [k, all.subarray(i * n, (i + 1) * n)])), ...Object.fromEntries(['shape', 'hint', 'looks'].map((k, i) => [k, all.subarray(3 * n + i * N, 3 * n + (i + 1) * N)])) }
}
export const start = (bin, a, b, threads = 2) => JSON.parse(execFileSync('nice', ['-n', process.env.NICE ?? '10', bin, a, b, String(threads)], { encoding: 'utf8', maxBuffer: 1e8 }))

// ---------------------------------------------------------------- a quick print, for compositions. The real one is made by the press (test/develop.mjs).
const lum = (a, i) => .3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2]
export function exposureOf(r, key) { let s = 0, n = 0; for (let i = 0; i < r.light.length; i += 4) if (r.shape[4 * (Math.floor((Math.floor(i / 4 / r.w) + .5) * r.H / r.h) * r.W + Math.floor((i / 4 % r.w + .5) * r.W / r.w)) + 3] < 500) { s += Math.log(.004 + lum(r.light, i)); n++ } return gainOf(n ? Math.exp(s / n) : .3, key, 1 - n / (r.light.length / 4)) }
export function quick(r, P, { key = .3, gain = null, plain = false } = {}) {
  const { W: w, H: h, shape, hint, looks: albedo } = r, light = new Float32Array(4 * w * h), k = gain ?? exposureOf(r, key), out = new Uint8Array(3 * w * h), ink = color('ink', P), nib = Math.max(.8, h / 620) * 1.05
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 4 * (y * w + x), j = 4 * (Math.floor((y + .5) * r.h / h) * r.w + Math.floor((x + .5) * r.w / w)); for (let q = 0; q < 3; q++) light[i + q] = r.light[j + q] / Math.max(.03, r.color[j + q]) * Math.max(.03, albedo[i + q]); light[i + 3] = r.light[j + 3] }
  const curve = c => { const m = Math.max(c[0], c[1], c[2], 1e-6), a = .62, y = m < a ? m : a + (1.04 - a) * (1 - Math.exp(-(m - a) / (1.04 - a))), white = clamp((m - 1.6) / 9) * .55; return c.map(v => { const q = v * y / m; return q + (y - q) * white }) }
  const unpack = (x, y) => { let z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }, th = r.tanHalf ?? [.5, .3]
  const at = (x, y, z) => [((x + .5) / w * 2 - 1) * th[0] * z, (1 - (y + .5) / h * 2) * th[1] * z, -z]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = 4 * (y * w + x); let c = curve([light[i] * k, light[i + 1] * k, light[i + 2] * k])
    const z = shape[i + 3]
    if (!plain) {
      const sky = z > 500, n = unpack(shape[i], shape[i + 1]), p = at(x, y, Math.min(z, 400)); let line = 0, crease = 0
      for (let q = 0; q < 8; q++) { const X = Math.round(x + Math.cos(q * .7854) * nib), Y = Math.round(y + Math.sin(q * .7854) * nib); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = 4 * (Y * w + X), zt = shape[j + 3]; if (zt > z + 1e-4 || shape[j + 2] === shape[i + 2]) { const e = at(X, Y, Math.min(zt, 400)), gap = sky ? 0 : Math.abs(n[0] * (e[0] - p[0]) + n[1] * (e[1] - p[1]) + n[2] * (e[2] - p[2])) / (.02 + z * .012); if (z <= zt) { line += clamp((gap - .8) / 1.4); if (shape[j + 2] !== shape[i + 2] && zt < 500) line += .8 } if (shape[j + 2] === shape[i + 2] && !sky) { const m = unpack(shape[j], shape[j + 1]); crease += clamp((1 - n[0] * m[0] - n[1] * m[1] - n[2] * m[2] - .1) / .32) } } }
      const glow = light[i + 3], E = lum(light, i) * k / Math.max(.05, lum(albedo, i)), deep = clamp(1 - 1.15 * E), way = Math.round(hint[i] * 255) % 16, soft = .16
      if (!sky && glow < .3 && way > 2.5 && way < 5.5) { const m = clamp((hint[i + 1] - 1 + .41 * deep ** 1.7 + soft) / (2 * soft)); c = c.map((v, q) => v + (v * .38 - v) * m * .6) }
      const fade = 1 - .8 * clamp((z - 18) / 60), W = clamp(Math.max(line * .42, crease * .17)) * fade * (1 - .6 * glow); c = c.map((v, q) => v + ((v * .16) * .45 + ink[q] * .55 - v) * W * .85)
    }
    for (let q = 0; q < 3; q++) out[3 * (y * w + x) + q] = Math.round(255 * clamp(c[q]) ** (1 / 2.2))
  }
  return { px: out, w, h, gain: k }
}

// Everything that is live, as it is t seconds after the start (stage.js, tick). It is asked twice, because one of them may look at another one that has just moved.
const MOVES = ['turn', 'tilt', 'roll', 'lift', 'push', 'size', 'follow'], undone = m => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C || 1e-12), r = [k * A, k * (c * h - b * i), k * (b * f - c * e), 0, k * B, k * (a * i - c * g), k * (c * d - a * f), 0, k * C, k * (b * g - a * h), k * (a * e - b * d), 0, 0, 0, 0, 1]; r[12] = -(r[0] * x + r[4] * y + r[8] * z); r[13] = -(r[1] * x + r[5] * y + r[9] * z); r[14] = -(r[2] * x + r[6] * y + r[10] * z); return r }
export function settle({ graph, session }, t) {
  const pointer = { at: { x: 99, y: 0, z: 99 }, on: false }, go = (n, moved) => { const old = n.matrix; if (moved || n.live?.length || n.placed) n.matrix = graph.settle(n); const m = moved || n.live?.length > 0 || !!n.placed; for (const l of n.lines) for (const k of l.kids) { if (m) k.from = multiply(n.matrix, multiply(undone(old), k.from)); go(k, m) } }
  for (let twice = 0; twice < 2; twice++) {
    graph.each(n => { if (!n.live?.length) return; const c = n.context, m = n.matrix; Object.assign(c, { t, since: 1e6, self: n.self ?? n, player: pointer, pointer, near: (name, within) => session.near({ at: { x: m[12], y: m[13], z: m[14] } }, name, within) }); for (const name of n.live) { c.setting = name; (MOVES.includes(name) ? n.move : n.paint)[name] = resolve(n.part.set[name], c) } })
    go(graph.tree, false)
  }
}
// What an exposure says about its paths, in the words of write(). The opening of a lens is as wide as it says, and what is as far away as focus is sharp.
export function wishesOf({ s, graph, exposure: e }, turn, tilt) {
  if (!e) return {}
  const c = cameraOf(s, 16, 10, turn, tilt), m = typeof e.lens.focus === 'string' ? graph.find(e.lens.focus)[0]?.matrix : null, at = m ? [m[12], m[13], m[14]] : s.look
  const far = typeof e.lens.focus === 'number' ? e.lens.focus : Math.max(.1, -at.reduce((n, v, i) => n + (v - c.eye[i]) * c.camZ[i], 0))
  return { how: e.light, made: e.made, paths: e.paths, bounces: e.bounces, cut: e.cut, lens: [e.lens.open / 2, far], stops: e.stops, press: e.press }
}
if (process.argv[1]?.endsWith('trace.mjs')) {
  const [, , out, W0 = 480, paths = 16, cols = 2, ...files] = process.argv, W = +W0, H = Math.round(W * +(process.env.RATIO ?? .625)), n = files.length, C = Math.min(+cols, n), R = Math.ceil(n / C), big = new Uint8Array(W * C * H * R * 3).fill(255), T = +(process.env.T ?? 3)
  fs.mkdirSync(work, { recursive: true })
  for (const [k, item] of files.entries()) {
    const [f, turn = 0, tilt = 0] = item.split(':'), name = path.basename(f, '.js')
    try {
      const t0 = Date.now(), sc = load(fs.readFileSync(f, 'utf8')), go = process.env.WALK?.split(',').map(Number); if (go) run(sc, go.at(-1), go.length > 1 ? go : null); settle(sc, T)
      const s = moment(chase(sc), sc.graph.values, T), said_ = wishesOf(sc, turn, tilt), how = { ...said_.how, ...JSON.parse(process.env.HOW ?? '{}') }, a = path.join(work, name + '.in'), b = path.join(work, name + '.out')
      const made = write(a, { ...said_, s, graph: sc.graph, w: W, h: H, t: T, turn, tilt, paths: +paths, how, most: +(process.env.MOST ?? 0), noise: +(process.env.NOISE ?? 0), bounces: +(process.env.BOUNCES ?? said_.bounces ?? 6), cut: +(process.env.CUT ?? said_.cut ?? 12), lens: process.env.LENS?.split(',').map(Number) ?? said_.lens ?? [0, 1], every: +(process.env.EVERY ?? 1), looks: +(process.env.LOOKS ?? 16) }), bin = program(made.sky), t1 = Date.now(), said = start(bin, a, b), r = read(b)
      r.tanHalf = made.cam.tanHalf; const q = quick(r, made.P, { key: keyOf(made.P), plain: !!process.env.PLAIN, gain: process.env.GAIN ? +process.env.GAIN : null }), X = k % C * W, Y = Math.floor(k / C) * H
      for (let y = 0; y < H; y++) big.set(q.px.subarray(y * W * 3, (y + 1) * W * 3), ((Y + y) * W * C + X) * 3)
      console.log(name, `${Math.round(said.triangles / 1000)}k triangles, ${made.L.count.lamps} lamps, build ${said.build} s, trace ${said.trace} s, ${said.mrays} M rays/s, ${(said.rays / said.paths).toFixed(1)} rays a path, gain ${q.gain.toFixed(2)}, all ${((Date.now() - t0) / 1000).toFixed(1)} s`)
      if (process.env.RAW) { fs.mkdirSync(process.env.RAW, { recursive: true }); fs.copyFileSync(b, path.join(process.env.RAW, name + '.out')) } fs.unlinkSync(a); fs.unlinkSync(b)
    } catch (e) { console.log(name, 'FAILED', String(e.message).slice(0, 1500), e.hint ?? '', e.stack?.split('\n').slice(1, 4).join('\n')) }
  }
  fs.writeFileSync(out, png(big, W * C, H * R))
}
