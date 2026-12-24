// Chapter 16: a needle whose shadow tells the hour. Nobody knows who set it up. It is as tall as the option says, up to the lower edge of its eye.
import { part, asks, over, ring, points, climb, variety } from './core.js'
import { turned, stone, tube, orb } from './shapes.js'
import { hoop } from './forms.js'
import { rail } from './rail.js'
import { sweep } from './sweep.js'
import * as kit from './kit.js'

// #region needle
export const needle = asks('kit.needle', { height: 11 }, ({ height: H }) => {
  const metal = p => p.marks('metal').tint('foam').shade('range').fade('petal').wear(.5), dark = p => p.marks('iron').tint('red').shade('wine').fade('flower')
  // The blade is broad from the front and thin from the side. It becomes narrower towards the eye.
  const blade = metal(part('blade')).shape(sweep(rail([[0, -.4, 0], [.05, H * .35, 0], [-.03, H * .7, 0], [0, H, 0]])).radius(u => [1.35 * (1 - .82 * u) + .13 * Math.exp(-(((u - .52) / .02) ** 2)), .6 * (1 - .68 * u)]).rough(.03, 1.6))
  const foot = part('foot').shape(turned([[2.5, -.1], [2.5, .22], [2.3, .3], [1.9, .3], [1.85, .62], [1.3, .72], [1.2, .95], [0, 1]]).sides(48)).marks('stone').tint('stone').shade('slate')
  const eye = dark(part('eye')).shape(hoop({ radius: 1.15, thick: .19 }))
  const rib = dark(part('rib')).shape(tube([[0, 0, .42], [0, 1.6, .36], [0, 3.6, .24]], u => .07 - .03 * u).sides(7))
  const hatch = part('hatch').shape(turned([[0, .06], [.3, .05], [.34, 0], [.26, 0], [.24, .03], [0, .03]]).sides(28)).tint('flower').fade('light').shade('wine')
  return part('needle')
    .emit(foot).emit(blade).emit(eye.lift(H + 1.05))
    .emit(dark(part('collar')).shape(hoop({ radius: .52, thick: .13 })).tilt(90).lift(H * .60)).emit(dark(part('collar')).shape(hoop({ radius: .34, thick: .1 })).tilt(90).lift(H * .84))
    .emit(rib.lift(1.4), points([[0, 0, 0], [0, 0, 180]]))
    .emit(dark(part('rung')).shape(tube([[-.24, 0, 0], [.24, 0, 0]], .025).sides(5)), climb(20, { from: 0, to: 1, turn: 0 }), r => r.lift(({ i }) => 1.2 + i * (H * .56 - 1.2) / 20).push(({ i }) => .60 - .013 * i))
    .emit(hatch.tilt(90).lift(H * .60 + .55).push(.3))
    .emit(kit.moss({ size: .8 }), over('foot', 26, { face: 'up' })).emit(kit.moss({ size: .5 }), over('blade', 16, { face: 'any', below: 3.4 }))
    .emit(kit.curtain({ length: [.5, 1.5], width: .8 }), over('eye', 5, { face: 'down', above: H + 1.6 }))
})
// #endregion
