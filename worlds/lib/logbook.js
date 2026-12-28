// The journal of the game view. Whoever sees a wonder, a plant or an animal for the first time gets a page about it, with a picture that was taken by itself at this moment.
// The words come from the field guide (notes.js), and for everything that has no page there, from here. Nothing is a duty, and nothing counts down: it only says how much there still is.
import { el, icon } from './lab.js'
import { notes } from './notes.js'
import { signs } from './signs.js'
import { finds as FINDS } from './finds.js'
import * as carrier from './lastcarrier.js'
import { pastPages } from './pastpage.js'
import { webPages } from './webpage.js'
import { GIFTS, drawingOf } from './gifts.js'
import { sheetOf } from './drawnmap.js'

// ---------------------------------------------------------------- what things are called

// Three kinds of pages: what grows, who lives here, and what somebody has left.
const GROUPS = { 'Old growth': 'grows', Giants: 'lives', 'Small life': 'lives', Remains: 'left', 'Old machines': 'left', Belongings: 'left' }
const grows = (title, text) => ({ title, text, group: 'grows' }), lives = (title, text) => ({ title, text, group: 'lives' }), left = (title, text) => ({ title, text, group: 'left' })
const MORE = {
  canopy: grows('Red canopy', 'Every branch divides three times and then stops counting. It is in bloom all year, and nobody has ever found a seed.'),
  grass: grows('Grass', 'It comes first, and it stays when all others have gone. For about an hour it remembers who has walked over it.'),
  tuft: grows('Beach grass', 'It holds the dune, and the dune holds it. Take one away and the other leaves with the next wind.'),
  moss: grows('Moss', 'It grows on the side from which the rain comes, except where it wants to be looked at.'),
  reed: grows('Reed', 'It cannot keep a secret. When something wades through it, all heads nod, one after the other, as far as it goes.'),
  lily: grows('Water lily', 'A leaf that lies on the water and pretends to be ground. Small ones believe it, and they are right.'),
  fiddlehead: grows('Fiddlehead', 'A fern that has not made up its mind yet. It unrolls on the first warm night, and one can hear it.'),
  fan: grows('Land fan', 'It grows in one plane, across the wind, and eats what gets caught. Its cousins live in the sea.'),
  trumpet: grows('Trumpet', 'It opens towards the place where the last loud noise came from. A field of them after a storm is a map of the thunder.'),
  pagoda: grows('Pagoda tree', 'One floor for every year, and the year of the flood is always missing.'),
  toadstool: grows('Toadstool', 'Where one stands there are others, in a ring that gets wider by a hand every year. Somebody once lost something in the middle.'),
  giantcap: grows('Giant cap', 'As large as a house, and it takes one wet week. The gills whistle when the wind comes from below.'),
  feathergrass: grows('Feather grass', 'Every gust can be seen twice: once when it comes, and once in the grass, a moment later, when it has already gone.'),
  seedflower: grows('Seed flower', 'Its seeds travel in the prints of large feet. Follow a row of them, and you know where somebody has gone.'),
  nightcup: grows('Night cup', 'It holds one drop, and everybody comes for that. When the drop is gone it closes, and nobody is angry with it.'),
  lampflower: grows('Lamp flower', 'It is brighter when it has had enough water, so whoever waters it can see that it was right to do so.'),
  cupflower: grows('Cup flower', 'It is exactly as deep as the tongue of one moth is long. Both of them have been working on this for a long time.'),
  berrybush: grows('Berry bush', 'The berries on the outside are for those who carry the seeds away. The ones inside are for the bush.'),
  glowthread: grows('Glow thread', 'It hangs down and waits. The drops on it are sticky, and the light in them is not meant for us.'),
  herb: grows('Slow herb', 'It becomes ripe from below to above, a leaf a week. One can tell from it how long nobody has been here.'),
  cushion: grows('Cushion', 'Moss that has decided to stay together. It is warm to the touch, and there is a small house of midges in it.'),
  cistern: grows('Cistern tree', 'A trunk full of water. In dry years, everybody knocks politely before they drill.'),
  fanneck: lives('Fanneck', 'Its ears open to a wheel when it is afraid, so that whoever frightens it is frightened as well. The lights on its side go out one by one as it gets hungry.'),
  gleaner: lives('Gleaner', 'It picks things up and brings them home. What it is looking for is not known, and it has never said that it has found it.'),
  wick: lives('Wick', 'A light on legs. When many of them live together, after a while they all blink at the same moment, and nobody has begun it.'),
  snuffer: lives('Snuffer', 'It cannot bear light and puts it out, gently, one flame at a time. Behind it one sees more stars.'),
  dart: lives('Dart', 'It flies as if it were late. They keep apart, they go the same way, and they stay together: that is all that they know, and it is enough for a cloud.'),
  guest: lives('Orchard Keeper', 'It moves in below every tree that somebody has planted, eats what falls down, and sleeps until something falls again. It has never planted anything itself.'),
  bird: lives('Swallow', 'It has never been seen to sit. There may be only one of them, and it is quick.'),
  moth: lives('Moth', 'It has a tongue as long as itself and is very careful with it.'),
  midge: lives('Midges', 'They stand in the air where it is warm. If you walk through them they let you, and then they stand there again.'),
  neighbor: lives('Neighbor', 'Somebody who lives here. They nod first and then go on with what they are doing. The lamp on the staff means: you may come closer.'),
  traveler: lives('Traveler', 'Somebody like you, on the way to somewhere else.'),
  tidewalker: lives('Tidewalker', 'It crosses the bay from pool to pool, on toes, and it is home before the water is.'),
  porter: lives('Porter', 'It carries whatever is put on it, and it goes the way it always goes. If you need something elsewhere, move your house.'),
  ferry: lives('Ferry', 'A house on legs that takes people over. It wakes when somebody stands at the shore for long enough.'),
  gourdmother: lives('Gourd mother', 'She goes on her round with all her children on her back. At every village one gets off.'),
  strider: lives('Strider', 'It needs one step for what takes us a morning. It has never been seen to turn around.'),
  ponderling: lives('Ponderling', 'It lies in warm water and breathes. Sometimes it sighs, and then all of us think that we have understood something.'),
  napper: lives('Napper', 'It is asleep. It was asleep when we came, and it will be asleep when you leave.'),
  stranger: lives('Stranger', 'It holds still while you look at it. Look away for a moment, and it stands somewhere else.'),
  medusa: lives('Medusa', 'It rises when the pools get warm, and in the evening it sinks again. The lights at its rim are not eyes.'),
  pod: lives('Pod', 'Its lids open when somebody comes near. It looks for exactly as long as is polite.'),
  lamptail: lives('Lamptail', 'It is shy, and it carries a lamp. It has not noticed that these two do not go together.'),
  glider: lives('Glider', 'It hangs in the wind over the ridge for hours and has nothing to do. We envy it.'),
  coiler: lives('Coiler', 'A long animal with scales. One usually sees the middle of it.'),
  monolith: left('Standing stone', 'The ice has put it there, or somebody who wanted it to look like that.'),
  boulder: left('Boulder', 'Older than everything that grows on it, and in no hurry.'),
  granary: left('Granary', 'A tower of small rooms, and in every room one seed. The gleaners have built it. It is never full.'),
  lantern: left('Lantern', 'Somebody has hung it there, and somebody else keeps it burning. They have never met.'),
  lamp: left('Lamp', 'It is lit when it gets dark. Whoever does it is quick, or there are many of them.'),
  oldlamp: left('Old lamp', 'It bends down to whoever stands below it. The light in it is no fire.'),
  needle: left('Needle', 'An old blade of stone. Its shadow tells the hour to whoever can read it, and everybody else that it is late.'),
  gourd: left('Gourd house', 'It is grown and not built. In the first year one sleeps outside and holds the door, so that it becomes the right size.'),
  shell: left('Shell house', 'The one who made it needed it no longer. The door came later.'),
  warmer: left('Warmer', 'A machine that heats water for somebody who sleeps. Someone brings the wood.'),
  vigil: left('Vigil', 'It stood there with closed eyes until somebody came. Do not wake all of them.'),
  cairn: left('Cairn', 'A stone from everybody who has passed. Yours goes on top.'),
  ringstone: left('Ring stone', 'One looks through it at the evening star, once a year. On all other days one looks through it at the hills.'),
  jar: left('Jar', 'As large as a room, with a lid. Something grows in it that remembers another summer.'),
}
const WILD = {
  reedbed: grows('Reed bed', 'All these stems are one plant. It walks a hand a year, and it has been on its way to the other shore for a long time.'),
  tubes: grows('Tube coral', 'It has stayed here when the sea went back, and now it lives on fog. At high tide it closes, out of habit.'),
  thicket: grows('Thicket', 'Nobody gets through, except for those who are smaller than a hand. They have streets in it.'),
  broadleaf: grows('Broad leaf', 'Rain collects in the middle and runs down the stem. So it waters itself, and in dry weeks its neighbors as well.'),
  cap: grows('Tall cap', 'It grows so fast that one can hear the skin crack in the evening. In the morning somebody lives in it.'),
  fernlet: grows('Small fern', 'It needs a crack, a drop and some shade. There is always a crack.'),
  bramble: grows('Bramble', 'It grows over everything that stands still. The thorns point inwards, too.'),
  oats: grows('Wild oats', 'The seeds are ripe when they rattle. Then everybody comes on the same day, and nobody has told them.'),
  creeproot: grows('Creeping root', 'It looks for water and takes the shortest way, across every path. It was here first.'),
  tussock: grows('Tussock', 'Old blades outside, young ones in the middle. It is much older than it looks.'),
  stilttree: grows('Stilt tree', 'It stands on its roots as on legs, because of the water. Between them, young fish learn to swim around corners.'),
  greattree: grows('Great tree', 'Six people cannot reach around it. Its lowest branch is higher than a house, and there the next forest begins.'),
  bottletree: grows('Balloon tree', 'It carries its water in the trunk. If you knock, you hear how much is left.'),
  climber: grows('Climber', 'It hangs over every edge to see what is below. Where it touches the ground it takes root, and climbs up again.'),
  blooms: grows('Small flowers', 'Every patch has one color, because all of them are sisters.'),
  umbrella: grows('Umbrella tree', 'It holds its crown over as much ground as it can. Below it the rain begins an hour later, and ends an hour later.'),
  spire: grows('Spire', 'It grows upwards, a hand every year, and never to the side. In the dark its tip gives a little light.'),
  puff: grows('Puff', 'Touch it and it sighs, and from then on it has a thousand children.'),
  watcher: lives('Watcher', 'It stands at the edge of the light and counts who goes by. It has never told anybody the number.'),
  marcher: lives('Marcher', 'Small ones in a row. Each of them follows the one in front of it, and the first one goes where it went yesterday.'),
  flock: lives('Slips', 'By day they fly in a ring of their own, deep in the gorge or around the crown of the shell. In the evening all of them come out and write one long line into the sky, as far as the midges.'),
  moorling: lives('Moorling', 'What looks like a tuft of grass is its back. Stand still for long enough, and the meadow gets up and goes on.'),
  stalker: lives('Stalker', 'There is one of them, and it needs the whole island. Mostly one sees only that the moorlings have raised their heads.'),
  sexton: lives('Sexton', 'They come when somebody has died, and nobody has told them. In the morning the place is clean.'),
  folk: lives('People of the wheel', 'Their houses go around, and only one of them is on the ground at a time. So nobody can go home when he wants to, and they have had time to invent songs.'),
  echo: lives('The one ahead', 'He walks where the wall takes him away. If you stop, he comes back a few steps and looks. He looks very much like you.'),
  scribe: lives('Scribe', 'Between two breaths it draws one spiral into the sand, and then the wind takes it away. It does not seem to mind, and begins again somewhere else.'),
  lanterns: lives('Lantern bearer', 'They come up at night, one behind the other, each with a light of its own. They look for mushrooms, and where they have been, new ones grow.'),
  cart: lives('Cart', 'Two wheels, two eyes, and a wire from each eye to a wheel. That is enough to love the light.'),
  rootgate: left('Root gate', 'Two trees that have leaned against each other for so long that nobody can say any more whose roots these are.'),
  shingle: left('Pebbles', 'The water has sorted them by size. None of them is from here.'),
  litter: left('Fallen leaves', 'What falls here is not lost. It goes down, and comes up again as something else.'),
  fallenbranch: left('Fallen branch', 'The storm has broken it off, and it has not noticed yet. On one side it still blooms.'),
  stump: left('Stump', 'Somebody has counted the rings and stopped at four hundred, because it got dark.'),
  crag: left('Crag', 'Here the rock shows its layers. Each of them was the ground once.'),
}
Object.assign(MORE, WILD)
// Other names for the same thing.
const LIKE = { giantcap: 'toadstool', tuft: 'grass', midge: 'dart', midges: 'midge', bird: 'glider', swallow: 'bird', glowthread: 'curtain', beam: 'elder', heap: 'pod', pads: 'lily', toadring: 'toadstool', mossrock: 'boulder', mosscushion: 'cushion', fernpalm: 'treefern', vine: 'climber', thorn: 'bramble', elders: 'elder', sleeper: 'ponderling', cups: 'cupflower', cap: 'toadstool', marcher: 'gleaner',
  // The crowds call themselves by other names than the journal does.
  slip: 'flock', grassback: 'moorling', lampbearer: 'lanterns', cupmoth: 'moth', eater: 'marcher', stranded: 'medusa' }
// Wonders that are too large or too soft for a shape of their own, drawn by hand.
const HAND = {
  // Those of the crowds, and what somebody can live on (foodweb.js).
  moorling: 'M8 31C8 27 10 24 12 22.5L7 11L15.4 21L13.4 5L19.4 20L21.4 2L24.4 20L30.4 5L29.4 20.5L37.4 10L33.2 22.5C36 24 37.6 26.5 38 29C41 31 43 35 44 39L46.5 42.5C46 44.5 42 44.5 41 42.5C40.5 38 38.5 35.5 35.6 34.5L35.4 46.5L33.4 46.5L32.8 35.4C30 36.2 27.4 36.5 25 36.5L24.7 46.5L22.7 46.5L22.2 36.5C19.6 36.4 17.4 36 15.4 35.6L14.9 46.5L12.9 46.5L12.4 34.6C9.6 33.6 8 32.6 8 31Z',
  stalker: 'M1 20C5 23.5 9 25 13 24C17.5 20.5 23 20 28 21.6C31.5 18.4 36 18.4 38.6 21L44.8 22.6L47.2 26L43 28.2L38.6 28.4L37 31.6L42 37L42.4 45.6L39.6 45.6L38.8 38.6L32 33.4L30.4 38.6L31.2 45.6L28.4 45.6L27.2 38L26.4 32.4C22 33.8 19 33.4 16.6 32L12.6 37.4L14.4 45.6L11.6 45.6L9.2 37L11.6 29.6L8.4 35.4L4.4 38.6L4.8 45.6L2.2 45.6L1.8 37.4L6.4 32L8.8 27.4C5.2 26.4 2.4 23.6 1 20Z',
  sexton: 'M24 12.4C30 12.4 34 19 34 28C34 37 30 43.4 24 43.4C18 43.4 14 37 14 28C14 19 18 12.4 24 12.4ZM23.3 15L23.3 41L24.7 41L24.7 15ZM24 3.6C27.6 3.6 30 6.4 29.8 10.6C26.4 9.4 21.6 9.4 18.2 10.6C18 6.4 20.4 3.6 24 3.6ZM34.6 20.6L41 14.4L42.4 15.8L35.6 23.2ZM35.6 27L45.6 26L45.8 28L35.6 29.4ZM34.8 34.4L42.6 40.4L41.4 42L33.6 37.4ZM13.4 20.6L7 14.4L5.6 15.8L12.4 23.2ZM12.4 27L2.4 26L2.2 28L12.4 29.4ZM13.2 34.4L5.4 40.4L6.6 42L14.4 37.4ZM20.4 4.4L15.6 .6L14.8 1.6L19 5.6ZM27.6 4.4L32.4 .6L33.2 1.6L29 5.6Z',
  flock: 'M0.5 7.3Q4.9 5.6 9.0 8.8Q11.5 4.3 16.2 4.1Q12.7 7.3 9.8 12.9Q4.9 8.9 0.5 7.3ZM15.7 9.8Q20.7 8.7 24.5 12.8Q27.9 8.4 32.9 9.0Q28.7 11.8 24.7 17.3Q20.2 12.2 15.7 9.8ZM31.5 15.7Q36.2 15.5 39.0 19.8Q42.8 16.3 47.3 17.6Q43.1 19.5 38.5 24.0Q35.1 18.6 31.5 15.7ZM5.8 23.2Q9.6 21.9 13.0 24.9Q15.3 21.1 19.3 21.2Q16.2 23.7 13.5 28.4Q9.5 24.7 5.8 23.2ZM21.0 26.1Q25.2 25.6 28.0 29.4Q31.2 25.9 35.3 26.8Q31.6 28.8 27.8 33.1Q24.4 28.5 21.0 26.1ZM36.5 32.1Q39.8 32.2 41.5 35.4Q44.4 33.1 47.5 34.3Q44.4 35.4 40.9 38.2Q38.9 34.3 36.5 32.1ZM11.6 36.2Q14.7 35.7 17.0 38.4Q19.3 35.7 22.4 36.2Q19.7 37.9 17.0 41.2Q14.3 37.9 11.6 36.2ZM26.1 41.1Q28.8 40.9 30.5 43.4Q32.7 41.3 35.3 42.0Q32.8 43.2 30.3 45.8Q28.3 42.7 26.1 41.1Z',
  lastcarrier: 'M21.7 3.4L13 5.4L11 6.1L10.1 7L10.1 9.7L11 10.6L14.3 11.4L18.7 11.7L18.6 13.7L18.9 15L17.9 18.3L18.6 20.3L18.3 21L17 21.8L9.7 24.6L9 24.4L8.1 23L6.3 21.4L5 21.4L4.3 22L3.4 23.7L1.9 29L1.9 41L1.3 43L1.5 43.7L2.3 44.1L3.2 43.7L3.4 43L3.4 39.7L4.1 37.7L4.1 31L4.6 29.7L4.9 27L5.7 25.3L6.3 25.5L7.1 27L7.4 30.3L8.7 33.7L12.2 38.3L14.3 39.9L17 41.3L19 41.4L21 42.1L23 41.4L25 41.5L29.7 43.9L32.3 44.7L37.7 44.7L38.7 44.3L39 43.7L37.7 42.7L35 42.6L32.3 41.8L29.7 40.5L29.1 39.7L33.3 34.3L35.3 30.3L37.5 22.3L39 19L39.7 18.7L40.4 19L41.1 20.3L42.6 25.7L42.6 29L43.3 31L43.3 36.3L43.9 38.3L43.9 43L44.3 43.8L45 44.1L45.8 43.7L46.1 37L45.4 35L45.4 29L44.7 27L44.7 23.7L43.9 20.3L43.3 18.3L41.4 16.3L40.3 15.9L38.3 15.9L37 16.6L34.4 21.7L33.7 21.9L27.7 20.6L21.7 20.4L21.4 19.7L21.7 16.2L23.7 14.9L26.3 14.6L30 13L30.6 12.3L30.6 11.7L27.9 9.7L31 7.9L31.9 7L31.9 6.3L31.4 5.7L28.3 4.1L25.7 3.3Z',
  folk: 'M11.7 2.7L10.1 4.3L10.6 7L9.8 9L8.3 10.6L5.9 12.3L4.1 15L3.9 17L4.3 18L5 18.6L7.7 19L9.6 21.7L8.3 23.8L3.3 29L1.4 31.7L.7 34.3L1.7 35.3L3.4 35.7L3.4 36.3L1.4 42.3L2.3 43.3L4.3 43.9L7.7 44.3L8.3 45.2L9 45.4L11.7 44.1L13.7 44.1L15.7 45.4L17 45.2L17.7 44.3L21 43.9L23 43.3L23.9 42.3L21.3 34.3L20.2 32.3L18.7 27L19 26.2L22.7 22.3L24.6 19.7L25.3 18.3L26.7 12.3L26.6 11.7L25.7 10.7L25 10.6L24 11L23.4 11.7L22.5 16.3L21.7 17.1L21.3 15L19.7 12.6L17 10.6L15.5 9L14.7 7L15.3 4.3L13.7 2.7ZM17.6 19L18.3 18.7L21 18.8L20.5 20.3L19 21.9L17.7 23.1L17 23.1L15.7 21.7ZM37 22.7L34.3 24.5L30.3 25.4L28.7 27L28.8 27.7L29.7 28.1L33 28.2L35 29L35.3 29.7L35.1 31L32.3 34L30.1 37.7L30.1 38.3L31.4 39.7L30.6 43L30.7 43.7L31.7 44.6L34.3 44.9L35.7 45.7L37.7 44.7L39 45L39.5 45.7L40.3 45.9L41.7 44.9L43.7 44.6L45.2 43.7L45.3 43L44.2 39.7L45.4 39L45.7 38.3L45.3 36.3L41 31.8L40.2 30.3L40.2 29.7L42.3 28.2L46.3 27.9L47.1 27L46.3 26.1L45 25.4L43 25.1L39 22.7Z',
  echo: 'M34.3 .7L33 2L32.6 3L32.9 17.7L32.5 18.3L31.7 18.5L29 17.1L23.7 12.9L18.5 17.7L11.5 21.7L11.5 22.3L12.3 22.7L20.3 22.7L21 23L21.4 23.7L21.4 24.3L20.1 26.3L19.7 27.7L16.3 28.1L15.4 29L15.4 31.7L17.7 33.7L17.9 34.3L17.4 36.3L16.7 38.3L16.5 41L15.3 44.3L15.4 45.7L16.3 46.6L19.7 47.4L28.3 47.4L30.3 46.7L32.3 47.3L33.2 47L33.4 39.7L33.1 37.7L33.1 23L34.3 21.5L35.7 21.2L35.8 20.3L33.7 19L33.2 18.3L33.1 6.3L33.5 5.7L36 5L36.7 3.7L36.3 2L35 .7ZM29.4 22.3L31.7 22.1L32.4 22.3L32.9 23L32.9 37.7L31.7 39.2L31.3 38.3L29.5 33L27.9 26.3L26.6 24.3L27 23Z',
  scribe: 'M24.3 5.6L23.4 6.3L21.7 10.5L21 11.1L19 11.4L18.3 12.3L19.1 13.7L18.5 17L17.7 17.8L16.3 18.1L15.6 19L16.6 21L16.6 22.3L15.8 25L12.8 27L12.7 27.7L13.9 29.7L13.8 32.3L13 33.7L5 37.1L1.7 38.1L1.1 39L1.7 39.3L5 39.4L13 36.7L14.4 37L15 38.9L16.3 37L17 36.7L24.3 36.7L25 37L25.3 37.7L25.7 40.5L26.9 37L27.5 36.3L31 36.1L32.3 35.5L35.7 35.2L36.5 36.3L36.7 39L37.6 40.3L37.7 41.9L38.3 34.3L39.7 34.1L41 34.7L43 34.8L43.4 34.3L43.5 32.3L44.6 30.3L46.6 24.3L46.7 21.7L46.4 20.3L47.3 19L47.3 17.7L46.3 16.7L45.7 16.7L42.7 19L42.8 20.3L43.7 21L43.8 21.7L43.3 23L43.3 26.3L42.5 27.7L41.7 27.7L40.9 25.7L40.9 25L41.7 23.5L41 22.7L38.3 22.3L36.2 19L36.1 17.7L36.4 16.3L36 15.7L33 15L32.2 13.7L31.7 11.7L31.8 10.3L31 9.9L28.3 9.8L27.5 9L26.5 7Z',
  leaves: 'M24 2C37 11 41 26 25.4 39.6L25.2 46.6L22.8 46.6L22.6 39.6C7 26 11 11 24 2ZM23.3 12L23.1 36.6L24.9 36.6L24.7 12ZM25.6 27.6L31.6 21.6L30.6 20.4L25.6 25.2ZM22.4 27.6L16.4 21.6L17.4 20.4L22.4 25.2ZM25.6 19.6L29.8 15.2L28.8 14L25.6 17.2ZM22.4 19.6L18.2 15.2L19.2 14L22.4 17.2Z',
  wrack: 'M2 43C8 38.6 12 43.6 18 41C16.6 34 10.4 30.6 13.6 21.4C14.4 27 21 29.6 21.4 40.4C22 28 17.6 20 24.6 3C25.6 15 32 22.6 27.4 40.2C30.6 33 29.6 27.6 36.6 18.6C36.4 27.6 39.4 31.6 33.6 41.4C38 43 42 38.8 46 42.4L46 46.4L2 46.4Z',
  dust: 'M4.4 7.0a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM16.6 13.0a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0ZM28.4 8.0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0ZM33.8 17.0a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM21.8 22.0a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0 -10.4 0ZM10.0 25.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0ZM17.8 33.0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM32.2 30.0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0ZM25.2 38.0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM40.0 38.0a2.0 2.0 0 1 0 4.0 0a2.0 2.0 0 1 0 -4.0 0ZM15.2 43.0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0ZM34.2 45.0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0ZM5.3 36.0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0Z',
  nectar: 'M24 3C30 15.6 38 22.6 38 31.6A14 14 0 0 1 10 31.6C10 22.6 18 15.6 24 3ZM15.6 31.4A8.6 8.6 0 0 0 24 40L24 36.8A5.4 5.4 0 0 1 18.8 31.4Z',
  dead: 'M3 24C5 18.6 9.4 16 14 16L16 23L33 23.2L41 16L46 14.6L42.6 24L46 33.4L41 32L33 24.8L16 25L14 32C9.4 32 5 29.4 3 24ZM8.6 21.4a1.7 1.7 0 1 0 .1 0ZM18.4 14.4L20.4 14L22 22L20 22ZM18.4 33.6L20.4 34L22 26L20 26ZM23.4 16L25.2 15.6L26.6 22.2L24.8 22.2ZM23.4 32L25.2 32.4L26.6 25.8L24.8 25.8ZM28.2 17.6L29.8 17.2L31 22.4L29.4 22.4ZM28.2 30.4L29.8 30.8L31 25.6L29.4 25.6Z',
  lanterns: 'M40.3 .8L39.7 2.3L38.8 3L37.9 5L38.1 7L39.3 9L39.3 12.3L38.6 14.3L38.3 17.1L37 15.8L34.3 12.2L28.3 8.1L27 7.4L25 7.3L21 6.1L16.3 7.3L14.3 7.4L6.8 12.3L3.4 17L2.1 19.7L1.5 23L5.7 24.1L14.3 24.1L15.4 24.3L15.1 26.3L12.1 35L9.4 43L9.3 44.3L9.7 45.2L13.7 45.4L14.3 45.6L15.3 47L16.3 47.4L19 47.3L21.7 46.2L22.3 46.2L23.7 47.3L26.3 47.4L27 47.2L28.3 45.5L31.7 45.4L32.5 45L32.6 42.3L31.3 38.3L30.2 36.3L29.5 34.3L29.6 33.7L31 32.9L35 31.8L37.3 28.3L38.2 26.3L39.3 25L40.1 22.3L39.5 20.3L40.1 19L40.1 14.3L40.7 12.3L40.8 10.3L41 9.9L43 9.9L44.7 9L45.9 7.7L46.7 5.7L45.9 3.7L44.7 2.3L41.7 .7ZM36.8 23.7L37.7 23.6L37.8 24.3L34.4 30.3L33 31.2L31 31.3L29.7 31.8L29 31.7L28.6 31L27.5 29L27.3 27.7L27.2 27L27.8 26.3L27.9 25.7L26.9 24.3L28.3 24.1L35.7 24.1Z',
  trail: 'M10 6Q18 2 20 12Q20 20 16 22Q10 20 9 14ZM12 25Q18 24 18 29Q16 33 12 32Q10 29 12 25ZM26 20Q34 16 36 26Q36 34 32 36Q26 34 25 28ZM28 39Q34 38 34 43Q32 47 28 46Q26 43 28 39Z',
  down: 'M4 12C4 6 13 3 24 3S44 6 44 12V17H35V23H28V29H21V36H14V45H4Z',
  whorl: 'M24 2L27 8L32 10L30 15L36 18L34 23L40 27L38 33L45 38L44 46H4L3 38L10 33L8 27L14 23L12 18L18 15L16 10L21 8Z', mouth: 'M3 46V26C3 12 12 3 24 3S45 12 45 26V46H35V29C35 21 31 15 24 15S13 21 13 29V46Z',
  falls: 'M7 5H41V12H37V39L34 45L31 39V12H27V37L24 43L21 37V12H17V39L14 45L11 39V12H7Z', pond: 'M5 36C5 31 13 29 24 29S43 31 43 36S35 43 24 43S5 41 5 36ZM15 7C19 11 12 15 16 20C17 22 15 24 14 25L12 24C14 20 8 16 11 11ZM25 4C29 8 22 13 26 19C27 21 25 23 24 24L22 23C24 19 18 14 21 8ZM35 7C39 11 32 15 36 20C37 22 35 24 34 25L32 24C34 20 28 16 31 11Z',
  crane: 'M13 46V15L5 19V14L13 9V3H19V8L45 14V18H41V27H44V32H36V27H38V17L19 13V46Z', coiler: 'M2 41C2 31 7 24 14 24S25 31 25 41H19C19 33 17 30 14 30S8 33 8 41ZM25 41C26 26 29 14 36 14C42 14 46 18 46 23C46 27 42 29 39 26L37 23C35 20 33 24 31 30C30 34 30 37 30 41Z',
}
// The page of a thing: its title, its words, to which of the three kinds it belongs, and its black shape. null: nobody has written about it.
export function pageOf(name) { const n = notes[name]; if (n) return { title: n.title, text: n.text.match(/^[^.]*\.(?: [^.]*\.){0,1}/)[0], all: n.text, lives: n.lives, group: GROUPS[n.group], sign: signs[name] }; const m = MORE[name]; return m ? { ...m, all: m.text, sign: signOf(name) } : LIKE[name] && LIKE[name] !== name ? pageOf(LIKE[name]) : null }
const hasPage = name => !!(notes[name] || MORE[name] || LIKE[name])
export const signOf = key => HAND[key] ?? signs[key] ?? (LIKE[key] ? signOf(LIKE[key]) : null)
// The black shape of a wonder: its own, or that of the thing it is made of, or simply a stone.
// Is this chapter in the book already? A link that leads nowhere is not shown.
export const inBook = n => !!n && !!document.getElementById(`chapter-${n}`)
export const markOf = w => signOf(w.key) ?? signOf(w.name) ?? signs.monolith
// A black shape as a drawing. In its own box it stands on the lower edge, as things stand on the ground. fit: it fills the drawing instead, so that low and small things can be seen as well.
export const boxOf = path => { const n = path.match(/-?\d*\.?\d+/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2), [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)], s = Math.max(b - a, d - c, 6) * 1.04; return [(a + b - s) / 2, (c + d - s) / 2, s, s].map(v => v.toFixed(1)).join(' ') }
export function shapeOf(path, attrs = {}, fit = false) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', fit && path ? boxOf(path) : '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); for (const k in attrs) s.setAttribute(k, attrs[k]); s.innerHTML = path ? `<path fill-rule="evenodd" d="${path}"/>` : ''; return s }
// How the wonders of this world are called, and the large pieces that it is built of.
export const titles = new Map(), BUILT = {
  shell: { title: 'The Whorl', text: 'The shell of somebody who was larger than a mountain. He has moved out, and many others have moved in.' },
  spans: { title: 'Boards and bridges', text: 'Somebody has put these down, one after the other, wherever the ground did not want to carry anybody.' },
  chamber: { title: 'The room below the roots', text: 'It was not built. It is what remained.' },
  rootroof: { title: 'The roof of roots', text: 'Roots that hold each other. Nobody knows which of them could be left out, and nobody tries.' },
  waters: { title: 'Running water', text: 'It comes from the top of the shell and wants to get to the sea. Every year it finds another way.' },
}
// The thing to which a copy belongs: a leaf to its tree, a wheel to its cart. The innermost one that has a page. But whatever a landmark is built of belongs to the landmark, except for those who live in it.
export function thingOf(node) {
  if (node?.grown) return { node, name: hasPage(node.name) ? node.name : node.kind }          // what has grown: by its layer, if that has a page, and otherwise by its kind
  let inner = null; for (let a = node; a?.up; a = a.up) { if (a.alias === 'landmark') return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: 'landmark', title: a.part.title ?? a.name }; if (titles.has(a.name)) return inner && pageOf(inner.name).group === 'lives' ? inner : { node: a, name: a.name, title: titles.get(a.name) }; if (a.name in BUILT && !a.up.up) return inner && inner.node !== a ? inner : { node: a, name: a.name, title: BUILT[a.name].title }; if (!inner && !(a.name in BUILT && !a.up.up)) for (const n of [a.name, a.alias]) if (notes[n] || MORE[n]) { inner = { node: a, name: n }; break } }
  if (inner) return inner; let a = node; while (a?.up?.up) a = a.up; return a?.up ? { node: a, name: a.alias } : null
}

// The first sentence of what somebody has written about a place. Regions and landmarks of one's own may have none.
export const opening = says => says?.match(/^[^.]*\./)?.[0] ?? says ?? ''
// What one can find beside the ways: the small places, and the oldest of the rain carriers, which lies in the fen (lastcarrier.js).
export const offPage = key => FINDS[key] ?? (carrier.LAST?.key === key ? carrier.LAST : null)

// ---------------------------------------------------------------- the journal

const KEY = 'explore-journal', two = v => String(Math.floor(v)).padStart(2, '0')
export const clockOf = hour => `${two((hour + 24) % 24)}:${two(60 * (hour % 1))}`
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }

export class Logbook {
  // tell: what the walk has to do when the reader asks for something: go(at), close(), leave(chapter).
  constructor({ go = () => {}, close = () => {}, chapter = () => {}, map = null } = {}) {
    Object.assign(this, { go, close, chapter, map, own: [], met: new Map(), ...{ wonders: {}, things: {}, finds: {}, secrets: {}, gifts: {}, past: {}, eaten: {} }, ...read() })
    const tab = (key, name) => el('button', { type: 'button', role: 'tab', id: `x-tab-${key}`, 'aria-controls': 'x-pages', onclick: () => this.turn(key) }, name)
    this.tabs = { wonders: tab('wonders', 'Wonders'), grows: tab('grows', 'What grows'), lives: tab('lives', 'Who lives here'), left: tab('left', 'What was left'), eaten: tab('eaten', 'Who eats whom'), off: tab('off', 'Off the way'), past: tab('past', 'What happened'), own: tab('own', 'Your pictures'), places: tab('places', 'Places') }
    this.pages = el('div', { class: 'x-pages', id: 'x-pages', role: 'tabpanel', tabindex: '0' })
    this.el = el('section', { class: 'x-journal', role: 'dialog', 'aria-label': 'Journal', hidden: '' }, el('header', {}, el('h2', {}, 'Journal'), this.count = el('p', {}), el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Close the journal', onclick: () => this.close() }, icon('M4 4l10 10M14 4L4 14'))), el('div', { class: 'x-tabs', role: 'tablist', 'aria-label': 'Parts of the journal' }, ...Object.values(this.tabs)), this.pages)
    this.at = 'wonders'; for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) this.el.addEventListener(n, e => e.stopPropagation(), { passive: true })          // once, and not in every walk: a listener would hold on to the walk
  }
  // A new world. What was found before stays, because a fern is a fern in every world.
  begin(world) { if (this.world !== world) { this.met = new Map(); this.listed = this.sought = null } this.world = world; titles.clear(); for (const w of world.wonders) titles.set(w.key, w.title) }
  // The walk is over. Only what was found stays, and nothing of the world or of the walk.
  leave() { Object.assign(this, { go() {}, close() {}, chapter() {}, lead: null, sought: null, map: null, world: null, been: null, listed: null, forgot: null }); this.pages.replaceChildren() }
  store() { try { localStorage.setItem(KEY, JSON.stringify({ wonders: this.wonders, things: this.things, finds: this.finds, secrets: this.secrets, gifts: this.gifts, past: this.told, eaten: this.eaten })); return true } catch { return false } }
  // What somebody has seen of the history of an island, as a set of numbers. place: the code of this island. The last six islands are remembered.
  traces(place) { const all = this.sets ??= new Map(Object.entries(this.past)); this.here = place; const set = all.get(place) instanceof Set ? all.get(place) : new Set(all.get(place) ?? []); all.delete(place); all.set(place, set); return set }
  get told() { return this.sets ? Object.fromEntries([...this.sets].map(([k, v]) => [k, [...v]]).filter(([, v]) => v.length).slice(-6)) : this.past }
  // The memory of a browser is small. If it is full, the oldest pictures go first, and the words stay.
  keep() { if (this.store()) return; for (const list of [this.things, this.wonders, this.finds, this.secrets]) for (const k in list) { if (!list[k].picture) continue; const { picture } = list[k]; delete list[k].picture; const fits = this.store(); (this.lent ??= {})[k] = picture; if (fits) return } }
  has(kind, key) { return kind === 'things' ? this.saw(key) : key in this[kind] }
  saw(name) { const t = pageOf(name)?.title; return Object.keys(this.things).some(n => n === name || pageOf(n)?.title === t) }
  add(kind, key, { region = null, hour = 12, at = null, picture = null } = {}) { this[kind][key] = { region, hour, at: at?.map(v => Math.round(v)), picture, when: Date.now() }; this.keep(); this.again() }
  // A better picture of something that is in the journal already.
  face_(kind, key, picture) { const e = this[kind][key]; if (!e || !picture) return; e.picture = picture; this.keep(); this.again() }
  picture(url, about) { this.own.unshift({ url, ...about }); if (!this.el.hidden && this.at === 'own') this.turn('own') }
  drop(url) { this.own = this.own.filter(p => p.url !== url); if (!this.el.hidden && this.at === 'own') this.turn('own') }
  forget() { this.wonders = {}; this.things = {}; this.finds = {}; this.secrets = {}; this.gifts = {}; this.past = {}; this.eaten = {}; for (const set of this.sets?.values() ?? []) if (set instanceof Set) set.clear(); this.lent = {}; this.forgot?.(); this.been?.forget(); this.store(); this.turn(this.at) }

  // Somebody lives near here. Only those who have come near count as inhabitants, whether the reader has seen them or not: nobody shall look for an animal that is not there.
  meets(name) { if (this.met.has(name)) return; this.met.set(name, this.world?.region(...(this.world.now?.at ?? [0, 0])) ?? null); this.listed = null }
  // What is there to be found in this world, by kind, and in which region? What grows is taken from the world as it has grown.
  get all() {
    const { world } = this; if (this.listed?.world === world) return this.listed; const regions = world?.regions ?? [], in_ = new Map(), put = (n, key) => { const page = !world.wonders.some(w => w.key === n) && pageOf(n); if (page) (in_.get(page.title) ?? in_.set(page.title, { name: n, group: page.group, in: new Set() }).get(page.title)).in.add(key) }
    if (world?.grown) for (const l of world.grown.layers) put(thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }).name, l.of); if (!world?.grown) for (const r of regions) for (const n of r.grows) put(n, r.key); for (const [n, key] of this.met) put(n, key)
    const of = group => [...in_.values()].filter(q => q.group === group).map(q => q.name); return this.listed = { world, wonders: world?.wonders ?? [], grows: of('grows'), lives: of('lives'), left: of('left'), where: n => in_.get(pageOf(n)?.title)?.in ?? new Set() }
  }
  show(on) { this.el.hidden = !on; if (on) { this.turn(this.at); this.aim(); this.pages.focus({ preventScroll: true }) } }
  // On a phone, the row of tabs is longer than the screen.
  aim() { this.tabs[this.at].scrollIntoView?.({ block: 'nearest', inline: 'center' }) }
  // The page that lies open is written anew, because something has just been seen. Whoever reads in it stays where he was.
  again() { if (this.el.hidden) return; const { pages } = this, top = pages.scrollTop, held = pages.contains(document.activeElement); this.turn(this.at); pages.scrollTop = top; if (held && !pages.contains(document.activeElement)) pages.focus({ preventScroll: true }) }
  turn(key) {
    const other = key !== this.at; this.at = key; if (other) this.aim(); for (const k in this.tabs) this.tabs[k].setAttribute('aria-selected', String(k === key)); const { all } = this, found = Object.keys(this.wonders).filter(k => all.wonders.some(w => w.key === k)).length, kinds = [...all.grows, ...all.lives, ...all.left], things = kinds.filter(n => this.saw(n)).length
this.count.textContent = found + things ? `${found} of ${all.wonders.length} wonders, ${things} of ${kinds.length} kinds.` : 'Still empty. A page is written whenever you see something for the first time.'
    this.pages.className = `x-pages x-${key}`; this.pages.replaceChildren(...key === 'wonders' ? this.wonderPages(all.wonders) : key === 'own' ? this.ownPages() : key === 'off' ? this.offPages() : key === 'past' ? this.world ? pastPages(this.world, this.traces(this.place ?? this.here)) : [] : key === 'eaten' ? this.world ? webPages(this) : [] : key === 'places' ? this.placePages() : this.thingPages(key, all[key])); this.pages.scrollTop = 0
  }
  face(entry, sign, title) { const src = entry?.picture ?? this.lent?.[title]; return el('div', { class: 'x-face' }, src ? el('img', { src, alt: '' }) : shapeOf(sign, {}, true)) }
  where({ region, hour, at: seen }) { const r = this.world?.regions.find(q => q.key === region), at = seen && (this.world ? sheetOf(this.world).lies(seen) : seen); return [r?.title ?? null, clockOf(hour), at ? `${Math.round(Math.abs(at[0]))}\u00a0m\u00a0${at[0] < 0 ? 'west' : 'east'}, ${Math.round(Math.abs(at[1]))}\u00a0m\u00a0${at[1] < 0 ? 'north' : 'south'}` : null].filter(Boolean).join(' · ') }
  wonderPages(list) {
    const known = list.filter(w => this.wonders[w.key]), rest = list.filter(w => !this.wonders[w.key])
    return [...known.map(w => el('article', { class: 'x-leaf' }, this.face(this.wonders[w.key], markOf(w), w.key), el('div', {}, el('h3', {}, w.title), el('p', {}, w.says), el('p', { class: 'x-where' }, this.where(this.wonders[w.key])), el('p', { class: 'x-acts' }, el('button', { type: 'button', class: 'x-link', onclick: () => this.go(w) }, 'Go back there'), inBook(w.chapter) ? el('a', { href: `#chapter-${w.chapter}`, onclick: e => { e.preventDefault(); this.chapter(w.chapter) } }, `Chapter ${w.chapter} explains it`) : '')))),
      ...rest.length ? [el('div', { class: 'x-rest' }, el('p', {}, known.length ? 'Not seen yet' : 'What there is to be seen'), el('ul', {}, ...rest.map(w => el('li', {}, shapeOf(markOf(w), {}, true), el('span', {}, this.world.regions.find(r => r.key === w.region)?.title ?? '')))))] : [el('p', { class: 'x-rest' }, 'You have seen all of them. Some change with the hour.')]]
  }
  thingPages(group, names) {
    const found = Object.keys(this.things).filter(n => pageOf(n)?.group === group), rest = names.filter(n => !this.saw(n))
    return [...found.map(n => { const q = pageOf(n); return el('article', { class: 'x-leaf x-small' }, this.face(this.things[n], q.sign, n), el('div', {}, el('h3', {}, q.title), el('p', {}, q.text), el('p', { class: 'x-where' }, this.where(this.things[n])))) }), ...rest.length ? [el('div', { class: 'x-rest' }, el('p', {}, found.length ? 'Not seen yet' : 'What there is to be seen'), el('ul', {}, ...rest.map(n => el('li', {}, shapeOf(pageOf(n).sign, {}, true), el('span', {}, this.world?.regions.find(r => this.all.where(n).has(r.key))?.title ?? '')))))] : []]
  }
  // What lies beside the ways. How much of it there still is, the journal says only to those who ask.
  offPages() {
    const { world, been } = this, places = Object.keys(this.finds).filter(offPage), ways = been?.found ?? [], secrets = Object.keys(this.secrets), long = w => Math.round(w.points.reduce((s, p, i) => i ? s + Math.hypot(p[0] - w.points[i - 1][0], p[2] - w.points[i - 1][2]) : 0, 0)), where = k => world?.regions.find(r => r.key === k)?.title, much = el('p', { role: 'status' })
    const things = Object.keys(GIFTS).filter(k => this.gifts[k]); return [things.length ? el('ul', { class: 'x-shelf-of', 'aria-label': 'What you have found' }, ...things.map(k => el('li', {}, drawingOf(k), el('b', {}, GIFTS[k].title), el('span', {}, matchMedia('(pointer: coarse)').matches ? GIFTS[k].touch ?? GIFTS[k].says : GIFTS[k].says)))) : '', ...places.map(k => { const q = offPage(k); return el('article', { class: 'x-leaf' }, this.face(this.finds[k], signOf(`find ${k}`) ?? signOf(k), k), el('div', {}, el('h3', {}, q.title), el('p', {}, q.says), typeof q.why === 'string' ? el('p', {}, q.why) : '', el('p', { class: 'x-where' }, this.where(this.finds[k])), inBook(q.chapter) ? el('p', { class: 'x-acts' }, el('a', { href: `#chapter-${q.chapter}`, onclick: e => { e.preventDefault(); this.chapter(q.chapter) } }, `Chapter ${q.chapter} explains it`)) : '')) }),
      ...secrets.length ? [el('div', { class: 'x-rest' }, el('p', {}, 'Secrets'), el('ul', { class: 'x-list' }, ...secrets.map(k => el('li', {}, el('b', {}, this.secrets[k].title), ' ', this.secrets[k].says ?? '')))) ] : [],
      ...ways.length ? [el('div', { class: 'x-rest' }, el('p', {}, 'Ways that are on your map only'), el('ul', { class: 'x-list' }, ...ways.map(w => el('li', {}, el('b', {}, w.title), ` ${w.kind === 'hidden' && w.gift ? `${w.gift[0].toUpperCase()}${w.gift.slice(1)}.` : w.clue} `, el('i', {}, [where(w.region), `${long(w)} m`].filter(Boolean).join(', '))))))] : [],
      el('div', { class: 'x-rest x-ask' }, ...places.length + ways.length ? [] : [el('span', {}, 'Nothing yet. Leave the way wherever something calls: smoke, a sound, something that shines, an animal that disappears. ')], el('button', { type: 'button', class: 'x-link', onclick: e => { const all = world?.finds?.length ?? 0, hid = (world?.ways ?? []).filter(w => w.kind === 'trail' || w.kind === 'hidden').length, mine = (world?.finds ?? []).filter(f => this.finds[f.key]).length; much.textContent = `On this island there are ${all} small places to which no way leads, and ${hid} ways that one has to find. You have seen ${mine} of these places and know ${ways.length} of these ways. Whatever is really hidden nobody has counted.`; e.target.remove() } }, 'How much is there?'), much)]
  }
  ownPages() { return this.own.length ? this.own.map(p => { const face = p.film ? el('video', { src: p.url, muted: '', loop: '', playsinline: '', controls: '' }) : el('img', { src: p.url, alt: 'A picture that you have taken' }); if (p.film) face.muted = true; return el('figure', { class: 'x-own' }, face, el('figcaption', {}, el('span', {}, this.where(p)), el('button', { type: 'button', class: 'x-link', onclick: e => p.save(words => { e.target.textContent = words }) }, 'Save'))) }) : [el('p', { class: 'x-rest' }, 'Press P to take a picture, or R to begin and to end a film. Both are put here, and you can save them. They are gone when you close the page.')] }
  placePages() {
    const { all, world } = this, dots = (n, of) => el('i', { class: 'x-dots', 'aria-hidden': 'true' }, ...Array.from({ length: of }, (_, i) => el('b', i < n ? { class: 'on' } : {})))
    const rows = (world?.regions ?? []).map(r => { const w = all.wonders.filter(q => q.region === r.key), n = w.filter(q => this.wonders[q.key]).length, names = [...all.grows, ...all.lives, ...all.left].filter(n => all.where(n).has(r.key)), k = names.filter(q => this.saw(q)).length; return el('li', {}, el('h3', {}, r.title), el('p', {}, w.length ? `${n} of ${w.length} ${w.length === 1 ? 'wonder' : 'wonders'}` : 'no wonder', dots(n, w.length)), el('p', {}, `${k} of ${names.length} that grow or live here`, dots(k, names.length))) })
    return [this.map ? this.map() : '', el('ul', { class: 'x-places' }, ...rows), el('p', { class: 'x-rest' }, el('button', { type: 'button', class: 'x-link', onclick: () => this.forget() }, 'Begin a new journal'), ' All pages of this one are thrown away.')].filter(Boolean)
  }
}
