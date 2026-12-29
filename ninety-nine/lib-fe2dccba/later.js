const LATER = { island: () => import('./island.js') }
export const here = {}
export const missing = text => Object.keys(LATER).filter(name => !(name in here) && new RegExp(`\\b${name}\\s*\\(`).test(text))
export const fetched = async (...names) => { await Promise.all(names.flat().map(async name => { here[name] ??= (await LATER[name]())[name] })); return here }
