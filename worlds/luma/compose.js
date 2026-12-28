// Gathers what artists say about the twelve parts of the way. Each part has a file of its own in places/, and places/README.md explains the words.
// A part that says nothing about its land and its light gets both from one line of numbers in valley.js.
import { places } from './places/index.js'

/** A value between the entries of a list [[meters, a, b, …], …]. It rests at every entry and goes over smoothly in between, so in the middle it changes half as fast again as on average. k: which column. */
export function keyed(list, m, k) {
  if (m <= list[0][0]) return list[0][k]
  for (let i = 1; i < list.length; i++) if (m <= list[i][0]) { const a = list[i - 1], b = list[i], t = (m - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) }
  return list.at(-1)[k]
}

const all = Object.entries(places)
/** A mood belongs to its chapter, so two chapters can both have an 'evening'. In the lists of its own chapter one says only its name, and elsewhere 'gorge/gate'. What is not a mood is a palette. */
const moodOf = (id, name) => places[id].moods?.[name] ? id + '/' + name : name
/** Somebody may say only one thing about the light, such as where still water mirrors the sky. Everything else about it is then as usual. */
const lightOf = ({ light }) => { if (!light) return null; const at = Object.values(light).flat().map(line => line[0]), usual = [[Math.min(...at), 'usual'], [Math.max(...at), 'usual']]; return { sky: usual, moods: usual, ...light } }
/** The land and the light of each part that says something about them. */
export const COMPOSED = Object.fromEntries(all.filter(([, p]) => p.land || p.light).map(([id, p]) => [id, { ...p.land, ...lightOf(p), moods: lightOf(p)?.moods.map(([m, name]) => [m, moodOf(id, name)]) }]))
/** All moods, as 'chapter/name', and the palettes that somebody has mixed. */
export const MOODS = Object.fromEntries(all.flatMap(([id, p]) => Object.entries(p.moods ?? {}).map(([name, m]) => [id + '/' + name, m]))), COLORS = Object.assign({}, ...all.map(([, p]) => p.colors ?? {}))
