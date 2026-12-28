import assert from 'node:assert/strict'
import {test} from 'node:test'
import {beyond, footing, goalOf, inFrame, inside, lookedAt, through, toward, type Thing} from '../luma/wander.ts'
import type {Vec} from '../../reverie/luma/pilot.ts'

const thing = (title:string, at:Vec, radius:number):Thing => ({page: {id: title, title, group: '', lives: '', text: ''}, at, radius})
const EYE:Vec = [0, 1.65, 0], at = (p:Vec) => { const d = p.map((v, i) => v - EYE[i]), l = Math.hypot(...d); return {eye: EYE, way: d.map(v => v / l) as Vec} }
test('the gaze finds the small animal in front of the large tree', () => {
  const tree = thing('Elder', [0, 6, -16], 6), lodger = thing('Lodger', [.4, .5, -4], .4), all = [tree, lodger]
  assert.equal(lookedAt(at(lodger.at), all), lodger); assert.equal(lookedAt(at([0, 8, -16]), all), tree); assert.equal(lookedAt(at([0, 1.65, 9]), all), null)
})
test('small things are known only from close by, large ones from far away', () => {
  assert.equal(lookedAt(at([0, .5, -30]), [thing('Lodger', [0, .5, -30], .4)]), null)
  assert.ok(lookedAt(at([0, 8, -60]), [thing('The Long Note', [0, 8, -60], 8)]))
})
test('a photo names who is in it, the most important first, and everybody once', () => {
  const all = [thing('Coneback', [0, 1, -6], 1.2), thing('Coneback', [1, 1, -9], 1.2), thing('Elder', [5, 8, -26], 7), thing('Nest', [0, .5, 8], .8), thing('Picker', [0, 2, -40], .1)]
  assert.deepEqual(inFrame(at([0, 1.2, -6]), .7, all), ['Coneback', 'Elder'])
})
test('one goes through an arch only outwards, and between its posts', () => {
  const doors = [{x: 0, z: 38, turn: 0}, {x: 38, z: 0, turn: 90}]
  assert.equal(through(doors, [0, 37.9], [0, 38.1]), 0); assert.equal(through(doors, [37.9, 1], [38.1, 1]), 1)
  assert.equal(through(doors, [0, 38.1], [0, 37.9]), -1); assert.equal(through(doors, [6, 37.9], [6, 38.1]), -1)
})
test('whoever goes back through the same arch is where they came from', () => {
  const order = ['a', 'b', 'c']
  for (const here of order) for (const door of [0, 1]) { const there = beyond(order, here, door); assert.notEqual(there.region, here); assert.equal(beyond(order, there.region, there.door).region, here) }
  const {x, z, turn} = inside({x: 0, z: 38, turn: 0}); assert.deepEqual([x, z, turn], [0, 35, 0])          // looking along -z, towards the middle
})
test('a walker keeps out of trunks and deep water, and stays in the region', () => {
  const g = footing((x) => -.1 * x, () => [[0, 5, 1]], 40, 0)
  assert.ok(Math.hypot(g.constrain(.2, 5.1)[0], g.constrain(.2, 5.1)[1] - 5) > .999); assert.ok(g.constrain(7, 0)[0] < 5.6); assert.ok(Math.hypot(...g.constrain(-80, 0)) <= 40.001)
})
test('the address of the other world carries a place there and back out again', () => {
  const place = {region: 'night', x: -12.25, z: 0, turn: -.4}, there = toward('?ws=8766&at=1200&region=pasture', place)
  assert.deepEqual(goalOf(there), place); assert.equal(new URLSearchParams(there).get('ws'), '8766'); assert.equal(new URLSearchParams(there).get('at'), null)
  assert.equal(toward(there), '?ws=8766'); assert.equal(toward('?region=night&x=1&z=2&turn=3'), '')
  for (const none of ['', '?region=night', '?region=night&x=1&z=2', '?region=night&x=1&z=&turn=0', '?region=night&x=1&z=far&turn=0', '?x=1&z=2&turn=0']) assert.equal(goalOf(none), null, none)
})
test('a journal link returns to the same storey and keeps the seed', () => {
  const visit = {region:'understorey/floor-2', x:0, z:9, turn:0, floor:2.5}
  const url = toward('?code=floor-2',visit)
  assert.deepEqual(goalOf(url),visit)
  assert.equal(toward(url),'?code=floor-2')
})
