// The Thousand Who Wait: small figures of stone with red bibs, in rows on a slope.
// Six drawings. Nothing is wrong here.
const rng = seed => { let s = (seed >>> 0) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

/* A child of stone, 40 to 60 cm high: round heavy head, two closed eyes, a thread of a mouth,
   hands lying together, a bib tied in a bow at the back of the neck, one shoulder crooked. */
const child = (p, o = {}) => {
  const { high = .5, bib = 'wall', lean = 0, side = 1, heavy = 1, wide = 1, detail = 2,
          seed = 1, crack = false, nose = true, broken = false } = o
  const r = rng(seed * 97 + 13), j = a => (r() - .5) * a
  const k = high / .494, bx = lean * .038 * k, sides = detail >= 1 ? 20 : 8
  const wb = 1 + j(.05), wt = 1 + j(.05)
  // lower stone, a little out of true
  p.turned('wall', [0, 0, 0], [[0, 0], [.086 * k * wb, 0], [.095 * k, .015 * k], [.092 * k * wb, .06 * k], [.086 * k, .15 * k], [.079 * k * wt, .24 * k], [.073 * k, .295 * k], [0, .305 * k]], { sides, flat: .86 })
  // upper stone, shifted a little for the lean
  p.turned('wall', [bx * .72, .17 * k, 0], [[0, 0], [.072 * k, 0], [.077 * k * wide, .03 * k], [.071 * k * wide, .075 * k], [.059 * k, .11 * k], [.047 * k, .135 * k], [0, .145 * k]], { sides, flat: .86 })
  // broad shoulders, one higher and larger than the other
  for (const s of [-1, 1]) {
    const big = (s > 0) === (side > 0)
    const rad = (big ? .053 : .043) * k * (0.96 + (wide - 1) * .5)
    const y0 = ((big ? .238 : .224) + (side > 0 ? .004 : -.004)) * k
    p.turned('wall', [bx + s * .058 * k * wide, y0, 0], [[0, 0], [rad * .7, 0], [rad, .032 * k], [rad * .86, .064 * k], [0, .072 * k]], { sides, flat: .82 })
  }
  // a short neck
  p.turned('wall', [bx * 1.1, .288 * k, 0], [[0, 0], [.035 * k, 0], [.033 * k, .032 * k], [0, .052 * k]], { sides, flat: .9 })
  // the head is a little too heavy
  const hx = bx * 1.14 + j(.014) * k, hy = .314 * k
  const hw = .083 * k * heavy, hh = .178 * k * Math.sqrt(heavy)
  const headRings = broken
    ? [[0, 0], [hw * .58, 0], [hw * .88, hh * .10], [hw * 1.00, hh * .26], [hw * 1.02, hh * .46], [hw * .92, hh * .64], [hw * .72, hh * .77], [hw * .34, hh * .83], [0, hh * .84]]
    : [[0, 0], [hw * .55, 0], [hw * .85, hh * .10], [hw * .98, hh * .24], [hw * 1.02, hh * .43], [hw * .99, hh * .62], [hw * .88, hh * .79], [hw * .67, hh * .92], [hw * .34, hh * .985], [0, hh]]
  p.turned('wall', [hx, hy, 0], headRings, { sides: detail >= 1 ? 24 : 9, flat: .95 })
  const eyey = hy + hh * .47, eyez = hw * .99, ex = hw * .30, tilt = j(.010) * k
  if (detail >= 1) {
    for (const s of [-1, 1]) {      // two short lines, closed
      const yy = eyey + s * tilt
      p.rod('black', [[hx + s * ex - hw * .14, yy, eyez * .975], [hx + s * ex, yy + .0008 * k, eyez], [hx + s * ex + hw * .14, yy, eyez * .975]], .00155 * k)
    }
    const my = hy + hh * .27, mz = hw * .95, mt = j(.0025) * k      // a mouth as thin as a thread
    p.rod('black', [[hx - hw * .10, my + mt, mz * .985], [hx, my, mz], [hx + hw * .10, my - mt, mz * .985]], .0012 * k)
  }
  if (detail >= 2) {
    if (nose) p.turned('wall', [hx, hy + hh * .33, hw * .91], [[0, 0], [.008 * k, 0], [.010 * k, .015 * k], [.007 * k, .035 * k], [0, .045 * k]], { sides: 8, flat: 1 })
    // hands lying together in front
    const hy2 = .108 * k, hz = .080 * k, hx2 = bx * .3
    for (const s of [-1, 1]) p.turned('wall', [hx2 + s * .019 * k, hy2 + (s > 0 ? .004 : 0) * k, hz], [[0, 0], [.021 * k, 0], [.027 * k, .012 * k], [.026 * k, .03 * k], [.018 * k, .042 * k], [0, .046 * k]], { sides: 12, flat: .75 })
    p.rod('black', [[hx2, hy2 + .008 * k, hz + .031 * k], [hx2, hy2 + .040 * k, hz + .022 * k]], .00105 * k)
    for (const s of [-1, 1]) p.rod('black', [[hx2 + s * .016 * k, hy2 + .014 * k, hz + .031 * k], [hx2 + s * .012 * k, hy2 + .038 * k, hz + .023 * k]], .00085 * k)
  }
  // the bib, set forward so that only its front comes through the stone
  if (bib) {
    const col = bib === 'red' ? 'red' : 'wall'
    p.turned(col, [bx * .25, .143 * k, .041 * k], [[.085 * k * wide, 0], [.084 * k * wide, .022 * k], [.074 * k * wide, .064 * k], [.058 * k * wide, .103 * k], [.047 * k * wide, .124 * k]], { sides: detail >= 1 ? 18 : 8, flat: .55 })
    if (detail >= 2) for (const s of [-1, 1]) p.rod(bib === 'red' ? 'red' : 'black', [[bx * .25 + s * .036 * k, .259 * k, .055 * k], [bx * 1.05 + s * .027 * k, .286 * k, .014 * k]], bib === 'red' ? .0036 * k : .0011 * k)
  }
  // the bow of the bib at the back of the neck; red if the bib is red
  const bowAt = [bx * 1.05, .287 * k, -.056 * k]
  const loops = [
    [[-.004, .002], [-.042, .021], [-.035, -.011], [-.010, -.002]],
    [[.004, .002], [.042, .021], [.035, -.011], [.010, -.002]],
    [[-.007, -.006], [-.019, -.050], [-.029, -.048], [-.013, -.004]],
    [[.007, -.006], [.019, -.050], [.029, -.048], [.013, -.004]]]
  if (bib === 'red') {
    for (const q of loops) p.shape('red', q.map(([a, b]) => [a * k, b * k]), { at: bowAt, both: true })
    p.turned('red', [bowAt[0], bowAt[1] - .006 * k, bowAt[2] - .001 * k], [[0, 0], [.010 * k, 0], [.011 * k, .018 * k], [0, .022 * k]], { sides: 8, flat: 1 })
  } else if (detail >= 1) for (const q of loops) p.rod('black', [...q, q[0]].map(([a, b]) => [bowAt[0] + a * k, bowAt[1] + b * k, bowAt[2]]), .00135 * k)
  if (crack && detail >= 2) p.rod('black', [[hx + hw * .44, hy + hh * .58, hw * .86], [hx + hw * .31, hy + hh * .36, hw * .94], [hx + hw * .38, hy + hh * .18, hw * .93]], .0011 * k)
  return p
}
const stone = (put, pen, at, turn = 0, opts = {}) => put(pen(p => child(p, opts)), at, turn)

// a big black umbrella, the kind that somebody gave to a small stone figure
const umbrella = (p, [x, y, z], size = 1) => {
  p.turned('black', [x, y, z], [[.60 * size, 0], [.52 * size, .075 * size], [.38 * size, .165 * size], [.18 * size, .24 * size], [.01 * size, .285 * size]], { sides: 24 })
  p.rod('black', [[x, 0, z], [x, y + .025 * size, z]], .011 * size)
  p.rod('black', [[x, .018, z], [x + .05, .004, z + .035], [x + .09, .02, z + .045]], .012 * size)
}
// a bib hanging to dry on the line
const hangingBib = (p, x, y, z, w = .09, h = .2, col = 'red') => {
  p.turned(col, [x, y - h, z], [[w, 0], [w * .98, .018], [w * .86, h * .45], [w * .66, h * .86], [w * .55, h]], { sides: 18, flat: .14 })
  p.rod('black', [[x - w * .55, y - h - .002, z], [x + w * .55, y - h - .002, z]], .0012)
}

export const scenes = [
  // 1. slope: from the foot, hundreds up to the horizon, white on white, three red bibs.
  { name: 'slope', says: 'From the foot of the slope. Hundreds of them, up to the horizon, and three have a red bib.',
    from: [0, 1.15, 11.5], look: [0, 5.4, -23], lens: 38,
    make: ({ put, pen }) => {
      const r = rng(41), out = [], rows = 15, gapHalf = .22
      const redTarget = { 0: [-1.35, 1.25], 1: [-.50] }
      for (let row = 0; row < rows; row++) {
        const dist = 6.0 + row * 2.25
        const z = 5.2 - row * 2.10, y = row * .76
        const half = .29 * dist + .85, span = .40 + .008 * dist
        const cols = Math.max(5, Math.round(2 * half / span))
        const kept = []
        for (let c = 0; c < cols; c++) {
          const x0 = (c - (cols - 1) / 2) * span + (row % 2 ? .12 : -.12)
          if (Math.abs(x0) < gapHalf) continue                 // one gap as wide as a person, up through all rows
          if (row < 4 && (c + row) % 3 === 0) continue         // a third of those in front taken away
          kept.push({ c, x0 })
        }
        const reds = new Set()
        for (const t of (redTarget[row] ?? [])) {
          let best = null, bd = 1e9
          for (const q of kept) { const d = Math.abs(q.x0 - t); if (d < bd && !reds.has(q.c)) { bd = d; best = q } }
          if (best) reds.add(best.c)
        }
        for (const { c, x0 } of kept) {
          const x = x0 + (r() - .5) * .22
          const zz = z + (r() - .5) * .48, yy = y + (r() - .5) * .07
          const seed = row * 131 + c * 17 + 3
          const red = reds.has(c)
          const detail = row === 0 ? 2 : row < 2 ? 1 : 0
          let opts = { high: .43 + r() * .14, seed, bib: red ? 'red' : 'wall', lean: (r() - .5) * 1.0, side: r() < .5 ? -1 : 1, heavy: .96 + r() * .09, wide: .94 + r() * .12, detail, crack: r() < .06, nose: true }
          // three or four that are very different
          if (row === 0 && c === kept[1]?.c) opts = { ...opts, high: .40, wide: 1.24, heavy: 1.06, lean: .65, detail: 2 }
          if (row === 1 && c === kept[Math.floor(kept.length / 2)]?.c) opts = { ...opts, high: .59, wide: .82, heavy: .95, lean: -.45, detail: 1 }
          if (row === 2 && c === kept[1]?.c && !red) opts = { ...opts, high: .46, lean: 1.15, side: -1, detail: 1, crack: true, nose: false, broken: true }
          out.push(stone(put, pen, [x, yy, zz], 180 + (r() - .5) * 4, opts))
        }
      }
      return out
    } },

  // 2. one: close by, on one's knees. Rain has worn it; a small cup of flowers has been put down in front of it.
  { name: 'one', says: 'One of them from nearby, with ones knees on the ground. A small cup with three flowers has been put down in front of it.',
    from: [.26, .42, 1.62], look: [0, .25, .06], lens: 26,
    make: ({ floor, put, pen }) => {
      const x = .10, z = .245, s = .78
      return [floor(12),
        stone(put, pen, [0, 0, 0], 0, { high: .54, seed: 77, bib: 'red', lean: .33, side: -1, heavy: 1.05, wide: .95, detail: 2, crack: true, nose: false }),
        pen(p => {
          // a small ordinary white cup
          p.turned('wall', [x, 0, z], [[.030 * s, 0], [.037 * s, .008 * s], [.043 * s, .054 * s], [.046 * s, .060 * s], [0, .060 * s]], { sides: 22 })
          p.rod('black', Array.from({ length: 19 }, (_, i) => [x + .043 * s * Math.cos(i * Math.PI / 9), .060 * s, z + .043 * s * Math.sin(i * Math.PI / 9)]), .0011 * s)
          // three small flowers in it
          const stems = [[-.012, .085, -.032, .145], [.002, .105, .002, .172], [.014, .088, .040, .150]]
          for (const [dx, h, fx, fy] of stems) {
            p.rod('black', [[x + dx * s, .02 * s, z], [x + dx * .5 * s, .07 * s, z + .004 * s], [x + fx * s, fy * s, z + .009 * s]], .00135 * s)
            const petals = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + .3, q = (i % 2 ? .0075 : .016) * s; return [Math.cos(a) * q, Math.sin(a) * q] })
            p.shape('wall', petals, { at: [x + fx * s, fy * s, z + .010 * s], both: true })
            p.rod('black', [[x + fx * s, fy * s, z + .011 * s], [x + fx * s, fy * s + .001, z + .011 * s]], .0022 * s)
          }
          p.rod('black', [[x - .004 * s, .072 * s, z + .004 * s], [x - .032 * s, .092 * s, z + .006 * s], [x - .043 * s, .086 * s, z + .006 * s]], .001 * s)
          p.rod('black', [[x + .012 * s, .082 * s, z + .004 * s], [x + .038 * s, .103 * s, z + .007 * s], [x + .049 * s, .097 * s, z + .007 * s]], .001 * s)
        })]
    } },

  // 3. rain: it rains; one has an umbrella much too large, and its neighbour has moved closer.
  { name: 'rain', says: 'It rains. One has an umbrella much too large for it, and its neighbour has moved closer underneath.',
    from: [.38, .98, 2.90], look: [.0, .60, 0], lens: 34,
    make: ({ floor, put, pen, rod }) => {
      const r = rng(9), rain = []
      for (let i = 0; i < 42; i++) {
        const x = -1.55 + r() * 3.1, z = -.45 + r() * 2.4, y = .08 + r() * 1.4, l = .16 + r() * .22
        rain.push(rod('black', [[x + .045, y + l, z], [x, y, z]], .0026))
      }
      return [floor(16), ...rain,
        stone(put, pen, [-.088, 0, .02], -4, { high: .46, seed: 13, bib: 'red', lean: .25, side: 1, heavy: 1.03, detail: 2 }),
        stone(put, pen, [.095, 0, -.012], 7, { high: .44, seed: 29, bib: 'wall', lean: -.55, side: -1, heavy: 1.04, detail: 2 }),
        pen(p => umbrella(p, [.005, .94, 0], .94))]
    } },

  // 4. between: the drawing that counts. Twenty of them in a wall between us and somebody much too tall.
  { name: 'between', says: 'They stand shoulder to shoulder in a wall between us and somebody much too tall. They have their backs to us, and they look at him.',
    from: [0, 1.38, 6.2], look: [0, 1.01, -3.0], lens: 44,
    make: ({ floor, put, pen, figure }) => {
      const r = rng(8), out = [floor(70)]
      const tallX = 0, tallZ = -6.0
      // three times as tall as he should be, all of it in the legs; quite black; head bent down to us
      out.push(put(figure({ wear: 'coat', leg: 4.2, seed: 6 }, { weight: .6, stoop: 10, look: [0, 55, 0] }), [tallX, 0, tallZ], 0))
      // twenty, shoulder to shoulder, no one in front of the wall
      const n = 20, spacing = .198
      const reds = new Set([3, 10, 16])
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * spacing + (r() - .5) * .012
        const z = 2.7 + (r() - .5) * .03
        const seed = 200 + i * 19
        const out3 = i === 1 || i === 7 || i === 13 || i === 18
        let high = out3 ? [.38, .60, .46, .58][[1, 7, 13, 18].indexOf(i)] : .43 + r() * .10
        let lean = out3 ? [.7, -.5, 1.05, -.3][[1, 7, 13, 18].indexOf(i)] : (r() - .5) * .65
        const opts = { high, seed, bib: reds.has(i) ? 'red' : 'wall', lean, side: r() < .5 ? -1 : 1, heavy: .96 + r() * .09, wide: i === 1 ? 1.18 : .94 + r() * .12, detail: 2, crack: i === 13 || r() < .08, nose: !(i === 11), broken: i === 18 }
        const turn = 180 - Math.atan2(tallX - x, z - tallZ) * 180 / Math.PI + (r() - .5) * 1.2
        out.push(stone(put, pen, [x, 0, z], turn, opts))
      }
      return out
    } },

  // 5. washing: a line between two posts, two red bibs and the others white, hung to dry. Below it an old woman in black sews on something small and red.
  { name: 'washing', says: 'Two red bibs and five white ones hang on the line. Below it an old woman in black sits on a stool and sews a small red thing in her lap; she has looked up and nods.',
    from: [-.08, 1.20, 3.95], look: [0, .88, -.15], lens: 37,
    make: ({ floor, put, pen, rod, figure }) => {
      const sx = .02, sz = .34
      const seat = pen(p => {
        p.turned('wall', [sx, .385, sz - .02], [[.22, 0], [.22, .03], [.195, .04], [0, .04]], { sides: 20 })
        for (const [dx, dz] of [[-.11, .06], [.12, .05], [0, -.12]]) p.rod('black', [[sx + dx * .75, 0, sz - .02 + dz * .75], [sx + dx, .39, sz - .02 + dz]], .011)
      })
      // a bib hangs by its neck loop on the line
      const lineBib = (p, x, y, z, w, h, col) => {
        p.turned(col, [x, y - h, z], [[w, 0], [w * .98, .015], [w * .88, h * .42], [w * .70, h * .82], [w * .62, h]], { sides: 20, flat: .14 })
        const loop = [[x - w * .28, y - h + .004, z], [x - w * .20, y + .035, z], [x + w * .20, y + .035, z], [x + w * .28, y - h + .004, z]]
        p.rod(col === 'red' ? 'red' : 'black', loop, col === 'red' ? .0032 : .0016)
      }
      return [floor(18),
        rod('black', [[-1.34, 0, -.05], [-1.34, 1.92, -.05]], .018),
        rod('black', [[1.38, 0, -.05], [1.38, 1.92, -.05]], .018),
        rod('black', [[-1.34, 1.92, -.05], [.02, 1.83, -.05], [1.38, 1.92, -.05]], .008),
        pen(p => {
          lineBib(p, -1.05, 1.855, -.01, .090, .19, 'wall')
          lineBib(p, -.69, 1.815, .0, .086, .20, 'red')
          lineBib(p, -.32, 1.798, -.01, .092, .18, 'wall')
          lineBib(p, .06, 1.798, .01, .088, .20, 'wall')
          lineBib(p, .43, 1.812, .0, .090, .19, 'red')
          lineBib(p, .79, 1.845, -.02, .085, .175, 'wall')
          lineBib(p, 1.12, 1.880, .0, .083, .18, 'wall')
        }),
        seat,
        put(figure({ wear: 'coat', high: 1.38, seed: 4, wide: .86, face: { hair: 'knot' } }, {
          hips: [sx, .53, sz - .10], lean: [14, 0], stoop: 27, feet: [[sx - .10, 0, sz + .22, -5], [sx + .12, 0, sz + .20, 6]],
          hands: [{ at: [sx - .085, .675, sz + .175], points: [.55, -.2, .4], back: [0, 1, .1], curl: .3 }, { at: [sx + .075, .735, sz + .155], points: [-.5, -.35, .4], back: [0, 1, .1], curl: .2 }],
          look: [-4, -8, 6]
        }), [0, 0, 0], 0),
        // the small red thing she is sewing, in her lap, and the needle with its thread
        pen(p => {
          // a small red bib piece in the lap, with its neck ties
          p.shape('red', [[-.050, .045], [.050, .050], [.082, .008], [.074, -.060], [.030, -.085], [-.032, -.085], [-.074, -.060], [-.082, .006]], { at: [sx, .650, sz + .155], both: true })
          p.rod('red', [[sx - .048, .690, sz + .16], [sx - .032, .735, sz + .16], [sx + .032, .735, sz + .16], [sx + .048, .690, sz + .16]], .0026)
          p.rod('black', [[sx - .030, .625, sz + .170], [sx + .008, .600, sz + .170], [sx + .048, .622, sz + .162]], .0009)
          p.rod('black', [[sx + .060, .745, sz + .17], [sx + .125, .835, sz + .21]], .0017)
          p.rod('black', [[sx + .125, .835, sz + .21], [sx + .135, .755, sz + .17], [sx + .020, .700, sz + .145]], .0009)
        })
      ]
    } },

  // 6. free: one stone in the row, nobody stands on it; a bib lies there, washed and folded.
  { name: 'free', says: 'One stone in the row, and nobody stands on it. A bib lies there, washed and folded.',
    from: [.20, 1.00, 3.85], look: [0, .36, -.05], lens: 33,
    make: ({ floor, put, pen, box }) => {
      const r = rng(52), out = [floor(20)]
      const spots = [
        [-1.34, .38], [-1.00, .34], [-.66, .40], [.66, .40], [1.00, .34], [1.34, .38],
        [-1.12, -.38], [-.76, -.34], [-.40, -.40], [.40, -.40], [.76, -.34], [1.12, -.38],
        [-.58, -1.14], [-.20, -1.18], [.20, -1.14], [.58, -1.18],
      ]
      const reds = new Set([1, 10])
      spots.forEach(([x, z], i) => {
        const seed = 500 + i * 23
        const out3 = i === 4 || i === 5 || i === 12
        const high = out3 ? [.58, .39, .56][i === 4 ? 0 : i === 5 ? 1 : 2] : .43 + r() * .11
        out.push(stone(put, pen, [x, 0, z], (r() - .5) * 8, {
          high, seed, bib: reds.has(i) ? 'red' : 'wall', lean: out3 ? [.8, .9, -.6][i === 4 ? 0 : i === 5 ? 1 : 2] : (r() - .5) * .8,
          side: r() < .5 ? -1 : 1, heavy: .96 + r() * .09, wide: .94 + r() * .12, detail: 2, crack: out3 || r() < .08, nose: true
        }))
      })
      // the one stone in the row on which nobody stands
      out.push(pen(p => {
        p.turned('wall', [0, 0, .40], [[.15, 0], [.17, .015], [.165, .08], [.155, .14], [.13, .16], [0, .165]], { sides: 20, flat: .86 })
      }))
      // the bib folded small, washed
      out.push(box('red', [-.105, .105], [.166, .188], [.285, .43]))
      out.push(box('red', [-.090, .090], [.188, .210], [.305, .415]))
      out.push(pen(p => {
        p.rod('black', [[-.09, .189, .305], [-.09, .189, .415]], .0013)
        p.rod('black', [[-.09, .210, .345], [.09, .210, .345]], .0013)
        // a tie folded on top
        p.rod('red', [[-.04, .212, .33], [.04, .218, .315], [.07, .212, .37], [.01, .210, .385]], .0045)
      }))
      return out
    } }
]
