// The rules of wandering, and nothing else: no graphics, no keys, no files. What does the gaze rest on, what does a camera see, and which arch is one walking through?
import type {Vec} from '../../reverie/luma/pilot.ts'

export type Page = {id:string, title:string, group:string, lives:string, text:string}
/** far: from how far away one can say what it is, if that does not follow from its size. */
export type Thing = {page:Page, at:Vec, radius:number, far?:number}
export type Door = {x:number, z:number, turn:number}
export type Gaze = {eye:Vec, way:Vec}
/** A place in one of the two worlds, as the address of a page says it. The page that opens there takes it out of the address, so that loading it again does not lead back. */
export type Goal = {floor?:number,region:string, x:number, z:number, turn:number}
const GOAL = ['region', 'floor', 'at', 'x', 'z', 'turn']
/** What stands behind the ? of an address: everything that was there, but with this place or with none. */
export function toward(search:string, goal?:Goal) {
  const q = new URLSearchParams(search); for (const k of GOAL) q.delete(k)
  if (goal) for (const k of ['region', 'x', 'z', 'turn'] as const) q.set(k, String(goal[k]))
  if (goal?.floor !== undefined) q.set('floor', String(goal.floor))
  return q.size ? '?' + q : ''
}
/** The place that an address asks for, or null if it names none, or only a region. */
export function goalOf(search:string):Goal | null {
  const q = new URLSearchParams(search), region = q.get('region'), [x, z, turn] = ['x', 'z', 'turn'].map(k => Number(q.get(k) || NaN))
  return region && [x, z, turn].every(Number.isFinite) ? {region, x, z, turn,...(q.has('floor') && Number.isFinite(Number(q.get('floor'))) && {floor:Number(q.get('floor'))})} : null
}

/** What the journal keeps. x, z and turn say where one stood, and where one looked. */
export type Entry = {floor?:number,kind:'photo' | 'note' | 'met', when:string, region:string, x:number, z:number, turn:number, text?:string, file?:string, subjects?:string[]}

const NEAR = 5 * Math.PI / 180                                // a small thing counts if the gaze passes this close to it
/** Farther away than this, one cannot say what it is. Large things are known from far away. */
export const known = (radius:number) => 5 + 11 * radius

const towards = ({eye, way}:Gaze, at:Vec) => {
  const d = at.map((v, i) => v - eye[i]) as Vec, far = Math.hypot(...d)
  return {far, off: far < .01 ? 0 : Math.acos(Math.max(-1, Math.min(1, (d[0] * way[0] + d[1] * way[1] + d[2] * way[2]) / far)))}
}
/** The thing that the gaze rests on. If several are in one line, the one whose middle is nearest to the line, measured by its size, and small ones before large ones. */
export function lookedAt<T extends Thing>(gaze:Gaze, things:readonly T[]):T | null {
  let best:T | null = null, least = Infinity
  for (const t of things) {
    const {far, off} = towards(gaze, t.at); if (far > (t.far ?? known(t.radius)) + t.radius) continue
    const size = far <= t.radius ? Math.PI : Math.asin(t.radius / far), limit = Math.max(NEAR, size); if (off > limit) continue
    const score = off / limit + .5 * Math.log1p(t.radius); if (score < least) { least = score; best = t }
  }
  return best
}
/** Who is in a picture that is `wide` radians across, the most important first: large ones and those in the middle. Everybody is named once. */
export function inFrame(gaze:Gaze, wide:number, things:readonly Thing[], most = 3):string[] {
  const all = new Map<string, number>()
  for (const t of things) {
    const {far, off} = towards(gaze, t.at); if (far > 3 * known(t.radius)) continue
    const half = Math.atan(t.radius / Math.max(far, t.radius)), size = half / wide; if (size < .03 || off > wide / 2 + .6 * half) continue          // a large one may be cut by the edge
    const score = Math.min(1, size * 2) * Math.max(.1, 1.2 - off / wide * 2); all.set(t.page.title, Math.max(all.get(t.page.title) ?? 0, score))
  }
  return [...all].sort((a, b) => b[1] - a[1]).slice(0, most).map(([name]) => name)
}
/** The number of the arch through which this step leads outwards, or -1. */
export function through(doors:readonly Door[], [x, z]:[number, number], [X, Z]:[number, number], wide = 2.1):number {
  return doors.findIndex(d => {
    const a = d.turn * Math.PI / 180, out = (px:number, pz:number) => (px - d.x) * Math.sin(a) + (pz - d.z) * Math.cos(a), side = (px:number, pz:number) => (px - d.x) * Math.cos(a) - (pz - d.z) * Math.sin(a)
    return out(x, z) < 0 && out(X, Z) >= 0 && Math.abs(side(X, Z)) < wide
  })
}
/** Where one stands after coming through an arch: some steps inside, looking inwards. */
export const inside = (d:Door, steps = 3) => { const a = d.turn * Math.PI / 180; return {x: d.x - steps * Math.sin(a), z: d.z - steps * Math.cos(a), turn: a} }
/** Which region an arch leads to. The regions form a ring: arch 0 leads to the one before, and arch 1 to the next, where one comes out of the other one. */
export const beyond = (order:readonly string[], here:string, door:number) => ({region: order[(order.indexOf(here) + (door ? 1 : -1) + order.length) % order.length], door: door ? 0 : 1})

/** A walker keeps out of these, given as x, z and radius, stays within `reach` of the middle, and out of deep water. */
export function footing(high:(x:number, z:number) => number, solid:(x:number, z:number) => Iterable<readonly [number, number, number]>, reach:number, water:number | null, deepest = .55) {
  const wet = (x:number, z:number) => water !== null && high(x, z) < water - deepest
  return {
    // Whoever wades sinks in up to the bottom.
    floorY: high,
    constrain(x:number, z:number):[number, number] {
      for (const [a, b, r] of solid(x, z)) { const d = Math.hypot(x - a, z - b); if (d < r && d > 1e-6) { x = a + (x - a) * r / d; z = b + (z - b) * r / d } }
      const far = Math.hypot(x, z); if (far > reach) { x *= reach / far; z *= reach / far }
      for (let i = 0; i < 60 && wet(x, z); i++) { const a = high(x + .05, z) - high(x - .05, z), b = high(x, z + .05) - high(x, z - .05), l = Math.hypot(a, b) || 1; x += .05 * a / l; z += .05 * b / l }
      return [x, z]
    },
  }
}
