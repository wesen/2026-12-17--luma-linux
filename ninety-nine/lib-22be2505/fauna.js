import { atlas } from './systems.js'
import { animal, community } from './ecology.js'

export const food = ({ breath = 1 } = {}) => atlas('Food')
  .param('breath', breath, { min: 0, max: 2, step: 0.05, says: 'How much the chimney breathes out' })
  .change('drift', ({ drift, breath }) => drift * breath)
  .map('plants', ({ height, drift }) => height < 0 ? 0 : 0.2 + drift)
  .map('dust', ({ height, drift }) => height < 0 ? 0 : 0.2 * drift)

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
