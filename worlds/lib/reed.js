// Reed: the parts of this book as a kit. Most of them stand in kit.js and wilds.js since the first chapters. What is new here is only what one has to know about them, and who plays which role.
import { part, live, random, ring, points, aloft } from './core.js'
import * as ready from './kit.js'
import { cast } from './cast.js'
import { biotope } from './biotope.js'
import { kit } from './kits.js'
import { said, meet } from './bare.js'

// #region reed
export const reed = meet(kit('Reed').says('What has grown, and what somebody has built from it.').things({
  eldertree: () => ready.elder({ height: 27, wide: 2.2, reach: 15 }), garland: () => ready.garland({ floats: 9 }).size(.8), rootarch: () => part('rootarch').emit(ready.arch({ span: 12, height: 7.6, thick: .8 }).as('arch')).emit(ready.moss({ size: .7 }), ring(1)), rootbridge: () => ready.rootbridge({ span: 7.4, rise: .7 }),
  gourd: () => ready.gourd({ size: 1.35 }), stilthouse: () => ready.stilthouse(), umbrella: () => ready.umbrella({ height: 7 }), fernpalm: () => ready.fernpalm({ height: 5.6 }), capling: () => ready.capling(),
  broadleaf: () => ready.broadleaf(), fernlet: () => ready.fernlet(), reeds: () => ready.reedbed(), thicket: () => ready.thicket({ size: 1.9 }), blooms: () => ready.blooms(), oats: () => ready.oats({ height: .9 }), toadring: () => ready.toadring(),
  tussock: () => ready.tussock(), litter: () => ready.litter(), shingle: () => ready.shingle(), mosscushion: () => ready.mosscushion(), mossrock: () => ready.mossrock({ size: 1.7 }), crag: () => ready.crag({ size: 2 }), slate: () => ready.slate({ size: 1.3 }),
  lamp: () => ready.lamp({ height: 2.1 }), lantern: () => ready.lantern().tilt(180), bench: () => ready.bench(), stump: () => ready.stump({ high: .45, wide: .7 }), hat: () => ready.hat({ ribbon: 'red' }), cup: () => ready.cup({ full: true }), midges: () => ready.midges({ n: 90, radius: 4.4, high: 3 }),
  ember: () => part('ember').emit(ready.ember({ size: 1.2, light: c => said(c, 'out', 1) })), traveler: () => ready.traveler(),
}).roles({
  landmark: 'eldertree', giant: 'garland', gate: 'rootarch', bridge: 'rootbridge', dwelling: 'gourd', tree: ['umbrella', 'fernpalm', 'capling'], bush: ['broadleaf', 'fernlet', 'reeds', 'thicket'], herb: ['blooms', 'oats', 'toadring'], cover: ['tussock', 'litter', 'shingle', 'mosscushion'], rock: ['mossrock', 'crag'],
  step: 'slate', lamp: 'lamp', hanging: 'lantern', seat: ['bench', 'stump'], trace: ['hat', 'cup'], swarm: 'midges', shy: 'ember', guest: 'traveler',
}).habit('reeds', ({ water }) => water < 2 ? 4 : 0).habit('shingle', ({ way, water }) => way < 2.5 || water < 2 ? 1.5 : .05).habit('litter', ({ shade }) => shade).habit('toadring', ({ trunk }) => trunk < 3 ? 1.5 : .1)
  .about({
    eldertree: { says: 'The oldest tree of the wood. Everybody can see it.', tags: ['plant', 'old'], front: null }, garland: { says: 'An animal that drifts on the wind, with a light in each float.', tags: ['animal'], on: 'air', front: 0 },
    rootarch: { says: 'Two roots that have met over the way.', tags: ['plant', 'old'], front: 0 }, rootbridge: { says: 'Three roots that somebody has led across the water.', tags: ['plant', 'made'], on: 'water', front: 0 },
    gourd: { says: 'A dried gourd with a round door.', tags: ['house'], front: 0 }, stilthouse: { says: 'A house on posts, because the water rises.', tags: ['house'], on: 'water', front: 0, fits: { high: 4.74 } },
    umbrella: { says: 'A tree with one wide crown.', tags: ['plant'], front: null }, fernpalm: { says: 'A trunk with a crown of fronds.', tags: ['plant'], front: null }, capling: { says: 'A toadstool as high as a tree.', tags: ['plant'], front: null },
    broadleaf: { says: 'Broad leaves on bent stalks.', tags: ['plant'], front: null }, fernlet: { says: 'A low fern.', tags: ['plant'], front: null }, reeds: { says: 'It stands with its feet in the water.', tags: ['plant'], front: null }, thicket: { says: 'Nobody gets through it.', tags: ['plant'], front: null },
    blooms: { says: 'A few flowers in a group.', tags: ['plant'], front: null }, oats: { says: 'High grass that nods.', tags: ['plant'], front: null }, toadring: { says: 'Small fungi in a ring.', tags: ['plant'], front: null },
    tussock: { says: 'A tuft of thin grass.', tags: ['plant'], front: null }, litter: { says: 'Leaves that have fallen.', tags: ['plant'], front: null }, shingle: { says: 'Stones as a hand could hold them.', tags: ['stone'], front: null }, mosscushion: { says: 'Moss in soft cushions.', tags: ['plant'], front: null },
    mossrock: { says: 'A boulder that has turned green on its upper side.', tags: ['stone'], front: null }, crag: { says: 'A rock with edges.', tags: ['stone'], front: null }, slate: { says: 'A flat stone to step on.', tags: ['stone'], front: null },
    lamp: { says: 'A lit bell on a bent stalk.', tags: ['plant'], front: 0 }, lantern: { says: 'A glowing bulb on a thread.', tags: ['plant'], on: 'ceiling', front: null },
    bench: { says: 'A plank on two stones.', tags: ['furniture', 'stone'], front: 0 }, stump: { says: 'What is left of a tree. One can sit on it.', tags: ['furniture', 'plant'], front: null },
    hat: { says: 'Somebody has forgotten it.', tags: ['lost'], front: 0 }, cup: { says: 'Still warm.', tags: ['lost', 'vessel'], front: 0 }, midges: { says: 'Small lights that never keep still.', tags: ['animal'], on: 'air' },
    ember: { says: 'It comes out when it is quiet.', tags: ['animal'], front: 0 }, traveler: { says: 'A guest with a hat and a lamp.', tags: ['person'], front: 0 },
  })
  .light(p => p.palette('Spore Reach').sun(-70, 30).mist(.24)).ground({ soil: 'turf', patch: 'moss', share: .45, size: 9 }))
// #endregion
