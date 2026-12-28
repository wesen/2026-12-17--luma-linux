// Some names of the library are too large to come along with every page, such as island() with everything that lives on it. They are loaded as soon as a program names them, and from then on they are there like all others.
const LATER = { island: () => import('./island.js'), understorey: () => import('./understorey.js') }
export const here = {}
// Which of them does this program name, and are they still missing?
export const missing = text => Object.keys(LATER).filter(name => !(name in here) && new RegExp(name === 'island' ? '\\bisland\\s*\\(' : `\\b${name}\\b`).test(text))
// Load these, and say when they are there: await fetched('island').
export const fetched = async (...names) => { await Promise.all(names.flat().map(async name => { here[name] ??= (await LATER[name]())[name] })); return here }
