// Regions of a place: which palette, which ground and which air holds where. The numbers of the regions stand in the table of a chart (chart.js). This file only works with lists and colors. No drawing.
import { asks, fail, kindOf, resolve } from './core.js'
import { color, NAMES, palettes } from './palettes.js'
import { timetable } from './light.js'
import { groundOf } from './soils.js'
import { checkedAir } from './adrift.js'

// #region regional
// regional([{ palette, night, ground, mist, air }, …]): one entry for each region. A palette can be a name, 29 colors, or a lambda that returns one of them.
const KNOWN = ['palette', 'night', 'ground', 'mist', 'air', 'name']
// ragged: how many meters a border between two regions wanders about. night: how much of its night a region has taken on, as a function of the hour.
export const regional = asks('regions', { ragged: 5, night: timetable({ 0: 1, 4.8: 1, 6.6: 0, 18: 0, 20.4: 1 }) }, (list, { night, ragged }) => {
  if (!Array.isArray(list) || !list.length) fail('E565', `.regions() takes a list, not ${kindOf(list) === 'list' ? 'an empty one' : `a ${kindOf(list)}`}`, "For example .regions([{ palette: 'Moss Cathedral' }, { palette: 'Coral Sky' }]).")
  const all = list.map((r, i) => {
    const own = kindOf(r) === 'string' ? { palette: r } : r; for (const k in own) if (!KNOWN.includes(k)) fail('E565', `region ${i} has a '${k}', and nobody knows what that is`, `A region can have ${KNOWN.join(', ')}.`)
    for (const k of ['palette', 'night']) if (kindOf(own[k]) === 'string' && !Object.hasOwn(palettes, own[k])) fail('E565', `region ${i} asks for the palette '${own[k]}'`, `There are ${Object.keys(palettes).join(', ')}.`)
    groundOf(own.ground); if (own.air) checkedAir(own.air, `the air of region ${i}`); return own          // a mistake in the ground is told now, not in the middle of a picture
  })
  return { list: all, night, ragged }
})
// #endregion

const tones = p => kindOf(p) === 'string' ? palettes[p] : p
// Every palette as 29 lists of light. They are kept, because the same ones come back with every picture.
const lights = new WeakMap(), lightsOf = p => { if (!lights.has(p)) lights.set(p, Object.fromEntries(NAMES.map(n => [n, color(n, p)]))); return lights.get(p) }
const known = new Map()
// #region palettes
// The palettes of all regions at this moment. In the evening each region goes over to the colors of its night, in 24 steps. The key changes when one of them has changed, so that nobody writes the same colors again.
export function palettesOf({ list, night }, c) {
  const hour = c.hour === undefined ? null : resolve(c.hour, c), dark = hour === null ? 0 : Math.round(24 * night(hour)) / 24, keys = []
  const out = list.map(r => {
    const day = resolve(r.palette ?? 'Spore Reach', c), k = r.night ? dark : 0, name = p => kindOf(p) === 'string' ? p : JSON.stringify(p), key = k ? `${name(day)}>${name(resolve(r.night, c))}>${k}` : name(day); keys.push(key)
    if (!known.has(key)) { if (known.size > 400) known.clear(); known.set(key, k ? blended([tones(day), tones(resolve(r.night, c))], [1 - k, k]) : tones(day)) } return known.get(key)
  })
  return { list: out, key: keys.join('|') }
}
export function blended(list, shares) {
  const from = list.map(lightsOf), out = {}; for (const n of NAMES) { const sum = [0, 0, 0]; from.forEach((p, i) => { const w = shares[i]; if (w > 0) for (let k = 0; k < 3; k++) sum[k] += w * p[n][k] }); out[n] = sum } return out
}
// #endregion
// Which regions are around this point, and how much of each? We ask at 17 places, up to 16 meters away.
const AROUND = [[0, 0], ...[[5, 6], [16, 10]].flatMap(([r, n]) => Array.from({ length: n }, (_, i) => [r * Math.sin(i / n * 6.2832), r * Math.cos(i / n * 6.2832)]))]
export function mixtureAt(chart, [x, , z], n) { const out = new Array(n).fill(0); if (!chart) { out[0] = 1; return out } for (const [a, b] of AROUND) out[Math.min(n - 1, chart.regionAt(x + a, z + b))] += 1 / AROUND.length; return out }
