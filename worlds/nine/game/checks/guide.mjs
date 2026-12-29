// Is somebody who lets himself be led brought to many places, along other branches each time, and never through the air? An hour of walking in some seconds, without a page.
// node checks/guide.mjs ['{"seed":2}'] [more]
import { atlas } from '../site/lib/atlas.js'
import { reader, random } from '../site/lib/reverie.js'
import { Net } from '../site/lib/feet.js'
import { Been } from '../site/lib/been.js'
import { Guide } from '../site/lib/guide.js'
const given = JSON.parse(process.argv[2] ?? '{}'), more = process.argv.includes('more'), world = atlas(given), height = reader(world.land), net = new Net(world, height); let failed = 0; const ok = (name, yes, says = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, says) }
const walk = (seed, minutes) => {
  const been = new Been(world, net), rng = random(`guide ${seed}`), guide = new Guide(world, been, { chance: () => rng() }), [x, z] = world.start.at; guide.begin([x, height(x, z), z]); let was = guide.at, most = 0, ring = 0, still = 0, longest = 0, rides = 0; const order = [], said = [], seen = new Set()
  for (let t = 0; t < minutes * 60; t += .1) {
    const s = guide.step(.1), far = Math.hypot(...s.at.map((v, i) => v - was[i])); if (far > most) most = far; still = far < .01 ? still + .1 : 0; longest = Math.max(longest, still); was = s.at; if (s.way.ring) ring++; if (s.rides) rides++; if (order.at(-1) !== s.way.key) order.push(s.way.key); if (s.says) said.push(s.says); if (s.view) seen.add(s.view.key)
    been.visit(s.at[0], s.at[1], s.at[2])
  }
  return { been, order, most, ring: ring / (minutes * 600), longest, said, seen, rides: rides / 600 }
}
const a = walk(1, 60), b = walk(2, 60), kinds = k => world.ways.filter(w => w.kind === k), share = r => k => kinds(k).filter(w => r.been.share(w.key) > .5).length
ok('nobody is carried through the air', Math.max(a.most, b.most) < 2.4, `the longest step in a tenth of a second: ${a.most.toFixed(1)} and ${b.most.toFixed(1)} m`)
ok('he never stands for longer than ten seconds', Math.max(a.longest, b.longest) < 10.5, `${a.longest.toFixed(1)} s`)
ok('about half of the time he is off the ring', a.ring > .2 && a.ring < .75 && b.ring > .2 && b.ring < .75, `on the ring: ${Math.round(100 * a.ring)} and ${Math.round(100 * b.ring)} %`)
const most = .6 * (kinds('trodden').length + kinds('trail').length); ok('in an hour one sees many ways', share(a)('trodden') + share(a)('trail') > most && share(b)('trodden') + share(b)('trail') > most, `${[a, b].map(r => `${share(r)('trodden')} of ${kinds('trodden').length} trodden, ${share(r)('trail')} of ${kinds('trail').length} trails, ${share(r)('ride')} rides`).join(' and ')}`)
ok('hidden ways stay hidden', kinds('hidden').every(w => !a.order.includes(w.key)), `${kinds('hidden').length} of them`); const same = a.order.slice(0, 12).filter((k, i) => k === b.order[i]).length
ok('and it is another walk each time', same < 9, `the first twelve have ${same} in common`); ok('composed views', a.seen.size > 6, `${a.seen.size} of ${world.vistas.length}`); if (more) { console.log(a.order.join(' > ')); console.log(b.order.join(' > ')); console.log(a.said.slice(0, 12).join('\n')) }
// What one knows of the ways: nothing at the beginning, and a trail after having walked it.
{ const been = new Been(world, net), w = kinds('trail')[0]; ok('a trail is unknown at first', !been.knows(w.key) && been.found.length === 0); let news = []; for (const [x, y, z] of w.points.slice(0, Math.floor(w.points.length * .4))) news.push(...been.visit(x, y, z)); ok('also after less than half of it', !been.knows(w.key) && been.stretches(w.key).length === 1); for (const [x, y, z] of w.points) news.push(...been.visit(x, y, z)); ok('and then one knows it', been.knows(w.key) && news.includes(w.key) && been.found.some(q => q.key === w.key), w.title) }
console.log(failed ? `${failed} failed` : 'all fine'); process.exit(failed ? 1 : 0)
