// The Last Stop. A platform between flooded fields, at the end of the line:
// one carriage of nine lit windows, a waiting room with one open side, a sign,
// two rails. The head in this district looks the wrong way: in figure() it is look: [180, 0, 0].
// The colour is yellow, and only light is yellow: the carriage windows.

// The nine windows of the carriage, left to right. One window is one metre wide,
// with a narrow post between two.
const WIN = Array.from({ length: 9 }, (_, i) => -4.48 + i * 1.12)
const FREE_WIN = 4                                   // the middle window, the one that stays free

// Where the six who wait sit on the bench. Seven places, the fourth (middle) is free.
const SEATS = Array.from({ length: 7 }, (_, k) => 0.55 + k * 0.56)
const FREE_SEAT = 3

// The waiting room, on the left end of the platform, open to the west.
// Its open side is where the bench is. The wall they look at is at the east.
const ROOM = { x0: -13.9, x1: -9.6, z0: 0.0, z1: 4.4, top: 3.1 }

// Who they are. Ordinary people in decent coats, each with one thing of their own.
const WAITERS = [
  { build: { wear: 'coat', seed: 11 }, look: [172, 0, 0] },                  // umbrella, left end
  { build: { wear: 'coat', seed: 23 }, look: [180, 0, 0] },                  // parcel
  { build: { wear: 'coat', hat: 'cap', seed: 37 }, look: [158, 0, 0] },      // cap
  { build: { wear: 'coat', seed: 53 }, look: [166, 0, 0] },                  // basket
  { build: { wear: 'coat', seed: 67 }, look: [180, 0, 0] },                  // walking stick
  { build: { wear: 'coat', high: 1.15, seed: 41 }, look: [175, 0, 0] },      // a child of six
]

// One of the six, seated on the board, back to the open side, head turned backwards.
// Local pose: the hands on the knees; the child keeps its hands in the lap, and its feet
// do not reach so far.
const sit = (w, who, at, turn) => {
  const h = (who.build.high ?? 1.7) / 1.7, child = h < .85
  return w.figure(who.build, {
    at, turn,
    hips: [0, .45 + .13 * h, -.14 * (child ? .8 : 1)], lean: [3, 0],
    feet: child ? [[.07, 0, .27, 4], [-.07, 0, .25, -4]] : [[.09, 0, .36, 6], [-.09, 0, .34, -6]],
    hands: child ? [[.06, .61, .14], [-.06, .61, .14]] : [[.14, .68, .20], [-.14, .68, .20]],
    look: who.look,
  })
}

// The little things they have of their own, lying on the floor under the board.
const belongings = (w, out) => {
  const { box, rod } = w, z = SEATS
  // A furled umbrella lying under the bench beside the first one, handle at the left.
  out.push(rod('black', [[-13.30, 1.035, 1.05], [-13.30, 1.045, .42]], .036))
  out.push(rod('black', [[-13.30, 1.035, .50], [-13.30, 1.035, .28]], .011))
  out.push(rod('black', [[-13.30, 1.035, .28], [-13.34, 1.10, .21], [-13.30, 1.145, .15]], .010))
  out.push(rod('white', [[-13.31, 1.07, .66], [-13.31, 1.07, .70]], .004))
  // A parcel under the bench beside the second one.
  out.push(box('wall', [-13.48, -13.22], [1.0, 1.19], [1.22, 1.44]))
  out.push(rod('black', [[-13.48, 1.095, 1.33], [-13.22, 1.095, 1.33]], .006))
  out.push(rod('black', [[-13.35, 1.0, 1.33], [-13.35, 1.19, 1.33]], .005))
  // A basket under the bench beside the fourth sitter.
  out.push(box('wall', [-13.48, -13.22], [1.0, 1.17], [2.62, 2.86]))
  out.push(rod('black', [[-13.45, 1.15, 2.74], [-13.41, 1.30, 2.74], [-13.29, 1.30, 2.74], [-13.25, 1.15, 2.74]], .008))
  // A walking stick lying under the bench beside the fifth one.
  out.push(rod('black', [[-13.30, 1.03, 3.36], [-13.30, 1.03, 4.02]], .010))
  out.push(rod('black', [[-13.30, 1.03, 4.02], [-13.34, 1.10, 4.09], [-13.30, 1.145, 4.15]], .010))
}

// The waiting room and everything in it. `who` says which of the six are there.
const waitroom = (w, { wall = true, people = true } = {}) => {
  const { box } = w, out = []
  if (wall) {
    out.push(
      box('wall', [ROOM.x1 - .1, ROOM.x1], [1.0, ROOM.top], [ROOM.z0, ROOM.z1]),       // the wall they look at
      box('wall', [ROOM.x0, ROOM.x1], [1.0, ROOM.top], [ROOM.z0 - .1, ROOM.z0]),       // side
      box('wall', [ROOM.x0, ROOM.x1], [1.0, ROOM.top], [ROOM.z1, ROOM.z1 + .1]),       // side
      box('wall', [ROOM.x0 - .28, ROOM.x1 + .22], [ROOM.top, ROOM.top + .06], [ROOM.z0 - .22, ROOM.z1 + .22]), // tin roof
    )
  }
  // The bench: a board on thin legs, so that one sees under it.
  out.push(box('wall', [-13.52, -12.92], [1.40, 1.45], [0.14, 4.26]))
  for (const x of [-13.49, -12.95]) for (const z of [0.35, 1.55, 2.90, 4.05])
    out.push(w.rod('black', [[x, 1.0, z], [x, 1.40, z]], .016))
  if (people) {
    belongings(w, out)
    const who = [...WAITERS]
    who.splice(FREE_SEAT, 0, null)             // the free place stays empty
    who.forEach((p, k) => { if (!p) return
      out.push(sit(w, p, [-13.11, 1.0, SEATS[k]], 90))
      // the thin white seam down the middle of the back
      out.push(w.rod('white', [[-13.40, 1.50, SEATS[k]], [-13.405, 1.70, SEATS[k]], [-13.40, 1.90, SEATS[k]], [-13.385, 2.08, SEATS[k]]], .0036))
    })
  }
  return out
}

// The frames of the carriage side, cut out of the black body: the posts between the
// windows and the solid parts at the ends. Drawn as white boxes in front? No: the body
// stays whole, the yellow light is in front of it and the posts are black.
// A simpler way: draw the black side as frame pieces only, so the yellow shows through.
const carSide = w => {
  const { box } = w, out = []
  // One long black shape, coplanar pieces so that no seams show.
  // Under the windows, from the platform to the sill.
  out.push(box('black', [-7.5, 7.5], [1.0, 2.5], [-3.4, -0.5]))
  // Above the windows, up to the crown of the roof; the top corners turn down in a curve.
  out.push(box('black', [-7.5, 7.5], [3.25, 4.0], [-3.4, -0.5]))
  for (let i = 0; i < 10; i++) {
    const y0 = 4.0 + i * .05, y1 = y0 + .051, ym = (y0 + y1) / 2
    const half = 7.0 + Math.sqrt(Math.max(0, .25 - (ym - 4.0) ** 2))
    out.push(box('black', [-half, half], [y0, y1], [-3.4, -0.5]))
  }
  // The two ends of the carriage, beside the window row.
  out.push(box('black', [-7.5, -4.98], [2.5, 3.25], [-3.4, -0.5]))
  out.push(box('black', [4.98, 7.5], [2.5, 3.25], [-3.4, -0.5]))
  // The narrow posts between the windows.
  for (let i = 0; i < 8; i++) {
    const x = -4.98 + i * 1.12 + 1.0
    out.push(box('black', [x, x + .12], [2.5, 3.25], [-3.4, -0.5]))
  }
  // The lit windows, behind the frame.
  for (let i = 0; i < 9; i++) {
    const x0 = -4.98 + i * 1.12
    out.push(box('yellow', [x0 - .02, x0 + 1.02], [2.46, 3.29], [-1.15, -1.10]))
  }
  return out
}

// The whole place. `riders` puts somebody in every window but one; `free` is that one.
const halt = (w, { train = true, pose = 'arrive' } = {}) => {
  const { box, rod, figure } = w, out = []
  out.push(w.floor(400))
  // The platform, reaching up to the floor of the car.
  out.push(box('wall', [-14.2, 8.8], [0, 1.0], [-0.5, 4.9]))
  // The two rails, far away on the flooded ground.
  out.push(rod('black', [[-360, .06, -1.23], [14, .06, -1.23]], .022))
  out.push(rod('black', [[-360, .06, -2.67], [14, .06, -2.67]], .022))
  // The train.
  if (train) { out.push(carSide(w)); out.push(box('yellow', [-4.86, 4.86], [1.0, 1.012], [-0.47, 2.8])) }
  // The waiting room, closed side to the south / the station view.
  out.push(waitroom(w))
  // The sign with the name of the halt, between the room and the train.
  out.push(w.put(w.stationsign(), [-8.2, 1.0, 4.1], 0, 1.3))
  // The one who has just got off / has not got on. Body turned away, head turned back.
  out.push(figure({ wear: 'coat', seed: 5 }, {
    at: [7.7, 1.0, 3.15], turn: pose === 'gone' ? 0 : 180,
    feet: [[.11, 0, .06, 8], [-.12, 0, -.02, -6]], weight: .65,
    hands: [null, null], look: pose === 'gone' ? [176, 0, 0] : [170, 0, 0],
  }))
  // the seam down the back of the standing one
  const sz = pose === 'gone' ? 3.02 : 3.29
  out.push(rod('white', [[7.70, 1.58, sz], [7.705, 1.90, sz], [7.70, 2.18, sz], [7.68, 2.36, sz]], .0036))
  return out
}

// The carriage when it is already far away: only a small dark box with nine lit windows.
const farTrain = (w, x0 = -24) => {
  const out = [], x1 = x0 + 4.0, z = -1.95
  out.push(w.box('black', [x0, x1], [.18, .90], [-2.28, -1.62]))
  out.push(w.box('black', [x0 + .25, x1 - .25], [.90, 1.03], [-2.16, -1.74]))
  const ww = (x1 - x0 - .4 - 8 * .085) / 9
  for (let i = 0; i < 9; i++) {
    const xa = x0 + .2 + i * (ww + .085)
    out.push(w.box('yellow', [xa, xa + ww], [.42, .70], [-1.64, -1.60]))
    out.push(w.box('yellow', [xa, xa + ww], [.42, .70], [-2.30, -2.26]))
  }
  return out
}

// The six in the waiting room, from the open side.
const waitAt = [-21.2, 1.76, 2.2], waitLook = [-10.7, 2.02, 2.2]

export const scenes = [
  { name: 'arrival', says: 'The train has stopped, and one has just got off. Nine windows are lit, and one stands alone on the platform.',
    from: [3.2, 1.78, 26], look: [-3.3, 2.10, -0.8], lens: 37,
    make: w => halt(w) },

  { name: 'gone', says: 'The train is far away, no larger than a matchbox, its windows still bright. The platform is empty, and one has not got on.',
    from: [16, 1.85, -15], look: [-6, 1.4, 5.2], lens: 36,
    make: w => [...halt(w, { train: false, pose: 'gone' }), ...farTrain(w)] },

  { name: 'waitroom', says: 'Everybody sits with their back to the open side, as if there was something to see on the wall. And still one is looked at.',
    from: waitAt, look: waitLook, lens: 33,
    make: w => [w.floor(400), ...waitroom(w)] },

  { name: 'somebody', says: 'One of them from nearby, as in a portrait.',
    from: [-15.9, 1.92, 1.90], look: [-13.1, 2.16, 1.90], lens: 15,
    make: w => [w.floor(400), ...waitroom(w)] },

  { name: 'seat', says: 'The bench, and one place on it is free.',
    from: [-19.4, 1.70, 2.2], look: [-13.2, 1.60, 2.2], lens: 27,
    make: w => [w.floor(400), ...waitroom(w)] },

  { name: 'last', says: 'The same platform and the same train, from the same spot. Somebody sits in every window, and one window is free.',
    from: [3.2, 1.78, 26], look: [-3.3, 2.10, -0.8], lens: 37,
    make: w => {
      const out = halt(w)
      WIN.forEach((xc, i) => {
        if (i === FREE_WIN) return
        out.push(w.figure({ wear: i % 3 ? 'coat' : 'work', seed: 31 + i * 7 }, {
          at: [xc, 1.36, -0.78], turn: 180,
          hands: [null, null], look: [164 + (i * 13) % 20, 0, 0],
        }))
      })
      return out
    } },

]
