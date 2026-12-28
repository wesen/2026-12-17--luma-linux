// What the ready-made things of this book sound like, if a program does not say it. A part of your own is silent until it has a .voice().
// always: it never stops. every: now and then, after so many seconds. tread: when a foot comes down. A word: when a copy sends this signal.
import * as voices from './voices.js'
const { step, call, wings, chirp, glow, engine, fire, drip, wind, bell, struck } = voices
const walks = size => ({ tread: ({ on }) => step({ on, size }) }), now = (sound, every) => ({ 'now and then': { sound, every } }), all = (...list) => Object.assign({}, ...list), hum = sound => ({ always: sound })
// What one hears of a place, if its program does not say it: a little wind, and small waves where there is water. In a studio, a single thing stands on white paper, and nobody hears anything.
export const usualPlace = s => s.far === false ? [] : [wind({ strong: .3 }).far(24), ...s.water === null || s.water === undefined ? [] : [voices.shore({ every: 5 }).far(12)]]
// #region usual
export const USUAL = {
  // Whoever walks is heard by its steps, and by what it says from time to time.
  traveler: () => walks(1), neighbor: () => walks(.9), fanneck: () => all(walks(.8), now(call({ long: .3, says: 'ask' }), 17), { alarm: call({ long: .3, says: 'warn' }) }), coneback: () => all(walks(3), now(call({ long: .9, says: 'moan' }), 26)), gleaner: () => all(walks(.4), now(call({ long: .09, says: 'chatter' }), 11)),
  wick: () => all(walks(.4), { flash: chirp({ tone: 1900, falls: .3, lasts: .16 }) }), porter: () => all(walks(2.4), now(call({ long: .8, says: 'sigh' }), 21)), tidewalker: () => all(walks(1.6), now(call({ long: .5, says: 'answer' }), 23)), ponderling: () => all(walks(1.4), now(call({ long: .45, says: 'purr' }), 13)),
  raincarrier: () => all(walks(6), now(call({ long: 1.6, says: 'moan' }), 34)), gourdmother: () => all(walks(9), now(call({ long: 2.2, says: 'sigh' }), 31)), drowser: () => now(call({ long: 2.8, says: 'purr' }), 9), napper: () => now(call({ long: .45, says: 'sigh' }), 6), coiler: () => now(call({ long: 1.3, says: 'moan' }), 28),
  lodger: () => walks(.35), picker: () => now(call({ long: .06, says: 'chatter' }), 8), snuffer: () => all(walks(1.4), now(call({ long: .4, says: 'moan' }), 19)), creeper: () => now(call({ long: .7, says: 'purr' }), 12), delver: () => now(call({ long: .12, says: 'ask' }), 13), stranger: () => all(walks(2), now(call({ long: .7, says: 'moan' }), 22)),
  // Whoever flies is heard by its wings.
  dart: () => all(hum(wings({ beats: 11, size: .3 })), now(chirp({ tone: 2900 }), 5)), glider: () => all(hum(wings({ beats: 2.5, size: 1.4 }).far(16)), now(call({ long: .2, says: 'answer' }), 15)), midges: () => hum(wings({ beats: 40, size: .12 }).far(6)), moth: () => hum(wings({ beats: 14, size: .3 }).far(6)), medusa: () => now(voices.bowl({ size: .24, of: 'glass' }).far(24), 9), whirl: () => hum(wings({ beats: 6, size: .5 }).far(8)),
  // Lamps and old machines.
  lantern: () => hum(glow({ tone: 392 }).far(5)), oldlamp: () => hum(engine({ tone: 100, turns: .5 }).far(6)), relic: () => hum(engine({ tone: 42, turns: .6 })), beacon: () => all(hum(engine({ tone: 60, turns: .8 }).far(18)), { flash: struck({ size: .4, of: 'iron', form: 'plate' }) }), ferry: () => all(hum(engine({ tone: 37, turns: 1.1 })), { tread: ({ on }) => step({ on: on === 'water' ? on : 'metal', size: 8 }) }), vigil: () => hum(engine({ tone: 55, turns: .4 }).far(22)),
  mast: () => hum(wind({ where: 'edge' }).far(26)), pipes: () => hum(drip({ every: 2.3 }).far(14)), cart: () => hum(engine({ tone: 82, turns: 2.2 }).far(20)), warmer: () => hum(engine({ tone: 65, turns: .9 }).far(24)),
  camp: () => hum(fire()), reed: () => hum(wind({ where: 'reeds', strong: .4 }).far(4.5)), canopy: () => hum(wind({ where: 'leaves', strong: .5 }).far(18)), elder: () => hum(wind({ where: 'leaves', strong: .6 }).far(30)), chimes: () => now(bell({ size: .16, of: 'glass' }).far(35), 4),
  oldbell: () => ({ hit: ({ self }) => bell({ size: self?.wide ?? .6, of: self?.of ?? 'bronze' }) }),
}
// #endregion
