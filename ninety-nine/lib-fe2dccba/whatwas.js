const NOTHING = { years: 0, traces: [], events: [], wear: [], question: null }
export const pastOf = world => world?.past ?? NOTHING, nothingToTell = () => ({ ...NOTHING })
export const placeOf = () => 'somewhere in the valley', ago = () => 'long ago'
export const knows = () => false, asksItself = () => false, reasons = () => () => null
