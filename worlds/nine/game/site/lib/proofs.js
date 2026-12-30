// Looking into a print: what a picture holds at one point, or in a small piece of the paper.
// The graphics card keeps its pictures to itself. So a number is printed as a color, and the color is read back.
import { record } from './press.js'

const sheet = (wide, high) => { const c = document.createElement('canvas'); c.width = wide; c.height = high; c.getContext('2d', { willReadFrequently: true }); return c }
const one = {}                                                // a canvas for every size that has been asked for
const canvasOf = (wide, high) => one[wide + 'x' + high] ??= sheet(wide, high)

// #region packed
// A number between lo and hi as a color: 255 large steps in red, and 255 small steps inside each of them in green.
const packed = (picture, lo, hi) => { const all = picture.minus(lo).per(hi - lo).clamp(0, 0.99999).times(255); return all.whole().per(255).times('#ff0000').plus(all.rest().times('#00ff00')) }
// #endregion
const made = new Map()
const packedOf = (lambda, lo, hi) => { const key = `${lambda}|${lo}|${hi}`; if (!made.has(key)) made.set(key, packed(record(lambda), lo, hi)); return made.get(key) }

// What do these pictures hold at one point? u and v run from 0 to 1, from the lower left corner.
// readings(stage, { far: [({ far }) => far, 0, 60] }, [0.5, 0.5]) gives { far: 7.2 }
export function readings(stage, pictures, [u, v]) {
  const { w, h } = stage.drawn, c = canvasOf(1, 1), out = {}
  for (const [name, [lambda, lo, hi]] of Object.entries(pictures)) {
    stage.peek(c, packedOf(lambda, lo, hi), undefined, { part: [Math.floor(u * w) / w, Math.floor(v * h) / h, 1 / w, 1 / h], wide: 1, high: 1 })
    const [r, g] = c.getContext('2d').getImageData(0, 0, 1, 1).data
    out[name] = lo + (r + g / 255) / 255 * (hi - lo)
  }
  return out
}
// A small copy of a picture, as red, green, blue and opacity for each of wide × high points, row by row from the top.
export function swatch(stage, lambda, wide, high, part = [0, 0, 1, 1]) {
  const c = canvasOf(wide, high), key = `${lambda}|as it is`
  if (!made.has(key)) made.set(key, record(lambda))
  stage.peek(c, made.get(key), undefined, { part, wide, high })
  return c.getContext('2d').getImageData(0, 0, wide, high).data
}
