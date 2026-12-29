import { record } from './press.js'

const sheet = (wide, high) => { const c = document.createElement('canvas'); c.width = wide; c.height = high; c.getContext('2d', { willReadFrequently: true }); return c }
const one = {}                                                // a canvas for every size that has been asked for
const canvasOf = (wide, high) => one[wide + 'x' + high] ??= sheet(wide, high)

const packed = (picture, lo, hi) => { const all = picture.minus(lo).per(hi - lo).clamp(0, 0.99999).times(255); return all.whole().per(255).times('#ff0000').plus(all.rest().times('#00ff00')) }
const made = new Map()
const packedOf = (lambda, lo, hi) => { const key = `${lambda}|${lo}|${hi}`; if (!made.has(key)) made.set(key, packed(record(lambda), lo, hi)); return made.get(key) }

export function readings(stage, pictures, [u, v]) {
  const { w, h } = stage.drawn, c = canvasOf(1, 1), out = {}
  for (const [name, [lambda, lo, hi]] of Object.entries(pictures)) {
    stage.peek(c, packedOf(lambda, lo, hi), undefined, { part: [Math.floor(u * w) / w, Math.floor(v * h) / h, 1 / w, 1 / h], wide: 1, high: 1 })
    const [r, g] = c.getContext('2d').getImageData(0, 0, 1, 1).data
    out[name] = lo + (r + g / 255) / 255 * (hi - lo)
  }
  return out
}
export function swatch(stage, lambda, wide, high, part = [0, 0, 1, 1]) {
  const c = canvasOf(wide, high), key = `${lambda}|as it is`
  if (!made.has(key)) made.set(key, record(lambda))
  stage.peek(c, made.get(key), undefined, { part, wide, high })
  return c.getContext('2d').getImageData(0, 0, wide, high).data
}
