// Two more small pages: what there is to eat, and who lives on it. They fit every land that has the names height, drift and kind: islet.with(food()).with(animals()).
import { atlas } from './systems.js'
import { animal, community } from './ecology.js'

// #region food
// What grows on a square meter in a year, in kilograms without water. Light and rain
// give a little everywhere. Where the drift falls, the ground is fat, and much more grows.
// And the drift itself is food, for whoever is small enough.
// The breath changes the drift alone. Whatever reads the drift follows, the wood as well.
export const food = ({ breath = 1 } = {}) => atlas('Food')
  .param('breath', breath, { min: 0, max: 2, step: 0.05, says: 'How much the chimney breathes out' })
  .change('drift', ({ drift, breath }) => drift * breath)
  .map('plants', ({ height, drift }) => height < 0 ? 0 : 0.2 + drift)
  .map('dust', ({ height, drift }) => height < 0 ? 0 : 0.2 * drift)
// #endregion

// #region animals
// Who lives there. Weights are in kilograms. What somebody eats follows from the body, unless .eats() says it.
export const bodies = [
  animal('midge', { weighs: 0.000002, cold: true })
    .awake('dusk').eats('dust').hides(0.5),
  animal('dart', { weighs: 0.02, mouth: 'picks' }).awake('dusk'),
  animal('lodger', { weighs: 1 })
    .lives(({ kind }) => kind === 'wood').awake('dusk', 'night').eats('plants'),
  animal('fanneck', { weighs: 16 })
    .lives(({ kind }) => kind === 'heath' || kind === 'reeds').awake('day').eats('plants'),
  animal('stalker', { weighs: 81 }).awake('dusk', 'night'),
]
export const animals = (kinds = bodies) => atlas('Animals').once('life', community(kinds))
// #endregion
