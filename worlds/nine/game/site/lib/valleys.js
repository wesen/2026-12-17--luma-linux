// Which valley does a night have? The first one is always the same. In every other night its number chooses a shape and districts (layout.js: 'any').
// Not every one of them is good: in some the Last Stop lies half in a slope, or a way leads through the ground of the Heap. checks/valleys.mjs goes through them, and for such a night it finds another shape.
//   valleyOf(7)      what atlas() needs for this night. Everything that asks for a night gets it here (floorcode.js, and the checks)
export const BETTER = {
  6: 'ring', 7: 'scatter', 12: 'spiral', 13: 'crescent', 21: 'ring', 22: 'scatter', 24: 'ring', 25: 'ring', 26: 'twins', 27: 'spiral', 29: 'spiral', 31: 'twins', 32: 'crescent',
  33: 'ring', 36: 'crescent', 40: 'scatter', 41: 'spiral', 42: 'twins', 43: 'scatter', 47: 'spiral', 48: 'crescent', 49: 'ring', 56: 'ring', 60: 'crescent', 62: 'crescent', 64: 'scatter',
  66: 'ridge', 67: 'twins', 68: 'ring', 70: 'ring', 78: 'crescent', 80: 'crescent', 81: 'crescent', 83: 'crescent', 86: 'ridge', 87: 'ring', 89: 'spiral', 92: 'ridge', 98: 'twins',
}
export const valleyOf = n => n === 1 ? { seed: 1 } : { seed: n, shape: BETTER[n] ?? 'any' }
