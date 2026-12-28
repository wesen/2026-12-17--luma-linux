import * as T from '../vendor/three.module.min.js'

// Smooth random numbers. The library works out four of them and blends them, for each question. Here they come out of a table that holds the same numbers for the
// places 0 to 255, and the part of the chip that reads pictures blends them. After 256 places they come again.
const TABLE = 256, NOISE = /float noise\(vec2 p\)\{[^}]*\}/
let table
const fract = v => v - Math.floor(v), hash = (x, y) => { let a = fract(x * .1031), b = fract(y * .1031), c = fract(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c) }
export const numbers = () => table ??= Object.assign(new T.DataTexture(Uint16Array.from({ length: TABLE * TABLE }, (_, i) => T.DataUtils.toHalfFloat(hash(i % TABLE, Math.floor(i / TABLE)))), TABLE, TABLE, T.RedFormat, T.HalfFloatType, undefined, T.RepeatWrapping, T.RepeatWrapping, T.LinearFilter, T.LinearFilter), { needsUpdate: true })
export const tableNoise = text => text.replace(NOISE, `uniform sampler2D numbers;float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(numbers,(i+f+.5)/${TABLE}.,0.).r;}`)

const v1 = new T.Vector3()
// All nodes under one owner share a phase and the same decision for this tick.
export function rests(stage, node) {
  if (!stage.held_) return false
  let top = node.top_
  if (!top) { top = node; while (top.up?.up) top = top.up; node.top_ = top; top.lot_ ??= stage.lots = (stage.lots ?? 0) + 1 }
  if (top.asked_ === stage.steps) return top.rests_
  const { position: p, quaternion } = stage.held_, m = top.matrix, at = top.self?.at, x = (at?.x ?? m[12]) - p.x, z = (at?.z ?? m[14]) - p.z, far = Math.hypot(x, z), ahead = v1.set(0, 0, -1).applyQuaternion(quaternion)
  const seen = far < 9 || (x * ahead.x + z * ahead.z) > .5 * far * Math.hypot(ahead.x, ahead.z), every = !seen ? 6 : far < 14 ? 1 : far < 26 ? 2 : 4
  top.asked_ = stage.steps; return top.rests_ = (stage.steps + top.lot_) % every !== 0
}
