// Draws the map of the long world, seen from above, and says how long it takes to work out the heights.   node test/map.mjs file.ppm [meters per dot]
import {writeFileSync} from 'node:fs'
import {CHAPTERS, LENGTH, MIDDLES, Heights, planned, toWay, landsAt} from '../luma/valley.js'
import {color} from '../lib/palettes.js'; import {palettes} from '../lib/palettes.js'
const [file, step = 3] = process.argv.slice(2), s = +step, x0 = -260, z0 = -2480, W = Math.round(1760 / s), H = Math.round(2620 / s), out = Buffer.alloc(3 * W * H), t = performance.now()
const h = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = planned(x0 + i * s, z0 + j * s)
const each = (performance.now() - t) / (W * H) * 1000, lawn = c => color('lawn', palettes[c.palette]), wet = c => color('water', palettes[c.palette])
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = x0 + i * s, z = z0 + j * s, w = toWay(x, z), {a, b, t} = landsAt(w.part), y = h[j * W + i], e = h[j * W + Math.min(W - 1, i + 1)] - y, n = h[Math.min(H - 1, j + 1) * W + i] - y, lit = Math.max(.35, Math.min(1.5, 1 - (e + n) / s * .9)), f = y < 0 ? wet : lawn, p = f(a), q = f(b)
  for (let k = 0; k < 3; k++) { let v = p[k] + (q[k] - p[k]) * t; v *= y < 0 ? 1 : lit; if (w.far < 1.6 * Math.max(1, s / 2)) v = 1; out[3 * (j * W + i) + k] = Math.round(255 * Math.min(1, v) ** (1 / 2.2)) }
}
writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), out]))
console.log(`${LENGTH} m of way, ${Math.round(LENGTH / 1.4 / 60)} minutes at a walk. ${each.toFixed(1)} µs for one height.`, MIDDLES.map((m, i) => `${CHAPTERS[i].id} ${Math.round(m)}`).join(', '))
const g = new Heights(), u = performance.now(); for (let i = 0; i < 20; i++) g.square(5 + i % 5, -14 - Math.floor(i / 5)); console.log(`a square of 32 m: ${((performance.now() - u) / 20).toFixed(1)} ms`)
