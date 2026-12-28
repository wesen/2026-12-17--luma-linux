// The net of ways, as a table. The ring is the way that anybody sees. Everything in here leaves it: branches that meet it again, spokes to the shell, faint trails, and ways that nothing on the ground speaks of.
// All points are written as [x, z] on the map of the usual island (east, south). If a region lies somewhere else, its ways go along with it. How a line over the land is found stands in trails.js.
//
//   kind    trodden: everybody sees it. trail: faint, it fades out in places. hidden: only a clue tells of it. ride: one does not walk
//   ends    where it begins and ends: on the ring, on another way (its key), or nowhere (null)
//   legs    pieces of it, one behind the other: [word, points, more]
//             land    a line over the land, by the cheapest way. Where it is wet, it gets boards, or stones (wet: 'stones')
//             stones  stones in the water, one step apart. up: how far they look out of it
//             air     boards, a bridge or a stair without ground: [x, z, meters above the land there, or above the land at base]. as: 'boards' | 'bridge' | 'stair'
//             helix   a stair around a middle: at, r, from, to (meters above the land), turn (degrees where it begins), steep
//             cave    a way below the ground: [x, z, height, half of its width], where the height counts from the place at which the way goes below the ground. high: how high its ceiling is
//             (in air, cut and cave a point may also be { by: 'skull', at: [side, up, ahead] }, in the measures of a wonder, or { ledge: [direction, turn, meters outside of its edge, up] })
//             cut     a stair in the rock, with the same heights. fixed: heights above the sea instead. closed: it does not come out anywhere under the sky
//   clue    what one can notice from a trodden way. For a branch: what it promises
//   stay    for a branch: what the ring promises at the same place
//   gift    what is at its end
//   shows   what of it can be seen from afar: [share of the way, meters above it]
//   find    one of the small places (finds.js) that has its home there: [key, [x, z], [x, z] from where one comes]
export const NET = {
  landing: [
    { key: 'beach', kind: 'trodden', title: 'Along the beach', ends: ['ring', 'ring'], legs: [['land', [[6, 159], [-3, 164], [-13, 173]]]],
      clue: 'A single white rib stands in the surf, and the beach leads past it.', stay: 'Between the reeds, lamps hang over boards.' },
    { key: 'strings', kind: 'trodden', title: 'To the harp', ends: ['ring', 'ring'], legs: [['land', [[45, 163], [55, 172], [61, 177], [70, 169], [72, 158], [68, 149]]]],
      clue: 'Something hums on the tongue of sand whenever the wind blows.', stay: 'The way goes straight on into the reeds.' },
    { key: 'keel', kind: 'trail', title: 'Below the keel', ends: ['ring', 'ring'], legs: [['land', [[-15, 171], [-19, 162], [-15, 151], [-24, 144], [-8, 141], [8, 147]]]],
      clue: 'Small prints leave the way and go under the ship.' },
    { key: 'reedside', kind: 'trail', title: 'Around the lagoon', ends: ['ring', 'stones'], legs: [['land', [[32, 149], [51, 134], [51, 113], [43, 92], [22, 84], [-1, 82]]]],
      clue: 'Bent reeds, and behind them the smooth water of the lagoon.' },
    { key: 'pale', kind: 'hidden', shows: [1, 3.4], title: 'Pale stones', ends: ['ring', null], legs: [['stones', [[-60, 155], [-61, 162], [-64, 170], [-65, 173]], { up: .01 }]], find: ['balance', [-65.8, 179]],
      clue: 'Pale patches lie in the water, each one step from the next.', gift: 'a scale on which nothing weighs as much as a stone' },
  ],
  fen: [
    { key: 'singing', kind: 'trodden', title: 'Through the Choir', ends: ['ring', 'ring'], legs: [['land', [[110, 119], [127, 124], [147, 128], [164, 121], [151, 112], [137, 104], [125, 97], [117, 92]]]],
      clue: 'Out in the water stand two rows of stalks, and they sing when one walks between them.', stay: 'The boards go on along the reeds, dry and quiet.' },
    { key: 'islets', kind: 'trail', title: 'From islet to islet', ends: ['ring', 'reedside'], legs: [['land', [[76, 140], [68, 131], [72, 119], [75, 104], [62, 99], [49, 106]], { wet: 'stones' }]],
      clue: 'A stone lies in the water, and a second one behind it.' },
    { key: 'eastshore', kind: 'trail', title: 'Below the wood', ends: ['ring', 'behind'], legs: [['land', [[134, 69], [152, 67], [170, 71], [183, 60], [181, 40]], { wet: 'stones' }]],
      clue: 'Reeds have been pushed apart by somebody broad.' },
    { key: 'pads', kind: 'hidden', shows: [1, 3], title: 'Under the leaves', ends: ['ring', null], legs: [['stones', [[111, 89], [105, 87], [100.6, 85.6], [96.6, 84.5]], { up: .01 }]], find: ['fishing', [88.4, 82.6]],
      clue: 'The leaves on the water lie in a row, and beside each of them is a stone.', gift: 'somebody who fishes where there is no water, with water all around' },
  ],
  forest: [
    { key: 'brook', kind: 'trodden', title: 'Down to the brook', ends: ['ring', 'ring'], legs: [['land', [[149, 52], [138, 45], [136, 30], [132, 12], [130, -8], [129.5, -21], [136, -31], [146, -38]]]],
      clue: 'Below it is dark, and water runs there.', stay: 'Above, light falls between the trunks.' },
    { key: 'behind', kind: 'trail', title: 'Behind the elders', ends: ['ring', 'ring'], legs: [['land', [[153, 32], [168, 34], [181, 40], [187, 18], [187, -6], [185, -27], [168, -41], [148, -44]]]],
      clue: 'A pile of three stones, and moss that has been rubbed off a root.' },
    { key: 'westward', kind: 'trail', title: 'Where the wood gets lighter', ends: ['canopy', 'dry'], legs: [['land', [[107, 13], [97, 12], [88, 3], [82, -9], [71, -15], [62, -32], [60, -43], [70, -50], [80, -58], [87, -70], [96, -83]], { wet: 'stones' }]],
      clue: 'Between the last trunks one sees the pale wall of the shell.' },
    { key: 'log', kind: 'hidden', shows: [.3, 3], title: 'Through the log', ends: ['brook', null], legs: [['land', [[136, 29], [127, 31]]], ['air', [[125, 31.3, .3], [116, 32.2, .3], [107.5, 33, .3]], { as: 'log', wide: 1.7 }], ['land', [[105.5, 33.2], [99, 35]]]], find: ['sleeper', [91.5, 36.8]],
      clue: 'A hollow log lies in the thicket, and at its other end it is bright.', gift: 'a glade that no way leads to, and it breathes' },
    { key: 'crowns', kind: 'hidden', shows: [.5, 1], title: 'Up into the crowns', ends: ['ring', 'canopy'], legs: [['land', [[153, 25], [161, 25], [167.4, 22.6]]], ['air', [[168.6, 21.6, .1], [159.4, 17.9, 7.8], [150, 14.2, 15.2]], { as: 'stair', wide: 1.4, bare: 'trunk' }], ['air', [[150, 14.2, 15.2, 3], [146, 9, 16.2], [139, 1, 15.2, 3], [131, -5, 15.6], [124, -8, 13.4, 3], [114, -5.5, 12.6], [106.5, 0, 13.2], [102.6, 4.1, 14.1], [99.8, 3.5, 13.85]], { as: 'boards', wide: 1.3 }]],
      clue: 'A fallen trunk leans on another one, and its bark is worn in the middle.', gift: 'the whole way again, seen from above' },
  ],
  terraces: [
    { key: 'dry', kind: 'trodden', title: 'Over the dry steps', ends: ['ring', 'ring'], legs: [['land', [[136, -68], [122, -70], [106, -77], [92, -88], [84, -99], [80, -113], [77, -131]]]],
      clue: 'A piece of meadow floats above the highest rim, tied down with ropes.', stay: 'Water runs over the steps, and each pool has a color of its own.' },
    { key: 'sleeping', kind: 'trail', title: 'Around the sleeper', ends: ['ring', 'ring'], legs: [['land', [[113, -127], [123, -128], [138, -129], [150, -117], [151, -100], [137, -90]], { wet: 'stones' }]],
      clue: 'A warm wind comes and goes, as slowly as somebody breathes.' },
    { key: 'headland', kind: 'trail', title: 'Out to the headland', ends: ['ring', 'ring'], legs: [['land', [[60, -124], [58, -142], [54, -166], [72, -164], [86, -150], [95, -133]], { wet: 'stones' }]],
      clue: 'A rag on a branch, bleached by the sun.' },
    { key: 'cap', kind: 'hidden', shows: [.6, 6], title: 'Inside the stalk', ends: ['dry', null], legs: [['land', [[107, -78], [110, -88], [110.4, -91.6]]], ['helix', { at: [110, -96], r: 2, from: .1, to: 19.6, turn: 5, steep: .95, wide: 1.3 }], ['air', [[108.4, -97.2, 19.6], [107.2, -96.7, 20.4], [105.8, -95.8, 21.15], [104.5, -94.6, 21.75]], { as: 'stair', wide: 1.3, base: [110, -96] }]],
      clue: 'In the stalk of the tallest cap are narrow slits, and light comes out of them.', gift: 'a roof above all other caps' },
  ],
  throat: [
    { key: 'cleft', kind: 'trodden', title: 'Down through the cleft', ends: ['ring', 'ring'], legs: [['land', [[33, -124], [40, -134]]], ['cut', [[40, -134, null], [43, -146, 29], [42, -158, 22.6], [36, -169, 16], [29, -176, 10.5], [21, -177.6, 5.5], [15.4, -173.4, 4.4], [12.6, -168.4, 2.6], [11.2, -163.4, .5]], { fixed: true }], ['stones', [[9.6, -162.4], [5, -159.6], [1, -155.4], [-1.6, -152.6]], { up: .2 }]],
      clue: 'A crack in the rock, no wider than a door, and lamps burn at its end.', stay: 'The bridge of roots goes over to the other side, high above the water.' },
    { key: 'rim', kind: 'trail', title: 'Along the rim', ends: ['ring', 'ring'], legs: [['land', [[-24, -130], [-37, -144], [-36, -166], [-29, -182], [-44, -176], [-60, -160], [-76, -150], [-87, -132]]]],
      clue: 'Bent grass leads along the edge, out to where the birds come from.' },
    { key: 'springside', kind: 'trail', title: 'Up the bed of the spring', ends: ['ring', 'ring'], spoke: 'northeast', legs: [['land', [[31, -122], [36, -108], [42, -92], [44, -76], [38, -60], [35, -49], [32, -40]]], ['air', [[31.5, -38.8, .1], { ledge: [138, 0, 5.4, .1] }, { ledge: [138, 0, -1.6] }], { as: 'stair', wide: 1.4 }]],
      clue: 'The stream comes down from the shell, and stones lie in its bed as if somebody had put them there.' },
    { key: 'dripping', kind: 'hidden', shows: [.02, 1.5], title: 'Behind the water', ends: ['ring', 'westward'], legs: [['cave', [[4.6, -104, 0, 1.3], [12, -108, .6, 1.4], [21, -106, 1.6, 2], [29, -99, 3, 5.4], [36, -90, 3.6, 3], [43, -81, 4.6, 1.6], [50, -72, 5.6, 1.5], [55, -62, 6.4, 1.4], [57, -52, 7, 1.5], [57.4, -46, 7.2, 1.5]], { high: 3.2 }], ['land', [[58, -42], [61, -38]]]],
      clue: 'In the passage behind the fall a crack breathes warm air, and specks rise out of it.', gift: 'a lake below the ridge, and a valley that nobody sees from above' },
  ],
  hollow: [
    { key: 'dark', kind: 'trodden', title: 'Around the dark side', ends: ['ring', 'ring'], legs: [['around', [[168, 13, 1.6], [184, 13.4, 1.6], [204, 14.6, 1.6], [222, 16.2, 1.8], [238, 17.2, 3.3], [256, 17.9, 5], [268, 18.3, 6], [282, 18.3, 7.7], [296, 18.4, 9.7], [312, 18.8, 11.7], [328, 19.8, 13.3], [340, 21.5, 14.3]]]],
      clue: 'On the other side a pipe opens in the wall, and wind sings in it.', stay: 'Lamps lead up along the wall, one after the other.' },
    { key: 'hill', kind: 'trail', title: 'Over the hill of roots', ends: ['rim', 'footwest'], legs: [['land', [[-36, -142], [-33, -116], [-33, -100], [-36, -78], [-40, -64], [-52, -52]]]],
      clue: 'Roots as thick as a trunk come out of the ground, and all of them run to the same place.' },
    { key: 'chimney', kind: 'hidden', shows: [.02, 2.5], title: 'Between the roots', ends: ['dark', 'hill'], legs: [['cave', [[-18.5, -68.9, 9.7, 1.2], [-20.8, -67.1, 10.2, 1.2], [-24.2, -65.6, 13, 1.2], [-27.7, -64.7, 16.1, 1.25], [-31.3, -65.3, 19.3, 1.3], [-34.5, -67.1, 22.3, 1.25], [-36.6, -69.8, 24.8, 1.2]], { high: 3, fixed: true }]],
      clue: 'A curtain of roots moves, although there is no wind.', gift: 'the hole in the roof, seen from above' },
  ],
  whorl: [
    { key: 'stones', kind: 'trodden', title: 'Straight ahead', ends: ['ring', null], spoke: 'south', legs: [['land', [[8, 148], [9, 139], [9, 124], [4, 110], [4, 97], [-1, 85], [-5, 70], [-7.4, 56]], { wet: 'stones' }]],
      clue: 'Stones lead over the lagoon, and at the foot of the shell is a dark crack.', stay: 'The way follows the shore, to the lamps between the reeds.' },
    { key: 'crack', kind: 'hidden', shows: [.06, 3.5], title: 'The inside of the Whorl', ends: ['stones', 'ring'], legs: [['cut', [[-7.4, 56, null], [-7, 51, 9.4], [-5, 47.4, 8.9]], { fixed: true }], ['cave', [[-5, 47.4, 8.9, 1.2], [-3.8, 44.6, 8.3, 1.15], [-6, 40.6, 7.3, 1.2], [-8, 36.4, 6.5, 1.6], [-7.6, 31, 6, 3]], { high: 4.6, fixed: true, closed: true }], ['hall', [[-7.6, 31], [-9.5, 20], [-10.6, 6], [-10, -8], [-6, -19], [-1, -26.4]]], ['cave', [[-1, -26.4, 6, 1.7], [-5.6, -29.8, 8.3, 1.4], [-10.4, -33.4, 11.9, 1.3], [-13.7, -36.2, 14.5, 1.15], [-16.9, -39.6, 14.5, 1.1]], { high: 3.2, fixed: true, closed: true }]],
      clue: 'A breath comes out of the foot of the shell, and somebody has left a lamp in the crack.', gift: 'the shell from inside' },
    { key: 'column', kind: 'hidden', shows: [.975, 2], title: 'Up the column', ends: ['crack', 'ring'], legs: [['column', {}]],
      clue: 'In the wall of the second turn is a hole, and its edge is worn like a threshold.', gift: 'a bridge in the dark, 46 meters above the ground' },
    { key: 'footeast', kind: 'trail', title: 'Around the foot, eastwards', ends: ['stones', 'westward'], legs: [['land', [[-4, 62], [16, 62], [40, 52], [57, 34], [62, 8], [69, -10]]]],
      clue: 'Whoever goes here often goes along the wall.' },
    { key: 'footwest', kind: 'trail', title: 'Around the foot, westwards', ends: ['stones', 'ring'], legs: [['land', [[-10, 64], [-28, 60], [-46, 50], [-62, 26], [-64, 4], [-62, -22], [-56, -44], [-68, -42]]]],
      clue: 'Pieces of the shell lie in a row, as far apart as a step.' },
  ],
  yard: [
    { key: 'under', kind: 'trodden', title: 'Below the dish', ends: ['ring', 'ring'], legs: [['land', [[-91.8, -86.5], [-105, -87.9], [-117.4, -88.7], [-131.4, -91.7], [-133.1, -96.4], [-135.8, -103.9]]]],
      clue: 'A bowl of iron keeps out the light, and something drips from its edge.', stay: 'Behind a wall of iron something lifts a stone, and puts it down again.' },
    { key: 'outside', kind: 'trail', title: 'Behind the machines', ends: ['ring', 'ring'], legs: [['land', [[-103.1, -115.2], [-106.8, -119.7], [-107.6, -129.1], [-111.4, -139.2], [-113.5, -144.8], [-117.4, -149.4], [-125.4, -148.3], [-132.6, -143.4], [-145.3, -134.8], [-156.4, -126.0], [-162.1, -113.5], [-161.5, -102.6], [-156.9, -102.6], [-154.4, -96.2]]]],
      clue: 'A torn cable lies in the grass, and it points to the cliff.' },
    { key: 'cable', kind: 'trail', title: 'Along the cable', ends: ['ring', 'valley'], legs: [['land', [[-93, -72], [-102, -58], [-112, -45], [-119, -30]]]],
      clue: 'A cable as thick as an arm lies in the grass, and it goes on and on.' },
    { key: 'cabin', kind: 'hidden', shows: [.9, 2], title: 'Up the leaning mast', ends: ['ring', null], legs: [['land', [[-110.87, -112.06], [-114.8, -119.32], [-115.76, -123.67]]], ['air', [{ by: 'mast', at: [2.19, 0.47, 1.76] }, { by: 'mast', at: [2.65, 1.27, 0.51] }, { by: 'mast', at: [2.52, 2.1, -0.88] }, { by: 'mast', at: [1.82, 2.96, -2.14] }, { by: 'mast', at: [0.67, 3.82, -3.02] }, { by: 'mast', at: [-0.72, 4.68, -3.37] }, { by: 'mast', at: [-2.08, 5.5, -3.13] }, { by: 'mast', at: [-3.15, 6.28, -2.37] }, { by: 'mast', at: [-3.73, 7.04, -1.25] }, { by: 'mast', at: [-3.73, 7.76, -0.03] }, { by: 'mast', at: [-3.17, 8.48, 1.02] }, { by: 'mast', at: [-2.17, 9.19, 1.67] }, { by: 'mast', at: [-0.97, 9.91, 1.78] }, { by: 'mast', at: [0.17, 10.65, 1.3] }, { by: 'mast', at: [0.99, 11.42, 0.31] }, { by: 'mast', at: [1.3, 12.22, -1.01] }, { by: 'mast', at: [1.03, 13.06, -2.39] }, { by: 'mast', at: [0.2, 13.92, -3.57] }, { by: 'mast', at: [-1.03, 14.79, -4.34] }, { by: 'mast', at: [-2.44, 15.64, -4.54] }, { by: 'mast', at: [-3.75, 16.45, -4.15] }, { by: 'mast', at: [-4.71, 17.23, -3.28] }, { by: 'mast', at: [-5.16, 17.97, -2.12] }, { by: 'mast', at: [-5.01, 18.09, -1.58] }, { by: 'mast', at: [-4.62, 18.25, -0.52] }, { by: 'mast', at: [-3.83, 18.44, 0.27] }, { by: 'mast', at: [-2.79, 18.62, 0.67] }, { by: 'mast', at: [-1.66, 18.75, 0.61] }, { by: 'mast', at: [-0.66, 18.83, 0.09] }, { by: 'mast', at: [0.06, 18.82, -0.79] }], { as: 'stair', wide: 1.3, bare: 'iron' }]],
      clue: 'Around the leaning mast winds a stair, and somebody has mended its steps.', gift: 'the whole yard from above, and the shell at eye level' },
  ],
  moor: [
    { key: 'edge', kind: 'trodden', title: 'Along the edge', ends: ['ring', 'ring'], legs: [['land', [[-151, -46], [-171, -36], [-181, -12], [-180, 16], [-168, 38], [-149, 50]]]],
      clue: 'Where the grass ends, the sea begins, a long way down.', stay: 'The needle casts its shadow over a ring of stones.' },
    { key: 'valley', kind: 'trail', title: 'Out of the wind', ends: ['ring', 'ring'], legs: [['land', [[-139, -34], [-119, -28], [-105, -14], [-111, 6], [-121, 24], [-130, 42], [-147, 54]]]],
      clue: 'In the hollow the grass stands still.' },
    { key: 'heath', kind: 'trail', title: 'Down to the shell', ends: ['valley', 'footwest'], legs: [['land', [[-109, 0], [-93, 4], [-79, 10], [-64, 8]]]],
      clue: 'Cairns go down the slope, each in sight of the next.' },
    { key: 'noon', kind: 'hidden', shows: [.16, .8], title: 'Below the noon stone', ends: ['edge', null], legs: [['land', [[-172, 34], [-164, 34]]], ['cave', [[-162, 33, 0, 1.1], [-162.6, 28, -2.9, 1.1], [-165, 23, -5.6, 1.2], [-170, 18, -7, 1.7], [-175.5, 12, -7.4, 4.6], [-183, 9, -8.2, 1.7], [-190, 11, -8.8, 1.5], [-198, 14, -9, 2], [-203.2, 15.6, -9.1, 2.2]], { high: 3 }]],
      clue: 'At noon the shadow of the needle ends on a flat stone, and the grass beside the stone is bent.', gift: 'a window in the cliff, and a wind that plays on it' },
  ],
  sands: [
    { key: 'crest', kind: 'trodden', title: 'Over the crest', ends: ['ring', 'ring'], legs: [['land', [[-92, 110], [-78, 111], [-68, 122], [-68, 138], [-76, 152]]]],
      clue: 'Over the crest runs a furrow, as wide as a cart and as long as a street.', stay: 'White ribs stand in a row like the pillars of a hall.' },
    { key: 'bed', kind: 'trail', title: 'Up the dry bed', ends: ['ring', 'ring'], spoke: 'southwest', legs: [['land', [[-94, 104], [-79, 93], [-62, 80], [-51, 66], [-45, 57], [-36.6, 47.6]]], ['air', [[-35.4, 46, 0], { ledge: [322, 0, 1.4, .05] }, { ledge: [322, 0, -3.4] }], { as: 'stair', wide: 1.8 }]],
      clue: 'Round pebbles in the sand: water has run here once, down from the shell.' },
    { key: 'kites', kind: 'trail', title: 'To the wind side', ends: ['ring', 'ring'], legs: [['land', [[-126, 82], [-139, 95], [-138, 112], [-141, 124], [-130, 132]]]],
      clue: 'Something red stands still in the sky.' },
    { key: 'chalkwall', kind: 'trail', title: 'Under the wall of the moor', ends: ['bed', 'ring'], legs: [['land', [[-64, 81], [-77, 70], [-96, 66], [-116, 70], [-134, 80]]]],
      clue: 'In the shade of the wall the sand is cool, and somebody has sat there.' },
    { key: 'eye', kind: 'hidden', shows: [.35, 1], title: 'In through the eye', ends: ['ring', null], legs: [['land', [[-78, 152], { by: 'skull', at: [0, 0, 18.6] }]],
      ['air', [{ by: 'skull', at: [0, .2, 18] }, { by: 'skull', at: [0, 2.9, 15] }, { by: 'skull', at: [0, 5, 12] }, { by: 'skull', at: [0, 6.7, 9] }, { by: 'skull', at: [0, 8.8, 5.9] }, { by: 'skull', at: [.8, 9.3, 4.8] }], { as: 'stair', wide: 1.3, bare: 'bone' }],
      ['air', [{ by: 'skull', at: [.8, 9.3, 4.8] }, { by: 'skull', at: [2.7, 8, 3.8] }, { by: 'skull', at: [2.2, 6.4, 1.9] }, { by: 'skull', at: [.5, 3.6, -.8] }, { by: 'skull', at: [-.6, .5, -4.2] }], { as: 'stair', wide: 1.2, bare: null }],
      ['cave', [{ by: 'skull', at: [-.6, .5, -4.2], round: 2 }, { by: 'skull', at: [0, .4, -9.4], round: 1.5 }, { by: 'skull', at: [.4, .5, -13], round: 1.3 }, { by: 'skull', at: [2.6, .7, -18.6], round: 4.4 }, { by: 'skull', at: [6, .6, -22], round: 3 }], { high: 3.2, closed: true }]],
      find: ['hand', [-112, 171.5], [-106, 163]],
      clue: 'Green light comes out of an eye of the skull.', gift: 'a spring under the sand, and to whom the iron hand belongs' },
  ],
}
// Islets and heaps that belong to the ways: [x, z, radius, height above the sea]. They rise out of the sea, too.
export const ISLES = { landing: [[-65.5, 178, 8.5, 2.1]], fen: [[90, 83, 7.5, 1.1]], sands: [[-111, 170, 13, 8.6]] }
