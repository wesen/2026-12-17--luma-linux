// The six small lands as a realm: each is built when somebody enters it for the first time, and joined to its neighbors by arches.
import * as T from 'three'
import {compile, sessionFor} from '../lib/reverie.js'
import type {Vec} from '../../reverie/luma/pilot.ts'
import {TwoEyes} from './eyes.js'
import {things} from './guide.js'
import type {Land, Note, Realm} from './realm.ts'
import {ORDER, PINS, REACH, REGIONS, solids, type Graph, type Told} from './regions.js'
import {beyond, footing, inside, type Thing} from './wander.ts'

export const TITLES:Record<string, string> = {pasture: 'The Open Pasture', forest: 'The Moss Cathedral', bay: 'The Opal Shallows', basin: 'The Vermilion Basin', night: 'The Night Bloom', tundra: 'The Glass Tundra'}
const ROOM = 2                                                // the land one came from stays, so that going back takes no time

const ball = new T.Sphere(), matrix = new T.Matrix4()
type Meshes = Map<unknown, {geometry:T.BufferGeometry}>
/** The ball around a copy of a shape, in the world, or null if it is not drawn. */
export const ballOf = (meshes:Meshes) => (node:{matrix:number[], shape:unknown}):[number, number, number, number] | null => {
  const g = meshes.get(node.shape)?.geometry; if (!g) return null
  if (!g.boundingSphere) g.computeBoundingSphere()
  ball.copy(g.boundingSphere!).applyMatrix4(matrix.fromArray(node.matrix)); return [ball.center.x, ball.center.y, ball.center.z, ball.radius]
}
export const cornersOf = (meshes:Meshes) => (node:{shape:unknown}) => meshes.get(node.shape)?.geometry.attributes.position?.array as ArrayLike<number> ?? null

function build(name:string, front:T.Scene):Land {
  const told:Told = {pins: []}, region = REGIONS[name](told), s = region.where.state
  const graph = compile(region.part, {seed: s.seed, ground: s.ground, habitat: s.habitat} as never) as unknown as Graph, stage = new TwoEyes(region.where)
  const session = sessionFor(null as never, graph as never, {height: region.high, land: s.ground, water: s.water ?? -Infinity} as never) as unknown as {warm(seconds:number):void}
  stage.session = session; session.warm(1); stage.show(graph); stage.front = front
  const solid = solids({graph, high: region.high, title: region.wonder.title, positionsOf: cornersOf(stage.meshes)}), traveler = graph.find('traveler')[0]
  const all:Thing[] = things(graph, ballOf(stage.meshes)).filter(t => t.page.id !== 'door')
  region.doors.forEach((d, i) => { const to = TITLES[beyond(ORDER, name, i).region]; all.push({page: {id: 'door', title: to, group: 'Arch', lives: 'On the other side of this arch.', text: 'Walk through it.'}, at: [d.x, region.high(d.x, d.z) + 2.4, d.z], radius: 2.4}) })
  const land = {
    name, title: region.title, saying: region.saying, stage, ground: footing(region.high, solid, REACH, region.water), things: all, doors: region.doors, clock: 0, high: region.high, region: () => name,
    pin(notes:Note[]) { const some = notes.slice(-PINS); told.pins = some.map(n => n.at); land.things = [...all, ...some.map(n => ({page: n.page, at: [n.at[0], n.at[1] + .8, n.at[2]] as Vec, radius: .3}))] },
    step(_dt:number, [x, , z]:Vec) { const at = traveler?.self?.at; if (at) Object.assign(at, {x, y: region.high(x, z), z}) },       // the shy ones look out for this
  }
  return land
}
export function six(front:T.Scene):Realm {
  const built = new Map<string, Land>(); let last:Land | undefined
  const open = (name:string) => {
    let next = built.get(name)
    if (!next) { for (const [k, old] of built) if (built.size >= ROOM && old !== last) { old.stage.dispose(); built.delete(k) } next = build(name, front) }
    built.delete(name); built.set(name, next); return last = next
  }
  return {names: ORDER, titles: TITLES, open, start: (name, door) => inside(open(name).doors[door])}
}
