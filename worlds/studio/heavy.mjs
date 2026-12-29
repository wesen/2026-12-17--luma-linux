// Which plants are heavy? For each place: how many triangles go to the graphics chip for one eye, and which layers they come from, the heaviest first. From worlds/:
//   node studio/heavy.mjs [--top 8] [--try <file> <old text> <new text>] pose ...          pose: meters[:turn[:tilt]], as for look.mjs. The laptop's chip likes one million, and it can take two.
// Everything is drawn twice, first the distances and then the colors, and once more twice where water mirrors it. All numbers count that.
// near, middle, far: how many copies stand there in each of the three forms, and how many triangles one of them has. Whoever is heavy in the form for far away has to get simpler there. Whoever is heavy nearby stands too densely, or has too many leaves.
import './help.mjs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const ti = args.indexOf('--top'), top = ti < 0 ? 8 : +args.splice(ti, 2)[1], {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1280, height: 800})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { const often = text.split(was).length - 1; if (often !== 1) throw new Error(`this text stands ${often} times in ${f}, and not once: ${was}`); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
try {
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops) }, [...new Set(args.map(p => +p.split(':')[0]))])
  for (const pose of args) console.log(await b.page.evaluate(async ([pose, m, turn = 0, tilt = -3, top]) => {
    const s = window.S, {stage, R} = s, view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, card = R.Stage.card; s.go(m, view, .5)
    stage.hold(s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180}), view, .5); stage.lampsAt = -1e9; stage.tick(3, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); for (let k = 0; k < 2; k++) { stage.sun(); stage.world(0); stage.world(1) }
    // Who does every mesh belong to? Then each single order to the chip is written down with this name.
    const owner = new Map(), rows = {}, k = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : Math.round(n / 1000) + ' thousand'
    for (const look of stage.scenery.looks.values()) look.forms.forEach((bodies, f) => { for (const {b, meshes} of bodies) for (const mesh of Object.values(meshes)) owner.set(mesh, {name: look.v.name, plant: true, f, each: b.triangles}) })
    for (const [name, place] of stage.places) for (const mesh of place.meshes.values()) owner.set(mesh, {name})
    const draw = card.renderBufferDirect; let all = 0, calls = 0, passes = new Set()
    card.info.autoReset = false; card.info.reset(); card.renderBufferDirect = function (camera, scene, g, material, o, group) {
      const was = card.info.render.triangles; draw.call(card, camera, scene, g, material, o, group); const n = card.info.render.triangles - was; all += n; calls++; if (n < 3) return
      const who = owner.get(o) ?? (o.placed?.[0]?.look ? {name: 'warming up ' + o.placed[0].look.v.name} : null) ?? {name: o.parent === stage.land ? 'the ground' : (o.name || o.parent?.name || o.type) + ' ' + (o.nodes?.[0]?.name ?? '') + ' ' + g.instanceCount + ' x ' + Math.round((g.index?.count ?? 0) / 3)}, r = rows[who.name] ??= {sum: 0, calls: 0, plant: who.plant, forms: [{}, {}, {}]}; r.sum += n; r.calls++; passes.add(camera.uuid + (card.getRenderTarget()?.uuid ?? ''))
      if (who.plant) { const e = r.forms[who.f]; e[o.uuid] = [g.instanceCount, who.each] }
    }
    stage.scenery.news++; stage.world(0); card.renderBufferDirect = draw
    const list = Object.entries(rows).sort((a, b) => b[1].sum - a[1].sum), form = e => { const l = Object.values(e); return l.length ? `${Math.max(...l.map(q => q[0]))} x ${l.reduce((n, q) => n + q[1], 0)}` : '-' }
    return `${pose.padEnd(12)} ${k(all)} triangles in ${calls} calls\n` + list.slice(0, top).map(([n, r]) => `    ${n.padEnd(34)} ${k(r.sum).padStart(12)} in ${String(r.calls).padStart(3)} calls` + (r.plant ? '   ' + r.forms.map((e, f) => `${['near', 'middle', 'far'][f]} ${form(e)}`).join('   ') : '')).join('\n')
  }, [pose, ...pose.split(':').map(Number).concat([undefined, undefined]).slice(0, 3).map((v, i) => v ?? [0, 0, -3][i]), top]))
} catch (e) { console.log('FAILED', e.message.slice(0, 700), b.wrong) } finally { await b.close() }
process.exit()
