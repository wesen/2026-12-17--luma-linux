import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game, type Gaze} from '../luma/game.ts'
import {Input, Keyboard} from '../luma/input.ts'
import {Menu, next} from '../luma/menu.ts'
import {Turns} from '../luma/turns.ts'
import type {Vec} from '../../reverie/luma/pilot.ts'

const EYE:Vec = [0, 1.65, 0]
const at = (p:Vec, eye = EYE):Gaze => { const d = p.map((v, i) => v - eye[i]), l = Math.hypot(...d); return {eye, way: d.map(v => v / l) as Vec, turn: Math.atan2(-d[0], -d[2])} }
const fresh = () => new Game([[1, 1.5, -3], [-2, 1.2, -2]], [[0, 1.6, 4], [3, 1.6, 0]], () => 0)
const play = (g:Game, gaze:Gaze, seconds:number, use = false) => { const news = g.step(gaze, use); for (let i = 1; i < seconds * 60; i++) news.push(...g.step(gaze, false)); return news }

test('a light comes along when it is looked at and used, and not otherwise', () => {
  const g = fresh()
  assert.deepEqual(play(g, at([5, 1, 5]), .5, true), [])                     // nothing there
  play(g, at(g.lights[0].at), .5); assert.deepEqual(g.target, {kind: 'light', index: 0}); assert.ok(g.lights[0].seen > .9)
  assert.deepEqual(play(g, at(g.lights[0].at), 1, true), ['taken'])
  assert.equal(g.carried.length, 1); assert.equal(g.lights[1].state, 'free')
})
test('a wish waits a quarter of a second for the gaze, and no longer', () => {
  const late = (steps:number) => { const g = fresh(); g.step(at([5, 1, 5]), true); for (let i = 0; i < steps; i++) g.step(at([5, 1, 5]), false); return g.step(at(g.lights[0].at), false) }
  assert.deepEqual(late(10), ['taken']); assert.deepEqual(late(20), [])
})
test('what is too far away cannot be used', () => {
  const g = new Game([[0, 1.65, -6.5]], [], () => 0)
  assert.equal(g.aim(at([0, 1.65, -6.5])), null)
  assert.deepEqual(g.aim({...at([0, 1.65, -6.5]), eye: [0, 1.65, -1]}), {kind: 'light', index: 0})
})
test('a dark lamp is offered only to somebody who carries a light, and only once', () => {
  const g = fresh()
  assert.equal(g.aim(at([0, 1.6, 4])), null)
  play(g, at(g.lights[0].at), .1, true); assert.deepEqual(g.aim(at([0, 1.6, 4])), {kind: 'lamp', index: 0})
  assert.deepEqual(play(g, at([0, 1.6, 4]), 3, true), ['given', 'lit']); assert.equal(g.burning, 1); assert.equal(g.glowOf(0), 0)
  play(g, at(g.lights[1].at), .1, true); assert.equal(g.aim(at([0, 1.6, 4])), null)          // it burns already
})
test('nothing can be taken through a tree', () => {
  const g = new Game([[1, 1.5, -3]], [], () => 0, () => false); assert.equal(g.aim(at([1, 1.5, -3])), null)
})
test('two lights cannot be promised to one lamp', () => {
  const g = fresh(); play(g, at(g.lights[0].at), .1, true); play(g, at(g.lights[1].at), .1, true)
  assert.equal(g.carried.length, 2)
  assert.deepEqual([...g.step(at([0, 1.6, 4]), true), ...g.step(at([0, 1.6, 4]), true)], ['given'])
})
test('the tree wakes when all lamps burn, and says so once', () => {
  const g = fresh(), news = []
  for (const [light, lamp] of [[0, 0], [1, 1]]) { news.push(...play(g, at(g.lights[light].at), .5, true)); news.push(...play(g, at(g.lamps[lamp].at), 3, true)) }
  news.push(...play(g, at([5, 1, 5]), 9)); assert.equal(g.awake, 1)
  assert.deepEqual(news, ['taken', 'given', 'lit', 'taken', 'given', 'lit', 'awake'])
})
test('the same steps give the same evening', () => {
  const run = () => { const g = fresh(); play(g, at(g.lights[0].at), 1, true); play(g, at([0, 1.6, 4]), 2, true); return JSON.stringify([g.lights, g.lamps, g.now]) }
  assert.equal(run(), run())
})
test('a carried light stays near, in front, and above the ground', () => {
  const g = new Game([[1, 1.5, -3]], [[9, 1, 9]], () => 2); play(g, at([1, 1.5, -3]), .1, true); play(g, {eye: [10, 3.65, 10], way: [0, 0, -1], turn: 0}, 6)
  const [x, y, z] = g.lights[0].at; assert.ok(Math.hypot(x - 10, z - 10) < 2.3 && z < 10 && y > 2.6 && y < 3)
})
test('keys become wishes', () => {
  const on = new EventTarget(), press = (type:string, key:string, more = {}) => on.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {key, repeat: false, ...more}))
  const input = new Input([new Keyboard(on)])
  press('keydown', 'w'); press('keydown', 'Shift'); press('keydown', 'E'); press('keydown', 'e', {repeat: true}); press('keydown', 'R', {shiftKey: true}); press('keydown', 'm', {ctrlKey: true})
  assert.deepEqual(input.walk(), {ahead: 1, aside: 0, rise: 0, fast: true}); assert.deepEqual(input.acts(), ['use', 'level']); assert.deepEqual(input.acts(), [])
  on.dispatchEvent(new Event('blur')); assert.equal(input.walk().ahead, 0)
})
test('keys and head share one choice in the menu', () => {
  let size = 1; const used:string[] = [], m = new Menu([{label: 'size', value: () => '' + size, change: way => { size += way }}, {label: 'b', use: () => used.push('b')}, {label: 'c', use: () => used.push('c')}])
  assert.equal(m.act('left'), false); m.act('menu'); m.act('right'); m.act('use'); assert.equal(size, 3)
  m.point(2); assert.equal(m.chosen, 2); m.act('up'); m.point(2); assert.equal(m.chosen, 1); m.act('use'); assert.deepEqual(used, ['b'])
  m.point(-1); assert.equal(m.chosen, 1); m.act('down'); m.act('down'); assert.equal(m.chosen, 0); assert.equal(m.act('recenter'), false); m.act('back'); assert.equal(m.open, false)
  m.act('menu'); m.point(1); m.act('down'); m.point(0); m.point(1); m.point(2); m.point(-1); assert.equal(m.chosen, 2)      // a drifting head does not take over
  m.act('up'); m.point(1); m.act('up'); assert.equal(m.chosen, 0); m.point(2); assert.equal(m.chosen, 0); m.point(-1); m.point(2); assert.equal(m.chosen, 0)
  m.act('back'); m.act('menu'); m.point(2); m.act('down'); m.point(0); assert.equal(m.chosen, 0)
  assert.equal(next([1, 2, 3], 3, 1), 1); assert.equal(next([1, 2, 3], 1, -1), 3)
})
test('each moment is moved once and drawn for both eyes', () => {
  const t = new Turns(); assert.deepEqual([...Array(7)].map(() => t.next()), ['step', 'left', 'right', 'step', 'left', 'right', 'step'])
})
