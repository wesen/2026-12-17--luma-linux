// Where does the time of the graphics chip go in the long world? Each variant leaves something out. Do not run it beside anything else that draws.
//   node test/costs.mjs meters [meters…]      Needs Chrome.
//   PATCH=flat,sun: also replaces a piece of the shader, to see what it costs at most (see PATCHES). ONLY=now: only this variant.
import {open} from './browser.mjs'
import {readFile} from 'node:fs/promises'
const PATCHES = {
  flat: [/float noise\(vec2 p\)\{[^}]*\}/g, 'float noise(vec2 p){return .5+.1*p.x*0.;}'],                                      // no noise at all
  sun: [/float sun=sunlit\(vP,n\);/, 'float sun=1.;'],                                                                       // no question whether something stands in the light
  lamps: [/\/\/LIGHT/, '//LIGHT'],
}
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600}), wanted = (process.env.PATCH ?? '').split(',').filter(Boolean)
if (wanted.length) await bench.page.route('**/lib/stage.js', async route => { let text = await readFile(new URL('../lib/stage.js', import.meta.url), 'utf8'); for (const w of wanted) { const was = text; text = text.replace(...PATCHES[w]); if (was === text) console.log('nothing to patch for ' + w) } await route.fulfill({contentType: 'text/javascript', body: text}) })
try {
  const got = await bench.page.evaluate(async ([stops, tilt, w, h, only]) => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {Vast} = await import('/luma/vast.js'), V = await import('/luma/valley.js'), C = await import('/luma/cast.js'), {LOOKS} = await import('/luma/looks.js'), {passes} = await import('/test/bench.js'), {watch} = await import('/lib/watch.js'); await R.compiler()
    const stage = new Vast(R.place('Spore Reach').water(0, ({aslant}) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({hills: .55}), {kinds: C.KINDS, table: C.TABLE, fixed: C.FIXED, clear: C.clear}); stage.settings.style = LOOKS.ink
    for (const _ of stage.scenery.prepare()); stage.scenery.settle(); const near = C.PLACES.filter(p => stops.some(m => Math.abs(p.meters - m) < 300)); for (const p of near) stage.add(p.name, p.build(), p)
    const rows = [], view = {width: w, height: h, ipd: .063, x: 0, y: 0}, real = stage.scenery.sift.bind(stage.scenery), kept = {}
    for (const m of [stops[0] + 1, ...stops]) {
      const at = V.wayAt(m), ahead = V.wayAt(m + 14), turn = Math.atan2(at.x - ahead.x, at.z - ahead.z), head = {position: new T.Vector3(at.x, stage.heights.at(at.x, at.z) + 1.65, at.z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(tilt, turn, 0, 'YXZ'))}
      stage.sky = V.skyAt(at.part); for (let q = 23; q >= 0; q--) { const b = V.wayAt(Math.max(0, m - q * .9)); stage.step(b.x, b.z, 0) } while (!stage.grow(50, at.x, at.z)); stage.hold(head, view, 1); for (let k = 0; k < 6; k++) stage.tick(2 + k / 60, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false})
      const plain = () => { stage.scenery.sift = real; stage.land.visible = true; stage.heaven.visible = true; stage.motes.visible = true; stage.water.visible = true; stage.held_only = false; R.Stage.ordered = true; stage.settings.motes = 200; for (const p of stage.places.values()) p.hidden = false }
      stage.sun(); stage.world(0); stage.world(1); const {w: W, h: H} = stage.held_; stage.metered = true
      const some = all => only ? Object.fromEntries(Object.entries(all).filter(([k]) => only.split(',').includes(k))) : all, out = await passes({R, stage, canvas: null, watch}, W, H, only ? 9 : 5, some({
        now() { plain() }, 'no plants'() { plain(); stage.scenery.sift = () => { for (const m of stage.scenery.drawn_) m.visible = false; return {sent: 0, orders: 0} } }, 'no animals'() { plain(); for (const p of stage.places.values()) p.hidden = true },
        'no ground'() { plain(); stage.land.visible = false }, 'no sky'() { plain(); stage.heaven.visible = false }, 'no water'() { plain(); stage.water.visible = false }, 'no motes'() { plain(); stage.settings.motes = 0; stage.motes.visible = false }, 'no steps'() { plain(); stage.U.tread.value = 0 }, 'no order'() { plain(); R.Stage.ordered = false },
      })); plain()
      const sorts = {}; let sum = 0; stage.sent = stage.orders = 0; stage.sift(stage.both, 'eye'); for (const look of stage.scenery.looks.values()) look.forms.forEach((f, n) => { for (const {b, meshes} of f) { const mesh = meshes.eye; if (mesh?.visible) { const k = look.v.name + ' ' + ['near', 'far', 'distant'][n], s = sorts[k] ??= [0, 0, 0]; s[0] = Math.max(s[0], mesh.geometry.instanceCount); s[1] += mesh.geometry.instanceCount * b.triangles; s[2] = Math.max(s[2], b.triangles); sum += mesh.geometry.instanceCount * b.triangles } } })
      rows.push('  plants: ' + Math.round(sum / 1000) + 'k triangles. ' + Object.entries(sorts).sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([k, [n, s, one]]) => `${k} ${n}x ${Math.round(s / 1000)}k`).join(', '))
      rows.push(`${m} m, ${Math.round(stage.sent / 1000)}k triangles, ${stage.orders} orders`, ...Object.entries(out).map(([k, v]) => '  ' + k.padEnd(12) + JSON.stringify(v)))
    }
    return rows
  }, [stops, +(process.env.TILT ?? -.08), 960, 600, process.env.ONLY ?? ''])
  console.log(got.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
