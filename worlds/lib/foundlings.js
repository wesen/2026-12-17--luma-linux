// Foundlings: bodies that nobody has seen before. The sea leaves them on the beach, each with other arms, and none of them
// knows how to walk. All of them come from one grammar. Its parts are ordinary parts of the kit: a hood, a shank and a fin.
import { part, asks, random, live, fail, ring } from './core.js'
import { turned, tube, orb } from './shapes.js'
import { sheet, pair } from './forms.js'
import { rules } from './grow.js'
import { eye } from './wilds.js'
import { bulb } from './organs.js'

// Pieces that are nearly alike share one surface: their values are rounded to steps.
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
const near = (v, ratio = 1.12) => ratio ** Math.round(Math.log(Math.max(1e-3, v)) / Math.log(ratio))
const broad = (piece, usual) => piece ? near(piece.width / piece.length) : usual

// #region hood
// A shell to live under: as high as its piece is long, and as wide as its piece. ribs run from its top to its rim.
// Each form is a list of radii and heights, both as shares.
const FORMS = {
  bell: [[0, .1], [.45, .03], [.84, -.03], [1, .05], [1.03, .15], [.97, .34], [.8, .6], [.52, .84], [.2, .97], [0, 1]],
  dish: [[0, .34], [.5, .2], [.92, -.03], [1.1, -.12], [1.16, -.05], [.98, .2], [.66, .52], [.34, .8], [.11, .97], [0, 1]],
  flask: [[0, .08], [.5, .02], [.9, .07], [1.04, .22], [.95, .42], [.64, .6], [.36, .73], [.27, .86], [.37, .98], [.35, 1.01], [.2, .93], [0, .88]],
  urn: [[0, .06], [.4, .02], [.74, .06], [.95, .24], [1.03, .48], [.93, .72], [.64, .89], [.3, .97], [0, 1]],
}
export const hood = asks('kit.hood', { ribs: 11, wide: 1.6, form: 'bell' }, ({ ribs, wide, form }) => {
  if (!FORMS[form]) fail('E237', `kit.hood() has no form '${form}'`, `Use ${Object.keys(FORMS).join(', ')}.`)
  return part('hood')
    .shape(({ piece }) => { const w = broad(piece, wide), r = w / 2; return once(['hood', form, w.toFixed(3), ribs].join(), () => turned(FORMS[form].map(([a, b]) => [a * r, b])).ridges(ribs, form === 'urn' ? .13 : .06).sides(ribs * 5).steps(24)) })
    .marks('agate').grain(.7).tint('petal').fade('foam').shade('wine').tone('rings')
})
// #endregion

// #region shank
// One piece of an arm. It is as wide and as bent as its piece. With knobs it is thin where it begins, and has a knob where the
// next one begins. Without them it is as smooth as the arm of a squid.
export const shank = asks('kit.shank', { wide: .2, knobs: true }, ({ wide, knobs }) => part('shank')
  .shape(({ piece }) => {
    const w = broad(piece, wide), b = Math.round((piece?.bend ?? 0) / 3) * 3, a = b * Math.PI / 180
    const line = Math.abs(a) < .01 ? u => [0, u, 0] : u => [0, Math.sin(a * u) / a, (1 - Math.cos(a * u)) / a]
    const thick = knobs ? u => .62 + .16 * u + .34 * Math.exp(-170 * (u - .95) ** 2) + .22 * Math.exp(-120 * (u - .03) ** 2) : u => 1 - .14 * u
    return once(['shank', knobs, w.toFixed(3), b].join(), () => tube([-.02, .25, .5, .75, 1].map(line), u => w / 2 * thick(u)).sides(9).steps(20))
  })
  .turn(({ piece }) => piece?.aim ?? 0).marks('skin').tint('wine').fade('petal').shade('ink').tone('strokes'))
// #endregion

// #region fin
// A fan of thin skin between rays. It is broad on one side and nearly nothing on the other, and the sun shines through it.
export const fin = asks('kit.fin', { rays: 7, spread: 120, wide: .8 }, ({ rays, spread, wide }) => part('fin')
  .shape(({ piece }) => {
    const w = broad(piece, wide), open = spread * Math.PI / 360
    return once(['fin', w.toFixed(3), rays, spread].join(), () => sheet((u, v) => {
      const a = (2 * v - 1) * open, long = (1 - .13 * Math.abs(Math.sin(rays * Math.PI * v)) ** .7) * (1 - .16 * (2 * v - 1) ** 2)
      return [w * Math.sin(a) / (2 * Math.sin(Math.min(open, Math.PI / 2))) * u * long, Math.cos(a * .82) * u * long, .035 * Math.cos(rays * 2 * Math.PI * v) * u + .1 * u * u]
    }, { rows: 9, columns: rays * 6 }))
  })
  .marks('veil').grain(1.1).tint('flower').fade('light').shade('red').tone('white'))
// #endregion

// #region foundling
// One grammar for all of them. The seed decides about everything: the shell, how many arms, how long, how thick, how bent, whether
// one of them is short, whether there is a tail, and what stands on the back. Nobody has chosen any of these bodies.
// tall stretches the shell. None of them has a head. The eyes slide around the shell to the side that goes ahead (self.front),
// and they are closed as long as it is asleep. At the start they sit between two arms.
const COATS = [['petal', 'foam', 'wine'], ['flower', 'light', 'wine'], ['mint', 'foam', 'deep'], ['straw', 'foam', 'stain'], ['wine', 'flower', 'ink'], ['foam', 'petal', 'slate'], ['stone', 'mint', 'slate'], ['water', 'foam', 'deep']]
const SKINS = [['flower', 'light', 'red'], ['petal', 'light', 'wine'], ['mint', 'light', 'water'], ['straw', 'light', 'flower'], ['foam', 'light', 'petal']]
const TALL = { bell: [.6, 1.1], dish: [.34, .5], flask: [1.15, 1.6], urn: [.7, 1.05] }, EYES = { bell: [.34, .97], dish: [.16, .95], flask: [.3, 1.02], urn: [.5, 1.03] }
const foot = part('foot').lift(1), back = part('back').lift(.97)          // the end of an arm, for kit.tracks('foot'), and the top of a shell, for sitOn('back')
const moving = who => { while (who && !who.self) who = who.up; return who?.self }
export const foundling = asks('kit.foundling', { seed: 1, size: 1, tall: 1, eyes: true }, ({ seed, size, tall, eyes }) => {
  const rng = random(`foundling ${seed}`), arms = rng.pick([3, 3, 4, 4, 5, 5, 6, 7]), joints = rng.int(2, 4), form = rng.pick(['bell', 'bell', 'dish', 'dish', 'flask', 'urn']), wide = rng(.5, .85) * (form === 'dish' ? 1.35 : 1), high = wide * rng(...TALL[form])
  const long = rng(.36, .64) * (joints < 3 ? 1.3 : 1), thick = rng(.09, .18), tilt = rng(55, 100), bend = (rng(150, 178) - tilt) / joints, odd = rng.chance(.4) ? rng.int(0, arms - 1) : -1, other = rng.pick([.6, .6, 1.4]), knobs = rng.chance(.55), toe = rng.pick(['Fin', 'Fin', 'Fin', 'Toe', 'Toe'])
  const open = rng(.28, .6), crest = rng.pick([0, 0, 1, 3, 5]), lamps = rng.chance(.4) ? rng.int(1, 3) : 0, tail = rng.chance(.3) ? rng.int(3, 5) : 0
  const coat = rng.pick(COATS), skin = rng.pick(SKINS), arm = rng.pick(['wine', 'slate', 'stain', 'under', 'bark'])
  const shell = hood({ ribs: rng.int(7, 13), form }).tint(coat[0]).fade(coat[1]).shade(coat[2]), [up, out] = EYES[form], r = wide / high / tall / 2, big = Math.min(.13, .2 * wide) / high / tall
  const look = part('look').turn(live(({ up }) => moving(up)?.front ?? 180 / arms)).size(live(({ up }) => moving(up)?.asleep ? .02 : 1)).emit(eye({ size: big }), pair([.34 * r, up / tall, .93 * out * r], 20))
  return rules('Body', {
    Body: it => it.grow(high * tall, wide)
      .make('Arm', arms, { at: .42 / tall, tilt, size: ({ i }) => i === odd ? other : 1 })
      .make('Tail', tail ? 1 : 0, { at: .3 / tall, turn: 180, tilt: 100 })
      .make('Crest', crest, { at: .92, tilt: crest > 1 ? 34 : 0 })
      .make('Stalk', lamps, { at: .9, turn: 137.5, tilt: 24, size: ({ i }) => 1 - .2 * i }),
    Arm: it => it.grow(long, thick).bend(bend).make(it.level < joints ? 'Arm' : toe, 1, { size: .86 }),
    Tail: it => it.grow(.34, thick).bend(4).make(it.level < tail ? 'Tail' : 'Fin', 1, { size: .84 }),
    Fin: it => it.grow(open * 1.2, open).flat(.08).bend(8),
    Toe: it => it.grow(.2, .12),
    Crest: it => it.grow(.5, .5).flat(.05).bend(14),
    Stalk: it => it.grow(.7, .035).bend(20).make('Lamp'),
    Lamp: it => it.grow(.16),
  }).as('foundling').seed(seed).size(size).state({ front: 180 / arms }).dress({
    Body: eyes ? shell.emit(look).emit(back) : shell.emit(back),
    Arm: shank({ knobs }).tint(arm).fade(skin[0]), Tail: shank({ knobs }).tint(arm).fade(skin[0]),
    Fin: fin({ rays: rng.int(5, 9) }).tint(skin[0]).fade(skin[1]).shade(skin[2]).emit(foot), Toe: bulb({ glow: 0 }).tint(skin[0]).fade(skin[1]).shade(skin[2]).emit(foot),
    Crest: fin({ rays: 9, spread: 150 }).tint(skin[0]).fade(skin[1]).shade(skin[2]), Stalk: shank().tint(arm), Lamp: bulb(),
  })
})
// #endregion

// #region rings
// A place for tests: a ring of white stones for every meter, so that everybody can see how far somebody has come.
export const rings = asks('kit.rings', { to: 8, every: 1 }, ({ to, every }) => {
  let court = part('rings')
  for (let far = every; far <= to; far += every) court = court.emit(part('mark').shape(orb({ size: .13, squash: .5, bumps: .2, detail: 1, seed: 3 })).tint('foam').shade('slate').tone('white'), ring(Math.round(9 * far), { radius: far }))
  return court
})
// #endregion
