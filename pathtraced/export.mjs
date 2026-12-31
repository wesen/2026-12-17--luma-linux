// Opens the long world in Chrome, walks to a place, and writes down everything that stands around it: scenes/<name>/scene.json and scene.bin
// for the path tracer (trace.cpp), and before.png, the same view as the page draws it today.
//   node export.mjs --name bloom --at 2893 --turn 0 --pitch 0 --right 0 --wide 60 --size 1920x1200
// With --survey 2870,2880:30,2900 it only takes photos of these places (meters, or meters:degrees to the right) into scenes/survey/.
import { chromium } from '../worlds/node_modules/playwright-core/index.mjs'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = join(HERE, '../worlds/web')
const given = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(' '); return [k, v.join(' ') || 'yes'] }))
const number = (k, usual) => given[k] === undefined ? usual : Number(given[k])
const name = given.name ?? 'bloom', at = number('at', 2893), [W, H] = (given.size ?? '1920x1200').split('x').map(Number)
const view = { turn: number('turn', 0), pitch: number('pitch', 0), right: number('right', 0), up: number('up', 0), wide: number('wide', 60), W, H }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' }
const server = createServer((q, a) => {
  const file = join(WEB, normalize(new URL(q.url, 'http://x').pathname)); if (!file.startsWith(WEB) || !existsSync(file)) return a.writeHead(404).end()
  try { a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) } catch { a.end() }
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const chrome = join(HERE, '.deps/root/opt/google/chrome/chrome')
const browser = await chromium.launch({ executablePath: chrome, chromiumSandbox: false, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1920, height: 600 } }); page.on('pageerror', e => console.error('page:', e.message))
const url = `http://127.0.0.1:${server.address().port}/long.html?ws=9&at=`

// The camera stands where the head of a visitor would be, plus what was asked for.
const HEAD = `window.headFor = v => {
  const { T, pilot } = worlds, raw = pilot.head(), h = { position: new T.Vector3().fromArray(raw.position.toArray?.() ?? raw.position), quaternion: new T.Quaternion().fromArray(raw.quaternion.toArray?.() ?? raw.quaternion) }, yaw = new T.Euler().setFromQuaternion(h.quaternion, 'YXZ').y - v.turn * Math.PI / 180
  const quaternion = new T.Quaternion().setFromEuler(new T.Euler(v.pitch * Math.PI / 180, yaw, 0, 'YXZ')), side = new T.Vector3(1, 0, 0).applyQuaternion(quaternion)
  return { position: h.position.clone().addScaledVector(side, v.right).add(new T.Vector3(0, v.up, 0)), quaternion }
}`
const visit = async m => {
  await page.goto(url + m)
  await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, { timeout: 60000 })
  await page.waitForTimeout(3500); await page.evaluate(HEAD)
}
const photo = v => page.evaluate(v => { const { stage } = worlds.land; stage.U.wind.value = 0; return stage.photo(headFor(v), v.wide * Math.PI / 180, v.W, v.H, stage.settings.style).toDataURL('image/png') }, v).then(s => Buffer.from(s.split(',')[1], 'base64'))

try {
  if (given.survey) {
    mkdirSync(join(HERE, 'scenes/survey'), { recursive: true })
    const spots = given.survey.split(',').map(s => s.split(':').map(Number)); let last = null
    for (const [m, turn = 0, pitch = view.pitch] of spots) {
      if (m !== last) await visit(m); last = m
      writeFileSync(join(HERE, `scenes/survey/${m}_${turn}.png`), await photo({ ...view, turn, pitch, W: 960, H: 600 })); console.log(m, turn)
    }
  } else {
    await visit(at)
    const out = join(HERE, 'scenes', name); mkdirSync(out, { recursive: true })
    writeFileSync(join(out, 'before.png'), await photo(view))
    const { head, size } = await page.evaluate(gather, { view, near: [28, 60], within: number('within', 170) })
    const parts = []; for (let i = 0; i < size; i += 24e6) parts.push(Buffer.from(await page.evaluate(([a, b]) => piece(a, b), [i, Math.min(size, i + 24e6)]), 'base64'))
    writeFileSync(join(out, 'scene.bin'), Buffer.concat(parts)); writeFileSync(join(out, 'scene.json'), JSON.stringify(head))
    console.log(`${name}: ${head.meshes.length} forms, ${head.meshes.reduce((n, m) => n + m.instances, 0)} copies, ${(head.meshes.reduce((n, m) => n + m.triangles * m.instances, 0) / 1e6).toFixed(1)} million triangles, ${(size / 1e6).toFixed(0)} MB`)
    if (head.skipped.length) console.log('not written:', head.skipped.join('; '))
  }
} finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); server.close() }
process.exit(0)

// Runs in the page. For every form: corners with 23 numbers each, triangles, and copies with 25 numbers each.
function gather({ view, near, within }) {
  const { T, land } = worlds, { stage } = land, { position, quaternion } = headFor(view), U = stage.U, chunks = [], meshes = [], skipped = []; let size = 0
  const keep = a => { const at = size; chunks.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); size += a.byteLength; return at }
  const focus = position, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const read = (q, i, c) => q ? q.normalized ? q.array[i * q.itemSize + c] / (2 ** (8 * q.array.BYTES_PER_ELEMENT) - 1) : q.array[i * q.itemSize + c] : 0
  const SHARED = new Map()
  // The corners of one surface. What stands in every corner of it goes here; what stands once for each copy goes into the copy.
  const surface = (g, kind, label) => {
    const a = g.attributes, known = SHARED.get(a.position)?.find(s => s.index === g.index && s.tint === a.iTint && s.data === a.iData); if (known) return known.mesh
    const n = a.position.count, own = q => q && !q.isInstancedBufferAttribute, v = new Float32Array(n * 23)
    if (a.hue) skipped.push('colours for single corners of ' + label)
    for (let i = 0; i < n; i++) {
      const o = i * 23
      for (let c = 0; c < 3; c++) { v[o + c] = read(a.position, i, c); v[o + 3 + c] = read(a.normal, i, c) }
      v[o + 6] = read(a.along, i, 0); v[o + 7] = read(a.across, i, 0); v[o + 8] = read(a.pace, i, 0); v[o + 9] = read(a.pace, i, 1)
      if (own(a.iData)) for (let c = 0; c < 4; c++) v[o + 10 + c] = read(a.iData, i, c)
      if (own(a.iTint)) for (let c = 0; c < 3; c++) { v[o + 14 + c] = read(a.iTint, i, c); v[o + 17 + c] = read(a.iShade, i, c); v[o + 20 + c] = read(a.iTip, i, c) }
    }
    // How far the wind moves it. The page has two numbers for each corner (placed() in stage.js). Here a whole copy leans at once, so one line is laid through them: still + lean * height.
    const sway = q => { const f = [0, 0, 0, 0, 0]; let low = 1e9, high = -1e9; for (let i = 0; i < n; i++) { const y = v[i * 23 + 1], s = q[0](i) + q[1](i) * Math.max(0, v[i * 23 + 6]) ** 1.5; f[0]++; f[1] += y; f[2] += y * y; f[3] += s; f[4] += s * y; low = Math.min(low, y); high = Math.max(high, y) }
      const [c, y, yy, s, sy] = f, rooted = low < .15 * high, d = c * yy - y * y; mesh.mid = y / c; if (rooted) { mesh.still = 0; mesh.lean = yy > 1e-9 ? sy / yy : 0 } else if (d > 1e-6 * c * yy) { mesh.lean = (c * sy - y * s) / d; mesh.still = (s - mesh.lean * y) / c } else { mesh.lean = 0; mesh.still = s / c } }
    const count = Math.min(g.index.count, g.rough ? g.rough[0].count : Infinity)
    const mesh = { label, kind, ownData: own(a.iData), ownInk: own(a.iTint), corners: n, triangles: count / 3, vertexAt: keep(v), indexAt: keep(Uint32Array.from(g.index.array.subarray(0, count))), instances: 0, rows: [] }
    if (a.iSway) sway([0, 1].map(c => own(a.iSway) ? i => read(a.iSway, i, c) : () => read(a.iSway, 0, c)))
    meshes.push(mesh); if (!SHARED.has(a.position)) SHARED.set(a.position, []); SHARED.get(a.position).push({ index: g.index, tint: a.iTint, data: a.iData, mesh }); return mesh
  }
  const copy = (mesh, m, rise, a, i) => {
    const r = new Float32Array(25); r.set(m, 0); if (rise) r[7] -= rise[3] * smooth(rise[2] * .8, rise[2], Math.hypot(focus.x - rise[0], focus.z - rise[1]))
    if (a && !mesh.ownData) for (let c = 0; c < 4; c++) r[12 + c] = read(a.iData, i, c)
    if (a && !mesh.ownInk) for (let c = 0; c < 3; c++) { r[16 + c] = read(a.iTint, i, c); r[19 + c] = read(a.iShade, i, c); r[22 + c] = read(a.iTip, i, c) }
    mesh.rows.push(r); mesh.instances++
  }
  // Plants: every copy around the place, also behind the eye, because it lights what is in front of it and stands in every mirror.
  const { scenery } = stage, all = stage.both.clone(); scenery.sift(all, 'trace', [], position)
  for (const look of scenery.looks.values()) for (const one of look.list) {
    const d = Math.hypot(one.x - position.x, one.z - position.z); if (d > Math.max(within, 0) && one.seen < 400 || d > one.seen + 30) continue
    if (!one.m[0] && !one.m[1] && !one.m[2]) continue
    const f = d < near[0] + 1.1 * one.radius ? 0 : d < near[1] + 2.6 * one.radius ? 1 : 2
    for (const { b, meshes: made } of look.forms[f]) { const g = made.trace?.geometry; if (!g) { skipped.push('form of ' + look.v.name); continue } const s = surface(g, b.kind, look.v.name); s.near = !f; copy(s, one.m, one.rise) }
  }
  // Everything else: animals, things, and the ground.
  stage.whole()
  const kindOf = m => Array.isArray(m) ? 'glass' : m === stage.surface ? 'surface' : m === stage.beam ? 'beam' : m === stage.glass ? 'glass' : 'other'
  for (const o of [...stage.copies.children.filter(m => !m.plant), ...stage.land.children]) {
    if (!o.isMesh || !o.geometry.attributes.iA) { skipped.push('mesh without rows'); continue }
    const g = o.geometry, a = g.attributes, count = Math.min(g.instanceCount, a.iA.count), mesh = surface(g, kindOf(o.material), o.nodes?.[0]?.name ?? 'land'); mesh.near = !!o.nodes
    for (let i = 0; i < count; i++) { const m = [0, 1, 2, 3].map(c => a.iA.array[4 * i + c]).concat([0, 1, 2, 3].map(c => a.iB.array[4 * i + c]), [0, 1, 2, 3].map(c => a.iC.array[4 * i + c])); if (m[0] || m[1] || m[2]) copy(mesh, m, a.iRise ? [0, 1, 2, 3].map(c => a.iRise.array[4 * i + c]) : null, a, i) }
  }
  for (const m of meshes) { const rows = new Float32Array(m.instances * 25); m.rows.forEach((r, i) => rows.set(r, i * 25)); m.rowsAt = keep(rows); delete m.rows }
  const plain = v => v == null || typeof v === 'number' || typeof v === 'boolean' ? v : v.toArray ? v.toArray() : ArrayBuffer.isView(v) || Array.isArray(v) ? Array.from(v, plain) : null
  const uniforms = Object.fromEntries(Object.entries(U).map(([k, { value }]) => [k, plain(value)]))
  window.piece = (a, b) => { const out = new Uint8Array(b - a); let at = 0; for (const c of chunks) { const from = Math.max(a, at), to = Math.min(b, at + c.length); if (to > from) out.set(c.subarray(from - at, to - at), from - a); at += c.length } let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode(...out.subarray(i, i + 32768)); return btoa(s) }
  const w = stage.waterU
  return { size, head: { view, eye: position.toArray(), turn: quaternion.toArray(), uniforms, water: stage.water.visible ? stage.water.position.y : null, meshes, skipped: [...new Set(skipped)] } }
}
