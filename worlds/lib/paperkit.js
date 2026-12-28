// Paper: the kit that chapter 28 makes. Everything in it is pleated by the same three functions, and that is why it fits together.
import { part, ring, aloft, live, mix, fail } from './core.js'
import { turned, tube, blade, stone, orb } from './shapes.js'
import { sheet, times, polar } from './forms.js'
import { box } from './forge.js'
import { kit } from './kits.js'
import { said, meet } from './bare.js'

// #region hands
// Pleats around an axis make a lantern. line: [radius, height], upwards.
const fold = (line, n = 12, deep = 0.09) => turned(line, { smooth: false })
  .steps(line.length - 1).sides(2 * n).ridges(n, deep).facets()
// Pleats around a point make a fan. arc: how far it is open, in degrees.
const fan = (from, to, arc, n = 14, deep = 0.12) => sheet((u, v) => {
  const [x, , y] = polar((v - 0.5) * arc, mix(from, to, u))
  return [x, y, u * deep * (Math.round(2 * n * v) % 2 ? 1 : -1)]
}, { rows: 1, columns: 2 * n }).facets()
// And one fold along the middle makes a leaf, or a wing.
const leaf = (length, width, curl = 0.8) =>
  blade({ length, width, curl, fold: 0.35 }).steps(4).facets()
// #endregion

// #region pieces
const piece = (name, shape, of) => part(name).shape(shape).matter(of)
const stick = (high, wide = 0.04) => piece('stick',
  tube([[0, 0, 0], [0.02, high / 2, 0], [0, high, 0]], wide).sides(5), 'wood')
const lantern = size => piece('lantern', fold([[0.12, -0.5], [0.34, -0.36],
  [0.42, 0], [0.34, 0.36], [0.12, 0.5]], 9), 'lit').size(size)
// #endregion

// #region house
// A house out of a list of names: storeys from below, and in each of them its front from the left to the right.
// So there is a piece in the middle of every span, a post at both ends, and the next storey begins one storey higher.
const house = ({ storeys = [['doorway', 'pane'], ['pane', 'pane']], sign = false }, measures) => {
  const { span: M, storey: H } = measures, n = storeys[0].length, wide = n * M
  const piece = name => name in PIECES ? things[name]({}, measures) : noPiece(name)
  const middle = i => (i + 0.5) * M - wide / 2          // of piece number i, counted from 0
  // Two pieces deep. A side wall stands at 90 degrees, and the front one span before the middle.
  const sides = [-1, 1].flatMap(s => [-0.5, 0.5].map(k => [s * wide / 2, 0, k * M, 90 * s]))
  const posts = [-1, 1].flatMap(s => [-1, 1].map(k => [s * wide / 2, 0, k * M]))
  const storey = front => front.reduce((all, name, i) => all.emit(piece(name), aloft([[middle(i), 0, M]])), part('storey'))
    .emit(piece('wall'), aloft(sides)).emit(piece('post'), aloft(posts))
    .emit(things.beam({ long: n }, measures), aloft([[0, H, M]]))
  const all = storeys.reduce((all, front, k) => all.emit(storey(front), aloft([[0, k * H, 0]])), part('house'))
    .emit(piece('eaves'), aloft(storeys[0].map((_, i) => [middle(i), storeys.length * H, 0])))
  return sign ? all.emit(piece('sign'), aloft([[M / 2, 0.86 * H, M]])) : all
}
// #endregion
const PIECES = { wall: 1, pane: 1, doorway: 1, post: 1, eaves: 1, sign: 1 }, noPiece = name => fail('E667', `a house has no piece called '${name}'`, `Its front is made of 'wall', 'pane' and 'doorway'.`)

const panel = (m, from, to) => sheet((u, v) => [m * (v - 0.5), mix(from, to, u), 0.06 * (Math.round(8 * v) % 2)], { rows: 1, columns: 8 }).facets()

// #region paper
const things = {
  lanterntree: () => part('lanterntree')
    .emit(piece('trunk', fold([[2.6, -1], [1.3, 3], [0.8, 12], [0.5, 26]], 9, 0.14), 'wood'))
    .emit(piece('roof', fold([[7, 0], [3.6, 1.3], [0, 2.4]], 22, 0.07), 'red')
      .size(({ i }) => [1, 0.82, 0.9, 0.66, 0.7, 0.42][i]).tilt(({ i }) => i % 2 ? 8 : -8),
    aloft([[-3.2, 13, 1, 0], [4.4, 15.5, -1, 60], [-2.6, 18.6, -1, 140], [2.8, 20.8, 1.4, 220], [-1, 23.4, 0.6, 300], [0.4, 25.8, 0, 0]]))
    .emit(lantern(1.5), aloft(Array.from({ length: 15 }, (_, i) => [...polar(137.5 * i, 1.4 * Math.sqrt(i + 1), 10.5 + 0.85 * i)]))),
  whale: () => part('whale').lift(live(({ t }) => 0.8 * Math.sin(t / 3)))
    .emit(piece('body', fold([[0.06, -7.5], [0.5, -6], [1.7, -3], [2.3, 0], [2.1, 3], [1.3, 5.4], [0.1, 6.6]], 12), 'pale').tilt(90))
    .emit(piece('fin', leaf(4.6, 1.9, 0.5), 'warm').turn(({ i }) => i ? 100 : -100).tilt(live(({ t }) => 80 + 14 * Math.sin(0.8 * t))), aloft([[0, -0.6, 2], [0, -0.6, 2]]))
    .emit(piece('tail', leaf(3, 1.6, 0.3), 'warm').turn(({ i }) => i ? 150 : -150).tilt(84), aloft([[0, 0, -7], [0, 0, -7]])),
  fangate: () => part('fangate').lift(0.6)
    .emit(piece('fan', fan(4.6, 7.8, 200, 26, 0.45), 'red')).emit(piece('rim', fan(4, 4.7, 200, 26, 0.3), 'warm')),
  accordion: () => piece('accordion', sheet((u, v) => [2 * u - 1, 0.1 + 1.2 * Math.sin(Math.PI * v) + (Math.round(28 * v) % 2 ? 0.13 : 0), 9.4 * (v - 0.5)], { rows: 1, columns: 28 }).facets(), 'white'),
  lanternhouse: () => part('lanternhouse')
    .emit(piece('wall', fold([[1.3, -0.3], [1.75, 0.5], [1.75, 1.9], [1.3, 2.6]], 10, 0.06), 'lit').glow(0.6))
    .emit(piece('roof', fold([[2.7, 0], [1.2, 0.9], [0.12, 2]], 16), 'red').lift(2.4))
    .emit(piece('door', box({ width: 0.7, height: 1.3, depth: 0.1 }), 'wood').lift(0.1).push(1.7)),
  fir: () => part('fir').emit(stick(5.4, 0.13)).emit(piece('skirt', fold([[1.9, 0], [1.1, 0.7], [0.1, 2.2]], 11, 0.13), 'green')
    .size(({ i }) => 1 - 0.21 * i), aloft([0, 1, 2, 3].map(i => [0, 1.1 + 1.25 * i, 0, 17 * i]))),
  balltree: () => part('balltree').emit(stick(4, 0.1)).emit(piece('ball', fold([[0.1, -1.5], [1.1, -1.1], [1.6, 0], [1.1, 1.1], [0.1, 1.5]], 13, 0.1), 'red').lift(4.8)),
  fans: () => part('fans').emit(piece('fan', fan(0.1, 1.15, 150, 9, 0.1), 'green').tilt(({ i }) => 17 * i - 12), aloft([[0, 0, 0, 20], [0.35, 0, 0.2, 100], [-0.3, 0, 0.25, -50]])),
  tulips: () => part('tulips').emit(stick(0.6, 0.015).emit(piece('bloom', fold([[0.02, 0], [0.12, 0.08], [0.17, 0.24]], 5, 0.2), 'red').lift(0.58))
    .tilt(({ rng }) => rng(-9, 9)).size(({ rng }) => rng(0.7, 1.2)), ring(4, { radius: 0.22 })),
  tuft: () => part('tuft').emit(piece('blade', leaf(0.42, 0.1), 'green').tilt(({ rng }) => rng(10, 50)), ring(6, { radius: 0.04 })),
  crumple: () => piece('crumple', stone({ width: 2.1, height: 1.6, depth: 1.8, cuts: 40, soft: 0, block: 2.2 }).steps(2).facets(), 'white').lift(-0.15),
  sheets: () => part('sheets').emit(piece('page', box({ width: 1, height: 0.05, depth: 0.8, edge: 0.01 }), 'white').turn(({ rng }) => rng(-14, 14)), aloft([[0, 0, 0], [0, 0.06, 0], [0, 0.12, 0]])),
  lampion: () => part('lampion').emit(piece('pole', tube([[0, -0.1, 0], [0, 1.4, 0], [0, 2.2, 0.12], [0, 2.3, 0.5]], 0.035).sides(5), 'wood')).emit(lantern(0.75), aloft([[0, 1.86, 0.52]])),
  drop: () => part('drop').emit(stick(1.2, 0.01).tilt(180)).emit(lantern(0.5), aloft([[0, -1.4, 0]])),
  drum: () => piece('drum', fold([[0.4, 0], [0.3, 0.23], [0.4, 0.46], [0, 0.47]]), 'red'),
  boat: () => piece('boat', sheet((u, v) => { const s = 2 * u - 1, e = Math.abs(2 * v - 1); return [0.34 * s * (1 - e), 0.05 + 0.34 * Math.abs(s) + 0.22 * e * e, 1.7 * (v - 0.5)] }, { rows: 2, columns: 4 }).facets(), 'white').emit(piece('sail', fan(0, 0.5, 60, 2, 0), 'warm').lift(0.1)),
  cranes: () => part('cranes').emit(part('crane').follow(live(({ t, i }) => polar(137.5 * i + 17 * t, 2 + 3 * (i * 0.618 % 1), 1.4 + 4 * (i * 0.755 % 1) + 0.3 * Math.sin(t + i)))).turn(live(({ t, i }) => 137.5 * i + 17 * t + 90))
    .emit(piece('wing', leaf(0.34, 0.17, 0.3), 'white').turn(({ i }) => i ? 90 : -90).tilt(live(({ t, up }) => 70 + 30 * Math.sin(6 * t + up.i))), times(2)).emit(piece('neck', leaf(0.3, 0.06, -0.6), 'red').tilt(60)), times(26)),
  mouse: () => part('mouse').lift(live(c => 0.5 * said(c, 'out', 1) - 0.5)).emit(piece('coat', fold([[0.24, 0], [0.05, 0.5]], 7, 0.16), 'warm')).emit(piece('ear', leaf(0.3, 0.12, 0.3), 'white').tilt(20).turn(({ i }) => i ? 70 : -70), aloft([[0, 0.42, 0], [0, 0.42, 0]])),
  walker: () => part('walker').emit(piece('cloak', fold([[0.34, 0], [0.16, 0.7], [0.08, 0.86]], 9, 0.13), 'red')).emit(piece('hat', fold([[0.46, 0], [0.05, 0.24]], 14), 'white').lift(0.94)).emit(piece('head', orb({ size: 0.2 }), 'wood').lift(0.84))
    .emit(stick(1.5, 0.016).emit(lantern(0.32), aloft([[0.16, 1.3, 0.1]])), aloft([[0.36, 0, 0]])),
  // Seven pieces for houses. m is the span, from one post to the next, and h the height of a storey. A piece stands on its middle, and its front looks along z.
  wall: (_, { span: m, storey: h }) => piece('wall', panel(m, 0, h), 'white'),
  pane: (_, { span: m, storey: h }) => part('pane').emit(piece('wall', panel(m, 0, 0.36 * h), 'white')).emit(piece('wall', panel(m, 0.8 * h, h), 'white')).emit(piece('light', box({ width: m, height: 0.44 * h, depth: 0.03, edge: 0.005 }), 'lit').lift(0.36 * h).push(-0.08))
    .emit(piece('bar', box({ width: 0.05, height: 0.46 * h, depth: 0.09, edge: 0.01 }), 'wood').lift(0.35 * h), aloft([-0.5, -0.17, 0.17, 0.5].map(x => [x * (m - 0.05), 0, 0]))).emit(piece('sill', box({ width: m, height: 0.07, depth: 0.2, edge: 0.01 }), 'red').lift(0.34 * h)),
  doorway: (_, { span: m, storey: h }) => part('doorway').emit(piece('wall', panel(m, 0.78 * h, h), 'white')).emit(piece('light', box({ width: m, height: 0.78 * h, depth: 0.03, edge: 0.005 }), 'lit').glow(0.5).push(-0.5)).emit(piece('jamb', box({ width: 0.1, height: 0.8 * h, depth: 0.16, edge: 0.01 }), 'wood'), aloft([[0.05 - m / 2, 0, 0], [m / 2 - 0.05, 0, 0]]))
    .emit(piece('cloth', sheet((u, v) => [(m / 2 - 0.12) * (v - 0.5), -0.34 * h * u, 0.05 * (Math.round(6 * v) % 2)], { rows: 1, columns: 6 }).facets(), 'red').lift(0.79 * h), aloft([[-m / 4 + 0.03, 0, 0.02], [m / 4 - 0.03, 0, 0.02]])),
  post: (_, { storey: h }) => piece('post', box({ width: 0.12, height: h, depth: 0.12, edge: 0.01 }), 'wood'), beam: ({ long = 1 }, { span: m }) => piece('beam', box({ width: long * m + 0.12, height: 0.12, depth: 0.16, edge: 0.01 }), 'wood').lift(-0.06),
  eaves: (_, { span: m }) => piece('eaves', sheet((u, v) => { const s = 2 * u - 1, z = s * (m + 0.45); return [m * (v - 0.5), 0.95 * m * (1 - Math.abs(s)) ** 1.25 - 0.16 + 0.07 * (Math.round(8 * v) % 2), z] }, { rows: 8, columns: 8 }).facets(), 'red'),
  stairs: ({ steps = 8 }, { span: m, storey: h }) => piece('stairs', sheet((u, v) => { const k = Math.round(2 * steps * v); return [m * (u - 0.5), Math.ceil(k / 2) * h / 2 / steps, -Math.floor(k / 2) * m * 1.6 / steps] }, { rows: 1, columns: 2 * steps }).facets(), 'white'),
  house,
  sign: () => part('sign').emit(piece('arm', box({ width: 0.04, height: 0.04, depth: 0.7, edge: 0.005 }), 'wood').push(0.35)).emit(lantern(0.62).lift(-0.36).push(0.62)),
  // Inside a house. A room is a floor with three walls, and in one of them is a round window.
  screens: () => part('screens').emit(piece('floor', box({ width: 7.4, height: 0.12, depth: 5.7, edge: 0.01 }), 'mat').lift(-0.12))
    .emit(piece('screen', sheet((u, v) => [7.4 * (v - 0.5), 3.1 * u, Math.round(28 * v) % 2 ? 0.12 : 0], { rows: 1, columns: 28 }).facets(), 'wallpaper').push(-2.8))
    .emit(piece('side', sheet((u, v) => [5.5 * (v - 0.5), 3.1 * u, Math.round(20 * v) % 2 ? 0.12 : 0], { rows: 1, columns: 20, where: ({ at }) => Math.hypot(at.x - 0.4, at.y - 1.5) > 0.01 }).facets(), 'wallpaper').turn(90).follow([-3.68, 0, 0]))
    .emit(piece('moon', fan(0, 0.78, 360, 16, 0.02), 'moonlit').turn(90).follow([-3.5, 1.65, -0.4])).emit(piece('sill', fan(0.78, 0.94, 360, 16, 0.05), 'red').turn(90).follow([-3.48, 1.65, -0.4]))
    .emit(piece('side', sheet((u, v) => [2.6 * (v - 0.5), 3.1 * u, Math.round(10 * v) % 2 ? 0.12 : 0], { rows: 1, columns: 10 }).facets(), 'wallpaper').turn(-90).follow([3.68, 0, -1.5]))
    .emit(piece('lintel', box({ width: 0.14, height: 0.8, depth: 1.9, edge: 0.01 }), 'wallpaper').follow([3.68, 2.3, 0.72])).emit(piece('side', sheet((u, v) => [1.1 * (v - 0.5), 3.1 * u, Math.round(4 * v) % 2 ? 0.12 : 0], { rows: 1, columns: 4 }).facets(), 'wallpaper').turn(-90).follow([3.68, 0, 2.2])),
  lowtable: () => piece('lowtable', fold([[0.42, 0], [0.34, 0.2], [0.9, 0.36], [0.92, 0.4], [0, 0.4]], 16, 0.05), 'red'),
  mat: () => part('mat').emit(piece('mat', box({ width: 1.05, height: 0.12, depth: 2.05, edge: 0.03 }), 'white')).emit(piece('blanket', sheet((u, v) => [1.16 * (u - 0.5), 0.14 + (Math.round(12 * v) % 2 ? 0.05 : 0), 1.35 * v - 0.32], { rows: 1, columns: 12 }).facets(), 'warm')).emit(piece('pillow', fold([[0.1, -0.34], [0.14, -0.3], [0.15, 0.3], [0.1, 0.34]], 6), 'red').turn(90).tilt(90).follow([0, 0.26, -0.72])),
  box: () => part('box').emit(piece('case', box({ width: 0.9, height: 0.62, depth: 0.55, edge: 0.02 }), 'wood')).emit(piece('lid', box({ width: 0.96, height: 0.1, depth: 0.6, edge: 0.02 }), 'red').lift(0.62)).emit(piece('strap', box({ width: 0.12, height: 0.73, depth: 0.63, edge: 0.01 }), 'warm')),
  shelf: () => part('shelf').emit(piece('board', box({ width: 1.3, height: 0.05, depth: 0.42, edge: 0.01 }), 'wood').lift(({ i }) => 0.12 + 0.46 * i), times(4)).emit(piece('post', box({ width: 0.05, height: 1.62, depth: 0.42, edge: 0.01 }), 'wood').follow(({ i }) => [i ? 0.65 : -0.65, 0, 0]), times(2))
    .emit(piece('scroll', fold([[0.05, 0], [0.055, 0.34]], 6), 'white').tilt(90).follow(({ i }) => [-0.5 + 0.13 * (i % 5), [0.24, 0.7, 1.16][Math.floor(i / 5)], -0.16]), times(13)),
  cushion: () => piece('cushion', fold([[0.3, 0], [0.4, 0.09], [0.3, 0.2], [0, 0.22]], 11), 'warm'),
  bowl: () => piece('bowl', fold([[0.05, 0], [0.12, 0.13], [0.09, 0.1], [0, 0.04]], 7, 0.06), 'white'),
  pot: () => part('pot').emit(piece('body', fold([[0.1, 0], [0.19, 0.1], [0.12, 0.24], [0.04, 0.27], [0, 0.32]], 8), 'red')).emit(piece('spout', leaf(0.2, 0.05, -0.5), 'red').tilt(50).push(0.12).lift(0.1)),
  floorlamp: () => part('floorlamp').emit(stick(1.5, 0.025)).emit(piece('foot', fold([[0.22, 0], [0.03, 0.1]], 7), 'wood')).emit(piece('shade', fold([[0.24, -0.3], [0.32, 0], [0.24, 0.3]], 10), 'lit').lift(1.45)),
  sandals: () => part('sandals').emit(piece('sandal', leaf(0.3, 0.13, 0.15), 'wood').tilt(86), aloft([[-0.09, 0.01, 0, 4], [0.09, 0.01, 0.05, -9]])),
  umbrella: () => part('umbrella').emit(stick(1.05, 0.018)).emit(piece('cloth', fold([[0.03, 0], [0.09, 0.4], [0.05, 0.72]], 8, 0.2), 'red').lift(0.25)),
}
const night = { sky: '1e2c58', haze: '6b6fa6', sun: 'ffe6bd', far: '4d5a94', cliff: '55609c', range: '35427a', ridge: '26315f', dark: '141a38', ink: '0e1229', bark: '2a2644', barkHi: '4a4170', lawn: '3d4d85', turf: '334276', under: '27336a', deep: '16204c', moss: '3b8f8c', mint: 'a5dcc6', water: '2b4d8f', foam: 'f3e9dc', stone: 'cfc9d8', slate: '7f86b5', wood: 'b98f86', stain: '5a3f5e', petal: 'ffc39a', flower: 'ff8463', red: 'd9484f', wine: '7a2650', straw: 'ffd592', light: 'ffeeb0' }
const morning = { sky: 'a9cfe0', haze: 'fdf0dd', sun: 'fffaf0', far: 'dcd3dc', cliff: 'efe3d6', range: 'b9aec6', ridge: '8a7fa3', dark: '3b3357', ink: '231f3d', bark: '5b4a63', barkHi: '8a7387', lawn: 'f7ecdc', turf: 'e8d8c8', under: 'b3a3bd', deep: '6f6896', moss: '6fb7a6', mint: 'c4e6d2', water: '6fb0cf', foam: 'fffaf0', stone: 'f3e9dc', slate: 'b9b0cb', wood: 'd9a98c', stain: '8f5f6b', petal: 'ffcf9f', flower: 'ff7a5c', red: 'd8404e', wine: '8a2450', straw: 'ffd98f', light: 'fff3c4' }
export const paper = meet(kit('Paper').says('A world that has been pleated out of sheets, with lights in it.')
  .measures({ span: 1.4, storey: 2.8 })
  .materials({
    white: { tint: 'foam', shade: 'slate' }, pale: { tint: 'foam', shade: 'slate', fade: 'petal', glow: 0.28 }, warm: { tint: 'petal', shade: 'flower', fade: 'straw' }, red: { tint: 'flower', shade: 'red', fade: 'petal' },
    green: { tint: 'moss', shade: 'under', fade: 'mint' }, wood: { tint: 'stain', shade: 'ink' },
    mat: { tint: 'straw', shade: 'stain' }, wallpaper: { tint: 'stone', shade: 'slate', fade: 'petal' }, moonlit: { tint: 'light', shade: 'sun', glow: 0.8 }, lit: { tint: 'petal', shade: 'flower', fade: 'light', glow: 0.75 },
  })
  .things(things)
  .roles({ landmark: 'lanterntree', giant: 'whale', gate: 'fangate', bridge: 'accordion', dwelling: 'lanternhouse', tree: { fir: 3, balltree: 1 }, bush: 'fans', herb: 'tulips', cover: 'tuft', rock: 'crumple', step: 'sheets', lamp: 'lampion', hanging: 'drop', seat: 'drum', trace: 'boat', swarm: 'cranes', shy: 'mouse', guest: 'walker', room: 'screens', table: 'lowtable', bed: 'mat', chest: ['box', 'shelf'], cup: 'bowl' })
  .about({
    lanterntree: { says: 'A tree with a roof for every storey, and lanterns below the roofs.', tags: ['plant', 'old'], front: null }, whale: { says: 'It drifts over the valley and folds its fins.', tags: ['animal'], on: 'air', front: 0 },
    fangate: { says: 'A fan that stands open above the way.', tags: ['made'], front: 0 }, accordion: { says: 'A bridge that one could push together.', tags: ['made'], on: 'water', front: 0 }, lanternhouse: { says: 'A lantern with a roof and a door.', tags: ['house'], front: 0 },
    fir: { says: 'Four pleated skirts on a stick.', tags: ['plant'], front: null }, balltree: { says: 'A ball of pleats on a stick.', tags: ['plant'], front: null }, fans: { says: 'Three green fans in the ground.', tags: ['plant'], front: null },
    tulips: { says: 'Four red cups on wires.', tags: ['plant'], front: null }, tuft: { says: 'Six folded blades.', tags: ['plant'], front: null }, crumple: { says: 'A sheet that somebody has thrown away.', tags: ['stone'], front: null }, sheets: { says: 'Three sheets, one on the other.', tags: ['stone'], front: null },
    lampion: { says: 'A lantern on a bent stick.', tags: ['made'], front: 0 }, drop: { says: 'A lantern on a thread.', tags: ['made'], on: 'ceiling', front: null }, drum: { says: 'A pleated stool.', tags: ['furniture'], front: null },
    boat: { says: 'Somebody has folded it and left it here.', tags: ['lost'], stands: true, front: 0 }, cranes: { says: 'Folded birds that fly in circles.', tags: ['animal'], on: 'air' }, mouse: { says: 'It looks out of the ground when it is quiet.', tags: ['animal'], front: 0 }, walker: { says: 'A guest in a pleated cloak.', tags: ['person'], front: 0 },
    wall: { says: 'A piece of wall, one span wide.', tags: ['piece'], front: 0 }, pane: { says: 'A piece of wall with a lit window.', tags: ['piece'], front: 0 }, doorway: { says: 'A piece of wall with a door and two cloths.', tags: ['piece'], front: 0 }, post: { says: 'It stands where two pieces meet.', tags: ['piece'], front: null },
    beam: { says: 'It lies on the pieces below and carries those above.', tags: ['piece'], front: 0 }, eaves: { says: 'A piece of roof, one span wide.', tags: ['piece'], on: 'air', front: 0 }, stairs: { says: 'Half a storey in eight steps.', tags: ['piece'], front: 0 }, sign: { says: 'A lantern on an arm.', tags: ['piece'], on: 'wall', front: 0 }, house: { says: 'It is a list of names: two storeys, each with two pieces side by side.', tags: ['house'], front: 0 },
    screens: { says: 'A room: a floor, three walls and a round window.', tags: ['room'], front: 0 }, lowtable: { says: 'A round table that one sits around on the floor.', tags: ['furniture'], front: null }, mat: { says: 'A bed for one, with a pillow.', tags: ['furniture'], front: 0 }, box: { says: 'It has a strap, so that it can travel.', tags: ['furniture'], front: 0 },
    shelf: { says: 'A shelf for scrolls.', tags: ['furniture'], front: 0 }, cushion: { says: 'One sits on it, on the floor.', tags: ['furniture'], front: null, fits: { high: 0.22 } }, bowl: { says: 'It fits into two hands.', tags: ['vessel'], front: null }, pot: { says: 'It has a spout, and it is for tea.', tags: ['vessel'], front: 90, fits: { high: 0.32 } },
    floorlamp: { says: 'A shade on a stick.', tags: ['furniture'], front: null, fits: { high: 1.75 } }, sandals: { says: 'Somebody is at home.', tags: ['lost'], front: 0, fits: { high: 0.04 } }, umbrella: { says: 'It has dried since yesterday.', tags: ['lost'], front: null, fits: { high: 1.06 } },
  })
  .light({ 7: p => p.palette(morning).mist(0.5), 13: p => p.palette(morning).mist(0.25), 20: p => p.palette(night).mist(0.32) }, 20)
  .ground({ soil: { kind: 'stone', tint: 'lawn', light: 'cliff', shade: 'under' }, rock: { kind: 'beds', tint: 'cliff', light: 'stone', shade: 'ridge', stain: 'cliff' }, way: 'slate' }))
// #endregion
