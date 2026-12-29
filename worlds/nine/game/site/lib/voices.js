// Ready-made sounds. Each of them is made of the sources in sound.js, and of a few numbers that say how large something is and what it is made of.
import { asks, fail, random, nearest } from './core.js'
import { sound, source } from './sound.js'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
// A slow curve between 0 and 1 that nobody can foresee: another number after every so many seconds, and a gentle way from one to the next. round: it comes back to its beginning.
export const drift = (address, every, round = 0) => { const rng = random('drift ' + address), many = round ? Math.max(2, Math.round(round / every)) : 64, v = Array.from({ length: many }, () => rng()), step = round ? round / many : every; return t => { const x = t / step, i = Math.floor(x), k = x - i; return mix(v[(i % many + many) % many], v[((i + 1) % many + many) % many], k * k * (3 - 2 * k)) } }

// ---------------------------------------------------------------- what is struck and plucked

// #region matters
// fast: how many meters a push covers in a second, if it runs through this. rings: how often a tone swings until a thousandth of it is left. hard: tones above so many hertz are hardly there when a mallet strikes it.
export const MATTER = {
  bronze: { fast: 3400, rings: 5700, hard: 3000 }, iron: { fast: 5000, rings: 2900, hard: 4200 }, glass: { fast: 5300, rings: 2000, hard: 6000 }, shell: { fast: 4500, rings: 660, hard: 5000 },
  stone: { fast: 4000, rings: 570, hard: 3400 }, bone: { fast: 3000, rings: 240, hard: 2600 }, ice: { fast: 3300, rings: 200, hard: 5000 }, wood: { fast: 3600, rings: 150, hard: 1700 },
}
// #endregion
// #region forms
// What a body can do by itself: its tones, each as [how high, how loud, how long] next to the first one. first and thick give the first tone: first * thick * fast / size.
// The numbers of the bar and the plate follow from how they bend (Rayleigh, 1877). Those of the bell were measured on bells that somebody has tuned.
export const FORMS = {
  bar: { first: 1.028, thick: .08, tones: [[1, 1, 1], [2.756, .7, .36], [5.404, .45, .19], [8.933, .3, .11], [13.34, .18, .07], [18.64, .1, .05]] },
  plate: { first: 1.023, thick: .03, tones: [[1, 1, 1], [1.004, .5, .95], [1.73, .8, .58], [2.328, .7, .43], [2.335, .4, .42], [3.91, .5, .26], [4.11, .45, .24], [6.3, .3, .16], [6.71, .26, .15], [7.34, .22, .14], [8.9, .15, .11], [10.6, .1, .09]] },
  bell: { first: .1294, thick: 1, tones: [[.5, .6, 1.25], [.5015, .3, 1.2], [1, 1, 1], [1.002, .55, .95], [1.19, .7, .75], [1.5, .25, .5], [2, .8, .55], [2.005, .4, .5], [2.51, .28, .3], [2.66, .22, .28], [3.01, .3, .22], [4.17, .22, .14], [5.43, .14, .09], [6.79, .09, .06], [8.2, .06, .04]] },
  bowl: { first: .0147, thick: 1, tones: [[1, 1, 1], [1.006, .7, .97], [2.71, .7, .5], [2.72, .5, .48], [5.0, .4, .26], [7.9, .22, .15], [11.2, .1, .09]] },
  block: { first: 1.4, thick: .3, tones: [[1, 1, 1], [1.26, .8, .8], [1.52, .7, .66], [1.93, .55, .5], [2.31, .5, .42], [2.86, .35, .34], [3.4, .3, .28], [4.2, .2, .22]] },
  skin: { first: .0202, thick: 1, tones: [[1, 1, 1], [1.594, .7, .55], [2.136, .5, .4], [2.296, .45, .36], [2.653, .3, .3], [2.918, .3, .26], [3.5, .2, .2]] },
}
// #endregion
const known = (what, name, table) => table[name] ?? fail('E404', `there is no ${what} called '${name}'`, `Did you mean '${nearest(String(name), Object.keys(table)) ?? Object.keys(table)[0]}'? There are ${Object.keys(table).join(', ')}.`)
// #region struck
// size is in meters: how long a bar is, or how wide a plate or a bell. hard says how hard the mallet is, from 0 to 1.
export const struck = asks('voices.struck', { size: 1, of: 'stone', form: 'bar', thick: null, hard: .5, lasts: null }, ({ size, of, form, thick, hard, lasts }) => {
  const m = known('matter', of, MATTER), f = known('form', form, FORMS)
  const tone = f.first * (thick ?? f.thick) * m.fast / size          // the main tone, in hertz. Twice the size makes half of it
  const long = lasts ?? m.rings / tone                                // so many seconds until a thousandth of it is left
  const high = m.hard * 4 ** (2 * hard - 1)                           // tones above this are hardly woken: a quarter of m.hard for the softest mallet, four times as much for the hardest
  return source('ring', { tone, tones: f.tones, lasts: long, hard: high }, clamp(1.3 * long, .12, 16)).far(clamp(60 * Math.sqrt(size), 15, 400))
})
// #endregion
export const bell = asks('voices.bell', { size: .6, of: 'bronze', hard: .5 }, how => struck({ ...how, form: 'bell' }).far(clamp(160 * how.size, 30, 600)))
export const bowl = asks('voices.bowl', { size: .3, of: 'bronze', hard: .4 }, how => struck({ ...how, form: 'bowl' }).far(50))
export const plate = asks('voices.plate', { size: .8, of: 'iron', hard: .5, thick: .03 }, how => struck({ ...how, form: 'plate' }).far(clamp(160 * how.size, 30, 500)))
export const drum = asks('voices.drum', { size: .8 }, ({ size }) => source('ring', { tone: 69 / size, tones: FORMS.skin.tones, lasts: .5 * Math.sqrt(size), hard: 900 }, .9 * Math.sqrt(size) + .1).with(source('hiss', {}, .03).only(300, 1800).loud(({ k }) => (1 - k) ** 3), .25).far(140))
// long: meters. fast: how many meters a bend runs along the string in a second. A string of steel does 400, and no more than 600. at: where it is plucked, as a share of its length.
export const string = asks('voices.string', { long: 1, fast: 400, at: .2, bright: .6, lasts: null }, ({ long, fast, at, bright, lasts }) => { const tone = fast / (2 * long), l = lasts ?? clamp(5 * Math.sqrt(110 / tone), .8, 9); return source('string', { tone, at, bright, lasts: l }, l * .9).far(clamp(90 * Math.sqrt(long), 40, 600)) })

// ---------------------------------------------------------------- air and water

// #region wind
// Wind is noise, and what we hear in it is where it goes. The open land takes away nearly everything but the deep part, edges and stems whistle, and leaves hiss.
// strong: from 0 to 1. where: 'open', 'reeds', 'leaves' or 'edge'. It goes round after a while, because its gusts do.
export const wind = asks('voices.wind', { strong: .5, where: 'open', lasts: 19 }, ({ strong, where, lasts }) => {
  const gust = drift('gust ' + where, 2.7, lasts), small = drift('small ' + where, 1.1, lasts), g = t => clamp((.72 * gust(t) + .28 * small(t)) * (.55 + .9 * strong)), noise = () => source('hiss', {}, lasts)
  const kinds = {
    open: () => noise().only(({ t }) => 60 + 60 * g(t), ({ t }) => 150 + 520 * g(t) ** 2).loud(({ t }) => .2 + g(t) ** 2).with(noise().only(500, ({ t }) => 700 + 1500 * g(t)).loud(({ t }) => g(t) ** 3), .3),
    reeds: () => noise().only(({ t }) => 900 + 700 * g(t), ({ t }) => 2600 + 2600 * g(t)).loud(({ t }) => .06 + g(t) ** 2),
    leaves: () => noise().only(1700, 7500).loud(({ t }) => .05 + g(t) ** 2).with(source('grains', { many: Math.round(260 * lasts), over: lasts, tone: [2400, 7800], dry: 4, early: 1 }, lasts).loud(({ t }) => .1 + g(t) ** 1.5), .7),
    edge: () => noise().only(({ t }) => 380 + 420 * g(t), ({ t }) => 400 + 440 * g(t)).only(({ t }) => 380 + 420 * g(t), ({ t }) => 400 + 440 * g(t)).loud(({ t }) => g(t) ** 3).with(noise().only(80, 420).loud(({ t }) => .2 + g(t) ** 2), .5),
  }
  return known('kind of wind', where, kinds)().forever().far(where === 'open' ? 60 : 30)
})
// #endregion
// #region water
// many: how many bubbles close in a second, and small and large are their radius in millimeters.
export const drops = asks('voices.drops', { many: 900, small: .45, large: 5, rise: .14, lasts: 11 }, ({ lasts, ...how }) => source('drops', how, lasts).forever().far(35))
export const brook = asks('voices.brook', { wide: 1, lasts: 13 }, ({ wide, lasts }) => { const run = drift('brook ' + wide, .8, lasts); return drops({ many: ({ t }) => 700 * wide * (.6 + .8 * run(t)), lasts }).with(drops({ many: 26 * wide, small: 4.5, large: 13, rise: .2, lasts }), .5).forever().far(28 * Math.sqrt(wide)) })
export const drip = asks('voices.drip', { every: 1.6, large: 5, lasts: 23 }, ({ every, large, lasts }) => source('drops', { many: 1 / every, small: large * .5, large, rise: .22, wild: .6 }, lasts).forever().far(25))
// Small waves at a shore. Each of them draws a breath, falls over, and runs out in bubbles.
export const shore = asks('voices.shore', { every: 4.2, lasts: 21 }, ({ every, lasts }) => { const n = Math.max(2, Math.round(lasts / every)), e = lasts / n, rng = random('shore'), late = Array.from({ length: n }, () => rng(-.2, .2)), big = Array.from({ length: n }, () => rng(.5, 1)), swell = t => { const i = Math.floor(t / e), k = t / e - i - late[i % n]; return big[i % n] * smooth(0, .42, k) * (1 - smooth(.44, .95, k)) }; return source('hiss', {}, lasts).only(({ t }) => 220 + 500 * swell(t), ({ t }) => 500 + 3600 * swell(t)).loud(({ t }) => .05 + swell(t) ** 1.6).with(drops({ many: ({ t }) => 40 + 500 * swell(t - .4), small: .6, large: 5, lasts }), .4).forever().far(45) })
export const rain = asks('voices.rain', { many: 700, lasts: 9 }, ({ many, lasts }) => source('grains', { many: many * lasts, over: lasts, tone: [1100, 7000], dry: 1.6, early: 1 }, lasts).with(source('hiss', {}, lasts).only(1200, 6000), .3).forever().far(20))
// #endregion
// #region fire
export const fire = asks('voices.fire', { lasts: 11 }, ({ lasts }) => { const f = drift('fire', .5, lasts), rng = random('fire'); const pops = Array.from({ length: Math.round(lasts * 5) }, () => [rng(lasts - .1), rng() ** 2]); let all = source('hiss', {}, lasts).only(50, 260).loud(({ t }) => .4 + .6 * f(t)); all = all.with(source('grains', { many: Math.round(60 * lasts), over: lasts, tone: [900, 6000], dry: 1.2, early: 1 }, lasts).loud(({ t }) => pops.some(([p]) => Math.abs(t - p) < .03) ? 1 : .12), .8); return all.forever().far(18) })
// #endregion

// ---------------------------------------------------------------- steps

// #region steps
// What a foot does to the ground. Gravel is a few dozen small stones, and each of them rings for a thousandth of a second. A heavier foot moves larger stones, and more of the ground.
// The ground gives way a little, and swings back. The heavier the foot, the deeper that is, but no loudspeaker can do much below 40 hertz.
const thump = (size, share, low = 78) => [source('ring', { tone: Math.max(40, low / Math.sqrt(size)), tones: [[1, 1, 1], [1.7, .45, .7], [2.6, .2, .5]], lasts: .16 * Math.sqrt(size), hard: 400 }, .22 * Math.sqrt(size)), share]
const swish = (low, high, seconds, power = 2) => source('hiss', {}, seconds).only(low, high).loud(({ k }) => smooth(0, .12, k) * (1 - k) ** power)
// First the heel, and then the ball of the foot.
const nothing = source('given', { data: new Float32Array(1) }), twice = (make, late) => make(1).with(nothing.followed(make(.8), late), .8)
const GROUND = {
  gravel: s => twice(q => source('grains', { many: 34, over: .07 * s ** .3, tone: [900 / s ** .5, 5400 / s ** .3], dry: 1.7, early: 1.6 }, .16 * s ** .3), .13 * s ** .5),
  sand: s => twice(q => swish(260 / s ** .3, 2300, .13 * s ** .4), .12 * s ** .5).with(source('grains', { many: 60, over: .2, tone: [2600, 8000], dry: 1, early: 1.4 }, .24), .25),
  moss: s => twice(q => swish(90 / s ** .3, 620, .16 * s ** .4, 1.6), .13 * s ** .5),
  grass: s => twice(q => swish(700, 4200, .16, 1.5), .12 * s ** .5).with(source('grains', { many: 24, over: .2, tone: [1800, 6000], dry: 2, early: 1.2 }, .24), .3),
  stone: s => struck({ size: .5 * s ** .5, form: 'block', of: 'stone', hard: .4, lasts: .07 }).with(swish(900, 3800, .05), .35),
  snow: s => source('grains', { many: 90, over: .2 * s ** .3, tone: [650 / s ** .4, 2500], dry: 2.2, early: 1 }, .3 * s ** .3),
  water: s => source('drops', { many: 260, small: .9, large: 7 * s ** .3, rise: .2 }, .4 * s ** .3).loud(({ k }) => (1 - k) ** 1.5).with(swish(500, 4200, .2, 1.4), .6),
  wood: s => struck({ size: 1.1 * s ** .5, form: 'bar', of: 'wood', hard: .3, lasts: .2 }),
  metal: s => struck({ size: 1.4 * s ** .4, form: 'plate', of: 'iron', hard: .35, lasts: .5 }),
  // What the floors of the building are made of: thin bars over nothing, which rattle a little where they lie, a plate of iron on concrete, concrete itself, and the dust of a hundred years.
  grating: s => struck({ size: .62 * s ** .4, form: 'bar', of: 'iron', thick: .05, hard: .34, lasts: .42 }).with(struck({ size: .9 * s ** .4, form: 'plate', of: 'iron', hard: .3, lasts: .30 }), .6).with(source('grains', { many: 9, over: .09, tone: [1800, 4600], dry: 9, early: 1.5 }, .2), .16),
  plate: s => struck({ size: 1.9 * s ** .4, form: 'plate', of: 'iron', hard: .22, lasts: .26 }).with(swish(700, 2600, .06), .22),
  concrete: s => struck({ size: .62 * s ** .5, form: 'block', of: 'stone', hard: .3, lasts: .05 }).with(swish(420, 2300, .09), .5).with(source('grains', { many: 7, over: .07, tone: [1800, 5200], dry: 1.6, early: 1.4 }, .12), .22),
  dust: s => twice(q => swish(150 / s ** .3, 1150, .15 * s ** .4, 1.5), .12 * s ** .5).with(source('grains', { many: 16, over: .16, tone: [2600, 7000], dry: 1, early: 1.3 }, .2), .1),
}
// on: what the foot comes down on. size: how large the walker is, where the traveler is 1.
export const step = asks('voices.step', { on: 'gravel', size: 1 }, ({ on, size }) => known('ground', on, GROUND)(size).with(...thump(size, on === 'water' ? .15 : ['metal', 'wood', 'grating', 'plate'].includes(on) ? .3 : .4 * size ** .12)).far(clamp(16 * size ** .85, 6, 300)).vary(.12))
// #endregion

// ---------------------------------------------------------------- throats

// #region throats
// long is the length of the throat in meters, from the folds to the mouth. A longer one has deeper tones, and its folds are larger, so they swing more slowly.
// pitch, open, wide and tense can be lambdas of { k, t }: k runs from 0 to 1 while the call lasts. wide also gets x, from 0 at the folds to 1 at the mouth, and says how wide the tube is there.
export const throat = asks('voices.throat', { long: .17, lasts: .6, pitch: null, open: ({ k }) => smooth(0, .12, k) * (1 - smooth(.7, 1, k)), wide: 1, breath: .06, tense: .5, rough: 0 }, ({ long, lasts, pitch, ...how }) =>
  source('throat', { long, pitch: pitch ?? 120 * (.17 / long) ** .75, ...how }, lasts).fade(.004, .03).far(clamp(150 * (long / .17) ** .9, 25, 3000)).vary(.05))
// #endregion
// #region calls
// A few things that an animal can say. Each takes the length of its throat, and everything else follows from that.
const low = long => 120 * (.17 / long) ** .75
// How far is it heard? Whoever talks to his neighbors is no louder than he has to be, and whoever warns them is.
const talk = long => clamp(40 * (long / .17) ** .9, 8, 600)
export const call = asks('voices.call', { long: .3, says: 'ask' }, ({ long, says }) => {
  const f = low(long), s = (long / .3) ** .4, wah = ({ x, k }) => .5 + .9 * Math.sin(Math.PI * clamp(k * 1.1)) * smooth(.45, 1, x)
  const words = {
    ask: () => throat({ long, lasts: .5 * s, pitch: ({ k }) => f * (1.4 + 1.1 * smooth(.25, 1, k) + .05 * Math.sin(k * 40)), wide: wah, tense: .5 }).far(talk(long)),                    // it goes up at the end
    answer: () => throat({ long, lasts: .7 * s, pitch: ({ k }) => f * (2.1 - .9 * smooth(0, .8, k)), wide: wah, tense: .4 }).far(talk(long)),                                          // it comes down again
    warn: () => throat({ long, lasts: .16 * s, pitch: ({ k }) => f * (2.8 - 1.2 * k), wide: ({ x }) => .6 + .8 * x, tense: .9, rough: .5 }).again(3, .24 * s).far(2.4 * talk(long)),             // short, hard, and three times
    moan: () => throat({ long, lasts: 3.2 * s, pitch: ({ k }) => f * (1 + .55 * smooth(0, .22, k) - .45 * smooth(.4, 1, k) + .02 * Math.sin(k * 90)), open: ({ k }) => smooth(0, .14, k) * (1 - smooth(.7, 1, k)), wide: ({ x, k }) => .45 + .8 * smooth(.3, 1, x) * Math.sin(Math.PI * k), tense: .35, rough: ({ k }) => .5 * smooth(.45, .7, k) }).far(clamp(24 * (long / .3), 20, 320)),
    chatter: () => throat({ long, lasts: .07 * s, pitch: ({ k }) => f * (2.2 + .8 * Math.sin(Math.PI * k)), wide: ({ x }) => .5 + x, tense: .7 }).again(6, .11 * s, { vary: .3 }).far(.8 * talk(long)),
    purr: () => throat({ long, lasts: 1.6 * s, pitch: 24, open: ({ k }) => Math.sin(Math.PI * k), wide: .9, tense: .6, breath: .3, rough: .3 }).far(8),
    sigh: () => throat({ long, lasts: 1.4 * s, pitch: ({ k }) => f * (1.2 - .4 * k), open: ({ k }) => Math.sin(Math.PI * k ** .7), wide: wah, tense: .1, breath: .8 }).far(20),
  }
  return known('word', says, words)()
})
// #endregion

// ---------------------------------------------------------------- small life and old machines

const pulse = (p, sharp) => Math.max(0, Math.sin(2 * Math.PI * p)) ** sharp
// A row of short high tones, as from two edges that are drawn over each other.
export const cricket = asks('voices.cricket', { tone: 4300, beats: 3, every: .62, lasts: 7 }, ({ tone, beats, every, lasts }) => { const n = Math.round(lasts / every), e = lasts / n, w = Math.min(.036, .8 * every / beats); return sound(({ t }) => { const u = t % e, i = Math.floor(u / w), k = u / w - i; return i < beats && k < .62 ? Math.sin(2 * Math.PI * tone * (t + .0004 * k * w)) * Math.sin(Math.PI * k / .62) ** 2 : 0 }).long(lasts).forever().far(22) })
// The air that wings push away, beat after beat.
export const wings = asks('voices.wings', { beats: 8, size: .4 }, ({ beats, size }) => { const n = Math.round(4 * beats) / beats; return source('hiss', {}, n + .01).only(({ t }) => 260 / size ** .5 * (.6 + pulse(beats * t, 1)), ({ t }) => 900 / size ** .5 * (.7 + pulse(beats * t, 1))).loud(({ t }) => .04 + pulse(beats * t, 2)).forever().far(14 * size ** .5) })
export const chirp = asks('voices.chirp', { tone: 2800, falls: .2, lasts: .09 }, ({ tone, falls, lasts }) => sound(({ t, k }) => Math.sin(2 * Math.PI * tone * t * (1 - falls * k / 2) + .6 * Math.sin(4 * Math.PI * tone * t)) * Math.sin(Math.PI * k) ** 1.4).long(lasts).far(45).vary(.2))
// Light that one can hear: two or three soft tones close to each other, so that they swell and sink.
export const glow = asks('voices.glow', { tone: 330, lasts: 9 }, ({ tone, lasts }) => { const r = v => Math.round(v * lasts) / lasts, a = r(tone), b = r(tone * 1.0035), c = r(tone * 2.001); return sound(({ t }) => Math.sin(2 * Math.PI * a * t) + .7 * Math.sin(2 * Math.PI * b * t) + .18 * Math.sin(2 * Math.PI * c * t)).long(lasts).forever(0).far(12) })
// An old machine: a deep hum with a beat, and something in it that turns.
export const engine = asks('voices.engine', { tone: 49, turns: 1.4, lasts: 10 }, ({ tone, turns, lasts }) => { const r = v => Math.round(v * lasts) / lasts, f = r(tone), g = r(tone * 1.01), n = r(turns); return sound(({ t }) => { const s = Math.sin(2 * Math.PI * f * t), q = Math.sin(2 * Math.PI * g * t); return .7 * s + .5 * q + .35 * Math.tanh(4 * s) * (.6 + .4 * Math.sin(2 * Math.PI * n * t)) }).long(lasts).only(30, 900).with(source('hiss', {}, lasts).only(700, 2400).loud(({ t }) => pulse(n * t, 6)), .25).forever(.05).far(40) })
// A string in the wind. Behind it the air turns to the left and to the right, faster in a gust, and whenever that is as quick as one of the tones of the string, it sings along.
// gust: how strongly the wind blows, from 0 to 1, as a lambda of { t, k }. Then this is one gust, and the string falls silent after it. Without it, the wind never stops, and each seed has its own.
export const airs = asks('voices.airs', { tone: 110, seed: 1, gust: null, lasts: null }, ({ tone, seed, gust, lasts }) => {
  const long = lasts ?? (gust ? 6 : 26), own = drift('airs ' + seed, 3.4, long), g = gust ?? (({ t }) => own(t)), tones = Array.from({ length: 9 }, (_, i) => Math.round(tone * (i + 1) * long) / long), all = source('airs', { tones, blows: q => tone * (.8 + 8.2 * clamp(g(q)) ** 1.3) }, long)
  return (gust ? all.fade(.02, .2) : all.forever(0)).far(60)
})
