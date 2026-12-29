// The landmarks of the valley: what one sees from far away, and by which one knows where one is. Each has an outline that one knows again when it is black.
//   FOOT.signal = { room, near, high, … }          how much level ground it needs, from where one sees all of it, and how high it is, in meters
//   SAYS.signal = { title, says }                  what a visitor reads (register.js)
//   MAKE.signal = (w, world, far) => part          the thing itself. Its middle stands on the ground at height 0, and its front looks along z. far: nothing on it has to move
// room: half the side of the level ground. free: it may look in any direction. faces: 'shell' looks at the Heap. on: 'way' stands over a way. stays: it belongs to its district and has been composed with it, so it stands there on every night. All others may stand in another district, wherever they suit.
// Whoever has built one puts it into MAKE. Until then a few black blocks of its size stand there, so that views can be composed.
import { part } from './core.js'
import { Heap } from './heap.js'
import { called } from './register.js'
import * as kit from './kit.js'
import { school, WALLS } from './school.js'
import { WAYMARKS } from './waymarks.js'

// #region feet
export const FOOT = {
  train: { room: 9, near: 22, high: 4, stays: true }, signal: { room: 1.5, near: 18, high: 8 }, waitroom: { room: 6, near: 16, high: 5, stays: true },
  fieldhand: { room: 2.5, near: 30, high: 17, free: true }, grandmother: { stays: true, room: 0, near: 28, high: 38, free: true },
  listener: { stays: true, room: 5, near: 20, high: 11 }, bell: { stays: true, room: 4, near: 18, high: 8 }, paperdoors: { room: 11, near: 28, high: 12 }, smalllight: { room: 1.5, near: 9, high: 3 },
  tenpasttwo: { room: 14, near: 30, high: 13, stays: true }, warden: { room: 4, near: 24, high: 7, faces: 'shell' }, ringing: { room: 2, near: 14, high: 3 },
  ferry: { room: 5, near: 20, high: 4, free: true }, drying: { room: 6, near: 24, high: 14, free: true },
}
const OWN = { train: { title: 'The Last Train', says: 'One car. The light in it goes on in all windows at once.' }, warden: { title: 'The Tall One', says: 'He is of stone like the others, and has the same face. Only he looks at whoever comes.' }, hairfall: { title: 'The Waterfall', says: 'From far away it is water.' } }
export const saysOf = key => { const c = called(key, 'marks'); return c ? { title: c.name, says: c.told } : OWN[key] ?? { title: key, says: '' } }
export const SAYS = new Proxy({}, { get: (_, key) => typeof key === 'string' ? saysOf(key) : undefined })
// #endregion

// #region solid
// What nobody walks through, in the measures of the landmark. box: half as wide and half as deep as its walls, and so many meters ahead of its middle. round: [x, z, radius], for posts and trunks.
const SOLID = {
  signal: { round: [[0, 0, .55]] }, waitroom: { box: [4.1, 2, 0] }, fieldhand: { round: [[0, 0, .4]] }, grandmother: { round: [[0, 0, 5]] }, listener: { box: [3, 3.2, 0] }, bell: { box: [2.85, 3.35, .5] },
  paperdoors: { box: [11, 6.6, -4] }, tenpasttwo: { round: WALLS }, warden: { round: [[0, 0, 1.9]] }, ringing: { box: [.6, .6, 0] }, smalllight: { box: [.7, .6, 0] }, ferry: { box: [4.7, .9, 0] }, drying: { round: [[0, 0, .9]] },
}
// Walls as a row of round posts, close together, because feet know how to go around those: [x, z, radius], …, around [x, z], turned by so many radians. full: and inside of them as well.
export function walled([x, z], turn, [w, d, ahead = 0], full = false, r = .5) {
  const s = Math.sin(turn), c = Math.cos(turn), out = [], a = Math.max(0, w - r), b = Math.max(0, d - r), put = (p, q) => out.push([x + p * c + (q + ahead) * s, z - p * s + (q + ahead) * c, r]), n = Math.max(1, Math.ceil(2 * a / .85)), m = Math.max(1, Math.ceil(2 * b / .85))
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (full || i === 0 || j === 0 || i === n || j === m) put(-a + 2 * a * i / n, -b + 2 * b * j / m); return out
}
export const solidOf = ({ key, at, turn }) => { const q = SOLID[key]; if (!q) return []; const t = turn / 180 * Math.PI, s = Math.sin(t), c = Math.cos(t); return q.box ? walled(at, t, q.box, true) : q.round.map(([a, b, r]) => [at[0] + a * c + b * s, at[1] - a * s + b * c, r]) }
// #endregion

// #region blocks
// Stand-ins: [x0, y0, z0, x1, y1, z1] in meters, and what it is: black, paper (with a light behind it), or red.
const LOOKS = { black: { marks: 'plain', tint: 'stain', shade: 'ink' }, bone: { marks: 'plain', tint: 'foam', shade: 'stone' }, dull: { marks: 'plain', tint: 'wood', shade: 'stain' }, white: { marks: 'plain', tint: 'foam', shade: 'foam', glow: .7 }, lit: { marks: 'plain', tint: 'light', shade: 'light', glow: .8 }, red: { marks: 'plain', tint: 'red', shade: 'red' } }
const blocks = (name, work) => { let made = null; return () => made ??= (h => { work(h); return h.made(name, LOOKS) })(new Heap()) }, box = (h, kind, x0, y0, z0, x1, y1, z1) => h.box(kind, [x0, y0, z0], [x1, y1, z1])
const roof = (h, w, d, y, high, over = .8) => { const a = w / 2 + over, b = d / 2 + over; h.quad('black', [-a, y, b], [a, y, b], [a * .8, y + high, 0], [-a * .8, y + high, 0]); h.quad('black', [a, y, -b], [-a, y, -b], [-a * .8, y + high, 0], [a * .8, y + high, 0]); h.tri('black', [a, y, b], [a, y, -b], [a * .8, y + high, 0]); h.tri('black', [-a, y, -b], [-a, y, b], [-a * .8, y + high, 0]) }
export const MAKE = {
  signal: blocks('signal', h => { box(h, 'black', -.12, 0, -.12, .12, 7.2, .12); box(h, 'black', -.5, 5.9, -.15, .5, 7.6, .15); h.lathe('red', [0, 6.8, .16], [0, 0, 1], [[0, .32], [.03, .32], [.03, 0]], 16) }),
  waitroom: blocks('waitroom', h => { box(h, 'black', -5, 0, -3, 5, .8, 3); box(h, 'black', -5, 2.2, -3, 5, 2.7, 3); for (const x of [-5, -2.6, -.2, 2.2, 4.6]) box(h, 'black', x, .8, -3, x + .4, 2.2, 3); box(h, 'lit', -4.9, .8, -2.7, 4.9, 2.2, 2.7); roof(h, 10, 6, 2.7, 2.1) }),
  fieldhand: blocks('fieldhand', h => { box(h, 'black', -.3, 0, -.3, .3, 13, .3); box(h, 'black', -7, 10.6, -.25, 7, 11.1, .25); h.quad('black', [-2.4, 4.6, .4], [2.4, 4.6, .4], [1.5, 11.4, .3], [-1.5, 11.4, .3]); h.quad('black', [2.4, 4.6, -.4], [-2.4, 4.6, -.4], [-1.5, 11.4, -.3], [1.5, 11.4, -.3]); h.lathe('bone', [0, 11.6, 0], [0, 1, 0], [[0, .5], [.8, 1.5], [2, 1.7], [3, 1.2], [3.3, 0]], 14); h.lathe('black', [0, 14, 0], [0, 1, 0], [[0, 0], [0, 3], [1.4, .9], [2.6, 0]], 14) }),
  grandmother: () => kit.wettree({ hill: true, train: 9, rope: 4.6 }),          // For her sign and for sheets. In the valley the wood itself draws her, with the hill that is her head (regions/forest.js).
  listener: blocks('listener', h => { const x = 2.6; for (const [y0, y1, a, b] of [[0, 4, 0, .8], [4, 7.6, .8, x]]) { h.quad('black', [-3 + a, y0, 3.4 + a], [3, y0, 3.4 + a], [3, y1, 3.4 + b], [-3 + a, y1, 3.4 + b]); box(h, 'black', -3, y0, -3.2, 3, y1, 3.2) } box(h, 'lit', -1.6, 5, 3.6, 1.6, 6.4, 5); h.at({ at: [0, 0, 1.2] }, k => roof(k, 6, 8, 7.6, 3)) }),
  bell: blocks('bell', h => { for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]]) box(h, 'black', x - .16, 0, z - .16, x + .16, 5, z + .16); roof(h, 3.6, 3.6, 5, 2.6, 1.1); h.lathe('black', [0, 2, 0], [0, 1, 0], [[0, .72], [.1, .78], [.9, .66], [1.7, .5], [2, 0]], 16) }),
  // The doors stand in the plane z = 0, and the hall lies behind them.
  paperdoors: blocks('paperdoors', h => { box(h, 'black', -11.6, 0, -10, 11.6, .5, .4); for (const x of [-11, -5.6, -.2, 5.2, 10.6]) box(h, 'black', x, .5, -.3, x + .4, 11.4, .3); box(h, 'white', -10.8, .5, -.2, 10.8, 11.2, 0); for (let i = 1; i < 6; i++) box(h, 'black', -11, .5 + 1.8 * i, -.05, 11, .62 + 1.8 * i, .08); box(h, 'black', -11.6, 11.2, -10, 11.6, 12, .4); box(h, 'black', -11.6, .5, -10, -11, 11.2, 0); box(h, 'black', 11, .5, -10, 11.6, 11.2, 0); h.at({ at: [0, 0, -4.8] }, k => roof(k, 23, 11, 12, 5, 1.8)) }),
  smalllight: blocks('smalllight', h => { box(h, 'black', -.8, 0, -.7, .8, .5, .7); box(h, 'lit', -.6, .5, -.5, .6, 1.5, .5); roof(h, 1.4, 1.2, 1.5, .9, .4) }),
  tenpasttwo: () => school(),          // school.js
  warden: blocks('warden', h => { h.lathe('bone', [0, 0, 0], [0, 1, 0], [[0, 1.9], [.7, 1.9], [.7, 1.3], [4.4, 1.05], [4.7, .5], [5, .95], [6, 1.05], [6.8, .5], [7, 0]], 16); h.quad('red', [-.95, 3.2, 1.2], [.95, 3.2, 1.2], [.8, 4.6, 1.0], [-.8, 4.6, 1.0]) }),
  ringing: blocks('ringing', h => { box(h, 'black', -.55, 0, -.55, .55, .3, .55); box(h, 'lit', -.45, .3, -.45, .45, 2.2, .45); for (const [x, z] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) box(h, 'black', x - .06, .3, z - .06, x + .06, 2.2, z + .06); box(h, 'black', -.6, 2.2, -.6, .6, 2.5, .6) }),
  ferry: blocks('ferry', h => { h.at({ roll: 14 }, k => { k.quad('black', [-1.2, 0, -4.4], [-1.5, 1.1, -5], [-1.5, 1.1, 5], [-1.2, 0, 4.4]); k.quad('black', [1.2, 0, 4.4], [1.5, 1.1, 5], [1.5, 1.1, -5], [1.2, 0, -4.4]); k.quad('black', [-1.2, 0, 4.4], [-1.5, 1.1, 5], [1.5, 1.1, 5], [1.2, 0, 4.4]); k.quad('black', [1.2, 0, -4.4], [1.5, 1.1, -5], [-1.5, 1.1, -5], [-1.2, 0, -4.4]); k.box('black', [-1.2, 0, -4.4], [1.2, .2, 4.4]) }); box(h, 'black', -.1, 0, -3.4, .1, 4, -3.2) }),
  drying: blocks('drying', h => { h.lathe('black', [0, 0, 0], [0, 1, 0], [[0, 1], [2, .5], [9, .3], [14, 0]], 9); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 1 + 4.6 * Math.sqrt((i * .618) % 1), y = 13 - 1.6 * r + 1.2 * Math.sin(5 * i); h.lathe(i % 5 ? 'bone' : 'red', [r * Math.sin(a), y, r * Math.cos(a)], [0, 1, 0], [[0, .62], [.3, .34], [.46, 0]], 9) } }),
}
// Those that waymarks.js has take the place of their blocks. The train is not one of them: it comes and goes (lasttrain.js).
for (const key of ['waitroom', 'signal', 'paperdoors', 'listener', 'fieldhand', 'bell', 'drying', 'ferry', 'ringing', 'smalllight']) MAKE[key] = WAYMARKS[key]
// #endregion
// For the world (world-scene.js): the landmark with this key. Some of them are something else already: a bridge, a fall of water, a field.
export const at = (key, w = null, world = null, far = false) => MAKE[key]?.(w, world, far) ?? part(key)
