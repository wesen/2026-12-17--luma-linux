// Which valley does a night have? The first one is always the same. In every other night its number chooses a shape and districts (layout.js: 'any').
// Not every one of them is good: in some the Last Stop lies half in a slope, a way leads through the ground of the Heap, or a free place lies in a lake. checks/valleys.mjs and checks/freeplaces.mjs go through them, and for such a night they find another shape.
//   valleyOf(7)      what atlas() needs for this night. Everything that asks for a night gets it here (floorcode.js, and the checks)
export const BETTER = {
  3: 'spiral', 6: 'ring', 7: 'round', 12: 'spiral', 13: 'crescent', 17: 'twins', 18: 'spiral', 21: 'ring', 22: 'ridge', 24: 'scatter', 25: 'ring', 26: 'round', 27: 'round', 29: 'crescent',
  31: 'twins', 32: 'crescent', 33: 'spiral', 36: 'ring', 37: 'crescent', 40: 'round', 41: 'spiral', 42: 'round', 43: 'scatter', 45: 'spiral', 46: 'twins', 47: 'round', 48: 'crescent',
  49: 'twins', 52: 'scatter', 56: 'ridge', 57: 'ring', 58: 'ridge', 60: 'spiral', 62: 'crescent', 63: 'crescent', 64: 'scatter', 65: 'spiral', 66: 'ridge', 67: 'twins', 68: 'round',
  69: 'crescent', 70: 'ring', 77: 'round', 78: 'crescent', 79: 'twins', 80: 'crescent', 81: 'twins', 83: 'twins', 85: 'ring', 86: 'ring', 87: 'ring', 89: 'spiral', 90: 'crescent', 92: 'ridge',
  94: 'scatter', 95: 'round', 96: 'scatter', 97: 'crescent', 98: 'spiral',
}
export const valleyOf = n => n === 1 ? { seed: 1 } : { seed: n, shape: BETTER[n] ?? 'any' }
