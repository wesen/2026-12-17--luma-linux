// The ten regions of the island as black shapes, for the figure ten26: node tools/black26.mjs writes shots/ten26-<region>.png (a few minutes), then node test/strip.mjs ten26 puts them together.
// The quick rasterizer of test/peek.mjs draws everything that stands there, and a ray for every pixel says whether it meets the land or the water.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
globalThis.island = (await import('../site/lib/island.js')).island
const W = 1120, H = 800, only = process.argv.slice(2); process.argv = [process.argv[0], 'x', 'none.png', String(W), '2']; process.env.RATIO = String(H / W)
const { load, draw } = await import('../test/peek.mjs'), world = globalThis.island({}), views = name => world.vistas.find(v => v.key === name), land = (x, z) => world.tables.height.at(x, z)
// For each region the view in which its shape stands against the sky, without the shell of the Whorl behind it, and which plants belong to it: a composed view of the island, or [from, look, lens].
const PANELS = {
  landing: [[-34, 4.5, 176], [8, 9, 157], 46], fen: [[62, 4, 160], [108, 9, 134], 48], forest: [[300, 9, 40], [150, 21, 4], 37, 'forest'], terraces: ['steps', 'terraces'], throat: [[3, 4, -112], [0, 20, -190], 62],
  hollow: [[-6, 3, -70], [-1, 40, -78], 88, 'hollow'], whorl: ['home'], yard: ['pacer'], moor: ['needle'], sands: ['hall'],
}
const sub = (a, b) => a.map((v, i) => v - b[i]), norm = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], hold = v => Math.max(-238, Math.min(238, v))
for (const [region, spec] of Object.entries(PANELS)) {
  if (only.length && !only.includes(region)) continue
  const named = typeof spec[0] === 'string', { from, look, lens } = named ? views(spec[0]) : { from: spec[0], look: spec[1], lens: spec[2] }, grows = named ? spec[1] : spec[3]
  const scene = load(`const [p, where] = island({}).scene({ about: [${from[0]}, ${from[2]}], grows: ${grows ? `['${grows}']` : '[]'} })\nshow(p, where.from(${from}).look(${look}).lens(${lens}))`), px = draw(scene, { black: true, w: W, h: H }).px, each = px.length / (W * H)
  const f = norm(sub(look, from)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f), k = Math.tan(lens * Math.PI / 360), mask = new Uint8Array(W * H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const at = j * W + i; if (px[at * each] < 90) { mask[at] = 1; continue }
    const a = (2 * (i + .5) / W - 1) * k * W / H, b = (1 - 2 * (j + .5) / H) * k, d = norm(f.map((v, q) => v + s[q] * a + u[q] * b))
    for (let q = 1.5; q < 340; q *= 1.035) { const [x, y, z] = from.map((v, n) => v + d[n] * q); if (y > 95 && d[1] > 0) break; if (Math.abs(x) < 238 && Math.abs(z) < 238 && land(x, z) > y) { mask[at] = 1; break } if (y < 0) { mask[at] = land(hold(x), hold(z)) < 0 ? 2 : 1; break } }
  }
  fs.writeFileSync('/tmp/ten26.raw', mask); const { paint } = world.places.find(p => p.key === region)
  execFileSync('python3', ['-I', '-c', `
from PIL import Image
h=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5)); mix=lambda a,b,t:tuple(round(p+(q-p)*t) for p,q in zip(a,b)); base,high=h('${paint[0]}'),h('${paint[1]}'); sky=mix(base,high,.55); W,H=${W},${H}
d=open('/tmp/ten26.raw','rb').read(); m=Image.frombytes('L',(W,H),bytes(255 if v==1 else 0 for v in d)); w=Image.frombytes('L',(W,H),bytes(255 if v==2 else 0 for v in d))
im=Image.new('RGB',(W,H),sky); im.paste(mix(sky,(29,24,56),.28),(0,0),w); im.paste((29,24,56),(0,0),m); im.resize((W//2,H//2),Image.LANCZOS).save('shots/ten26-${region}.png')`]); console.log(region)
}
