// Short docs for every function in the library. The editor shows them when you point at a name.
import { registry, nearest } from './core.js'
import * as kit from './kit.js'
import * as gear from './gear.js'
import * as flora from './flora.js'
import { FACTS, TOOLS } from './press.js'
import { KNOWS, LIGHT_TOOLS } from './light.js'

export const manual = {
  part: ['part(name)', 'A thing in the world, which can emit other things'],
  show: ['show(part, place, says)', 'Draw this part in this place. says can be left out. It is a lambda that returns amounts, such as { moss: 4.5 }, and they are written into the corner of the picture'],
  press: ['press(name)', 'A way to print: paper, and plates that put ink on it. place(…).print(mine) uses it'],
  prints: ['prints', 'The ready-made prints, such as prints.manga or prints.woodcut. The menu Print at the top of the page shows them all, with their text'],
  trial: ['trial(kind, lambda, facts)', "Run a lambda of .light(), .air(), .water() or .sky() in JavaScript, for one pixel. facts says what this pixel knows: trial('light', mine, { facing: 0.5, sunlit: 1 })"],
  timetable: ['timetable({ hour: value, … })', 'A function of the hour. Between two hours it mixes the values: numbers, points, colors or whole palettes'],
  usualSun: ['usualSun(hour)', 'The sun of the library at an hour of the day, for .sun(): its direction and height in degrees, and how strong it is. At night it is the moon'],
  record: ['record(lambda)', 'Call a lambda of a press once, with pictures in place of numbers, and return what it leaves behind'],
  expose: ['expose(part, place)', 'Returns an exposure: this scene as a picture of true light, for show(). It gets better while you look at it. .paths(256), .bounces(6), .light({ sun, sky, lamps, air, wide }), .lens({ open, focus }), .made({ marks: matter }), .brighter(1), .filter(1), .every(2) and .print(press)'],
  film: ['film(expose(part, place))', 'Many pictures of true light, one after another. .seconds(12).rate(12) says how many, and .camera(({ t, k }) => ({ from, look, lens })) where the camera stands. show(film) plays the drawn preview'],
  dice: ['dice(path, address, use)', 'Two numbers from 0 to 1. For the paths 0, 1, 2 … of one address they fill the square evenly. use says what they are for: other uses get other numbers'],
  scene: ['scene(part, place)', 'What show() puts on the page, as a value that answers questions: .find(name), .count(name), .copies, .triangles, .share(name), .seen(name), .hides(name), .sketch() and .fingerprint. Nothing is drawn. show(scene) puts it on the page'],
  judge: ['judge((seed, sizes) => …)', 'Looks at many seeds of anything that takes a seed: .seeds(500).always(words, test).measure(name, lambda). Then .failed, .smallest(), .chart(a, b), .far(12) and .print()'],
  smaller: ['smaller(breaks, sizes)', 'Makes the sizes of a case smaller, as long as breaks(sizes) is true. Gives the smallest sizes, and everything that was tried'],
  farthest: ['farthest(list, n, unlike)', 'Chooses n members of a list: always the one whose nearest chosen neighbor is farthest away. unlike(a, b) is the distance'],
  atMost: ['atMost(n)', 'After n good ones in a row, at most this share is likely to be bad: about 3 / n'],
  sketch: ['sketch(colors, wide)', 'A very small picture: red, green and blue of every square, from 0 to 1, in one list. .unlike(other) compares two of them'],
  meaning: ['meaning(part, place)', "A scene, opened on all levels between its text and its picture: .levels, .at('/garden/stone#3'), .why('/garden/stone#3', 'tint'), .reads('tall'), .agree(200), .differs(other), .flat, .painted('line'), .rows and .roots(). It also takes a scene"],
  unfold: ['unfold(part, { seed, fields, p })', 'What a part means, as a plain list of copies: address, matrix and what was said about each. A small interpreter that can be read on one page. It gives the same copies as compile(), but it knows no tiles and no sliders that move'],
  share: ['share(part, place)', "A scene for several people. show() takes it, and share() also takes tables(…). .visitors(4) says how many may come, .things({ flower: part }) what they can put down, .can('ring', ({ who, world }) => …) what else they can do, .over(wire) what connects them, and .with(friend()) who is made up"],
  friend: ["friend({ name: 'Mira' })", 'A visitor who does not exist, for share(…).with(). every: seconds between two deeds, near: how far it walks from the others, likes: words of .things, since: for how many seconds it has been here already, does: a lambda that decides what it does'],
  wire: ['wire({ delay: 120, vary: 40, lose: 0.02 })', 'A wire that is made up, for share(…).over(). The delay and its variation in milliseconds, and the share of messages that are lost'],
  tabs: ["tabs('garden')", 'Connects all windows of this browser in which the same scene is open'],
  room: ["room('garden')", 'Connects everybody who has been invited to this page on claude.ai, is signed in, and has the same scene open'],
  server: ["server('ws://localhost:8023/garden')", 'Connects everybody over a small server of your own (chapter 23 has one)'],
  exact: ['exact()', 'From now on the page takes our own sines, powers and roots, which are the same in every browser. A page of your own needs it as its first line before share(). exact(false) goes back'],
  tables: ['tables(part, place)', "The same world, with its animals as rows of tables and all their rules as one program. show() takes it. .without('share') leaves out a pass, .left lists who stayed an object and why, .table(name) reads one table, and .text() is the program"],
  told: ['told(lambda, { names })', 'Gives the lambda back as it was, with a note of what its names from outside mean. A compiler reads only the text of a lambda, so it needs this for every name that the text does not explain'],
  kernel: ['kernel(lambda, { names })', 'A lambda of numbers with a compiled program. .many(points) asks it for a whole list, .range(block) for the smallest and the largest value in a block, .slopes(points) for its slopes, and .text() shows the program'],
  carve: ['carve(kernel, { side, low, high, cell, hands })', 'A body without an end, made tile by tile around the camera. hands says how many workers help'],
  compile: ['compile(part, { seed, ground, values })', 'Makes the copies of a description. show() calls it for you. Gives .tree, .find(name), .count(name), .each(visit) and .update({ slider: value })'],
  stateOf: ['stateOf(value)', 'Opens a value of the library: the plain data inside of it. Of a part these are its name, its settings (set) and its lines (emits)'],
  veins: ['veins(paths, { sides })', 'Many thin tubes as one surface, so they are one order to the graphics card. A path is a list of points [x, y, z, radius]'],
  rootwork: ['rootwork(from, goals, { land, thick, save, stray })', 'Roots from one point to many goals, on the land. They share a part of their way. save says how much the way back to the beginning counts, from 0 to 1. Gives .paths for veins(), and .way(k), the points to goal k'],
  hue: ['hue(k, light, rich)', 'The color number k of as many as you like. Neighbors are 137.5 degrees apart on the color wheel, so they are easy to tell apart'],
  place: ['place(palette)', 'The ground, light, air and camera around a part'],
  ring: ['ring(n, { radius, arc, from })', 'Copies on a circle, each one facing outwards'],
  line: ['line(n, { length, gap, along })', 'Copies on a straight line: along x, or along z'],
  grid: ['grid(columns, rows, { gap })', 'Copies in rows and columns'],
  scatter: ['scatter(n, { radius, inner, apart, side })', 'Copies thrown at random into a disc, optionally kept apart. With side, into a square'],
  spiral: ['spiral(n, { radius, tilt })', 'Copies packed evenly in a disc, each turned 137.5 degrees from the last'],
  climb: ['climb(n, { from, to, turn })', 'Copies along the length of the parent, such as leaves on a stem'],
  tip: ['tip(n, { spread })', 'Copies at the far end of the parent'],
  over: ["over(name, n, { face, grow, above, below })", 'Copies on the surface of another part. face chooses which side: up, side, down or any. The name can be a longer one: islet/land is the land in the nearest islet around this line, and no other'],
  points: ['points([[x, z, turn], …])', 'Copies at the spots you list. The third number turns the copy, in degrees'],
  one: ['one()', 'A single copy at the center'],
  pick: ['pick(a, b, …)', 'One of these values, chosen again for each copy'],
  variety: ['variety(n, seed => shape)', 'Build n versions once, then give each copy one of them'],
  param: ['param(name, { min, max, value, play })', 'A slider. With play, it can also run by itself for that many seconds'],
  sampled: ['sampled(cells, { side })', 'A field that reads a square grid of numbers'],
  trace: ['trace(land, [x, z])', 'The path of a drop that runs downhill from here, as a list of points'],
  curve: ['curve(points)', 'A smooth curve through the points, as a function of u from 0 to 1'],
  live: ['live(lambda)', 'A lambda that runs on every frame and never causes a rebuild'],
  field: ['field(({ at, noise }) => number)', 'One value for every place on the ground'],
  wave: ['wave({ length, turn, height, phase })', 'A field of even waves'],
  hills: ['hills({ size, height, layers, seed })', 'A field made of several layers of noise'],
  mound: ['mound({ at, height, radius })', 'A field with one smooth bump'],
  trough: ['trough({ width, depth, bend, turn })', 'A field with one long hollow that winds across the land'],
  riverland: ['riverland({ seed, side, cells, steps })', 'A finished piece of land with a river: hills, a trough and a long rain'],
  tiles: ['tiles({ side, near, far, about, zones, emerge })', 'One spot in the middle of every tile near somebody. The spots come and go while the world runs. A lambda in a tile can read tile.i, tile.j, tile.x, tile.z, tile.side and tile.zone'],
  tileAt: ['tileAt(x, side)', 'The number of the tile that holds x: x / side, rounded down'],
  toTile: ['toTile(i, j, side, x, z)', 'How far the point x, z is from the nearest point of tile i, j'],
  tilesNear: ['tilesNear(x, z, side, near)', 'All tiles that come nearer to the point than this, the nearest first'],
  tiled: ['tiled(({ i, j, x, z, side }) => field, { side, keep })', 'A field that is worked out tile by tile, when somebody asks, and kept. keep is how many tiles it holds at first'],
  fingerprint: ['fingerprint(copy)', 'One short text for the position, the direction and the look of a copy and of everything on it'],
  landmark: ['landmark(title)', 'A part with a name that people walk to. It can do everything that a part can do, and has .room(), .clock() and .guests()'],
  nave: ['nave(n, { wide, gap, narrow })', 'Pairs along an axis that face each other. The first pair stands at the entrance. narrow makes the last pair smaller and closer, by this share'],
  stair: ['stair(n, { radius, rise, turns, from, narrow })', 'Copies that wind upwards around the middle and look outwards. With rise: 0 they stay on the ground'],
  slowly: ['slowly(closed, open, { late })', "A setting that goes from the first value to the second and back, by the clock of the landmark. late holds a copy back, by a share of the round"],
  opening: ['opening(hour)', 'How far open a landmark is at this hour: 0 is closed, 1 is open. The hour goes from 0 to 1'],
  mix: ['mix(a, b, share)', 'A number between a and b: a for a share of 0, b for 1'],
  makeRoom: ['makeRoom(land, landmark, [x, z], { soft })', 'The same land, but flat where the landmark stands. In place of the point it takes a set of sites, and then the landmark can be a lambda of i and j. soft makes all edges this wide'],
  inTheWay: ['inTheWay(graph, node)', 'Everything around a landmark that is higher than a person, as circles [x, z, radius]. firstLook() takes them as trees'],
  roomOf: ['roomOf(landmark, [x, z])', 'The share of the ground that belongs to a landmark: 1 inside its room, 0 far away'],
  silhouette: ['silhouette(part, { cells, turn })', 'The black shape of a part in a square of cells. .black counts the black ones, and .unlike(other) says how different two shapes are'],
  sight: ['sight(land, [x, z], { high, eye, step })', 'A field: how much of a thing that stands at x, z can be seen from here, from 0 to 1. With a set of sites, the nearest one counts'],
  seenFrom: ['seenFrom(land, list, { high })', 'A field: from how many of these points would a thing be seen if it stood here? From 0 to 1. A distance in place of the list means twelve points on a circle'],
  firstLook: ['firstLook(landmark, [x, z, turn], { land, sun, trees, tries, score })', 'The best spot to see it from, out of many. trees is a list of circles that stand in the way, as [x, z, radius]. Gives from, look and lens for .view(), stand for a traveler, and all spots with their scores'],
  lookFrom: ['lookFrom(landmark, [x, z, turn], [x, z], { land, sun, trees, score })', 'What the picture from this spot is like: seen, free, tall, side, against, broad, front, and the score'],
  pilgrim: ['pilgrim(sites, { rest })', 'For .act(): walk along the paths from site to site, rest at each of them, and go on to the one that was visited longest ago'],
  wonders: ['wonders.village(), wonders.note(), …', 'Ten landmarks, ready to be used: village, choir, two, doors, note, down, flower, garden, ship, eye'],
  stroll: ['stroll(path, { ahead, rest, until })', 'For .act(): choose a goal ahead on the line where a distance is 0, such as a path or a river. seek() goes there. After a click it rests, then goes on'],
  web: ['web().who(name, holds, it => it.takes(…))', 'Members that hold stocks, such as water and sugar, and the rules by which something moves between them in a day. .run(360) lets the days pass'],
  foodWeb: ['foodWeb({ grass: [\'sun\', \'water\'], coneback: [\'grass\'] }, rain)', 'A web out of a list of who eats whom. rain says how many liters fall on a day'],
  pour: ['pour(from, to, stuff, amount)', 'Move something from one holder to another, never more than there is. Returns how much it was'],
  ease: ['ease(a, b, x)', '0 up to a, 1 from b on, and a soft passage in between'],
  noise: ['noise(x, z)', 'A smooth random value from 0 to 1'],
  seed: ['seed(n)', 'A number that every random draw starts from'],
  random: ['random(address)', 'A random function that belongs to this address'],
  blend: ['blend(a, b, t)', 'A color between two others'],
  stone: ['stone({ width, height, depth, taper, cuts, soft, block, seed })', 'A block that random planes have cut. taper narrows it towards the top, and another seed gives another stone'],
  tube: ['tube(points, radius)', 'A cross-section swept along a smooth curve'],
  turned: ['turned([[radius, height], …])', 'A profile spun around the up axis'],
  blade: ['blade({ length, width, curl, fold, belly, teeth })', 'A leaf'],
  orb: ['orb({ size, squash, bumps })', 'A ball, smooth or bumpy'],
  coil: ['coil({ turns, growth, size, open })', 'A shell that keeps its shape while it grows'],
  pad: ['pad({ size, slit })', 'A flat floating leaf'],
  slab: ['slab(height, { side, round, deep })', 'A cut piece of land'],
  melt: ['melt(part, { seed, colors })', 'All copies of a part, joined into one surface. It keeps one set of colors, or, with colors: true, the tint of every piece. It is cheap to place many times'],
  sheet: ['sheet((u, v) => [x, y, z], { rows, columns, torn, where })', 'A surface from a lambda: cloth, a skin, a sail. u and v run from 0 to 1. where is a lambda that gets the middle of a triangle, ({ at }), and leaves it out if it returns false'],
  cloth: ['cloth([a, b, c, d], { sag, folds, torn })', 'A sheet that hangs between four corners'],
  gutter: ['gutter(points, radius, { open, rough, torn })', 'A tube with a slit along its upper side'],
  hoop: ['hoop({ radius, thick })', 'A ring that stands upright'],
  rope: ['rope([x, y, z], [x, y, z], { sag, thick })', 'A rope between two points. sag is how far its middle hangs down'],
  times: ['times(n)', 'n copies in one and the same spot. Each of them then moves itself'],
  pair: ['pair([x, y, z], turn)', 'Two spots, left and right of the middle, each turned outwards'],
  polar: ['polar(turn, far, high)', 'The point in this direction, at this distance and height, as [x, y, z]'],
  fragment: ['fragment(name).method(key, (self, …) => …)', 'New methods for parts, or for any other kind'],
  toward: ['toward(name, { within, where, stop })', 'An arrow of length 1 towards the nearest one with this name. where picks some of them, as in { where: cup => cup.ripe }, and stop is how near it comes, in meters. The older form toward(name, strength, distance) gives a force'],
  away: ['away(name, { within, where })', 'An arrow away from all that are nearer than within. The nearer they are, the longer it is. The older form is away(name, strength, distance)'],
  match: ['match(name, strength, distance)', 'A force towards the average speed of the neighbors'],
  wander: ['wander(strength)', 'A force whose direction drifts'],
  terrain: ['terrain(field)', 'Land that water has worked on'],
  sites: ['sites({ spacing, seed, loose })', 'Sites spread over an endless plane, one candidate for each cell of a grid'],
  route: ['route([x, z], [x, z], { land, cost, cell })', 'The cheapest path between two points, as a list of points'],
  search: ['search([x, z], [x, z], { land, cost, aim })', 'The search behind route, with the order in which it looked at the cells'],
  explore: ['explore({ start, goal, count, around, move, guess })', 'The same search for any set of numbered cells: around(q) lists the neighbors of a cell, and move(q, p) is the cost of going there'],
  distanceTo: ['distanceTo(points)', 'A field: how far it is to the nearest point of a line'],
  toSegment: ['toSegment(x, z, a, b)', 'The distance from x, z to the stretch between a and b'],
  ground: ['ground(field)', 'A mesh of triangles that a body can stand on. A place draws exactly these triangles'],
  onFloor: ['onFloor(land, { steepest, deepest, lean, wide })', 'For .keep(): stay on the floor. Refuse steps that are too steep, up or down, or too deep. lean: 1 lays the body on the slope'],
  outOf: ['outOf(name, distance)', 'For .keep(): stay at least this far from everyone with this name'],
  seek: ['seek({ speed, brake })', 'A force towards self.goal, or where the arrow keys point. It slows down in the last meters, brake says how many'],
  unit: ['unit([x, y, z])', 'The same direction with a length of 1: every number divided by the length'],
  dot: ['dot(a, b)', 'The dot product of two directions of length 1: 1 if they point the same way, 0 at a right angle, -1 if they point away from each other'],
  ease: ['ease(low, high, value)', 'A soft step: 0 up to low, 1 from high on, and a smooth curve between them'],
  hit: ['hit(land, from, direction)', 'The first point where a line meets the ground'],
  circuit: ['circuit({ speed, firm, flies })', 'What an animal feels, does and wants, for .act(). speed is how fast it goes when all its urges together have the size 1, and firm is how quickly it takes up a new speed. flies: true lets it go up and down'],
  wayOf: ['wayOf(name, { within })', 'For .wants(): the average direction in which the neighbors go. It has a length of 1 if all of them go the same way'],
  middleOf: ['middleOf(name, { within })', 'For .wants(): to the middle of the neighbors. The farther away it is, the longer the arrow'],
  past: ['past(name, { within })', 'For .wants(): to the side, around the nearest one, as long as it lies ahead'],
  uphill: ['uphill(field, { step, full })', 'For .wants(): where the field grows. A difference of full over 2 × step meters makes an arrow of length 1'],
  feelers: ['feelers(field, { ahead, turn })', 'For .wants(): read the field at three points, ahead meters away: in front, and turn degrees to the left and to the right. Go where it is highest. Where nothing is, there is no urge'],
  home: ['home({ range })', 'For .wants(): back to where it began. At range meters the arrow has a length of 1'],
  onward: ['onward()', 'For .wants(): on, the way that it faces'],
  hover: ['hover(height, { soft })', 'For .wants() of those that fly: up or down to this height above the ground, a number or a lambda'],
  turnBack: ['turnBack(self)', 'For .does(): turn around on the spot'],
  rolling: ['rolling({ width })', 'For .act(): drive on two wheels. self.left and self.right are their speeds in meters per second, and width is the distance between them'],
  scent: ['scent({ fade, cell, wide })', 'A field on the ground that animals write into while the world runs: trail.mark(self.at, 0.3). After fade seconds, half of a mark is left. wide is the width of a mark in meters'],
  eat: ['eat(name, { within, seconds, feeds, lasts })', 'For .does(): eat from the nearest of these. One of them lasts for so many seconds and fills the share feeds of the stomach. A full stomach is empty again after lasts seconds. It changes self.full, and self.eating while the head is down'],
  graze: ['graze({ speed, range, eat })', 'Eat for a while, walk a few steps, and eat again'],
  stay: ['stay(name, { within, speed, around })', 'Stay near somebody, such as a mother. around is how many degrees around her it may choose its place'],
  shy: ['shy(name, { within, speed, calm })', 'Keep away from somebody, and come home when nobody is near'],
  sitOn: ['sitOn(name, { rest, speed })', 'Fly to a back, sit there for a while, and fly to the next'],
  sail: ['sail({ reach, seconds, turn })', 'Go with the wind: out as far as reach, around, and back. Everybody turns at the same moment'],
  afloat: ['afloat(level, deep)', 'For .keep(): stay where the water is deep enough'],
  roam: ['roam([x, y, z], { radius, strength })', 'A force back to a point in the air, which grows with the distance'],
  onLand: ['onLand(lift)', 'For .keep(): stand on the ground of the place'],
  limbs: ['limbs({ hips, feet, bones, gait, reach, lift, seconds, … })', 'Legs whose feet stay where they were put. legs.step goes into .act() and moves the feet, legs.stand goes into .keep() and lets the body follow them, legs.leg(upper, lower, foot) makes one leg, and legs.all is the arrangement of all of them. legs.fastest is the speed above which the feet have to hurry'],
  chain: ['chain(n, { long, wide }), or chain([1.2, 1, 0.6])', 'Bones in a row, each on the end of the one before it. .pose() bends the joints, .reach() leads the end to a goal, .trail() lets it hang, .dress() puts a part on each bone'],
  pose: ['pose(({ i, t }) => degrees)', 'How much every joint is bent, at every moment. A value that can be added, mixed and shifted in time: .plus, .times, .mix, .late, .lag'],
  gait: ["gait('tripod', { legs, duty })", "When each foot is in the air: 'tripod', 'trot', 'wave', 'turns', 'pace', 'bound', or a list with a moment for each foot"],
  forwards: ['forwards(lengths, bends)', 'From the bends of the joints to the points where they are'],
  triangle: ['triangle(a, b, far)', 'Two bones and a distance: how far along the line the knee stands, and how far beside it'],
  knee: ['knee(hip, foot, [a, b], side)', 'The point where the knee of two bones is. side is the direction in which it points'],
  pull: ['pull(points, lengths, goal, { rounds, near })', 'Bend a row of bones until its end is at the goal, by pulling there and back. In books it is called FABRIK'],
  arch: ['arch(start, goal, lengths, side)', 'Lay a row of bones on one circle that leads from the start to the goal and bulges to the side. A chain of more than two bones that gets a side does this'],
  plane: ['plane([[x, y, z], …])', 'The plane that fits best through some points: its height at zero, and its rise to the right and towards us'],
  lump: ['lump(point, radius), or lump(points, radius)', 'A body that is given by its depth: a ball, an oval, or a body along a line. It can also be made from a list of lumps with { soft }, from a land, or from a lambda ({ at }) => depth. .add, .cut and .inside combine two of them'],
  together: ['together(a, b, soft)', 'How deep is a point inside of two bodies that have grown together? The larger of the two depths, and a bonus where they are nearly equal'],
  net: ['net(lump, cell, { moves })', 'Find the skin of a lump in a grid of small cubes, cell meters wide. The result has points, ways (the way out at each point) and patches, each with the numbers of its four corners. moves is how often every point goes to the skin'],
  mean: ['mean(points)', 'The point in the middle: every number is the mean of the numbers at this place'],
  wrap: ['wrap(animal, { soft, cell, folds })', 'One skin around all pieces of a part that are lumps. When they move, it bends with them. The skin is a part of its own with the name skin, or with another name if you give one: { as }'],
  perch: ['perch(name, points, { turn, grow })', 'Spots on the surface of another part, each as near as possible to one of these points. On a skin that moves they go along'],
  around: ['around(n, far, high)', 'n points on a circle around the middle, for hips and feet'],
  tune: ["tune({ rate: [0.2, 0.8] }).wish(numbers => …)", 'A search for the best numbers between limits. .tries(n) says how often it may try, .climb() and .evolve() let it learn from its tries, and .values are the best numbers that it has found'],
  swing: ['swing({ rate, row, lift, late, lag, next })', 'One swing for all joints of a body, as a pose: how often, how far back and forth, how far up and down, when an arm presses (late: 0.75 on its way back, 0.25 on its way forwards), and how much later the next joint and the next arm are. swing.limits are limits for tune()'],
  measure: ['measure(body, numbers, { seconds, from, ground, holds, turn })', 'Let a body swing without drawing it, and write down what happens: far, top, upright, effort, slip, loud, bob, front, course, turned, path, gait'],
  walking: ['walking(body, { seconds, price, turn, ground, holds })', 'A wish for tune(): far, upright, without much effort, and straight ahead. Turning around costs one meter for every turn degrees, 30 unless you say otherwise'],
  mover: ['mover(body, numbers, { again, steer, help, holds, think })', 'A body that moves by itself, because the ground holds the ends of its arms. In place of numbers it takes a pose, or a search. Then it lies still until the search is done'],
  flanks: ['flanks(n, wide, high, long)', 'n points on each side of a body, in the order in which limbs() counts them: down its left side from the front to the back, and up its right side'],
  rules: ["rules('Stem', { Stem: it => it.grow(1) })", 'Something that grows by rules. The first name is where it begins. The result is a part, so it can be emitted, sized and turned'],
  along: ['along(piece, u)', 'A position with three directions, on the middle line of a piece: u is 0 at its start and 1 at its end'],
  joint: ['joint(parent, { u, turn, tilt })', 'Where a new piece starts, and which way it points'],
  light: ["light(pieces, 'Leaf')", 'How much of the light from above reaches the pieces with this name, from 0 to 1. Without a name it looks for Leaf. Each piece gets a number of its own as piece.light'],
  rail: ['rail([[x, y, z], …])', 'A smooth line through points, with a frame at every place. A lambda u => [x, y, z] works as well'],
  sweep: ['sweep(line or tree)', 'A surface around a line. A list of pieces from a grammar gets one skin for all of them'],
  crawl: ['crawl(land, { from, turn, length, radius, stray, seed })', 'A line that feels its way over land, as a root does. from is [x, z], turn is a direction in degrees, and stray is how far it wanders from it. deep is the share of its radius that is sunk into the land'],
  heightOf: ['heightOf(part, { size, cells })', 'A part as land: a field with the height of its highest surface. Where the part is not, it is far below everything'],
  shingles: ['shingles(n, { from, to, arc })', 'Spots all over the skin of a sweep, n in every row around it. The up of each copy leads away from the skin, and its forwards along the line'],
  skin: ['skin(sweep => sweep.ridges(9))', 'A part for .dress(). All names that wear it get one surface together. The lambda may change this surface'],
  stretch: ['stretch(a, b, c, d, t)', 'A point of the smooth line between b and c, for t from 0 to 1. a and d are the neighbors'],
  cubic: ['cubic(b, c, start, end, t)', 'A curve from b to c that leaves b with the speed start and arrives at c with the speed end, for t from 0 to 1'],
  handOn: ['handOn(front, p, ahead, q, next)', 'Hand the front of a line on from the point p to the point q, so that it does not spin. ahead and next are the directions of the line there'],
  ball: ['ball(land, x, z, radius)', 'The height of the middle of a ball that lies on the land at x, z'],
  strands: ['strands(pieces)', 'The lines in a tree of pieces: each one goes on into the widest piece that begins at its end'],
  leonardo: ['leonardo(pieces, power, tip)', 'The widths of all pieces, worked out from the tips. .leonardo() of a sweep uses it'],
  flora: ['flora.name', 'Plants that are ready to be planted, changed and crossed. Each one is a set of rules'],
  sunlight: ['sunlight(land, { turn, height })', 'A field: how much sun the ground gets in a day. Open, level ground has the value 1. turn says where the sun stands at noon'],
  sunAt: ['sunAt(share, { turn, height })', 'The way to the sun at a time of the day, from 0 at sunrise to 1 at sunset'],
  skylight: ['skylight([{ at: [x, y, z], radius }])', 'A field: the light that is left under a list of round crowns, from 0 to 1. It depends on the height as well: .at(x, z, y)'],
  forest: ['forest({ seeds, later, side, seed })', 'A forest that makes itself. Every tree takes light from those below it. .in(land), .where, .storm(chance), .cut([x, z], radius, year) and .years(n) give .trees, .fallen and .light'],
  longshade: ['longshade.near', 'One species of tree in five forms: near, far, young, fallen and toy. Emit it at the trees of a forest'],
  scrub: ['scrub(land, { rain, years })', 'A field: low plants on a dry slope that share the rain, from 0 to 1'],
  species: ["species(number, { feels: 'damp' })", 'A grammar that a program has written from 26 random genes. .print() shows its text'],
  breed: ['breed(a, b, number, { change })', 'A child of two species. Each gene comes from one of them, and now and then one changes a little'],
  module: ['module(name)', 'A part with a plug and sockets, so that others can be attached to it'],
  between: ["between('Mast.eye', 'Mast.eye', { reach, most })", 'Spots that lead from one socket to another. The nearest two are joined first'],
  snap: ['snap(value, step)', 'The nearest multiple of a fixed distance'],
  undo: ['undo(frame)', 'The frame that takes another one back'],
  machine: ["machine(['hearing', 'light'], { seed, legs })", 'A machine for a purpose. It is a grammar, and .print() shows it'],
  plan: ["plan(['hearing'], { modules, choose })", 'The modules that a purpose needs, each with its reasons'],
  standing: ['standing(pieces, year)', 'The share of a machine that is still in its place, from 0 to 1'],
  support: ['support(pieces)', 'For every piece, the first year in which something breaks between it and the ground'],
  lathe: ['lathe([[radius, height], …], { sides, edge })', 'A profile spun around the up axis. Unlike turned(), it keeps its corners'],
  box: ['box({ width, height, depth, edge, taper })', 'A block with broken edges'],
  bars: ['bars([[from, to, thick], …], { thick, sides })', 'Straight bars between points, in one surface'],
  weld: ['weld(shape, [shape, { at, turn, tilt, roll, size }], …)', 'Several surfaces, joined into one'],
  lattice: ['lattice({ long, wide, end, bays, corners })', 'Posts and slanted bars: a beam or a tower of triangles'],
  bolts: ['bolts({ n, radius, size })', 'Heads of bolts on a circle'],
  band: ['band(radius, thick, { arc, from, at })', 'A ring that lies flat, as around a barrel'],
  helix: ['helix({ turns, radius, high, thick })', 'A wire that is wound around the up axis'],
  elbow: ['elbow(points, { thick, round })', 'A pipe through these points, with rounded corners'],
  plate: ['plate(skin, [u0, u1, v0, v1], { gap, thick })', 'The part of a surface that belongs to a rectangle, as a thick plate'],
  vessel: ['vessel({ long, wide, high, from, to })', 'A surface to cut: the hull of a long body'],
  bowl: ['bowl({ wide, deep })', 'A surface to cut: a shallow bowl that opens upwards'],
  api: ['api(kind, { takes, start, methods, gives, docs })', 'Declare a new kind of value'],
  kit: ['kit.name(options)', 'Ready-made parts, written with this library'],
  gear: ['gear.name(options)', 'Modules that fit together, for machines'],
}

// Words inside a lambda: ({ at, rng, i }) => …
export const inside = {
  at: 'Where this copy stands: at.x, at.y, at.z, and every field by name', rng: 'Random numbers that belong to this copy: rng(a, b), rng.int(a, b), rng.pick(list), rng.chance(p)',
  i: 'The number of this copy, from 0', n: 'How many copies there are', k: 'How far along this copy is, from 0 to 1', p: 'The sliders, by name',
  tile: 'The tile that this copy stands on: tile.i, tile.j, its middle tile.x and tile.z, tile.side, and tile.zone, which counts the zones of distance',
  level: 'How deep a part has emitted itself', hour: "How much of the round of its landmark's clock has passed, from 0 to 1", hand: 'In a pair: 1 for the right one, -1 for the left one', next: 'In .face(): the direction of the nearest other site, in degrees', t: 'Seconds since the start', self: 'This copy, while the world runs', dt: 'Seconds since the last tick',
  near: 'near(name, distance): the others with this name, nearest first', pointer: 'Where the reader points', world: 'The running world: world.spawn(part, { at }) and world.remove(copy). Changes that can be taken back go through world.hand: put, take, move, undo',
  send: "send('light'): a signal from here, which all others can hear in the next step", heard: "heard('light', distance): how many others have sent this signal in the last step, from nearer than this",
  it: 'In a rule: the piece that the rule describes. It knows its level, size, i, n, up and rng', piece: 'The piece of a plant or a machine that this part is drawn on: piece.length, .width, .bend, .level, .size, .light, .wear. At a spot of between(), piece.to is the other end', wear: 'How worn this copy is, from 0 to 1', since: 'Seconds since this copy appeared',
  rise: 'In the cost of a path: how many meters this move goes up or down for each meter forwards', wide: 'At a crossing: how long it is, in meters. At a spot of shingles(): how far its neighbor in the row is, in meters',
  life: 'What a forest knows about this tree: life.age, .height, .crown, .light, .bare, .lean, and .since for a fallen one', way: 'In a rule, it.way is the direction in which the piece starts, with a length of 1',
  up: 'The copy that emitted this one', from: 'In .keep(): where the copy was before this step', others: 'In .keep(): others(name, distance), everyone near enough to matter',
}

// The ready-made parts of the kit.
export const parts = {
  traveler: 'A small figure with a hat and a lamp, a little over one meter tall', monolith: 'A standing stone, cut by random planes', boulder: 'A rounded stone',
  arch: 'A root that rises out of the ground and comes down again', canopy: 'A tree: a branch that emits branches', grass: 'A tuft of leaves',
  moss: 'A soft cushion, for growing on something', fungus: 'A plate that grows out of the side of something', vine: 'A hanging stem with leaves', lantern: 'A glowing bulb on a thread',
  reed: 'A tall leaf with a seed head', lily: 'A floating leaf, sometimes with a flower. It appears only where there is water', fiddlehead: 'A frond that has not unrolled yet',
  trumpet: 'A stem that opens into a bell, with glowing threads inside', fan: 'A coral whose branches stay in one plane', pagoda: 'A tower of discs along a stem', toadstool: 'A small mushroom',
  pod: 'A round creature with one eye and lids that can open', medusa: 'A jellyfish: a dome with threads below it', glider: 'A flying creature with two wings and a long tail',
  gourd: 'A house grown from a gourd, with a round door', shell: 'A house in an empty shell, with a light in its mouth', cairn: 'Stones that somebody piled up', ringstone: 'A standing stone with a ring and a light on its head',
  lamp: 'A stalk with a lit bell, for the side of a path', slate: 'A flat stone to step on', rootbridge: 'A bridge of three braided roots, along z. At a crossing it spans the water',
  eye: 'A dark eye with a light in it. It gives a body a direction to look in',
  elder: 'The oldest tree: a hollow bundle of strands that once grew around another tree', curtain: 'Moss that hangs from something', shelf: 'A fungus that grows out of a trunk like a step', spray: 'A cushion of leaves',
  beam: 'A shaft of light. Put it where the light lands, and it turns to the sun by itself', treefern: 'A fern as tall as a house', parasol: 'One large leaf on one stem', seedling: 'Two seed leaves, a few hand widths tall',
  nurselog: 'A fallen trunk on which the next trees grow', rootspan: 'Roots that arch from bank to bank',
  raincarrier: 'A walker on five very long legs that carries a garden in a bowl. Give it .act(graze())', garland: 'A rope of floating sisters that comb the mist with their curtains', drowser: 'A giant that lies still and is taken for a hill. Its eyes open when the traveler comes near',
  fanneck: 'A grazer with a ring of ears. It shows self.fear (the ears open), self.eating (the head goes down) and self.full (the lights on its side)', nightcup: 'A flower with a drop of food in the middle: self.full. An empty one closes, fills up in fills seconds, and is ripe again when it is full', cart: "An old machine with two eyes and two wheels. wires is 'straight' or 'crossed'. Give it self.left and self.right, and .act(rolling({ width: 1.2 }))", oldlamp: 'A lamp on a bent pole. self.lit runs from 0 to 1',
  dart: 'A thin flyer for swarms, all of it in two surfaces. It leans into its turns', gleaner: 'A small gatherer. If self.loaded is 1, it carries a seed on its back', wick: 'A small animal with a lamp. The flame grows with self.ready, and self.light is the flash', snuffer: 'A hunter of lights on four stilts. It lowers its bell over the nearest of those that it seeks', granary: 'Three towers of mud with lids. self.full says how many of their windows are lit',
  glade: 'An open place under old trees. radius is how wide it is, and the lane to the point from stays free', oldyard: 'A round yard with a wall of stones, and a dish full of reeds behind it', supper: 'A camp, and a traveler who walks to and fro and drops crumbs', undergrowth: 'Two old trees and what grows between them, around a free place', pondside: 'The bank of a pond, in front of a sleeping giant', winter: 'A white plain with stones and the bones of a giant', clearing: 'A clearing between four old trees',
  whirl: 'A seed with one wing that flies by turning around itself', lodger: "A small animal that carries a found house: home is 'shell', 'husk' or 'part'", delver: 'A burrower that holds its crown of feathers into the wind and hides when somebody comes near', sailer: 'A small animal that lies on the water and holds up a sail. It appears only where there is water',
  husk: 'A cast skin, large enough to walk in', nest: 'A warm heap of cut grass with eggs', print: 'A large footprint that has become a pond', offering: 'A place where somebody left something out of respect',
  mast: 'An old machine: a broken mast with cables that vines have climbed', dish: 'An old machine: a great bowl, half sunk, with a pond in it', hull: 'An old machine: the iron arches of something that flew or swam', capsule: 'An old machine: it came down on a cloth, and somebody nests in it', beacon: 'An old machine: a lamp that still blinks', pipes: 'An old machine: pipes with corals on them',
  coneback: 'A heavy grazer with the plates of a pine cone. Give it .act(graze()). { young: 1 } makes a calf', picker: 'A small cleaner that rides on giants. Give it .act(sitOn(\'plate\'))', ember: 'A small animal in the moss that lights up when somebody comes near. With light, a number or a lambda decides how bright it is',
  ribs: 'What is left of a giant: a hall of ribs, with dried skin in some of the gaps', camp: 'A blanket on two poles, a fire and a line with flags', pacer: 'An old machine that stopped in the middle of a step', needle: 'A tall blade of stone with an eye at its top. Its shadow tells the hour',
  stem: 'A stem that is as long, as wide and as bent as its piece. ridges, rough and twist shape its surface', twig: 'A plain stick with a ball at its start, which shows the skeleton of a plant', paddle: 'A thick leaf that stores water', crown: 'A cushion of leaves for the ends of a large tree',
  plume: 'A feather of small leaves', beard: 'Threads that hang from something old', blossom: 'Rings of petals around a glowing heart. They open while the piece grows', bulb: 'A light at the end of a stem', bell: 'A bell with a light inside. Its piece should point down',
  bladder: 'A sac filled with something lighter than air', puff: 'A ball of threads, each with a light at its end', jug: 'A jug with a lid', thorn: 'A thorn that points a little back',
  bone: 'One bone with a knob at its end. A chain draws it as long as its bone', tracks: 'A witness: kit.tracks(name) leaves a mark wherever somebody with this name touches the ground. A foot that slides leaves a smear',
  cistern: 'A tree without leaves that stores water in its trunk. full and bloom run from 0 to 1, and can be lambdas', cushion: 'A cushion of moss. water makes it green, and sugar makes it large', midges: 'A swarm of n midges. many is the share of them that is in the air', depthpost: 'A post with a ring every quarter of a meter, to read how deep the water is',
  jar: 'A glass jar. soil is how wet its earth is, dew how many drops hang on the glass, and broken how much of it is missing', dripper: 'Glasses on a mast, each of which leaks into the next. level({ i }) is how full glass i is', lampflower: 'A flower that water keeps upright. Its sugar is its light',
  cupflower: 'A flower with nectar at the bottom of its cup. cup is how deep that is, in meters', moth: 'A moth in front of a flower. tongue is how long its tongue is, in meters', tuber: 'A plant that keeps sugar below the ground. full says how much, and leaves how large its leaves are, both from 0 to 1', herb: 'A plant that lives for one wet time only. grown and ripe run from 0 to 1',
  tidewalker: 'An animal of the tide line on four long legs. { legs: false } gives the body alone', tideshin: 'The shin of a tidewalker, for legs of your own', tidefoot: 'The foot of a tidewalker, for legs of your own',
  porter: 'A pack animal on six legs. { legs: false } gives the body alone, { load: false } leaves out the load', porterleg: 'The thigh, the shin and the foot of a porter, as a list: legs.leg(...kit.porterleg())',
  ferry: 'An old machine: a ferry that walked. It sleeps with folded legs, and gets up when somebody comes near. { legs: false } gives the body alone, which reads self.awake, from 0 to 1. cues say from where to where on this scale each movement runs', ferryleg: 'The thigh, the shin and the foot of the ferry, as a list: legs.leg(...kit.ferryleg())', gourdmother: 'A giant plant that walks on five arching stems and bears glowing fruit. keep is a list of rules for where a foot may stand',
  stalk: 'A thick green stem with moss, for the bones of something that has grown', greatleaf: 'One large leaf', rootfoot: 'A foot of roots', belly: 'The body of a gourd mother', fruit: 'A small gourd that glows', gourdhead: 'A head with two eyes and two leaves',
  coiler: 'A long animal with scales and fins that lies wound around something. Give it a rail that ends at its neck. look: [10, 24] turns its head by 10 degrees to the side and by 24 degrees down', skull: 'The skull of a giant, 8 meters long. It has no horns: emit yours',
  foundling: 'A body that nobody has seen before, out of one grammar: another seed, another body. Give it to mover(). size makes it larger, and tall stretches its shell', hood: "A shell to live under. form is 'bell', 'dish', 'flask' or 'urn'", shank: 'One piece of an arm, as wide and as bent as its piece. { knobs: false } makes it smooth',
  fin: 'A fan of thin skin between rays', rings: 'A ring of white stones for every meter around a place, so that everybody can see how far somebody has come',
  gill: 'A red fern on both sides of a head. A ponder breathes with it when it is under water', ponderling: 'A young ponder that walks on four short legs, in one skin. { skin: false } leaves it in pieces, { legs: false } lets it lie',
  ponderhead: 'The head of a young ponder with eyes, gills, mouth and throat, for a body of your own', napper: 'A young ponder asleep, with its chin on its tail',
  stranger: 'An animal from a dozen numbers, in one skin. length, belly, head, neck, height, thick, tail, back and folds are in meters, legs is 2, 4, 6 or 8, gills are counted, and color runs from 0 to 4', warmer: 'An old machine that heats a pond. puffs is how many puffs of steam it has',
  gate: 'An old gate: steps of stone blocks with a round iron doorway and a light in it', claw: 'An old machine: an iron arm with three fingers', creeper: 'A soft animal that glides on one foot. The old ones are large and carry a garden', relic: 'An old machine: a ring on legs, with a lit nest in its middle', watcher: 'An old mast with a lamp that looks for somebody', sparks: 'A row of sparks between two points. A lambda returns both points, again for every picture',
  patch: 'One square of an endless ground. In a tile it has the size of the tile', vigil: 'An old machine: a tall mast with a bud of metal leaves, which opens and shines when its state awake is 1', hoop: 'An old machine: a great broken ring, half sunk', strider: 'An old machine: a body on three long legs that stopped in the middle of a step',
  axes: 'Three arrows: red is sideways (x), green is up (y), blue is forwards (z)', land: 'A piece of land, cut out so that its inside shows', drop: 'A drop of water and its way downhill', leaf: 'One leaf', pebbles: 'A small stone',
}

// The modules of the gear.
export const gears = {
  footing: 'A block that was poured where it stands. On top a flange, at its shoulders four eyes for cables', hub: 'A drum that stands on legs. high is how far it is above the ground', leg: 'A leg with a knee. high has to be the same as for its hub, and reach is how far away the foot stands',
  tank: 'It keeps water. A flange above and below, and four pipes at its sides', truss: 'A tower of triangles: height for little weight', coil: 'Wire around a core. It keeps the power of a windy day for the night', bellows: 'Folds of leather between two plates. It gives air', cabin: 'A room, with a lamp in it',
  deck: 'A round floor with a rail, and six pipes in its edge', drum: 'A skin of steel over a ring', halo: 'A wide ring on thin spokes. It feels the weather, and cables can be tied to it', crossbar: 'Two flanges instead of one, and a third in the middle', yoke: 'A fork with a pin. What hangs in it can look anywhere',
  dish: 'It hears. Its plug is a pin, so it needs a yoke', horn: 'An ear for low sounds. Its plug is a pin', organ: 'Pipes on a chest of wind. It gives a voice', vane: 'A wheel of scoops. It gives power, and needs height', signal: 'A lamp that shines every few seconds', neck: 'From a wide flange to a small one', mast: 'A pole with a crossbar, and an eye at each of its ends',
  arm: 'A pipe that leaves a side and turns upwards', cup: 'It drinks the rain', pane: 'A leaf of dark glass that drinks the sun, and gives power', spire: 'A needle for lightning, or for a bird', valve: 'A wheel that a hand could turn', gauge: 'A round face with one hand', ladder: 'It hangs from a side socket and reaches down', cap: 'A lid for a tower that ends here',
  boom: 'A long arm for lifting, with weights at its other end', wheel: 'Buckets on a rim. Its plug is a pin', anchor: 'A block with an eye, for a cable that has to hold', gondola: 'A room for one that hangs from a cable', cable: 'For the spots of between(). It hangs below the straight line by sag', pipe: 'For the spots of between(). It turns only at right angles', strut: 'For the spots of between(): a beam of triangles',
  panel: 'What a grammar draws for a piece that was cut out of a surface', frames: 'The ribs under a skin: gear.frames(skin, { n })',
}
// The plants of flora.
export const plants = {
  posy: 'Stems that fork, with leaves around them and a blossom at every end', jugs: 'Leaves that go on as a thread, and carry a jug at the end of it', candles: 'A column with arms in rings, and a light at the end of every arm', umbel: 'A tall stem, and arms that all start from one point, each with a flower',
  balloon: 'Thin wood, held up by sacs that are lighter than air', rosette: 'Thick leaves around one point, each turned 137.5 degrees from the one before it', chimes: 'A stem that leans over and hangs bells from its lower side', fern: 'Fronds that are rolled up while they are young',
  oldtree: 'A tree with a trunk of five meters, crowns in layers, and roots that arch over the ground',
}

// In the description of a print, words such as gray and dots mean pictures and tones.
function printed(word, isMethod) {
  if (isMethod) { const own = ['press', 'picture'].map(k => registry[k]?.docs[word]).filter(Boolean); return own.length ? { title: `.${word}()`, text: own.join('\n') } : null }
  if (FACTS[word] && !FACTS[word].hidden) return { title: word, text: FACTS[word].doc }
  if (word === 'at') return { title: 'at', text: FACTS['at.x'].doc }
  if (word === 'p') return { title: 'p', text: 'The sliders of the scene: p.size is the value of the slider called size' }
  if (!TOOLS[word]) return null
  const [, title, text] = TOOLS[word].match(/^(.*?\)): (.*)$/); return { title, text: text[0].toUpperCase() + text.slice(1) }
}

// The same for the lambdas of light, air, water and sky.
function lit(word, isMethod, where) {
  if (isMethod) { const text = registry.picture?.docs[word]; return text ? { title: `.${word}()`, text } : null }
  const fact = KNOWS[where][word] ?? (where === 'air' ? KNOWS.haze[word] : null); if (fact) return { title: word, text: fact.doc }
  if (word === 'at' && where !== 'sky') return { title: 'at', text: 'The point that is seen at this pixel: at.x, at.y and at.z, in meters' }
  if (word === 'p') return { title: 'p', text: 'The sliders of the scene: p.hour is the value of the slider called hour' }
  if (word === 'noise') return { title: 'noise(x, y)', text: 'A smooth random number between 0 and 1. It changes over a distance of about 1' }
  if (!LIGHT_TOOLS[word] || word === 'from' && where !== 'sky' || /mirror|bottom/.test(word) && where !== 'water') return null
  const [, title, text] = LIGHT_TOOLS[word].match(/^(.*?\)): (.*)$/); return { title, text: text[0].toUpperCase() + text.slice(1) }
}

// #region meant
// JavaScript only says that a name is not defined, or that something is not a function. Which word of the library, or of this program, is the nearest?
// names are the names of the library, and code is the program.
export function meant({ message = '' }, code = '', names = Object.keys(manual)) {
  const lost = message.match(/^(\w+) is not defined|Can't find variable: (\w+)/), call = message.match(/([\w$]+)\.(\w+)(?:\(\.\.\.\))? is not a function/)
  const answer = (word, words, before = '') => { const near = nearest(word, [...new Set(words)].filter(w => w !== word)); return near && `Did you mean ${before}${near}?` }
  if (lost) {
    const own = [...code.matchAll(/(?:const|let|function)\s+(\w+)|[{(,]\s*(\w+)(?=[^{}()]*[})][^=;]*=>)/g)].map(m => m[1] ?? m[2])
    return answer(lost[1] ?? lost[2], [...own, ...names])
  }
  if (!call) return null
  const [, owner, word] = call, shelf = { kit, gear, flora, Math }[owner]
  if (shelf) return answer(word, Object.getOwnPropertyNames(shelf), `${owner}.`)
  return answer(word, [...Object.values(registry).flatMap(r => [...r.methods, ...r.gives]), ...Object.getOwnPropertyNames(Array.prototype)], '.')
}
// #endregion

export function lookup(word, isMethod, where) {
  const own = KNOWS[where] && lit(word, isMethod, where); if (own) return own
  const print = where === 'press' && printed(word, isMethod); if (print) return print
  if (!isMethod) return manual[word] ? { title: manual[word][0], text: manual[word][1] } : inside[word] ? { title: word, text: inside[word] } : null
  if (gears[word]) return { title: `gear.${word}(${gear[word]?.options ? `{ ${Object.keys(gear[word].options).join(', ')} }` : ''})`, text: gears[word] + (parts[word] ? `\nkit.${word}: ${parts[word]}` : '') }
  if (plants[word]) return { title: `flora.${word}`, text: plants[word] }
  if (parts[word]) return { title: `kit.${word}(${kit[word]?.options ? `{ ${Object.keys(kit[word].options).join(', ')} }` : ''})`, text: parts[word] }
  const owners = Object.values(registry).filter(r => r.docs[word])
  if (!owners.length) return word === 'doc' ? { title: '.doc(…)', text: 'Attach docs, as an object or as a lambda' } : word === 'use' ? { title: '.use(…)', text: 'Add the methods of a fragment' } : null
  return { title: '.' + word + '()', text: owners.map(o => owners.length > 1 ? `${o.kind}: ${o.docs[word]}` : o.docs[word]).join('\n') }
}
