// What is this in my picture? For every plant it says which layer of which file has let it grow, where it stands, how tall it is, and how close to your eyes it comes. From worlds/:
//   node studio/what.mjs <pose> [<from the left> <from the top>] ...        pose: as for look.mjs. The two numbers are percent of the picture. As many points as you like
//   node studio/what.mjs 2878:0:4                                            without a point: everything that covers this picture, the largest first. So you find what hangs in somebody's face
// --glasses: the picture of the glasses, which is narrower. --try <file> <old text> <new text>: as for look.mjs
import './help.mjs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const gi = args.indexOf('--glasses'), glasses = gi >= 0; if (glasses) args.splice(gi, 1)
const [pose, ...rest] = args, [m, turn = 0, tilt = -3, aside = 0, up = 0] = (pose ?? '').split(':').map(Number), points = []; for (let i = 0; i + 1 < rest.length; i += 2) points.push([+rest[i], +rest[i + 1]])
if (!pose || !Number.isFinite(m) || rest.length % 2 || points.flat().some(v => !(v >= 0 && v <= 100))) { console.error('It needs a pose, and then two numbers from 0 to 100 for each point: node studio/what.mjs 2878:0:4 15 80'); process.exit(1) }
const {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1280, height: 800})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { const often = text.split(was).length - 1; if (often !== 1) throw new Error(`this text stands ${often} times in ${f}, and not once: ${was}`); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
try {
  const lines = await b.page.evaluate(async ([m, turn, tilt, aside, up, diagonal, points]) => {
    const s = await (await import('/test/spot.js')).spot('', [m], 'ink', { quick: true }), {stage, T, V} = s, view = {width: 1280, height: 800, ipd: 0, x: 0, y: 0, diagonal}; stage.single = true; s.go(m, view, 1)
    const head = s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180, aside, up}); for (let k = 0; k < 3; k++) { stage.hold(head, view, 1); stage.lampsAt = -1e9; stage.tick(3 + k / 60, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); stage.sun(); stage.world(0) }
    const [{known, LAND, WATER}, {layerOf}] = await Promise.all([import('/studio/see.js'), import('/luma/ecology.js')]), wide = points.length ? 1280 : 96, high = points.length ? 800 : 60, raw = known(stage, wide, high)
    const world = stage.camera.matrixWorldInverse.clone().invert(), e = world.elements, eye = [e[12], e[13], e[14]], ahead = [-e[8], -e[9], -e[10]], back = stage.camera.projectionMatrix.clone().invert(), at = new T.Vector3()
    // Everything that could be in the picture, with the way back from the world into its own measures.
    const near = []; for (const look of stage.scenery.looks.values()) for (const one of look.list) {
      const r = one.radius * 1.25, c = [one.x, one.y + one.radius * .5, one.z], d = Math.hypot(c[0] - eye[0], c[2] - eye[2]), depth = (c[0] - eye[0]) * ahead[0] + (c[1] - eye[1]) * ahead[1] + (c[2] - eye[2]) * ahead[2]; if (one.seen < 0 || d > one.seen || depth < -r) continue
      near.push({ one, look, r, c, depth, d })
    }
    const wayIn = q => q.back ??= (() => { const [a, b, c, x, d, e, f, y, g, h, i, z] = q.one.m; return new T.Matrix4().set(a, b, c, x, d, e, f, y, g, h, i, z, 0, 0, 0, 1).invert().elements })()
    const formOf = q => q.look.v.forms[q.d < 1.1 * q.one.radius + 7 ? 0 : q.d < 2.6 * q.one.radius + 18 ? 1 : 2]
    /** The crossing of a line with the surface of a plant that lies closest to so many meters: how far it misses them. */
    const miss = (q, dir, want) => {
      const k = wayIn(q), o = [0, 1, 2].map(i => k[i] * eye[0] + k[4 + i] * eye[1] + k[8 + i] * eye[2] + k[12 + i]), v = [0, 1, 2].map(i => k[i] * dir[0] + k[4 + i] * dir[1] + k[8 + i] * dir[2]); let best = 1e9
      for (const { g } of formOf(q).bodies) { const p = g.attributes.position.array, n = g.index.array; for (let i = 0; i < n.length; i += 3) {
        const a = 3 * n[i], b = 3 * n[i + 1], c = 3 * n[i + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2]
        const px = v[1] * wz - v[2] * wy, py = v[2] * wx - v[0] * wz, pz = v[0] * wy - v[1] * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue
        const tx = o[0] - p[a], ty = o[1] - p[a + 1], tz = o[2] - p[a + 2], f = (tx * px + ty * py + tz * pz) / det; if (f < -.02 || f > 1.02) continue
        const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, h = (v[0] * qx + v[1] * qy + v[2] * qz) / det; if (h < -.02 || f + h > 1.02) continue
        const t = (wx * qx + wy * qy + wz * qz) / det; if (t > 0) best = Math.min(best, Math.abs(t - want))
      } } return best
    }
    const name = q => { const l = q.one.order === undefined ? null : layerOf(q.one.order); return l ? `'${l.name}' (${l.kind === 'cover' ? 'cover' : 'a ' + l.kind}, luma/places/${l.part}.js)` : q.one.fixed ? `'${q.one.fixed.kind}', a single thing` : `'${stage.scenery.kinds[q.look.v.name]?.called ?? q.look.v.name}', from the table in cast.js` }
    const where = (x, z) => { const w = V.toWay(x, z), side = -w.side * w.far; return `${w.meters.toFixed(1)} m, ${Math.abs(side).toFixed(1)} to the ${side < 0 ? 'left' : 'right'}` }
    const tall = q => (q.look.v.high * Math.hypot(q.one.m[1], q.one.m[5], q.one.m[9])).toFixed(1)
    const ask = (u, v) => {
      const i = Math.min(wide - 1, Math.floor(u * wide)), j = Math.min(high - 1, Math.floor((1 - v) * high)), k = 4 * (j * wide + i), who = raw[k], far = raw[k + 1], flat = raw[k + 2]; if (far > 900) return { kind: 'sky' }
      at.set(2 * (i + .5) / wide - 1, 2 * (j + .5) / high - 1, .5).applyMatrix4(back).applyMatrix4(world); let dir = [at.x - eye[0], at.y - eye[1], at.z - eye[2]]; const l = dir[0] * ahead[0] + dir[1] * ahead[1] + dir[2] * ahead[2]; dir = dir.map(q => q / l)          // now so many steps of dir are so many meters of depth
      const spot = [0, 1, 2].map(i => eye[i] + far * dir[i]), away = far * Math.hypot(...dir); if (Math.abs(who - LAND) < 1e-4) return { kind: flat > .7 ? 'ground' : 'rock', spot, away }; if (Math.abs(who - WATER) < 1e-4) return { kind: 'water', spot, away }
      let best = null, least = .25 + .03 * far; const could = []
      for (const q of near) { if (Math.abs(q.depth - far) > q.r * 1.3 + 1) continue; const x = spot[0] - q.c[0], y = spot[1] - q.c[1], z = spot[2] - q.c[2]; if (x * x + y * y + z * z > (q.r + .4) ** 2) continue; could.push(q); const d = miss(q, dir, far); if (d < least) { least = d; best = q } }
      // The wind has bent it, or it is thinner than a point: then a line right beside this one meets it.
      for (const wider of [.006, .015, .03]) { if (best) break; for (let a = 0; a < 8; a++) { const h = wider * Math.cos(a * Math.PI / 4), k = wider * Math.sin(a * Math.PI / 4), beside = [0, 1, 2].map(i => dir[i] + h * e[i] + k * e[4 + i]); for (const q of could) { const d = miss(q, beside, far); if (d < least) { least = d; best = q } } } }
      if (best) return { kind: 'plant', q: best, spot, away }
      let place = null, close = 1e9; for (const p of stage.places.values()) { const [px, pz] = p.at ?? [1e9, 1e9], d = Math.hypot(px - spot[0], pz - spot[2]) - (p.radius ?? 5); if (d < close) { close = d; place = p } } return { kind: 'thing', name: close < 3 ? place.name : null, spot, away }
    }
    const simple = a => a.kind === 'thing' ? a.name ? `'${a.name}', from things or living` : 'an animal, a lamp in the air, or something very thin' : a.kind
    if (points.length) return points.map(([x, y]) => { const a = ask(x / 100, y / 100), from = `${x} from the left, ${y} from the top: `; return from + (a.kind === 'sky' ? 'the sky.' : a.kind === 'plant' ? `${name(a.q)}. This part of it is ${a.away.toFixed(1)} m from your eyes. It stands at ${where(a.q.one.x, a.q.one.z)} of the trail, and it is ${tall(a.q)} m tall.` : `${simple(a)}, ${a.away.toFixed(1)} m from your eyes, at ${where(a.spot[0], a.spot[2])} of the trail.`) })
    const all = new Map(); let n = 0
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const a = ask((i + .5) / wide, (j + .5) / high), key = a.kind === 'plant' ? name(a.q) : simple(a), g = all.get(key) ?? { n: 0, near: 1e9, ones: new Map() }; all.set(key, g); g.n++; n++; if (a.away) g.near = Math.min(g.near, a.away); if (a.q) { const o = g.ones.get(a.q) ?? { n: 0, near: 1e9 }; o.n++; o.near = Math.min(o.near, a.away); g.ones.set(a.q, o) } }
    const share = v => (100 * v / n).toFixed(v / n < .095 ? 1 : 0).padStart(4) + ' %'
    return [...all].filter(([, g]) => g.n / n > .004).sort((a, b) => b[1].n - a[1].n).map(([key, g]) => {
      const [q, o] = [...g.ones].sort((a, b) => b[1].n - a[1].n)[0] ?? []; return `${share(g.n)}  ${key}${g.near < 1e9 ? `, from ${g.near.toFixed(1)} m on` : ''}${o && o.n / n > .03 ? `. One of them covers ${(100 * o.n / n).toFixed(0)} % by itself, ${o.near.toFixed(1)} m from your eyes: it stands at ${where(q.one.x, q.one.z)}, and is ${tall(q)} m tall` : ''}`
    })
  }, [m, turn, tilt, aside, up, (glasses ? 52 : 85) * Math.PI / 180, points])
  console.log(lines.join('\n')); if (b.wrong.length) console.log(b.wrong)
} catch (e) { console.log('FAILED', e.message.slice(0, 900), b.wrong) } finally { await b.close() }
process.exit()
