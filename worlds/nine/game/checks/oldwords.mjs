// The words that must not be read in this valley.
// #region words
// What there is not in it: nothing of the building from which it comes (Understorey), nothing of the book from which the engine comes, and nobody who lives there.
export const OLD = new RegExp(`\\b(${`understorey building floor floors hall halls lift lifts stem stacks intake sump terminal concrete steel cable cables valve valves pulse pulses mint machine machines mason masons pillar pillars gangway gangways scaffold pipe pipes duct ducts vent vents bulb bulbs quay quays raft pontoon
carrier carriers grazer grazers stilts watcher watchers sump-lights journal traces shift shifts stencil blueprint gantry fibre aerials
island islands chapter chapters lens lenses whorl elder elders traveler travelers reader monolith medusa drowser lodger picker shepherd meadow heath beach coast surf tide reef lagoon`.split(/\s+/).join('|')})\\b`, 'i')
// Words of this list that mean something else here, in the right company.
export const FINE = /sewing machine|on the floor|under the floor|place in the floor|upper floors?|the floor\b|a steel|coat hook|waterfall|pillar box|stacks? of hair|shift to run|shift runs|shift is faster|lift the quilt|island (?:plan|view)|\(island\.js\)|look and lens|how many pillars there are|hall paper|lifts (?:one|a|the|its|his|her) |'heath'|hall ends|crosses on a raft|sea and whorl/gi
// Files that a visitor never reads: the library speaks in them to whoever writes programs, and a few still hold what only the book needs.
export const WRITERS = new Set('manual press core stage grow trace works chalk marks masons misprints monuments journal stamps biotope circuit ecology lab light limbs names palettes paths pillars prints realm shrink species stats story tiles ways sceneof regions/shared region soils deskgraph'.split(' ').map(f => `${f}.js`))
// #endregion
