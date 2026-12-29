import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CHAPTERS, LENGTH, MIDDLES, quietAt, showsAt, toWay, wayAt} from '../luma/valley.js'
import {MARKS, Story, type Happening} from '../luma/story.ts'
import {GIANT} from '../luma/cast.js'

/** Somebody walks along the way at this pace, in steps of a twentieth of a second. see: called after each step. */
function walk(story:Story, from:number, to:number, pace = 1.4, see:(m:number, news:Happening[]) => void = () => {}) {
  const all:Happening[] = [], dt = 1 / 20, way = Math.sign(to - from)
  for (let m = from; way * (to - m) > 0; m += way * pace * dt) { const w = wayAt(m), news = story.step({dt, x: w.x, z: w.z, turn: w.turn, meters: m, far: 0, part: w.part, still: 0, sees: false}); all.push(...news); see(m, news) }
  return all
}
const stand = (story:Story, m:number, seconds:number, more = {}) => { const all:Happening[] = [], w = wayAt(m); for (let t = 0; t < seconds; t += .05) all.push(...story.step({dt: .05, x: w.x, z: w.z, turn: w.turn, meters: m, far: 0, part: w.part, still: t, sees: false, ...more})); return all }

test('the small one wakes when somebody comes near, and also by itself', () => {
  const near = new Story(); near.place(0); const news = stand(near, MARKS.nest, 6); assert.equal(near.phase, 'leads'); assert.ok(news.some(n => n.tone === 'wake')); assert.ok(near.wick.light > .5)
  const alone = new Story(); alone.place(0); stand(alone, 0, 30); assert.equal(alone.phase, 'leads')
})
test('it keeps close during the whole journey, except in the dark', () => {
  const s = new Story(); s.place(0); stand(s, MARKS.nest, 6); let most = 0
  walk(s, MARKS.nest, LENGTH - 1, 3, m => { if (s.phase === 'out' || m > MARKS.out - 14 && m < MARKS.again + 25) return; const w = wayAt(m); most = Math.max(most, Math.hypot(s.wick.x - w.x, s.wick.z - w.z)) })
  assert.ok(most < 14, `it was ${most} m away`); assert.equal(s.phase, 'morning')
})
test('everything happens once, in order, at walking pace and when running', () => {
  for (const pace of [1.4, 4.2]) {
    const s = new Story(); s.place(0); const first = stand(s, MARKS.nest, 6), all = [...first, ...walk(s, MARKS.nest, LENGTH - 1, pace)], told = all.map(n => n.tone).filter(t => t && !['chirp', 'ask', 'chapter'].includes(t))
    assert.deepEqual(told, ['wake', 'snuff', 'back', 'crowd', 'giant'])
    const names = all.filter(n => n.tone === 'chapter').map(n => n.title); assert.deepEqual(names, CHAPTERS.filter(c => c.says && c.id !== 'hollow').map(c => c.title))
  }
})
test('the lamp is out in the dark, and nobody speaks there', () => {
  const s = new Story(); s.place(MIDDLES[7]); const quiet = walk(s, MIDDLES[7], MARKS.again - 1, 1.4, m => { if (m > MARKS.stands + 8) assert.ok(s.wick.light < .3, `light ${s.wick.light} at ${m}`) })
  assert.ok(quiet.filter(n => n.title === '').length === 1); assert.equal(s.phase, 'out')
  const back = walk(s, MARKS.again - 1, MARKS.again + 30); assert.ok(back.some(n => n.tone === 'back')); assert.ok(s.wick.light > .9)
})
test('beside somebody who cannot bear light it turns its lamp down, and afterwards up again', () => {
  const at = Array.from({length: Math.floor(LENGTH)}, (_, m) => m).find(m => m > MARKS.again && quietAt(m) < .37)!; assert.ok(at, 'nobody asks for it any more')
  const s = new Story(); s.place(at - 40); let least = 1, where = 0; walk(s, at - 40, at + 40, 1.4, m => { if (s.wick.light < least) { least = s.wick.light; where = m } })
  assert.ok(least > .25 && least < .5, `light ${least} at ${where} m`); assert.ok(Math.abs(where - at) < 16, `at ${where} m, and not at ${at} m`); assert.ok(s.wick.light > .9)
})
test('it stops at what it has found, looks at it, and goes on when the visitor does', () => {
  let found = 0
  for (let m = 1; m < LENGTH - 20; m++) { const place = showsAt(m); if (!place || showsAt(m - 1)) continue; found++
    const s = new Story(); s.place(place.from - 12); walk(s, place.from - 12, place.to - 1); assert.ok(Math.hypot(s.wick.x - place.x, s.wick.z - place.z) < 1, `at ${place.from} m it is ${Math.hypot(s.wick.x - place.x, s.wick.z - place.z)} m away`)
    const off = Math.atan2(Math.sin(s.wick.heading - place.heading), Math.cos(s.wick.heading - place.heading)); assert.ok(Math.abs(off) < .3, `at ${place.from} m it looks past it by ${off}`)
    walk(s, place.to - 1, place.to + 22); assert.ok(Math.hypot(s.wick.x - place.x, s.wick.z - place.z) > 6, `it stays at ${place.from} m`) }
  assert.ok(found >= 3, `only ${found}`)
})
test('at the end it stands beside the visitor, looks at the sun and not back, and its lamp is out', () => {
  const s = new Story(); s.place(LENGTH - 60); walk(s, LENGTH - 60, LENGTH - 1); stand(s, LENGTH - 1, 6); const w = wayAt(LENGTH - 1), ahead = -Math.sin(s.wick.heading) * Math.sin(w.turn) - Math.cos(s.wick.heading) * Math.cos(w.turn)
  assert.ok(ahead > .95, `it looks ${ahead} ahead`); assert.ok(s.wick.light < .2, `light ${s.wick.light}`); assert.ok(Math.hypot(s.wick.x - w.x, s.wick.z - w.z) < 2.5)
})
test('whoever leaves the way is followed, and whoever stands still gets a visit', () => {
  const s = new Story(); s.place(MIDDLES[2]); const w = wayAt(MIDDLES[2]), x = w.x + 40, z = w.z; for (let t = 0; t < 30; t += .05) s.step({dt: .05, x, z, turn: 0, meters: toWay(x, z).meters, far: 40, part: w.part, still: 0, sees: false})
  assert.ok(Math.hypot(s.wick.x - x, s.wick.z - z) < 7)
  for (let t = 0; t < 15; t += .05) s.step({dt: .05, x, z, turn: 0, meters: toWay(x, z).meters, far: 40, part: w.part, still: 8 + t, sees: false})
  assert.ok(Math.hypot(s.wick.x - x, s.wick.z - z) < 2.4)
})
test('one can jump anywhere, and the story goes on from there', () => {
  for (const [i, m] of MIDDLES.entries()) { const s = new Story(); s.place(Math.min(m, LENGTH - 2)); const news = walk(s, Math.min(m, LENGTH - 2), Math.min(LENGTH - 1, m + 40)); assert.ok(Number.isFinite(s.wick.x + s.wick.z + s.tall.x), CHAPTERS[i].id); assert.ok(news.length < 12) }
  const end = new Story(); end.place(LENGTH - 2); stand(end, LENGTH - 2, 12); assert.equal(end.awake, 1)
})
test('whoever stands still in the dark sees the lamp go out all the same, and turning back does not stop it', () => {
  const s = new Story(); s.place(MARKS.out - 20); walk(s, MARKS.out - 20, MARKS.out - 10); const news = stand(s, MARKS.out - 10, 25); assert.ok(news.some(n => n.tone === 'snuff')); assert.equal(s.phase, 'out'); assert.ok(s.wick.light < .1)
  const back = new Story(); back.place(MARKS.out - 20); walk(back, MARKS.out - 20, MARKS.out + 2); while (back.tall.bends < .2) assert.ok(!stand(back, MARKS.out + 2, .1).some(n => n.tone === 'snuff')); assert.ok(walk(back, MARKS.out + 2, MARKS.out - 30).some(n => n.tone === 'snuff'))
})
test('the bloom says that one was never alone only after the thousand have woken up', () => {
  const s = new Story(); s.place(MARKS.hint); let woke = false
  const bloom = CHAPTERS.findIndex(c => c.id === 'bloom')
  walk(s, MARKS.hint, MIDDLES[bloom] + 20, 1.4, (_, news) => { for (const n of news) { if (n.title === CHAPTERS[bloom].title) assert.ok(woke); if (n.tone === 'crowd') woke = true } }); assert.ok(woke)
})
test('the giant lies ahead when it wakes up, and it looks at whoever comes', () => {
  for (const [m, most] of [[MARKS.giant - 18, 22], [MARKS.giant, 26], [MARKS.giant + 20, 45]]) { const w = wayAt(m), dx = GIANT[0] - w.x, dz = GIANT[1] - w.z, d = Math.atan2(-dx, -dz) - w.turn, a = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI; assert.ok(a < most, `${a} degrees at ${m} m`) }
  const w = wayAt(MARKS.giant), a = GIANT[2] * Math.PI / 180, dx = w.x - GIANT[0], dz = w.z - GIANT[1]; assert.ok((Math.sin(a) * dx + Math.cos(a) * dz) / Math.hypot(dx, dz) > .9)
})
