// What does somebody see who walks, between two new pictures? The page shifts the last one to where the head is by then. This compares it with the picture that would be right. From worlds/:
//   node studio/moved.mjs <folder> [--by .11] [--aside] [--scale .5] <meters[:turn[:tilt]]> ...
// Gives for each place: -old, the shifted picture, -new, the right one, and -off, where the two differ. by: how many meters the head has moved. aside: to the right instead of ahead. Nothing else moves meanwhile.
import {mkdir, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), take = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1] }, flag = n => { const i = args.indexOf('--' + n); return i >= 0 && !!args.splice(i, 1) }
const by = +take('by', .11), scale = +take('scale', .5), aside = flag('aside'), [out, ...poses] = args, {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1440, height: 900})
await mkdir(out, {recursive: true}); const at = poses.map(p => { const [m, turn = 0, tilt = 0] = p.split(':').map(Number); return {name: p.replaceAll(':', '_'), m, turn, tilt} })
try {
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops, 'ink', {quick: true}) }, at.map(p => p.m))
  for (const p of at) {
    const got = await b.page.evaluate(async ({m, turn, tilt, by, scale, aside}) => {
      const s = window.S, {stage, R, T} = s, view = {width: 1440, height: 900, ipd: 0, x: 0, y: 0, diagonal: 80 * Math.PI / 180}, card = R.Stage.card; s.go(m, view, scale); stage.single = true; stage.lends = false
      const A = s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180}), B = {position: A.position.clone().add(new T.Vector3(aside ? by : 0, 0, aside ? 0 : -by).applyQuaternion(A.quaternion)), quaternion: A.quaternion.clone()}, read = () => card.domElement.toDataURL('image/png')
      const draw = head => { stage.hold(head, view, scale); stage.tick(3, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); stage.sun(); stage.world(0) }
      draw(A); draw(A); stage.present(B, view, false, 1); const old = read(); draw(B); stage.present(B, view, false, 1); return {old, now: read()}
    }, {...p, by, scale, aside})
    for (const [k, v] of [['old', got.old], ['new', got.now]]) await writeFile(`${out}/${p.name}-${k}.png`, Buffer.from(v.split(',')[1], 'base64'))
  }
  if (b.wrong.length) console.log([...new Set(b.wrong)].slice(0, 3).join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 700), b.wrong.slice(0, 2)) } finally { await b.close() }
process.exit()
