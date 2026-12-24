// Palettes of 29 named colors. The first eight come from the Reverie prototype.
// Parts name colors ('moss', 'petal'), so one scene can be printed in any palette.
import { fail, nearest } from './core.js'

export const NAMES = 'sky haze sun far cliff range ridge dark ink bark barkHi lawn turf under deep moss mint water foam stone slate wood stain petal flower red wine straw light'.split(' ')
export const palettes = Object.fromEntries(Object.entries({
  'Spore Reach': '86d2cf fff6d3 fffad8 9dc5b5 77b1a2 437e78 22545a 122e39 101d2a 383249 565068 80ae75 389577 166961 0c444b 96ce92 b8e38b 2c9590 78d7bb e1e4c8 829d8e fff1cd 997369 ffa580 fa6046 b5273d 772644 ffe390 fff4ab',
  'Ultraviolet Dune': 'bb279f ff7146 fff1ab ec8297 b92482 841561 58113f 2d163e 190f28 2b1c36 51254e ffbe65 f8653a d52174 5c1148 ff8f42 ffd88d e43378 ff9148 ffd19a b86675 ffd59b b1376e fff2b9 ff96bc f32181 8e155d ffd677 ffef88',
  'Ash Hollow': '8499b6 fff9ef ffffee bbc8ce 93aeb3 67808d 384f65 202e44 171b2e 343246 535262 9cb9af 629896 395c6a 243d50 79b5a5 a1d8b8 548691 aacdcc d8dfd9 728193 fff4d6 b09286 ffc092 f56a52 b24451 652e49 f6dc9c ffd593',
  'Moss Cathedral': '88af73 fff4a4 fffcca b9ce80 8ca867 59834d 315745 152e31 101e25 323536 625148 a1c948 63a448 247255 12473f 9fc744 daeb72 36847a 9ad778 ece5b8 9ba27a ffe9bc 976d46 fff991 f3cb42 c66925 702c24 fff6a1 ffff76',
  'Lantern Marsh': '15223e 778dab fff3d2 657d9b 415e7d 324066 202f50 111f38 0c1428 242038 35314a 4c8185 2c636f 1b3f5c 122844 519591 7ec8b2 1c4667 458da2 91b5b6 3e5d78 ffd9a1 8a5a53 fff4a6 ff9c47 cd4233 7b2940 ffbe58 ffdf68',
  'Glass Tundra': '7098bc f1f9ff fffced b9cfdd 8cabc8 6485aa 375985 1c335c 111e40 3d486d 5c7099 d1edeb 86b5c9 5984aa 304972 e0feff cdffff 4d8db6 a7f7f2 f4ffff 8fb2c9 fffaff 7493b9 fcffff 82eff8 388ed1 4753a4 ffb695 b9ffff',
  'Coral Sky': 'ef746b ffd59a fff1cd f7bb95 e98172 b25967 833952 422345 281a37 62364b 994858 f7a56a ec7266 b5435e 743755 ff9874 ffc193 a74565 f58c77 ffe9c7 c08471 fff0c8 a65d67 ffeea9 ff965a ea393f 732747 85eee3 fff599',
  'Pollen Noon': 'f3be5c fff8ca fffdef ebd58e b9b878 8c985d 575f4a 2f382f 22202a 493534 785041 eac45d b8a344 76853d 3c5c45 d9c656 fdec79 60a488 bfd984 f9ebc7 b6a579 ffeec0 a2774b ffd392 ff7c33 db4128 822d36 fff18b fffcba',
  //              sky    haze   sun    far    cliff  range  ridge  dark   ink    bark   barkHi lawn   turf   under  deep   moss   mint   water  foam   stone  slate  wood   stain  petal  flower red    wine   straw  light
  'Opal Shallows': '9ec9e8 ffe3d2 fff8e4 d9b9d6 b79cc9 8b78b5 5c5796 2c3065 1a1c40 5a3f73 8a5f94 9fd9c0 5bb9b0 2f8294 1d4f74 7fd6b4 c4f5dc 3fa3b8 b9f0e6 f4e6e0 b79fc0 f7d3c4 a4688f ffb8c9 ff7f8e d64a78 70285f ffe3a3 fff3b8',
  'Vermilion Basin': '8ed3cf f9efcf fff9e0 f0c2a0 e39a7e b96a6c 7c4767 3b2850 221a3a 5b3357 8f4c62 f2a05c e2703f b2464a 6e2f55 f0b45e ffe19a 3d95a0 a6e6d6 fbe3c0 c98f86 ffe9c6 a4556a ffc7a0 ff5a3c c22f3e 6f1e44 ffd06e fff0a6',
  'Night Bloom': '1c1748 5a3f8f ffd9f0 53408c 3f3378 2f2a69 241f55 140f38 0b0826 2b1a4d 4b2c70 2f6f86 1f5575 17396a 120f45 3fb3a0 8ff5d2 1b3a78 4fd0d8 8f86c0 453a80 d9a9d9 6a3b86 ff9de0 ff5fb0 c02f92 5a1a6e ffd36e a8ffe0',
}).map(([name, list]) => [name, Object.fromEntries(list.split(' ').map((hex, i) => [NAMES[i], hex]))]))

// The usual shadow color for each named color.
const SHADOW = { stone: 'slate', slate: 'ridge', moss: 'under', mint: 'moss', lawn: 'turf', turf: 'under', under: 'deep', bark: 'dark', barkHi: 'bark', flower: 'red', red: 'wine', petal: 'flower', straw: 'stain', wood: 'stain', foam: 'water', water: 'deep', light: 'flower', sun: 'petal', haze: 'far', far: 'range', cliff: 'range', range: 'ridge', stain: 'wine' }

const parse = hex => { const n = parseInt(hex, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2) }   // to linear light
export const blend = (a, b, t) => ({ a, b, t })

export function color(value, palette) {
  if (Array.isArray(value)) return value
  if (value?.a !== undefined) { const a = color(value.a, palette), b = color(value.b, palette), t = Math.min(1, Math.max(0, value.t)); return a.map((v, i) => v + (b[i] - v) * t) }
  if (typeof value !== 'string') fail('E160', `a color cannot be ${JSON.stringify(value)}`, `Use a name such as 'moss', a hex color such as '#ff8800', or blend('moss', 'sun', 0.5).`)
  if (value[0] === '#') return parse(value.slice(1))
  if (!(value in palette)) { const near = nearest(value, NAMES); fail('E161', `the palette has no color '${value}'`, near ? `Did you mean '${near}'?` : `It has ${NAMES.join(', ')}`) }
  return typeof palette[value] === 'string' ? parse(palette[value]) : palette[value]          // the palette of an hour that lies between two others holds amounts of light
}
// Two palettes, mixed name by name, for a place that goes over into another one.
export const paletteBetween = (a, b, t) => Object.fromEntries(NAMES.map(n => { const p = color(n, a), q = color(n, b); return [n, p.map((v, i) => v + (q[i] - v) * t)] }))
export function shadowOf(value, palette) {
  if (typeof value === 'string' && SHADOW[value]) return color(SHADOW[value], palette)
  if (value?.a !== undefined) { const a = shadowOf(value.a, palette), b = shadowOf(value.b, palette); return a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, value.t))) }
  const c = color(value, palette), ink = color('ink', palette)
  return c.map((v, i) => v * .34 + ink[i] * .3)
}
