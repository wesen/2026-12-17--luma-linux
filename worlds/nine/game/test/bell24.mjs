// Three visitors strike bells in one world, over a bad wire. Does everybody hear every blow, and only once? Do the worlds stay the same?
// node test/bell24.mjs [seconds] [delay]
import '../site/lib/even.js'
import * as R from '../site/lib/reverie.js'
import { Listening } from '../site/lib/listen.js'
const { part, place, share, wire, kit, points, scatter, hills, stateOf, random, compile, reader } = R
export function struck({ seconds = 30, delay = 150, vary = 60, lose = .04, many = 3 } = {}) {
  let T = 0; const w = wire({ delay, vary, lose }); w.now = () => T; w.rng = random('wire'); const land = hills({ size: 16, height: .8 }), rng = random('hands'), worlds = [], heard = [], blows = []
  const garden = share(part('yard').emit(kit.oldbell({ size: 1 }).lift(3), points([[0, -2], [2, -2], [4, -3]])).emit(kit.fanneck().act(({ self, near }) => { const [who] = near('traveler', 3); if (who) self.goal = { x: self.at.x - 3 * who.to.x, z: self.at.z - 3 * who.to.z } }, R.seek({ speed: 1.3 })), scatter(4, { radius: 5 })), place('Moss Cathedral').ground(land)).visitors(many).later(6).over(w)
  for (let i = 0; i < many; i++) { const s = stateOf(garden), W = stateOf(garden.place), g = compile(garden.part, { seed: W.seed, ground: W.ground, habitat: W.habitat }), offset = 1000 * i * i + 17.3 * i, own = share.from({ ...s, memo: {}, me: `v${i}`, name: `Visitor ${i}`, older: -i, clock: () => T + offset }).open(g, { height: reader(W.ground), land: W.ground, water: W.water ?? -Infinity }); own.warm(5); worlds.push(own)
    // The same bookkeeping as on the page: who has a voice for a hit, and what has been heard already.
    const ear = new Listening({ session: own, graph: g, stage: { settings: W } }); ear.words = new Map(g.find('oldbell').map(n => [n, new Map([['hit', R.voices.bell()]])])); ear.news = []; own.ear = (node, word, at) => { const n = ear.news.length; ear.hear(node, word, at); if (ear.news.length > n) heard.push([i, node.path, own.made]); ear.news.length = 0 } }
  for (; T < seconds * 1000 + 4000; T += 1000 / 60) for (const [i, o] of worlds.entries()) { o.tick(1 / 60); if (o.seat && T > 3000 && T < seconds * 1000 && rng() < .01) { const bell = rng.pick(o.graph.find('oldbell')), d = o.do('hit', { path: bell.path, at: { x: bell.matrix[12], y: bell.matrix[13], z: bell.matrix[14] } }); if (d) blows.push(d) } if (o.seat && rng() < .01) { const { at } = o.seat.self; o.do('click', { at: { x: at.x + rng(-3, 3), y: 0, z: at.z + rng(-3, 3) } }) } }
  const prints = worlds.map(o => o.prints), common = [...prints[0].keys()].filter(m => prints.every(p => p.has(m)) && m < worlds[0].made - 60)
  return { blows: blows.length, heard: worlds.map((_, i) => heard.filter(h => h[0] === i).length), same: common.length && common.every(m => prints.every(p => p.get(m) === prints[0].get(m))), prints: common.length, hits: worlds.map(o => o.graph.find('oldbell').map(n => +n.self.hit.toFixed(3)).join()), back: worlds.map(o => o.stats.back), refused: worlds.map(o => o.stats.refused), odd: worlds[0].doubts({ step: 5, id: 'v0', n: 1, what: 'hit', data: { at: { x: 0, z: 0 } } }, 'v0') }
}
if (process.argv[1]?.endsWith('bell24.mjs')) console.log(struck({ seconds: +(process.argv[2] ?? 30), delay: +(process.argv[3] ?? 150) }))
