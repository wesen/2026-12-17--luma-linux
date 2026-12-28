// The notes of the field guide: what is known about each specimen, what it eats, who lives on it, and how to show it.
// The web of who feeds whom is worked out from `eats`.
import { part, points, aloft, ring, scatter, over, climb, hills, mound, field } from './core.js'
import { tube, stone } from './shapes.js'
import { place } from './stage.js'
import { wander, away, match } from './session.js'
import { graze, stay, shy, sitOn, roam, sail, afloat } from './habits.js'
import * as kit from './kit.js'
import { WRITTEN } from './written.js'

// What everything lives on in the end, and the plants of chapter 1 that take part.
export const basics = { sun: 'sunlight', water: 'water', mist: 'mist', stone: 'stone' }
export const plants = { grass: ['sun', 'water'], moss: ['sun', 'mist'], fiddlehead: ['sun', 'water'], reed: ['sun', 'water'], lily: ['sun', 'water'], vine: ['sun', 'water'] }
export const groups = ['Old growth', 'Giants', 'Small life', 'Remains', 'Old machines', 'Belongings']

const spot = (x = 0, z = 0, turn = 0) => points([[x, z, turn]])

// eats: what it lives on. home: who lives on it or in it. dials: the options that a slider can change.
// habit: what is added to it in the guide. view: how far away the camera stands, how high it looks, where the guest is,
// and, if one copy is not enough, how the copies are placed.
export const notes = {
  // ------------------------------------------------------------ old growth
  elder: {
    title: 'Elder', group: 'Old growth', eats: ['sun', 'water'], home: ['curtain', 'shelf', 'picker'],
    lives: 'In damp hollows that no fire has reached.',
    text: 'An elder begins on another tree. Its roots climb down the trunk of the first one, meet, and close around it. Later the first tree rots away, and a hollow trunk stays behind, twisted, and wide enough to live in. One strand is always missing. Through that gap we go in. It is warm inside, and small lights climb the wall. There are no rings to count, because there never was a middle.',
    dials: { height: [12, 26, 1], strands: [6, 20, 1], twist: [0, 180, 5], leaves: [0, 12, 1] },
    view: { grows: ['height'], palette: 'Spore Reach', far: 32, look: 8.2, guest: [1.4, 6.6], sun: [-34, 36] },
  },
  curtain: {
    title: 'Curtain moss', group: 'Old growth', eats: ['sun', 'mist'], home: [],
    lives: 'On the lower side of branches, ribs and wires.',
    text: 'It has no roots. It asks its host for something to hang from, and for nothing else. The threads comb water out of the mist, and what the moss does not drink falls as a fine rain that is heard before it is felt. Long curtains mean still air. Where they are short, tie down your hat.',
    dials: { width: [.3, 2] },
    view: { palette: 'Glass Tundra', far: 11, look: 2.2, guest: [.4, 1.6], sun: [18, 26], stand: made => part('stand').emit(kit.rootspan({ span: 11, height: 4.6 })).emit(made, over('rootspan', 0)).emit(made, over('strand', 12, { face: 'down', above: 2.6 })) },
  },
  shelf: {
    title: 'Step fungus', group: 'Old growth', eats: ['elder', 'nurselog'], home: [],
    lives: 'On old trunks, standing and fallen.',
    text: 'It eats the wood that it grows on, slowly enough for both of them. Every wet season adds a ring at the rim. Old ones carry a traveler and young ones do not, and one finds out by knocking. They grow around a trunk one after the other, each a little higher than the last. We do not know who needs a stair up there.',
    dials: { size: [.4, 1.6] },
    view: { palette: 'Spore Reach', far: 9, look: 1.9, guest: [1.9, 1.5], stand: made => part('trunk').shape(tube([[0, -.5, 0], [.1, 2.4, 0], [-.1, 6, .1]], u => 1.05 - .12 * u + .5 * Math.exp(-u * 14)).ridges(6, .08, 2).rough(.16, 1).sides(40).steps(40)).marks('mossy').tint('wood').shade('stain').emit(made.push(1.02), climb(12, { from: .13, to: .72, turn: 38 })) },
  },
  treefern: {
    title: 'Tree fern', group: 'Old growth', eats: ['sun', 'mist'], home: ['whirl'],
    lives: 'In the second row, behind the elders.',
    text: 'What looks like a trunk is a column of old feet. Every frond leaves the lowest part of itself behind, and the next ones grow out above it. Only the crown is alive. New fronds come up rolled. Dead ones hang down around the column, and whirls rest in them at noon. A tree fern never becomes thicker. It only becomes taller.',
    dials: { height: [1, 8], fronds: [4, 22, 1], length: [1.5, 5] },
    view: { grows: ['height'], palette: 'Moss Cathedral', far: 13, look: 3.1, guest: [1.6, 1.6], sun: [26, 40] },
  },
  parasol: {
    title: 'Parasol leaf', group: 'Old growth', eats: ['sun', 'water'], home: [],
    lives: 'At the edge of clearings.',
    text: 'One stem, one leaf. The lobes are tilted so that the rain runs to the middle, and down the stem to the plant’s own roots. The ground below it stays dry, which keeps seedlings away and brings travelers. When light comes through the leaf one can read its veins. Some of our oldest maps follow them.',
    dials: { height: [1, 5], wide: [.6, 2.4], lobes: [3, 18, 1] },
    view: { grows: ['height'], palette: 'Spore Reach', far: 7.4, look: 1.4, guest: [.5, .9], sun: [30, 38], crowd: points([[0, 0, 20], [-1.9, -1, 140], [1.9, -1.3, 260]]) },
  },
  seedling: {
    title: 'Seedling', group: 'Old growth', eats: ['sun', 'nurselog'], home: [],
    lives: 'Wherever a shaft of light has fallen for a week.',
    text: 'Two seed leaves, and on one of them still the shell of the seed. For some weeks it lives on what the seed brought along. After that it needs light, and there is little of it down here. Grazers and shade take nearly all of them. Those that began on a fallen trunk stand above both.',
    dials: { size: [.5, 3] },
    view: { palette: 'Moss Cathedral', far: 3.2, look: .42, guest: [-1, -.7], sun: [30, 48], beams: 1, crowd: scatter(16, { radius: 1.1, apart: .22 }) },
  },
  nurselog: {
    title: 'Nurse log', group: 'Old growth', eats: ['elder'], home: ['seedling', 'shelf', 'moss', 'fiddlehead'],
    lives: 'Where an elder fell.',
    text: 'A fallen elder feeds the forest for longer than it stood. Moss comes first, then fungi, then seedlings, in a row as straight as the trunk. When they have become trees, the log is gone. We walk around it. Nobody has told us to.',
    dials: { length: [5, 16], thick: [.4, 1.5], seedlings: [0, 40, 1] },
    view: { grows: ['length'], palette: 'Moss Cathedral', far: 11, look: 1, guest: [1.4, 2.4], sun: [24, 44], beams: 1 },
  },
  rootspan: {
    title: 'Root span', group: 'Old growth', eats: ['elder'], home: ['curtain', 'moss'],
    lives: 'Over rivers and gaps, near an elder.',
    text: 'Roots of an elder that went looking for the other bank. The first one found it by chance, and the others followed the first. Everything that walks uses it, except the rain carriers, which step over the river beside it. It is the only bridge we know that grows stronger with use, because feet press the moss into the gaps.',
    dials: { span: [8, 24, 1], height: [2, 9], strands: [1, 9, 1] },
    view: { grows: ['span'], palette: 'Opal Shallows', far: 18, look: 2.9, guest: [6.6, 2.6], sun: [-30, 32], water: 0, land: field(({ at }) => .24 * Math.abs(at.x) - 1.1) },
  },

  // ------------------------------------------------------------ giants
  coneback: {
    title: 'Coneback', group: 'Giants', eats: ['grass', 'seedling', 'parasol'], home: ['picker', 'moss'],
    lives: 'On open pasture, which it keeps open.',
    text: 'Two forelegs pull, and the stomach rests on a broad foot that creeps behind. The grass in it ferments for days, and the plates let out the heat: on cold mornings the whole animal steams. Seeds ride between the plates and fall out a day’s walk from where they were taken. Where conebacks graze there is meadow. Where they are gone, the forest comes back. A calf has a large head and pale plates, as thin as leaves. The moss comes later. Do not stand between a calf and its mother.',
    dials: { size: [.35, 1.3], plates: [20, 220, 1], young: [0, 1] }, habit: '.act(graze({ range: 4, eat: [9, 16] }))',
    view: { palette: 'Spore Reach', far: 13.5, look: 1.7, guest: [4.6, 3.2], turn: 66, sun: [-40, 34] },
  },
  raincarrier: {
    title: 'Rain carrier', group: 'Giants', eats: ['water', 'grass', 'fiddlehead'], home: ['picker', 'grass', 'fiddlehead'],
    lives: 'Between the forest and the hills, always on the way.',
    text: 'Five legs, a bowl, and a garden in the bowl. The garden drinks the rain and pays with sugar, and the carrier brings it to the sun. What drips from the rim fills its prints, so that a row of small ponds shows where one has gone. The head hangs below, where the next step is decided. It has looked at each of us for a long time. It has never stepped on anyone.',
    dials: { size: [.5, 1.3], garden: [0, 2] }, habit: '.act(graze({ range: 7, speed: 0.8 }))',
    view: { palette: 'Opal Shallows', far: 22, look: 5.2, guest: [2.6, 5.8], turn: 30, sun: [-36, 32] },
  },
  garland: {
    title: 'Garland', group: 'Giants', eats: ['mist', 'whirl'], home: [],
    lives: 'In the mist above pastures and lakes.',
    text: 'Every float is an animal, and none of them could live alone. The first one only steers, the last ones only breed, and those between only eat. A light runs along the rope when they have agreed on something. Their combs take spores and whirls out of the air. For an hour after a garland has passed, one can see how far away the hills are.',
    dials: { floats: [3, 20, 1], gap: [1.2, 3], curtain: [1, 7], height: [5, 13] },
    view: { grows: ['floats', 'gap', 'height'], palette: 'Coral Sky', far: 24, look: 6.6, guest: [2.4, 4], sun: [22, 24], lens: 50 },
  },
  drowser: {
    title: 'Drowser', group: 'Giants', eats: ['water', 'stone'], home: ['grass', 'picker'],
    lives: 'Anywhere. Look at your map and count the round hills.',
    text: 'It drinks the rain and dissolves the stone under itself. Trees grow on it, and people have built on it. One knows it by the breath: the grass on it moves when there is no wind. If somebody stands between its hands for a while, it opens its eyes. Nothing has ever followed from that. When a drowser moves on, the hollow fills with water. The round ponds of this country are old beds.',
    dials: { size: [.4, 1.2], trees: [0, 20, 1] },
    view: { palette: 'Spore Reach', far: 23, look: 2.1, guest: [.6, 9.8, 180], sun: [-46, 34], push: -2 },
  },

  // ------------------------------------------------------------ small life
  picker: {
    title: 'Picker', group: 'Small life', eats: ['coneback', 'raincarrier'], home: [],
    lives: 'On the backs of giants.',
    text: 'Mostly a bill, with four wings behind it. It combs mites, seeds and dead moss out of the plates of a coneback, and the coneback holds still for it. It looks at a few free seats and takes the highest. No two of them ever share one. If all the pickers leave a herd at once, leave too.',
    dials: { size: [.5, 2] }, habit: '.act(sitOn(\'plate\', { rest: [3, 8] }))',
    view: { palette: 'Pollen Noon', far: 6.2, look: 1.5, guest: [2.7, 1.3], sun: [-40, 34], stand: made => part('stand').emit(kit.coneback({ size: .5, plates: 96 }), spot(-.3, -.3, 62)).emit(made, scatter(6, { radius: 2.4 })) },
  },
  lodger: {
    title: 'Lodger', group: 'Small life', eats: ['shelf', 'husk', 'nurselog'], home: [],
    lives: 'In the houses of others.',
    text: 'It was born without a shell and has never grown one. It moves into whatever is hollow: the house of a snail, the husk of a seed, a part of some machine. When it has outgrown the house it looks for a larger one, and the old one goes to a smaller lodger. If you come too near it pulls in its legs. Sit down and wait. It is more curious than afraid.',
    dials: { size: [.5, 2], home: ['shell', 'husk', 'part'] }, habit: '.act(graze({ range: 1.4, speed: 0.4 }), shy(\'traveler\', { within: 0.9 }))',
    view: { palette: 'Ultraviolet Dune', far: 3.6, look: .5, guest: [1.3, -.6], turn: 72, sun: [-40, 34] },
  },
  delver: {
    title: 'Delver', group: 'Small life', eats: ['mist', 'whirl'], home: [],
    lives: 'In soft ground, in groups, a step apart.',
    text: 'A long body that stays in the ground, and a crown of feathers that does not. It holds the crown across the wind and eats what gets caught. At a step it is gone, down to the last feather, and it comes up again slowly. The ground above a colony is loose and full of air. The first one up is always the same one. Move the pointer over them, take it away, and wait.',
    dials: { height: [.4, 2.4], within: [1, 6] },
    view: { grows: ['height'], palette: 'Vermilion Basin', far: 5.4, look: .6, guest: [2.9, -2.6], sun: [-30, 30], crowd: points([[0, 0, 10], [-1.1, .5, -30], [-.5, -1, 40], [-1.7, -.7, 0], [.3, 1.2, 20]]) },
  },
  sailer: {
    title: 'Sailer', group: 'Small life', eats: ['sun', 'water'], home: [],
    lives: 'On lakes and slow rivers.',
    text: 'It cannot swim. It lies on its raft and holds up a sail of skin, and the wind decides the rest. A whole fleet turns at the same moment, because there is only one wind. The skin is so thin that the evening shines through it. It is full of small green cells that live on light, and the sailer lives on them.',
    dials: { size: [.5, 2] }, habit: '.act(sail()).keep(afloat())',
    view: { palette: 'Coral Sky', far: 9.5, look: .8, guest: [-1.7, 1.5], sun: [12, 17], water: 0, land: mound({ at: [-1.8, 1.3], height: 1.35, radius: 1.5 }).minus(1), crowd: scatter(24, { radius: 7, apart: 1.3 }) },
  },
  whirl: {
    title: 'Whirl', group: 'Small life', eats: ['sun'], home: [],
    lives: 'In warm air above open ground.',
    text: 'A seed with one wing. It turns around itself, as a falling seed of that shape does, and it has learned to do so quickly enough to rise. A flock rides up on warm air and comes down where the ground is open. There it loses the wing and becomes grass. It is the only plant that we have had to chase.',
    dials: { size: [.5, 3] }, habit: '\n  .act(wander(2), match(\'whirl\', 1.5, 3), away(\'whirl\', 3, 0.8))\n  .act(roam([0, 1.7, 0], { radius: 2.4 }))',
    view: { palette: 'Pollen Noon', far: 5.2, look: 1.3, guest: [1.7, .4], sun: [24, 24], crowd: scatter(22, { radius: 2.2, apart: .4 }).move(0, 1.5, 0) },
  },
  ember: {
    title: 'Ember', group: 'Small life', eats: ['print'], home: [],
    lives: 'In moss, where large feet pass.',
    text: 'By day it is a closed cup that nobody notices. When the ground trembles it opens and glows, because large feet stir up midges, and midges fly to a light. It cannot tell a giant from one of us. It glows on for a while after the step, so that whoever walks through embers leaves a trail. The pointer makes the ground tremble as well.',
    dials: { size: [.5, 2.5], within: [1, 6], glow: [.5, 15] },
    view: { palette: 'Night Bloom', far: 6.4, look: .5, guest: [.5, .2], sun: [-30, 20], crowd: scatter(130, { radius: 5, apart: .34 }) },
  },

  // ------------------------------------------------------------ remains
  ribs: {
    title: 'Ribs', group: 'Remains', eats: [], home: ['picker', 'moss', 'curtain', 'camp'], from: 'A giant that nobody has seen alive',
    lives: 'Where it lay down.',
    text: 'The backbone stands on the ribs as a roof stands on pillars. In some of the gaps the skin has dried, thin as paper, and the evening comes through it in red and yellow. Moss has taken the upper side, and pickers sit on the spine out of habit. We camp here when it rains. None of us sleeps with the head towards the place where the heart was.',
    dials: { length: [8, 34, 1], height: [4, 11], pairs: [3, 14, 1], skin: [0, 1] },
    view: { grows: ['length'], palette: 'Vermilion Basin', far: 21, look: 3.4, guest: [.9, 8], turn: 22, sun: [-8, 24] },
  },
  husk: {
    title: 'Husk', group: 'Remains', eats: [], home: ['treefern', 'fiddlehead', 'moss'], from: 'An animal that nobody has seen',
    lives: 'In the open, always in the morning.',
    text: 'A cast skin. It is always split along the back, and always empty. The skin over the eyes stays clear: six small windows, two by two. It holds the rain, so ferns grow in it within a year, and lodgers eat it from the edges. Its owner must have been larger afterwards. We try not to think about that.',
    dials: { length: [7, 20, 1], wide: [.8, 2.6], open: [20, 200, 1] },
    view: { grows: ['length'], palette: 'Lantern Marsh', far: 17.5, look: 1.2, guest: [6.4, 4.6], turn: -8, side: 1, sun: [-30, 28] },
  },
  nest: {
    title: 'Nest', group: 'Remains', eats: ['grass'], home: [], from: 'The coneback', maker: 'coneback',
    lives: 'At the edge of the pasture, in the sun.',
    text: 'A heap of cut grass that rots and becomes warm. The coneback builds it, lays her eggs in the middle, and comes back in the evening to feel the heat and turn the heap over. The shards beside it are from somebody who was early. If your hands are cold you may hold them over it. Put the grass back afterwards.',
    dials: { eggs: [1, 9, 1], size: [.4, 1.5] },
    view: { palette: 'Moss Cathedral', far: 7.4, look: .5, guest: [-2.5, .8], sun: [-40, 34] },
  },
  print: {
    title: 'Print', group: 'Remains', eats: ['water'], home: ['seedling'], from: 'The rain carrier', maker: 'raincarrier',
    lives: 'In a row, as far apart as the step was long.',
    text: 'The print of a rain carrier is wide enough to lie in, and it fills with what drips from the bowl. For one summer it is a pond. Midges and tadpoles hatch in it, embers sit down around it, and seedlings stand at its rim. In autumn it is dry, and the way of the animal shows as a row of green circles.',
    dials: { size: [.4, 1.6], toes: [3, 9, 1] },
    view: { palette: 'Opal Shallows', far: 6, look: .1, rise: .55, guest: [-1.7, .5], sun: [-40, 36], crowd: points([[0, 0, 20], [2.9, -2.6, 60], [5.4, -5.6, 30]]) },
  },
  camp: {
    title: 'Camp', group: 'Remains', eats: ['nurselog'], home: [], from: 'Travelers',
    lives: 'Under ribs, beside water, never on a round hill.',
    text: 'A blanket on two poles, a pot, and a line with flags. The flags say who is here, how many, and whether there is soup. A fire is made from what lies on the ground, never from anything that stands. In the morning the stones go back to where they were, and after one rain nothing is left of us.',
    dials: { flags: [0, 16, 1] },
    view: { palette: 'Ash Hollow', far: 9.6, look: .9, guest: [-1.5, 2.4, 110], turn: -26, sun: [-60, 15] },
  },
  offering: {
    title: 'Offering', group: 'Remains', eats: [], home: [], from: 'Nobody has seen who',
    lives: 'At the feet of elders, in front of drowsers, and sometimes where there is nothing to see.',
    text: 'A flat stone, a cup with a light, and a ring of plaited grass. The oil in the cup is always fresh, and we have never met anyone who fills it. We leave something small as well. It would feel wrong to be the only ones who did not.',
    dials: { size: [.6, 2] },
    view: { palette: 'Lantern Marsh', far: 4.4, look: .6, guest: [-1.6, .3], sun: [-40, 20] },
  },

  // ------------------------------------------------------------ old machines
  pacer: {
    title: 'Pacer', group: 'Old machines', eats: [], home: ['curtain', 'fiddlehead', 'moss'], from: 'It measured the land, to judge by its steps, which were all equally long',
    lives: 'In the middle of a plain, in the middle of a step.',
    text: 'It stopped with one leg in the air. Nobody knows what it was waiting for. Everybody who passes puts a stone under the raised foot, so that it can rest one day. The pile is nearly high enough, and for some years now it has not grown. Nobody wants to be the one who finishes it.',
    dials: { stones: [2, 9, 1], size: [.5, 1.3] },
    view: { palette: 'Pollen Noon', far: 14.5, look: 2.9, guest: [1.3, 4.8], turn: -28, sun: [-50, 34] },
  },
  beacon: {
    title: 'Beacon', group: 'Old machines', eats: ['sun'], home: ['vine'], from: 'It showed the way to somebody who came from above',
    lives: 'On high ground, or on what was taken for high ground.',
    text: 'It shines for a moment every six seconds and is dark in between. The leaf of dark glass below the lamp still drinks the sun and asks for nothing. Vines have climbed the post, and none of them has ever covered the light. We have counted the seconds for a whole night. It was never late.',
    dials: { height: [1.5, 6], every: [2, 12] },
    view: { grows: ['height'], palette: 'Night Bloom', far: 8.4, look: 1.9, guest: [1.4, .9], turn: 20, sun: [-34, 22] },
  },
  dish: {
    title: 'Dish', group: 'Old machines', eats: ['water'], home: ['reed', 'lily', 'moss'], from: 'It listened to the sky',
    lives: 'Half in the ground.',
    text: 'Two of its three arms still hold their point above the bowl. Put your head there and you will hear the whole meadow: a lodger walking, grass being eaten, your friends talking about you. Rain has made a pond in the bowl. Reeds came, then lilies, then everything that drinks.',
    dials: { size: [.5, 1.3], reeds: [0, 80, 1] },
    view: { palette: 'Spore Reach', far: 16.5, look: 1.7, guest: [4.2, 6], turn: -8, sun: [-50, 34] },
  },
  hull: {
    title: 'Hull', group: 'Old machines', eats: [], home: ['curtain', 'moss', 'vine', 'picker'], from: 'It flew, or it swam. The arches would be right for either',
    lives: 'At the end of a long furrow that is a river now.',
    text: 'Iron arches, a keel, and some of the plates. From far away one cannot tell the arches from ribs, and the moss makes no difference between the two. A few planks of the floor are left. Whoever walks on them hears the whole hull answer, one arch after the other, down to the far end.',
    dials: { arches: [3, 12, 1], radius: [2.5, 6], plates: [0, 1] },
    view: { grows: ['arches', 'radius'], palette: 'Glass Tundra', far: 21, look: 2.9, guest: [.7, 11], turn: 24, sun: [-34, 34] },
  },
  mast: {
    title: 'Mast', group: 'Old machines', eats: [], home: ['vine', 'picker', 'moss'], from: 'It carried voices over the hills',
    lives: 'On ridges, in a row with others that have fallen.',
    text: 'It broke in a storm that nobody remembers, and three cables still hold what is left. A fourth has let go. The vines needed a long time to learn the cables. Now each of them sends out one shoot every year, in the direction of the next mast. Pickers have built a nest on the break. In a steady wind the cables hum, and the young ones grow up with that.',
    dials: { height: [7, 18, 1], vines: [0, 90, 1] },
    view: { grows: ['height'], palette: 'Pollen Noon', far: 23, look: 3.8, guest: [2.2, 6.6], turn: -12, sun: [-44, 32] },
  },
  capsule: {
    title: 'Capsule', group: 'Old machines', eats: [], home: ['moss', 'grass'], from: 'Somebody came down in it, slowly, on a cloth',
    lives: 'Where it landed.',
    text: 'The door stands open. There is room for one inside, somebody smaller than any of us. A fire that is not a fire still burns under the seat, and there are eggs on the seat. The cloth hangs in a tree that died of it. A row of steps leads away from the door. None come back.',
    dials: { size: [.6, 1.5], lean: [0, 34, 1] },
    view: { palette: 'Vermilion Basin', far: 13, look: 1.6, guest: [-2.6, 3.6], sun: [-40, 34], side: .8 },
  },
  pipes: {
    title: 'Pipes', group: 'Old machines', eats: [], home: ['ember', 'moss'], from: 'They led something from somewhere to somewhere else',
    lives: 'Across the land, in straight lines, without regard for it.',
    text: 'One of them is broken, and what drips out is only water now. Corals grow thickest near the break, far from any sea. We have followed the pipes in both directions. On one side they end in a lake. On the other side they go into a round hill, and we turned back.',
    dials: { length: [8, 20, 1], corals: [0, 50, 1] },
    view: { grows: ['length'], palette: 'Coral Sky', far: 12.5, look: .8, guest: [2.2, 2.8], turn: 8, sun: [-40, 34] },
  },
  // ------------------------------------------------------------ belongings
  hat: {
    title: 'Hat', group: 'Belongings', eats: [], home: [], from: 'Whoever is not wearing it now',
    lives: 'On heads, on pegs, and on the water, upside down.',
    text: 'A traveler has one hat, and it takes a winter to make it. The rings are straw, laid round and round from the middle outwards, and when the rim frays, a new ring is added. So a wide hat has seen more weather than a small one. It keeps off the sun, carries berries, and bails out boats. A hat on a peg is not lost. Leave it there.',
    dials: { size: [.6, 2.4] },
    view: { palette: 'Opal Shallows', far: 3.4, look: .3, guest: [-1, -.5], sun: [-30, 34] },
  },
  cup: {
    title: 'Cup', group: 'Belongings', eats: [], home: [], from: 'Somebody who was here a moment ago, if it steams',
    lives: 'Beside somebody, or where somebody was.',
    text: 'It is thrown on a wheel that is turned with one foot, and it is never quite round. The tea is made from step fungus and tastes of rain. When you come to a camp, count the cups. One more than there are people means that somebody is expected. One less means that you are supposed to share.',
    dials: { full: [true, false], size: [.6, 2] },
    view: { palette: 'Ash Hollow', far: 2.5, look: .42, guest: [-.95, -.5], sun: [-40, 24], stand: made => part('stand').emit(kit.bench({ seats: 1 })).emit(made, aloft([[.08, .41, .02, 40]])) },
  },
  bench: {
    title: 'Bench', group: 'Belongings', eats: [], home: [], from: 'Somebody with time',
    lives: 'Where the view is, or where the view was.',
    text: 'Two stones and a plank. Whoever finds a flat plank on the shore carries it up to the next good view and leaves it there. Nobody owns a bench. But all who rest on it look the same way for a while, and that is how one hears the news around here. The length tells you how many people the builder was thinking of.',
    dials: { seats: [1, 6, 1] },
    view: { grows: [], palette: 'Pollen Noon', far: 6.2, look: .5, guest: [-1.95, .3], sun: [-40, 30] },
  },
  pegs: {
    title: 'Pegs', group: 'Belongings', eats: [], home: [], from: 'All who live behind the next door',
    lives: 'Beside a door.',
    text: 'A board with one peg for everybody who lives in the house. A hat on it means: I am in. An empty peg means: I am out, and I am coming back. When somebody does not come back, the peg stays empty and nobody takes it off. We have seen a board with eleven pegs and one hat.',
    dials: { high: [.7, 2] },
    view: { grows: [], palette: 'Lantern Marsh', far: 5.4, look: .8, guest: [-1.75, .2], sun: [-36, 26] },
  },
  fireplace: {
    title: 'Fireplace', group: 'Belongings', eats: [], home: [], from: 'Everybody who has slept here',
    lives: 'Out of the wind, with a rock at its back.',
    text: 'Nine stones in a ring, each as heavy as one can carry with one hand. The ring stays when the fire is out, and the next ones who come use it again. Some rings are older than the path that leads past them. Put your hand on the ash. If it is warm, somebody is near. If it is cold, that means nothing.',
    dials: { lit: [true, false], size: [.6, 1.8] },
    view: { palette: 'Night Bloom', far: 5, look: .45, guest: [-1.4, .5], sun: [-30, 18] },
  },
  ropecoil: {
    title: 'Coil of rope', group: 'Belongings', eats: [], home: [], from: 'Two people, as it takes two to make one',
    lives: 'In boats, beside wells, and at the foot of everything steep.',
    text: 'Vines are soaked for a week and then twisted by two people who walk away from each other. When they can no longer hear each other, the rope is long enough. One turn of the coil is about two meters. If it lies in neat rings, somebody has put it down. If one end lies loose, somebody has taken a piece of it along, in a hurry.',
    dials: { turns: [1, 9, 1], size: [.5, 2] },
    view: { palette: 'Vermilion Basin', far: 3.4, look: .2, guest: [-1.05, -.35], sun: [-40, 34] },
  },
  ladder: {
    title: 'Ladder', group: 'Belongings', eats: [], home: [], from: 'Somebody who went up, or somebody who came down',
    lives: 'Against walls, and under holes in them.',
    text: 'A ladder says that somebody goes there often, and that it is too steep for a path. The rungs in the middle are worn thin by feet, and those at the top by hands. A ladder that has been pulled up says something else. So does one that stands there although nobody lives here any more.',
    dials: { high: [1.5, 8], lean: [4, 34, 1] },
    view: { grows: ['high'], palette: 'Spore Reach', far: 7.6, look: 1.5, guest: [1.5, 1.1], sun: [-40, 32], stand: (made, { high, lean }) => part('stand').emit(made).emit(part('wall').marks('stone').tint('stone').shade('ridge').shape(stone({ width: 3.2, height: high * 1.9, depth: 2, cuts: 15, block: 5, seed: 12 }).steps(4)), points([[-.2, -1.1 - high * Math.sin(lean * Math.PI / 180), 8]])) },
  },
  boat: {
    title: 'Boat', group: 'Belongings', eats: [], home: [], from: 'Somebody who has come over the water',
    lives: 'On sand, just above the highest line of weeds.',
    text: 'One can row it and two can carry it. The hull is one strip of bark that has been bent over hot stones, so it weighs less than whoever sits in it. Boats are drawn up with the bow towards the land. If the bow points to the water, somebody wanted to leave and has not, or is about to. Look for a second pair of footprints.',
    dials: { long: [2, 7] },
    view: { grows: ['long'], palette: 'Opal Shallows', far: 6.6, look: .5, guest: [-1.6, 1.1], turn: 58, sun: [-44, 34], water: 0, land: field(({ at }) => .42 - .16 * Math.max(0, at.x + .6 * at.z - .5)) },
  },
  waymark: {
    title: 'Waymark', group: 'Belongings', eats: [], home: ['moss'], from: 'People who wanted to be on good terms with giants',
    lives: 'Along roads that are too wide for us.',
    text: 'A stone with a ring around its neck and a bowl on its head. The bowl fills when it rains. It is as high as the mouths that are meant to drink from it, and nobody of our size has ever seen whether there is any water in it. They stand on both sides of the road by turns, two hundred steps apart. So whoever put them up knew how long those steps are.',
    dials: { high: [1.5, 8] },
    view: { grows: ['high'], palette: 'Coral Sky', far: 13.5, look: 2.7, guest: [1.5, 1.7], sun: [-30, 20] },
  },
  harp: {
    title: 'Harp', group: 'Belongings', eats: [], home: ['moss'], from: 'We have asked everybody',
    lives: 'With its feet in the sea.',
    text: 'A horn that has grown, and nineteen strings that somebody has tied to it. One of them has been cut off, and cleanly. The wind plays them from one end to the other, and so does whoever walks along the row. We do not know whether the horn has belonged to an animal or to a plant. On one side it is covered with moss. On the other side it is smooth, as if something very large had leaned against it while it was listening.',
    dials: { every: [6, 40, 1], step: [.1, 1], reach: [0, 1] },
    view: { palette: 'Opal Shallows', far: 34, look: 7.4, guest: [4.5, 3.4, 250], turn: 0, side: 0, sun: [-52, 30], water: 0, land: field(({ at }) => .3 - .09 * Math.max(0, Math.abs(at.z - .6) - 2.4) - .05 * Math.max(0, Math.abs(at.x) - 9)) },
  },
}

// The code of a specimen as the library has it: its options with their usual values, the function, and a last line that uses it.
const value = v => typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.join(', ')}]` : String(v)
const braces = set => { const list = Object.entries(set).map(([k, v]) => `${k}: ${value(v)}`); return list.length ? `{ ${list.join(', ')} }` : '' }
export const call = (name, set = {}) => `${name}(${braces(set)})`
// A few lines stand above it, if it uses them: small helpers of the file that it comes from (belongings.js).
const HELPS = {
  wooden: "const wooden = p => p.marks('bark').tint('wood').shade('stain')",
  stony: "const stony = p => p.marks('stone').tint('stone').shade('ridge')",
  there: "const there = (thing, when) => typeof when === 'function' ? thing.size(live(c => .001 + clamp(when(c)))) : thing",
  HORN: 'const HORN = curve([[8.6, -1.5, 0], [9.2, 5, 0], [7.2, 11.4, 0], [2, 15.2, 0], [-4.4, 14.6, 0], [-9, 10.4, 0], [-11, 5, 0]])',
  upper: 'const upper = k => HORN(.24 + .7 * k), lower = k => [6.4 - 12 * k, 0, 0]',
  windOf: 'const windOf = world => world.gusts ??= { began: world.now - 1e6, next: world.now + 3, round: 0 }',
  sung: `const sung = (tone, lasts) => voices.string({ long: 1, fast: 2 * tone, at: .45, bright: .3, lasts })
  .with(voices.airs({ tone, lasts, gust: ({ k }) => .34 * Math.sin(Math.PI * Math.min(1, 1.15 * k) ** .5) }), .6)`,
}
export const helps = Object.values(HELPS)
// The program of a specimen as its author has written it. Whoever packs the book joins many files, and changes the words of a function meanwhile: kit.moss() becomes moss(), and a word that two files have in common gets a number.
// Nobody could run that, so the packer keeps the words of the authors (written.js).
export const written = name => WRITTEN[name] ?? String(kit[name].source)
const above = name => { const text = written(name), uses = k => new RegExp(`\\b${k}\\b`).test(text), list = Object.keys(HELPS).filter(uses); if (/\bhat\(/.test(text)) list.push('hat'); return list.map(k => k === 'hat' ? 'const { hat } = kit' : HELPS[k]).join('\n') + (list.length ? '\n\n' : '') }
export const code = (name, set) => `${above(name)}const ${name} = asks('${name}', ${braces(kit[name].options)}, ${written(name)})\n\ndraw(${call(name, set)}${notes[name].habit ?? ''})`

// Whom does it feed? Everybody who names it as food.
export const feeds = name => Object.keys(notes).filter(k => notes[k].eats.includes(name))
// All links of the web, from the food to the one who eats it.
export const web = () => [...Object.entries(notes).map(([k, n]) => [k, n.eats]), ...Object.entries(plants)].flatMap(([to, list]) => list.map(from => ({ from, to })))

// Show a specimen beside the traveler. made is the part, as the reader's code has made it, and set holds the options.
export function show(name, made, set = {}) {
  const v = notes[name].view, options = kit[name].options ?? {}, [x, z, turn = 200] = v.guest
  // When a slider makes the specimen larger, the camera steps back.
  const k = Math.max(.5, ...(v.grows ?? ['size']).map(o => typeof options[o] === 'number' ? (set[o] ?? options[o]) / options[o] : 1))
  const far = v.far * k, side = v.side ?? 0, clear = at => Math.hypot(at.x, at.z) > far * .34 && !(at.z > 0 && at.z > far * .25 && Math.abs(at.x - at.z * .3) < far * .3)
  const land = v.land ?? hills({ size: 15, height: .5, seed: 3 }).minus(mound({ height: .25, radius: 6 }))
  let all = part('guide').emit(v.stand ? v.stand(made, { ...options, ...set }) : made, v.stand ? spot() : v.crowd ?? spot(0, v.push ?? 0, v.turn ?? 0))
    .emit(kit.traveler().turn(turn), spot(x * k, z * k))
    .emit(kit.grass({ length: .6 }).where(({ at }) => clear(at)), scatter(150, { radius: Math.max(9, far * .8), apart: .5 }))
  if (v.beams) all = all.emit(kit.beam({ strength: .5 }), points([[.6, 0], [-1.6, -1.4], [2.6, -2.6]]))
  const where = place(v.palette).ground(land).from(side + far * .28, v.look * k + far * (v.rise ?? .1) + .6, far * .95).look(side, v.look * k, 0)
    .lens(v.lens ?? 42).sun(...v.sun ?? [-40, 34]).extent(Math.max(8, far * .85)).motes(120).mist(Math.min(1, 12 / far))       // a large one is seen from far away, through less mist
  return { part: all, where: v.water === undefined ? where : where.water(v.water) }
}
// The names of habits that a line of the guide may use.
export const habits = { graze, stay, shy, sitOn, roam, sail, afloat, wander, away, match }
