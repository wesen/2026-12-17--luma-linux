// What does each ready-made thing cost, and what does it look like? The world of LUMA-007 is composed from this list. Needs Chrome.
//   node test/species.mjs folder wonders|plants|animals|remains
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, kind = 'wonders'] = process.argv.slice(2), bench = await open({width: 1200, height: 750})
try {
  const got = await bench.page.evaluate(async kind => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'); await R.compiler()
    const {kit, flora, wonders} = R, LISTS = {
      wonders: Object.entries(wonders).map(([k, f]) => [k, f]),
      plants: [...'grass reed lily leaf moss toadstool fungus fiddlehead treefern parasol trumpet fan pod pagoda elder nurselog canopy ember lampflower cupflower herb tuber cushion cistern nightcup berrybush'.split(' ').map(k => [k, kit[k]]), ...Object.entries(flora).map(([k, v]) => [k, () => v])],
      animals: 'coneback raincarrier picker lodger whirl delver glider sailer drowser medusa moth midges fanneck cart dart gleaner wick snuffer coiler ponderling napper stranger tidewalker porter ferry gourdmother'.split(' ').map(k => [k, kit[k]]),
      remains: 'boulder monolith cairn ringstone slate lamp arch ribs hull husk pipes capsule pacer mast dish beacon camp offering nest garland rootspan needle oldlamp granary rootbridge print beam'.split(' ').map(k => [k, kit[k]]),
    }, rows = [], pictures = {}, end = performance.now() + 75000
    for (const [name, make] of LISTS[kind]) {
      if (!make) { rows.push(name + '  is not there'); continue }
      if (performance.now() > end) { rows.push(name + '  no time left'); continue }
      try {
        let t = performance.now(); const thing = make(), where = R.place(kind === 'wonders' ? 'Spore Reach' : 'Opal Shallows').ground(0).sun(-50, 30), g = R.compile(R.part('one').emit(thing), {seed: 3, ground: 0}), made = performance.now() - t
        const shapes = new Map(); let live = 0, acts = 0; const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]
        g.each(n => { if (n.live.length) live++; if (n.part.acts.length) acts++; if (n.shape) { shapes.set(n.shape, (shapes.get(n.shape) ?? 0) + 1); for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], n.matrix[12 + k]); high[k] = Math.max(high[k], n.matrix[12 + k]) } } })
        t = performance.now(); let triangles = 0; for (const [s, n] of shapes) triangles += s.mesh().index.length / 3 * n
        const surfaces = performance.now() - t, wide = Math.max(high[0] - low[0], high[2] - low[2], .5), tall = Math.max(high[1], .5), far = Math.max(wide * 1.25, tall * 1.7, 1.6)
        rows.push([name.padEnd(12), 'nodes', g.total, 'shapes', shapes.size, 'triangles', Math.round(triangles), 'compile', made.toFixed(0), 'surfaces', surfaces.toFixed(0), 'live', live, 'size', wide.toFixed(1) + ' x ' + tall.toFixed(1), kind === 'wonders' ? 'room ' + thing.space.radius : ''].join(' '))
        const stage = new R.Stage(where.from(far * .5, tall * .45 + .5, far * 1.05).look(0, tall * .45, 0).lens(44).extent(Math.min(60, far)).mist(.3)), session = stage.session = R.sessionFor(null, g, {height: () => 0, land: 0, water: -Infinity}); session.warm(.5); stage.show(g)
        const c = document.createElement('canvas'); for (let i = 0; i < 3; i++) { stage.tick(2 + i / 60, 1 / 60, {at: {x: 99, y: 0, z: 99}, on: false}); stage.draw(c, 480, 300) }
        pictures[name] = c.toDataURL('image/jpeg', .86); stage.dispose()
      } catch (e) { rows.push(name.padEnd(12) + ' FAILED ' + String(e.message).slice(0, 160)) }
      await new Promise(r => setTimeout(r))
    }
    return {rows, pictures}
  }, kind)
  await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/${kind}-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
  console.log(got.rows.join('\n')); if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5))
} finally { await bench.close() }
process.exit(0)
