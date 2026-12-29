// The corridor of the school. One place, six rounds of the eye.
// Thirty metres: the side door at z = 2, the clock at the end at z = -28.
// The watchman walks it every night at ten past two, and counts the satchels.

// ---- The place, built once. ----
// Walls at x = -1.4 and x = 1.4, ceiling at 2.7. Four classroom doors on the left.
// Seven hooks on the right wall, from z = -19.5 to -24.3. Six satchels.
// On the hook in the middle hangs what the watchman counts as a satchel from the door.

const HOOK = 1.0            // the hooks are one metre high, child height
const HOOKZ = [-19.5, -20.3, -21.1, -21.9, -22.7, -23.5, -24.3]

const corridor = ({ floor, box, rod, pen, put, clock, head }) => {
  const things = [
    floor(40),
    // The two walls, the end wall, the ceiling. Two lines and a lid.
    box('wall', [-1.55, -1.4], [0, 2.7], [-28.15, 3]),
    box('wall', [1.4, 1.55], [0, 2.7], [-28.15, 3]),
    box('wall', [-1.55, 1.55], [0, 2.7], [-28.15, -28]),
    box('wall', [-1.55, 1.55], [2.7, 2.8], [-28.15, 3]),
    // The skirting boards: the walls stand on something.
    box('black', [-1.4, -1.37], [0, .1], [-28.15, 3]),
    box('black', [1.37, 1.4], [0, .1], [-28.15, 3]),
    // Four classroom doors, shut. Left wall.
    box('wall', [-1.42, -1.4], [0, 2.05], [-4.4, -3.5]),
    box('wall', [-1.42, -1.4], [0, 2.05], [-10.4, -9.5]),
    box('wall', [-1.42, -1.4], [0, 2.05], [-16.4, -15.5]),
    box('wall', [-1.42, -1.4], [0, 2.05], [-26.4, -25.5]),
    // The side door where the watchman comes in. Open, and dark behind it.
    box('black', [1.4, 1.41], [0, 2.05], [1.3, 2.2]),
    // The clock at the end. It is right once a night.
    put(clock({ hour: 2.1 }), [-.9, 0, -27.5], 12),
  ]
  // The hooks, the straps and six satchels, all made by hand.
  things.push(pen(p => {
    for (let i = 0; i < HOOKZ.length; i++) {
      const z = HOOKZ[i]
      p.rod('black', [[1.4, HOOK, z], [1.31, HOOK, z]], .008)
      if (i === 3) continue                 // on this hook hangs something else
      p.rod('black', [[1.31, .96, z - .05], [1.345, HOOK + .005, z], [1.31, .96, z + .05]], .005)
      p.box('black', [1.29, 1.39], [.62, .92], [z - .12, z + .12])
      p.box('black', [1.28, 1.40], [.84, .93], [z - .12, z + .12])
      p.rod('white', [[1.27, .84, z - .12], [1.27, .84, z + .12]], .008)
    }
  }))
  // The seventh hanging. Hair, and a face that looks towards the clock.
  things.push(put(head({ hair: 'long', open: 1 }), [1.33, .72, HOOKZ[3]], 180))
  return things
}

export const scenes = [
  { name: 'door', says: 'In at the side door. Thirty metres, and at the end the clock that is right once a night.',
    from: [.75, 1.5, 3], look: [.1, 1.35, -14], lens: 30, make: corridor },

  { name: 'class', says: 'Past four doors that stay shut. On the hooks to the right there is one more satchel than yesterday.',
    from: [.4, 1.5, -6], look: [.55, 1.1, -19], lens: 36, make: corridor },

  { name: 'hooks', says: 'Five satchels. The sixth thing is not a satchel.',
    from: [-.55, 1.5, -21.9], look: [1.4, .9, -21.9], lens: 38, make: corridor },

  { name: 'clock', says: 'Ten past two. I stand at the clock for as long as it takes.',
    from: [.6, 1.5, -25.2], look: [-.85, 1.35, -27.7], lens: 32, make: corridor },

  { name: 'back', says: 'When I turn around, the hooks stand at the other end of the quiet.',
    from: [-.4, 1.5, -26.6], look: [1.3, 1.0, -22.5], lens: 40, make: corridor },

  { name: 'face', says: 'On the way back I pass it. It has been looking towards the clock all along. Its eyes are open.',
    from: [-.05, 1.5, -23.5], look: [1.33, .82, -21.9], lens: 32, make: corridor },
]
