import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Budget, SIZES, Schedule} from '../schedule.ts'

test('right follows left, with at most one tile between pairs', () => {
  const s = new Schedule()
  assert.deepEqual(Array.from({length: 8}, (_, i) => s.next(i < 5)), ['tile', 'left', 'right', 'tile', 'left', 'right', 'left', 'right'])
})
const settle = (cost:(scale:number) => number, show:number, period:number, seconds = 60) => {
  const b = new Budget(), jobs = new Set<string>()
  for (let i = 0; i < seconds; i++) { b.judge(cost(b.scale), show, period); if (i > 40) jobs.add(b.size + '/' + b.jobs) }
  assert.equal(jobs.size, 1, 'still changing: ' + [...jobs]); return b
}
test('a slow machine gets a smaller world and one eye per refresh', () => {
  const b = settle(k => 9 + 14 * k * k, 1, 16.7)
  assert.deepEqual([b.scale, b.jobs], [SIZES[0], 1])
})
test('a fast machine gets the full size and both eyes', () => {
  const b = settle(k => 1 + 2 * k * k, .5, 16.7)
  assert.deepEqual([b.scale, b.jobs], [1, 2])
})
test('a size the wearer chose stays, and both eyes still get one refresh if there is time', () => {
  const b = new Budget(); b.pinned = 1
  for (let i = 0; i < 9; i++) b.judge(14, 1, 16.7)
  assert.deepEqual([b.scale, b.jobs], [1, 1])
  for (let i = 0; i < 9; i++) b.judge(4, 1, 16.7)
  assert.deepEqual([b.scale, b.jobs], [1, 2])
})
test('a busy processor does not make the picture smaller', () => {
  const b = new Budget(), was = b.scale
  for (let i = 0; i < 9; i++) b.judge(15, 1, 16.7, 8)
  assert.ok(b.scale >= was); assert.equal(b.jobs, 1)
})
test('it settles in between without swinging', () => { for (let a = 2; a < 12; a++) settle(k => a + a * k * k, 1, 16.7) })
