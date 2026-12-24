// How the world is printed in the glasses. The library's own prints are made for one sheet of paper. Here two eyes look at two sheets, and what
// belongs to the paper (grain, dots, dark corners) lies in another place of the world for each eye. So these versions keep to what belongs to the
// surfaces: strokes and rings that follow a form. Nothing may depend on x and y, the place on the paper: it would float in front of the world and follow the head.
// And black is not a color here. It is where the wearer sees through.
import { press, prints } from '../lib/reverie.js'

const clean = p => p.set({ grain: 0, corners: 0 }).look({ screen: 0 })
const TIED = { plain: 'strokes', stone: 'rings', bark: 'strokes', leaf: 'strokes', skin: 'strokes', cap: 'rings', land: 'strokes', metal: 'strokes', iron: 'strokes', opal: 'rings', agate: 'rings', mossy: 'strokes', veil: 'rings', film: 'white' }
const pen = (near, away) => ({ far }) => far.band(3, 26).mix(near, away)

export const LOOKS = {
  // The scene in color, with lines and with strokes in the shadows.
  ink: clean(prints.ink),
  // The scene in brush strokes. It takes about three times as long as ink.
  paint: clean(prints.paint),
  // White paper, strokes for shadows, one color. Very bright in the glasses.
  manga: press('Manga').tones(TIED)
    .paper('#fbf9f2', { tooth: 0, corners: 0 })
    .pen(pen(1.56, .81))
    .spot('flower')
    .plate('#000000', ({ dark, sky, solid, tone, edge, accent }) => solid.mix(tone(dark.clamp().power(1.35).times(.8)).times(accent.mix(1, .4)).times(sky.flip()).over(edge), edge.times(.85).flip())),
  // The same turned over: white ink on nothing. The sky and all shadows are the wearer's own room.
  night: press('Night manga').gap(5).tones(TIED)
    .paper('#000000', { tooth: 0, corners: 0 })
    .pen(pen(1.5, .8))
    .plate('#e9f0f4', ({ measured, tone, sky, edge }) => tone(measured.ramp(-.6, 3).times(.6)).times(sky.flip()).over(edge.times(.9)))
    .spot('flower'),
  // Colored lines that shine, near ones green and far ones pink, on nothing.
  neon: clean(prints.neon.paper(({ exposed, sky }) => exposed.gray().power(1.7).times(sky.flip()).mix('#000000', '#40308c'))),
  // Gold leaf on nothing, laid on in strokes.
  gold: press('Gold').gap(4.6).tones(TIED).tone('white', () => 1).tone('black', () => 0)
    .paper('#000000', { tooth: 0, corners: 0 })
    .pen(pen(1.2, .6))
    .plate(({ who }) => who.mix('#c08431', '#ffe6a8'), ({ measured, tone, sky, edge }) => tone(measured.ramp(-.4, 2.6).times(.8)).times(sky.flip()).over(edge.times(.85))),
  // Everything is black until somebody carves it.
  // The library's version has a sky with the grain of the wood, which would hang in front of the eyes and follow them. Here the sky is one color.
  woodcut: press('Woodcut').gap(6)
    .tones({ plain: 'strokes', leaf: 'strokes', skin: 'strokes', land: 'strokes', metal: 'strokes', iron: 'strokes', cap: 'rings', opal: 'rings' })
    .paper('#f4e7cd', { tooth: 0, corners: 0 })
    .pen(({ far }) => far.band(3, 26).mix(2, 1))
    .plate('#7fb0ad', ({ sky }) => sky.times(.7), { clear: true })
    .plate('#e2553a', ({ accent }) => accent)
    .plate('#1c1714', ({ dark, sky, edge, hatch }) => hatch(dark.clamp().times(.86).plus(.06)).times(sky.flip()).over(edge)),
  // Sheets of colored paper, one behind the other.
  papercut: clean(prints.papercut.paper(({ far, sky }) => {
    const back = far.per(4).root().ramp(.8, 3.8).terrace(.125, .92)
    return sky.mix(back.mix(back.mix('#1b1446', '#9c3f7c'), back.mix('#c4567c', '#ffdcae')), '#ffd8b0')          // the library lets the sky fade towards the upper edge of the paper. Here there is no such edge
  })),
}
