// Fields of rice, flooded: flat basins between walls of earth on which one can walk, and terraces with water of their own on the slope above them. Everything here is a place and a height, in meters from the middle of the district that has them. Nothing draws.
//   fieldLand(u, v, seed)     how high the land is there
//   fieldAt(u, v)             which field it is, and how far away its nearest wall: { i, j, edge, axis, face }
//   sheets(seed)              the water that stands higher than the river: [{ y, rows: [[from, to, v], …] }, …]
import { hold, lerp, soft, wavy } from './earth.js'

// #region measures
// u is east and v is south. There are only seven fields, so each of them is a large black mirror. COLUMNS: where the walls between them run, from north to south. ROWS: for each column, where it is divided. AXIS: this wall is wide, and goes straight from the halt to the Heap.
export const COLUMNS = [-96, -50, 0, 47], ROWS = [[-37, 6, 45], [-37, -9, 26, 45], [-37, -14, 27, 45]], AXIS = { u: -50, half: 1.7, y: .8 }
// The field that is a face: its middle and half of its size. ARMS: this one is deep, and somebody lives in it. POST: here a post stands in the water, and nothing else. CORNER: where two walls meet, there is room for something as large as a pillar box. WALL: a wall of stones in the east, from the top of which one sees the face, and STEP: the terraces behind it.
export const FACE = { at: [23.5, 6.5], half: [22, 19.5], deep: .55 }, ARMS = { at: [-25, 8.5], deep: 2.4 }, POST = { at: [-73, -16] }, CORNER = { at: [-1.6, 25.6], r: 1.5 }, WALL = { u: 47.6, high: 8, path: 3.4 }, STEP = { deep: 14, high: 2, many: 2 }
export const BED = -.24, BANK = .40, HALF = .5
// #endregion

// #region fields
// Nobody has laid them out with a ruler: whoever asks is moved by some meters first. Only the wide wall is straight. They are the same in every night.
const bent = (u, v, seed = 1) => { const k = soft(2, 14, Math.abs(u - AXIS.u)); return [u + k * (2.4 * wavy(v, 0, 31, seed + 3) + .7 * wavy(v, u * .3, 11, seed + 5)), v + 2.6 * wavy(u, 0, 37, seed + 4) + .7 * wavy(u, v * .3, 12, seed + 6)] }
export function fieldAt(u, v) {
  const [a, b] = bent(u, v), axis = Math.abs(u - AXIS.u); let i = 0; while (i < COLUMNS.length - 2 && a > COLUMNS[i + 1]) i++; const rows = ROWS[i]; let j = 0; while (j < rows.length - 2 && b > rows[j + 1]) j++
  return { i, j, edge: Math.min(a - COLUMNS[i], COLUMNS[i + 1] - a, b - rows[j], rows[j + 1] - b), axis, face: i === 2 && j === 1, arms: i === 1 && j === 1 }
}
// The middle of a wall, as points for whoever wants to walk on it: along a column from v to v, or along a row of a column from u to u.
const solved = (f, from) => { let q = from; for (let k = 0; k < 12; k++) q -= f(q); return q }
export const wallAlong = (column, v0, v1, step = 6) => { const n = Math.max(1, Math.round(Math.abs(v1 - v0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const v = v0 + (v1 - v0) * i / n; return [solved(u => bent(u, v)[0] - COLUMNS[column], COLUMNS[column]), v] }) }
export const wallAcross = (column, row, u0, u1, step = 6) => { const n = Math.max(1, Math.round(Math.abs(u1 - u0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const u = u0 + (u1 - u0) * i / n; return [u, solved(v => bent(u, v)[1] - ROWS[column][row], ROWS[column][row])] }) }
// The terraces behind the wall: how far behind it, which one, how far into it, and at which height its water stands.
export const terraceAt = (u, v, seed) => { const d = u - WALL.u + 2.4 * wavy(v, 0, 29, seed + 7) - WALL.path, k = Math.floor(d / STEP.deep); return { d, k, f: d - k * STEP.deep, y: WALL.high + STEP.high * hold(k, 0, STEP.many) } }
export const sheets = seed => Array.from({ length: STEP.many }, (_, k) => ({ y: WALL.high + STEP.high * k, rows: Array.from({ length: 41 }, (_, n) => { const v = -40 + 2.1 * n, off = WALL.u - 2.4 * wavy(v, 0, 29, seed + 7) + WALL.path + k * STEP.deep; return [off + .75, off + STEP.deep - .1, v] }) }))
// #endregion

// #region land
export function fieldLand(u, v, seed) {
  if (u < WALL.u - .5) {
    // West of the fields a dam keeps the dry river away from them. In the north they end below the Heap, and in the south at the halt.
    if (u < COLUMNS[0]) return lerp(BANK, 2.4, soft(0, -9, u - COLUMNS[0])); const { edge, axis, face, arms } = fieldAt(u, v), bed = face ? -FACE.deep : arms ? -ARMS.deep : BED
    const y = edge < HALF ? BANK : edge < HALF + .9 ? lerp(BANK, Math.max(bed, -FACE.deep), (edge - HALF) / .9) : arms ? lerp(-FACE.deep, bed, hold((edge - HALF - .9) / 6)) : bed; if (Math.hypot(u - CORNER.at[0], v - CORNER.at[1]) < CORNER.r) return BANK; return axis < AXIS.half + .9 ? Math.max(y, lerp(AXIS.y, y, soft(AXIS.half, AXIS.half + .9, axis))) : y
  }
  // A ramp in the south leads up to the top of the wall.
  const { d, k, f, y } = terraceAt(u, v, seed), up = v > 20 && v < 60 && u < WALL.u + WALL.path + 1 ? hold((45 - v) / 24) : null; if (up !== null) return lerp(BANK, WALL.high, up)
  if (d < 0 && v < 45 && v > -45) return WALL.high; const flat = d < 0 ? WALL.high : k >= STEP.many ? y + .2 * (d - STEP.many * STEP.deep) : f < .75 ? y + .36 : y - .2
  // North and south of the fields they become an ordinary slope.
  return lerp(flat, WALL.high + .17 * Math.max(0, d), soft(0, 12, Math.max(v - 45, -40 - v)))
}
// #endregion
