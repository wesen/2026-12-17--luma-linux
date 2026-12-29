// Moments of a walk that somebody really takes, without a browser: the world runs from the second FROM on, and pictures are taken on the way.
// node test/film25.mjs out.png file.js width columns 12,40:30:-10:40,…   Each moment is a second of the clock, and behind it how far the head is turned to the left, how far it is raised, and a lens.
// FROM: the second of the walk at which the traveler begins. EYE: how high the eyes are. SEEN=1 shows the traveler, from behind.
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { load, draw, settleLive, shrink, png } from './peek.mjs'
const [, , out, file, W0 = '640', cols0 = '3', ...rest] = process.argv, W = +W0, H = Math.round(W * .625), moments = rest.join(',').split(/[ ,]+/).filter(Boolean).map(q => q.split(':').map(Number))
const EYE = +(process.env.EYE ?? 1.1), FROM = +(process.env.FROM ?? 0), SS = +(process.env.SS ?? 1), SEEN = !!process.env.SEEN
const sc = load(fs.readFileSync(file, 'utf8')), { graph, session, s } = sc, way = s.walk, who = graph.find(s.walker ?? 'traveler')[0], C = Math.min(+cols0, moments.length), rows = Math.ceil(moments.length / C), big = new Uint8Array(W * C * H * rows * 3).fill(255)
if (FROM) { const [x, z] = way.at(FROM); Object.assign(who.self.at, { x, y: way.high(FROM) ?? who.self.at.y, z }); who.self.gone = FROM; who.self.rests = 0 }
session.budget = 1e9; let n = 0, k = FROM / way.seconds
// Whoever stands on a moving floor asks for its place at every step. What hangs on it moves only before a picture.
const lifts = R.stateOf(s.ground ?? s.base ?? R.field(0)).decks?.filter(d => d.name).flatMap(d => graph.find(d.name)) ?? [], drawn = new Map(lifts.map(n => [n, n.matrix]))
const far = { at: { x: 999, y: 0, z: 999 }, on: false }
for (const [q, [t, turn = 0, tilt = 0, lens = 55]] of moments.entries()) {
  for (; n < t * 30; n++) { k = Math.max(k, (who.self.gone ?? 0) / way.seconds); R.instant.walked = k; session.tick(1 / 30, far); for (const a of lifts) a.matrix = graph.settle(a) }
  for (const a of lifts) a.matrix = drawn.get(a); settleLive(graph, session.now); for (const a of lifts) drawn.set(a, a.matrix)
  const { x, y, z } = who.self.at, dir = way.at(Math.max(.5, who.self.gone ?? 0))[2], a = (dir + turn) * Math.PI / 180, b = tilt * Math.PI / 180, back = SEEN ? 4.4 : 0
  if (!SEEN) R.walk(who, m => { m.matrix = m.matrix.slice(); m.matrix[13] = -500 })
  const from = [x - back * Math.sin(a), y + EYE + (SEEN ? .6 : 0), z - back * Math.cos(a)], look = [x + 9 * Math.sin(a) * Math.cos(b), y + EYE + 9 * Math.sin(b), z + 9 * Math.cos(a) * Math.cos(b)]
  const r = draw({ ...sc, s: { ...sc.s, from, look, lens, exact: true, follow: null } }, { w: W * SS, h: H * SS }), im = shrink(r, SS), X = q % C * W, Y = Math.floor(q / C) * H
  for (let j = 0; j < H; j++) big.set(im.px.subarray(j * W * 3, (j + 1) * W * 3), ((Y + j) * W * C + X) * 3)
  console.log(`${t} s, second ${(who.self.gone ?? 0).toFixed(0)} of the walk (${way.where(who.self.gone ?? 0)}), at ${[x, y, z].map(v => v.toFixed(1)).join(' ')}, ${Math.round(r.tris / 1000)}k triangles`)
}
fs.writeFileSync(out, png(big, W * C, H * rows))
