import assert from 'node:assert/strict'
import {test} from 'node:test'
import {ROWS, allowed, filled, rowOf, stepped, worded} from '../tune.ts'

test('every amount can reach both of its ends and no further', () => {
  for (const row of ROWS) if (!('options' in row)) for (const by of [1, -1] as const) {
    let v:number = row.low + (row.high - row.low) * .437
    for (let i = 0; i < 60; i++) { const next = Number(stepped(row, v, by)); assert.ok(by > 0 ? next >= v : next <= v); v = next }
    assert.equal(v, by > 0 ? row.high : row.low, row.name)
    assert.equal(filled(row, v), by > 0 ? 1 : 0)
  }
})
test('choices go around', () => {
  assert.equal(stepped(rowOf('style'), 'ink', 1), 'soft'); assert.equal(stepped(rowOf('style'), 'soft', 1), 'ink')
  assert.equal(stepped(rowOf('size'), 0, -1), 1)
})
test('only values a row knows are let in', () => {
  assert.equal(allowed(rowOf('style'), 'neon'), undefined); assert.equal(allowed(rowOf('wind'), 'lots'), undefined)
  assert.equal(allowed(rowOf('wind'), NaN), undefined); assert.equal(allowed(rowOf('wind'), 9), 1); assert.equal(allowed(rowOf('turn'), 45), 45)
})
test('values are put into words', () => {
  assert.equal(worded(rowOf('style'), 'soft'), 'Soft'); assert.equal(worded(rowOf('room'), 0), 'hidden'); assert.equal(worded(rowOf('tide'), -.3), '−0.3 m')
})
