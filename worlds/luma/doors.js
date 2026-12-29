// Thirty Doors, rebuilt for the walk. A shell stands on its mouth where the sea has gone. Every turn of it is a street,
// none of its thirty doors is shut, and somebody is home behind the lowest one.
import { part, mix, over, unit, dot, cross } from '../lib/core.js'
import { tube, turned, blade, orb, shape, Sheet, some } from '../lib/shapes.js'
import { times, polar, sheet, hoop } from '../lib/forms.js'
import { lathe, bars, weld, box } from '../lib/forge.js'
import { landmark } from '../lib/places.js'
import * as kit from '../lib/kit.js'

// The door leaves, frames and things that hang beside them are all built in one unit: centre of the opening at 0, 0,
// facing out along +z, x along the street and y up. The shell's own size still decides how much of it there is.
const R = 0.62                                               // the radius of the opening, before the door's own size
const D = 0.9                                                // how deep the room behind it goes
const TINT = ['red', 'wine', 'stain', 'bark', 'slate', 'bark', 'stone', 'flower']
const LEAF = ['red', 'wine', 'stain', 'bark', 'slate', 'barkHi', 'stain', 'red', 'flower', 'bark']
const FRAME = ['slate', 'stain', 'wine', 'ridge', 'bark', 'stain', 'red', 'stone']
const idx = c => c.up?.i ?? c.up?.up?.i ?? 0

// A ring of bars, in the plane of the opening, as a polygon with so many corners.
const polygon = (radius, sides, thick) => bars(Array.from({ length: sides }, (_, i) => {
  const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2
  return [[radius * Math.sin(a), radius * Math.cos(a), 0], [radius * Math.sin(b), radius * Math.cos(b), 0], thick]
}), { sides: 5 })

// One frame for every door: round, polygonal, doubled or cut from stone.
// Every frame reaches over the teeth of its hole: from about .55 to about 1.0 of the door's own size.
const frameShape = i => {
  const kind = i % 6
  if (kind === 0) return hoop({ radius: .76, thick: .21 })
  if (kind === 1) return polygon(.80, 7, .17)
  if (kind === 2) return weld(hoop({ radius: .72, thick: .16 }), [hoop({ radius: .88, thick: .11 }), { at: [0, 0, .05] }])
  if (kind === 3) return weld([lathe([[.55, -.11], [.67, -.11], [.73, -.05], [.87, -.04], [.97, .04], [.98, .15], [.88, .2], [.62, .08], [.55, .03], [.55, -.11]], { sides: 10 + (i % 3) * 6, edge: .012 }), { tilt: 90 }])
  if (kind === 4) return weld([lathe([[.55, -.12], [.73, -.12], [.86, -.06], [.99, -.01], [.99, .08], [.9, .14], [.72, .13], [.57, .06], [.55, -.12]], { sides: 8 + (i % 4) * 4, edge: .015 }), { tilt: 90 }])
  return weld(hoop({ radius: .72, thick: .17 }), [hoop({ radius: .88, thick: .11 }), { at: [0, 0, .06] }])
}

// One leaf. Some are round, some tall ovals, all hang on one side and open at their own angle.
const leafAngle = i => 58 + (i * 47) % 68
const leafRad = i => R * (.86 + .1 * ((i * 13) % 7) / 6)
const leafOval = i => .86 + .24 * ((i * 5) % 5) / 4
const leafShape = i => lathe([[0, 0], [leafRad(i), 0], [leafRad(i), .05], [leafRad(i) * .9, .075], [0, .078]], { sides: 14 + (i % 5) * 3, edge: .012 })
const leafCentre = i => {
  const h = i % 2 ? 1 : -1, a = leafAngle(i) * (i % 2 ? 1 : -1) * Math.PI / 180, r = leafRad(i) * .9
  return { h, a, x: h * R * .95 - h * r * Math.cos(a), y: 0, z: .13 + h * r * Math.sin(a), r }
}
// A little knob, ring or pull at the free edge of the leaf.
const handleShape = i => {
  const kind = i % 3
  if (kind === 0) return orb({ size: .1, detail: 1 })
  if (kind === 1) return hoop({ radius: .075, thick: .018 })
  return box({ width: .055, height: .22, depth: .045, edge: .01 })
}

// Something hangs beside every door: a lamp, chimes, herbs, a wreath, a sign, a pot, beads or a bell.
const propKind = i => (i * 5 + 2) % 8
const propSide = i => ((i * 3) % 5 < 2 ? 1 : -1)
const propTop = i => [propSide(i) * (R + .34), .26 + .06 * ((i * 7) % 3), .14]
const propBody = i => {
  const kind = propKind(i)
  if (kind === 0) return lathe([[0, 0], [.1, 0], [.13, -.05], [.12, -.19], [.07, -.25], [0, -.25]], { sides: 9, edge: .01 })
  if (kind === 1) return bars(Array.from({ length: 4 }, (_, q) => [[-.11 + .073 * q, -.03, 0], [-.11 + .073 * q, -.16 - .055 * q, .01 * q], .012]), { thick: .012, sides: 4 })
  if (kind === 2) return weld(...Array.from({ length: 7 }, (_, q) => [blade({ length: .24 + .06 * (q % 3), width: .07, curl: .25 + .05 * q, fold: .5 }).steps(4), { at: [-.08 + .027 * q, 0, 0], turn: 190 + q * 9, tilt: 6 * q }]))
  if (kind === 3) return hoop({ radius: .16, thick: .035 })
  if (kind === 4) return box({ width: .28, height: .21, depth: .045, edge: .012, taper: .04 })
  if (kind === 5) return turned([[0, 0], [.08, -.02], [.13, -.08], [.14, -.2], [.10, -.26], [0, -.27]].map(([r, y]) => [r, y]))
  if (kind === 6) return lathe([[0, 0], [.055, -.02], [.07, -.08], [.035, -.13], [.06, -.19], [.065, -.25], [.025, -.31], [0, -.33]], { sides: 8, edge: .008 })
  return lathe([[0, 0], [.055, -.02], [.1, -.12], [.13, -.21], [.08, -.24], [0, -.23]], { sides: 10, edge: .012 })
}
const propHang = i => {
  const kind = propKind(i), top = propTop(i)
  if (kind === 3) return null
  return tube([[0, 0, 0], [0, -.14, .02]], .012).sides(5).steps(3)
}

const propTint = i => {
  const k = propKind(i)
  return [['flower', 'stain', 'straw', 'moss', 'bark', 'stain', 'light', 'straw'][k], ['wine', 'red', 'stain', 'red', 'bark', 'bark', 'wine', 'wine'][k]]
}

// What stands inside: a chair, a plant, and a curtain that the night moves a little.
const chairShape = () => weld([box({ width: .32, height: .055, depth: .3, edge: .015 }), { at: [0, .23, 0] }],
  [box({ width: .31, height: .3, depth: .045, edge: .012 }), { at: [0, .41, -.13], tilt: -7 }],
  ...[-1, 1].flatMap(s => [-1, 1].map(q => [box({ width: .045, height: .24, depth: .045, edge: .008 }), { at: [s * .12, .12, q * .1] }])),
  ...[-1, 1].map(s => [box({ width: .045, height: .055, depth: .34, edge: .01 }), { at: [s * .15, .3, 0] }]))
const potShape = () => turned([[0, 0], [.12, 0], [.16, .04], [.18, .2], [.14, .27], [.155, .3], [.13, .31], [0, .28]])
const plantShape = () => weld(...Array.from({ length: 7 }, (_, q) => [blade({ length: .34 + .1 * (q % 3), width: .1, curl: .45 + .12 * q, fold: .35 }).steps(5), { at: [0, .25, 0], turn: q * 52, tilt: 16 + (q % 4) * 14, size: [1, 1, 1] }]))
const curtainShape = () => sheet((u, v) => {
  const x = mix(-R * .88, R * .28, v) + .035 * Math.sin(u * 4.5 + v * 3)
  const y = R * .84 - u * R * 1.6
  const z = -.11 - .05 * u + .045 * Math.sin(v * Math.PI * 5 + u * 2.2)
  return [x, y, z]
}, { rows: 10, columns: 8 })
const legShape = side => tube([[side * .085, -.34, .06], [side * .11, -.29, .34], [side * .115, -.44, .62], [side * .12, -.59, .78]], u => .04 - .012 * u).sides(7).steps(14)
const legsShape = () => weld(legShape(-1), legShape(1), ...[-1, 1].map(s => [orb({ size: .09, detail: 1 }), { at: [s * .12, -.6, .8], size: [1, .7, 1.2] }]))

export const doors = () => {
  const turns = 8, wide = 5.4, high = 26, growth = Math.log(1.3) * turns
  const size = u => 1.3 ** (-turns * u)
  // A point on the shell: u runs from the ground to the tip, and out is measured from the middle line of the tube.
  const onShell = (u, out = 0) => {
    const s = size(u)
    return polar(360 * turns * u, 0.52 * wide * s + out, high * (1 - s) + 0.3 * wide * s)
  }
  const scaleOf = u => 1.12 * size(u) ** .74                 // the doors get smaller more slowly than the shell, so that one can still count them at the top
  const Rw = u => R * scaleOf(u)
  const turnOf = u => 360 * turns * u
  // A little plunge at the foot so that the first door stands on the ground, then the street follows the shell.
  const floorY = u => onShell(u)[1] - Rw(u) - 1.0 * Math.max(0, 1 - u / .14) ** 1.5
  // The trail lies in front of the tower's own front, a little to the right. Doors are spread over that front half of every
  // turn of the shell, so that from the trail one sees them all, and their light winds up the whole height.
  const aim = 24, spread = 65, uStart = .006
  const arcs = [[uStart * 360 * turns, aim + spread], ...Array.from({ length: turns - 1 }, (_, q) => [360 * (q + 1) + aim - spread, 360 * (q + 1) + aim + spread])]
  const span = arcs.reduce((sum, [a, b]) => sum + b - a, 0)
  const uOf = k => {
    let d = k * span
    for (let q = 0; q < arcs.length; q++) { const [a, b] = arcs[q]; if (d <= b - a || q === arcs.length - 1) return (a + d) / 360 / turns; d -= b - a }
  }
  // A place on the shell at u: the middle line of the tube and the two directions of its cross-section, out and down.
  const shellFrame = u => {
    const s = size(u), a = turnOf(u) * Math.PI / 180, er = [Math.sin(a), 0, Math.cos(a)], c = onShell(u), rc = 0.52 * wide * s, dR = -rc * growth, dY = (high - 0.3 * wide) * s * growth, dA = 2 * Math.PI * turns
    const T = unit([dR * er[0] + rc * Math.cos(a) * dA, dY, dR * er[2] - rc * Math.sin(a) * dA])
    const k = dot(er, T), e1 = unit([er[0] - k * T[0], er[1] - k * T[1], er[2] - k * T[2]]), e2 = unit(cross(T, e1))
    return { c, e1, e2, rt: 0.56 * wide * s, a }
  }
  const betaOf = u => { const f = shellFrame(u), y = floorY(u) + Rw(u); return Math.asin(Math.max(-1, Math.min(1, (y - f.c[1]) / (f.rt * f.e2[1])))) }
  const spotOn = (u, beta) => { const f = shellFrame(u), n = [0, 1, 2].map(k => Math.cos(beta) * f.e1[k] + Math.sin(beta) * f.e2[k]), out = .035 * scaleOf(u); return { p: [0, 1, 2].map(k => f.c[k] + f.rt * n[k] + out * n[k]), n } }
  const anchor = u => spotOn(u, betaOf(u)).p
  // The shell with a real hole behind every door: every triangle that has a corner inside a door is left out. The seam
  // of the tube keeps its twins, so its two edges still share a normal and no line runs down the shell.
  const shell = part('shell').marks('agate').grain(.5).tint('stone').fade('petal').shade('wine')
    .shape(shape('shell', o => {
      const sides = some(56, o, 3), steps = some(520, o, 3)
      const own = tube(u => onShell(1 - u), u => 0.56 * wide * size(1 - u)).ridges(9, .03).sides(sides).steps(steps).hollow().mesh()
      const { position: p, along, across, index } = own, n = along.length, cut = new Uint8Array(n), cut2 = .57 * .57
      const holes = Array.from({ length: 30 }, (_, k) => { const U = uOf(k / 29), s = scaleOf(U), a = turnOf(U) * Math.PI / 180, A = anchor(U); return { A, s, x: [Math.cos(a), 0, -Math.sin(a)], z: [Math.sin(a), 0, Math.cos(a)] } })
      for (let v = 0; v < n; v++) {
        const x0 = p[3 * v], y0 = p[3 * v + 1], z0 = p[3 * v + 2]
        for (const h of holes) {
          const dx = x0 - h.A[0], dy = y0 - h.A[1], dz = z0 - h.A[2], lx = (dx * h.x[0] + dz * h.x[2]) / h.s, ly = dy / h.s, lz = (dx * h.z[0] + dz * h.z[2]) / h.s
          if (lx * lx + ly * ly < cut2 && Math.abs(lz) < .7) { cut[v] = 1; break }
        }
      }
      const s = new Sheet()
      for (let v = 0; v < n; v++) s.vertex([p[3 * v], p[3 * v + 1], p[3 * v + 2]], along[v], across[v])
      for (let j = 0; j <= steps; j++) s.twins.push([j * (sides + 1), j * (sides + 1) + sides])
      for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t], index[t + 1], index[t + 2]]; if (!cut[a] && !cut[b] && !cut[c]) s.index.push(a, b, c) }
      return s
    }))

  // The street: a narrow ledge that winds up with the shell and leads past every door.
  const uEnd = uOf(1) + .02
  const rLedge = u => 1.05 * wide * size(u) + .25 * scaleOf(u)
  const halfW = u => .58 * scaleOf(u)
  const ledge = part('ledge')
    .shape(tube(u => { const U = u * uEnd, a = turnOf(U) * Math.PI / 180; return [rLedge(U) * Math.sin(a), floorY(U) - .045 * scaleOf(U), rLedge(U) * Math.cos(a)] },
      u => { const U = u * uEnd; return [halfW(U), .06 * scaleOf(U)] }).sides(12).steps(260))
    .marks('stone').tint('stain').shade('bark').fade('ridge')
  // A rail on the outer edge, with rope below it and a post between the doors.
  const rRail = u => rLedge(u) + halfW(u) * .96
  const railH = u => .38 * scaleOf(u)
  const railPoint = (u, high = 0) => { const a = turnOf(u) * Math.PI / 180; return [rRail(u) * Math.sin(a), floorY(u) + high, rRail(u) * Math.cos(a)] }
  const rail = part('rail').shape(tube(u => { const U = u * uEnd; return railPoint(U, railH(U) + .04 * scaleOf(U)) }, u => .032 * scaleOf(u * uEnd)).sides(7).steps(220))
    .marks('bark').tint('stain').shade('bark')
  const ropeLine = part('rope').shape(tube(u => { const U = u * uEnd; return railPoint(U, railH(U) * .5) }, u => .021 * scaleOf(u * uEnd)).sides(5).steps(180))
    .marks('bark').tint('red').shade('wine').sway(.2)
  const posts = Array.from({ length: 38 }, (_, q) => { const U = q / 37 * uEnd; return [railPoint(U, 0), railPoint(U, railH(U) + .06 * scaleOf(U)), .043 * scaleOf(U)] })
  const postPart = part('posts').shape(bars(posts, { sides: 5 })).marks('bark').tint('stain').shade('bark')

  // Warm light that has fallen out of every door onto the shell below it.
  const patchAt = i => { const U = uOf(i / 29); return spotOn(U, betaOf(U) + .3) }
  const patch = part('patch').shape(lathe([[0, 0], [.34, 0], [.32, .022], [0, .032]], { sides: 13, edge: .008 }))
    .tint('flower').fade('light').shade('wine').marks('plain')
    .where(({ i }) => i > 0)
    .follow(({ i }) => patchAt(i).p)
    .turn(({ i }) => { const n = patchAt(i).n; return Math.atan2(n[0], n[2]) * 180 / Math.PI })
    .tilt(({ i }) => Math.acos(Math.max(-1, Math.min(1, patchAt(i).n[1]))) * 180 / Math.PI)
    .size(({ i }) => { const U = uOf(i / 29); return [scaleOf(U) * 1.15, scaleOf(U) * .7, scaleOf(U) * 1.65] })
    .glow(({ i }) => .58 + .34 * ((i * 5) % 9) / 8)
  // The first door stands on the ground, so its light lies on the threshold instead.
  const footPatch = part('footpatch').shape(lathe([[0, 0], [.34, 0], [.32, .022], [0, .032]], { sides: 13, edge: .008 }))
    .tilt(0).tint('flower').fade('light').shade('wine').marks('plain')
    .follow(() => { const p = anchor(0), a = turnOf(0) * Math.PI / 180; return [p[0] + 1.05 * Math.sin(a), floorY(0) + .02, p[2] + 1.05 * Math.cos(a)] })
    .turn(() => turnOf(0)).size([1.05, 1, 1.25]).glow(.55)

  // One door unit at the origin of each door: the room, the frame, the open leaf and what lives there.
  const door = part('door')
    .follow(({ k }) => anchor(uOf(k)))
    .turn(({ k }) => turnOf(uOf(k)))
    .size(({ k }) => scaleOf(uOf(k)))
    .emit(part('recess').where(({ up }) => up.i < 4).shape(turned([[R, 0], [R * .99, -.25 * D], [R * .93, -.55 * D], [R * .78, -.78 * D], [0, -.85 * D]]).sides(24).steps(10))
      .tilt(90).marks('stone').tint('flower').shade('wine').fade('light').glow(.58))
    .emit(part('roomlight').where(({ up }) => up.i < 4).shape(lathe([[0, 0], [R * .84, 0], [R * .82, .03], [0, .04]], { sides: 24, edge: .01 }))
      .follow([0, 0, -D * .72]).tilt(90).tint('flower').fade('light').shade('flower')
      .glow(({ up }) => .9 + .35 * ((up.i * 7) % 11) / 10))
    // Above the lowest four, the light stands right behind the opening and fills it, so that from below and from far away it is seen whole.
    .emit(part('fill').where(({ up }) => up.i >= 4 && up.i < 8).shape(lathe([[0, 0], [R * .98, 0], [R * .96, .03], [0, .04]], { sides: 18, edge: .01 }))
      .follow([0, 0, -.15]).tilt(90).marks('plain').tint('light').fade('light').shade('flower').glow(1))
    // From the third turn on nobody ever stands before a door. There the light swells out of the frame, so that one sees it from the trail, far below.
    .emit(part('swell').where(({ up }) => up.i >= 8).shape(turned([[R * .94, 0], [R * .86, .12], [R * .62, .22], [R * .3, .28], [0, .3]]).sides(18))
      .follow([0, 0, -.04]).tilt(90).marks('plain').tint('light').fade('light').shade('flower').glow(1.25))
    .emit(part('frame').shape(({ up }) => frameShape(up.i)).tint(({ up }) => FRAME[up.i % FRAME.length])
      .shade(({ up }) => ['dark', 'wine', 'ridge', 'bark'][up.i % 4]).marks(({ up }) => up.i % 3 === 0 ? 'metal' : up.i % 3 === 1 ? 'stone' : 'bark'))
    .emit(part('leaf').shape(({ up }) => leafShape(up.i)).marks(({ up }) => up.i % 4 === 0 ? 'bark' : up.i % 4 === 1 ? 'metal' : up.i % 4 === 2 ? 'bark' : 'stone')
      .tint(({ up }) => LEAF[up.i % LEAF.length]).shade(({ up }) => ['dark', 'wine', 'ridge', 'stain'][(up.i * 3) % 4])
      .follow(({ up }) => { const c = leafCentre(up.i); return [c.x, c.y, c.z] })
      .turn(({ up }) => { const c = leafCentre(up.i); return c.h * leafAngle(up.i) })
      .tilt(90).size(({ up }) => [1, .85, leafOval(up.i)]))
    .emit(part('leafface').where(({ up }) => up.i % 4 !== 3)
      .shape(({ up }) => up.i % 4 === 0 ? hoop({ radius: leafRad(up.i) * .56, thick: .022 }) : lathe([[0, 0], [leafRad(up.i) * .64, 0], [leafRad(up.i) * .62, .02], [0, .024]], { sides: 12, edge: .006 }))
      .tint(({ up }) => TINT[(up.i * 5 + 1) % TINT.length]).shade(({ up }) => ['wine', 'dark', 'ridge'][up.i % 3])
      .marks(({ up }) => up.i % 2 ? 'bark' : 'metal')
      .follow(({ up }) => { const c = leafCentre(up.i), a = c.h * leafAngle(up.i) * Math.PI / 180; return [c.x + Math.sin(a) * .07, 0, c.z + Math.cos(a) * .07] })
      .turn(({ up }) => { const c = leafCentre(up.i); return c.h * leafAngle(up.i) })
      .tilt(90).size(({ up }) => [1, 1, leafOval(up.i)]))
    .emit(part('handle').shape(({ up }) => handleShape(up.i)).tint(({ up }) => ['straw', 'light', 'stone', 'red'][up.i % 4]).shade('wine').marks('metal')
      .follow(({ up }) => { const c = leafCentre(up.i), a = c.h * leafAngle(up.i) * Math.PI / 180, f = c.r * 1.35; return [c.h * R * .95 - c.h * f * Math.cos(a) + Math.sin(a) * .1, -.03, .13 + c.h * f * Math.sin(a) + Math.cos(a) * .1] })
      .turn(({ up }) => { const c = leafCentre(up.i); return c.h * leafAngle(up.i) })
      .size(({ up }) => .8 + .25 * ((up.i * 3) % 4) / 3))
    .emit(part('sill').shape(box({ width: R * 1.85, height: .08, depth: .32, edge: .02 }))
      .follow([0, -R - .015, .14]).tint(({ up }) => up.i % 2 ? 'stain' : 'bark').shade('bark').marks(({ up }) => up.i % 2 ? 'stone' : 'bark'))
    // Something hangs beside every door.
    .emit(part('hanger').shape(({ up }) => { const i = up.i, p = propTop(i), kind = propKind(i); return kind === 3 ? null : tube([[0, 0, 0], [0, -.16, .01]], .012).sides(5).steps(3) }).where(({ up }) => propKind(up.i) !== 3)
      .follow(({ up }) => propTop(up.i)).marks('iron').tint('slate').shade('dark'))
    .emit(part('prop').shape(({ up }) => { const s = propBody(up.i); return up.i % 2 && propKind(up.i) === 4 ? s : s })
      .follow(({ up }) => { const p = propTop(up.i); return [p[0], p[1] - (propKind(up.i) === 3 ? 0 : .14), p[2]] })
      .tint(({ up }) => propTint(up.i)[0]).shade(({ up }) => propTint(up.i)[1]).marks(({ up }) => [0, 2, 5, 6, 7].includes(propKind(up.i)) ? 'metal' : 'bark')
      .glow(({ up }) => propKind(up.i) === 0 ? .75 : propKind(up.i) === 6 ? .18 : 0)
      .size(({ up }) => propKind(up.i) === 3 ? [1, .6, 1] : 1))
    // Things inside, only in a few of the thirty rooms.
    .emit(part('stool').where(({ up }) => up.i === 3).shape(chairShape()).marks('bark').tint('stain').shade('bark')
      .follow([.15, -R + .02, -.2]).turn(-8).size(.95))
    .emit(part('pot').where(({ up }) => up.i === 2).shape(potShape()).marks('stone').tint('flower').shade('wine')
      .follow(({ up }) => up.i === 2 ? [-.2, -R + .02, -.16] : [.2, -R + .02, -.17]).size(1.05))
    .emit(part('plant').where(({ up }) => up.i === 2).shape(plantShape()).marks('leaf').tint('moss').shade('deep').fade('mint').sway(.35)
      .follow(({ up }) => up.i === 2 ? [-.2, -R + .02, -.16] : [.2, -R + .02, -.17]).turn(({ up }) => up.i === 2 ? 20 : 140).size(1.05))
    .emit(part('curtain').where(({ up }) => up.i === 1).shape(curtainShape()).marks('skin').tone('strokes').tint('red').shade('wine').fade('straw').sway(.55)
      .follow([.05, 0, 0]))
    // Somebody stands inside the first door.
    .emit(kit.neighbor({ tint: 'wine', shade: 'dark', wears: true, lamp: false }).state({ sits: 0, looks: .4, holds: 0, greets: 0 })
      .where(({ up }) => up.i === 0).follow([.1, -R + .02, -.3]).turn(6).size(.7))
    // Somebody sits in another opening, with their legs hanging out.
    .emit(kit.neighbor({ tint: 'slate', shade: 'dark', wears: true, lamp: true }).state({ sits: 1, looks: .25, holds: 0, greets: 0 })
      .where(({ up }) => up.i === 5).follow([.12, -R + .08, .2]).turn(-8).size(.62))
    .emit(part('legs').where(({ up }) => up.i === 5).shape(legsShape()).marks('skin').tint('slate').shade('dark')
      .follow([.12, -R + .08, .2]).turn(-8).size(.62))

  return landmark('Thirty Doors')
    .room(9, { soft: 10 })
    .emit(part('tower').tilt(-3).roll(-5).lift(-1.7)
      .emit(shell).emit(ledge).emit(rail).emit(ropeLine).emit(postPart)
      .emit(patch, times(30)).emit(footPatch)
      .emit(door, times(30)))
    // A few curtains of moss that have always hung on the shell, now and then.
    .guests(kit.curtain({ length: [.5, 1.5] }), over('shell', 12, { face: 'down', above: 4 }))
}
