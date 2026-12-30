// What somebody sees on a walk, without a browser: node test/walk25.mjs out.png src/demos/x.js width columns 0,20,60:30:-10,…
// Each moment is a second of the walk, and behind it, if one likes, how far the head is turned to the left and raised, in degrees, and a lens: 60:30:-10:40.
// '@x,y,z>x,y,z' in place of a second is a camera of its own. RUN=seconds lets the world run before every picture. EYE=1.6
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { load, run, draw, settleLive, shrink, png } from './peek.mjs'
const [, , out, file, W0 = '640', cols0 = '3', ...rest] = process.argv, W = +W0, H = Math.round(W * .625), moments = rest.join(' ').split(' ').filter(Boolean).flatMap(q => q.includes('@') ? [q] : q.split(','))
const code = fs.readFileSync(file, 'utf8'), EYE = +(process.env.EYE ?? 1.6), RUN = process.env.RUN === undefined ? 0 : +process.env.RUN, SS = +(process.env.SS ?? 1)
const C = Math.min(+cols0, moments.length), rows = Math.ceil(moments.length / C), big = new Uint8Array(W * C * H * rows * 3).fill(255)
let sc = null, t0 = Date.now()
for (const [q, moment] of moments.entries()) {
  const own = moment[0] === '@', [t = 0, turn = 0, tilt = 0, lens = 55] = own ? [] : moment.split(':').map(Number)
  if (!sc) { R.instant.walked = 0; sc = load(code); console.log(sc.graph.total, 'copies, built in', Date.now() - t0, 'ms') }
  const way = sc.s.walk; let from, look, L = lens
  if (own) { const [a, b, c] = moment.slice(1).split('>'); from = a.split(',').map(Number); look = b.split(',').map(Number); L = +(c ?? 55); R.instant.walked = +(process.env.WALKED ?? 0) } else {
    const [x, z, dir] = way.at(t), land = sc.s.ground ?? sc.s.base ?? 0, y = (way.high(t) ?? R.reader(land)(x, z)) + EYE, a = (dir + turn) * Math.PI / 180, b = tilt * Math.PI / 180
    from = [x, y, z]; look = [x + 9 * Math.sin(a) * Math.cos(b), y + 9 * Math.sin(b), z + 9 * Math.cos(a) * Math.cos(b)]; R.instant.walked = process.env.WALKED === undefined ? t / way.seconds : +process.env.WALKED
    for (const n of sc.graph.find(sc.s.walker ?? 'traveler')) if (n.self) { Object.assign(n.self.at, { x, y: y - EYE, z }); n.self.goal = null }
  }
  const t1 = Date.now(); if (RUN) { sc.session.budget = 0; for (let k = 0; k < RUN * 30; k++) sc.session.tick(1 / 30, { at: { x: 99, y: 0, z: 99 }, on: false }) } settleLive(sc.graph, +(process.env.T ?? 5))
  const s = { ...sc.s, from, look, lens: L, exact: true, follow: null }, r = draw({ ...sc, s }, { w: W * SS, h: H * SS }), im = shrink(r, SS), X = q % C * W, Y = Math.floor(q / C) * H
  for (let y = 0; y < H; y++) big.set(im.px.subarray(y * W * 3, (y + 1) * W * 3), ((Y + y) * W * C + X) * 3)
  console.log(moment, `k ${R.instant.walked.toFixed(2)}`, 'eye', from.map(v => v.toFixed(1)).join(' '), Math.round(r.tris / 1000) + 'k tris', Date.now() - t1, 'ms')
}
fs.writeFileSync(out, png(big, W * C, H * rows))
