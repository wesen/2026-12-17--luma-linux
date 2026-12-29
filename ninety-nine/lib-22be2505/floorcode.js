import { atlas } from './atlas.js'
import { WORDS } from './deskplan.js'
import { valleyOf } from './valleys.js'

const USUAL = atlas.options, RANGES = atlas.ranges, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const PIECES = { water: ['w', 10], growth: ['g', 100], rhythm: ['r', 100], wind: ['b', 10], giants: ['t', 10], swarms: ['s', 10], years: ['y', 1], hour: ['h', 10], pillars: ['p', 10] }
const whole = v => (v < 0 ? 'm' : '') + Math.abs(Math.round(v)), read = t => t[0] === 'm' ? -t.slice(1) : +t
let keys_ = null; const keys = () => keys_ ??= (({ places, lines }) => ({ regions: places.map(p => p.key), wonders: lines.get('marks').map(w => w.key).sort((a, b) => b.length - a.length) }))(atlas({}))

export const OTHERS = true
const usual = seed => OTHERS && valleyOf(seed).shape || null
export const floorOf = seed => ({ seed, ...usual(seed) && { shape: usual(seed) } })

export function floorCode(given = {}) {
  const out = ['night', String(given.seed ?? USUAL.seed)]; if ((given.shape ?? null) !== usual(given.seed ?? USUAL.seed)) out.push('f' + WORDS.indexOf(given.shape ?? null)); if (given.from !== undefined && given.from !== null) out.push('d' + Math.round(given.from))
  for (const [n, [letter, many]] of Object.entries(PIECES)) if (given[n] !== undefined && RANGES[n] && Math.abs(given[n] - USUAL[n]) > 1e-9) out.push(letter + whole(given[n] * many))
  if (given.regions || given.wonders) { const { regions, wonders } = keys(); for (const [a, b] of Object.entries(given.regions ?? {})) if (regions.includes(a)) out.push(`x${a}0${b}`); for (const [k, at] of Object.entries(given.wonders ?? {})) if (wonders.includes(k)) out.push(at === false ? `o${k}0` : `o${k}e${whole(at[0])}n${whole(at[1])}`) }
  for (const [n, x, z] of given.trees ?? []) out.push(`a${n}e${whole(10 * x)}n${whole(10 * z)}`); return out.join('-')
}
export function readFloor(text) {
  const m = String(text ?? '').trim().replace(/^.*#/, '').toLowerCase().match(/^(?:(?:night|floor)[\s-]*)?0*(\d{1,9})((?:-[a-z0-9]+)*)$/); if (!m) return null; const given = floorOf(Math.max(1, +m[1]))
  for (const p of m[2].split('-').filter(Boolean)) {
    const [, letter, rest] = p.match(/^([a-z])(.*)$/) ?? []; if (!letter) continue; const n = Object.keys(PIECES).find(k => PIECES[k][0] === letter)
    if (n && /^m?\d+$/.test(rest) && RANGES[n]) given[n] = clamp(read(rest) / PIECES[n][1], RANGES[n].min, RANGES[n].max)
    else if (letter === 'f' && rest === '0') delete given.shape; else if (letter === 'f' && WORDS[+rest]) given.shape = WORDS[+rest]; else if (letter === 'd' && /^\d+$/.test(rest)) given.from = +rest % 360
    else if (letter === 'x') { const [a, b] = rest.split('0'), all = keys().regions; if (all.includes(a) && all.includes(b)) (given.regions ??= {})[a] = b }
    else if (letter === 'o') { const k = keys().wonders.find(k => rest.startsWith(k)), q = k && rest.slice(k.length), at = q?.match(/^e(m?\d+)n(m?\d+)$/); if (k && (q === '0' || at)) (given.wonders ??= {})[k] = at ? [read(at[1]), read(at[2])] : false }
    else if (letter === 'a') { const t = rest.match(/^(\d+)e(m?\d+)n(m?\d+)$/); if (t) (given.trees ??= []).push([+t[1], read(t[2]) / 10, read(t[3]) / 10]) }
  }
  if (given.regions) { const all = keys().regions; if (new Set(all.map(k => given.regions[k] ?? k)).size !== all.length) delete given.regions } if (!given.shape) delete given.from; return given
}
