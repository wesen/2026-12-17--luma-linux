// Six strangers came to the shop this week. Each of them was polite, and each of them wanted
// something ordinary: a longer sleeve, a button, a coat for the winter. With each of them one
// number in the book was wrong. Only one. I wrote it down, and I did not ask.

export const scenes = [
  // 1. The sleeve. He asks for longer sleeves. He lays his right arm on the counter to show
  // me the cuff, politely, and the hand goes past the far end of the counter. The other arm
  // hangs, and its fingertips are below the hem of the jacket.
  { name: 'sleeves', says: 'He lays his right arm on the counter to show me the cuff, and the hand hangs over the far end.',
    from: [-5.2, 1.6, 4.6], look: [.3, 1.0, -.7], lens: 20,
    make: ({ floor, box, rod, figure }) => [floor(30), rod('black', [[-9, 0, 4], [9, 0, 4]], .005),
      box('wall', [-.55, .55], [.86, 1.0], [-1.0, -.6]),
      box('wall', [-3.0, 3.0], [0, 2.6], [-1.7, -1.55]),
      figure({ wear: 'work', arm: 1.45, seed: 7 }, { at: [-.05, 0, .55], turn: 150, feet: [[.10, 0, .28, 12], [-.16, 0, .22, -10]], weight: .6,
        hands: [{ at: [.82, .97, -.78], points: [.9, -.1, -.3], back: [0, 1, .1], curl: .15 }, null] })] },

  // 2. The button. She wants a button at the collar. Her trunk is too long for every coat in
  // the valley, so the hem stands at her shins, and she holds the coat shut with one hand.
  // The other hand is still outside, on the doorpost, because she is leaving.
  { name: 'button', says: 'In the door she holds her coat shut with one hand; the other hand is still on the doorpost.',
    from: [-4.6, 1.6, 5.2], look: [-.1, 1.05, -.4], lens: 20,
    make: ({ floor, box, rod, figure }) => [floor(30), rod('black', [[-9, 0, 6], [9, 0, 6]], .005),
      box('wall', [.55, 2.4], [0, 2.4], [-.9, -.75]),
      figure({ wear: 'coat', trunk: 1.45, seed: 3 }, { turn: 42, feet: [[-.16, 0, .04, -12], [-.34, 0, -.24, -30]], weight: .65,
        hands: [{ at: [-.14, 1.62, .30], points: [-.3, .1, .9], back: [.2, 1, .2], curl: .35 }, { at: [.38, 1.55, -.62], points: [.1, 0, 1], back: [0, 1, .2], curl: .25 }] })] },

  // 3. The winter coat. He is too tall, and he knows it. He bends himself through my door
  // every time, politely, with one hand on the frame.
  { name: 'door', says: 'He comes in bent, with one hand on the door frame, and greets me from down there.',
    from: [-4.6, 1.6, 5.2], look: [-.1, 1.15, -1.2], lens: 22,
    make: ({ floor, box, figure }) => [floor(30),
      box('wall', [-1.9, -.75], [0, 2.35], [-1.35, -1.2]), box('wall', [.75, 1.9], [0, 2.35], [-1.35, -1.2]), box('wall', [-1.9, 1.9], [2.35, 2.6], [-1.35, -1.2]),
      figure({ wear: 'coat', high: 2.15, seed: 11 }, { stoop: 42, lean: [10, 0], look: [12, 34, 0],
        hands: [{ at: [-.68, 1.50, -.95], points: [0, -.3, .9], back: [0, 1, .3], curl: .25 }, null] })] },

  // 4. The mirror. She stands before the glass, and the coat lies over her shoulders like a
  // shawl, because no coat in the book is wide enough to go round her.
  { name: 'mirror', says: 'Before the glass the coat lies over her shoulders like a shawl, and does not come down her arms.',
    from: [4.2, 1.6, 4.2], look: [-.45, 1.15, -1.1], lens: 20,
    make: ({ floor, box, rod, figure }) => [floor(30),
      box('wall', [-1.7, 1.7], [0, 2.6], [-1.75, -1.6]),
      rod('black', [[-1.15, .45, -1.58], [-1.15, 2.05, -1.58], [.05, 2.05, -1.58], [.05, .45, -1.58], [-1.15, .45, -1.58]], .012),
      figure({ wear: 'coat', wide: 1.85, seed: 5 }, { at: [-.45, 0, -.85], turn: 180, feet: [[.16, 0, .02, -10], [-.16, 0, -.04, 10]], weight: .55,
        hands: [{ at: [.36, 1.40, -.78], points: [-.3, 0, -.9], back: [.3, 1, .1], curl: .35 }, { at: [-.38, 1.38, -.82], points: [.3, 0, -.9], back: [-.3, 1, .1], curl: .35 }] })] },

  // 5. The bus stop. She waits for the one o'clock bus, sitting, hands in her lap, like
  // everybody. Her legs are half a metre. Her feet do not reach the ground, and she does
  // not mention it.
  { name: 'bus', says: 'She waits on the bench, hands in her lap, and her feet do not reach the ground.',
    from: [4.4, 1.6, 5.0], look: [-.05, .85, -.4], lens: 20,
    make: ({ floor, box, rod, figure }) => [floor(30), rod('black', [[-9, 0, 4], [9, 0, 4]], .005),
      box('wall', [-.8, .8], [.46, .52], [-.55, -.30]), box('black', [-.75, -.65], [0, .46], [-.52, -.33]), box('black', [.65, .75], [0, .46], [-.52, -.33]),
      rod('black', [[1.7, 0, -1.3], [1.7, 1.6, -1.3]], .02), box('wall', [1.45, 1.95], [1.25, 1.6], [-1.33, -1.27]),
      figure({ wear: 'coat', leg: .30, seed: 9 }, { hips: [0, .56, -.16], lean: [3, 0], feet: [[.10, .34, .30, 8], [-.10, .34, .26, -8]],
        hands: [{ at: [.10, .68, .18], points: [-.7, -.2, .6], back: [0, 1, .1] }, { at: [-.10, .70, .20], points: [.7, -.2, .6], back: [0, 1, .1] }] })] },

  // 6. The window. In the evening somebody stood under my window, seen from behind, and the
  // head stood a hand too high over the collar, like a lamp over a post.
  { name: 'window', says: 'Under my window in the evening, from behind, and the head is a hand too high over the collar.',
    from: [1.6, 1.6, 9.5], look: [-.2, 2.3, -.8], lens: 18, sky: 'ink',
    make: ({ floor, box, figure }) => [floor(30),
      box('wall', [-2.2, 2.2], [0, 4.6], [-1.8, -1.6]),
      box('black', [-.55, .55], [1.7, 2.6], [-1.65, -1.61]),
      figure({ wear: 'coat', neck: 2.1, seed: 2 }, { turn: 205, feet: [[.13, 0, .06, 14], [-.13, 0, .02, -6]], weight: .6, look: [-14, -6, 0] })] },
]
