// The comment in sunlit() works out its tolerance for a sun 15 degrees high and a map of 28 m. Here the map has 48 m, and the sun goes down to 7 degrees. Only the ground throws shadows in this test.
//   from worlds/: node ../ttmp/…/scripts/07-does-flat-ground-shade-itself.mjs folder meters [meters…]      Needs Chrome.
import {writeFile} from 'node:fs/promises'
import {open} from '../../../../../../worlds/test/browser.mjs'
const [folder, ...stops] = process.argv.slice(2), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async stops => {
    const {spot} = await import('/test/spot.js'), S = await spot('', stops), {stage, gl, R} = S, view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, card = R.Stage.card, rows = [], pictures = {}, real = stage.depths.bind(stage), usual = stage.settings.shadows
    stage.depths = (camera, material = stage.depth, leave) => material !== stage.depth ? real(camera, material, leave) : real(camera, material, () => true)
    for (const m of stops) {
      S.go(m, view, 1); const head = S.head(m), shot = (name, shadows, skip) => { R.Stage.skip[skip ? 'add' : 'delete']('shadows'); stage.U.shadowing.value.x = shadows[0] / .14; stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); if (Math.abs(stage.U.shadowing.value.x - shadows[0] / .14) > 1e-6) throw new Error('the tolerance was overwritten'); stage.present(head, view); const c = Object.assign(document.createElement('canvas'), {width: 960, height: 600}), x = c.getContext('2d'); x.drawImage(card.domElement, 0, 0); pictures[`${m}-${name}`] = c.toDataURL('image/jpeg', .9); return x.getImageData(0, 0, 960, 600).data }
      const none = shot('none', usual, true), [, soft, cells] = usual, out = [], light = (d, i) => .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]
      for (const slack of [0, .07, usual[0], .28, .56]) { const d = shot('slack ' + slack, [slack, soft, cells]); let n = 0, sum = 0, all = 0; for (let i = 4 * 960 * 300; i < d.length; i += 4) { const e = light(none, i) - light(d, i); all++; if (e > 4) n++; sum += e } out.push(`tolerance ${slack} m: ${(100 * n / all).toFixed(1)} % of the lower half darker, by ${(sum / all).toFixed(2)} on average`) }
      R.Stage.skip.delete('shadows'); stage.U.shadowing.value.x = usual[0] / .14; rows.push(`${m} m, sun ${stage.sky.sun[1].toFixed(1)} degrees high, strength ${stage.sky.sun[2].toFixed(2)}`, ...out.map(o => '  ' + o))
    }
    return {rows, pictures}
  }, stops.map(Number))
  for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${folder}/ground-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(got.rows.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
