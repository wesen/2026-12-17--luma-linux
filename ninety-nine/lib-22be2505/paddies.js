import { hold, lerp, soft, wavy } from './earth.js'

export const COLUMNS = [-96, -50, 0, 47], ROWS = [[-37, 6, 45], [-37, -9, 26, 45], [-37, -14, 27, 45]], AXIS = { u: -50, half: 1.7, y: .8 }
export const FACE = { at: [23.5, 6.5], half: [22, 19.5], deep: .55 }, ARMS = { at: [-25, 8.5], deep: 2.4 }, POST = { at: [-73, -16] }, CORNER = { at: [-1.6, 25.6], r: 1.5 }, WALL = { u: 47.6, high: 8, path: 3.4 }, STEP = { deep: 14, high: 2, many: 2 }
export const BED = -.24, BANK = .40, HALF = .5

const bent = (u, v, seed = 1) => { const k = soft(2, 14, Math.abs(u - AXIS.u)); return [u + k * (2.4 * wavy(v, 0, 31, seed + 3) + .7 * wavy(v, u * .3, 11, seed + 5)), v + 2.6 * wavy(u, 0, 37, seed + 4) + .7 * wavy(u, v * .3, 12, seed + 6)] }
export function fieldAt(u, v) {
  const [a, b] = bent(u, v), axis = Math.abs(u - AXIS.u); let i = 0; while (i < COLUMNS.length - 2 && a > COLUMNS[i + 1]) i++; const rows = ROWS[i]; let j = 0; while (j < rows.length - 2 && b > rows[j + 1]) j++
  return { i, j, edge: Math.min(a - COLUMNS[i], COLUMNS[i + 1] - a, b - rows[j], rows[j + 1] - b), axis, face: i === 2 && j === 1, arms: i === 1 && j === 1 }
}
const solved = (f, from) => { let q = from; for (let k = 0; k < 12; k++) q -= f(q); return q }
export const wallAlong = (column, v0, v1, step = 6) => { const n = Math.max(1, Math.round(Math.abs(v1 - v0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const v = v0 + (v1 - v0) * i / n; return [solved(u => bent(u, v)[0] - COLUMNS[column], COLUMNS[column]), v] }) }
export const wallAcross = (column, row, u0, u1, step = 6) => { const n = Math.max(1, Math.round(Math.abs(u1 - u0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const u = u0 + (u1 - u0) * i / n; return [u, solved(v => bent(u, v)[1] - ROWS[column][row], ROWS[column][row])] }) }
export const terraceAt = (u, v, seed) => { const d = u - WALL.u + 2.4 * wavy(v, 0, 29, seed + 7) - WALL.path, k = Math.floor(d / STEP.deep); return { d, k, f: d - k * STEP.deep, y: WALL.high + STEP.high * hold(k, 0, STEP.many) } }
export const sheets = seed => Array.from({ length: STEP.many }, (_, k) => ({ y: WALL.high + STEP.high * k, rows: Array.from({ length: 41 }, (_, n) => { const v = -40 + 2.1 * n, off = WALL.u - 2.4 * wavy(v, 0, 29, seed + 7) + WALL.path + k * STEP.deep; return [off + .75, off + STEP.deep - .1, v] }) }))

export function fieldLand(u, v, seed) {
  if (u < WALL.u - .5) {
    if (u < COLUMNS[0]) return lerp(BANK, 2.4, soft(0, -9, u - COLUMNS[0])); const { edge, axis, face, arms } = fieldAt(u, v), bed = face ? -FACE.deep : arms ? -ARMS.deep : BED
    const y = edge < HALF ? BANK : edge < HALF + .9 ? lerp(BANK, Math.max(bed, -FACE.deep), (edge - HALF) / .9) : arms ? lerp(-FACE.deep, bed, hold((edge - HALF - .9) / 6)) : bed; if (Math.hypot(u - CORNER.at[0], v - CORNER.at[1]) < CORNER.r) return BANK; return axis < AXIS.half + .9 ? Math.max(y, lerp(AXIS.y, y, soft(AXIS.half, AXIS.half + .9, axis))) : y
  }
  const { d, k, f, y } = terraceAt(u, v, seed), up = v > 20 && v < 60 && u < WALL.u + WALL.path + 1 ? hold((45 - v) / 24) : null; if (up !== null) return lerp(BANK, WALL.high, up)
  if (d < 0 && v < 45 && v > -45) return WALL.high; const flat = d < 0 ? WALL.high : k >= STEP.many ? y + .2 * (d - STEP.many * STEP.deep) : f < .75 ? y + .36 : y - .2
  return lerp(flat, WALL.high + .17 * Math.max(0, d), soft(0, 12, Math.max(v - 45, -40 - v)))
}
