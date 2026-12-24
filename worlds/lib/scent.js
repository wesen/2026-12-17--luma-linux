// A field that somebody writes into while the world runs, and that forgets by itself.
import { api, asks, field } from './core.js'
import { clock } from './session.js'

// #region scent
// One cell of the ground: how much was there when somebody last wrote into it, and when that was. Since then, half of it has gone after every fade seconds.
const left = (much, since, fade) => much * 0.5 ** ((clock.now - since) / fade)

function read(s, i, j) {
  const block = blockOf(s, i, j, false), k = slot(i, j)
  return block?.much[k] ? left(block.much[k], block.when[k], s.fade) : 0
}
function write(s, i, j, much) {
  const block = blockOf(s, i, j, true), k = slot(i, j), v = left(block.much[k], block.when[k], s.fade)
  block.much[k] = v + much * (1 - v)             // a share of what is still missing, so that it never goes above 1
  block.when[k] = clock.now
}
// #endregion

// The cells are kept in blocks of 16 by 16, which are made when somebody first writes there. So the ground needs no edge.
// What is written belongs to the world in which it was written: the same program can run twice on one page.
const SIDE = 16, slot = (i, j) => (j & SIDE - 1) * SIDE + (i & SIDE - 1)
function blockOf(s, i, j, make) {
  const world = clock.world ?? s, key = (i >> 4) * 65536 + (j >> 4), last = s.last
  if (last?.world === world && last.key === key) return last.block
  let sheet = s.sheets.get(world)
  if (!sheet) { if (!make) return null; s.sheets.set(world, sheet = new Map()); (world.sheets ??= new Set()).add(sheet) }          // the world knows its sheets, so that it can go back (session.js)
  let block = sheet.get(key)
  if (!block) { if (!make) return null; sheet.set(key, block = { much: new Float32Array(SIDE * SIDE), when: new Float64Array(SIDE * SIDE) }) }
  s.last = { world, key, block }
  return block
}

// The value at a point: a mixture of the four cells around it, the nearer the more.
function at(s, x, z) {
  const u = x / s.cell - .5, v = z / s.cell - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
  return (1 - b) * ((1 - a) * read(s, i, j) + a * read(s, i + 1, j)) + b * ((1 - a) * read(s, i, j + 1) + a * read(s, i + 1, j + 1))
}
// A mark is round. In its middle it is as strong as asked for, and at the edge of its width about half as strong.
function mark(s, { x, z }, much = 1) {
  if (!(much > 0)) return 0
  const c = s.cell, r = (s.wide + c) / 2
  for (let i = Math.floor((x - r) / c); i * c < x + r; i++) for (let j = Math.floor((z - r) / c); j * c < z + r; j++) {
    const far = Math.hypot((i + .5) * c - x, (j + .5) * c - z) / r
    if (far < 1) write(s, i, j, Math.min(1, much) * (1 - far * far))
  }
  if (clock.world) clock.world.marked = true     // while somebody writes on it, the stage draws the ground again
  return much
}

const kind = api('scent', {
  as: 'field',
  start: given => { const s = { ...given, sheets: new WeakMap(), last: null }; return Object.assign(s, { f: (x, z) => at(s, x, z), source: s }) },
  methods: field.methods,
  gives: {
    ...field.gives,
    mark: s => (where, much) => mark(s.source, where, much),
    clear: s => () => { s.source.sheets.delete(clock.world ?? s.source); s.source.last = null },
    fade: s => s.source.fade,
  },
  docs: {
    $: 'A field that animals write into while the world runs. What they write fades. Options: fade (seconds until half of it is left), cell and wide (the side of a cell and the width of a mark, in meters)',
    mark: 'Write at a position: add this share of what is still missing up to 1', clear: 'Forget everything', fade: 'Seconds until half of a mark is left', at: 'How much is there right now, at x, z',
  },
})
export const scent = asks('scent', { fade: 30, cell: .25, wide: .5 }, given => kind({ ...given }))
