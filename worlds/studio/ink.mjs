// Draws Ninety-Nine in ink on white paper, without a browser and without a graphics card. A picture takes about a second. From worlds/:
//   node studio/ink.mjs <folder> <scenes.js> [name ...]              writes <folder>/<name>.jpg for each scene in this file, and says how quiet it is
//   node studio/ink.mjs <folder> --thing "haired(chest())" ...       one thing for each picture, on blank paper: thing-1.jpg, thing-2.jpg ...
//   node studio/ink.mjs <folder> --stock [chest ...]                 what lies in the storeroom, one picture for each thing. Without a name: everything
//   node studio/ink.mjs <folder> --place pillow ...                  a small place that is in the game already, by light and in the dark. Without a name: all of them
//   node studio/ink.mjs --list [word]                                everything that there is: its name, a sentence, and the numbers that one can turn (usual/smallest/largest)
//   --wide <n>  --high <n>                                           the size of a picture in points. 1000 x 650 if you say nothing
//   --nib <n>                                                        how thick the lines are. 1 if you say nothing
//   --as webp                                                        pictures for the page itself: every point stays as it is, and a file is small
// It needs the game in worlds/nine/game (nine/unpack.sh), or wherever NINE says that it is. nine/README.md explains the words of a scene.
import './help.mjs'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const NINE = resolve(process.env.NINE ?? new URL('../nine/game', import.meta.url).pathname), lib = f => import(pathToFileURL(`${NINE}/site/lib/${f}`).href)
if (!existsSync(NINE + '/site/lib/stock.js')) { console.log(`The game is not in ${NINE}. Unpack it first: nine/unpack.sh <worlds-workspace.zip>`); process.exit(1) }
const args = process.argv.slice(2), option = (name, usual) => { const i = args.indexOf(name); return i < 0 ? usual : args.splice(i, 2)[1] }
const W = +option('--wide', 1000), H = +option('--high', Math.round(W * .65)), NIB = +option('--nib', 1), AS = option('--as', 'jpg'), SS = 2

await import(pathToFileURL(NINE + '/test/nowhere.mjs').href); await lib('even.js')
const R = await lib('reverie.js'), {stock, wrongKeys, wrongOf, SCOPE} = await lib('stock.js'), F = await lib('figure.js'), {inked} = await lib('inked.js')

if (args[0] === '--list') {
  const word = (args[1] ?? '').toLowerCase(), say = ({key, name, says, numbers}, group) => { const line = `${key.padEnd(14)} ${says}   ${Object.entries(numbers ?? {}).filter(([k]) => k !== 'tired').map(([k, v]) => k + ' ' + (Array.isArray(v) ? v.slice(0, 3).join('/') : (v.of ?? []).join('|'))).join(', ')}`; if ((group + line + name).toLowerCase().includes(word)) console.log('  ' + line.trimEnd()) }
  for (const {title, items} of stock()) if (title !== 'Put together') { console.log(title); for (const q of items) say(q, title) }
  console.log('Operations'); for (const k of wrongKeys()) say(wrongOf(k), 'operations'); process.exit()
}

// ---------------------------------------------------------------- what stands there: everything becomes a list of surfaces, { tint, tone, marks, mesh }

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
/** Any part of the game, as it stands there after it has moved for a moment. */
function surfaces(part, seed = 1) {
  const graph = R.compile(part, {seed, ground: 0}), session = new R.Session(graph, {height: () => 0, water: -1e9}), far = {at: {x: 99, y: 0, z: 99}, on: false}, out = []; session.budget = 1e9
  for (let i = 0; i < 50; i++) session.tick(1 / 30, far)
  graph.each(n => {
    const M = n.matrix; if (!n.shape || n.gone || Math.hypot(M[0], M[1], M[2]) < .002) return
    for (const [mesh, paint] of n.shape.label === 'cast' ? n.shape.parted(0).map(k => [k.mesh, k.paint]) : [[n.shape.mesh(), n.paint]]) {
      const P = mesh.position, N = mesh.normal, count = P.length / 3, position = new Float32Array(3 * count), normal = new Float32Array(3 * count), square = [0, 4, 8].map(c => M[c] ** 2 + M[c + 1] ** 2 + M[c + 2] ** 2)
      for (let i = 0; i < 3 * count; i += 3) for (let k = 0; k < 3; k++) { position[i + k] = M[k] * P[i] + M[4 + k] * P[i + 1] + M[8 + k] * P[i + 2] + M[12 + k]; normal[i + k] = M[k] * N[i] / square[0] + M[4 + k] * N[i + 1] / square[1] + M[8 + k] * N[i + 2] / square[2] }
      out.push({tint: typeof paint.tint === 'string' ? paint.tint : 'stone', tone: paint.tone, marks: paint.marks, plain: / wall$/.test(n.name), lips: n.name === 'lips', mesh: {position, normal, along: mesh.along, across: mesh.across, index: mesh.index}})
    }
  })
  return out
}
const list = thing => Array.isArray(thing) ? thing.flatMap(list) : thing ? surfaces(thing) : []
// The words of a scene. All of them make parts, as the game does, so a scene can move into the game as it is.
/** put(thing, [x, y, z], turn, size): something at a place, in meters. y is up, z comes towards us, and turn is in degrees. Several things in a list stay together. */
const put = (thing, at = [0, 0, 0], turn = 0, size = 1) => { let p = R.part('put').size(size); for (const q of [thing].flat(9)) if (q) p = p.emit(q, R.aloft([[0, 0, 0]])); return R.part('place').emit(p, R.aloft([[...at, turn]])) }
/** pen(p => { p.box('black', …); p.rod('black', …) }): whatever the storeroom does not have. inked.js in the game knows all its strokes. */
const pen = (work, how) => inked('pen', work, how)
/** box(look, [x0, x1], [y0, y1], [z0, z1]): a wall, a board, a door. look: wall (blank, with a thin line around it), black, paper (with strokes in its shadow), red or yellow. */
const box = (look, x, y, z, how) => pen(p => p.box(look, x, y, z, {...look === 'wall' && {wild: 0}, ...how})), rod = (look, points, thick = .02, how) => pen(p => p.rod(look, points, thick, {sides: 8, ...how}))
const floor = (r = 9) => pen(p => p.box('wall', [-r, r], [-.02, 0], [-r, r], {wild: 0}))
/** In the dark somebody is awake. An operation does its work as far as it is dark: scene.dark, from 0 to 1. */
const wordsOf = ({dark = 1}) => ({...SCOPE, ...Object.fromEntries(wrongKeys().map(k => [k, (thing, how = {}) => SCOPE[k](thing, {strength: dark, ...how})])), figure: F.figure, limb: F.limb, WARPS: F.WARPS, put, pen, box, rod, floor, dark})

// ---------------------------------------------------------------- the pen

const INK = [11, 10, 10], PAPER = [255, 255, 255], RED = [216, 35, 26], YELLOW = [217, 169, 46], KIND = {ink: INK, red: RED, yellow: YELLOW, light: YELLOW}
function draw({from, look, lens = 30, sky, make, dark}, w, h) {
  const all = list(make(wordsOf({dark}))); if (![from, look].every(p => p?.length === 3)) throw Error('A scene needs from: [x, y, z] and look: [x, y, z].')
  const back = unit(sub(from, look)), right = unit(cross([0, 1, 0], back)), up = cross(back, right), f = 1 / Math.tan(lens * Math.PI / 360), n = w * h, far = new Float32Array(n).fill(1e9), who = new Int32Array(n).fill(-1), nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n)
  const NEAR = .05, seen = d => { const z = -dot(d, back); return [(dot(d, right) * f / z * h / w * .5 + .5) * w, (.5 - dot(d, up) * f / z * .5) * h, z] }
  // One triangle: i, j and k are three corners in the lists X, Y, Z (where they are in the picture), N, along and across.
  const fill = (id, above, X, Y, Z, N, along, across, i, j, k) => {
    const area = (X[j] - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (Y[j] - Y[i]); if (Math.abs(area) < 1e-9) return
    const x0 = Math.max(0, Math.ceil(Math.min(X[i], X[j], X[k]) - .5)), x1 = Math.min(w - 1, Math.floor(Math.max(X[i], X[j], X[k]) - .5)), y0 = Math.max(0, Math.ceil(Math.min(Y[i], Y[j], Y[k]) - .5)), y1 = Math.min(h - 1, Math.floor(Math.max(Y[i], Y[j], Y[k]) - .5))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = x + .5, q = y + .5, u = ((X[j] - p) * (Y[k] - q) - (X[k] - p) * (Y[j] - q)) / area, v = ((X[k] - p) * (Y[i] - q) - (X[i] - p) * (Y[k] - q)) / area; if (u < 0 || v < 0 || u + v > 1) continue
      const a = u / Z[i], b = v / Z[j], c = (1 - u - v) / Z[k], z = 1 / (a + b + c), o = y * w + x, near = z * above; if (near >= far[o]) continue
      const mixed = (T, m, g) => z * (a * T[m * i + g] + b * T[m * j + g] + c * T[m * k + g]); far[o] = near; who[o] = id; nx[o] = mixed(N, 3, 0); ny[o] = mixed(N, 3, 1); nz[o] = mixed(N, 3, 2); U[o] = mixed(along, 1, 0); V[o] = mixed(across, 1, 0)
    }
  }
  all.forEach(({tone, marks, mesh: {position: P, normal: N, along, across, index}}, id) => {
    const above = tone && marks !== 'flesh' && marks !== 'skin' ? .9994 : 1, count = P.length / 3, X = new Float64Array(count), Y = new Float64Array(count), Z = new Float64Array(count), from_ = i => [P[3 * i] - from[0], P[3 * i + 1] - from[1], P[3 * i + 2] - from[2]]
    for (let i = 0; i < count; i++) [X[i], Y[i], Z[i]] = seen(from_(i))
    for (let t = 0; t < index.length; t += 3) {
      const three = [index[t], index[t + 1], index[t + 2]], behind = three.filter(i => Z[i] < NEAR).length; if (behind === 3) continue
      if (!behind) { fill(id, above, X, Y, Z, N, along, across, ...three); continue }
      // A wall that begins behind the eye is cut off there. What is left has three or four corners.
      const corner = i => ({d: from_(i), z: Z[i], n: [N[3 * i], N[3 * i + 1], N[3 * i + 2]], s: [along[i], across[i]]}), cut = []
      three.map(corner).forEach((a, i, all) => { const b = all[(i + 1) % 3]; if (a.z >= NEAR) cut.push(a); if (a.z < NEAR !== b.z < NEAR) { const k = (NEAR - a.z) / (b.z - a.z), mix = (p, q) => p.map((v, m) => v + (q[m] - v) * k); cut.push({d: mix(a.d, b.d), n: mix(a.n, b.n), s: mix(a.s, b.s)}) } })
      const at = cut.map(c => seen(c.d)), list = m => at.map(p => p[m]); for (let k = 1; k + 1 < cut.length; k++) fill(id, above, list(0), list(1), list(2), cut.flatMap(c => c.n), cut.map(c => c.s[0]), cut.map(c => c.s[1]), 0, k, k + 1)
    }
  })
  // The light comes from above, from the left and from behind us. Lines lie only where the shadow lies, and they run around the form.
  const light = unit(right.map((v, i) => -.24 * v + 1.05 * up[i] + .75 * back[i])), size = w / SS / 500, grain = 2 / (f * h),          // grain: how many meters a point is wide, one meter away. A wrist that is only a few points wide stays white, because lines on it look like teeth
    pen = Math.max(3, Math.round(2 * size * NIB)), px = new Uint8Array(3 * n), paper = sky === 'ink' ? INK : sky === 'red' ? RED : PAPER
  // Where a point lies, seen from the eye, and whether another one is on the same plane: far away, a floor falls back very fast from row to row, and still it is one floor.
  const ray = (o, x, y) => { const p = ((x + .5) / w - .5) * 2 * w / h / f, q = (.5 - (y + .5) / h) * 2 / f; return right.map((v, i) => far[o] * (p * v + q * up[i] - back[i])) }, even = (o, x, y, e, a, b) => { const d = sub(ray(e, a, b), ray(o, x, y)); return Math.abs(d[0] * nx[o] + d[1] * ny[o] + d[2] * nz[o]) < .02 * Math.hypot(nx[o], ny[o], nz[o]) }
  const turned = (a, b) => (nx[a] * nx[b] + ny[a] * ny[b] + nz[a] * nz[b]) < .5 * Math.hypot(nx[a], ny[a], nz[a]) * Math.hypot(nx[b], ny[b], nz[b])
  const slope = (T, o, x, y, id, around) => { const d = (step, inside, before) => { const v = inside && who[o + step] === id ? T[o + step] - T[o] : before && who[o - step] === id ? T[o] - T[o - step] : 0; return around && Math.abs(v) > .5 ? v - Math.sign(v) : v }; return Math.hypot(d(1, x + 1 < w, x > 0), d(w, y + 1 < h, y > 0)) }
  const hatched = (T, o, x, y, id, around, share, gap) => { const step = 2 ** Math.round(Math.log2(Math.max(1e-7, slope(T, o, x, y, id, around)) * gap * size)), q = T[o] / step; return 2 * Math.abs(q - Math.round(q)) < share }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, id = who[o]; let c = paper
    if (id >= 0) {
      const {tint, tone, marks, plain, lips} = all[id], flesh = marks === 'flesh' || marks === 'skin', tone_ = tone === 'black' || !!KIND[tint], dark = .5 - .5 * (nx[o] * light[0] + ny[o] * light[1] + nz[o] * light[2]) / (Math.hypot(nx[o], ny[o], nz[o]) || 1), from_ = flesh ? .46 : .6
      if (tone === 'black' || lips && U[o] > .5) c = INK; else if (KIND[tint]) c = KIND[tint]; else if (plain || tone === 'white' && !flesh || flesh && far[o] * grain > .0012) c = PAPER          // hands and faces keep their fine lines, also where the game makes them white for the night
      else c = dark > from_ && hatched(flesh ? U : V, o, x, y, id, !flesh, Math.min(.8, 1.9 * (dark - from_)), flesh ? 8 : 10) ? INK : PAPER
      edges: for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let r = 1; r <= pen; r++) {
        const a = x + r * dx, b = y + r * dy; if (a < 0 || b < 0 || a >= w || b >= h) continue
        const e = b * w + a; if (plain && r <= pen / 2 && dx + dy > 0 && who[e] >= 0 && all[who[e]].plain && turned(o, e)) { c = INK; break edges }          // two walls meet in a line
        if (!plain && !tone_ && r <= pen / 2 && who[e] >= 0 && all[who[e]].plain) { c = INK; break edges }          // and something white that stands on the ground has an end
        if (far[e] > far[o] * 1.004 + .01 && (who[e] !== id || far[e] > far[o] * 1.02 + .03 && !even(o, x, y, e, a, b))) { const behind = who[e] < 0 ? sky === 'ink' : all[who[e]].tone === 'black' || all[who[e]].tint === 'ink'; c = tint === 'ink' || tone === 'black' ? behind ? PAPER : INK : behind && tone && !flesh ? c : INK; break edges }          // black before black gets a white line, and white before white a black one
      }
    }
    px[3 * o] = c[0]; px[3 * o + 1] = c[1]; px[3 * o + 2] = c[2]
  }
  return px
}
function smaller(big, w, h) { const out = new Uint8Array(3 * w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let sum = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) sum += big[3 * ((SS * y + j) * SS * w + SS * x + i) + c]; out[3 * (y * w + x) + c] = sum / SS / SS } return out }
/** How much of it is quiet: squares without a line. And which colors there are. */
function look({length}, px, w, h) {
  const S = Math.round(w / 45), at = (x, y) => 3 * (y * w + x), same = (a, b) => Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2]) < 24; let quiet = 0, squares = 0, black = 0, red = 0, yellow = 0
  for (let y = 0; y + S <= h; y += S) for (let x = 0; x + S <= w; x += S) { let still = true; for (let j = 0; j < S && still; j += 2) for (let i = 0; i < S; i += 2) if (!same(at(x, y), at(x + i, y + j))) { still = false; break } squares++; quiet += still }
  for (let i = 0; i < px.length; i += 3) { if (px[i] < 40 && px[i + 1] < 40) black++; else if (px[i] > 170 && px[i + 1] < 70) red++; else if (px[i] > 180 && px[i + 2] < 90) yellow++ }
  const share = v => Math.round(300 * v / px.length), notes = [quiet / squares < .5 && 'Less than half of it is quiet. Leave something out.', red && yellow && 'Red and yellow in one picture. One of them, or none.'].filter(Boolean)
  return `quiet ${Math.round(100 * quiet / squares)}%, black ${share(black)}%${red ? `, red ${Math.max(1, share(red))}%` : ''}${yellow ? `, yellow ${Math.max(1, share(yellow))}%` : ''}${notes.length ? '\n             -> ' + notes.join(' ') : ''}`
}
function png(px, w, h) {
  const table = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 }), crc = b => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0 }
  const block = (name, data) => { const b = Buffer.concat([Buffer.from(name), data]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(data.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]) }, head = Buffer.alloc(13), raw = Buffer.alloc((3 * w + 1) * h)
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8); for (let y = 0; y < h; y++) Buffer.from(px.buffer, 3 * w * y, 3 * w).copy(raw, (3 * w + 1) * y + 1)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block('IHDR', head), block('IDAT', deflateSync(raw)), block('IEND', Buffer.alloc(0))])
}

// ---------------------------------------------------------------- the pictures

const folder = args.shift(); if (!folder || !args.length) { console.log('usage: node studio/ink.mjs <folder> <scenes.js> [name ...]     or --thing "haired(chest())" ...     --help says more'); process.exit(1) }
const views = {right: [.42, .2, .88]}, around = (name, says, part) => {          // a thing on blank paper, as large as the paper allows
  let low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; for (const {mesh: {position: P}} of surfaces(part)) for (let k = 0; k < P.length; k++) { low[k % 3] = Math.min(low[k % 3], P[k]); high[k % 3] = Math.max(high[k % 3], P[k]) }
  const middle = low.map((v, k) => (v + high[k]) / 2), r = Math.hypot(...low.map((v, k) => high[k] - v)) / 2, d = 1.08 * r / Math.tan(12 * Math.PI / 180); return {name, says, from: middle.map((v, k) => v + views.right[k] * d), look: middle, lens: 24, make: () => part}
}
let scenes
if (args[0] === '--thing') { const words = wordsOf({}); scenes = args.slice(1).map((text, i) => { try { return around(`thing-${i + 1}`, text, put(new Function(...Object.keys(words), `return (${text})`)(...Object.values(words)))) } catch (e) { return {name: `thing-${i + 1}`, says: text, make: () => { throw e }} } }) }
else if (args[0] === '--stock') { const all = stock().flatMap(g => g.items).filter(q => q.make); scenes = (args.length > 1 ? args.slice(1).map(k => all.find(q => q.key === k) ?? console.log(`There is no '${k}'. See --list`)).filter(Boolean) : all).map(q => around(q.key, q.says, q.make({}))) }
else if (args[0] === '--place') {
  const {SCENES} = await lib('found.js'), {told} = await lib('findkit.js'), names = args.length > 1 ? args.slice(1) : Object.keys(SCENES).filter(k => SCENES[k].views); scenes = names.flatMap(key => {
    const s = SCENES[key]; if (!s) { console.log(`There is no place '${key}'. There are: ${Object.keys(SCENES).join(', ')}`); return [] }
    const c = told({seed: 1}), {from, look, lens} = s.views?.portrait ?? Object.values(s.views ?? {})[0] ?? {from: [3, 1.6, 6], look: [0, 1, 0], lens: 40}; return [{name: key, says: '', from, look, lens, make: () => [floor(30), s.still?.(c), s.near?.(c), s.moves?.(c)]}]
  })
}
else { const file = args.shift(), all = (await import(pathToFileURL(resolve(file)).href)).scenes; if (!Array.isArray(all)) { console.log(`${file} has no 'export const scenes = [ … ]'`); process.exit(1) } scenes = args.length ? args.map(n => all.find(s => s.name === n) ?? (console.log(`There is no scene '${n}'. There are: ${all.map(s => s.name).join(', ')}`), null)).filter(Boolean) : all }
mkdirSync(folder, {recursive: true}); let failed = 0
for (const scene of scenes) try {
  const t = Date.now(), px = smaller(draw(scene, SS * W, SS * H), W, H); execFileSync('convert', ['png:-', ...AS === 'webp' ? ['-define', 'webp:lossless=true'] : ['-quality', '93'], `${folder}/${scene.name}.${AS}`], {input: png(px, W, H)}); console.log(`${scene.name.padEnd(12)} ${look(scene, px, W, H)}   ${((Date.now() - t) / 1000).toFixed(1)} s${scene.says ? '   ' + scene.says : ''}`)
} catch (e) { failed++; console.log(`${scene.name.padEnd(12)} FAILED: ${e.message}${e.hint ? '. ' + e.hint : ''}   ${scene.says && args[0] === '--thing' ? scene.says : ''}${(e.stack ?? '').split('\n').find(l => /scenes|\.m?js:\d/.test(l) && !/studio\/ink/.test(l))?.trim() ?? ''}`) }
process.exit(failed ? 1 : 0)
