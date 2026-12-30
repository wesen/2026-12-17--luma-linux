// The Red Gates: twenty-six gates, twenty-six people, and each thing a tenth smaller than the one before.
// The way rises one metre and forty over thirteen metres, so from the beginning the small end lies at eye height.

const N = 26, R = .9
const TOTAL = 13, RISE = 1.4
// distance from gate n to gate n+1 is d0 * .9^n; the last gate (n = 25) stands at 13 m.
const d0 = TOTAL * (1 - R) / (1 - Math.pow(R, N - 1))
const spent = n => n === 0 ? 0 : d0 * (1 - Math.pow(R, n)) / (1 - R)
const size = n => Math.pow(R, n)
const zOf = n => -spent(n)
const yOf = n => RISE * spent(n) / TOTAL

// One gate, local to its own ground: black feet, two red posts, two red beams.
// Lower beam at 2.30 m, 1.40 m clear between the posts.
const gate = pen => pen(p => {
    const xPost = .70 + .075, footW = .115, postW = .075
    for (const s of [-1, 1]) {
      const x = s * xPost
      p.box('black', [x - footW, x + footW], [0, .18], [-.105, .105])
      p.box('red', [x - postW, x + postW], [.18, 2.82], [-.07, .07])
    }
    p.box('red', [-1.02, 1.02], [2.30, 2.46], [-.085, .085])
    p.box('red', [-1.16, 1.16], [2.62, 2.82], [-.10, .10])
  })

// Twenty-six ordinary people. Each has one thing of their own. Only coats, uniforms and dyed kimono: all of them black.
const DYE = { robe: 'ink', fold: 'ink', collar: 'ink' }
const PEOPLE = [
  { wear: 'coat' },
  { wear: 'uniform', hat: 'cap' },
  { wear: 'kimono', dye: DYE, face: { hair: 'knot' } },              // holds a child
  { wear: 'coat', hat: 'cap' },
  { wear: 'work', dye: DYE },
  { wear: 'work', dye: DYE, face: { open: .7 } },
  { wear: 'kimono', dye: DYE, face: { hair: 'long' } },
  { wear: 'uniform' },
  { wear: 'coat', face: { hair: 'knot' } },
  { wear: 'work', dye: DYE, face: { hair: 'knot' } },
  { wear: 'coat', hat: 'cap' },
  { wear: 'uniform' },
  { wear: 'kimono', dye: DYE, face: { hair: 'knot' } },
  { wear: 'coat' },
  { wear: 'work', dye: DYE, face: { hair: 'long' } },
  { wear: 'uniform', hat: 'cap' },
  { wear: 'kimono', dye: DYE },
  { wear: 'coat', face: { hair: 'knot' } },
  { wear: 'uniform' },
  { wear: 'work', dye: DYE, face: { hair: 'knot' } },
  { wear: 'coat', hat: 'cap' },
  { wear: 'kimono', dye: DYE, face: { hair: 'long' } },
  { wear: 'uniform', face: { gape: .5, open: 1.15 } },              // holds his breath
  { wear: 'coat' },                                                 // on tiptoe, below
  { wear: 'coat', face: { hair: 'knot' } },
  { wear: 'uniform', face: { open: .75 } },
]

// A sideways waver of the queue, so that no two people are a pattern.
const XOFF = [.22, -.42, .40, -.36, .38, -.41, .34, -.43, .30, -.37, .42, -.28, .43, -.39, .26, -.35, .38, -.42, .29, -.33, .40, -.37, .34, -.41, .32, -.24]
const turnOf = n => (n % 5 === 2 ? 168 : n % 5 === 4 ? 192 : n % 3 === 1 ? 176 : 184)

// The line of gates and people. `how` picks what each drawing makes of them.
function line({ head = 180, skip = -1, poseAt = null, cheat = true } = {}) {
  return ({ figure, put, pen }) => {
    const out = []
    for (let n = 0; n < N; n++) {
      const s = size(n), z = zOf(n), y = yOf(n)
      out.push(put(gate(pen), [0, y, z], 0, s))
      if (n === skip) continue
      const p = PEOPLE[n % PEOPLE.length]
      const pose = { weight: .75, feet: [[.11, 0, .02, 5], [-.11, 0, -.01, -4]], ...(poseAt ? poseAt(n) : {}) }
      // the one who stands on tiptoe, a little off the ground
      if (cheat && n === 23) { pose.feet = [[.10, 0, .06, 4], [-.10, 0, .04, -4]]; pose.look = [0, -4, 0] }
      if (n === 2) { // somebody with a child on the arm
        pose.hands = [{ at: [.27, .92, .10], points: [.2, -.5, .8], back: [0, 1, .2], curl: .5 }, null]
      }
      const t = head === 0 ? 0 : turnOf(n)
      out.push(put(figure(p, pose), [XOFF[n] * s, y + (cheat && n === 23 ? .035 * s : 0), z], t, s))
      if (n === 2) out.push(put(figure({ wear: 'coat', high: .95, face: { hair: 'knot' } }, { weight: .5 }), [(XOFF[n] + .27) * s, y + .58 * s, z + .08 * s], t, s * .58))
    }
    return out
  }
}

// One post of a gate with marks on it, for the measuring drawing.
const marks = (put, rod, box, pen) => {
  const out = [
    put(gate(pen), [0, 0, 0], 0, 1),
  ]
  // lines on the front of the right post (from our view) at ordinary heights
  for (const h of [.9, 1.05, 1.2, 1.35, 1.5, 1.65, 1.75, 1.9, 2.05]) {
    const long = h === 1.75
    out.push(rod('black', [[long ? .66 : .715, h, .074], [long ? .89 : .838, h, .074]], long ? .006 : .0035))
  }
  // little paper names beside the marks
  for (const h of [1.65, 1.2]) {
    out.push(box('wall', [.88, 1.03], [h - .05, h + .025], [.0, .006]))
    out.push(rod('black', [[.92, h, .008], [.99, h, .008]], .003))
  }
  return out
}

export const scenes = [
  { name: 'queue', says: 'From the beginning of the line it looks like an ordinary long queue under many gates.',
    from: [0.92, 1.58, 7.0], look: [0, 1.50, -8.3], lens: 33,
    make: line() },

  { name: 'beside', says: 'The same gates and the same people, from the side. They go down like the pipes of an organ.',
    from: [14.5, 2.1, -6.4], look: [0, 1.55, -5.9], lens: 36,
    make: line() },

  { name: 'last', says: 'The last one in the line, seen from one knee. Beside them stands a cup.',
    from: [.36, yOf(25) + .115, zOf(25) + .58], look: [0, yOf(25) + .105, zOf(25)], lens: 24,
    make: ({ cup, put, figure, pen }) => {
      const n = 25, s = size(n), y = yOf(n), z = zOf(n)
      return [
        put(gate(pen), [0, y, z], 0, s),
        put(figure(PEOPLE[n], { weight: .75 }), [XOFF[n] * s, y, z], 180, s),
        put(cup(), [.145, y, z + .015], 20, .40),
      ]
    } },

  { name: 'back', says: 'From the small end, close to the ground, down the whole line. All have turned around and look at us over the head of the one in front.',
    from: [0, yOf(25) + .08, zOf(25) - .52], look: [0, yOf(25) + .14, zOf(25) + 3], lens: 20,
    make: line({ poseAt: () => ({ look: [0, -4, 0] }) }) },

  { name: 'measured', says: 'One of them from nearby, back to a gate post with lines and names, one hand flat on the head, looking to the side.',
    from: [.72, 1.48, 5.05], look: [.22, 1.36, .05], lens: 36,
    make: ({ box, rod, figure, put, pen }) => [
      ...marks(put, rod, box, pen),
      put(figure({ wear: 'coat', face: { hair: 'knot' } }, {
        weight: .65,
        feet: [[.11, 0, .03, 6], [-.11, 0, .00, -5]],
        look: [48, 3, 0],
        hands: [{ at: [.10, 1.755, .035], points: [1, .05, .1], back: [0, 1, 0], curl: .02, spread: .15, elbow: [1, -.35, .15] }, null],
      }), [.42, 0, .20], 0, 1),
    ] },

  { name: 'gap', says: 'One place in the line is free. The gate above it is just as high as a grown person needs it, and the next one is already too low.',
    from: [3.5, 1.65, -.2], look: [0, 1.35, -4.35], lens: 32,
    make: line({ skip: 2 }) },
]
