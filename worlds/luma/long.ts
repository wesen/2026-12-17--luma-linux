// The long world as a realm: one way of 3.7 km, from before dawn to the next morning. The rules of its story are in story.ts, the land is in valley.js, and who
// lives where is in cast.js. Here all of it is put together: what the companion does is shown, what one passes can be read about, and the land grows ahead.
import * as T from 'three'
import {kit, part, place, points} from '../lib/reverie.js'
import type {Quat, Vec} from '../../reverie/luma/pilot.ts'
import {FIXED, GIANT, KINDS, NOTES, PLACES, TABLE, clear, friend, growth} from './cast.js'
import {pageOf, things} from './guide.js'
import type {Land, Note, Realm, Spot} from './realm.ts'
import {PINS, pinned, solids, type Graph, type Told} from './regions.js'
import {ballOf, cornersOf} from './six.ts'
import {MARKS, Story, type Happening} from './story.ts'
import {CHAPTERS, LENGTH, MIDDLES, beyond, chapterAt, composedAt, skyAt, smooth, toWay, wayAt, wideAt, type Sky} from './valley.js'
import {Hill, Swarm, Vast, lampsOf, type Copied, type Placed} from './vast.js'
import type {Page, Thing} from './wander.ts'

const WAY = 'way/', M = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, MIDDLES[i]])) as Record<string, number>
export const TITLES:Record<string, string> = Object.fromEntries(CHAPTERS.map(c => [WAY + c.id, c.title]))
/** How many meters before the middle of a part one arrives there. */
const EARLY:Record<string, number> = {hollow: -3, dark: 74, bloom: 92, shore: 150, white: 60}
/** After so many meters the journey counts as finished, and the next one begins at the beginning. */
export const END = LENGTH - 45
const DEEP = .55, SIDES = 5                                   // one wades so deep, and climbs so far up the sides

type Copy = {name:string, matrix:number[], lines?:unknown[], self?:{at:{x:number, y:number, z:number}, heading?:number, goal?:unknown, light?:number, ready?:number}}
type Home = Placed & {things:Thing[], solid:(x:number, z:number) => Iterable<[number, number, number]>, guests:Copy[]}
/** What the page may want to hear about: where one is on the way, how the light is, and how fast one walks. */
export type Moment = {meters:number, part:number, sky:Sky, breath:number, speed:number, water:number, far:number, story:Story, swarm:number}
export interface LongLand extends Land {
  readonly story:Story
  readonly moment:Moment
  /** What has happened since the last time somebody asked. */
  news():Happening[]
  /** Where somebody is who can be heard, or null if they are far away. */
  where(place:string):Vec | null
  /** The companion was spoken to. */
  greet():void
}

/** Where one stands after so many meters, looking along the way. */
export function spotAt(meters:number):Spot { const w = wayAt(meters), ahead = wayAt(Math.min(LENGTH, meters + 14)); return {x: w.x, z: w.z, turn: Math.hypot(ahead.x - w.x, ahead.z - w.z) > 1 ? Math.atan2(w.x - ahead.x, w.z - ahead.z) : w.turn} }

/** Places worth arriving at, in metres along the way. All of them lie on the trail, and one sees something from each of them at once. Whoever jumps gets one after the other in a random order, and none comes back before all have been there. */
export const SIGHTS = [3, 28, 142, 178, 210, 398, 452, 560, 700, 760, 838, 1060, 1108, 1172, 1240, 1450, 1500, 1552, 1638, 1932, 2200, 2275, 2340, 2664, 2742, 2810, 2866, 2938, 3010, 3280, 3330, 3500, 3524, 3655]

export function long(front:T.Scene):Realm {
  const where = place('Spore Reach').water(0, ({aslant}:{aslant:{power(n:number):{mix(a:string, b:string):unknown}}}) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({hills: .55})
  const stage = new Vast(where, {kinds: KINDS, table: TABLE, fixed: FIXED, clear, growth}), {scenery} = stage, high = (x:number, z:number) => stage.heights.at(x, z); stage.front = front
  const story = new Story(), told:Told = {pins: []}, homes:Home[] = [], byName = new Map<string, Home>()
  let hill:Hill, swarm:Swarm, wick:Copy | undefined, small:Copy | undefined, tall:Copy | undefined, lure:Copy | undefined, watcher:Copy | undefined, walker:Copy | undefined, follower:Copy | undefined
  let around = {x: 0, z: 0, all: 1}, notes:Thing[] = [], happened:Happening[] = [], still = 0, seen = 0, lately = 0, here = toWay(0, 0), sky = skyAt(0), was:Vec = [0, 0, 0], speed = 0, hopped = 0, everything:Thing[] = []

  // ---------------------------------------------------------------- putting it together, a piece at a time
  function home(name:string, thing:unknown, more:{at:number[], radius?:number, palette:string, seed?:number, always?:boolean, see?:number, title?:string, tells?:Record<string, Partial<Page>>}) {
    const placed = stage.add(name, thing, more), all = things(placed.graph, ballOf(placed.meshes)).filter(t => t.page.id !== 'traveler' && t.page.id !== 'pin')
    for (const t of all) { const mine = more.tells?.[t.page.id]; if (mine) t.page = {...t.page, ...mine} }
    const h = Object.assign(placed, {things: all, solid: solids({graph: placed.graph, high, title: more.title ?? '', positionsOf: cornersOf(placed.meshes)}), guests: (placed.graph.find('traveler') as Copy[]).filter(g => !g.lines?.length)}) as Home          // only the one without a body. The three who sit at the sea are travelers as well, and they stay where they are
    homes.push(h); byName.set(name, h); return h
  }
  function* build() {
    // The story needs these two from the beginning. Every other kind is made when somebody comes near it, or while nobody is waiting for anything.
    for (const kind of ['hill', 'spark']) for (const _ of scenery.need(kind)) yield 0
    for (const [i, p] of PLACES.entries()) { home(p.name, p.build(), p); yield .4 + .6 * i / PLACES.length }
    const near = 'Lantern Marsh', comes = home('companion', part('companion place').emit(friend(), points([[0, 0]])), {at: [0, 0], radius: 5, palette: near, always: true}); wick = comes.graph.find('wick')[0]; yield
    home('pins', part('pins place').emit(...pinned(told, high(0, 0)) as [unknown, unknown]), {at: [0, 0], radius: 5, palette: near, always: true}); yield
    tall = byName.get('tall')?.graph.find('snuffer')[0]; lure = byName.get('tall')?.graph.find('wick')[0]; watcher = byName.get('sleeper')?.guests[0]; walker = byName.get('porter')?.graph.find('porter')[0]; follower = byName.get('porter')?.graph.find('small porter')[0]
    hill = new Hill(scenery, 'hill', GIANT, {palette: 'Coral Sky'})
    // The thousand: some at the place where they wake up, and the others along the way to the sea.
    swarm = new Swarm(scenery, 'spark', lampsOf(MARKS.crowd, clear)); yield
  }
  const work = build(); let share = 0, ready = false, rest:Generator<unknown> | null = null

  // ---------------------------------------------------------------- what one can look at
  const seenOnce = new WeakMap<Copied, Thing | null>()
  const thingOf = (one:Copied, name:string, page = pageOf(name)):Thing | null => {
    let t = seenOnce.get(one); if (t !== undefined) return t
    const size = Math.hypot(one.m[0], one.m[4], one.m[8]), high = one.look.v.high * size, fixed = !!one.fixed, radius = Math.min(one.radius, high) * .5 + Math.abs(one.radius - high) * .1
    t = page && {page, at: [one.x, one.y + high * .5, one.z], radius: Math.max(.12, radius), far: fixed ? 9 + 7 * radius : 3.5 + 5 * radius}; seenOnce.set(one, t); return t
  }
  /** Does the land hide this place from somebody who stands here? */
  function hidden([x, y, z]:Vec, [X, Y, Z]:Vec) { const far = Math.hypot(X - x, Z - z), n = Math.min(40, Math.ceil(far / 5)); for (let i = 1; i < n; i++) { const t = i / n; if (high(x + (X - x) * t, z + (Z - z) * t) > y + (Y - y) * t + .4) return true } return false }
  const friendly:Thing = {page: pageOf('wick')!, get at() { return [story.wick.x, high(story.wick.x, story.wick.z) + .45, story.wick.z] as Vec }, radius: .4, far: 16}
  const horizon:Thing = {page: pageOf('hill')!, at: [0, 0, 0], radius: 8, far: 600}
  function survey(eye:Vec) {
    const list:Thing[] = [...notes]; if (story.wick.ready > .2) list.push(friendly)
    // Until it opens its eyes, the giant is a hill for everybody who comes.
    const giant = byName.get('sleeper'), sleeps = story.phase !== 'morning'; if (sleeps && giant?.awake && hill.one.seen < 0) { horizon.at = [GIANT[0], high(GIANT[0], GIANT[1]) + 7, GIANT[1]]; list.push(horizon) }
    for (const h of homes) if (h.awake && !h.hidden && h.seen && !(sleeps && h === giant)) for (const t of h.things) if (Math.hypot(t.at[0] - eye[0], t.at[2] - eye[2]) < 12 + 12 * t.radius && !hidden(eye, t.at)) list.push(t)
    for (const [name, one] of scenery.named(eye[0], eye[2])) { const t = one.fixed && one.fixed.kind === 'cairn' ? null : thingOf(one, name); if (t) list.push(t) }
    if (hill.one.seen > 0) { const o = hill.one; horizon.at = [o.x, o.y + 5.5 * o.radius / 17.4, o.z]; const top:Vec = [o.x, o.y + 6 * o.radius / 17.4, o.z]; if (!hidden(eye, top)) list.push(horizon) }
    everything = list
  }
  const papers:Thing[] = NOTES.map(n => ({page: {id: 'note', title: 'A note under the stones', group: 'By another hand', lives: '', text: n.text}, at: [n.at[0], 0, n.at[1]], radius: .45, far: 9}))

  const land:LongLand = {
    name: 'way', get title() { return chapterAt(here.part).title }, saying: '', stage, doors: [], clock: 0, high, story,
    get things() { return everything }, get moment() { return {meters: here.meters, part: here.part, sky, breath: stage.breath ?? .5, speed, water: Math.max(0, -high(was[0], was[2])), far: here.far, story, swarm: swarm?.awake ?? 0} },
    region: (x, z) => WAY + chapterAt(toWay(x, z).part).id,
    news() { const all = happened; happened = []; return all },
    where(name) { const h = byName.get(name); if (!h?.awake || h.hidden) return null; const first = h.things[0]; return first ? first.at : [h.at[0], high(h.at[0], h.at[1]) + 1, h.at[1]] },
    greet() { happened.push({tone: 'ask', at: {...story.wick}}) },
    load(ms) {
      if (ready) return 1
      const end = performance.now() + ms; while (performance.now() < end) { const {done, value} = work.next(); share = Math.max(value || 0, share < .4 ? Math.min(.39, share + .001) : share); if (done) { ready = true; for (const p of papers) p.at = [p.at[0], high(p.at[0], p.at[2]) + .4, p.at[2]]; return 1 } }
      return Math.min(.99, share)
    },
    ground: {
      floorY: high,
      constrain(x, z) {
        for (const h of homes) if (h.awake && !h.hidden && Math.hypot(h.at[0] - x, h.at[1] - z) < h.radius + 14) for (const [a, b, r] of h.solid(x, z)) { const d = Math.hypot(x - a, z - b); if (d < r && d > 1e-6) { x = a + (x - a) * r / d; z = b + (z - b) * r / d } }
        for (const [a, b, r] of scenery.solid(x, z)) { const d = Math.hypot(x - a, z - b); if (d < r && d > 1e-6) { x = a + (x - a) * r / d; z = b + (z - b) * r / d } }
        // Back to where one can walk. Usually that is a strip along the way. In a composed chapter it may have rooms, so there one goes back to the nearest edge.
        const w = toWay(x, z), most = wideAt(w.part) + SIDES
        if (!composedAt(w.meters)) { if (w.far > most) { const p = wayAt(w.meters), d = Math.hypot(x - p.x, z - p.z); x = p.x + (x - p.x) * most / d; z = p.z + (z - p.z) * most / d } }
        else for (let i = 0; i < 12; i++) { const out = beyond(x, z, SIDES); if (out <= 0) break; const a = beyond(x + .1, z, SIDES) - beyond(x - .1, z, SIDES), b = beyond(x, z + .1, SIDES) - beyond(x, z - .1, SIDES), l = Math.hypot(a, b) || 1; x -= out * a / l; z -= out * b / l }
        for (let i = 0; i < 60 && high(x, z) < -DEEP; i++) { const a = high(x + .05, z) - high(x - .05, z), b = high(x, z + .05) - high(x, z - .05), l = Math.hypot(a, b) || 1; x += .05 * a / l; z += .05 * b / l }
        return [x, z]
      },
    },
    pin(list:Note[]) {
      const some = list.slice(-PINS); told.pins = some.map(n => n.at)
      notes = [...papers, ...some.map(n => ({page: n.page, at: [n.at[0], n.at[1] + .8, n.at[2]] as Vec, radius: .3}))]
    },
    arrive({x, z}) {
      here = toWay(x, z); sky = skyAt(here.part); stage.sky = sky as never; still = 0; seen = 0; was = [x, high(x, z), z]; happened = []
      story.place(here.meters); swarm.reset(); hill.step(x, high(x, z) + 1.6, z)
      const p = PLACES.find(p => p.walks); if (walker?.self && p?.walks) { const w = wayAt(p.walks.from); Object.assign(walker.self.at, {x: w.x + p.walks.side * Math.cos(w.turn), z: w.z - p.walks.side * Math.sin(w.turn)}) }
      around = {x, z, all: 1}; rest = stage.scenery.rest(here.meters)
    },
    grow(ms) { if (stage.grow(ms, around.x, around.z)) return 1; around.all = Math.max(around.all, stage.waiting); return Math.min(.99, 1 - stage.waiting / around.all) },
    spare(ms, x, z, more = 2) {
      if (!stage.grow(ms, x, z) || !rest) return
      const end = performance.now() + more; do if (rest.next().done) { rest = null; break } while (performance.now() < end)
    },

    // ---------------------------------------------------------------- one step of time
    step(dt, [x, y, z], turn, way) {
      here = toWay(x, z); sky = skyAt(here.part); stage.sky = sky as never; const moved = Math.hypot(x - was[0], z - was[2]); speed += (moved / Math.max(dt, .001) - speed) * Math.min(1, dt * 6); was = [x, y, z]; still = moved > .25 * dt ? 0 : still + dt
      if (moved > 0 && moved < 3) high(x, z) > -.05 ? stage.step(x, z, land.clock) : stage.wade(x, z, land.clock)
      const {wick: w, tall: t} = story, dx = w.x - x, dz = w.z - z, far = Math.hypot(dx, dz) || 1; seen = far < 12 && (dx * way[0] + dz * way[2]) / far > .94 ? seen + dt : 0
      happened.push(...story.step({dt, x, z, turn, meters: here.meters, far: here.far, part: here.part, still, sees: seen > .4}))
      if (wick?.self) { Object.assign(wick.self, {heading: w.heading, light: w.light * (.42 + .58 * smooth(2, 8, far)), ready: w.ready}); Object.assign(wick.self.at, {x: w.x, y: Math.max(high(w.x, w.z), -.05) + w.hop, z: w.z}) }
      if (w.hop < .03 && hopped >= .03 && high(w.x, w.z) < -.05) stage.wade(w.x, w.z, land.clock, .5); hopped = w.hop          // and small feet make small rings
      const dim = byName.get('tall'); if (dim) dim.hidden = !t.there
      if (tall?.self) { tall.self.heading = t.heading; Object.assign(tall.self.at, {x: t.x, y: high(t.x, t.z), z: t.z}); if (dim) dim.at = [t.x, t.z] }
      if (lure?.self) Object.assign(lure.self.at, t.bends > 0 ? {x: w.x, y: high(w.x, w.z), z: w.z} : {x: 0, y: -90, z: 0})
      // The animals look out for the wearer. The giant looks at them only when the story says so.
      for (const h of homes) if (h.awake) for (const g of h.guests) if (g !== watcher && g.self) Object.assign(g.self.at, {x, y: high(x, z), z})
      if (watcher?.self) { const a = GIANT[2] * Math.PI / 180, d = 7 + 9 * (1 - smooth(0, 1, story.awake)); Object.assign(watcher.self.at, {x: GIANT[0] + d * Math.sin(a), y: high(GIANT[0], GIANT[1]) + 2, z: GIANT[1] + d * Math.cos(a)}) }
      travel(); hill.step(x, y, z); swarm.step(land.clock, dt, x, z, story.phase === 'again' || story.phase === 'morning', smooth(.25, 1, story.awake) * .5)
      if (land.clock - lately > .3 || land.clock < lately) { lately = land.clock; survey([x, y, z]) }
    },
  }
  /** The one with the load comes along the way, and the small one behind it. */
  function travel() {
    const h = byName.get('porter'), p = PLACES.find(p => p.walks)?.walks; if (!h || !p || !walker?.self || !h.awake) return
    const goal = (who:Copy, side:number) => { const {x, z} = who.self!.at, m = Math.max(p.to, toWay(x, z).meters - 4), w = wayAt(m); who.self!.goal = {x: w.x + side * Math.cos(w.turn), z: w.z - side * Math.sin(w.turn)} }
    goal(walker, p.side); if (follower?.self) { const {x, z} = walker.self.at, m = toWay(x, z).meters + 4.4, w = wayAt(m); follower.self.goal = {x: w.x + (p.side + .4) * Math.cos(w.turn), z: w.z - (p.side + .4) * Math.sin(w.turn)} }
    h.at = [walker.self.at.x, walker.self.at.z]
  }
  land.pin([])
  return {names: CHAPTERS.map(c => WAY + c.id), titles: TITLES, open: () => land, start: name => { const id = name.slice(WAY.length); return spotAt(Math.max(3, M[id] - (EARLY[id] ?? 45))) }}
}
