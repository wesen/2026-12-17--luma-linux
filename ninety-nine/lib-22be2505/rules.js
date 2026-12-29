import { fail, kindOf, stateOf, clamp } from './core.js'
import { Table } from './systems.js'
import { growingSlowly, formsFor, STEP } from './biotope.js'
import { explore } from './sites.js'

export function steep(from) {
  return { reads: [from], make: all => { const H = all[from], { n, cell, v } = H, out = new Table(H.size, n); for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const a = v[i ? q - 1 : q], b = v[i < n - 1 ? q + 1 : q], c = v[j ? q - n : q], d = v[j < n - 1 ? q + n : q]; out.v[q] = Math.hypot(b - a, d - c) / (2 * cell) } return out } }
}

const SAND = { kind: 'sand', tint: 'straw', light: 'light' }
export const SOIL = {
  wood: { soil: 'litter', patch: 'moss', share: .55, size: 5 }, heath: { soil: 'heath', patch: 'turf', share: .4, size: 8 }, reeds: { soil: 'moss', patch: 'mud', share: .4, size: 4 },
  sand: { soil: SAND, patch: 'turf', share: .25, size: 6 }, sea: { soil: SAND }, rock: { soil: 'stone', patch: 'heath', share: .3, size: 5 },
  meadow: { soil: 'turf', patch: { kind: 'turf', tint: 'turf', light: 'straw' }, share: .45, size: 7 }, mould: { soil: 'litter', patch: 'basins', share: .35, size: 6 }, crust: { soil: 'dry', patch: 'plates', share: .4, size: 7 },
}

export function undergrowth(kinds, { on = 'kind', land = 'height', between = ['trees', 'stones'], above = { reedbed: 'midges' } } = {}) {
  const words = Object.keys(kinds), soils = words.map(w => ({ ground: kindOf(kinds[w]) === 'biotope' && stateOf(kinds[w]).soil || SOIL[w] || {} })), list = words.map(w => kindOf(kinds[w]) === 'biotope' ? kinds[w] : fail('E713', `undergrowth() has a ${kindOf(kinds[w])} for '${w}'`, "One biotope for each word: undergrowth({ wood: biotope('Wood').bushes(…) })."))
  return {
    reads: [land, on, ...between], keep: 24, print: (value, key) => key,
    *make(all, world) {
      const H = all[land], K = all[on], number = K.words.map(w => words.indexOf(w)), before = between.filter(n => all[n]?.length).map(n => layerOf(world.lines[n], all[n], H))
      const made = yield* growingSlowly(list, ({ at }) => H.at(at.x, at.z), { among: before, regions: false, side: H.size / 2, water: 0, seed: world.seed, where: f => number[K.v[K.cellAt(f.at.x, f.at.z)]] })
      const airs = made.layers.filter(l => above[l.name]).flatMap(({ name, rows }) => { const n = rows.length / STEP, many = Math.min(6, Math.ceil(n / 14)); return Array.from({ length: many }, (_, k) => { const i = Math.floor((k + .5) * n / many) * STEP; return { [above[name]]: [rows[i], rows[i + 1] + 1.9 * rows[i + 6], rows[i + 2]], size: 1.4 } }) })
      return { kind: 'grown', layers: made.layers, airs, soils, words, floor: made.floor }
    },
  }
}

const SIZE = top => top > 9 ? 'giant' : top > 2.4 ? 'tree' : top > .9 ? 'bush' : 'herb'
export function layerOf(line, list, H) {
  const what = [line.how.what].flat(), forms = formsFor(what, Math.max(2 * new Set(what).size, 3)), rows = new Float32Array(list.length * STEP), top = Math.max(...forms.map(f => f.top)), name = line.name
  list.forEach((p, i) => { const [a, b, c] = lucky(p.id); rows.set([p.x, H.at(p.x, p.z) - (p.sunk ?? 0), p.z, p.turn * Math.PI / 180, p.leanX ?? 0, p.leanZ ?? 0, p.size, Math.min(forms.length - 1, Math.floor(a * forms.length)), 2 * b - 1, 0], i * STEP); void c })
  const size = line.how.size_ ?? (/rock|crag|stone/.test(forms[0].part.name ?? name) ? 'rock' : SIZE(top)), looks = forms.map(({ top, crown, thick, foot, flat }) => ({ top, crown, thick, foot, flat })), takes = f => size === 'rock' ? f.foot * .8 : size === 'tree' || size === 'giant' ? f.thick : 0
  return { name, size, forms: forms.map(f => f.part), seeds: forms.map(f => f.seed), kinds: forms.map(f => f.kind), looks, rows, off: new Float32Array(list.length), solid: Math.max(0, ...forms.map(takes)), solids: forms.map(takes), sway: 0, shadow: true, reach: 400, triangles: null, biotope: 0, ids: list.map(p => p.id) }
}
export const footOf = (line, p) => (line.how.room ?? Math.max(.3, formsFor([line.how.what].flat(), 1)[0].foot)) * p.size
const lucky = id => { let h = 0x811c9dc5; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193); const next = () => { h = Math.imul(h ^ h >>> 13, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296 }; return [next(), next(), next()] }

export function footpath(...stops) {
  const reads = ['height', 'slope', ...stops.filter(s => typeof s === 'string')]
  return { reads, make: (all, world) => {
    const H = all.height, S = all.slope, step = 2, n = Math.floor((H.n - 1) / step) + 1, cell = H.cell * step, at = q => [(q % n) * step, (q / n | 0) * step], point = q => H.point(at(q)[1] * H.n + at(q)[0]), near = ([x, z]) => clamp(Math.round((z + H.size / 2) / cell), 0, n - 1) * n + clamp(Math.round((x + H.size / 2) / cell), 0, n - 1)
    const effort = q => { const [i, j] = at(q), r = j * H.n + i; return H.v[r] < -.5 ? Infinity : H.v[r] < .15 ? 30 : 1 + 6 * S.v[r] ** 2 }, high = q => H.v[at(q)[1] * H.n + at(q)[0]], places = stops.map(s => typeof s === 'string' ? all[s]?.[0] && { ...all[s][0], name: s } : { x: s[0], z: s[1], name: 'a point' }).filter(Boolean), lines = [], used = new Set()
    const around = q => { const i = q % n, j = q / n | 0, out = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && i + a >= 0 && j + b >= 0 && i + a < n && j + b < n) out.push(q + b * n + a); return out }
    const move = (a, b) => { const far = (a % n === b % n || (a / n | 0) === (b / n | 0) ? 1 : 1.414) * cell; return (far * effort(b) + 3 * Math.abs(high(a) - high(b))) * (used.has(b) ? .5 : 1) }
    for (let k = 1; k < places.length; k++) {
      const start = near([places[k - 1].x, places[k - 1].z]), goal = near([places[k].x, places[k].z]), { before } = explore({ start, goal, count: n * n, around, move }), cells = []; for (let q = goal; q >= 0; q = before[q]) cells.unshift(q); if (cells[0] !== start) continue
      cells.forEach(q => used.add(q)); lines.push({ from: places[k - 1].name, to: places[k].name, points: smoothed([[places[k - 1].x, places[k - 1].z], ...cells.slice(1, -1).map(point), [places[k].x, places[k].z]]) })
    }
    const points = lines.flatMap(({ points: P }, k) => along(P, .5).map(([x, z], i) => ({ id: `${k},${i}`, x, z, turn: 0, size: 1 }))); return Object.assign(points, { kind: 'path', wide: 1, lines })
  } }
}
const along = (P, step) => { const out = [P[0]]; let left = step; for (let k = 1; k < P.length; k++) { const [a, b] = P[k - 1], [c, d] = P[k], long = Math.hypot(c - a, d - b); let at = left; for (; at < long; at += step) out.push([a + (c - a) * at / long, b + (d - b) * at / long]); left = at - long } out.push(P.at(-1)); return out }
const smoothed = P => { let L = P; for (let t = 0; t < 3; t++) L = L.map((p, i) => i && i < L.length - 1 ? [(L[i - 1][0] + 2 * p[0] + L[i + 1][0]) / 4, (L[i - 1][1] + 2 * p[1] + L[i + 1][1]) / 4] : p); return L }
