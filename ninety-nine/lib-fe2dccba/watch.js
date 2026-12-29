export const watch = { clock: null }
export const lap = name => watch.clock ? watch.clock.lap(name) : null
export const tally = (name, n = 1) => { watch.clock?.tally(name, n) }
