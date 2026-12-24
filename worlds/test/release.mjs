// Does the graphics chip get everything back when a stage for two eyes is thrown away? The six lands throw one away at nearly every arch.      Needs Chrome.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {open, root} from './browser.mjs'

const bench = await open({width: 960, height: 300}), scene = await readFile(`${root}/scenes/valley.js`, 'utf8')
try {
  const held = await bench.page.evaluate(async scene => {
    const T = await import('/vendor/three.module.min.js'), {Stage} = await import('/lib/stage.js'), {LOOKS} = await import('/luma/looks.js'), {memory} = Stage.card.info, held = []
    const view = {width: 480, height: 300, ipd: .063, x: 0, y: 0}, head = {position: new T.Vector3(0, 3, 12), quaternion: new T.Quaternion()}
    // Pictures and materials are counted by listening to what is thrown away: the counters of Three.js leave out some of them.
    for (let i = 0; i < 4; i++) {
      const {stage} = await window.bench.build(scene, {two: true}); stage.settings.style = LOOKS.ink; stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view)
      const own = [...stage.pairs.flatMap(p => p.sides.flatMap(s => Object.values(s).filter(v => v?.isRenderTarget))), stage.right.main, stage.right.print, stage.before, stage.touched, stage.touched.depthTexture, stage.taker, stage.half, stage.warp, stage.nearest, stage.halve, stage.asker.geometry], gone = new Set(); for (const o of own) o.addEventListener('dispose', () => gone.add(o))
      stage.dispose(); held.push({textures: memory.textures, geometries: memory.geometries, left: own.length - gone.size, of: own.length})
    }
    return held
  }, scene)
  console.log(held.map(h => `${h.textures} textures, ${h.geometries} geometries, ${h.left} of ${h.of} own things left`).join('\n'))
  assert.deepEqual(bench.wrong, []); assert.equal(held.at(-1).left, 0, 'the pictures of the eyes are still there')
  assert.equal(held.at(-1).textures, held[1].textures, 'every stage leaves pictures behind'); assert.equal(held.at(-1).geometries, held[1].geometries, 'every stage leaves shapes behind')
  console.log('Nothing is left behind.')
} catch (e) { console.log('FAILED', String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await bench.close() }
process.exit()
