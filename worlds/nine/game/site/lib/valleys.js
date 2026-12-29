// Which valley does a night have? The first one is always the same. In every other night its number chooses a shape and districts (layout.js: 'any').
// Not every one of them is good: in some the Last Stop lies half in a slope, or a way leads through the ground of the Heap. checks/valleys.mjs goes through them, and for such a night it finds another shape.
//   valleyOf(7)      what atlas() needs for this night. Everything that asks for a night gets it here (floorcode.js, and the checks)
export const BETTER = { 6: 'ring', 7: 'round', 12: 'round' }
export const valleyOf = n => n === 1 ? { seed: 1 } : { seed: n, shape: BETTER[n] ?? 'any' }
