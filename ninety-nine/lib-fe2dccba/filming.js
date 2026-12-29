export const filming = { on: false, at: null, eye: [0, 0], late: new Set(), left(r = Infinity) { let n = 0; for (const far of this.late) if (far() <= r) n++; return n } }
