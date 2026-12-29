// The composed views of the large world on one sheet, without a browser.
// node test/tour.mjs out.jpg 640 all            or some of them: arrival,falls,crown            options by env: COLS=3, WORLD='{"water":2}', HOUR=18, GREY=1
import '../site/lib/even.js'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import * as R from '../site/lib/reverie.js'
import { draw, png, settleLive } from './peek.mjs'
import { atlas } from '../site/lib/atlas.js'
import { sceneOf, sunAt } from '../site/lib/world-scene.js'
const [, , out, W0 = 640, which = 'all'] = process.argv, W = +W0, H = Math.round(W * .625), COLS = +(process.env.COLS ?? 3)
const t0 = performance.now(), world = atlas(JSON.parse(process.env.WORLD ?? '{}')), views = world.vistas.filter(v => which === 'all' || which.split(',').includes(v.key) || which.split(',').includes(v.region)); world.tables
console.log(world.vistas.length, 'views,', views.length, 'of them,', 'world', Math.round(performance.now() - t0), 'ms')
const hours = v => process.env.HOUR ? +process.env.HOUR : 8.7 + Math.min(1, v.second / world.ring.seconds) * 9.9, night = h => h < 5.6 || h > 19.6
const rows = Math.ceil(views.length / COLS), cols = Math.min(COLS, views.length), big = new Uint8Array(W * cols * H * rows * 3)
for (const [k, v] of views.entries()) {
  const t = performance.now(), hour = hours(v), region = world.regions.find(r => r.key === v.region), [p, where] = sceneOf(world, { about: [v.from[0], v.from[2]] })
  const s = where.palette(night(hour) ? region.night : region.palette).sun(...sunAt(hour)).view({ from: v.from, look: v.look, lens: v.lens }).state, graph = R.compile(p, { seed: s.seed, ground: s.base, habitat: s.habitat, budget: 2e6 }); settleLive(graph, 3)
  const t1 = performance.now(), r = draw({ s, graph }, { w: W, h: H })
  console.log(v.key.padEnd(9), 'hour', hour.toFixed(1), graph.total, 'copies', Math.round(r.tris / 1000) + 'k', 'compile', Math.round(t1 - t), 'draw', Math.round(performance.now() - t1))
  for (let y = 0; y < H; y++) big.set(r.px.subarray(y * W * 3, (y + 1) * W * 3), ((Math.floor(k / cols) * H + y) * W * cols + (k % cols) * W) * 3)
}
const file = out.replace(/\.jpg$/, '.png'); fs.writeFileSync(file, png(big, W * cols, H * rows))
if (file !== out) { execFileSync('python3', ['-c', `from PIL import Image; Image.open('${file}').convert('RGB').save('${out}', quality=88)`]); fs.unlinkSync(file) }
