// What one hears of the large machines. Each of these stands nowhere and has no surface: it is put where the machine is, and the sound comes from there.
//   heard(name, every, second, voice)     once in every so many seconds, at this second
import { part, aloft } from './core.js'
import { airs, drum, engine, struck } from './voices.js'
import { FAN, MIX, PRINT } from './colossi.js'

export const heard = (name, every, second, voice) => part(name).act(({ self, t, send }) => { const k = Math.floor((t - second) / every); if (self.round !== undefined && k !== self.round) send('sounds'); self.round = k }).voice('sounds', voice)
// The mixer: rollers that carry thirty tons, and once in a turn the lump in it falls.
export const mixing = () => part('mixing').voice(engine({ tone: 37, turns: .4 }).far(46)).emit(heard('lump', MIX.turn, MIX.falls * MIX.turn + .45, drum({ size: 1.9 }).loud(.7).with(struck({ size: 3.4, of: 'stone', form: 'block', hard: .22, lasts: .7 }), .1).far(170)), aloft([[0, 7, 0]]))
// The printer: a motor, and every six seconds one block that is set down.
export const printing = () => part('printing').voice(engine({ tone: 61, turns: .9 }).far(32)).emit(heard('set down', PRINT.beat, .66 * PRINT.beat, struck({ size: 1.1, of: 'stone', form: 'block', hard: .3, lasts: .3 }).loud(.5).far(90)), aloft([[0, 6, 0]]))
// The magnet: fifty beats in a second, as in every transformer, and the same once more, an octave higher.
export const humming = () => part('humming').voice(engine({ tone: 50, turns: .2 }).with(engine({ tone: 100, turns: .5 }).loud(.4), 0).far(70))
// The fan: air that is pushed through a gorge, and a creak whenever a blade passes the lowest point.
export const blowing = () => part('blowing').voice(airs({ tone: 48, seed: 4 }).far(46)).emit(heard('blade', FAN.turn / 6, 0, struck({ size: 4.2, of: 'iron', form: 'bar', hard: .12, lasts: 1.9 }).loud(.22).far(90)), aloft([[0, 3, 0]]))
export const sounding = { tank: mixing, crane: printing, hoop: humming, falls: blowing }
