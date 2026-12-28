// Where one can watch who eats whom. For each arrow of the food web of the large island: in which region, between which hours, and one or two sentences for whoever is looking for it.
// checks/arrows.mjs stands at these places at these hours, and sees all of them. Whoever adds a kind to islandlife.js, and with it an arrow, has to find a place where it can be seen.
// sightingOf(world, 'midge>flock') gives { region, hours, says } for one island, also for one that has no fen, or null if nobody can watch it there.
// #region sightings
export const SIGHTINGS = {
  'grass>moorling': { region: 'moor', hours: [8, 17], says: 'By day on the moor, wherever the herd is. Behind it the grass is short.' },
  'leaves>coneback': { region: 'forest', hours: [8, 17], says: 'She walks around the glade of the forest, and stops wherever a tree has leaves for her.' },
  'nectar>moth': { region: 'terraces', hours: [20, 5], says: 'At night on the terraces, when the breath has passed and the cups are open.', or: [{ region: 'fen', says: 'At night in the fen, when the breath has passed and the cups are open.' }, { region: 'forest', says: 'At night in the clearings of the forest, when the breath has passed and the cups are open.' }] },
  'reeds>carrier': { region: 'fen', hours: [8, 17], says: 'By day in the fen. While it wades, it strains the water.' },
  'wrack>marcher': { region: 'landing', hours: [0, 24], says: 'On the beach. Whenever a wave goes back, very small ones run after it.' },
  'reeds>gourdmother': { region: 'landing', hours: [8, 17], says: 'By day in the lagoon behind the beach.' },
  'litter>mushroom': { region: 'forest', hours: [0, 24], says: 'In the forest, on fallen trunks and beside old stumps.' },
  'dead>sexton': { region: 'moor', hours: [18, 9], says: 'On the moor, two minutes after the hunter has caught somebody.' },
  'dust>lantern': { region: 'forest', hours: [21, 5], says: 'At night in the darkest part of the forest, when the breath arrives.' },
  'moorling>stalker': { region: 'moor', hours: [18, 6], says: 'After sunset, where the herd sleeps. This needs patience: only one hunt out of five succeeds.' },
  'dust>medusa': { region: 'fen', hours: [0, 24], says: 'In the fen or on the terraces, when the breath arrives and all of them rise.', or: [{ region: 'terraces', says: 'On the terraces, when the breath arrives and all of them rise.' }, { region: 'landing', says: 'Over the lagoon behind the beach, when the breath arrives and all of them rise.' }] },
  'moth>flock': { region: 'fen', hours: [20, 23], says: 'After dark at the lamps of the fen. A few slips fly through the light again and again.', or: [{ region: 'landing', says: 'After dark at the lamps along the boards. A few slips fly through the light again and again.' }] },
  'dust>midge': { region: 'fen', hours: [17, 21], says: 'At dusk over the water of the fen, while the breath passes.', or: [{ region: 'landing', says: 'At dusk over the lagoon behind the beach, while the breath passes.' }] },
  'marcher>glider': { region: 'landing', hours: [6, 21], says: 'On the beach by day. Keep fifteen meters away, or they fly up.' },
  'dust>garland': { region: 'whorl', hours: [8, 17], says: 'High in front of the shell, some seconds after it has breathed out.' },
  'coneback>stalker': { region: 'moor', hours: [7, 17], says: 'By day at the bed of the hunter, beside a rock on the moor. Two pale plates of a calf lie there.' },
  'flock>stalker': { region: 'moor', hours: [7, 17], says: 'By day at the bed of the hunter, beside a rock on the moor. Small black wings lie around it.' },
  'marcher>coiler': { region: 'sands', hours: [0, 24], says: 'In the hall of ribs. Wait beside the row until the ground trembles.' },
  'mushroom>lantern': { region: 'forest', hours: [0, 24], says: 'In the darkest part of the forest. The row stops once on its way, where toadstools stand.' },
  'dead>marcher': { region: 'landing', hours: [5.6, 10.5], says: 'On the beach in the early morning. The sea has brought something in the night.' },
  'dead>midge': { region: 'moor', hours: [17, 22], says: 'At dusk on the moor. A small cloud of midges shows where somebody lies.', or: [{ region: 'landing', hours: [5.6, 8], says: 'Early in the morning on the beach, over what the sea has brought in the night.' }] },
  'midge>flock': { region: 'fen', hours: [18, 23], says: 'At dusk over the fen. The flock comes over the shell, and dives into the clouds of midges.', or: [{ region: 'landing', says: 'At dusk over the lagoon behind the beach. The flock comes over the shell, and dives into the clouds of midges.' }] },
  'midge>medusa': { region: 'fen', hours: [17, 22], says: 'At dusk in the fen. One of the medusas hangs in the middle of a cloud of midges.', or: [{ region: 'landing', says: 'At dusk over the lagoon behind the beach. One of the medusas hangs in the middle of a cloud of midges.' }] },
}
export function sightingOf(world, key) { const own = SIGHTINGS[key], has = q => world.places.some(p => p.key === q.region); if (!own) return null; const found = [own, ...own.or ?? []].find(has); return found ? { region: found.region, hours: found.hours ?? own.hours, says: found.says } : null }
// #endregion
