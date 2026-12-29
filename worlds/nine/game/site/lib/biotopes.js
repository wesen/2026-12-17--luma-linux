// Ready-made biotopes. Each is a value like any other: .with(), .without() and .change() make another one out of it, and its source is a list of rules, from large to small.
// They share their plants. The same fern is small on a ledge and high in a marsh, so it is made only once, and the card draws all of them with one order (thicket.js).
import { biotope } from './biotope.js'
import { ease } from './core.js'
import * as kit from './kit.js'

// Many of the rules ask how near something is. 1 right at it, and 0 so many meters away.
const by = (far, reach) => ease(reach, 0, far)

// #region plants
const great = kit.greattree().detail(.5), oldest = kit.greattree({ height: 30, wide: 4.4, roots: 8 }).detail(.5), stilts = kit.stilttree().detail(.5), umbrella = kit.umbrella(), fernpalm = kit.fernpalm(), spire = kit.spire(), bottle = kit.bottletree()
const thicket = kit.thicket({ size: 2.4 }), broadleaf = kit.broadleaf(), fern = kit.fernlet(), reeds = kit.reedbed(), oats = kit.oats(), tubes = kit.tubes(), bramble = kit.bramble(), climber = kit.climber({ long: 3.2, wide: 2.6 }), vine = kit.climber({ long: 1.8, wide: 1.2 })
const rock = kit.mossrock(), crag = kit.crag(), ledge = kit.crag({ size: 3, layers: 5, lean: .15 }), buttress = kit.crag({ size: 6, layers: 6, slim: .07, lean: .05 }), pillar = kit.crag({ size: 4.4, layers: 9, high: 2.6, slim: .05, lean: .03 }), stump = kit.stump(), branch = kit.fallenbranch()
const blooms = kit.blooms(), pale = kit.blooms({ tint: 'petal', heart: 'light' }), fungi = kit.toadring(), lamps = kit.toadring({ tint: 'light', glow: .8 }), cushion = kit.mosscushion(), tuft = kit.tussock(), seeded = kit.tussock({ height: .8, heads: 4, tint: 'straw' }), leaves = kit.litter(), pebbles = kit.shingle()
// #endregion

// #region edge
// The edge of a trodden way: stones that somebody has kicked aside, and roots that one can stumble over.
const edge = biotope('Edge')
  .cover(pebbles, { apart: .72, size: [.5, .75], dense: ({ way }) => way > .8 && way < 1.7 ? .5 : 0, reach: 16, clear: -.2, name: 'pebbles', triangles: 420 })
  .cover(kit.creeproot({ long: 1.9, strands: 2, thick: .06 }), { apart: 1.9, dense: ({ way, trunk }) => way < 2 && trunk < 7 ? .6 : 0, reach: 20, clear: -.5, name: 'small roots' })
// #endregion

// #region cliffs
// What a steep wall needs so that it is no curtain: blocks that stand out of it, with grass and ferns on their backs, bent trees, and something that hangs down over every edge.
const cliffs = biotope('Cliffs')
  .rocks(buttress, { apart: 6.4, on: 'wall', patches: 26, share: .62, size: ({ noise }, luck) => .5 + .7 * luck + 1.1 * ease(.5, .7, noise(17, 6)), name: 'buttress', lean: 0, thick: 0 })
  .rocks(ledge, { apart: 3.4, on: 'wall', dense: .45, size: [.65, 1.05], name: 'ledge', lean: 0, thick: 0 })
  .rocks(crag, { apart: 3.4, size: [.55, .9], dense: ({ foot }) => .8 * by(foot, 5), name: 'scree', thick: 0 })
  .trees(umbrella, { around: 'buttress', on: 'top', apart: 4.6, size: [.6, .95], dense: .55, name: 'cliff tree', thick: 0 })
  .bushes(fern, { around: ['buttress', 'ledge'], on: 'top', apart: 1.6, size: [.8, 1.35], dense: .75, name: 'ledge fern', thick: 0, reach: 50, triangles: 420 })
  .hanging(climber, { around: ['buttress', 'ledge'], on: 'front', apart: 2.6, dense: .6, name: 'ledge climber' })
  .hanging(climber, { apart: 2.3, on: 'rim', dense: .75, name: 'climber' })
// #endregion

// #region forest
// Old trees, as thick as houses. Everything small sits at their feet, and between them the floor stays free enough to look through.
const forest = biotope('Forest').ground({ soil: 'litter', patch: 'moss', share: .55, size: 6 })
  .floor({ moss: ({ trunk }) => .9 * by(trunk, 6), stain: ({ shade, noise }) => .85 * ease(.5, .62, noise(7)) * ease(.3, .8, shade), straw: ({ shade, noise }) => .75 * ease(.48, .62, noise(9, 2)) * (1 - shade) })
  .giants(oldest, { apart: 31, dense: .8, name: 'oldest tree', clear: 2 })
  .giants(great, { apart: 12.5, dense: .92, name: 'greattree' })
  .rocks([rock, crag], { apart: 7, size: [.9, 2], dense: ({ foot, trunk }) => Math.max(.16, by(foot, 9), .4 * by(trunk, 3)), name: 'mossrock' })
  .rocks(stump, { apart: 11, dense: .35, name: 'stump' })
  .trees(fernpalm, { apart: 3.6, dense: ({ shade }) => .15 + .8 * shade, patches: 13, share: .34, name: 'fernpalm' })
  .trees(umbrella, { apart: 9, dense: ({ shade }) => .75 - .6 * shade, name: 'umbrella' })
  .bushes(thicket, { apart: 3.4, dense: ({ way, trunk }) => ease(3.2, 7, way) * (.35 + .65 * by(trunk, 4)), name: 'thicket' })
  .bushes(broadleaf, { apart: 1.25, patches: 6, share: .4, dense: ({ trunk }) => .35 + .65 * by(trunk, 4), name: 'broadleaf' })
  .bushes(fern, { apart: 1.15, patches: 5, share: .45, reach: 45, name: 'fernlet' })
  .herbs(kit.creeproot(), { around: 'greattree', within: 2.2, apart: 2.6 })
  .herbs(fungi, { around: ['greattree', 'oldest tree', 'stump'], within: 1.3, apart: .95, dense: .8, name: 'toadring' })
  .herbs(blooms, { apart: .75, patches: 7, share: .2, dense: ({ shade }) => 1 - .5 * shade, reach: 40, name: 'blooms' })
  .herbs(branch, { apart: 6, dense: .5, name: 'fallenbranch' })
  .herbs(cushion, { apart: 1.5, dense: ({ trunk }) => .08 + .8 * by(trunk, 2.5), name: 'mosscushion' })
  .cover(tuft, { apart: .66, patches: 4, share: .55, name: 'tussock' })
  .cover(leaves, { apart: 1.1, dense: ({ shade }) => .2 + .5 * shade, name: 'litter' })
  .with(edge)
  // Where the crowns leave a gap, light falls in.
  .herbs(kit.beam({ length: 26, width: 2.2, strength: .34 }), { apart: 7, dense: ({ shade }) => shade < .5 ? .5 : .04, lean: 0, clear: 2.4, reach: 45, name: 'light' })
  .with(cliffs)
// #endregion

// #region gorge
// A narrow way between two walls. What needs water stands at the foot of the walls, and over every edge something hangs down.
const gorge = biotope('Gorge').ground({ soil: 'moss', patch: 'gravel', share: .3, size: 4 })
  .floor({ moss: ({ foot }) => .8 * by(foot, 3), stain: ({ noise }) => .7 * ease(.5, .62, noise(5)) })
  .giants(great, { apart: 12, size: [.6, .95], dense: ({ rim, foot }) => rim < 9 && rim < foot ? .8 : .05, clear: 5, name: 'greattree' })
  .rocks(ledge, { apart: 3.6, on: 'wall', dense: .85, size: [.75, 1.8], clear: 0, name: 'ledge', lean: 0, thick: 0, reach: 110 })
  .with(cliffs.without('ledge'))
  .rocks(rock, { apart: 2.2, size: [.8, 1.35], dense: ({ foot }) => .06 + .6 * by(foot, 3), name: 'mossrock' })
  .trees(umbrella, { apart: 4.4, size: [.6, 1.05], dense: ({ rim, foot }) => rim < 4.5 && rim < foot ? .8 : .08, name: 'umbrella' })
  .trees(fernpalm, { apart: 2.4, size: [.6, 1], dense: ({ foot }) => .85 * by(foot, 3.4), clear: .5, name: 'fernpalm' })
  .bushes(broadleaf, { apart: 1.3, size: [1.2, 2], dense: ({ foot }) => .06 + .85 * by(foot, 2.4), name: 'broadleaf' })
  .bushes(thicket, { apart: 2.6, size: [.6, 1.05], dense: ({ rim, foot }) => rim < foot ? .5 : .1, clear: 1.6, name: 'thicket' })
  .bushes(fern, { apart: .95, dense: ({ foot }) => .12 + .75 * by(foot, 3), reach: 45, name: 'fernlet' })
  .bushes(fern, { apart: 1.7, on: 'wall', patches: 6, share: .3, lean: .8, size: [.55, 1.1], name: 'wall fern', reach: 38, triangles: 320 })
  .hanging(vine, { apart: 2.2, on: 'wall', patches: 8, share: .45, lean: 0, size: [.9, 1.7], name: 'wall climber', reach: 60 })
  .rocks(ledge, { apart: 2.3, on: 'wall', patches: 6, share: .55, clear: 0, lean: 0, thick: 0, size: [.4, .75], name: 'step', reach: 60 })
  .rocks(kit.crack(), { apart: 4.6, on: 'wall', dense: .4, clear: -1, flat: true, solid: 0, thick: 0, shadow: false, name: 'crack', reach: 60 })
  .bushes(kit.shelf({ size: .9 }), { apart: 1.1, on: 'wall', patches: 5, share: .26, lean: 0, clear: 0, size: [.4, 1.1], name: 'shelf', reach: 40, triangles: 260 })
  .herbs(cushion, { around: ['step', 'ledge'], on: 'top', apart: .9, size: [.6, 1], dense: .7, name: 'ledge moss' })
  .bushes(fern, { around: 'step', on: 'top', apart: 1.2, size: [.6, 1.1], dense: .7, name: 'step fern', thick: 0, reach: 40 })
  .hanging(vine, { around: 'step', on: 'front', apart: 1.4, dense: .6, name: 'step climber', reach: 45 })
  .herbs(lamps, { around: 'ledge', on: 'top', apart: 2, dense: .4, name: 'lamp fungi' })
  .herbs(fungi, { apart: 1.4, dense: ({ foot }) => .35 * by(foot, 1.6), name: 'toadring' })
  .herbs(cushion, { apart: .9, dense: ({ foot }) => .08 + .6 * by(foot, 1.4), name: 'mosscushion' })
  .cover(tuft, { apart: .8, patches: 4, share: .5, name: 'tussock' })
  .cover(pebbles, { apart: 1.2, size: [.6, .9], dense: ({ way }) => .55 * by(way, 3.5), reach: 14, name: 'shingle', triangles: 420 })
  .with(edge)
// #endregion

// #region meadow
// High grass in waves, flowers in patches of one color each, and single trees that one can go to.
const meadow = biotope('Meadow').ground({ soil: 'turf', patch: { kind: 'turf', tint: 'turf', light: 'straw' }, share: .45, size: 12 })
  .floor({ straw: ({ noise }) => .85 * ease(.42, .62, noise(13)), moss: ({ noise }) => .8 * ease(.52, .66, noise(10, 4)) })
  .giants(great, { apart: 34, size: [.55, .85], dense: .75, thick: .3, name: 'greattree' })
  .rocks([rock, crag], { apart: 9, size: [.9, 1.9], dense: .35, name: 'mossrock' })
  .trees(umbrella, { apart: 6, size: [.85, 1.45], patches: 26, share: .26, dense: .9, thick: .5, name: 'umbrella' })
  .trees(spire, { apart: 2.6, patches: 19, share: .2, dense: .8, thick: .5, name: 'spire' })
  .bushes(thicket, { around: ['umbrella', 'greattree'], within: 3.4, apart: 2.4, dense: .6, name: 'thicket' })
  .bushes(oats, { apart: .8, patches: 12, share: .55, dense: ({ way }) => ease(.9, 2, way), reach: 48, clear: .2, thick: .4, name: 'oats', triangles: 360 })
  .herbs(blooms, { apart: .7, patches: 9, share: .24, reach: 45, name: 'blooms' })
  .herbs(pale, { apart: .8, patches: 12, size: [.9, 1.5], share: .2, name: 'pale blooms', reach: 45 })
  .herbs(seeded, { apart: 1.1, dense: .4, name: 'high tussock' })
  .cover(tuft, { apart: .62, patches: 5, share: .7, name: 'tussock' })
  .with(cliffs).with(edge)
// #endregion

// #region stacks
// Rocks that the sea has left standing, each with a small garden on its head.
const stacks = biotope('Stacks')
  .rocks(pillar, { apart: 15, dense: ({ deep, way }) => deep > .5 && way > 13 ? .5 : 0, size: [.6, 1.7], wet: 9, name: 'stack', thick: 0 })
  .trees(umbrella, { around: 'stack', on: 'top', apart: 3, size: [.55, .9], dense: .8, name: 'stack tree', thick: 0 })
  .bushes(fern, { around: 'stack', on: 'top', apart: 1.4, size: [.9, 1.5], dense: .9, name: 'stack fern', thick: 0, reach: 120, triangles: 420 })
  .hanging(climber, { around: 'stack', on: 'front', apart: 1.8, size: [.9, 1.5], dense: .8, name: 'stack climber', reach: 200 })
// #endregion

// #region shore
// Reeds stand with their feet in the water, stones lie where the waves have been, and farther up the first grass holds the sand.
const shore = biotope('Shore').ground({ soil: 'sand', patch: 'turf', share: .35, size: 9 })
  .floor({ straw: ({ water, noise }) => .7 * ease(1.5, 4, water) * ease(.4, .6, noise(8)), moss: ({ high, noise }) => .8 * ease(1.4, 2.4, high) * ease(.45, .6, noise(9, 2)) })
  .rocks([rock, crag], { apart: 5.5, size: [.7, 1.6], dense: ({ water, deep }) => .1 + .45 * by(water, 3) * (deep < 1 ? 1 : 0), name: 'mossrock' })
  .trees(umbrella, { apart: 8, size: [.7, 1.15], dense: ({ high }) => .8 * ease(1.2, 2.4, high), name: 'umbrella' })
  .trees(bottle, { apart: 9, size: [.6, 1], dense: ({ high }) => .5 * ease(.9, 1.6, high), name: 'bottletree' })
  .bushes(reeds, { apart: .95, patches: 8, share: .5, dense: ({ water }) => by(water, 2.4), wet: .9, steep: 2, name: 'reedbed' })
  .bushes(tubes, { apart: 1.6, patches: 9, share: .3, dense: ({ water }) => .8 * by(water, 1.8), wet: .7, steep: 2, name: 'tubes' })
  .bushes(thicket, { apart: 3.2, size: [.55, .95], dense: ({ high }) => .5 * ease(1.1, 2, high), name: 'thicket' })
  .herbs(branch, { apart: 5, size: [1, 1.6], dense: ({ water }) => .7 * by(water, 5), name: 'fallenbranch' })
  .herbs(oats, { apart: .9, size: [.55, .9], patches: 7, share: .45, dense: ({ water }) => ease(2.5, 6, water), name: 'oats' })
  .cover(pebbles, { apart: .95, dense: ({ water }) => .8 * by(water, 2.6), wet: .4, name: 'shingle', triangles: 420 })
  .cover(kit.litter({ tints: ['stain', 'wine', 'under'] }), { apart: .8, dense: ({ water }) => .8 * by(Math.abs(water - 2.4), .8), name: 'seaweed' })
  .cover(tuft, { apart: .75, patches: 5, share: .5, dense: ({ water }) => ease(1.8, 4.5, water), name: 'tussock' })
  .with(stacks).with(cliffs)
// #endregion

// #region moor
// Wet ground under a wide sky. Cushions of moss, stones that somebody has set up, and here and there a tree on stilts.
const moor = biotope('Moor').ground({ soil: 'heath', patch: 'moss', share: .35, size: 10 })
  .floor({ straw: ({ noise }) => .9 * ease(.4, .6, noise(11)), stain: ({ noise }) => .8 * ease(.54, .66, noise(8, 3)) })
  .giants(stilts, { apart: 27, dense: .8, clear: 3, name: 'stilttree' })
  .rocks(pillar, { apart: 12, size: [.35, .6], dense: .5, name: 'pillar' })
  .rocks(rock, { apart: 4.5, dense: .35, name: 'mossrock' })
  .trees(spire, { apart: 2.8, size: [.6, 1], patches: 15, share: .22, name: 'spire' })
  .bushes(reeds, { apart: 1, size: [.55, .9], wet: .7, dense: ({ water }) => .9 * by(water, 1.8), name: 'reedbed' })
  .bushes(bramble, { apart: 2.6, size: [.55, .9], patches: 10, share: .28, name: 'bramble' })
  .herbs(cushion, { apart: 1.2, size: [1, 1.6], patches: 6, share: .5, name: 'mosscushion' })
  .herbs(pale, { apart: .7, size: [.55, .9], patches: 11, share: .3, name: 'pale blooms' })
  .herbs(seeded, { apart: 1, patches: 9, share: .6, name: 'cotton grass' })
  .cover(tuft, { apart: .68, size: [.6, 1], patches: 4, share: .6, name: 'tussock' })
  .with(cliffs)
// #endregion

// #region marsh
// Half land, half water. The trees stand on their roots, and between them one sees far over still water.
const marsh = biotope('Marsh').ground({ soil: 'moss', patch: 'mud', share: .4, size: 7 })
  .floor({ moss: ({ water }) => .9 * by(water, 6), stain: ({ water, noise }) => .7 * by(water, 1.6) + .5 * ease(.55, .66, noise(6)) })
  .giants(stilts, { apart: 11, dense: ({ deep }) => deep > 1.4 ? .3 : .75, clear: 3, wet: 3, name: 'stilttree' })
  .rocks(rock, { apart: 5, size: [.9, 1.5], dense: .35, name: 'mossrock' })
  .trees(fernpalm, { apart: 3.6, patches: 11, share: .4, dense: .8, name: 'fernpalm' })
  .bushes(reeds, { apart: .95, size: [.9, 1.5], patches: 9, share: .6, dense: ({ deep }) => deep < -.5 ? 0 : 1, wet: 1, steep: 2, name: 'reedbed' })
  .bushes(broadleaf, { apart: 1.4, size: [.9, 1.5], patches: 7, share: .45, dense: .9, name: 'broadleaf' })
  .bushes(thicket, { apart: 3.4, size: [.6, 1.05], dense: ({ way }) => .6 * ease(2, 5, way), name: 'thicket' })
  .herbs(lamps, { around: 'stilttree', within: 3, apart: 1.5, dense: .6, name: 'lamp fungi' })
  .herbs(cushion, { apart: 1, dense: .4, name: 'mosscushion' })
  .cover(tuft, { apart: .7, size: [.95, 1.6], patches: 4, share: .65, wet: .1, name: 'tussock' })
  .with(cliffs)
// #endregion

// #region steppe
// Dry land. The trees carry their water with them, thorns keep everybody away, and rocks stand about like furniture.
const steppe = biotope('Steppe').ground({ soil: { kind: 'dry', tint: 'lawn', light: 'straw' }, patch: { kind: 'sand', tint: 'straw', light: 'light' }, share: .4, size: 11 })
  .floor({ straw: ({ noise }) => .9 * ease(.35, .6, noise(12)), stain: ({ noise }) => .8 * ease(.55, .66, noise(7, 3)) })
  .rocks([crag, rock], { apart: 9, size: [.9, 1.6], dense: ({ foot }) => .4 + .5 * by(foot, 6), name: 'crag' })
  .rocks(rock, { apart: 5, size: [1, 1.7], dense: .4, name: 'mossrock' })
  .trees(bottle, { apart: 8, size: [.9, 1.5], dense: .55, name: 'bottletree' })
  .bushes(bramble, { apart: 2.4, patches: 9, share: .35, name: 'bramble' })
  .bushes(kit.broadleaf({ height: .8, tint: 'straw' }), { apart: 1.5, patches: 6, share: .3 })
  .herbs(oats, { apart: .85, patches: 10, share: .5, reach: 48, name: 'oats' })
  .herbs(kit.tubes({ height: .7, tint: 'flower' }), { apart: 1.4, patches: 12, share: .2, dense: .6 })
  .herbs(branch, { apart: 7, dense: .4, name: 'fallenbranch' })
  .cover(kit.tussock({ tint: 'straw' }), { apart: .72, patches: 5, share: .6 })
  .cover(pebbles, { apart: 1.6, dense: ({ slope }) => .15 + .4 * ease(.1, .5, slope), name: 'shingle', triangles: 420 })
  .with(cliffs)
// #endregion

// #region hanging
// A garden on narrow rocks. There is little room on top, so most of it hangs down over the edge or sits on the walls.
const hanging = biotope('Hanging garden').ground({ soil: 'turf', patch: 'moss', size: 3 })
  .rocks(ledge, { apart: 2.7, on: 'wall', size: [.45, .85], dense: .7, lean: 0, thick: 0, name: 'ledge' })
  .trees(umbrella, { apart: 3.2, size: [.55, .9], dense: ({ rim }) => rim < 1.3 ? .4 : 0, clear: .5, name: 'umbrella' })
  .bushes(broadleaf, { apart: 1, dense: ({ rim }) => rim < 1.2 ? .7 : .06, clear: .3, name: 'broadleaf' })
  .bushes(fern, { around: 'ledge', on: 'top', apart: 1.1, size: [.6, 1.1], dense: .8, name: 'ledge fern', triangles: 420 })
  .bushes(kit.shelf({ size: .8 }), { apart: 1.2, on: 'wall', patches: 5, share: .3, lean: 0, clear: 0, size: [.4, 1], name: 'shelf', triangles: 260 })
  .hanging(climber, { apart: 1.5, on: 'rim', size: [1, 1.8], dense: .85, reach: 200, name: 'climber' })
  .hanging(vine, { around: 'ledge', on: 'front', apart: 1.5, dense: .6, name: 'ledge climber', reach: 200 })
  .herbs(blooms, { apart: .6, patches: 4, share: .5, name: 'blooms' })
  .herbs(cushion, { apart: .9, size: [.5, .85], dense: .4, name: 'mosscushion' })
  .cover(tuft, { apart: .5, size: [.6, 1], dense: .7, name: 'tussock' })
// #endregion

// #region night
// A garden for the night. Some of it glows by itself: fungi in groups, and tubes that somebody lives in.
const night = biotope('Night garden').ground({ soil: 'moss', patch: 'litter', share: .35, size: 7 })
  .floor({ moss: ({ noise }) => .9 * ease(.45, .62, noise(8)), stain: ({ noise }) => .6 * ease(.52, .66, noise(6, 3)) })
  .rocks(rock, { apart: 4.5, size: [.9, 1.5], dense: .4, name: 'mossrock' })
  .trees(fernpalm, { apart: 2.8, size: [.55, .9], patches: 11, share: .3, name: 'fernpalm' })
  .trees(spire, { apart: 1.8, size: [.45, .7], patches: 9, share: .2, name: 'spire' })
  .bushes(reeds, { apart: .85, patches: 7, share: .6, dense: ({ water }) => by(water, 2), wet: .8, steep: 2, name: 'reedbed' })
  .bushes(broadleaf, { apart: 1.2, patches: 6, share: .4, name: 'broadleaf' })
  .bushes(fern, { apart: 1, patches: 5, share: .4, name: 'fernlet' })
  .herbs(lamps, { apart: 1.3, patches: 6, share: .26, name: 'lamp fungi' })
  .herbs(tubes, { apart: 1.4, size: [.4, .65], patches: 8, share: .22, name: 'tubes' })
  .herbs(pale, { apart: .65, patches: 7, share: .28, name: 'pale blooms' })
  .herbs(cushion, { apart: 1, patches: 5, share: .4, name: 'mosscushion' })
  .cover(tuft, { apart: .6, patches: 4, share: .66, name: 'tussock' })
  .cover(pebbles, { apart: 1, dense: ({ water }) => .7 * by(water, 2), wet: .3, name: 'shingle', triangles: 420 })
// #endregion

export const biotopes = { forest, gorge, meadow, shore, moor, marsh, steppe, night, hanging, stacks, cliffs, edge }
