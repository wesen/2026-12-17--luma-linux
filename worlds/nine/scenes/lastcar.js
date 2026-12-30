// The last train: nine windows, eight passengers from other districts, and one that is free.
// Each window is 1.19 m apart, .96 wide and .78 high; the lower edge is .92 above the platform.
const PITCH = 1.19, PANE = .96, SILL = .92, TOP = 1.70
const x0 = i => (i - 4) * PITCH - PANE / 2, mid = i => (i - 4) * PITCH

// The side wall of the car with its nine holes. The yellow light belongs to the windows alone.
const shell = ({ box }) => {
  const out = [
    box('black', [-6.6, 6.6], [0, SILL], [-.12, 0]),
    box('black', [-6.6, 6.6], [TOP, 2.5], [-.12, 0]),
    box('black', [-6.6, x0(0)], [SILL, TOP], [-.12, 0]),
    box('black', [x0(8) + PANE, 6.6], [SILL, TOP], [-.12, 0]),
  ]
  for (let i = 0; i < 8; i++) out.push(box('black', [x0(i) + PANE, x0(i + 1)], [SILL, TOP], [-.12, 0]))
  return out
}
const car = w => [...shell(w), w.box('yellow', [-6.5, 6.5], [.2, 2.4], [-2.02, -2])]
const ground = rod => rod('black', [[-14, 0, .16], [14, 0, .16]], .006)

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647

// The satchel in the last window: a black bag with a flap and a handle, and hair under the flap.
const satchel = (p, x, base, z) => {
  const front = z + .07
  p.box('black', [x - .16, x + .16], [base, base + .30], [z - .12, z + .06])
  p.box('black', [x - .17, x + .17], [base + .18, base + .31], [front - .01, front + .03])
  p.rod('white', [[x - .165, base + .18, front + .035], [x + .165, base + .18, front + .035]], .004)
  p.rod('black', [[x - .10, base + .30, z - .03], [x - .06, base + .39, z - .03], [x + .06, base + .39, z - .03], [x + .10, base + .30, z - .03]], .012)
  p.rod('white', [[x - .03, base + .22, front + .04], [x - .03, base + .15, front + .04]], .005)
}
const locks = (p, x, base, z, seed = 13) => {
  const r = rng(seed), front = z + .09, top = base + .185
  for (let i = 0; i < 16; i++) {
    const w = (i + .5) / 16, xi = x - .14 + .28 * w + (r() - .5) * .01
    const topY = top + (i % 5 === 0 ? .035 : 0), drift = .10 + .15 * w + (r() - .5) * .02
    const over = i >= 7 && i <= 12, wave = (r() - .5) * .025
    const pts = [[xi, topY, front + .003], [xi + drift * .35, 1.02, front + .012], [xi + drift * .8, .955, front + .018], [xi + drift, .925, -.40]]
    if (over) pts.push([xi + drift * 1.05, .91, .01], [xi + drift * 1.08, .875 + r() * .03, .04], [xi + drift * 1.1 + (r() - .5) * .02, .855 + r() * .025, .045])
    else pts.push([xi + drift * 1.02, .93 + r() * .04, -.42])
    p.rod('black', pts, .0042 + r() * .0022)
  }
}

const riders = (w, how = {}) => {
  const { figure, put, pen, box, rod, limb, WARPS } = w
  const { shiftW = 0, shiftTiny = 0, tinyLook = [0, 4, 0], fifth = false, stareWidth = -1, arm = true } = how
  const out = []
  // 0: the arm. It is behind the passengers in the windows between, and reaches the strap in window 4.
  if (arm) {
    out.push(put(figure({ wear: 'coat', seed: 3, arm: ({ side, usual }) => side > 0 ? 3.95 : usual },
      { weight: .8, look: [10, 2, 0], hands: [{ at: [4.09, 1.44, -.17], points: [0, .4, -.1], back: [1, 0, 0], curl: .8 }, null] }),
      [mid(0) - .08, 0, -.62], 0))
    // the strap, in window 4 (index 3)
    out.push(pen(p => {
      const sx = mid(3) + .44, sz = -.79
      p.rod('black', [[sx, 2.5, sz], [sx, 1.56, sz]], .010)
      p.rod('black', [[sx, 1.56, sz], [sx + .045, 1.49, sz], [sx + .036, 1.40, sz], [sx, 1.37, sz], [sx - .036, 1.40, sz], [sx - .045, 1.49, sz], [sx, 1.56, sz]], .008)
    }))
  }
  // 1: the neck. Shoulders at the lower edge of the window, head at the upper edge.
  out.push(put(figure({ wear: 'coat', seed: 8, leg: .40, trunk: .56, neck: .52, face: { open: 1 } }, { look: [0, 6, 0], weight: .7 }),
    [mid(1), 0, -.62], 0))
  // 2: the hair. Black from edge to edge and top to bottom; a white parting, thin combed white lines, a small face.
  out.push(box('black', [x0(2) - .02, x0(2) + PANE + .02], [SILL - .02, TOP + .02], [-.69, -.65]))
  out.push(pen(p => {
    const x = mid(2), zl = -.62
    p.rod('white', [[x - .002, 1.70, zl], [x + .002, 1.54, zl]], .0045)
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
      const pts = [
        [x + s * .006, 1.68 - k * .02, zl],
        [x + s * (.10 + k * .012), 1.55 - k * .02, zl],
        [x + s * (.20 + k * .045), 1.20 + k * .04, zl],
        [x + s * (.34 + k * .025), 1.08 + k * .08, zl],
      ]
      p.rod('white', pts, .0033)
    }
  }))
  out.push(put(w.head({ hair: 'cap', open: 1 }), [mid(2), 1.16, -.56], 0, .84))
  // 3: the width. Seven narrow people like books on a shelf, with one ticket.
  for (let k = 0; k < 7; k++) out.push(put(figure({
    wear: k === 2 ? 'uniform' : 'coat', hat: k === 5 ? 'cap' : undefined, seed: 30 + k,
    warp: ([a, b, c]) => [a * .23, b, c], face: { open: 1 },
  }, { look: k === stareWidth ? [17, 0, 0] : [0, 2 + (k % 3) * 2, 0], weight: .7 }), [mid(3) - .39 + k * .09 + shiftW, 0, -.62], 0))
  out.push(pen(p => {
    const tx = mid(3) - .015
    p.box('wall', [tx - .05, tx + .05], [1.02, 1.105], [-.505, -.50])
    p.rod('black', [[tx - .032, 1.078, -.495], [tx + .032, 1.078, -.495]], .003)
    p.rod('black', [[tx - .032, 1.05, -.495], [tx + .018, 1.05, -.495]], .003)
  }))
  // 5: the height. As tall as a hand, on the ledge of the window.
  out.push(put(figure({ wear: 'coat', hat: 'cap', seed: 6, face: { open: 1 } }, { weight: .8, look: tinyLook }),
    [mid(5) + shiftTiny, SILL + .01, -.50], 0, .145))
  // 6: the slices. The slices do not lie quite above each other, and light shines in between.
  out.push(put(w.head({ hair: 'cap', open: 1 }, { look: [0, 6, 0] }), [mid(6) - .02, 1.40, -.58], 0))
  for (const [a, b, w, dx, collar] of [[1.26, 1.48, .40, -.02, 1], [1.08, 1.235, .36, .07, 0], [.90, 1.055, .34, -.06, 0], [.72, .875, .38, .04, 0]]) out.push(pen(p => {
    const cx = mid(6) + dx, zf = -.52
    p.box('black', [cx - w / 2, cx + w / 2], [a, b], [-.62, -.57])
    p.rod('white', [[cx - .025, (a + b) / 2 + .02, zf + .005], [cx - .025, (a + b) / 2 - .02, zf + .005]], .005)
    if (collar) { p.rod('white', [[cx - .09, b - .025, zf + .006], [cx - .015, a + .035, zf + .006]], .005); p.rod('white', [[cx + .09, b - .025, zf + .006], [cx + .015, a + .035, zf + .006]], .005) }
  }))
  // 7: the folds. A flat parcel of coat, collar and buttons on top, upright head, one shoe beside each ear.
  {
    const x = mid(7), z = -.58, base = SILL + .015, top = base + .26
    out.push(pen(p => {
      p.box('black', [x - .43, x + .43], [base, top], [z - .16, z + .12])
      p.rod('white', [[x - .36, base + .12, z + .125], [x + .36, base + .12, z + .125]], .0045)
      p.rod('white', [[x - .19, top - .015, z + .125], [x - .02, top - .105, z + .125]], .0055)
      p.rod('white', [[x + .19, top - .015, z + .125], [x + .02, top - .105, z + .125]], .0055)
      p.rod('white', [[x - .02, top - .02, z + .125], [x - .02, base + .015, z + .125]], .0045)
      for (const bx of [x - .075, x + .075]) for (const by of [top - .15, top - .20]) p.box('white', [bx - .010, bx + .010], [by - .010, by + .010], [z + .125, z + .13])
      // collar and buttons on the top face
      p.rod('white', [[x - .15, top + .004, z + .08], [x - .02, top + .004, z - .03]], .0045)
      p.rod('white', [[x + .15, top + .004, z + .08], [x + .02, top + .004, z - .03]], .0045)
      for (const [bx, bz] of [[x - .06, z + .06], [x + .06, z + .06], [x - .06, z - .02], [x + .06, z - .02]]) p.box('white', [bx - .011, bx + .011], [top + .002, top + .008], [bz - .011, bz + .011])
    }))
    out.push(put(w.head({ hair: 'cap', open: 1 }), [x, base + .255, -.57], 0, .86))
    out.push(pen(p => {
      const y = 1.33
      for (const s of [-1, 1]) {
        const cx = x + s * .265
        p.box('black', [cx - .075, cx + .075], [y - .045, y + .02], [-.66, -.44])
        p.box('black', [cx + s * .045 - .035, cx + s * .045 + .035], [y - .050, y + .005], [-.66, -.42])
        p.rod('white', [[cx - .072, y - .046, -.438], [cx + .072, y - .046, -.438]], .004)
      }
    }))
  }
  // 8: the schoolchild. A black satchel on the seat, hair under its flap, and no child.
  out.push(pen(p => {
    satchel(p, mid(8) - .10, .95, -.58)
    locks(p, mid(8) - .10, .95, -.58)
  }))
  // The fifth window in the last drawing: somebody has got on, seen from the back, and still looks at us.
  if (fifth) out.push(put(figure({ wear: 'coat', seed: 5, face: { open: 1 } }, { look: [172, 0, 0], weight: .75 }),
    [mid(4), 0, -.62], 180))
  return out
}

const all = w => [car(w), ground(w.rod), ...riders(w)]

export const scenes = [
  { name: 'whole', says: 'The whole car, nine windows, and one of them free.',
    from: [0, 1.5, 27], look: [0, 1.2, 0], lens: 27, make: all },
  { name: 'left', says: 'The first four windows from three metres. Now they have faces.',
    from: [-2.975, 1.5, 3.0], look: [-2.975, 1.28, 0], lens: 58, make: all },
  { name: 'right', says: 'The last four windows, just as near.',
    from: [2.975, 1.5, 3.0], look: [2.975, 1.28, 0], lens: 58, make: all },
  { name: 'free', says: 'The free window in the middle, straight from the front, and half of each neighbor.',
    from: [0, 1.5, 2.6], look: [0, 1.31, 0], lens: 35,
    make: w => [car(w), ...riders(w, { shiftW: .08, shiftTiny: -.08, stareWidth: 6, arm: false })] },
  { name: 'leaves', says: 'The train far out on the white plain, and in the fifth window now somebody too.',
    from: [0, 1.5, 42], look: [0, 1.2, 0], lens: 27,
    make: w => [car(w), ground(w.rod), ...riders(w, { fifth: true })] },
  { name: 'leaves2', says: 'Nearer: in the fifth window somebody shows their back, and above the coat the face is turned round to us.',
    from: [0, 1.5, 6.2], look: [0, 1.3, 0], lens: 26,
    make: w => [car(w), ground(w.rod), ...riders(w, { fifth: true })] },
]

// The inside: walls, floor, ceiling and seat are all the same flat yellow, the windows only white paper,
// and a few thin black lines for the edges.
const insideRoom = w => {
  const { box, rod } = w
  const out = [
    box('yellow', [-6.6, 6.6], [0, SILL], [-.12, 0]),
    box('yellow', [-6.6, 6.6], [TOP, 2.5], [-.12, 0]),
    box('yellow', [-6.6, x0(0)], [SILL, TOP], [-.12, 0]),
    box('yellow', [x0(8) + PANE, 6.6], [SILL, TOP], [-.12, 0]),
    box('yellow', [-6.6, 6.6], [-.03, 0], [-2.2, 0]),
    box('yellow', [-6.6, 6.6], [2.5, 2.56], [-2.2, 0]),
    box('yellow', [-6.6, 6.6], [0, 2.5], [-2.26, -2.2]),
    box('yellow', [-6.66, -6.6], [0, 2.5], [-2.2, 0]),
    box('yellow', [6.6, 6.66], [0, 2.5], [-2.2, 0]),
    box('yellow', [-6.6, 6.6], [0, .43], [-.86, -.44]),
  ]
  for (let i = 0; i < 8; i++) out.push(box('yellow', [x0(i) + PANE, x0(i + 1)], [SILL, TOP], [-.12, 0]))
  // a few thin black lines for the edges
  out.push(rod('black', [[-6.6, .43, -.445], [6.6, .43, -.445]], .008))
  out.push(rod('black', [[-6.6, .43, -.855], [6.6, .43, -.855]], .008))
  out.push(rod('black', [[-6.6, 0, -.855], [6.6, 0, -.855]], .008))
  out.push(rod('black', [[-6.6, 2.5, -.125], [6.6, 2.5, -.125]], .008))
  out.push(rod('black', [[-6.6, 0, -2.195], [6.6, 0, -2.195]], .008))
  out.push(rod('black', [[-6.6, 2.5, -2.195], [6.6, 2.5, -2.195]], .008))
  return out
}

// A folded coat laid on the seat: flat parcel, collar and buttons on top, head upright above,
// one shoe beside each ear.
const foldedIn = (w, x, z = -.58, base = .445) => {
  const { pen, put, head } = w
  const top = base + .26
  const l = [pen(p => {
    p.box('black', [x - .43, x + .43], [base, top], [z - .16, z + .12])
    for (const s of [-1, 1]) {
      p.rod('white', [[x + s * .19, top - .015, s > 0 ? z - .165 : z + .125], [x + s * .02, top - .105, s > 0 ? z - .165 : z + .125]], .0055)
      p.rod('white', [[x + s * .02, top - .02, s > 0 ? z - .165 : z + .125], [x + s * .02, base + .015, s > 0 ? z - .165 : z + .125]], .0045)
    }
    // collar and buttons on the top face
    p.rod('white', [[x - .15, top + .004, z + .04], [x - .02, top + .004, z - .06]], .0045)
    p.rod('white', [[x + .15, top + .004, z + .04], [x + .02, top + .004, z - .06]], .0045)
    for (const [bx, bz] of [[x - .10, z + .09], [x + .10, z + .09], [x - .10, z + .02], [x + .10, z + .02]]) p.box('white', [bx - .011, bx + .011], [top + .002, top + .008], [bz - .011, bz + .011])
    // one shoe beside each ear
    const y = base + .395
    for (const s of [-1, 1]) {
      const cx = x + s * .265
      p.box('black', [cx - .075, cx + .075], [y - .045, y + .02], [z - .12, z + .10])
      p.box('black', [cx + s * .045 - .035, cx + s * .045 + .035], [y - .050, y + .005], [z - .12, z + .12])
      p.rod('white', [[cx - .072, y - .046, z - .125], [cx + .072, y - .046, z - .125]], .004)
    }
  })]
  l.push(put(head({ hair: 'cap', open: 1 }), [x, top + .02, z - .05], 0, .86))
  return l
}

const insideRiders = (w, right) => {
  const { figure, put, pen, box, rod, limb, head } = w
  const out = []
  const sit = (extra = {}, pose = {}) => figure({ wear: 'coat', face: { open: 1 }, ...extra },
    { hips: [0, .56, -.14], feet: [[.10, 0, .36, 6], [-.10, 0, .34, -6]], hands: [[.14, .66, .2], [-.14, .66, .2]], ...pose })
  const seat = i => [mid(i), 0, -.55]

  if (!right) {
    // 0: the arm. Seated in a coat; the arm rises and runs along below the ceiling to the strap in window 4.
    out.push(put(sit({ seed: 3 }, { weight: .8, look: [10, 2, 0] }), seat(0), 0))
    out.push(limb([[mid(0) + .18, 1.08, -.52], [mid(0) + .55, 1.76, -.50], [mid(1), 1.94, -.48], [mid(2), 1.96, -.48], [mid(3) + .02, 1.94, -.48], [mid(3) + .32, 1.86, -.48]],
      { wear: 'coat', side: 1, fingers: 1.15, hand: { points: [.2, -.3, .9], back: [0, 1, 0], curl: .55, spread: .2 } }))
    out.push(pen(p => {
      const sx = mid(3) + .44, sz = -.52
      p.rod('black', [[sx, 2.5, sz], [sx, 1.98, sz]], .010)
      p.rod('black', [[sx, 1.98, sz], [sx + .045, 1.91, sz], [sx + .036, 1.82, sz], [sx, 1.79, sz], [sx - .036, 1.82, sz], [sx - .045, 1.91, sz], [sx, 1.98, sz]], .008)
    }))
    // 1: the neck. Seated; the long neck brings the head up, turned a little to us.
    out.push(put(sit({ seed: 8, neck: .52 }, { look: [46, 4, 0] }), seat(1), 0))
    // 2: the hair. Seated under a great mass of it.
    out.push(put(sit({ seed: 12, face: { hair: 'long', long: 1.6, open: 1 } }, { look: [0, 4, 0] }), seat(2), 0))
    // 3: the width. Seven as narrow as a hand, side by side, and one ticket.
    for (let k = 0; k < 7; k++) out.push(put(figure({
      wear: k === 2 ? 'uniform' : 'coat', hat: k === 5 ? 'cap' : undefined, seed: 30 + k,
      warp: ([a, b, c]) => [a * .23, b, c], face: { open: 1 },
    }, { hips: [0, .56, -.14], feet: [[.06, 0, .30, 4], [-.06, 0, .29, -4]], hands: [[.06, .66, .16], [-.06, .66, .16]], look: [0, 3 + (k % 3) * 2, 0] }),
      [mid(3) - .39 + k * .09, 0, -.55], 0))
  } else {
    // 5: the height. As tall as a hand, standing on the ledge of the window.
    out.push(put(figure({ wear: 'coat', hat: 'cap', seed: 6, face: { open: 1 } }, { weight: .8, look: [0, 4, 0] }),
      [mid(5), SILL, -.07], 0, .145))
    // 6: the slices. Sitting, cut across, not quite above one another; the light shows in between.
    {
      const x = mid(6), y0 = .44
      out.push(put(head({ hair: 'cap', open: 1 }, { look: [-32, 6, 0] }), [x - .02, y0 + .86, -.62], 0))
      for (const [a, b, w, dx, dz, collar] of [[.64, .82, .40, -.02, -.03, 1], [.48, .62, .36, .06, .05, 0], [.32, .46, .34, -.05, -.04, 0], [.16, .30, .38, .04, .04, 0], [0.01, .13, .34, -.03, -.02, 0]]) out.push(pen(p => {
        const cx = x + dx, z0 = -.66 + dz, z1 = -.36 + dz
        p.box('black', [cx - w / 2, cx + w / 2], [y0 + a, y0 + b], [z0, z1])
        for (const zz of [z0 - .005, z1 + .005]) p.rod('white', [[cx - .025, y0 + (a + b) / 2 + .02, zz], [cx - .025, y0 + (a + b) / 2 - .02, zz]], .005)
        if (collar) for (const zz of [z0 - .005, z1 + .005]) {
          p.rod('white', [[cx - .11, y0 + b - .02, zz], [cx - .02, y0 + a + .03, zz]], .005)
          p.rod('white', [[cx + .11, y0 + b - .02, zz], [cx + .02, y0 + a + .03, zz]], .005)
        }
      }))
    }
    // 7: the folds. The folded parcel on the seat.
    out.push(...foldedIn(w, mid(7) - .02, -.56, .445))
    // 8: the schoolchild. Black satchel on the seat, hair under the flap, and no child.
    out.push(pen(p => {
      const x = mid(8) - .10, base = .445, z = -.62
      satchel(p, x, base, z)
      const r = rng(21), front = z + .09, top = base + .185
      for (let i = 0; i < 16; i++) {
        const q = (i + .5) / 16, xi = x - .14 + .28 * q + (r() - .5) * .01
        const topY = top + (i % 5 === 0 ? .03 : 0), drift = .05 + .12 * q + (r() - .5) * .02
        const over = i >= 8 && i <= 13
        const pts = [[xi, topY, front + .003], [xi + drift * .35, base + .08, front + .02], [xi + drift * .8, base + .01, front + .10], [xi + drift, .42, -.52]]
        if (over) pts.push([xi + drift * 1.05, .34, -.80], [xi + drift * 1.08, .06 + r() * .09, -.845], [xi + drift * 1.1 + (r() - .5) * .02, .03 + r() * .05, -.85])
        else pts.push([xi + drift * 1.02, .40, -.46])
        p.rod('black', pts, .0042 + r() * .0022)
      }
    }))
  }
  return out
}

scenes.push({
  name: 'inside', says: 'From the free seat, looking left: the yellow room, the windows only paper, and the four of them seated in a row.',
  from: [0.0, 1.5, -2.05], look: [-3.1, 1.18, -.5], lens: 55,
  make: w => [...insideRoom(w), ...insideRiders(w, false)] })
scenes.push({
  name: 'inside2', says: 'From the free seat, looking right: the tiny one on the ledge, the slices, the parcel and the satchel.',
  from: [0.0, 1.5, -2.05], look: [3.1, 1.18, -.5], lens: 55,
  make: w => [...insideRoom(w), ...insideRiders(w, true)] })
