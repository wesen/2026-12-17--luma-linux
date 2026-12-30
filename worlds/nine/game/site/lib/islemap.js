// The islet as a drawing, for the instruments of chapter 27: the colors of its lines and of its ground, a map from above, and a mark for everybody who lives there.
import { signs } from './signs.js'

// Every line of the page has a color, the same in every instrument.
export const LINE = { sea: '#8fd3ea', height: '#ffc04a', shore: '#f0d9a0', slope: '#d9b36c', water: '#59b8d8', brook: '#a5e6dd', wind: '#d9d3ee', chimney: '#c4b8e8', drift: '#ff9cc0', kind: '#b7a8ff', trees: '#7fd6a4', stones: '#c3b8c9', mushrooms: '#ff9b78', hut: '#e8c58a', landing: '#9ccfbd', spring: '#7cc4e8', path: '#dcc9a2', breath: '#ffd9e6', plants: '#a8dc7c', dust: '#ffc2d6', life: '#ff7a6b' }
// The ground, by the words of the map kind: red, green, blue.
export const GROUND = { sea: [122, 190, 208], sand: [246, 214, 140], reeds: [126, 98, 140], wood: [176, 74, 78], heath: [232, 164, 82] }

// The ground of a world from above, as a picture that ui.raster() makes: the words of kind in their colors, lit from the upper left. The rule of kind is asked for every dot, so its borders are smooth.
export function groundOf(ui, world, side = 220) {
  const H = world.get('height'), B = world.get('brook'), D = world.get('drift'), rule = world.lines.kind.rule, cell = world.size / side, e = cell * 1.4, clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  return ui.raster(side, side, (i, j) => { const x = (i + .5) * cell - world.size / 2, z = (j + .5) * cell - world.size / 2, height = H.at(x, z), c = GROUND[rule({ height, brook: B.at(x, z), drift: D.at(x, z) })] ?? [200, 200, 200], lit = height < 0 ? 1 + Math.max(-.45, height * .055) : clamp(1 + (H.at(x + e, z + e) - H.at(x - e, z - e)) * .34 / e, .72, 1.22); return c.map(v => v * lit) })
}

// #region marks
// Black shapes, 48 by 48 units, standing on the lower edge and looking to the left. Those of the kit are cut from their parts (signs.js), these three are drawn by hand.
const fly = (x, y, s) => `M${x} ${y}l${-.7 * s} ${2.4 * s}l${.7 * s} ${1.4 * s}l${.7 * s} ${-1.4 * s}ZM${x - .3 * s} ${y + .7 * s}q${-1.6 * s} ${-3.4 * s} ${-3.8 * s} ${-2.6 * s}q${.6 * s} ${2.6 * s} ${3.8 * s} ${2.6 * s}ZM${x + .3 * s} ${y + .7 * s}q${1.6 * s} ${-3.4 * s} ${3.8 * s} ${-2.6 * s}q${-.6 * s} ${2.6 * s} ${-3.8 * s} ${2.6 * s}Z`
export const marks = {
  ...signs,
  midge: [[10, 14, 1.5], [25, 7, 1.1], [38, 15, 1.6], [18, 27, 1.2], [31, 25, 1.5], [44, 31, 1.1], [8, 39, 1.2], [24, 41, 1.6], [38, 42, 1.2]].map(p => fly(...p)).join(''),
  stalker: 'M.6 39.4C2.6 37.6 4.8 36.4 7.4 35.8L14 31.4L11.8 35.6C13.6 35.6 14.8 33.6 16 31.4C17 29 19 28.4 20.4 29.8C23 32.4 27 32.8 30 31C31.6 28.2 33.8 27.6 35.4 29.4C37.4 31.8 39 33.6 41 33.8C44 34 46.4 31.6 47.8 27.4C47.8 33.4 45.2 36.8 41 36.8C39.6 37 38.6 37.2 38 37.8C39.4 40.6 41 42 40.4 43.8L38.8 47.9L35.2 47.9L37 43.8C35 42 33.2 40.4 32 38.4C31 40.4 32 42.4 31.2 44.2L30 47.9L26.6 47.9L28.4 43.4C27.6 41.4 27 40 26.4 38.6C23.4 39.2 21 39 19 38.4C19.6 41 19.6 42.6 18.6 44L17.8 47.9L14.4 47.9L15.6 43.2C14.8 41.4 14.4 40 14 38.6C12 40.4 10.4 42 8.6 44L6.8 47.9L3.2 47.9L5.8 43C7.4 41 8.8 39.8 9.6 38.6C7 40.4 3.8 41.4 1.4 41.2C.4 40.8 .2 40 .6 39.4Z',
  lurker: 'M1 47.9Q2 43.6 7 43.2L15.4 43.4L6.4 39.6Q7.4 35.4 11.6 33.4Q11.4 26.6 8.4 23.8Q5 24.6 3.6 21.6Q3.4 17.8 7 17.2Q10.8 17.6 10.6 21.4Q13.8 25.4 14 32.2Q17.4 30.6 19.4 27.2L21 30Q23.8 28.6 25.4 24.8L27.2 29.4Q30.4 28.8 32.4 26.6L33 30.4Q37.6 31.4 41 33L43.6 32.2L43 35Q47.4 39.6 47.9 47.9Z',
}
const paths = new Map(), pathOf = name => paths.get(name) ?? paths.set(name, new Path2D(marks[name] ?? 'M8 48A16 16 0 1 1 40 48Z')).get(name)
// One of them on a drawing: at x, y stand the feet, and size is the side of its square. rim draws a border around it, so that it can be seen on any ground.
export function mark(g, name, x, y, size, { color = '#1d1838', rim = null, turned = false, alpha = 1 } = {}) {
  const k = size / 48, p = pathOf(name); g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(turned ? -k : k, k); g.translate(-24, -48); if (rim) { g.lineJoin = 'round'; g.lineWidth = 3.2 / k; g.strokeStyle = rim; g.stroke(p) } g.fillStyle = color; g.fill(p); g.restore()
}
// #endregion
