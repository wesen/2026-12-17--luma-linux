// Walls have rooms behind them. What one sees of a room from outside: windows, balconies, steps in front of a door, pipes, a small fan, a number. The wall is always at z = 0 and looks along +z, so a thing is put at the foot of a wall and turned with it.
//   part('house').emit(pane({ lit: 1 }), aloft([[0, 1.1, 0]]))
import { part, asks, aloft, random } from './core.js'
import { Heap, here } from './heap.js'
import { mood } from './dark.js'

// #region pane
// A window. rows and columns of glass, with a frame and a sill. lit: 0 (nobody is there), 1 (somebody is there, and he puts his light out when a stranger makes noise), 2 (a light that stays on).
// sight: what one sees in it: 'plant', 'blind', 'back' (somebody sits there), 'cups', or nothing.
export const pane = asks('rooms.pane', { wide: 1.2, high: 1.4, columns: 2, rows: 2, lit: 0, tint: 'light', sight: null, seed: 1 }, ({ wide: w, high: H, columns, rows, lit, tint, sight, seed }) => {
  const h = new Heap(), a = w / 2, rng = random('pane' + seed), glass = new Heap(), t = .07
  h.box('steel', [-a - .1, -.02, -.3], [-a, H + .1, .07]); h.box('steel', [a, -.02, -.3], [a + .1, H + .1, .07]); h.box('steel', [-a - .1, H, -.3], [a + .1, H + .12, .1]); h.box('stone', [-a - .18, -.12, -.3], [a + .18, 0, .2])
  for (let i = 1; i < columns; i++) h.box('dark', [-a + w * i / columns - .025, 0, -.02], [-a + w * i / columns + .025, H, .03], 'ud'); for (let j = 1; j < rows; j++) h.box('dark', [-a, H * j / rows - .025, -.02], [a, H * j / rows + .025, .03], 'lr')
  const face = lit ? glass : h, kind = lit ? 'print' : 'black'; face.quad(kind, [-a, 0, -.03], [a, 0, -.03], [a, H, -.03], [-a, H, -.03])
  // What stands behind the glass is a black shape in front of the light, so without a light nobody sees it.
  const ink = (...q) => h.quad('black', ...q.map(([x, y]) => [x, y, -.02])); if (lit && sight === 'plant') { for (let i = 0; i < 7; i++) { const x = -.25 * a + rng(-.1, .1), b = rng(-.8, .8), l = rng(.35, .7) * H * .7; ink([x - .02, .16], [x + .02, .16], [x + b * l * .7 + .02, .16 + l], [x + b * l * .7 - .05, .16 + l * .92]) } ink([-.25 * a - .13, 0], [-.25 * a + .13, 0], [-.25 * a + .17, .2], [-.25 * a - .17, .2]) }
  if (lit && sight === 'back') { ink([-.3, 0], [.3, 0], [.24, .5 * H], [-.24, .5 * H]); ink([-.12, .5 * H], [.12, .5 * H], [.13, .74 * H], [-.13, .74 * H]) } if (lit && sight === 'cups') for (const x of [-.3, .22]) { ink([x - .05, .02], [x + .05, .02], [x + .06, .14], [x - .06, .14]) }
  if (sight === 'blind') { const n = Math.round(H / .11), low = rng(.2, .75); for (let i = 0; i < n * low; i++) { const y = H - .06 - .11 * i; h.quad(lit ? 'dark' : 'steel', [-a, y - .07, -.015], [a, y - .07, -.015], [a, y, -.018], [-a, y, -.018]) } }
  const all = part('pane').emit(h.made('frame'), here); if (!lit) return all; void t
  return all.emit(glass.made('glass', { print: { tint, shade: tint, glow: lit > 1 ? mood.lamp(.95) : mood.shy(.8), tone: 'white' } }), here)
})
// #endregion

// #region outside
// A balcony: a slab on two brackets, and a railing. Whoever lives there has left something on it.
export const balcony = asks('rooms.balcony', { wide: 3, deep: 1.1, full: true, seed: 1 }, ({ wide: w, deep: d, full, seed }) => {
  const h = new Heap(), a = w / 2, rng = random('balcony' + seed); h.box('stone', [-a, -.16, -.3], [a, 0, d]); for (const x of [-a * .7, a * .7]) h.beam('steel', [x, -.9, 0], [x, -.16, d * .85], .08); const n = Math.max(3, Math.round(w / .16))
  for (let i = 0; i <= n; i++) h.beam('steel', [-a + .04 + (w - .08) * i / n, 0, d - .05], [-a + .04 + (w - .08) * i / n, 1, d - .05], .022); for (const x of [-a + .04, a - .04]) for (let i = 0; i < 6; i++) h.beam('steel', [x, 0, d * i / 6], [x, 1, d * i / 6], .022); h.beam('worn', [-a, 1, d - .05], [a, 1, d - .05], .05); for (const x of [-a + .04, a - .04]) h.beam('worn', [x, 1, 0], [x, 1, d], .05)
  if (full) { const x = rng(-a * .5, a * .5); h.box('wood', [x - .3, 0, .15], [x + .3, .42, .6]); h.lathe('plate', [x - .1, .42, .38], [0, 1, 0], [[0, .13], [.24, .16], [.24, 0]], 9); h.beam('wood', [-a + .3, 0, .4], [-a + .5, 1.5, .1], .04) } return h.made('balcony')
})
// Three steps up to a door, for a wall that stands on a slope or on a street. high: how high they go.
export const stoop = asks('rooms.stoop', { wide: 1.5, high: .5, steps: 2 }, ({ wide: w, high: H, steps }) => { const h = new Heap(); for (let i = 0; i < steps; i++) h.box('stone', [-w / 2, -.5, -.3], [w / 2, H * (1 - i / steps), .55 + .3 * i], 'd'); return h.made('stoop') })
// A roof of sheet iron above a door.
export const canopy = asks('rooms.canopy', { wide: 1.6, deep: .9 }, ({ wide: w, deep: d }) => { const h = new Heap(); h.folds('plate', [-w / 2, 0, 0], [w / 2, 0, 0], .01, 4); h.quad('plate', [-w / 2, -.16, d], [w / 2, -.16, d], [w / 2, .06, 0], [-w / 2, .06, 0]); h.quad('dark', [w / 2, -.17, d], [-w / 2, -.17, d], [-w / 2, .04, 0], [w / 2, .04, 0]); h.box('steel', [-w / 2, -.2, d - .02], [w / 2, -.13, d + .02]); for (const x of [-w / 2 + .1, w / 2 - .1]) h.beam('steel', [x, -.62, 0], [x, -.16, d * .9], .035); return h.made('canopy') })
// What has been led down a wall: two or three pipes of different width, side by side, with clamps, and one of them ends too early.
export const downpipes = asks('rooms.downpipes', { high: 6.4, count: 3, seed: 1 }, ({ high: H, count, seed }) => { const h = new Heap(), rng = random('pipes' + seed); let x = -.16 * count; for (let i = 0; i < count; i++) { const r = rng(.05, .13), end = i === 1 ? rng(.6, 1.6) : 0, z = r + .05; x += r + .04; const list = [[x, H, z], [x, H * .55, z], [x, H * .55 - .3, z + (i === 0 ? .12 : 0)], [x, end + .2, z + (i === 0 ? .12 : 0)]]; h.pipe('steel', i === 1 ? [...list, [x, end, z + .22]] : [...list, [x, -.1, z + (i === 0 ? .12 : 0)]], r, 7); for (let y = .9; y < H; y += 1.8) h.box('dark', [x - r - .03, y, 0], [x + r + .03, y + .08, z + r * .7]); x += r + .05 } return h.made('downpipes') })
// A box with a fan in it, that once has cooled a room.
export const cooler = asks('rooms.cooler', { seed: 1 }, ({ seed }) => { const h = new Heap(), rng = random('cooler' + seed); h.box('plate', [-.42, 0, .06], [.42, .62, .42]); h.disc('black', [-.1, .31, .425], [0, 0, .001], .24, 14); for (let i = 0; i < 6; i++) h.beam('steel', [-.1 + .24 * Math.sin(i), .31 + .24 * Math.cos(i), .43], [-.1 - .24 * Math.sin(i), .31 - .24 * Math.cos(i), .43], .014); h.lathe('steel', [-.1, .31, .42], [0, 0, 1], [[0, .26], [.02, .26], [.02, .23]], 14); for (const x of [-.32, .32]) h.beam('steel', [x, -.25, 0], [x, 0, .38], .035); h.pipe('dark', [[.3, .1, .06], [.34, -.2, .05], [.3 + rng(-.1, .1), -1.1, .04]], .02, 4); return h.made('cooler') })
// Rungs in a wall, from so far below its foot to its top, and a handle where one arrives. Whoever has fallen into the water can get out again.
export const rungs = asks('rooms.rungs', { high: 4, below: 1 }, ({ high: H, below }) => { const h = new Heap(); for (let y = -below; y < H - .1; y += .32) h.pipe('worn', [[-.22, y, 0], [-.22, y, .16], [.22, y, .16], [.22, y, 0]], .018, 4, false); for (const x of [-.26, .26]) h.pipe('steel', [[x, H - .5, .1], [x, H + .75, .06], [x, H + .75, -.45], [x, H, -.45]], .025, 5, false); return h.made('rungs') })
// The number of a storey, as high as a person, painted on the wall.
export const numeral = asks('rooms.numeral', { text: '4', high: 1.6 }, ({ text, high }) => { const h = new Heap(); h.digits('print', text, [0, 0, .02], [1, 0, 0], [0, 1, 0], high, true); return h.made('numeral') })
// #endregion
void aloft
