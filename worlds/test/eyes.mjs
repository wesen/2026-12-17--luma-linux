// What reaches each eye? Draws on the real graphics chip. Needs Chrome.
//   node test/eyes.mjs [folder for pictures]
import assert from 'node:assert/strict'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {open, root} from './browser.mjs'

const out = process.argv[2], bench = await open({width: 1920, height: 600})
const [forest, garden] = await Promise.all(['garden-3', 'garden23-1'].map(n => readFile(`${root}/scenes/${n}.js`, 'utf8')))
try {
  const got = await bench.page.evaluate(async ([forest, garden]) => {
    const b = window.bench, T = await import('/vendor/three.module.min.js'), {Stage} = await import('/lib/stage.js'), {LOOKS} = await import('/luma/looks.js')
    const view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, W = 1920, H = 600, gl = Stage.card.getContext()
    const read = () => { const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p }
    const url = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(Stage.card.domElement, 0, 0); return c.toDataURL('image/jpeg', .9) }
    const at = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
    const draw = (stage, head, seen = head, v = view) => { stage.hold(head, v, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(seen, v); return read() }
    const mean = (a, c, half = 0) => { let sum = 0, n = 0; for (let y = 0; y < H; y++) for (let x = half ? 960 : 0; x < (half === 0 ? W : W); x++) { const i = (y * W + x) * 4; sum += Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]); n += 3 } return +(sum / n).toFixed(3) }
    const pictures = {}, r = {}

    // 1. Draw for one direction and look in another, as it happens at every refresh.
    let one = await b.build(forest, {two: true, print: null}); one.stage.settings.style = LOOKS.ink
    const spot = new T.Vector3(1.6, 1.9, 12), A = {position: spot, quaternion: at(.2, .1, 0)}, B = {position: spot, quaternion: at(.18, .135, .03)}
    const still = draw(one.stage, A); pictures.forest = url()
    const fresh = draw(one.stage, B), late = draw(one.stage, A, B)
    r.late = {turned: mean(late, fresh), uncorrected: mean(still, fresh), repeat: mean(draw(one.stage, B), fresh)}
    // Marks that belong to the display and not to the world slide over everything when the head turns. Drawn for one direction and turned to another,
    // they are in another place than in a picture drawn for that one. Blurred first, so that fine lines, which are resampled, do not count.
    r.slide = {}
    const soft = p => { const w = 240, h = 150, o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = ((y * 4 + j) * W + x * 4 + i) * 4; s += p[k] + p[k + 1] + p[k + 2] } o[y * w + x] = s / 48 } return o }
    for (const [name, look] of Object.entries(LOOKS)) { one.stage.settings.style = look; const a = soft(draw(one.stage, B)), c = soft(draw(one.stage, A, B)); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - c[i]); r.slide[name] = +(s / a.length).toFixed(2) }
    one.stage.settings.style = LOOKS.ink
    // 2. What is out of sight for both eyes is left out, and nothing else.
    // Things that are too small to see are left out on purpose, so that is off here. And how much does one see of it?
    { const usual = one.stage.tiny; r.tiny = 0; one.stage.tiny = 0; const every = draw(one.stage, B); r.tiny = mean(every, fresh); Stage.sieves = false; const all = draw(one.stage, B); Stage.sieves = true; r.sieve = mean(all, every); one.stage.tiny = usual }
    // 3. The second eye is no other moment: nothing in the world has moved, and the light was measured once.
    one.stage.settings.style = LOOKS.night; draw(one.stage, A); pictures.night = url(); b.drop(one)

    // 4. The reflection in the water with a tilted head. Drawn level and turned by the picture, it has to match.
    one = await b.build(garden, {two: true}); one.stage.settings.style = LOOKS.ink; one.stage.motes.visible = false; one.stage.settings.motes = 0
    const shore = new T.Vector3(0, 2.6, 9), level = {position: shore, quaternion: at(-.03, .02, 0)}, tilted = {position: shore, quaternion: at(-.03, .02, .06)}
    const flat = {...view, ipd: 0}, a = draw(one.stage, tilted, tilted, flat), c = draw(one.stage, level, tilted, flat), plain = draw(one.stage, level, level, flat)
    r.tilt = {matched: mean(a, c), uncorrected: mean(a, plain)}; draw(one.stage, tilted); pictures.tilted = url(); b.drop(one)

    // 5. A small ball straight ahead at known distances, and the wearer's own shift of the two halves.
    r.balls = {}
    const ball = async (z, v = view) => {
      const o = await b.build(`show(part('dot').shape(orb({ size: ${z * .03}, detail: 4 })), place().ground(null).without('light', 'shadows', 'air', 'shine', 'lamps').motes(0).print(press('Test').paper(({ sky }) => sky.mix('#ffffff', '#000000'), { tooth: 0, corners: 0 }).pen(() => 0)))`, {two: true})
      const p = draw(o.stage, {position: new T.Vector3(0, z * .015, z), quaternion: at(0, 0, 0)}, undefined, v); b.drop(o)
      return [0, 1].map(e => { let sx = 0, sy = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < 960; x++) { const l = p[(y * W + x + e * 960) * 4] / 255; sx += l * (x + .5); sy += l * (y + .5); n += l } return [+(sx / n - 480).toFixed(2), +(sy / n - 300).toFixed(2), Math.round(n)] })
    }
    for (const z of [1, 2, 4, 60]) r.balls[z] = await ball(z)
    r.moved = await ball(4, {...view, x: 20, y: 5})
    return {r, pictures}
  }, [forest, garden])
  if (out) { await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/eyes-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')) }
  const {late, sieve, tiny, tilt, balls, moved, slide} = got.r
  console.log('what slides over the world when the head turns, of 255:', JSON.stringify(slide))
  console.log('mean difference of 255: late rotation', JSON.stringify(late), 'sieve', sieve, 'without the smallest things', tiny, 'tilted head', JSON.stringify(tilt))
  const focal = 480 / (Math.tan(26 * Math.PI / 180) / Math.hypot(1.6, 1) * 1.6)
  for (const [z, [left, right]] of Object.entries(balls)) console.log(`${z} m: left ${left}, right ${right}, expected ±${(focal * .0315 * (1 / z - 1 / 4)).toFixed(2)}`)
  console.log('shifted by 20, 5:', JSON.stringify(moved)); if (bench.wrong.length) console.log(bench.wrong)
  assert.ok(late.turned < late.uncorrected / 3, 'a turned picture does not match a fresh one'); assert.equal(late.repeat, 0)
  assert.equal(sieve, 0, 'the sieve took away something that one eye sees')
  assert.ok(tilt.matched < tilt.uncorrected / 3, 'the reflection does not follow a tilted head')
  for (const [z, [left, right]] of Object.entries(balls)) { const want = focal * .0315 * (1 / z - 1 / 4); assert.ok(Math.abs(left[0] - want) < .8 && Math.abs(right[0] + want) < .8 && Math.abs(left[1]) < .8, z + ' m is at the wrong place') }
  assert.ok(Math.abs(moved[0][0] - 20) < .8 && Math.abs(moved[1][0] + 20) < .8 && Math.abs(moved[0][1] - 5) < .8 && Math.abs(moved[1][1] + 5) < .8, 'the shift of the wearer is lost')
  assert.deepEqual(bench.wrong, [])
  console.log('What each eye gets is right.')
} finally { await bench.close() }
process.exit(0)
