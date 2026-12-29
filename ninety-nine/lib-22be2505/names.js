import { asks, fail } from './core.js'
import { readsOf } from './systems.js'
import { asking } from './past.js'


export const QUALITIES = [
  { read: ({ height }) => height, more: 'High', less: 'Low' },
  { read: ({ slope }) => slope, more: 'Steep', less: 'Flat' },
  { read: ({ drift }) => drift, more: 'Lee', less: 'Wind' },
  { read: ({ brook }) => brook, more: 'Dry', less: 'Wet' },
  { read: ({ stones }) => stones.near(5), more: 'Stone' },
  { read: ({ trees }) => trees.far, more: 'Bare' },
  { read: ({ x }) => x, more: 'East', less: 'West', often: 3 },          // these say little, because one of them fits everywhere
  { read: ({ z }) => z, more: 'South', less: 'North', often: 3 },
]
export const GROUNDS = { wood: 'Wood', heath: 'Heath', reeds: 'Marsh', meadow: 'Meadow', rock: 'Cliff', mould: 'Caps', crust: 'Barren' }
const OF_COURSE = { Wood: ['drift', 'trees'], Meadow: ['drift'], Caps: ['drift', 'trees'], Marsh: ['brook', 'height'], Cliff: ['slope'], Landing: ['height'] }
export const DEEDS = { fire: 'Fire', guest: 'Second Raft', bench: 'Bench', garden: 'Berry', parting: 'Farewell' }


function formOf(c, x, z) {
  const { H, K, shore, high } = c, k = K.value(K.cellAt(x, z)); if (shore.at(x, z) < 4.5) { let land = 0, all = 0; for (let a = 0; a < 24; a++) for (const r of [4, 8, 11]) { all++; if (H.at(x + r * Math.sin(a / 24 * 6.2832), z + r * Math.cos(a / 24 * 6.2832)) > 0) land++ } const s = land / all; return s < .42 ? 'Point' : s > .68 ? 'Bay' : 'Shore' }
  return !['wood', 'reeds', 'mould'].includes(k) && H.at(x, z) > high ? 'Hill' : GROUNDS[k] ?? 'Ground'
}
function pointsOf(c, apart = 15) {
  const { H, shore } = c, list = []; for (let q = 0; q < H.v.length; q += 2) { if (!(H.v[q] > .2) || shore.v[q] > 2.6) continue; const [x, z] = H.point(q); let land = 0; for (let a = 0; a < 24; a++) for (const r of [5, 9, 13]) if (H.at(x + r * Math.sin(a / 24 * 6.2832), z + r * Math.cos(a / 24 * 6.2832)) > 0) land++; list.push([land, x, z]) }
  list.sort((a, b) => a[0] - b[0]); const out = []; for (const [land, x, z] of list) if (land < 30 && out.every(p => Math.hypot(p.x - x, p.z - z) > apart)) out.push({ x, z }); return out
}
function heartOf(c, word) { const { K, H } = c, k = K.words.indexOf(word); if (k < 0) return null; let best = null, most = 0; for (let q = 0; q < K.v.length; q += 3) { if (K.v[q] !== k) continue; const [x, z] = H.point(q); let n = 0; for (let a = 0; a < 16; a++) for (const r of [2, 4, 6, 9, 12]) { const X = x + r * Math.sin(a / 16 * 6.2832), Z = z + r * Math.cos(a / 16 * 6.2832); if (Math.abs(X) < H.size / 2 && Math.abs(Z) < H.size / 2 && K.v[K.cellAt(X, Z)] === k) n++ } if (n > most) { most = n; best = { x, z } } } return most > 18 ? best : null }


const BY_HAND = { landing: 'Landing' }, READS = ['height', 'slope', 'shore', 'drift', 'brook', 'kind', 'trees', 'stones', 'hut', 'landing', 'past']
export const naming = asks('naming', { most: 9 }, ({ most }) => ({ reads: READS, make: (all, world) => new Names(all, world, most), print: n => n.toString(), why: (world, at, asked) => { const n = [...world.values.values()].find(v => v instanceof Names); return n ? (asked?.of ? n.list.filter(p => p.name === asked.of) : n.list).map(p => n.why(p.name, world)) : [] } }))
export class Names {
  constructor(all, world, most) {
    const { past } = all; Object.defineProperties(this, { world: { value: world }, given: { value: all } }); this.kind = 'names'; this.list = []; if (!past?.lands) return          // where nobody has ever been, nothing has a name
    const H = all.height, heights = Float32Array.from(H.v).filter(v => v > 0).sort(), c = this.c = { H, K: all.kind, shore: all.shore, high: heights[Math.floor(heights.length * .64)] }; Object.defineProperty(this, 'c', { enumerable: false }); this.#ranks()
    const land = all.landing[0], points = pointsOf(c), taken = p => this.list.some(q => Math.hypot(q.at[0] - p.x, q.at[1] - p.z) < 6), put = (p, year, form, by = null) => { if (p && !taken(p) && this.list.length < most) this.#call(p, year, form, by) }
    for (const e of past.events) { if (e.name === 'lands') put(land, e.year, BY_HAND.landing); else if (e.name === 'parting') { const p = points.filter(p => !taken(p)).sort((a, b) => Math.hypot(a.x - land.x, a.z - land.z) - Math.hypot(b.x - land.x, b.z - land.z))[0]; put(p, e.year, 'Point', e.name) } else if (DEEDS[e.name] && e.name !== 'guest') put(e, e.year, null, e.name) }
    Object.keys(GROUNDS).filter(k => c.K.words.includes(k)).forEach((k, i) => put(heartOf(c, k), i ? 3 : 2, GROUNDS[k])); for (const p of points) put(p, 4, 'Point'); this.list.sort((a, b) => a.year - b.year)
  }
  #ranks() {
    const { H, shore } = this.c, coast = [], inland = []; for (let q = 0; q < H.v.length; q += 7) if (H.v[q] > .2) (shore.v[q] < 4.5 ? coast : inland).push(q); const asks = QUALITIES.map(({ read }) => asking(this.world, this.given, read)), row = (list, ask) => Float64Array.from(list, q => ask(q, H)).sort()
    Object.defineProperties(this, { asks: { value: asks }, rows: { value: { coast: asks.map(ask => row(coast, ask)), inland: asks.map(ask => row(inland, ask)) } } })
  }
  rarest(x, z, form = null) {
    const rows = this.rows[this.c.shore.at(x, z) < 4.5 ? 'coast' : 'inland'], out = []
    QUALITIES.forEach(({ read, more, less, often = 1 }, i) => { const from = readsOf(read)[0]; if (OF_COURSE[form]?.includes(from)) return; const { H } = this.c, v = this.asks[i](H.cellAt(x, z), H), row = rows[i]; if (more) out.push({ word: more, share: often * (1 - lower(row, v) / row.length), from }); if (less) out.push({ word: less, share: often * lower(row, v, true) / row.length, from }) })
    return out.sort((a, b) => a.share - b.share)
  }
  #call(p, year, form, by) {
    const { list, c } = this, f = form ?? formOf(c, p.x, p.z), free = w => !list.some(q => q.name === `${w} ${f}`), all = this.rarest(p.x, p.z, f), one = by ? { word: DEEDS[by], share: 0, from: by } : all.find(q => free(q.word)) ?? { word: 'Other', share: 1, from: 'place' }
    list.push({ name: `${one.word} ${f}`, word: one.word, form: f, at: [p.x, p.z], year, from: one.from, event: !!by, share: one.share })
  }
  of(name) { return this.list.find(q => q.name === name) ?? fail('E746', `nothing here is called '${name}'`, this.list.length ? `There are ${this.list.map(q => q.name).join(', ')}.` : 'Nobody has ever lived here.') }
  why(name, world = this.world) { const p = this.of(name); return { name, kind: 'name', value: true, year: p.year, at: p.at, luck: [], place: false, words: `'${name}' is a name since year ${p.year}.`, because: [p.event ? this.given.past.why(p.from, world, 9, false) : world.lines[p.from] ? world.why(p.from, p.at, 5) : { name: p.from, kind: 'place', because: [], luck: [] }] } }
  toString() { return JSON.stringify(this.list.map(p => [p.name, p.year, p.at])) }
  toJSON() { return this.list }
}
const lower = (row, v, after = false) => { let a = 0, b = row.length; while (a < b) { const m = a + b >> 1; if (after ? row[m] <= v : row[m] < v) a = m + 1; else b = m } return a }


export const SOUNDS = [
  [/ /, '', 'Two words become one'],
  [/([^aeiou])e(?=[^aeiou])/, '$1', 'An e between two consonants is no longer heard'],
  [/([^aeiou])[wh]/, '$1', 'A w or an h after a consonant falls'],
  [/([a-z])\1/, '$1', 'Two equal letters become one'],
  [/([^aeiou])[^aeiou](?=[^aeiou])/, '$1', 'Of three consonants in a row, the middle one falls'],
]
export function wear(name, steps = 1) { let w = name.toLowerCase(); for (let k = 0; k < steps; k++) { const rule = SOUNDS.find(([from]) => from.test(w)); if (!rule) break; w = w.replace(rule[0], rule[1]) } return w.replace(/(^| )[a-z]/g, c => c.toUpperCase()) }
