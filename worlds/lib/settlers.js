// One more small page: who has lived here, and what is left of them. It goes with every land on which somebody can build and land a boat (pages.hut) and on which something grows (pages.food).
// What happens hangs on how many people the land can feed, and nobody has written down this number.
import { atlas } from './systems.js'
import { animal, community } from './ecology.js'
import { event, saga } from './past.js'
import * as kit from './kit.js'

// #region settlers
// People are described like the animals. They weigh sixty kilograms and eat what grows.
export const person = animal('person', { weighs: 60 })
  .lives(({ height }) => height > 0.6).awake('day').eats('plants')

export const events = [
  event('lands', ({ landing }) => landing[0]).takes(1)
    .says('Somebody lands where the shore is flat.')
    .clears('landing').leaves(kit.jetty({ lamp: false }), { at: 'landing' }),
  event('builds', ({ lands, hut }) => lands && hut[0]).takes(1)
    .says('They build a hut between the wood and the sea.')
    .leaves(kit.stump(), { many: 4, at: ({ trees, hut }) =>
      trees.near(4) && trees.far > 1.6 ? 40 - hut.far : 0 }),
  event('empty', ({ builds, feeds }) => builds?.ago > 1 && feeds < 1)
    .says('What grows here is not enough even for one. They leave.')
    .clears('hut', 'lands').leaves(kit.hut({ lit: false }), { at: 'hut' })
    .leaves(kit.jetty({ boat: false, lamp: false }), { at: 'landing' }),
  event('fire', ({ builds, feeds }) => builds?.ago > 1 && feeds >= 1)
    .at(({ height, hut, trees }) => hut.far > 7 && hut.far < 14
      && trees.far > 3 ? height : 0)
    .says('Every night they light a fire on the hill above the hut.')
    .leaves(kit.fireplace({ lit: false })),
  event('guest', ({ fire, landing }) => fire?.ago > 2 && landing[0])
    .says('Somebody else has seen the fire, and lands.')
    .leaves(kit.boat(), { at: ({ height, landing }) => height > 0.2
      && height < 0.8 && landing.far > 3 ? 40 - landing.far : 0 }),
  event('bench', ({ guest }) => guest).wears('hut')
    .at(({ brook, shore, drift, hut, trees, stones }) => brook > 2
      && trees.far > 2 && stones.far > 3
      ? 40 + 9 * drift - Math.abs(shore - 3) - Math.abs(hut.far - 6) : 0)
    .says('The two build a bench that has room for both.')
    .leaves(kit.bench(), { turn: 'shore' }),
  event('hunger', ({ guest, feeds }) => guest?.ago > 2 && feeds < 2)
    .says('What grows here is not enough for two.'),
  event('parting', ({ hunger, landing }) => hunger && landing[0])
    .says('One of them sails away to look for another place.')
    .clears('guest'),
  event('lamp', ({ parting }) => parting).at('landing')
    .says('Since then a lamp burns on the landing every night.')
    .leaves(kit.lamp()),
  event('garden', ({ bench, feeds }) => bench?.ago > 1 && feeds >= 2)
    .at(({ height, brook, hut, trees, bench }) => height > 1 && brook > 2
      && trees.far > 2 && hut.far > 4 && bench.far > 3 ? 40 - hut.far : 0)
    .says('The two plant a garden beside the hut.')
    .leaves(kit.berrybush(), { many: 6, apart: 1.3 }),
]
export const settlers = ({ years = 40 } = {}) => atlas('Settlers')
  .once('people', community([person]))
  .once('feeds', ({ people }) => people.count().person, { why: world => world.why('people', { of: 'person' }).because })
  .once('past', saga(events, { years }))
// #endregion
