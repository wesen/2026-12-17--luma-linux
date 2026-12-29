// Which valley does a night have? The first one is always the same. In every other night its number chooses a shape and districts (layout.js: 'any').
// Not every one of them is good: in some the Last Stop lies half in a slope, or a way leads through the ground of the Heap. checks/valleys.mjs goes through them, and for such a night it finds another shape.
//   valleyOf(7)      what atlas() needs for this night. Everything that asks for a night gets it here (floorcode.js, and the checks)
export const BETTER = {
  6: 'ring', 7: 'round', 12: 'spiral', 13: 'crescent', 18: 'spiral', 21: 'ring', 22: 'ridge', 24: 'scatter', 25: 'ring', 26: 'twins', 27: 'round', 29: 'spiral', 31: 'twins', 32: 'crescent',
  33: 'spiral', 36: 'ring', 40: 'round', 41: 'spiral', 42: 'twins', 43: 'scatter', 45: 'spiral', 46: 'twins', 47: 'round', 48: 'crescent', 49: 'round', 52: 'twins', 56: 'ridge', 57: 'ring',
  58: 'ridge', 60: 'spiral', 62: 'crescent', 64: 'scatter', 65: 'spiral', 66: 'ridge', 67: 'twins', 68: 'round', 69: 'crescent', 70: 'ring', 77: 'round', 78: 'crescent', 79: 'twins', 80: 'crescent', 81: 'twins',
  83: 'twins', 85: 'ring', 86: 'ridge', 87: 'ring', 89: 'spiral', 90: 'crescent', 92: 'ridge', 95: 'twins', 96: 'scatter', 97: 'crescent', 98: 'twins',
}
export const valleyOf = n => n === 1 ? { seed: 1 } : { seed: n, shape: BETTER[n] ?? 'any' }
