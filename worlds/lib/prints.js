// The ready-made prints. Each of them is a press, written with the words of chapter 17, and each can be the beginning of another one:
// prints.manga.tones({ leaf: 'black' }). The menu at the top of the page shows them all, with their text.
import { press } from './press.js'
import { blend } from './palettes.js'

// #region ink
// Ink: the scene in color. The pen draws lines into it, and strokes into
// the shadows, both in a darker shade of the color that is there.
const inked = press('Ink').slider('Lines', 0.5)
  .paper(({ color }) => color,
    { screen: 0.085, tooth: 0.05, rich: 1.1, corners: 0.26 })
  .pen(({ far, amount }) => far.band(3, 26).mix(1.25, 0.65)
    .times(amount.mix(-1, 1).doubled()),
    { strength: ({ amount }) => amount.times(4).under(1) })
  .hatch(({ amount }) => amount.times(2))
// #endregion
// #region paint
// Paint: the scene in brush strokes, with faint lines.
const painted = press('Paint').slider('Brush', 0.5)
  .paper(({ brush, amount }) =>
    brush({ size: amount.mix(-1.5, 1.5).doubled().times(5.3) }),
    { tooth: 0, rich: 1.18, corners: 0.26 })
  .pen(({ far }) => far.band(3, 26).mix(1.25, 0.65), { strength: 0.3 })
// #endregion
// #region manga
// Manga: white paper, one strong color for what stands out, and black for
// everything else. On solid black, lines turn white.
const manga = press('Manga').slider('Dots', 0.5)
  .paper(blend('#fbf9f2', 'haze', 0.1))
  .pen(({ far }) => far.band(3, 26).mix(1.56, 0.81), { strength: 1 })
  .spot('flower')
  .plate('#121117', ({ dark, solid, tone, edge, accent }) => {
    const share = dark.clamp().power(1.35).times(0.8)
    const shade = tone(share, { steps: 6 }).times(accent.mix(1, 0.4))
    return solid.mix(shade.over(edge), edge.times(0.85).flip())
  })
// #endregion
// #region woodcut
// Woodcut: everything is black until somebody carves it.
const woodcut = press('Woodcut').gap(6)
  .tones({
    plain: 'strokes', leaf: 'strokes', skin: 'strokes', land: 'strokes',
    metal: 'strokes', iron: 'strokes', cap: 'rings', opal: 'rings',
  })
  .paper('#f4e7cd', { tooth: 0.06, corners: 0.16 })
  .pen(({ far }) => far.band(3, 26).mix(2, 1))
  // A green sky, with the grain of the wood.
  .plate('#7fb0ad', ({ sky, x, y, noise }) =>
    sky.times(y.band(230, 640))
      .times(noise(x.per(260), y.per(3)).mix(0.7, 1)), { clear: true })
  .plate('#e2553a', ({ accent }) => accent)
  .plate('#1c1714', ({ dark, sky, edge, hatch }) =>
    hatch(dark.clamp().times(0.86).plus(0.06)).times(sky.flip()).over(edge))
// #endregion
// #region blueprint
// Blueprint: white lines on blue, and nothing else.
const blueprint = press('Blueprint')
  .paper('#1c4a8c', { tooth: 0.05, corners: 0.2 })
  .pen(({ far }) => far.band(3, 26).mix(1.7, 0.8))
  // A grid, with a line every 50 units.
  .plate('#cfe3ff', ({ x, y }) => x.per(50).rest().below(0.024)
    .over(y.per(50).rest().below(0.024)).times(0.28))
  // Shadows, hatched like a cut through a machine.
  .plate('#cfe3ff', ({ shadow, lines, far }) =>
    lines(shadow.band(0.45, 1).times(0.32), { size: 5.5, angle: 45 })
      .times(far.band(60, 20)).times(0.8))
  .plate('#eef6ff', ({ edge, crease }) => edge.over(crease.times(0.7)))
// #endregion
// #region riso
// Two plates: pink ink takes green light away, and blue ink takes red.
const riso = press('Two plates')
  .paper('#f8f3e8', { tooth: 0.07, corners: 0 })
  .plate('#ff4d78', ({ exposed, dots }) =>
    dots(exposed.green().flip().ramp(0.2, 1), { size: 5.5, angle: 15 }),
    { clear: true })
  .plate('#1767a4', ({ exposed, dots, edge }) =>
    dots(exposed.red().flip().ramp(0.3, 1.05), { size: 5.5, angle: 75 })
      .over(edge), { clear: true, shift: [2.4, -1.6] })
// #endregion
// #region gold
// Gold on black: only what is light gets ink, and the dark is left out.
const gold = press('Gold').gap(4.6)
  .tones({ leaf: 'strokes', skin: 'strokes', land: 'strokes', veil: 'rings' })
  // On black paper, white is full of gold.
  .tone('white', () => 1).tone('black', () => 0)
  .paper('#0f0c14', { tooth: 0.05, corners: 0.25 })
  .pen(({ far }) => far.band(3, 26).mix(1.2, 0.6))
  .plate(({ noise, x, y }) =>
    noise(x.per(70), y.per(14)).mix('#c08431', '#ffe6a8'),
    ({ measured, tone, edge }) =>
      tone(measured.ramp(-0.4, 2.6).times(0.8), { size: 4 })
        .over(edge.times(0.85)))
// #endregion

// ---------------------------------------------------------------- lines and strokes

// #region etching
// Etching: thin lines in brown ink. What is dark is made of crossed strokes.
const etching = press('Etching').slider('Shadows', 0.5).gap(3.7)
  .tones({
    plain: 'cross', stone: 'cross', bark: 'cross', leaf: 'cross',
    skin: 'cross', cap: 'cross', land: 'cross', metal: 'cross',
    iron: 'cross', mossy: 'cross', opal: 'cross', agate: 'cross',
  })
  .paper('#f4ebd8', { tooth: 0.05, corners: 0.12 })
  .pen(({ far }) => far.band(3, 26).mix(1, 0.6))
  // A thin film of ink always stays on the metal plate.
  .plate('#9c8464', ({ noise, x, y }) =>
    noise(x.per(170), y.per(120)).mix(0.04, 0.2), { clear: true })
  .plate('#2b1c15', ({ dark, hatch, edge, amount }) =>
    hatch(dark.clamp().times(amount.mix(0.45, 1.1))).over(edge))
// #endregion
// #region pencil
// Pencil: first a soft gray with the side of the lead, then strokes with
// its point. The lead skips where the paper is rough.
const pencil = press('Pencil').slider('Pressure', 0.5).gap(3.4)
  .tones({
    plain: 'strokes', stone: 'strokes', leaf: 'strokes', skin: 'strokes',
    cap: 'strokes', land: 'strokes', metal: 'strokes', iron: 'strokes',
    opal: 'strokes', agate: 'strokes',
  })
  .paper('#faf8f2', { tooth: 0.06, corners: 0.05 })
  .pen(({ far }) => far.band(3, 26).mix(1.5, 0.8))
  .plate('#7b7880', ({ dark, noise, x, y, amount }) =>
    dark.clamp().times(amount.mix(0.3, 0.9))
      .times(noise(x.per(1.6), y.per(1.6)).mix(0.45, 1)))
  .plate('#38353d', ({ dark, edge, hatch, noise, x, y }) =>
    hatch(dark.clamp().times(0.62)).times(0.72)
      .over(edge.times(noise(x.per(8), y.per(8)).mix(0.4, 1))))
// #endregion
// #region survey
// Survey: a line for every half meter of height, as on a map. But here the
// lines run over the things themselves. A line is where the number of the
// half meter is another one than a little to the right, or a little above.
const survey = press('Survey')
  .paper(({ sky, y }) =>
    sky.mix('#f5efdf', y.per(625).mix('#e3ece2', '#a9cdd0')),
    { tooth: 0.04, corners: 0.1 })
  .pen(({ far }) => far.band(3, 26).mix(1.4, 0.7))
  .plate('#8fae9c', ({ dark }) => dark.clamp().times(0.4), { clear: true })
  .plate('#b85f38', ({ at, far, sky }) => {
    const floor = at.y.plus(0.2).per(0.5).whole()
    const line = floor.apart(floor.beside(1.3)).over(floor.apart(floor.beside(0, 1.3)))
    return line.under(1).times(far.band(60, 8)).times(sky.flip()).times(0.9)
  })
  .plate('#2c2a3e', ({ edge }) => edge)
// #endregion

// ---------------------------------------------------------------- dots

// #region news
// Newspaper: gray paper, and one black plate with coarse dots.
const news = press('Newspaper').slider('Dots', 0.5)
  .paper('#e5e0d3', { tooth: 0.09, corners: 0.08 })
  .pen(({ far }) => far.band(3, 26).mix(1.5, 0.8))
  .plate('#242227', ({ exposed, dots, edge, amount }) =>
    dots(exposed.gray().flip().ramp(amount.mix(0.55, 0.05), 1),
      { size: 6.4, angle: 45 }).over(edge))
// #endregion
// #region comic
// Four colors: yellow takes blue light away, pink takes green light and
// blue takes red light. The fourth plate is black. terrace makes flat
// areas, because such a plate had only a few strengths.
const share = light => light.flip().ramp(0.12, 0.95).terrace(0.25, 0.8)
const comic = press('Four colors')
  .paper('#fcf6e8', { tooth: 0.05, corners: 0.04 })
  .pen(({ far }) => far.band(3, 26).mix(2, 1))
  .plate('#ffdf2b', ({ exposed, dots }) =>
    dots(share(exposed.richer(1.6).blue()), { size: 5, angle: 0 }),
    { clear: true })
  .plate('#ff4f8f', ({ exposed, dots }) =>
    dots(share(exposed.richer(1.6).green()), { size: 5, angle: 75 }),
    { clear: true })
  .plate('#2aa5dd', ({ exposed, dots }) =>
    dots(share(exposed.richer(1.6).red()), { size: 5, angle: 15 }),
    { clear: true })
  .plate('#16131d', ({ edge, solid }) => edge.over(solid))
// #endregion

// ---------------------------------------------------------------- washes and flat colors

// #region watercolor
// Watercolor: washes with much water. The paper shines through, more in one
// place than in another, and the pigment gathers at the border of a wash.
// A pencil has drawn the outlines first.
const watercolor = press('Watercolor').slider('Wash', 0.5)
  .paper(({ brush, noise, x, y, amount }) => {
    const wash = brush({ size: amount.mix(3, 15) }), rim = brush({ size: 3 })
    const water = noise(x.per(120), y.per(90)).mix(0.1, 0.42)
    const pigment = wash.gray().minus(rim.gray()).times(2.2).clamp(0, 0.5)
    return water.mix(wash, '#fffaf0').times(1.1).times(pigment.flip())
  }, { tooth: 0.08, rich: 1.5, corners: 0 })
  .pen(({ far }) => far.band(3, 26).mix(1.2, 0.7))
  .plate('#4a3b4a', ({ edge, noise, x, y }) =>
    edge.times(noise(x.per(26), y.per(26)).mix(0.1, 0.75)))
// #endregion
// #region poster
// Poster: four inks, one over the other, from the lightest to the darkest.
// noise makes their borders rough, as if a knife had cut them.
const poster = press('Poster').slider('Ink', 0.5)
  .paper('#f8e6bd', { tooth: 0.05, corners: 0.05 })
  .plate('#f2a24e', ({ measured, noise, x, y, amount }) =>
    measured.plus(noise(x.per(7), y.per(7)).times(0.3))
      .minus(amount.mix(-0.7, 0.7)).below(1.05))
  .plate('#d8504a', ({ measured, noise, x, y, amount }) =>
    measured.plus(noise(x.per(7), y.per(7)).times(0.3))
      .minus(amount.mix(-0.7, 0.7)).below(0.3))
  .plate('#6c2c6b', ({ measured, noise, x, y, amount }) =>
    measured.plus(noise(x.per(7), y.per(7)).times(0.3))
      .minus(amount.mix(-0.7, 0.7)).below(-0.45))
  .plate('#1b1740', ({ measured, noise, x, y, amount }) =>
    measured.plus(noise(x.per(7), y.per(7)).times(0.3))
      .minus(amount.mix(-0.7, 0.7)).below(-1.15))
// #endregion
// #region afterglow
// Afterglow: only the lightness of the scene is left. It chooses a color
// between night and the last light.
const afterglow = press('Afterglow')
  .paper(({ exposed }) => {
    const light = exposed.gray()
    const night = light.ramp(0, 0.42).mix('#150c36', '#8f2c80')
    const day = light.ramp(0.42, 1).mix('#f0686b', '#fff0b8')
    return light.band(0.34, 0.52).mix(night, day)
  }, { tooth: 0.04, corners: 0.2 })
  .pen(({ far }) => far.band(3, 26).mix(1.3, 0.7))
  .plate('#130a2c', ({ edge }) => edge.times(0.9))
// #endregion
// #region papercut
// Paper cut: every sheet has one color, and what is far away is on a
// lighter sheet. A nearer sheet throws a shadow on the one behind it.
const papercut = press('Paper cut').slider('Light', 0.5)
  .paper(({ far, sky, y }) => {
    const back = far.per(4).root().ramp(0.8, 3.8).terrace(0.125, 0.92)
    const near = back.mix('#1b1446', '#9c3f7c'), away = back.mix('#c4567c', '#ffdcae')
    return sky.mix(back.mix(near, away), y.per(625).mix('#ffbf94', '#fff1cf'))
  }, { tooth: 0.05, corners: 0.12 })
  .plate('#140d36', ({ dark, sky, amount }) =>
    dark.band(0.25, 0.9).times(amount.mix(0.8, 0.1)).times(sky.flip()))
  .plate('#140d36', ({ far }) =>
    far.minus(far.beside(-5, 5)).band(0.5, 3).times(0.5))
// #endregion
// #region window
// Church window: strong colors behind broad lines of lead.
const window_ = press('Church window').slider('Pieces', 0.5)
  .paper(({ brush, amount }) =>
    brush({ size: amount.mix(5, 17) }).richer(1.5).times(1.12),
    { tooth: 0.02, rich: 1.35, corners: 0.3 })
  .pen(({ far }) => far.band(3, 26).mix(4.6, 2))
  .plate('#0f0c14', ({ edge }) => edge)
// #endregion

// ---------------------------------------------------------------- dark and gray paper

// #region chalk
// Charcoal and chalk on gray paper. Black is for what is dark, white is for
// what is light, and between them the paper stays as it is. Both catch only
// on the hills of a rough paper: grain says how high it is.
const grain = ({ noise, x, y }) => noise(x.per(1.5), y.per(1.5)).times(0.55)
  .plus(noise(x.per(5), y.per(2.6)).times(0.45))
const chalk = press('Charcoal and chalk')
  .paper('#a39582', { tooth: 0.07, corners: 0.16 })
  .pen(({ far }) => far.band(3, 26).mix(2.4, 1.2))
  .plate('#1e191b', ({ dark, edge, noise, x, y }) =>
    grain({ noise, x, y }).below(dark.ramp(-0.1, 1.15)).times(0.9)
      .over(edge.times(noise(x.per(6), y.per(6)).mix(0.55, 1))))
  .plate('#fff7e6', ({ measured, noise, x, y }) =>
    grain({ noise, x, y }).below(measured.ramp(0.15, 2.4)).times(0.92))
// #endregion
// #region neon
// Night lines: black paper. The lines shine, near ones green and far ones
// pink, and what is bright glows.
const neon = press('Night lines')
  .paper(({ exposed }) => exposed.gray().power(1.7).mix('#0a0720', '#40308c'),
    { tooth: 0.03, corners: 0.35 })
  .pen(({ far }) => far.band(3, 26).mix(1.6, 1))
  .plate(({ far }) => far.per(4).root().ramp(1, 3.4).mix('#7dfbe2', '#ff62b4'),
    ({ edge, crease }) => edge.over(crease.times(0.45)))
  .plate('#ffdc93', ({ measured }) => measured.band(1.5, 3.4).times(0.85))
// #endregion

// ---------------------------------------------------------------- no ink at all

// #region plaster
// Plaster: everything is made of white clay, and only the light tells one
// shape from another. The numbers say how much comes from each side.
const plaster = press('Plaster')
  .paper(({ right, top, front, shadow, sky, far }) => {
    const light = top.times(0.4).plus(right.times(-0.28))
      .plus(front.times(0.24)).plus(0.52).minus(shadow.times(0.34))
    const clay = light.clamp().mix('#6f6070', '#fffaf1')
    return sky.over(far.band(18, 95).times(0.85)).mix(clay, '#e8e0d6')
  }, { tooth: 0.03, corners: 0.14 })
  .plate('#5a4c5c', ({ edge, crease }) => edge.over(crease).times(0.3))
// #endregion
// #region photo
// Old photograph: a brown gray, with grain, and dark in the corners.
const photo = press('Old photograph')
  .paper(({ exposed }) => exposed.gray().band(0.02, 1).mix('#22150f', '#f4e4c6'),
    { tooth: 0.13, corners: 0.55 })
// #endregion

export const prints = {
  ink: inked, paint: painted, manga,
  etching, pencil, woodcut, blueprint, survey, news, comic, riso, watercolor, poster, afterglow, papercut, window: window_, chalk, gold, neon, plaster, photo,
}
