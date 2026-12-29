// What everybody has to know about light in a world without a sky: where the visitor holds his lamp, where the great lamp is, how quiet it is, and where the pulse of the building has come to.
// Nothing here draws anything. gloom.js hands these numbers to the card, and animals, sounds and things to find ask the same functions. So a flower closes in the picture and for a moth at the same moment.
//   const dark = world.now.dark ?? DARK;  dark.lit(x, y, z);  dark.awake(x, z)
import { instant } from './core.js'

const hold = v => v < 0 ? 0 : v > 1 ? 1 : v, soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// #region moods
// Whatever glows has a mood: how its light lives. It goes to the card inside the number for the glow, as so many times 8. All of them close in the light of the hand lamp, and nearly close during the Passing, except for the last three.
//   part('bead').glow(mood.shy(.9))
//   alive      the usual one. .glow(.9) is the same
//   blinks     a slow wave of blinking goes over a field of them
//   pulses     pulses run along it
//   shy        it glows only as much as it is quiet, and whoever runs puts out a circle around himself
//   breathes   slowly
//   burns      like a thread in a lamp, and flickers now and then
//   wakes      lights up where somebody goes, and in the draught
//   basks      lives on light: it is nearly dark in the dark, and opens in every light
//   lamp       nobody lives in it. It stays as it is
//   beats      a cable of the building. It is dark, until the pulse of the whole floor comes by (beat)
// What the first seven do is written in alive.js. There, and in the names of colors, they have the numbers from 0 to 9: 'mint@3.8' is shy.
const MOODS = ['alive', 'blinks', 'pulses', 'shy', 'breathes', 'burns', 'wakes', 'basks', 'lamp', 'beats']
export const mood = Object.fromEntries(MOODS.map((name, k) => [name, (glow = 1) => glow + 8 * k]))
export const moodOf = v => MOODS[Math.floor(v / 8 + .001)] ?? 'alive'
// #endregion

// #region beat
// The building has a heart, and nobody has ever found it. Every nine seconds a wave begins below the Stem and runs outwards through every cable of the floor, twelve meters in a second, in four arms that turn. So it also runs along a way that leads around the Stem.
// Where in its round is the pulse at this point? It has just come at 0, and it comes again at 1.
export const HEART = { every: 9, long: 108, arms: 4 }
export const beat = (x, z, t = instant.t) => { const v = t / HEART.every - Math.hypot(x, z) / HEART.long - HEART.arms * Math.atan2(z, x) / (2 * Math.PI); return v - Math.floor(v) }
// The same in the words of the card.
export const BEAT = `float beat_(vec2 p){return fract(time/${HEART.every.toFixed(1)}-length(p)/${HEART.long.toFixed(1)}-${HEART.arms.toFixed(1)}*atan(p.y,p.x)/6.28318);}
// How bright is a cable there? A short head, and a tail that gets thinner.
float pulse_(vec2 p){float b=beat_(p);return smoothstep(0.,.006,b)*exp(-b*34.);}`
// #endregion

// #region passing
// The great lamp hangs on a rail under the ceiling. Once in every shift it runs from the north wall to the south wall. from and to: the hours. sings: so many hours before, the rails begin to sing (40 seconds).
export const PASSING = { from: 10.5, to: 13.5, sings: 4 / 3 }, RAIL = { x: 27, below: 21 }
// Where is it, and how strong is its light? The answer has the same form as the course of a sun, [turn, height, power], for whoever stands in the middle. where: the lamp itself. near: 0 to 1, before it comes and after it has gone.
export function passing(hour, { deep = 470, high = 340 } = {}) {
  const h = ((hour % 24) + 24) % 24, { from, to, sings } = PASSING, u = (h - from) / (to - from), power = u <= 0 || u >= 1 ? 0 : soft(0, .06, u) * soft(1, .94, u), where = [RAIL.x, high - RAIL.below, deep * (2 * hold(u) - 1)], [x, y, z] = where
  const near = power > 0 ? 1 : h < from ? soft(from - sings, from, h) : soft(to + .5 * sings, to, h)
  return Object.assign(power > 0 ? [Math.atan2(x, -z) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI, power] : [0, 60, 0], { where, near })
}
// How far away, along the rail, things begin to close: all of them do nearer than the first number, and none beyond the second one. So a line of darkness runs over the land before the lamp, and behind it the lights come back.
export const CLOSES = { all: 205, none: 300 }
// #endregion

// #region darkness
// The shared state. The walk writes lamp, calm and noise, and the look writes flare, great and near. Before anybody has written anything, the lamp is off, and it is quiet.
//   lamp    on, at: where it is held, to: the way it points. reach: so far it shines, in meters. cone: the cosine of half its angle. power: 0 to 1, for a lamp that somebody lets flicker himself. dim: 0 to 1, how many moths sit on it. red: 0 to 1, a red glass before it: one sees in its light, but nobody feels it, so nobody closes
//   flare   0 to 1: how bright the great lamp is now. great: where it is. near: it comes, or has just gone
//   tone    { at: [x, y, z], t }: somebody has struck a tuning fork there. A ring of light runs outwards, twenty meters in a second, and whatever lives answers when it goes by
//   calm    0 to 1. 1: the visitor stands still and has no lamp. noise: 0 to 1
//   eyes    0 to 1: how far the eyes have got used to the dark. The great lamp blinds them within a second, and it takes ten seconds of darkness until they see everything again. A lamp in the hand blinds them half as much. The look writes it
export const CONE = .80, REACH = 26
export function darkness() {
  return {
    lamp: { on: false, at: [0, 1.4, 0], to: [0, 0, -1], reach: REACH, cone: CONE, dim: 0 }, flare: 0, near: 0, great: { at: [RAIL.x, 319, -470] }, calm: 1, noise: 0, eyes: 1, rings: [],
    // How much light of a lamp falls on this point? From .5 on, whatever lives there has closed. What stands in between is not looked at.
    lit(x, y, z) { return Math.max(this.flare, handLight(this.lamp, x, y, z)) },
    // How awake is whatever lives there? 1 in the dark, and nearly 0 near the great lamp. luck: a number from 0 to 1 that belongs to whoever asks, so that not all of them close at once.
    awake(x, z, luck = .5) { return this.flare <= 0 ? 1 : 1 - this.flare * soft(CLOSES.none, CLOSES.all, Math.abs(z - this.great.at[2]) + 70 * (luck - .5)) },
    // Something has touched the water here. A circle runs outwards from it. strength: 1 for a foot, .3 for a drop, 2 for something large.
    ring(x, z, strength = 1) { const { rings } = this; rings.push({ x, z, strength, t: instant.t }); if (rings.length > 8) rings.shift() },
  }
}
// How strongly a hand lamp shines on a point, from 0 to 1. The card works with the same numbers (gloom.js).
export function handLight({ on, at, to, reach = REACH, cone = CONE, dim = 0, red = 0 }, x, y, z) {
  if (!on || red > .5) return 0; const a = x - at[0], b = y - at[1], c = z - at[2], r = Math.hypot(a, b, c) || .01, l = Math.hypot(...to) || 1, along = (a * to[0] + b * to[1] + c * to[2]) / (r * l)
  return hold((1 - .7 * dim) * soft(cone, cone + .6 * (1 - cone), along) * hold(1 - r / reach) ** 1.4 * (1.5 / (1 + .035 * r * r) + .3) * 2.4)
}
// What is left of a glow at this point? The card works with the same rules (felt in gloom.js). It is asked for the few parts that light what is near them.
export function felt(dark, v, x, y, z, luck = .5) {
  const glow = v % 8, name = moodOf(v), shut = soft(.063, .63, handLight(dark.lamp, x, y, z)), day = 1 - dark.awake(x, z, luck)
  if (name === 'basks') return glow * (.08 + .92 * Math.max(day, shut))
  if (name === 'lamp') return glow
  if (name === 'beats') { const b = beat(x, z); return glow * (.05 + 1.1 * soft(0, .006, b) * Math.exp(-34 * b)) * (1 - .8 * day) }
  return glow * (1 - shut) * (1 - .85 * day) * (name === 'shy' ? .3 + .7 * dark.calm : 1)
}
// A quiet default for whoever asks before there is a world.
export const DARK = darkness()
// #endregion
