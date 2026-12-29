// The marsh in the moment in which one of them sings. Only for its still picture (test/posters.mjs).
// Everybody in this marsh has a song and a lamp. Whoever sings, shines.
// And whoever hears another one, waits.
const tones = [523, 587, 698, 784, 880, 1047]
const song = tone => voices.throat({
  long: 0.08, lasts: 0.8,             // a throat of 8 cm, for 0.8 seconds
  tense: 0.35, breath: 0.03,          // loose folds, and hardly any breath
  // k: how far the song has come, from 0 to 1. At its end the tone trembles.
  pitch: ({ k }) => tone * (1 + 0.06 * k * Math.sin(30 * k)),
  // x: from the folds, 0, to the mouth, 1. The tube gets wider there.
  wide: ({ x }) => 0.4 + x,
}).far(90)

const singer = kit.wick({ size: 2.7 })
  .state({ quiet: 0, last: -9, light: 0, ready: 1 })
  .act(({ self, t, dt, rng, heard, send }) => {
    self.quiet = heard('song', 40) ? 0 : self.quiet + dt
    self.ready = Math.min(1, (t - self.last) / 6)
    self.light = self.at.x < -2 && self.at.z > 2 ? 1 : 0
    if (self.quiet > 0.9 && self.ready === 1 && rng() < 0.03) {
      send('song'); self.last = t
    }
  })
  .voice('song', ({ i }) => song(tones[i % 6]))

show(part('marsh')
  .emit(singer, points([
    [-4.6, 0.4, 60], [-2.6, 3, 40], [-1.9, -3, 20], [1.8, -1.6, -30],
    [3.7, 2.2, -50], [5.4, -3, -60], [-6.2, -5, 50], [0.4, -7.4], [3.4, -9.6],
  ]))
  .emit(kit.reed(), scatter(46, { radius: 11, inner: 3 }))
  .emit(kit.lily(), scatter(26, { radius: 10, inner: 2 }))
  .emit(kit.elder(), points([[-10, -14], [9.6, -12]]))
  .emit(kit.lantern(), points([[7, -1], [-7.6, -2.4]]))
  .emit(kit.traveler().turn(180), points([[0.5, 4.4]])),
  place('Night Bloom').water(0)
    .ground(hills({ size: 5, height: 1.1, seed: 12 }).minus(0.42)
      .over(mound({ at: [0.4, 4.4], height: 0.55, radius: 2.6 })))
    .from(0.3, 2.2, 10.4).look(0, 1.6, -5).lens(48)
    .sun(-140, 24, 0.7).planet(18, 27, 0.2).mist(1.2))
