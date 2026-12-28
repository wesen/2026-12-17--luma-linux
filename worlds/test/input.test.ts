import assert from 'node:assert/strict'
import {test} from 'node:test'
import {lines, px} from '../luma/text.ts'
import {Input, Keyboard} from '../luma/input.ts'
import {Journal} from '../luma/journal.ts'
import {Menu, next} from '../luma/menu.ts'
import {Budget, SIZES} from '../../reverie/luma/schedule.ts'
import {Guess, Turns} from '../luma/turns.ts'
import {Pilot, yawOf} from '../../reverie/luma/pilot.ts'

const key = (on:EventTarget, key:string, type = 'keydown', more = {}) => { const e = Object.assign(new Event(type, {cancelable: true}), {key, ...more}); on.dispatchEvent(e); return e }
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
test('a window has one picture for each moment, drawn for the middle of the time in which it is shown', () => {
  const t = new Turns(1), dark:boolean[] = []; assert.deepEqual([...Array(5)].map(() => t.refresh().join('+')), ['step', 'left', 'step', 'left', 'step']); assert.equal(t.ahead, .5)
  t.restart(); for (let i = 0; i < 8; i++) { const {shadows} = t; if (t.next() === 'step') dark.push(shadows) } assert.deepEqual(dark, [true, false, true, false])
})
test('without a clock in the graphics chip, late pictures decide how sharp the next ones are', () => {
  const budget = new Budget(), guess = new Guess(), size = () => budget.scale, second = (able:number) => { const kept = size() <= able ? 1 : .6, c = guess.cost(size(), SIZES[budget.size + 1] ?? 9, kept, 16.7); budget.judge(c, 1, 16.7, c) }
  for (let i = 0; i < 60; i++) second(.75)
  assert.equal(size(), .75); let late = 0; for (let i = 0; i < 600; i++) { second(.75); if (size() > .75) late++ } assert.ok(late < 12, `${late} of 600 seconds too large`)
  for (let i = 0; i < 40; i++) second(.5); assert.equal(size(), .5)
})
test('where the right eye leaves enough time, the next moment begins in the same refresh', () => {
  const t = new Turns(), some = (n:number) => [...Array(n)].map(() => t.refresh().join('+')), c = (page:number, chip = page) => ({page, chip}), ask = (n:number, step:{page:number, chip:number}, dark = step, kept = 1) => { for (let i = 0; i < n; i++) t.judge([c(5), c(1)], step, dark, 16.7, kept) }
  assert.deepEqual(some(3), ['step', 'left', 'right']); ask(2, c(5)); assert.equal(t.level, 0); ask(1, c(5)); assert.equal(t.level, 1); ask(3, c(5)); assert.equal(t.level, 2)
  assert.deepEqual(some(6), ['step', 'left', 'right+step', 'left', 'right+step', 'left'])          // no moment is left out or drawn twice
  ask(1, c(5), c(5, 11)); assert.equal(t.level, 1); assert.deepEqual(some(6), ['right', 'step', 'left', 'right+step', 'left', 'right'])          // only the steps with shadows are too long. The next one has them
  ask(9, c(5), c(11, 5)); assert.equal(t.level, 1); ask(1, c(5), c(5), .8); assert.equal(t.level, 0)          // late pictures count, whatever was measured
  ask(11, c(5)); assert.equal(t.level, 0); ask(1, c(5)); assert.equal(t.level, 1)                   // the third try has to wait for longer
})
for (const level of [0, 1, 2] as const) test(`a pair is drawn for the middle of the time in which it is shown, at level ${level}`, () => {
  // The head turns by 100 degrees a second and is measured 120 times a second. The display shows 60 pictures a second.
  const pilot = new Pilot(), turns = new Turns(), rate = 100 * Math.PI / 180, wrong:number[] = []; let aimed = 0, shown = 0; turns.level = level
  for (let n = 0; n < 40; n++) {
    for (const t of [n / 60, n / 60 + 1 / 120]) pilot.observe({t: 1 + t, p: [0, 0, 0], q: [Math.cos(rate * t / 2), 0, Math.sin(rate * t / 2), 0], s: 0})
    const jobs = turns.refresh(); if (jobs.includes('left')) aimed = yawOf(pilot.head(turns.ahead / 60).quaternion); if (jobs.includes('right')) shown = aimed
    if (n > 8) wrong.push((yawOf(pilot.head().quaternion) - shown) / rate * 60)                    // in refreshes
  }
  const [least, most] = [Math.min(...wrong), Math.max(...wrong)]; assert.ok(Math.abs(least + (level === 2 ? .5 : 1)) < .05 && Math.abs(most - (level === 2 ? .5 : 1)) < .05, `from ${least} to ${most} refreshes`)
})
test('while a note is written, nobody else gets the keys, and one does not walk', () => {
  const on = new EventTarget(), text:string[] = [], others:string[] = []; let writing = true
  on.addEventListener('keydown', e => others.push((e as KeyboardEvent).key))          // such as the alignment of the two pictures
  const k = new Keyboard(on, () => false, c => { if (writing) text.push(c); return writing })
  for (const c of 'cw.') key(on, c)
  assert.deepEqual([text.join(''), k.walk().ahead, k.acts()], ['cw.', 0, []])
  writing = false; key(on, 'w'); key(on, 'p'); assert.deepEqual([k.walk().ahead, k.acts(), text.length], [1, ['camera'], 3])
})
test('text is broken into lines that fit, and no word is lost', () => {
  const c = {measureText: (s:string) => ({width: s.length * px(.02)})} as unknown as CanvasRenderingContext2D, text = 'Two forelegs pull and the stomach rests on a broad foot'
  const all = lines(c, text, .3); assert.ok(all.every(l => l.length <= 15)); assert.equal(all.join(' '), text); assert.deepEqual(lines(c, 'x'.repeat(20), .3).map(l => l.length), [15, 5]); assert.deepEqual(lines(c, '', .3), [])
})
test('a journal without a bridge works, and writes over nothing', async () => {
  const asked:string[] = [], was = globalThis.fetch
  try {
    globalThis.fetch = (async (url:string, how?:{method?:string}) => { asked.push((how?.method ?? 'GET') + ' ' + url); return new Response('oops', {status: 200, headers: {'x-keeps': 'yes'}}) }) as typeof fetch
    const j = await new Journal().open(); assert.equal(j.kept, false)                  // there is a file, but it cannot be read
    await j.add({kind: 'note', when: '2026-12-23T21:00:00', region: 'bay', x: 0, z: 0, turn: 0, text: 'hello'}); assert.equal(j.notes('bay').length, 1); assert.deepEqual(asked, ['GET kept/journal.json'])
  } finally { globalThis.fetch = was }
})

test('native feet own horizontal movement and still get time while standing', () => {
  const pilot = new Pilot()
  let steps = 0
  const ground = {
    constrain():[number,number] { throw Error('double movement') },
    floorY: () => 0,
    advance(dt:number, east:number, south:number):[number,number] {
      assert.ok(dt > 0)
      assert.equal(Math.abs(east), 0)
      if (steps++ === 0) assert.equal(Math.abs(south), 0)
      else assert.ok(south < 0)
      return [4, 3]
    },
  }
  pilot.place(0, 0, 0, ground)
  for (const ahead of [0,1]) pilot.walk(1/60, {ahead, aside:0, rise:0, fast:false}, ground)
  assert.deepEqual([steps,pilot.body.x,pilot.body.z], [2,4,3])
})
