// Runs in the page, for living.mjs. The page lives here without drawing anything: it moves the animals, Wick and the sparks and lets the story go on, for a visitor who walks somewhere else. After each step it says what has moved, and hears where the visitor is.
// A message is of kind 11: seconds, how many copies have moved, how many animals are near, how many places have changed. Then for each copy the number of its place and mesh (place * 65536 + mesh), its row, 12 numbers for where it is, and how much it glows.
// Then x, z and radius of every animal that is near, as one cannot walk through them. Then for each place its number, x, z, and 1 if it is hidden.
(() => {
  const LOOSE = 0xFFFF0000, STEP = 1000 / 30
  window.live = async (spot, address) => {
    const { T, land } = worlds, { stage } = land, places = [...stage.places.values()].map(p => ({ p, meshes: [...p.meshes.values()], told: [] })), { loose } = new Sender(stage), before = new Float32Array(12 * loose.length), away = { at: { x: 99, y: 0, z: 99 }, on: false }
    window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 120)); land.arrive({ x: spot[0], z: spot[2] })          // from here on the page draws nothing any more
    stage.held_ = { position: new T.Vector3(), quaternion: new T.Quaternion(), ipd: 0, w: 320, h: 100, tall: 1, turn: 0 }; const f = new Float32Array(1 << 20), u = new Uint32Array(f.buffer), began = performance.now(); let last = began, first = true
    const moved = (what, row, v, o, glow) => { u[n] = what; u[n + 1] = row; for (let c = 0; c < 12; c++) f[n + 2 + c] = v[o + c]; f[n + 14] = glow; n += 15; many++ }; let n = 0, many = 0; const m = new Float32Array(12)
    for (;;) {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000), [x, y, z, yaw, a, b, c] = spot; last = now; land.clock += dt; stage.held_.position.set(x, y, z); stage.held_.quaternion.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2))
      land.step(dt, [x, y, z], yaw, [a, b, c]); land.news(); stage.tick(land.clock, dt, away); n = 6; many = 0; let bodies = 0, changed = 0
      for (const [i, { p, meshes, told }] of places.entries()) if (first || p.awake && !p.hidden) for (const [k, o] of meshes.entries()) {
        const g = o.whole ?? o.geometry, q = g?.attributes; if (!o.isMesh || !q?.iA) continue; const A = q.iA.array, B = q.iB.array, C = q.iC.array, G = q.iData, own = !G.isInstancedBufferAttribute, count = Math.min(o.whole ? q.iA.count : g.instanceCount, q.iA.count), was = told[k] ??= new Float32Array(13 * q.iA.count).fill(NaN)
        for (let r = 0; r < count && n < f.length - 4000; r++) {
          const w = 13 * r, j = 4 * r, glow = own ? 0 : G.array[j + 2]; let new_ = !(Math.abs(was[w + 12] - glow) < .004); for (let c = 0; c < 4 && !new_; c++) new_ = !(Math.abs(was[w + c] - A[j + c]) < 1e-4 && Math.abs(was[w + 4 + c] - B[j + c]) < 1e-4 && Math.abs(was[w + 8 + c] - C[j + c]) < 1e-4); if (!new_) continue
          for (let c = 0; c < 4; c++) { was[w + c] = m[c] = A[j + c]; was[w + 4 + c] = m[4 + c] = B[j + c]; was[w + 8 + c] = m[8 + c] = C[j + c] } was[w + 12] = glow; moved(i * 65536 + k, r, m, 0, glow)
        }
      }
      for (const [i, o] of loose.entries()) { const on = o.seen > 0; let new_ = false; for (let c = 0; c < 12; c++) { const v = on ? o.m[c] : 0; if (before[12 * i + c] !== Math.fround(v)) { before[12 * i + c] = v; new_ = true } } if (new_) moved(LOOSE, i, before, 12 * i, 0) }
      for (const { p } of places) if (p.awake && !p.hidden && p.solid && Math.hypot(p.at[0] - x, p.at[1] - z) < p.radius + 14) for (const [a, b, r] of p.solid(x, z)) if (r !== .42 && Math.hypot(a - x, b - z) < 12) { f[n++] = a; f[n++] = b; f[n++] = r; bodies++ }
      for (const [i, o] of places.entries()) { const { p } = o, key = p.at[0] + ',' + p.at[1] + ',' + !!p.hidden; if (o.key === key) continue; o.key = key; u[n++] = i; f[n++] = p.at[0]; f[n++] = p.at[1]; u[n++] = +!!p.hidden; changed++ }
      u[0] = 11; u[1] = 4 * (n - 2); f[2] = (now - began) / 1000; u[3] = many; u[4] = bodies; u[5] = changed; first = false
      const to = await (await fetch(address, { method: 'POST', body: f.slice(0, n) })).json(); if (!to) return; if (to.length) spot = to; await new Promise(r => setTimeout(r, Math.max(1, STEP - (performance.now() - now))))
    }
  }
})()
