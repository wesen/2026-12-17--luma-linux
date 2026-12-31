// Runs in the page. Says in messages what stands in the world: forms, plants, squares, land, things, and the numbers of the light. record.mjs writes them into a file, and stream.hpp reads them.
// A message: its kind, how many bytes follow, and then these bytes. Everything is a number with four bytes.
//   1 FORM    id (2), kind, own data, own ink, moves, corners, triangles, still, lean, mid, 0, then 23 numbers for each corner and three for each triangle
//   2 PLANT   number, radius, then for each of three levels four ids of forms (0: none)
//   3 SQUARE  layer (0 small, 1 middle, 2 large, 3 a single thing), i, j, x0, z0, x1, z1, far, how many, then for each copy 12 numbers for its place, how far one sees it, how high it is, its plant, and how wide its trunk is
//   4 LAND    ring, i, j, side, corners, triangles, 25 numbers for its only copy, then corners and triangles as in FORM
//   5 THING   form (2), number of its place, number of its mesh there, x, z, how far one sees it, 1 if it stays hidden until the living page says otherwise, how many, then 25 numbers for each copy. The two numbers are its name: living.mjs says by them what has moved. No place: ~0
//   6 NUMBERS meters, x, y of the eye, z, then the numbers in the order of gen/numbers.json, and how well the ground keeps footprints
//   7 WAY     how many, then meters, x, z for each
//   8 SOLID   how many, then x, z and radius of circles that one cannot walk through
//   9 LOOSE   how many, then the plant of each: the sparks, and the giant as a hill on the horizon. Where they are, only the living page knows
//  10 LIMIT   x, z, size of a cell, how many along x and z, then for each one number: below 0 one may walk there (record.mjs)
(() => {
  const read = (q, i, c) => q ? q.normalized ? q.array[i * q.itemSize + c] / (2 ** (8 * q.array.BYTES_PER_ELEMENT) - 1) : q.array[i * q.itemSize + c] : 0, own = q => !!q && !q.isInstancedBufferAttribute
  /** The corners of one surface, with 23 numbers each, its triangles, and how far the wind moves it. What stands in every corner goes here. What stands once for each copy goes into the copy. */
  const formOf = g => {
    const a = g.attributes, n = a.position.count, v = new Float32Array(n * 23), f = { corners: v, ownData: own(a.iData), ownInk: own(a.iTint), still: 0, lean: 0, mid: 0 }
    for (let i = 0; i < n; i++) {
      const o = i * 23
      for (let c = 0; c < 3; c++) { v[o + c] = read(a.position, i, c); v[o + 3 + c] = read(a.normal, i, c) }
      v[o + 6] = read(a.along, i, 0); v[o + 7] = read(a.across, i, 0); v[o + 8] = read(a.pace, i, 0); v[o + 9] = read(a.pace, i, 1)
      if (f.ownData) for (let c = 0; c < 4; c++) v[o + 10 + c] = read(a.iData, i, c)
      if (f.ownInk) for (let c = 0; c < 3; c++) { v[o + 14 + c] = read(a.iTint, i, c); v[o + 17 + c] = read(a.iShade, i, c); v[o + 20 + c] = read(a.iTip, i, c) }
    }
    // The page has two numbers of wind for each corner (placed() in stage.js). Here a whole copy leans at once, so one line is laid through them: still + lean * height.
    if (a.iSway) {
      const at = own(a.iSway) ? i => i : () => 0, s_ = [0, 0, 0, 0, 0]; let low = 1e9, high = -1e9
      for (let i = 0; i < n; i++) { const y = v[i * 23 + 1], s = read(a.iSway, at(i), 0) + read(a.iSway, at(i), 1) * Math.max(0, v[i * 23 + 6]) ** 1.5; s_[0]++; s_[1] += y; s_[2] += y * y; s_[3] += s; s_[4] += s * y; low = Math.min(low, y); high = Math.max(high, y) }
      const [c, y, yy, s, sy] = s_, d = c * yy - y * y; f.mid = y / c
      if (low < .15 * high) f.lean = yy > 1e-9 ? sy / yy : 0; else if (d > 1e-6 * c * yy) { f.lean = (c * sy - y * s) / d; f.still = (s - f.lean * y) / c } else f.still = s / c
    }
    f.triangles = Uint32Array.from(g.index.array.subarray(0, Math.min(g.index.count, g.rough ? g.rough[0].count : Infinity))); return f
  }
  const KINDS = { surface: 0, glass: 1, beam: 2, other: 3 }, LAYER = { small: 0, middle: 1, large: 2 }
  class Sender {
    constructor(stage) { Object.assign(this, { stage, out: [], size: 0, known: new WeakMap(), ids: new Set(), plants: new Map(), told: new Set() }) }
    say(kind, ...parts) { const n = parts.reduce((s, p) => s + p.byteLength, 0), all = new Uint8Array(8 + n); new Uint32Array(all.buffer, 0, 2).set([kind, n]); let at = 8; for (const p of parts) { all.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), at); at += p.byteLength } this.out.push(all); this.size += all.length }
    /** Whole numbers and others in one row. how: u for a whole number. */
    row(how, ...v) { const f = new Float32Array(v.length), u = new Uint32Array(f.buffer); v.forEach((x, i) => { if (how[i] === 'u') u[i] = x; else f[i] = x }); return f }
    /** Says a form, unless it has been said before, and gives back its id: a checksum in two parts. */
    form(g, kind, moves) {
      const a = g.attributes, had = this.known.get(a.position)?.find(k => k.index === g.index && k.tint === a.iTint && k.data === a.iData && k.kind === kind); if (had) return had.id
      const f = formOf(g), wind = moves || (f.still || f.lean ? 1 : 0), head = this.row('uuuuuufffu', KINDS[kind], +f.ownData, +f.ownInk, wind, a.position.count, f.triangles.length / 3, f.still, f.lean, f.mid, 0); let x = 2166136261, y = 0x9E3779B9
      for (const p of [head, f.corners, f.triangles]) for (const w of new Uint32Array(p.buffer)) { x = Math.imul(x ^ w, 16777619); x ^= x >>> 15; y = Math.imul(y ^ w, 0x85EBCA6B); y = y << 13 | y >>> 19 }
      const id = [x >>> 0, y >>> 0 || 1], key = id.join(); if (!this.ids.has(key)) { this.ids.add(key); this.say(1, new Uint32Array(id), head, f.corners, f.triangles) }
      if (!this.known.has(a.position)) this.known.set(a.position, []); this.known.get(a.position).push({ index: g.index, tint: a.iTint, data: a.iData, kind, id }); return id
    }
    plant(look) {
      let n = this.plants.get(look); if (n !== undefined) return n; this.plants.set(look, n = this.plants.size); const ids = new Uint32Array(24), moves = /^medusa/.test(look.v.name) ? 3 : 0
      look.forms.forEach((f, level) => { if (f.length > 4) throw new Error(`${look.v.name} has ${f.length} surfaces`); f.forEach(({ b, meshes }, k) => { if (!meshes.trace) throw new Error(`a form of ${look.v.name} has never been made`); ids.set(this.form(meshes.trace.geometry, b.kind, moves), 8 * level + 2 * k) }) })
      this.say(2, this.row('uf', n, look.v.radius), ids); return n
    }
    square(layer, i, j, [x0, z0, x1, z1], far, list) {
      const rows = new Float32Array(16 * list.length), whole = new Uint32Array(rows.buffer); list.forEach((o, k) => { rows.set(o.m, 16 * k); rows[16 * k + 12] = o.rise[2] || o.seen; rows[16 * k + 13] = o.rise[2] ? o.rise[3] : 0; rows[16 * k + 15] = o.solid || 0; whole[16 * k + 14] = this.plant(o.look) })
      this.say(3, this.row('uuufffffu', layer, i, j, x0, z0, x1, z1, far, list.length), rows)
    }
    /** Everything around the visitor that has not been said yet. */
    world(LAYERS, camera, spot) {
      const { scenery, soil } = this.stage; scenery.warmed?.delete('trace'); if (scenery.had) delete scenery.had.trace; scenery.sift(camera, 'trace', [], spot)          // makes the surfaces of all plants, in all three levels
      for (const [key, c] of scenery.cells) { if (this.told.has(key)) continue; this.told.add(key); const { side, far } = LAYERS[c.layer], own = c.own.filter(o => o.m[0] || o.m[1] || o.m[2]); if (own.length) this.square(LAYER[c.layer], c.i, c.j, [c.i * side, c.j * side, (c.i + 1) * side, (c.j + 1) * side], far, own) }
      for (const o of scenery.single) { if (this.told.has(o)) continue; this.told.add(o); this.square(3, this.told.size, 0, [o.x, o.z, o.x, o.z], o.seen, [o]) }
      for (const [key, m] of soil.tiles) {
        if (this.told.has('land' + key)) continue; this.told.add('land' + key); const g = m.geometry, f = formOf(g), all = Uint32Array.from(m.whole ?? g.index.array), a = g.attributes, r = new Float32Array(25)
        for (let c = 0; c < 4; c++) { r[c] = read(a.iA, 0, c); r[4 + c] = read(a.iB, 0, c); r[8 + c] = read(a.iC, 0, c); r[12 + c] = read(a.iData, 0, c) }
        this.say(4, this.row('uuufuu', m.ring, m.i, m.j, m.ring ? 128 : 32, a.position.count, all.length / 3), r, f.corners, all)
      }
      if (this.stage.dry) for (const [key, m] of this.stage.dry.tiles) { if (this.told.has('dry' + key)) continue; this.told.add('dry' + key); this.thing(m, ~0, 0, [(m.ti + .5) * 24, (m.tj + .5) * 24], 110, 0) }          // walls of dry stone (drywall.js)
      const walls = []; for (const v of scenery.walls) { if (this.told.has(v)) continue; this.told.add(v); const i = Math.floor((v + 32768) / 65536), j = v - i * 65536; walls.push((i + .5) * .3, (j + .5) * .3, .42) } this.solid(walls)
    }
    solid(list) { if (list.length) this.say(8, this.row('u', list.length / 3), Float32Array.from(list)) }
    /** One mesh of a place, with all of its copies, also those that are not to be seen now: living.mjs counts them in the same way. */
    thing(o, place, n, [x, z], far, how) {
      const g = o.whole ?? o.geometry, a = g?.attributes, s = this.stage; if (!o.isMesh || !a?.iA) return; const count = Math.min(o.whole ? a.iA.count : g.instanceCount, a.iA.count), rows = new Float32Array(25 * count), m = o.material, kind = Array.isArray(m) || m === s.glass ? 'glass' : m === s.surface ? 'surface' : m === s.beam ? 'beam' : 'other'
      for (let i = 0; i < count; i++) {
        const r = 25 * i; for (let c = 0; c < 4; c++) { rows[r + c] = read(a.iA, i, c); rows[r + 4 + c] = read(a.iB, i, c); rows[r + 8 + c] = read(a.iC, i, c); if (!own(a.iData)) rows[r + 12 + c] = read(a.iData, i, c) }
        if (!own(a.iTint)) for (let c = 0; c < 3; c++) { rows[r + 16 + c] = read(a.iTint, i, c); rows[r + 19 + c] = read(a.iShade, i, c); rows[r + 22 + c] = read(a.iTip, i, c) }
      }
      if (count) this.say(5, new Uint32Array(this.form(g, kind, 0)), this.row('uufffuu', place, n, x, z, far, how, count), rows)
    }
    /** A landmark or a herd: everything in it, and what of it one cannot walk through. */
    place(p, number) {
      let n = 0; for (const o of p.meshes.values()) this.thing(o, number, n++, p.at, p.always ? 1e9 : p.radius + Math.min(p.see, 270), +(p.hidden || p.always || false))
      const reach = p.radius + 8, seen = new Set(), list = []; for (let x = Math.floor((p.at[0] - reach) / 1.5) * 1.5 + .75; x < p.at[0] + reach; x += 1.5) for (let z = Math.floor((p.at[1] - reach) / 1.5) * 1.5 + .75; z < p.at[1] + reach; z += 1.5) for (const [a, b, r] of p.solid(x, z)) if (r === .42 && !seen.has(a + ',' + b)) { seen.add(a + ',' + b); list.push(a, b, r) } this.solid(list)
    }
    /** What belongs to no square: the sparks, and the hill on the horizon. */
    get loose() { const { loose, single } = this.stage.scenery, no = new Set(single); return loose.filter(o => !no.has(o)) }
    sayLoose() { const all = this.loose, ids = all.map(o => this.plant(o.look)); this.say(9, this.row('u', all.length), Uint32Array.from(ids)) }
    /** All messages since the last time, as text that a browser can hand over. */
    take() { const all = new Uint8Array(this.size); let at = 0, s = ''; for (const p of this.out) { all.set(p, at); at += p.length } this.out = []; this.size = 0; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768)); return btoa(s) }
  }
  window.Sender = Sender; window.formOf = formOf
})()
