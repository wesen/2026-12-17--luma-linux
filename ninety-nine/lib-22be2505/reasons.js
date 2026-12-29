import { finds } from './finds.js'

export const reasonsOf = world => world.finds.map(({ key, at: [x, z] }) => ({ key, kind: 'find', title: finds[key]?.title ?? key, at: [x, world.tables.height.at(x, z), z], region: world.region(x, z), why: finds[key]?.why?.() ?? null }))
