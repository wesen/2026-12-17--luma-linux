// The net of ways, as a table. The ring is the way that anybody sees. Everything in here leaves it: branches that meet it again, faint trails, and ways that nothing on the ground speaks of. There are few of them, and they are long.
// All points are written as [x, z] in the valley of the first night (east, south). If a district lies somewhere else, its ways go along with it. How a line over the land is found stands in trails.js.
//
//   kind    trodden: everybody sees it. trail: faint, it fades out in places. hidden: only a clue tells of it
//   ends    where it begins and ends: on the ring, on another way (its key), or nowhere (null)
//   legs    pieces of it, one behind the other: [word, points, more]
//             land    a line over the land, by the cheapest way. Where it is wet, it gets boards, or stones (wet: 'stones'). straight: from point to point as if drawn with a ruler
//             stones  stones in the water, one step apart. up: how far they look out of it
//             air     boards, a bridge or a stair without ground: [x, z, meters above the land there, or above the land at base]. as: 'boards' | 'bridge' | 'stair'
//             helix   a stair around a middle: at, r, from, to (meters above the land), turn (degrees where it begins), steep
//             cave    a way below the ground: [x, z, height, half of its width], where the height counts from the place at which the way goes below the ground. high: how high its ceiling is
//             (in air, cut and cave a point may also be { by: 'signal', at: [side, up, ahead] }, in the measures of a landmark, or { ledge: [direction, turn, meters outside of its edge, up] })
//             cut     a stair in the rock, with the same heights. fixed: heights above the water instead
//   first   it is there on the first night only, because it needs the land as it is there
//   clue    what one can notice from a trodden way. For a branch: what it promises
//   stay    for a branch: what the ring promises at the same place
//   gift    what is at its end
//   shows   what of it can be seen from afar: [share of the way, meters above it]
//   find    one of the small places (finds.js) that has its home there: [key, [x, z], [x, z] from where one comes]
import { wallAlong, CORNER } from './paddies.js'
import { inGorge } from './regions/throat.js'

const field = list => list.map(([u, v]) => [50 + u, 104 + v])
export const NET = {
  landing: [
    { key: 'axis', kind: 'trodden', title: 'Straight ahead', ends: ['ring', null], spoke: 'south', legs: [['land', [[0, 160], [0, 152], [0, 140], [0, 137.5], [.75, 135.5], [.95, 133], [.75, 130.5], [0, 128.5], [0, 120], [0, 100], [0, 80], [0, 66]], { straight: true }]],          // at [0, 133] somebody stands in the middle of it (waiting.js)
      clue: 'A wide wall of earth goes straight through the water, to the Heap.', stay: 'The platform goes on, past the last lamp.' },
  ],
  fen: [
    { key: 'between', kind: 'trail', title: 'Between two fields', ends: ['ring', 'axis'], legs: [['land', field([...wallAlong(2, 44, 28), ...wallAlong(2, 22, -34), [-12, -38], [-34, -38]]), { straight: true }]],
      find: ['post', field([CORNER.at])[0], field([[2, 21]])[0]],
      clue: 'A wall of earth, as wide as one person, goes out between two fields.' },
  ],
  forest: [
    { key: 'above', kind: 'trail', title: 'Above the wood', ends: ['ring', 'ring'], legs: [['land', [[181, -35], [180, -19], [179, 1], [179, 23], [177, 42], [164, 55], [144, 61], [122, 58]]]],
      clue: 'Behind the oldest tree somebody has gone on uphill.' },
  ],
  terraces: [
    { key: 'lower', kind: 'trodden', title: 'The lower lane', ends: ['ring', 'ring'], legs: [['land', [[79.7, -85.3], [74.3, -90.5], [68.6, -94.5], [77.2, -111.5]]]],
      clue: 'A lane goes off between two walls, and in one house there is light.', stay: 'The steps go up, from roof to roof.' },
  ],
  throat: [
    { key: 'upstream', kind: 'trail', title: 'Up the river', ends: ['ring', null], legs: [['land', [[60, -6.6], [48, -6.2], [36, -6.4], [24, -7.4], [14, -8]].map(p => inGorge(...p))]],
      clue: 'The stones beside the water go on upstream, and there it roars.', gift: 'the waterfall from near' },
  ],
  hollow: [
    { key: 'outside', kind: 'trail', title: 'Beside the gates', ends: ['ring', 'ring'], legs: [['land', [[-6, -68], [-24, -70], [-44, -71], [-58, -72], [-69, -82], [-66, -96], [-56, -103]]]],
      clue: 'One can also walk beside the gates. Nobody has done it often.' },
  ],
  whorl: [
    { key: 'east', kind: 'trail', title: 'Around the Heap, along the river', ends: ['axis', 'ring'], legs: [['land', [[8, 65], [30, 58], [50, 44], [63, 22], [66, -2], [62, -26], [48, -44], [32, -54], [17, -60.6], [5, -62.4], [-1, -67.4]]]],
      clue: 'Along the foot of the Heap the ground has been kept free.' },
    { key: 'west', kind: 'trail', title: 'Around the Heap, along the dry river', ends: ['axis', 'dry'], legs: [['land', [[-8, 65], [-30, 60], [-50, 48], [-64, 30], [-74, 14]]]],
      clue: 'On this side it is quite still.' },
  ],
  yard: [
    { key: 'behind', first: true, kind: 'trail', title: 'Behind the School', ends: ['ring', 'ring'], legs: [['land', [[-96, -112], [-104, -140], [-118, -146], [-146, -146], [-150, -128], [-150, -100], [-147, -84]], { straight: true }]],
      clue: 'A narrow way goes around the house. From there one sees the windows of the other side.' },
  ],
  moor: [
    { key: 'upper', kind: 'trodden', title: 'Along the upper rows', ends: ['ring', 'ring'], legs: [['land', [[-155.2, -19.1], [-176.7, -21.7], [-178.0, 0.0], [-177.0, 18.6], [-155.5, 16.3]]]],
      clue: 'A lane goes on up, between the backs of the last ones.', stay: 'The rows go on, all of them the same.' },
  ],
  sands: [
    { key: 'dry', kind: 'trail', title: 'Up the old river', ends: ['ring', 'ring'], legs: [['land', [[-90, 84], [-84, 62], [-80, 38], [-80, 14], [-85, -12], [-98, -34], [-112, -46]]]],
      clue: 'The bed goes on between two banks, pale, and nothing lies in it.' },
  ],
}
// Islets that belong to the ways, on nights where water lies around the districts: { fen: [[x, z, radius, height above the water], …] }.
export const ISLES = {}

