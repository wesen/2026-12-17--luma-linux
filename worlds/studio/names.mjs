// Which color names of lib/palettes.js paint the view from a place? From worlds/:
//   node studio/names.mjs 3600              how much of the picture each name covers, largest first, above half a percent
//   node studio/names.mjs 3600 700,520      which two or three names paint this point (pixels from the left and from the top, as in look.mjs)
//   node studio/names.mjs 3600 --sheet /tmp/names.jpg   one sheet: for each name above half a percent, what it paints in the picture, the rest dark
// It draws the view once, then changes each of the 29 names a little in every palette that paints this place, draws again, and compares the two pictures.
// The difference is how much a name matters there; each point belongs to the name that matters most there. One page, one grown world, 29 changes.
import './help.mjs'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), si = args.indexOf('--sheet'), sheet = si < 0 ? null : args.splice(si, 2)[1], [ms, pt] = args, m = +ms
if (!ms || !Number.isFinite(m) || (si >= 0 && !sheet)) { console.log('usage: node studio/names.mjs <meters> [x,y] [--sheet <file.jpg>]'); process.exit(1) }
const point = pt?.includes(',') ? pt.split(',').map(Number) : null
if (point && (point.length !== 2 || !point.every(Number.isFinite))) { console.log('a point is written as x,y, such as 700,520'); process.exit(1) }
const {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1280, height: 800})
try {
  await b.page.goto(b.url)
  const out = await b.page.evaluate(async ([m, point, wantSheet]) => {
    const {NAMES, palettes, color, shadowOf} = await import('/lib/palettes.js'), S = window.S = await (await import('/test/spot.js')).spot('', [m], 'ink', {quick: true})
    const {stage, R, V} = S, view = {width: 1280, height: 800, ipd: 0, x: 0, y: 0, diagonal: 85 * Math.PI / 180}, far = {at: {x: 9999, y: 0, z: 9999}, on: false}
    stage.single = true
    S.go(m, view, 1)
    const head = S.head(m, {turn: 0, tilt: -3 * Math.PI / 180, aside: 0, up: 0})
    stage.hold(head, view, 1); for (let k = 0; k < 3; k++) { stage.lampsAt = -1e9; stage.tick(3 + k / 60, 1 / 60, far) } stage.sun(); stage.world(0)
    // read one eye's finished picture from the top left, as look.mjs does
    const grab = () => {
      const {w, h} = stage.held_, d = new Uint8Array(4 * w * h), o = new Uint8Array(4 * w * h)
      R.Stage.card.readRenderTargetPixels(stage.pairs[0].sides[0].page, 0, 0, w, h, d)
      for (let y = 0; y < h; y++) o.set(d.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y)
      return {d: o, w, h}
    }
    const base = grab(), {w, h} = base, npx = w * h, B = base.d, LIN = new Float32Array(256)
    for (let i = 0; i < 256; i++) LIN[i] = (i / 255) ** 2.2
    // A small change of a color in linear light, the same size for every name, whichever way it starts.
    const DLT = .22, pert = c => c.map(v => Math.min(1, Math.max(0, v + (v < .5 ? DLT : -DLT))))
    const lin = new Map(), baseCol = (key, n) => { const k = key + '|' + n; let c = lin.get(k); if (!c) { c = color(n, palettes[key]); lin.set(k, c) } return c }
    const vpal = (key, n, cache) => { let p = cache.get(key); if (!p) { const a = palettes[key], b = {...a}; b[n] = pert(color(n, a)); p = b; cache.set(key, p) } return p }
    // What the ground was painted with, worked out again for one name at a time.
    const groundTiles = [...(stage.soil?.tiles?.values() ?? [])], names3 = ['lawn', 'under', 'stone']
    const paintGround = n => {
      const pick = (key, name) => name === n ? pert(baseCol(key, name)) : baseCol(key, name)
      for (const tile of groundTiles) {
        const a = tile.geometry.attributes, pos = a.position.array, ti = a.iTint.array, sh = a.iShade.array, tp = a.iTip.array, ring = tile.ring ? 1 : 0, count = pos.length / 3
        for (let k = 0; k < count; k++) {
          const x = pos[3 * k], z = pos[3 * k + 2], y = stage.heights.plan(x, z), q0 = V.toWay(x, z), {a: p, b: q, t} = V.paintAt(q0.part), patches = stage.scenery.growth?.floor?.(x, z, y, q0, ring)
          for (let c = 0; c < 3; c++) {
            const lo = pick(p, names3[c]), hi = pick(q, names3[c]), ar = c === 0 ? ti : c === 1 ? sh : tp
            for (let r = 0; r < 3; r++) ar[3 * k + r] = 65535 * Math.min(1, lo[r] + (hi[r] - lo[r]) * t)
          }
          if (patches) for (const [name, share] of patches) { const A = pick(p, name), C = pick(q, name); for (let r = 0; r < 3; r++) { const was = ti[3 * k + r]; ti[3 * k + r] = was + (65535 * Math.min(1, A[r] + (C[r] - A[r]) * t) - was) * share } }
        }
        for (const at of [a.iTint, a.iShade, a.iTip]) at.needsUpdate = true
      }
    }
    // Every painted piece of every plant and thing in this view: which names it depends on, and how to paint its corners again.
    const SHADOW = {stone: 'slate', slate: 'ridge', moss: 'under', mint: 'moss', lawn: 'turf', turf: 'under', under: 'deep', bark: 'dark', barkHi: 'bark', flower: 'red', red: 'wine', petal: 'flower', straw: 'stain', wood: 'stain', foam: 'water', water: 'deep', light: 'flower', sun: 'petal', haze: 'far', far: 'range', cliff: 'range', range: 'ridge', stain: 'wine'}
    const depNames = v => {
      const out = []
      const add = (x, shadow = false) => {
        if (x == null) return
        if (typeof x === 'string') {
          if (x[0] === '#') { if (shadow) out.push('ink'); return }
          const name = x.includes('@') ? x.slice(0, x.indexOf('@')) : x; out.push(name); if (shadow) out.push(SHADOW[name] ?? 'ink')
        } else if (x.a !== undefined) { add(x.a, shadow); add(x.b, shadow) } else if (x.shadow !== undefined) add(x.shadow, true)
      }
      return out
    }
    const pieces = new Map()
    for (const look of stage.scenery?.looks?.values() ?? []) for (const form of look.forms) for (const {b: body} of form) {
      const inks = body.inks.get(look.palette); if (!inks || pieces.has(inks.iTint.array)) continue
      const list = []
      for (const [node, v, n, hue] of body.from) {
        const p = node.paint, deps = new Set([...depNames(p.tint), ...depNames(p.fade ?? p.tint), ...(p.shade !== undefined ? depNames(p.shade) : depNames(p.tint, true))])
        if (hue) for (const c of hue.list) { for (const d of depNames(c)) deps.add(d); for (const d of depNames(c, true)) deps.add(d) }
        list.push({v, n, hue, deps, paint: p})
      }
      pieces.set(inks.iTint.array, {palette: look.palette, inks, list})
    }
    const writePiece = (piece, entry, pal) => {
      const {inks} = piece, p = entry.paint, tint = p.tint ?? 'stone', three = [color(tint, pal), p.shade !== undefined ? color(p.shade, pal) : shadowOf(tint, pal), color(p.fade ?? tint, pal)], arrs = [inks.iTint.array, inks.iShade.array, inks.iTip.array], {v, n, hue} = entry
      for (let c = 0; c < 3; c++) { const [r, g, b] = three[c].map(q => Math.round(Math.min(1, Math.max(0, q)) * 65535)); for (let i = v; i < v + n; i++) { const at = 3 * i; arrs[c][at] = r; arrs[c][at + 1] = g; arrs[c][at + 2] = b } }
      if (!hue) return
      const {list, share} = hue, m = list.length, C = list.map(c => color(c, pal)), D = list.map(c => shadowOf(c, pal))
      for (let i = v; i < v + n; i++) {
        let sum = 0; for (let j = 0; j < m; j++) sum += share[i * m + j]; if (!(sum > 0)) continue
        const k = Math.min(1, sum)
        for (let c = 0; c < 3; c++) { const from = c === 1 ? D : C, ar = arrs[c]; for (let q = 0; q < 3; q++) { let s = 0; for (let j = 0; j < m; j++) s += share[i * m + j] * from[j][q]; const at = 3 * i + q; ar[at] = Math.round(ar[at] + (Math.min(1, Math.max(0, s / sum)) * 65535 - ar[at]) * k) } }
      }
    }
    const paintPieces = (n, on) => {
      const cache = new Map(), touched = new Set()
      for (const piece of pieces.values()) {
        const pal = on ? vpal(piece.palette, n, cache) : palettes[piece.palette]
        for (const entry of piece.list) if (entry.deps.has(n)) { writePiece(piece, entry, pal); touched.add(piece) }
      }
      for (const piece of touched) for (const key of ['iTint', 'iShade', 'iTip']) piece.inks[key].needsUpdate = true
    }
    // Landmarks and animals of the stage keep their colors in the same three attributes; recolor() already knows them.
    const paintStage = (n, on) => { const a = stage.palette, p = on ? (() => { const b = {...a}; b[n] = pert(color(n, a)); return b })() : a; stage.palette = p; stage.recolor(false) }
    const U = stage.U, basePalette = {...stage.palette}, baseU = Object.fromEntries(NAMES.map(n => [n, color(n, basePalette).slice()])), baseLamp = U.lampColor?.value?.clone?.()
    const best = new Float32Array(npx), owner = new Int8Array(npx).fill(-1), pointW = new Float32Array(NAMES.length), Q = 2400, TH = 16 / Q
    // pixels are compared in linear light, as the scene paints them before the printer lifts them
    const score = (a, b) => (Math.abs(LIN[a] - LIN[b]) + Math.abs(LIN[a + 1] - LIN[b + 1]) + Math.abs(LIN[a + 2] - LIN[b + 2])) / 3
    for (let ni = 0; ni < NAMES.length; ni++) {
      const n = NAMES[ni]
      paintStage(n, true); paintGround(n); paintPieces(n, true)
      U['c_' + n].value.set(...pert(color(n, basePalette))); if (n === 'light' && baseLamp) U.lampColor.value.set(...pert(color('light', basePalette)))
      stage.world(0)
      const vpic = grab().d
      for (let i = 0, p = 0; i < npx; i++, p += 4) { const d = score(B[p], vpic[p]); if (d > best[i]) { best[i] = d; owner[i] = ni } }
      if (point) {
        const x0 = Math.max(0, Math.min(w - 1, Math.round(point[0]))), y0 = Math.max(0, Math.min(h - 1, Math.round(point[1])))
        let sum = 0, cnt = 0; for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y0 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x0 + 1); x++) { const p = 4 * (y * w + x); sum += score(B[p], vpic[p]); cnt++ }
        const c = baseU[n]; pointW[ni] = sum / cnt * ((c[0] + c[1] + c[2]) / 3)
      }
      if (n === 'light' && baseLamp) U.lampColor.value.copy(baseLamp)
      stage.palette = basePalette; U['c_' + n].value.set(...baseU[n]); paintStage(n, false); paintPieces(n, false)
    }
    // each point belongs to the name that matters most there; only points where some name matters are counted
    const cnt = new Uint32Array(NAMES.length), sy = new Float64Array(NAMES.length)
    for (let i = 0; i < npx; i++) { const o = owner[i]; if (o >= 0 && best[i] >= TH) { cnt[o]++; sy[o] += i / w | 0 } }
    const top = NAMES.map((n, i) => [n, 100 * cnt[i] / npx, cnt[i] ? sy[i] / cnt[i] / h : 0, i]).filter(([, s]) => s > .5).sort((a, b) => b[1] - a[1])
    const where = y => y < 1 / 3 ? 'above' : y > 2 / 3 ? 'below' : 'middle'
    const line = `${m}   ${top.map(([n, s, y]) => `${n} ${Math.round(s)} % (${where(y)})`).join('   ')}`
    let pointLine = null
    if (point) {
      const total = pointW.reduce((a, b) => a + b, 0) || 1, all = [...pointW].map((v, i) => [NAMES[i], 100 * v / total]).sort((a, b) => b[1] - a[1]), list = all.filter(([, s]) => s >= 4).slice(0, 3)
      while (list.length < 2 && list.length < all.length && all[list.length][1] > 0) list.push(all[list.length])
      pointLine = `${m} at ${point[0]},${point[1]}: ${list.map(([n, s]) => `${n} ${Math.round(s)} %`).join(', ')}`
    }
    let sheetUrl = null, tiles = 0
    if (wantSheet && top.length) {
      const tw = 420, th = Math.round(tw * h / w), cols = 3, rows = Math.ceil(top.length / cols), cv = document.createElement('canvas'), x = cv.getContext('2d'), tmp = document.createElement('canvas'), tx = tmp.getContext('2d'), im = tx.createImageData(w, h), pad = 4
      cv.width = cols * (tw + pad) + pad; cv.height = rows * (th + pad) + pad; x.fillStyle = '#161616'; x.fillRect(0, 0, cv.width, cv.height); tmp.width = w; tmp.height = h
      im.data.set(B); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255
      top.forEach(([n, s, , ni], k) => {
        const dat = im.data
        for (let i = 0, p = 0; i < npx; i++, p += 4) { const on = owner[i] === ni && best[i] >= TH, a = on ? 1 : .10; dat[p] = B[p] * a; dat[p + 1] = B[p + 1] * a; dat[p + 2] = B[p + 2] * a }
        tx.putImageData(im, 0, 0)
        const col = k % cols, row = k / cols | 0, ox = pad + col * (tw + pad), oy = pad + row * (th + pad), text = `${n}  ${Math.round(s)} %`
        x.drawImage(tmp, ox, oy, tw, th); x.font = 'bold 17px sans-serif'; x.textBaseline = 'middle'; const wide = x.measureText(text).width
        x.fillStyle = 'rgba(0,0,0,.62)'; x.fillRect(ox + 4, oy + 4, wide + 14, 25); x.fillStyle = '#f2f2f2'; x.fillText(text, ox + 11, oy + 17)
      })
      sheetUrl = cv.toDataURL('image/jpeg', .9); tiles = top.length
    }
    return {line, pointLine, sheetUrl, tiles}
  }, [m, point, !!sheet])
  if (point) console.log(out.pointLine); else console.log(out.line)
  if (sheet) { await writeFile(sheet, Buffer.from(out.sheetUrl.split(',')[1], 'base64')); console.log(`sheet: ${sheet} (${out.tiles} names)`) }
} catch (e) { console.log('FAILED', e.message.slice(0, 900), b.wrong) } finally { await b.close() }
process.exit()
