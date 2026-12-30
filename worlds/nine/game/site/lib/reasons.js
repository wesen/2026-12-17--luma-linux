// Why is it here? Every small place has a sentence of its own (finds.js), for whoever asks on the map page (because.js).
//   reasonsOf(world)      [{ key, kind: 'find', title, at: [x, y, z], region, why }]
import { finds } from './finds.js'

export const reasonsOf = world => world.finds.map(({ key, at: [x, z] }) => ({ key, kind: 'find', title: finds[key]?.title ?? key, at: [x, world.tables.height.at(x, z), z], region: world.region(x, z), why: finds[key]?.why?.() ?? null }))
