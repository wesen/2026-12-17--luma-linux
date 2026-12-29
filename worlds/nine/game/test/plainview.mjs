// A district from given points, with its land and everything that stands there, without a browser. For looking at forms and at views while others use it.
//   node test/plainview.mjs out.jpg 640 '{"seed":1}' yard:yard yard:copy "sands:-30,1.7,-14>-22,.8,-30>70"
// A view is district:key, or district:from>to>lens with points [east, up, south] in meters from the middle of the district, up from the ground. COLS=2. NEAR=90: how far land and things go.
import '../site/lib/even.js'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import * as R from '../site/lib/reverie.js'
import { draw, png, settleLive } from './peek.mjs'
import { island } from '../site/lib/island.js'
import { sceneOf } from '../site/lib/world-scene.js'
import { growthOf } from '../site/lib/world-growth.js'
const [, , out, W0 = 640, given = '{}', ...views] = process.argv, W = +W0, H = Math.round(W * .625), NEAR = +(process.env.NEAR ?? 90), { part, aloft, compile } = R, here = aloft([[0, 0, 0]]), t0 = performance.now(), world = island(JSON.parse(given)), high = (x, z) => world.tables.height.at(x, z)
const eyes = views.map(v => { const [key, rest] = v.split(':'), p = world.places.find(q => q.key === key), known = world.vistas.find(q => q.region === key && q.key === rest); if (known) return { name: v, key, from: known.from, look: known.look, lens: known.lens ?? 66 }; const [a, b, lens = 66] = rest.split('>'), at = s => { const [e, up, q] = s.split(',').map(Number), x = p.middle[0] + e, z = p.middle[1] + q; return [x, high(x, z) + up, z] }; return { name: v, key, from: at(a), look: at(b), lens: +lens } })
const keys = [...new Set(eyes.map(e => e.key))], layers = keys.flatMap(k => growthOf(world, [k]).layers), COLS = +(process.env.COLS ?? 2), rows = Math.ceil(eyes.length / COLS), cols = Math.min(COLS, eyes.length), big = new Uint8Array(W * cols * H * rows * 3); console.log('world and growth', Math.round(performance.now() - t0), 'ms')
// The land as steps of two meters: flat pieces, and walls between them.
const landOf = ([ex, , ez]) => { const h = new R.Heap(), S = 1.5, n = Math.ceil(NEAR / S), X = Math.round(ex / S), Z = Math.round(ez / S), y = (i, j) => high((i + .5) * S, (j + .5) * S); for (let i = X - n; i < X + n; i++) for (let j = Z - n; j < Z + n; j++) { if (Math.hypot(i - X, j - Z) > n) continue; const a = y(i, j), x = i * S, z = j * S; if (a < 0) continue; h.quad('stone', [x, a, z + S], [x + S, a, z + S], [x + S, a, z], [x, a, z]); const r = y(i + 1, j), d = y(i, j + 1); if (Math.abs(r - a) > .3) h.quad('wall', [x + S, a, z + S], [x + S, a, z], [x + S, r, z], [x + S, r, z + S]); if (Math.abs(d - a) > .3) h.quad('wall', [x, a, z + S], [x + S, a, z + S], [x + S, d, z + S], [x, d, z + S]) } return h.made('land', { stone: { tint: 'bark', shade: 'far' }, wall: { marks: 'plain', tint: 'slate', shade: 'far' } }) }
eyes.forEach((v, k) => {
  const t = performance.now(), [p, where] = sceneOf(world, { about: [v.from[0], v.from[2]] }); let all = part('all').emit(p, here).emit(landOf(v.from), here)
  for (const l of layers) l.forms.forEach((form, f) => { const list = []; for (let i = 0; i < l.rows.length; i += 10) { const r = l.rows, d = Math.hypot(r[i] - v.from[0], r[i + 2] - v.from[2]); if (r[i + 7] === f && d < Math.min(NEAR, l.reach ?? NEAR) && l.name !== 'solid') list.push([r[i], r[i + 1], r[i + 2], r[i + 3] / Math.PI * 180, r[i + 6]]) } if (list.length) { const thing = R.kindOf(form) === 'shape' ? part(l.name).shape(form) : form; for (const q of list) all = all.emit(q[4] === 1 ? thing : part('grown').size(q[4]).emit(thing, here), aloft([q.slice(0, 4)])) } })
  const s = where.palette('Understorey').sun(-40, 48).view({ from: v.from, look: v.look, lens: v.lens }).state, graph = compile(all, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, budget: 4e6 }); settleLive(graph, 3); const r = draw({ s, graph }, { w: W, h: H }); console.log(v.name.slice(0, 40).padEnd(20), graph.total, 'copies', Math.round(r.tris / 1000) + 'k', Math.round(performance.now() - t), 'ms')
  for (let y = 0; y < H; y++) big.set(r.px.subarray(y * W * 3, (y + 1) * W * 3), ((Math.floor(k / cols) * H + y) * W * cols + (k % cols) * W) * 3)
})
const file = out.replace(/\.jpg$/, '.png'); fs.writeFileSync(file, png(big, W * cols, H * rows)); if (file !== out) { execFileSync('python3', ['-c', `from PIL import Image, ImageEnhance; ImageEnhance.Brightness(Image.open('${file}').convert('RGB')).enhance(1.5).save('${out}', quality=88)`]); fs.unlinkSync(file) }
