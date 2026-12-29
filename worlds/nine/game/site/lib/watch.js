// A stopwatch for the inside of the library. The parts of a picture call lap('mirror') when they begin, and from then on the time counts for them.
// While nobody looks at the numbers, there is no clock, and a lap is one question that costs nothing one could measure. stats.js puts a clock here.
export const watch = { clock: null }
// Gives the name for which the time has counted until now, so that a short piece of work can hand the clock back: const was = lap('sieve'); …; lap(was).
export const lap = name => watch.clock ? watch.clock.lap(name) : null
// Count something, such as searches for neighbors.
export const tally = (name, n = 1) => { watch.clock?.tally(name, n) }
