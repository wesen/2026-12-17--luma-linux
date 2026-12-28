// Roles: what a thing is good for in a place. A bare place asks for them (bare.js), and a kit says who plays them (kits.js).
// #region roles
// What a place can ask for. says: what somebody in this role does for whoever comes by. high: between which heights he should stay, in meters. on: what he stands on. shines: without a light he cannot do it.
export const ROLES = {
  landmark: { says: 'ends the view, and can be seen from the first step', high: [18, 40], triangles: 12000 },
  giant:    { says: 'is so large that one stops, and it is alive', high: [2, 26], on: 'air', triangles: 9000 },
  gate:     { says: 'stands across the way, and one goes through it', high: [3.6, 12], triangles: 6000 },
  bridge:   { says: 'carries the way over water', high: [.2, 5], triangles: 5000 },
  dwelling: { says: 'is where somebody lives, and there is a light', high: [2.4, 9], triangles: 5000 },
  tree:     { says: 'hides what comes next', high: [4, 14], size: 'tree' },
  rock:     { says: 'was here before everybody else', high: [.5, 4], size: 'rock' },
  bush:     { says: 'fills the room between the trees', high: [.4, 2.6], size: 'bush' },
  herb:     { says: 'reaches up to the knee', high: [.2, 1.1], size: 'herb' },
  cover:    { says: 'covers the ground', high: [.02, .8], size: 'cover' },
  step:     { says: 'is what one puts a foot on', high: [.02, .45] },
  lamp:     { says: 'shows the way in the dark', high: [.8, 4.5], lit: true, shines: true },
  hanging:  { says: 'hangs from something', high: [-9, .4], on: 'ceiling', lit: true },
  seat:     { says: 'is where one sits down', high: [.28, 1.1] },
  trace:    { says: 'was left here by somebody', high: [.03, 2] },
  swarm:    { says: 'is many, small, and never still', high: [.4, 9], on: 'air', lit: true },
  shy:      { says: 'comes out when it is quiet', high: [.1, 1.6], lit: true },
  guest:    { says: 'is the one who walks here', high: [1, 2.4], lit: true },
  room:     { says: 'is the room itself: a floor, walls, and something to look out of', high: [2.2, 6], triangles: 9000 },
  table:    { says: 'is where people sit together', high: [.25, 1.1] },
  bed:      { says: 'is where one sleeps', high: [.08, 1.4] },
  chest:    { says: 'keeps what somebody owns', high: [.3, 2.2] },
  cup:      { says: 'is small, and made for a hand', high: [.04, .4] },
}
export const ROLE = { says: null, high: null, on: 'floor', triangles: 1500, size: null, lit: false, shines: false }
// #endregion
// Every name of a role that somebody may ask for: those of the table, and those that a place has made for itself. A kit that gives a role to somebody looks here first, so a wrong letter is noticed at once.
export const spoken = new Set(Object.keys(ROLES))
