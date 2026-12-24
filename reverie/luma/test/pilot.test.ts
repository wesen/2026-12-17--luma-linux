import assert from 'node:assert/strict'
import {test} from 'node:test'
import {EYE, Pilot, walkOf, inverse, rotate, times, turnY, yawOf, type Quat, type Vec} from '../pilot.ts'

const flat = {floorY: () => 0, constrain: (x:number, z:number):[number, number] => [x, z]}
const tip = (a:number):Quat => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], roll = (a:number):Quat => [0, 0, Math.sin(a / 2), Math.cos(a / 2)]
const sent = (t:number, q:Quat, p:Vec = [0, 0, 0]) => ({t, p, q: [q[3], q[0], q[1], q[2]], s: 0})
const near = (a:readonly number[], b:readonly number[], by = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < by, `${a} is not ${b}`))
const same = (a:Quat, b:Quat, by = 1e-6) => near(rotate(times(inverse(a), b), [.3, -.5, .8]), [.3, -.5, .8], by)

test('a turned head turns the view, and leaning moves it', () => {
  const pilot = new Pilot(); pilot.place(10, 20, 0, flat)
  pilot.observe(sent(1, turnY(.4), [.2, -.1, .05]))
  const {position, quaternion} = pilot.head()
  near(position, [10.2, EYE - .1, 20.05]); same(quaternion, turnY(.4))
})
test('after turning the body, leaning right still moves to the right of the view', () => {
  const pilot = new Pilot(); pilot.place(0, 0, Math.PI / 2, flat)            // facing -x, so right is -z
  pilot.observe(sent(1, turnY(0), [.2, 0, 0]))
  near(pilot.head().position, [0, EYE, -.2])
})
test('recentering makes this direction forward and keeps the horizon', () => {
  const pilot = new Pilot(); pilot.place(0, 0, 0, flat)
  const q = times(turnY(1.1), times(tip(-.5), roll(.2)))
  pilot.observe(sent(1, q, [1, 2, 3])); pilot.recenter()
  const {position, quaternion} = pilot.head()
  near(position, [0, EYE, 0]); assert.ok(Math.abs(yawOf(quaternion)) < 1e-6)
  same(quaternion, times(tip(-.5), roll(.2)))                                // still looking down, still tilted
  near(rotate(times(quaternion, inverse(q)), [0, 1, 0]), [0, 1, 0])          // up is still up
})
test('level takes away a sideways tilt, and the horizon stays level all around', () => {
  const pilot = new Pilot(); pilot.place(0, 0, 0, flat)
  const see = (t:number, turn:number, down:number, side:number) => pilot.observe(sent(t, times(turnY(turn), times(tip(down), roll(side)))))
  const tilt = () => { const {quaternion: q} = pilot.head(); return Math.atan2(rotate(q, [1, 0, 0])[1], rotate(q, [0, 1, 0])[1]) }
  see(1, .7, -.4, -.1); pilot.recenter(true)                                 // the glasses sit crooked, and the wearer looks down while pressing the key
  same(pilot.head().quaternion, tip(-.4))                                    // still looking down: up and down come from gravity
  for (const [i, turn] of [.7, 1.5, 2.3, 3.8, -.9].entries()) { see(2 + i, turn, 0, -.1); assert.ok(Math.abs(tilt()) < 1e-6, 'tilted when turned to ' + turn) }
})
test('it foresees a steady turn, and not more than ten degrees', () => {
  const pilot = new Pilot(); pilot.place(0, 0, 0, flat)
  for (let i = 0; i <= 12; i++) pilot.observe(sent(1 + i / 120, times(turnY(1.7 * i / 120), tip(.1))))
  same(pilot.head(.05).quaternion, times(turnY(1.7 * (.1 + .05)), tip(.1)), 1e-3)
  assert.ok(Math.abs(yawOf(pilot.head(2).quaternion) - .17) < .18)
  pilot.observe(sent(3, turnY(.2)))                                          // after a gap there is no rate to go by
  same(pilot.head(.05).quaternion, turnY(.2))
})
test('W walks where the wearer looks, also after the body turned', () => {
  const pilot = new Pilot(); pilot.place(0, 0, Math.PI / 2, flat)
  pilot.observe(sent(1, times(turnY(Math.PI / 2), tip(-.6))))                // body and head add up to +z
  for (let i = 0; i < 120; i++) pilot.walk(1 / 60, walkOf(new Set(['w'])), flat)
  assert.ok(pilot.body.z > 2.4 && pilot.body.z < 2.8 && Math.abs(pilot.body.x) < 1e-6, JSON.stringify(pilot.body))
})
test('solid things stop the body and not the head', () => {
  const wall = {floorY: () => 0, constrain: (x:number, z:number):[number, number] => [x, Math.max(-1, z)]}
  const pilot = new Pilot(); pilot.place(0, 0, 0, wall)
  for (let i = 0; i < 180; i++) pilot.walk(1 / 60, walkOf(new Set(['w', 'shift'])), wall)
  assert.equal(pilot.body.z, -1)
  pilot.observe(sent(1, turnY(0), [0, 0, -.3])); near(pilot.head().position, [0, EYE, -1.3])
})
