// The stage draws a compiled part. It keeps one WebGL renderer for the whole page,
// and copies each finished picture onto the 2D canvas of the demo that asked for it.
import * as T from '../vendor/three.module.min.js'
import { api, asks, fail, nearest, stateOf, reader, kindOf, resolve, walk, noise, clamp, mix, tileOf, bends, instant, multiply } from './core.js'
import { kernelOf, compilerReady, cardOf, inputsOf, CARD } from './kernel.js'
import { hit } from './ground.js'
import { shortWay } from './session.js'
import { floorBelow } from './ways.js'
import { grownIn } from './biotope.js'
import { watch, lap } from './watch.js'
import { palettes, NAMES, color, shadowOf, paletteBetween } from './palettes.js'
import { MARKS, toneOf, engrave, proof, listOf, SMALL, BASE, STROKE, SETTINGS } from './press.js'
import { prints } from './prints.js'
import { written, layer, slidersOf, LISTS, BARE, DIRECTIONS, usualDay } from './light.js'
import { paces } from './shapes.js'
import { Planted, Copied, Looks, cornersFor, rowOf, THRONGS } from './planted.js'
import { Charted, seenThrough, colored } from './charted.js'
import { chartOf, withMore } from './chart.js'
import { Adrift, adriftOf } from './adrift.js'
import { Wisps, wispsOf } from './wisps.js'
import { crowdOf, crowdIn } from './crowd.js'
import { isMade, parcelOf, adopt } from './cast.js'
import { Blocks, still } from './blocks.js'
import { FINE } from './cast.js'
import { helpers, help } from './helpers.js'
import { regional, palettesOf, mixtureAt, blended } from './regional.js'
export { paces }

// ---------------------------------------------------------------- where the scene is, and how it is lit

// A mesh gives its slope to every lambda. If it was measured from land in the rain, the rivers and the damp come along.
const measured = (s, land, wet) => { const rain = kindOf(land.source) === 'terrain' ? land.source : null; return { wet: wet ?? rain?.flow ?? 0, habitat: { ...s.habitat, ...(rain ? { flow: rain.flow, damp: rain.damp, soil: rain.soil } : {}), slope: land.slope } } }

// The press that a name stands for.
const STILL = { turn: 0, tilt: 0, zoom: 1 }
const turnedOf = press => ({ ...SETTINGS, ...press.state.turns })
// A narrow picture is printed as finely as a wide one of the same area.
const tallOf = (w, h) => h * Math.min(1, Math.sqrt(w / h / 1.6))
// What the hidden pictures have to know about a press: the distance between two pen strokes, in pixels, and the tones of surfaces that ask for nothing.
export const strokesOf = (press, w, h) => { const { gap, usual } = engrave(press); return { gap: Math.max(4.0, gap * tallOf(w, h) / 625 * turnedOf(press).size), usual } }
const sheetOf = style => kindOf(style) === 'press' ? style : Object.hasOwn(prints, String(style)) ? prints[style] : fail('E164', `there is no print called '${style}'`, `Did you mean '${nearest(String(style), Object.keys(prints)) ?? 'manga'}'? There are ${Object.keys(prints).join(', ')}, and you can make your own with press(name).`)

// Where the camera stands, if nobody says anything else.
const USUAL_FROM = [0, 2.4, 9], USUAL_LENS = 38, USUAL_EXTENT = 14
// #region onWalk
// A place through which a walk leads. If its program has not said where the camera stands, it goes behind whoever takes the walk, with a wider lens and shadows that reach farther.
export const onWalk = s => s.follow || s.from !== USUAL_FROM ? s : { ...s, follow: { name: s.walker, behind: 6, above: .6, rate: 3, turn: .5, height: 2, side: 1 }, lens: s.lens === USUAL_LENS ? 55 : s.lens, extent: s.extent === USUAL_EXTENT ? 36 : s.extent }
// #endregion
const rulesOf = asks('grow', { seed: 1, land: null, way: null, rhythm: null, opening: 26, views: [], where: null, side: 42, beyond: 0, wide: 1, keep: [], wind: [-1, 0] }, (what, how) => ({ what, how }))
const LOOKS_ = ['forms', 'cells', 'layers', 'regions', 'net']
export const place = api('place', {
  start: (name = 'Spore Reach') => ({ palette: name, from: USUAL_FROM, look: [0, 1.6, 0], lens: USUAL_LENS, sun: [-66, 34], mist: 1, motes: 60, ground: null, base: null, wet: 0, water: null, budget: 4, tint: ['lawn', 'under', 'stone'], extent: USUAL_EXTENT, far: true, wind: 1, habitat: {}, seed: 1, style: 'ink', own: {}, without: [], shine: [1, 1], lamps: null, shadows: [.14, null, 2048], skyline: true, hills: 1, journal: null }),
  methods: {
    from: (s, x, y, z) => ({ from: [x, y, z] }), look: (s, x, y, z) => ({ look: [x, y, z] }), lens: (s, degrees) => ({ lens: kindOf(degrees) === 'object' ? fail('E306', '.lens() of a place takes the width of the view, in degrees', 'For a lens that is open, ask the exposure: expose(part, place).lens({ open: 0.02, focus: 4 }).') : degrees }), view: (s, sees) => { if (typeof sees === 'function') return { glance: sees }; const { from, look, lens = s.lens } = sees; return { from, look, lens, exact: true, glance: null } },
    // Turn and height of the sun, and how strong it is. Instead of the numbers, a lambda can give them as a list. It is called once for every picture.
    sun: (s, turn, height, power = 1) => ({ sun: height === undefined ? turn : [turn, height, power] }), mist: (s, amount) => ({ mist: amount }), motes: (s, n) => ({ motes: n }),
    ground: (s, land, { tint, shade, rock, wet, trail } = {}) => kindOf(land) === 'terrain'
      ? { ground: land.height, trail: trail ?? null, wet: wet ?? land.flow, tint: [tint ?? 'lawn', shade ?? 'under', rock ?? 'stone'], habitat: { ...s.habitat, flow: land.flow, damp: land.damp, soil: land.soil, slope: land.slope } }
      : { ground: (trail || wet) && chartOf(land) ? withMore(land, { trail: trail ?? null, wet: wet ?? null }) : land, trail: trail ?? null, wet: wet ?? 0, tint: [tint ?? 'lawn', shade ?? 'under', rock ?? 'stone'], ...(kindOf(land) === 'ground' ? measured(s, land, wet) : {}) },
    stand: (s, land) => kindOf(land) === 'ground' ? { base: land, habitat: measured(s, land).habitat } : kindOf(land) === 'terrain' ? { base: land.height, habitat: { ...s.habitat, flow: land.flow, damp: land.damp, soil: land.soil, slope: land.slope } } : { base: land },
    strokes: asks('strokes', { far: 0, small: 0 }, (s, { far, small }) => ({ widen: far, unlined: small })), veil: (s, on = true) => ({ veil: on }), water: (s, level, look) => ({ water: level, own: { ...s.own, water: look ?? s.own.water } }), habitat: (s, fields) => ({ habitat: { ...s.habitat, ...fields } }),
    sieve: (s, eye) => ({ through: eye }), budget: (s, ms) => ({ budget: ms }), studio: s => ({ far: false, motes: 0, mist: 0 }), extent: (s, meters) => ({ extent: meters }), skyline: asks('skyline', { hills: 1 }, (s, plants, { hills }) => ({ skyline: plants !== false, hills })), journal: (s, name = 'traveler') => ({ journal: name }), voice: (s, ...sounds) => ({ voices: [...s.voices ?? [], ...sounds.map(q => kindOf(q) === 'sound' ? q : fail('E308', `.voice() of a place takes a sound, not a ${kindOf(q)}`, 'For example .voice(voices.wind()). It comes from everywhere.'))] }), echo: (s, on = true) => ({ echo: on }), quiet: (s, on = true) => ({ quiet: on }), wind: (s, strength, from, lean) => ({ wind: strength, ...from !== undefined && { windy: from }, ...lean !== undefined && { leans: lean } }), seed: (s, n) => ({ seed: n }),
    walk: asks('walk', { who: 'traveler', eyes: 1.6, story: null, curves: null }, (s, way, { who, eyes, story, curves }) => kindOf(way) === 'walk' ? { walk: way, walker: who, eyes, story, curves } : fail('E501', `.walk() of a place takes a walk, not a ${kindOf(way)}`, 'Make one with walk([[0, 8], [4, -10]]).')),
    // What grows here: a biotope, a list of them, or one for each stretch of the walk (biotope.js). Or what growing() has made already: rows of numbers for a great many things at once.
    // The card draws them with forms that fit their distance (thicket.js).
    grow: (s, what, how) => kindOf(what) === 'object' && Array.isArray(what.layers) ? { grown: what, grows: null } : { grows: rulesOf(what, how), grown: null },
    // The same thing at many points, in several forms, and a lambda that chooses for every picture who is drawn in which form: .crowd(points, forms, ({ eye, sees }) => [[0, 1], [2]]) (crowd.js).
    crowd: (s, points, forms, choose) => ({ crowd: crowdOf(points, forms, choose), grown: null, grows: null }),
    // Look at how it is drawn: 'forms' gives every form a color of its own, from red for the finest to blue, and 'cells', 'layers', 'regions' and 'net' (the triangles of a chart) do the same with other things.
    reveal: (s, what) => LOOKS_.includes(what) ? { reveal: what } : fail('E572', `.reveal() does not know '${what}'`, `There are ${LOOKS_.join(', ')}.`),
    // Several palettes, soils and airs in one place. The chart that is its ground says which of them holds where (regional.js).
    regions: (s, list, how) => ({ regions: regional(list, how) }),
    // Everything that stands still is poured into one surface for every square of the land, so many meters wide, with simpler forms for far away (blocks.js).
    blocks: (s, side = 24) => side === false || side >= 4 && side <= 200 ? { blocks: side } : fail('E573', `.blocks() takes the width of a square, not ${side}`, 'Between 4 and 200 meters. 24 is usual.'),
    // Small things in the air: .adrift({ petals: 1, spores: .5 }) (adrift.js).
    adrift: (s, what, how) => ({ adrift: adriftOf(what, how) }),
    // And at certain points: .wisps([{ smoke: [4, -8] }, { midges: [1, 1.6, 2] }]) (wisps.js).
    wisps: (s, list) => ({ wisps: [...s.wisps ?? [], ...wispsOf(list)] }),
    follow: asks('follow', { behind: 5, above: 1.6, rate: 3, turn: .5, height: 1, side: 0 }, (s, name, how) => ({ follow: { name, ...how } })),
    palette: (s, name) => ({ palette: name }), mix: (s, other, share) => ({ mixes: [...s.mixes ?? [], { other: stateOf(other), share }] }), print: (s, style) => ({ style: sheetOf(style) && style }), planet: (s, turn, height, size = .16, rings = 1) => ({ planet: [turn, height, size, rings] }),
    // #region layers
    // Light, air, water and sky of its own. These lambdas run on the graphics card (light.js).
    light: (s, lambda) => ({ own: { ...s.own, light: kindOf(lambda) === 'object' ? fail('E307', '.light() of a place takes a lambda', 'It receives pictures such as facing and sunlit, and returns a color. For the strength of true light, ask the exposure: expose(part, place).light({ sun: 2 }).') : lambda } }), air: (s, lambda, haze) => ({ own: { ...s.own, air: lambda, haze: haze ?? s.own.haze } }), sky: (s, lambda) => ({ own: { ...s.own, sky: lambda } }),
    lamps: (s, ...names) => ({ lamps: names.flat() }), without: (s, ...layers) => ({ without: [...s.without, ...layers.map(layer)] }), shine: asks('shine', { spread: 1, beams: 1 }, (s, { spread, beams }) => ({ shine: [spread, beams] })),
    shadows: asks('shadows', { tolerance: .14, soft: null, cells: 2048, high: 45 }, (s, { tolerance, soft, cells, high }) => ({ shadows: [tolerance, soft, cells, high] })),
    day: asks('day', usualDay, (s, hour, { colors, sun, mist }) => { const at = f => c => f(resolve(hour, c)); return { palette: at(colors), sun: at(sun), mist: at(mist), hour } }),
    // #endregion
  },
  gives: { state: s => s, grown: s => s.grown ?? (s.grows ? grownIn(s) : null) ?? fail('E547', 'nothing grows in this place', 'Let something grow: .grow(biotopes.forest).') },
  docs: {
    grown: "What has grown here, as numbers: place.grown.count('treefern'), place.grown.layers",
    sieve: 'Draw only what another camera would see: { from, look, lens }, or a lambda that returns this. The picture still comes from the usual camera, so one can look at what is left from the side',
    $: 'The ground, light, air and camera around a part', from: 'Where the camera stands', look: 'What the camera looks at', lens: 'How wide the view is, in degrees', view: 'Where the camera stands, what it looks at and how wide it sees, all in one: { from, look, lens }, or a lambda that returns this, for a camera that a slider or the time moves. firstLook() returns such a value',
    sun: 'Direction of the sun, then its height, in degrees. A third number says how strong its light is, usually 1. Or a lambda that returns such a list', mist: 'How thick the air is', motes: 'How many specks drift in the light', ground: 'The height of the ground: a number, a field or a terrain. Or a ground, whose triangles are drawn as they are. Options: tint, shade, rock, wet, trail. Under a walk, a trodden strip comes by itself, and trail: false leaves it out', stand: 'The ground that parts stand on, when something else draws it',
    strokes: 'How the pen draws. small: plants that are smaller than so many pixels get no line of their own, so that a meadow far away does not turn black. far says how much wider its strokes stand on what is far away. 0 is usual: everywhere the same distance on paper. With 1.5 they are 2.5 times as wide apart from 190 meters on', veil: 'In thick mist nobody sees farther than some trunks. With .veil(), what the usual air hides completely is left out, so a wood in the mist costs no more than what one sees of it', budget: 'How many milliseconds of each picture may be spent on making new tiles', water: 'The level of the water. A second value is a lambda that gives the water its color', habitat: 'Fields that every part can read as at.name', studio: 'A plain backdrop, with no far hills', extent: 'How far shadows reach: so many meters in every direction, usually 14. What lies outside is always in the light', skyline: 'What is painted on the sky, so that nobody can walk to it. With false, the giant plants on the horizon are left out. { hills } says how high the far hills are: 1 as usual, 0 for none', journal: 'Ask the page for a journal of this traveler: a page with a picture for every landmark that they reach',
    light: 'How a surface gets its color: a lambda over pictures such as facing, sunlit, tint and shade', air: 'How much air is in front of each point, from 0 to 1: a lambda over pictures such as far. A second value is the color of the air', sky: 'What stands in the sky: a lambda over pictures such as turn, height and usual',
    shadows: 'How shadows are found. tolerance: how much farther from the sun than the map says a point may be, usually 0.14 meters. soft: how far to the side the eight questions reach, in meters. It is usually a thousandth of the width of the map, and 0 gives hard edges. high: from so many meters above the middle of the picture the map looks down, usually 45. Whatever stands higher throws no shadow. cells: how many cells the map has along each side, at most 2048',
    lamps: 'Which parts light what is near them, by name: .lamps(\'lamp\'). Without it, everything that glows may do so. The card has room for twelve lamps', without: "Leave layers out: 'light', 'shadows', 'lamps', 'air', 'water', 'shine' or 'sky'", shine: 'spread: how far bright things run over their edges. beams: how strong the rays around the sun are. Both are usually 1', day: 'Sun, moon, colors and air for an hour of the day, from 0 to 24. The options are the tables that it uses: colors, sun and mist',
    voice: 'What one hears everywhere, such as the wind', echo: 'With false, the walls send nothing back, and nothing is hushed by what stands in between', quiet: 'Only what the program itself has given a voice is heard. Without it, the ready-made parts have usual voices',
    wind: 'How strong the wind is, and from where it comes, in degrees: .wind(1, 250). 0 is north and 90 east. Without the second number it comes from the west, and nothing leans. A third number says how far everything leans: 1 is usual, and 0 is not at all', palette: 'Which 29 colors to print with', print: "How the picture is printed: 'ink', 'paint', 'manga', or a press of your own", planet: 'A planet in the sky: its direction, height and size, and whether it has rings', seed: 'The number that all random draws start from',
    blocks: 'Pours everything that stands still into one surface for each square of the land, so many meters wide, with simpler forms for far away. Helpers do it while the picture goes on',
    crowd: 'Many copies of one thing, and a lambda that chooses for every picture who is drawn, and in which of several forms: .crowd([[x, z], …], [near, far], ({ eye, sees }) => [[0, 1], [2, 3]])', reveal: "Shows how a picture is drawn: .reveal('forms') gives every form a color of its own, from red for the finest to blue for the coarsest. There are also 'cells', 'layers', 'regions' and 'net', which draws the triangles of a chart",
    wisps: 'Small things in the air above certain points: .wisps([{ smoke: [4, -8] }, { glint: [2, 1, 3], size: 1.4 }]). There are smoke, specks, midges, glint, spray and plume. [x, z] lies on the ground, [x, y, z] at a height of its own. size: 1 is usual. much: from 0 to 1, a number or a lambda. tint: a color of the palette. every, lasts, from: it gives something only every so many seconds, for so long, from this second on',
    adrift: 'Small things in the air, by name and amount, 1 for as many as usual: drift, spores, petals, leaves, embers, fireflies, rain, flakes. breath: from 0 to 1, how strong a gust is that carries more of the drift. Amounts and breath may be lambdas',
    regions: "Regions with colors, ground and air of their own: a list with one entry for each number in the chart's table of regions, such as { palette: 'Moss Cathedral', night: 'Night Bloom', mist: 1.2, ground: { soil: 'litter', patch: 'moss' } }. What grows, the ground and its marks take the colors of their region. The sky, the air and the water take those of the region where one stands, and go over slowly",
    walk: 'The walk that leads through this place. From then on, every lambda can read walked, from 0 at its beginning to 1 at its end. The ground gets small triangles along the way and a trodden strip on it, and if nobody says where the camera stands, it follows whoever goes along. who: the name of this part, usually the traveler. In the large view the visitor goes in its place, and eyes says how high the eyes are, in meters. story and curves are for the strip under the picture: a story with questions, and lists of your own with one number for every second, as { \'the light is in sight\': list }',
    grow: "What grows here. .grow(wood), or .grow({ shore: beach, gorge: ferns }) with a biotope for each stretch of the walk. rhythm: how thick it is along the walk, from 0 to 1, as a number, a lambda of { t, k, where }, or one of these for each stretch, where t and k begin anew. views: a list of vista(). seed: another wood by the same rules. way: another way that has to stay free as well, or a list of them, because every way that is not named grows over. land: another land than that of the place, where parts are what it grows on. side: how far from the way, in meters. beyond: so far away the large things still grow, for a view over a wide land. wide: half of the width of the trodden way. keep: circles [x, z, radius] in which nothing grows",
    mix: 'Go over to another place, by a share from 0 to 1: its colors, its sun, its air, its water. The share can be a lambda that reads a slider or the time',
    follow: 'Let the camera follow a part, by name: how far behind and above, in meters. rate says how fast it catches up, and turn how fast it swings around: a rate of 3 closes 95% of the way in a second. height and side: which point it looks at, so many meters above the feet and to the right. All of them may be lambdas that read walked, such as way.over({ … })',
  },
})

// #region placed
// A place at one moment. The sun, the colors and the numbers of .mist, .motes, .water, .wind and .planet can be lambdas, which are read again for every picture,
// and .mix goes over to another place by a share. What the other place does not say about water stays as it is. c holds the time and the sliders.
// What the place is made of, such as its ground, stays. READ has the usual values, which stand in for the lambdas until the sliders are known.
const READ = { sun: [-66, 34, 1], palette: 'Spore Reach', mist: 1, motes: 60, water: 0, wind: 1, planet: undefined }
const asked = v => ['function', 'param', 'live'].includes(kindOf(v)), answer = (v, c) => asked(v) ? resolve(v, c) : v, waits = v => [v].flat().some(asked)
export const changes = s => !!s.mixes || Object.keys(READ).some(k => waits(s[k]))
const early = s => ({ ...s, mixes: undefined, ...Object.fromEntries(Object.entries(READ).filter(([k]) => waits(s[k]))) })
export function placed(s, c) {
  if (!changes(s)) return s
  const now = { ...s, mixes: undefined }
  for (const k in READ) { const v = answer(s[k], c); now[k] = Array.isArray(v) ? v.map(q => answer(q, c)) : v }
  return (s.mixes ?? []).reduce((a, { other, share }) => {
    const k = clamp(answer(share, c)), b = k > 0 ? placed(other, c) : null, go = (x, y) => x + (y - x) * k, tones = p => typeof p === 'string' ? palettes[p] ?? palettes['Spore Reach'] : p
    if (!b) return a
    const below = p => p && [p[0], -16, ...p.slice(2)], from = a.planet ?? below(b.planet), to = b.planet ?? below(a.planet)          // a planet that only one of them has rises, or sets
    const [turn, high, power = 1] = a.sun, way = shortWay((b.sun[0] - turn) * Math.PI / 180) * 180 / Math.PI
    return { ...a, sun: [turn + way * k, go(high, b.sun[1]), go(power, b.sun[2] ?? 1)], mist: go(a.mist, b.mist), motes: Math.round(go(a.motes, b.motes)), wind: go(a.wind, b.wind),
      water: b.water === null ? a.water : a.water === null ? b.water : go(a.water, b.water), planet: from && to ? from.map((v, i) => go(v, to[i])) : undefined,
      palette: k === 1 ? b.palette : a.palette === b.palette ? a.palette : paletteBetween(tones(a.palette), tones(b.palette), k) }
  }, now)
}
// #endregion

// ---------------------------------------------------------------- shaders

const NOISE = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float loose(vec2 p,float cell,float t){                       // points strewn over the paper: more of them, and larger ones, where t is higher
  float s=0.;for(int i=0;i<9;i++){vec2 o=floor(p/cell)+vec2(i%3,i/3)-1.;float h=hash(o+.5),r=cell*(.20+.34*t);s=max(s,step(h,t*1.3)*smoothstep(r+.6,r-.6,length(p-(o+.5+.8*(vec2(hash(o+7.3),hash(o+13.7))-.5))*cell)));}return s;
}
float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.1+7.)+.13*noise(p*4.3+3.)+.05*noise(p*9.+1.);}
`
const SHARED = `
precision highp float;
uniform vec3 ${NAMES.map(n => 'c_' + n).join(',')};
uniform float time,mist,wind,far,waterY,gap;uniform vec4 lamps[12];uniform float reaches[12];uniform vec3 lampHues[12];uniform vec3 lampColor;uniform vec4 planet;uniform float ringed,skySeed,sunPower;uniform vec3 sunDir,eye;
uniform float lowmist;uniform vec4 pond[16];
// The hue of a low sun. All of these are 0 by default, and then nothing changes. sunHue and shadeHue: how much redder, greener and bluer than white the sunlight and the shade are.
// leafy: how much of the sun behind a crown shines through its leaves. dusk: the color of the horizon on the side away from the sun, and how much of it there is. halo: how much more light there is around the sun, far from it and close to it.
uniform vec3 sunHue,shadeHue;uniform vec4 dusk;uniform vec2 halo;uniform float leafy,clouds,starry;
// canopy: how much of the sunlight the crowns take, from 0 to 1. clearings: up to eight holes in them, as x, z, radius, and 1. The rest comes through in slow flecks.
uniform float canopy;uniform vec4 clearings[8];
${NOISE}
// How much sun reaches a point through the crowns: clearings and the space above the crowns are open, and below them the rest comes in flecks.
float canopySun(vec3 p){
  if(canopy<=0.)return 1.;
  float open=0.;
  for(int i=0;i<8;i++){vec4 c=clearings[i];if(c.z>0.){float d=length(p.xz-c.xy)-c.z+4.+4.0*(fbm(p.xz*.12+7.3)-.5);open=max(open,1.-smoothstep(-2.,2.,d));}}
  float high=smoothstep(21.,36.,p.y+1.4*(noise(p.xz*.19+3.)-.5));
  vec2 g=p.xz/10.,cell=floor(g),f=fract(g);float fleck=0.,share=1.-canopy;
  for(int i=0;i<3;i++){vec2 o=vec2(hash(cell+float(i)*7.31+11.2),hash(cell+float(i)*3.77+5.9));float h=hash(cell+float(i)*13.7+2.1);
    float r=sqrt(max(share,.0001))*(.33+.06*sin(time*.21+h*6.283));vec2 d=f-o;
    fleck=max(fleck,smoothstep(r,r*.40,length(d))*step(.30,hash(cell+float(i)*19.1+4.3)));}
  return mix(mix(fleck,1.,open),1.,high);
}
vec3 skyColor(vec3 d){
  float up=clamp(d.y,0.,1.);
  vec3 rim=mix(c_haze,dusk.rgb,dusk.w*(1.-smoothstep(-.35,.85,dot(d.xz,sunDir.xz)/max(.001,length(d.xz)*length(sunDir.xz)))));
  vec3 c=mix(rim,mix(rim,c_sky,.62),smoothstep(0.,.16,up));
  c=mix(c,c_sky,smoothstep(.08,.55,up));
  float s=max(0.,dot(d,sunDir));
  return c+c_sun*((.20+halo.x)*pow(s,6.)+(.30+halo.y)*pow(s,48.))*sunPower;
}
// #region air
// Air between the eye and the point: thicker with distance and near the ground, warmer near the sun.
float usualAir(vec3 p){
  float d=length(p-eye),low=exp(-max(0.,p.y)*.10);
  return clamp(1.-exp(-mist*(pow(max(0.,d-7.)*.026,1.5)*(.55+.45*low))),0.,1.);
}
vec3 usualHaze(vec3 p,float a){
  vec3 d=normalize(p-eye);
  return mix(mix(c_cliff,c_haze,.45),skyColor(vec3(d.x,max(d.y,0.)*.5,d.z)),smoothstep(.15,.85,a));
}
// Low mist over still water (places/*.js: lowmist): a bright bank against the far end of a pool, and thin bands across the water before it.
// x: the bank, y: the bands, both between 0 and 1. The bank hides what stands at its edge; the bands lie one clear stroke apart.
vec2 lowmistField(vec2 q){
  vec2 res=vec2(0.);float t=time*.025;
  for(int i=0;i<8;i++){
    vec4 L=pond[2*i];float r=pond[2*i+1].x;if(r<3.5)continue;                     // only a pool wide enough to hold a bank
    vec2 ab=L.zw-L.xy;float al=length(ab);vec2 ax=al>1e-3?ab/al:vec2(0.,1.);vec2 pp=vec2(-ax.y,ax.x);
    vec2 d=q-.5*(L.xy+L.zw);float u=dot(d,ax),v=dot(d,pp);
    float e=clamp(dot(q-L.xy,ax),0.,al);float edge=length(q-L.xy-e*ax)-r;
    float reach=4.6+.8*noise(q*.37+7.),side=1.-smoothstep(reach*.45,reach,edge);if(side<=0.)continue;
    float shore=1.-smoothstep(-.1,.5,edge);                                       // the bands stay on the water, the bank goes out among the plants
    float bank=smoothstep(al*.40,al*.85,u+2.5*noise(q*.35+5.));                    // the far end, where the tree stands
    float roll=noise(vec2(u*.55+t,v*.16)+3.)*.65+noise(vec2(u*1.7-t*2.,v*.42)+21.)*.35;bank*=.10+.90*smoothstep(.34,.68,roll);      // it lies in rolls, with thin places between them. Without these it looks like a hole in the picture
    float bent=u+1.9*(noise(vec2(v*.15+3.,u*.1+t))-.5)+.6*(noise(vec2(v*.55,u*.4-t))-.5),stripes=.5+.5*sin(bent*1.7+2.4*noise(vec2(bent*.21,11.))+t*3.);      // across the pond, in front of the bank. No stroke is straight, and no two gaps are alike
    float stroke=smoothstep(.3,.66,noise(vec2(bent*.6+9.,v*.13-t))),band=smoothstep(1.02-.62*stroke,1.02,stripes)*(1.-smoothstep(al*.42,al*.66,u));               // each is some meters long, and pointed at both ends
    band*=(.6+.4*noise(vec2(u*.8+3.,v*.15+t*2.)))*smoothstep(3.,10.,length(q-eye.xz));                                                                           // right in front of somebody it is too thin to be seen
    res=max(res,vec2(side*bank,shore*band));
  }
  return res;
}
float lowmistDepth(vec3 p){
  if(lowmist<=0.)return 0.;if(eye.y<0.&&p.y<0.)return 0.;
  float top=1.2;if(p.y>=top&&eye.y>=top)return 0.;
  float low=max(p.y,0.),dy=p.y-eye.y;if(abs(dy)<1e-4)dy=-1e-4;
  float yr=clamp(max(low,.2),0.,top-.02);float t=(yr-eye.y)/dy;if(t<0.||t>1.)return 0.;
  vec3 q=eye+(p-eye)*t;q.y=yr;vec2 f=lowmistField(q.xz);
  float bh=.95+.35*noise(q.xz*.55+31.);                                          // the bank's top rises and falls along the shore
  float bv=f.x*(1.-smoothstep(bh*.55,bh,low))*(.75+.25*exp(-low*1.6)),qv=f.y*(1.-smoothstep(0.,.28,low));
  return 1.-(1.-.72*(1.-exp(-lowmist*2.6*bv)))*(1.-.7*(1.-exp(-lowmist*1.0*qv)));      // never more than three quarters, so that one always sees what is behind it
}
vec3 lowmistColor(vec3 p,vec3 d){
  float lit=pow(max(dot(d,sunDir),0.),1.6);
  vec3 pale=mix(mix(c_sky,c_sun,.6),c_haze,.2)*1.2;
  return mix(pale,mix(c_sun,c_haze,.4)*1.3,.30+.70*lit);
}
float lowmistAlpha(vec3 p){return lowmistDepth(p);}
//AIR
float airAmount(vec3 p){float a=usualAir(p);if(lowmist>0.){float m=lowmistAlpha(p);a=a+m*(1.-a);}return a*far;}
vec3 air(vec3 c,vec3 p){float a=airAmount(p);if(lowmist<=0.||far<=0.)return mix(c,usualHaze(p,a),a);
  float u=usualAir(p)*far,m=lowmistAlpha(p)*far,t=clamp(u+m*(1.-u),0.,1.);
  vec3 h=mix(usualHaze(p,u),lowmistColor(p,normalize(p-eye)),m*(1.-u)/max(t,1e-5));
  return mix(c,h,t);}
//END
// #endregion
// Two leaning numbers are enough to store a direction.
vec2 pack(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
vec3 unpack(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
`
const PLACE = `
in vec4 iA,iB,iC;in vec3 iTint,iShade,iTip;in vec4 iData,iRise;in vec2 iSway;
uniform float time,wind;uniform vec3 focus;
uniform vec2 windLean;vec3 breeze(vec3 p){float t=time*1.1+p.x*.23+p.z*.19;return vec3(.62*sin(t)+.23*sin(2.3*t+p.y*.7),-.08*abs(sin(t)),.45*cos(t*.83)+.2*sin(1.9*t))*wind+vec3(windLean.x,-.25*length(windLean),windLean.y);}
vec3 placed(vec3 q,float along){
  vec4 p=vec4(q,1.);vec3 w=vec3(dot(iA,p),dot(iB,p),dot(iC,p));
  w.y-=iRise.w*smoothstep(iRise.z*.80,iRise.z,distance(focus.xz,iRise.xy));       // what stands at the edge of its distance is still below the ground
  return w+breeze(w)*(iSway.x+iSway.y*pow(max(along,0.),1.5));
}
`
const VERTEX = `
in float along,across;in vec2 pace;in vec3 hue;out vec3 vP,vN,vTint,vShade,vTip,vLocal;out vec2 vRaw,vPace;flat out vec4 vData;uniform vec3 steps[24];
${PLACE}
vec3 dye(float v){vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.;return c*c;}      // a color that was packed into one number
void main(){
  vec3 p=placed(position,along);
  vec3 sx=vec3(iA.x,iB.x,iC.x),sy=vec3(iA.y,iB.y,iC.y),sz=vec3(iA.z,iB.z,iC.z);
  vec3 s2=vec3(dot(sx,sx),dot(sy,sy),dot(sz,sz));vec3 n=normal/s2;
  vec3 out_=sx*n.x+sy*n.y+sz*n.z;float long_=dot(out_,out_);vN=long_>1e-12?out_/sqrt(long_):vec3(0.,-1.,0.);      // the closed end of a thin form may have no direction at all. That was a black dot, and one saw it only from below, in a mirror
  vLocal=position*sqrt(s2)+(iData.x<.03?vec3(iA.w,iB.w,iC.w):vec3(0.));      // the marks of land are measured in the world, so that they go on in the next tile
  vP=p;vRaw=vec2(along,across);vPace=pace/sqrt(dot(s2,vec3(.3333)));vData=iData;
  if(iData.z<0.){float lit=0.;for(int i=0;i<24;i++)lit=max(lit,steps[i].z*(1.-smoothstep(.6,2.6,distance(steps[i].xy,vec2(iA.w,iC.w)))));vData.z=-iData.z*lit;}      // a glow below 0 is asleep until somebody steps near it (../luma/vast.js)
  vec3 own=dye(hue.x);vTint=mix(iTint,own,hue.z);vShade=mix(iShade,dye(hue.y),hue.z);vTip=mix(iTip,own,hue.z);      // hue: a surface may have a color of its own at every corner (chapter 12)
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
// #region surface
const SURFACE = SHARED + `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;
in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw,vPace;vec2 vAt;flat in vec4 vData;uniform vec3 steps[24];uniform float tread;
uniform highp sampler2D shadowMap;uniform mat4 sunView,viewMatrix;uniform float mirror,perPixel,order,usual[16],widen;uniform vec3 shadowing;
// Hills that are farther away than the map of shadows reaches. ridge holds for each cell from which height on the sun is seen, and how soft that edge is. ridgeAt: where it begins (x, z), its size, and how much it counts, or 0 (../luma/ridge.js).
uniform highp sampler2D ridge;uniform vec4 ridgeAt;
// Cloud shade. Large soft patches drift slowly over the land and shade everything that the sun lights: ground, plants, animals and things.
// clouds: from 0 (no shade) to 1 (deep patches). p is the point in the world, so both eyes read the same patch.
float cloudShade(vec3 p){
  if(clouds<=0.)return 1.;
  vec2 q=p.xz*.014+vec2(time*.045+2.85,time*.02+.3);               // patches of about seventy meters, which move by 3.5 meters in a second. Somewhat more than a quarter of the land lies in the shade
  return 1.-clouds*smoothstep(.55,.64,fbm(q));
}
float overHills(vec3 p){
  if(ridgeAt.w<=0.)return 1.;
  vec2 u=(p.xz-ridgeAt.xy)/ridgeAt.z,e=min(u,1.-u);float inside=smoothstep(0.,.04,min(e.x,e.y));if(inside<=0.)return 1.;
  vec2 h=texture(ridge,u).rg;return mix(1.,smoothstep(-h.g,h.g,p.y-h.r),inside*ridgeAt.w);
}
// #region shadow
// Does the sun reach this point? p is the point, and n the way that its surface faces.
// shadowing holds what .shadows() has set: how much of the usual tolerance, how much of the usual softness, and the number of cells, or 0.
float sunlit(vec3 p,vec3 n){
  // Where does the point lie on the map (x and y, from 0 to 1), and how far is it from the sun (z)?
  // The tolerance is 14 centimeters. The farthest of the eight places below is half a cell and 3 centimeters beside the ray that was
  // measured, 3.7 in all. When the sun stands only 15 degrees high, its light goes 3.7 meters to the side for every meter that it falls: 3.7 * 3.7 = 14.
  // 3 of the 14 are a step away from the surface.
  vec4 h=sunView*vec4(p+n*.03*shadowing.x,1.);vec3 q=h.xyz*.5+.5;
  float hills=overHills(p)*sunPower;bool beside=max(abs(q.x-.5),abs(q.y-.5))>.495||q.z>.999;
  if(beside&&canopy<=0.)return hills*cloudShade(p);      // outside of the map, only hills throw shadows, if somebody has measured them
  float sum=0.,a=hash(gl_FragCoord.xy)*6.283;
  for(int i=0;i<8;i++){                                     // eight questions around the place, for a soft edge
    float r=.0011*shadowing.y*sqrt((float(i)+.5)/8.),b=a+float(i)*2.4;vec2 u=q.xy+r*vec2(cos(b),sin(b));
    if(shadowing.z>0.)u=(floor(u*shadowing.z)+.5)/shadowing.z;
    sum+=step(q.z-.0012*shadowing.x,texture(shadowMap,u).r);      // 1 if the point is not farther away than the map says. The other 11 centimeters are taken off here
  }
  if(canopy<=0.)return sum/8.*hills*cloudShade(p);
  // Below crowns. Up to .5, the shade of the crowns takes the place of all other shadows, slowly, so that nothing jumps while somebody walks into the forest. From .5 on, no tall plant is on the map any more (Scenery.sift),
  // and what is left throws its shadow again: herbs and stones in the flecks, and whatever lies in a clearing.
  float near=beside?1.:sum/8.,crowns=canopySun(p);return hills*cloudShade(p)*(canopy<.5?mix(near,crowns,smoothstep(0.,.5,canopy)):crowns*mix(1.,near,smoothstep(.5,.7,canopy)));
}
// #endregion
// #region tone
// Strokes that follow a form. The answer is a height: 1 in the middle of a stroke, and from there
// it falls evenly to 0.
// u grows from stroke to stroke, and w along each stroke. fast and slow say how much they grow in
// one pixel. gap is the distance that we want between two strokes, in pixels.
// (Words of the card: log2(8.) is 3., exp2(3.) is 8., and fract is what .rest() is in a lambda.)
float ruled(float u, float fast, float w, float slow) {
  float room = log2(1. / (gap * fast));          // so many doublings have room: 6.4 for 83 strokes
  float k = floor(room), more = room - k;        // so 64 strokes are there, and 0.4 of the way to 128 is done
  float x = u * exp2(k);                         // the number of the stroke
  x += .24 * (noise(gl_FragCoord.xy / (gap * 7.)) - .5);       // a hand is never quite even
  float a = abs(fract(x + .5) - .5);     // how far is the next stroke? Halfway, at .5, a new one begins
  // Every new stroke has fine tips, at places of its own.
  // grown is 0 before it begins, and 1 when it is as wide as the others.
  float place_ = w * exp2(floor(log2(1. / (gap * 9. * slow))));
  float tip = noise(vec2((floor(x) + .5) * exp2(-k) * 911., place_));
  float grown = clamp((more - .7 * tip) / .3, 0., 1.);
  // From 1 in the middle of the nearer stroke down to 0, where the other one begins.
  float height = 1. - 2. * (1. + grown) * min(a, (.5 - a) / max(grown, .001));
  // The hand presses more in one place, and less in another.
  float press_ = noise(vec2(floor(2. * x + .5) * exp2(-k - 1.) * 911. + 50., place_));
  return clamp(height + .34 * (.5 - press_), 0., 1.);
}
// #endregion
// How fast a number grows on the surface itself, in one meter: g is how much it grows in a pixel to the right and up, and a and b are these two ways.
float paceOf(vec2 g,vec3 a,vec3 b){float aa=dot(a,a),bb=dot(b,b),ab=dot(a,b);return sqrt(max(g.x*g.x*bb-2.*g.x*g.y*ab+g.y*g.y*aa,0.)/max(aa*bb-ab*ab,1e-20));}
// How fast does the number grow in one pixel? pace is how fast it grows in a meter, and wide is how much of a meter a pixel shows here. Every corner was given
// the average pace of its triangles, so the lines change their number smoothly. Where a form turns away from us, lines come closer together, as in a
// drawing. close says from where on some are left out: at 1 at once, at .5 only when their distance is down to one half. And no two strokes come closer than
// 4 pixels: a screen has no way to show them, and would make a pattern of its own out of them.
float inPixels(vec2 g,float pace,float wide,float close_,vec3 a,vec3 b){float here=max(length(g),1e-7);return pace>0.?max(pace*wide,here*max(close_*clamp(pace/max(paceOf(g,a,b),1e-9),.2,5.),min(1.,4.0/gap))):here;}
// #region crown
// Foliage that is painted, not built. Space is cut into cubes, and every cube holds one leaf that hangs down along the surface. A pixel asks the eight nearest cubes, and the leaf that lies on top wins.
vec3 leafOf(vec3 i){vec3 q=fract(i*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
// p is counted in cubes. x: how far from the edge of the leaf, or below 0 between the leaves. y: how far along it, from its foot to its tip. z and w: numbers of its own.
vec4 crown(vec3 p,vec3 n,out vec3 turn_){
  vec3 down=cross(n,cross(vec3(.31,-1.,.22),n));down/=max(length(down),1e-3);vec3 side=cross(down,n),base=floor(p-.5);vec4 best=vec4(-1.,.5,.5,.5);float top_=-9.;turn_=vec3(0.);
  for(int k=0;k<8;k++){
    vec3 i=base+vec3(k&1,k>>1&1,k>>2),h=leafOf(i),d=p-i-.5-(h-.5)*.8;float a=(h.x-.5)*1.9,x=dot(d,side),y=dot(d,down),u=x*cos(a)+y*sin(a),v=(y*cos(a)-x*sin(a))*.74+.46;
    float e=v>0.&&v<1.?.86*sqrt(v)*(1.-v)*(1.15+.4*h.y)-abs(u):-1.,o=h.z-.8*abs(dot(d,n));
    if(e>0.&&o>top_){top_=o;best=vec4(e,v,h.yz);turn_=side*(cos(a)*u*1.6+(h.y-.5)*.9)+down*((v-.45)*.9+(h.z-.5)*.5);}
  }
  return best;
}
// #endregion
//LIGHT
void main(){
  if(abs(mirror-1.)<.5&&vP.y<waterY-.02||mirror>1.5&&vP.y>waterY+.02)discard;      // seen from below the water, or what lies in it
  float code=floor(vData.w+.0005),look=mod(code,32.),tone=mod(floor(code/32.),16.),aged=clamp((vData.w-code)/.499,0.,1.),glow=vData.z;vAt=vRaw;if(tone<.5)tone=usual[int((look>15.5?4.:look)+.5)];      // the marks, how shadows are printed, and behind the point how worn the surface is
  if(look!=6.&&vRaw.y>5.){                                  // a torn sheet: holes, more of them towards the free edge
    float torn=floor(vRaw.y*.1+.05)*.1;vAt.y=vRaw.y-torn*100.;vec2 w=vAt*vec2(4.,5.)+vData.x*31.;
    if(fbm(w)*.75+.25*noise(w*5.)>1.-torn*(.20+.55*vAt.x)||vAt.x>1.-torn*(.30*noise(vec2(vAt.y*9.+vData.x*50.,1.))+.10*noise(vec2(vAt.y*37.,5.))))discard;
  }
  vec3 n=normalize(vN),v=normalize(eye-vP);if(look==3.?dot(n,v)<0.:look>=10.&&!gl_FrontFacing)n=-n;
  vec2 q=vec2(vLocal.x+vLocal.z*.7,vLocal.y+vLocal.z*.35)*vData.y+vData.x*17.3;
  vec3 tint=mix(vTint,vTip,smoothstep(.25,1.,vAt.x)),shade=vShade;
  float grain=noise(q*5.)*.6+noise(q*13.)*.4,river=0.,bank=0.,polish=0.;      // polish: how much bare metal is left. Only paths.js asks for it

  if(look==1.){                                             // stone: flecks, veins, and moss that likes flat tops
    float vein=abs(fbm(q*1.3)-.5);
    tint=mix(tint,shade,.55*(1.-smoothstep(.004,.016,vein))*smoothstep(.45,.6,noise(q*2.2+9.)));
    tint=mix(tint,shade,.45*step(.86,noise(q*vec2(15.,9.))));
    tint=mix(tint,tint*1.12+.02,step(.62,fbm(q*2.7+30.)));
    float grow=smoothstep(.35,.9,n.y)*smoothstep(.42,.60,fbm(q*2.+11.));
    tint=mix(tint,c_moss,.85*grow);shade=mix(shade,c_under,.8*grow);
  }else if(look==2.||look==12.){                             // bark: streaks that follow the length
    float a=vAt.y*26.,s=noise(vec2(a,vAt.x*7.+vData.x*9.)),t=noise(vec2(a*2.3+4.,vAt.x*16.));
    tint=mix(tint,shade,.6*step(.63,s));tint=mix(tint,tint*1.35+.01,.6*step(.78,t));
    shade*=mix(1.,.72,step(.7,t));
    if(look==12.){                                          // mossy bark: moss has covered it from above, and runs down in tongues
      float cover=fbm(q*1.1+vData.x*7.),grow=smoothstep(.02,.42,n.y-.55*(cover-.35)),nap=noise(q*11.);
      vec3 m=mix(c_moss,c_under,.45*step(nap,.36));m=mix(m,c_mint,.40*step(.70,nap)*step(.35,n.y));
      tint=mix(tint,m,.95*step(.42,grow));tint=mix(tint,c_under,.6*(1.-smoothstep(.0,.10,abs(grow-.42))));shade=mix(shade,mix(c_under,c_deep,.35),.9*step(.42,grow));
    }
  }else if(look==3.){                                       // leaf: a rib, and veins that lean towards the tip
    float m=abs(vAt.y-.5)*2.;
    tint=mix(tint,mix(tint,shade,.55),1.-smoothstep(.03,.09,m));
    tint=mix(tint,shade,.28*(1.-smoothstep(.05,.13,abs(fract(vAt.x*8.-m*1.3)-.5)))*step(.08,m));
    tint*=.94+.12*step(.5,vAt.y);
  }else if(look==4.){                                       // skin: soft spots, darker along the back
    tint=mix(tint,shade,.5*smoothstep(.55,.66,fbm(q*3.4)));
    tint=mix(tint,vTip,.7*step(.80,noise(q*7.)));
  }else if(look==5.){                                       // cap: pale warts above, gills below
    if(n.y<-.15){float g=step(.5,fract(vAt.y*30.));tint=mix(vTip,vShade,.35+.35*g);shade=mix(vShade,vTip,.25);}
    else{vec2 w=vec2(vAt.y*13.,vAt.x*9.);vec2 c=floor(w)+.5;float r=length(w-c-(vec2(hash(c),hash(c+3.))-.5)*.5);
      tint=mix(vTint,vTip,step(r,.12+.2*hash(c+vData.x*50.))*step(.35,vAt.x));}
  }else if(look==6.){                                       // land: turf where it is flat, rock where it is steep, beds where it is cut
    // Most of the land is turf, far from any trail. What it would look like as rock or as a trail is worked out only where one can see it. (The same for turf saves nothing: it is almost everywhere.)
    vec2 g=vP.xz;float steep=1.-n.y,k=fbm(g*.9);
    float side=1.-step(.99,vAt.x),wet=vAt.x>50.?0.:vAt.y*(1.-side),near=smoothstep(9.1,9.9,vPace.y)*smoothstep(.05,.35,vPace.x),bare=mix(smoothstep(.20,.30,steep+.10*(k-.5)),smoothstep(10.10,10.34,vPace.y+.5*(k-.5)),near);      // near a composed wall of the long world, its height decides and not its slope: see below
    bare=max(bare*(1.-.6*smoothstep(.3,.6,wet)),side);
    vec3 rock=vec3(0.);
    if(bare>0.){float bed=vP.y*2.6+.5*fbm(vec2(vP.x+vP.z,vP.y)*.6)+.35*side*fbm(vec2(vP.x+vP.z,2.)*.35)*4.;float layer=hash(vec2(floor(bed),3.));
    rock=mix(vTip,c_slate,.70*layer);rock=mix(rock,c_wood,.55*step(.70,layer));rock=mix(rock,c_petal,.45*side*step(.40,layer)*step(layer,.55));rock=mix(rock,c_stain,.40*side*step(layer,.16));rock*=1.-.35*(1.-smoothstep(.03,.10,abs(fract(bed)-.5)*2.*.5));}
    vec3 turf=mix(vTint,c_turf,.34+.30*step(.50,k));float close=1.-smoothstep(9.,26.,length(eye-vP));turf=mix(turf,mix(turf,c_mint,.5),.42*step(.70,noise(g*3.1+5.))*close);turf=mix(turf,vShade,.42*step(.83,noise(g*vec2(7.,13.)))*close);
    turf=mix(turf,vShade,.30*(1.-smoothstep(.02,.02+fwidth(vP.y*3.)*1.2,abs(fract(vP.y*3.+.4*k)-.5)))*step(.38,noise(g*1.7+20.)));
    turf=mix(turf,mix(c_mint,c_moss,.5),.75*smoothstep(.34,.60,wet));
    tint=mix(turf,rock,bare);shade=mix(vShade,mix(c_ridge,c_slate,.35),bare);
    float walked=clamp(vAt.x-1.,0.,1.),pressed=0.,torn=0.,laid=0.,gap=0.,own=0.,rimmed=0.;
    // In the long world (../luma/vast.js) a corner says how far the way is, 100 + meters to the right, how wide it is, and after how many meters it comes. The width stands where other land has its wetness, so nothing is wet there. All of these are
    // straight lines between the corners, so the edge of the trail is smooth although the corners are a meter apart. vPace.y: how well the ground keeps footprints. More than 3 meters from the way nobody needs these two. There they are the two numbers of climbAt() in ../luma/valley.js, and 10 is added to the second one.
    if(vAt.x>50.){
      bool planks=vAt.x>600.;float off=vAt.x-(planks?1100.:100.),far_=length(eye-vP),fine=1.-smoothstep(9.,24.,far_);walked=clamp(.46-(abs(off)+vAt.y)*.62,0.,.95);
      { float side_=2.+5.*step(0.,off),tuft=smoothstep(.50,.74,noise(vec2(vPace.x*.9,side_*3.1))),q=vPace.x*(8.+3.*noise(vec2(vPace.x*.5,side_)))+3.2*(abs(off)+vAt.y)*(noise(vec2(vPace.x*1.3,side_+4.))-.5)*8.,h=hash(vec2(floor(q),side_));
        torn=fine*(.62*tuft*step(.25,h)*h*(1.-2.*abs(fract(q)-.5))+.55*noise(g*2.7+2.)+.30*noise(g*8.1+4.)-.42); }          // here and there a tuft of grass hangs over the edge, and the rest of it is worn by feet
      // A walk of boards over sand. Each lies a little askew, some are gone (vPace.y: how many are left), and the sand drifts over them.
      if(planks&&abs(off)<1.4){
        float q=vPace.x/.215,id0=floor(q),aa=fwidth(vPace.x)+.004;vec2 on=vec2(0.);
        for(int i=-1;i<2;i++){
          float id=id0+float(i),y=(q-id-.5)*.215+off*(hash(vec2(id,1.5))-.5)*.085,x=off-(hash(vec2(id,2.5))-.5)*.20,half_=.60+.13*hash(vec2(id,3.5));
          float in_=(1.-smoothstep(.088-aa,.088+aa,abs(y)))*(1.-smoothstep(half_-aa,half_+aa,abs(x)))*step(hash(vec2(id,4.5)),vPace.y);
          if(in_>laid){laid=in_;own=hash(vec2(id,5.5));on=vec2(x,y);}
        }
        float drift=smoothstep(.52,.60,noise(g*.62+3.)+.34*smoothstep(.45,1.15,abs(off)/.66)-.10+.05*noise(g*9.));laid*=1.-drift;
        gap=(1.-smoothstep(.60,.70,abs(off)))*(1.-laid)*(1.-drift)*.9;
        rimmed=laid*fine*(.55*step(.60,noise(vec2(on.y*95.,on.x*1.7+own*37.)))+1.5*(1.-smoothstep(.010,.017,length(vec2(abs(abs(on.x)-.46),abs(on.y)-.035)))));
      }
      // A path that somebody has paved, and that nobody has repaired since. How many of its stones are still there: -vPace.y
      if(vPace.y<-.01&&abs(off)<2.4){
        vec2 s=vec2(vPace.x,off)/vec2(.66,.52)+.16*(vec2(noise(g*2.7),noise(g*2.7+9.))-.5),c=floor(s),mine=vec2(0.),spot=vec2(0.);float d1=9.,d2=9.;
        for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 id=c+vec2(i,j),at=id+.5+.33*(2.*vec2(hash(id+.5),hash(id+7.5))-1.);float d=length(at-s);if(d<d1){d2=d1;d1=d;mine=id;spot=at;}else d2=min(d2,d);}
        // Whether a stone is there is decided once for the whole stone, with the width that the trail has in its middle (the same waves as in Hill of ../luma/vast.js).
        vec4 waves=sin(vec4(vPace.x,spot.x*.66,vPace.x,spot.x*.66)*vec4(.35,.35,.83,.83));float half_=floor(20.*-vAt.y/(1.+.3*waves.x+.2*waves.z)+.5)/20.*(1.+.3*waves.y+.2*waves.w);
        float edge=d2-d1,aa=fwidth(edge)+.01,out_=abs(spot.y)*.52/max(half_,.1);
        float there=step(hash(mine+3.5),min(1.,-vPace.y*(1.04-.62*smoothstep(.55,1.05,out_))))*step(out_,1.12);
        laid=there*smoothstep(.085-aa,.085+aa,edge);rimmed=laid*(1.-smoothstep(.105,.125+aa,edge))*fine;gap=there*(1.-smoothstep(.085-aa,.085+aa,edge));own=hash(mine+11.5);
      }
      if(vPace.y>.01&&!planks&&abs(off)<2.2)for(int i=0;i<3;i++){           // three have walked here before, each in a line of their own
        float k=float(i),m=vPace.x/.74+k*.37,id=floor(m),line=(k-1.)*.46+.30*sin(vPace.x*.045+k*2.1)+.10*sin(vPace.x*.23+k*5.);
        vec2 d=vec2((fract(m)-.5)*.74,off-line-(mod(id,2.)-.5)*.19),sole=(d-vec2(.045,0.))/vec2(.092,.047),heel=(d+vec2(.088,0.))/vec2(.044,.034);
        pressed=max(pressed,mix(.5*(1.-smoothstep(.12,.30,abs(d.y))),(1.-smoothstep(.7,1.2,min(dot(sole,sole),dot(heel,heel))))*step(.07,hash(vec2(id,k+3.))),fine)*vPace.y);
      }
      if(tread>.01&&far_<26.)for(int i=0;i<22;i++){                // and the steps of the wearer, until the wind has taken them away
        vec2 d=g-steps[i].xy;if(steps[i].z<=0.||dot(d,d)>.06)continue;
        vec2 on=normalize(steps[i].xy-steps[i+2].xy+1e-5);d=vec2(dot(d,on),dot(d,vec2(-on.y,on.x)));vec2 sole=(d-vec2(.045,0.))/vec2(.092,.047),heel=(d+vec2(.088,0.))/vec2(.044,.034);
        pressed=max(pressed,(1.-smoothstep(.7,1.2,min(dot(sole,sole),dot(heel,heel))))*tread*steps[i].z);
      }
    }
    if(walked>.05){                                         // without it, chance alone never makes a trail
    float worn=walked*(1.-side)+(vAt.x>50.?.24*(noise(g*.40+9.)-.5)+.02*(noise(g*7.+4.)-.5):.20*(noise(g*2.3+9.)-.5)+.10*(noise(g*7.+4.)-.5)),dust=smoothstep(.34,.52,worn)*(1.-smoothstep(.58,.62,wet)),rim=smoothstep(.24,.32,worn)*(1.-smoothstep(.34,.44,worn));   // a trail: pale and trodden, with a dark rim
    vec3 way=mix(c_wood,vTip,.30);
    if(vAt.x>50.){worn-=.17*torn;float aa=max(.012,fwidth(worn));dust=smoothstep(.43-aa,.43+aa,worn);rim=smoothstep(.36,.42,worn)*(1.-dust)*smoothstep(.05,.20,dot(abs(way-tint),vec3(.3333)));{ float bare_=1.-min(1.,-1.4*min(vPace.y,0.));dust*=bare_;rim*=bare_; }
      // Small stones lie on it, each with a dark lower side. They tell the eyes how far away the ground is.
      vec2 p=g*3.3,id=floor(p);float r=hash(id+5.5);if(r>.80){vec2 d=(fract(p)-.5-.22*(2.*vec2(hash(id+1.5),hash(id+2.5))-1.))/vec2(1.45,1.);float big=.07+.13*hash(id+8.5),l=length(d),low=length(d-vec2(0.,.03));float a=fwidth(l)+.004;way=mix(way,vShade,.55*(1.-smoothstep(big-a,big+a,low)));way=mix(way,mix(c_slate,vTip,.35+.5*hash(id+4.5)),1.-smoothstep(big*.86-a,big*.86+a,l));}}
    way=mix(way,vShade,.14*step(.70,noise(g*8.+3.)));tint=mix(tint,vShade,.40*rim*(1.-side)*step(.01,vAt.x-1.));tint=mix(tint,way,dust*.88);shade=mix(shade,mix(vShade,vTip,.35),dust*.7);}
    if(vAt.x>600.&&laid+gap>0.){vec3 board=mix(mix(vTip,c_wood,.5),c_slate,.12+.46*own);board=mix(board,mix(vShade,c_ridge,.5),min(.85,.5*rimmed));tint=mix(tint,mix(vShade,c_ridge,.7),.8*gap);shade=mix(shade,shade*.72,gap);tint=mix(tint,board,laid);shade=mix(shade,mix(vShade,board,.38),laid);}
    else if(laid+gap>0.){vec3 slab=mix(mix(c_wood,c_slate,.22+.70*own),c_petal,.22*step(.74,own));slab=mix(slab,vShade,.15*step(.64,noise(g*vec2(9.,3.)+own*40.))+.42*rimmed);tint=mix(tint,mix(c_moss,vShade,.55),.85*gap);tint=mix(tint,slab,laid);shade=mix(shade,mix(vShade,slab,.35),laid);}
    tint=mix(tint,mix(vShade,c_ridge,.45),.72*pressed);shade*=1.-.30*pressed;
    river=smoothstep(.605,.64,wet);bank=smoothstep(.55,.60,wet)*(1.-smoothstep(.615,.65,wet));
  }

  else if(look==8.){                                       // agate: growth rings, one color after another
    float k=vAt.x*46.*vData.y+1.8*fbm(vec2(vAt.y*6.,vAt.x*5.)+vData.x*30.),b=floor(k),h=hash(vec2(b,floor(vData.x*40.)));
    vec3 ring=h<.30?vTint:h<.52?vTip:h<.70?c_petal:h<.86?c_foam:vShade;
    tint=mix(ring,vShade,.65*(1.-smoothstep(.04,.13,abs(fract(k)-.0))));shade=mix(vShade,ring*.45,.4);
  }
  else if(look==10.||look==14.){                           // metal: plates and rivets, bleached above, rust that runs down from every seam, moss on top. iron: the same without plates
    vec2 g=vec2(vAt.y*10.,vAt.x*6.)*vData.y,f=abs(fract(g)-.5),side=normalize(vec2(-n.z,n.x)+1e-4);float across=dot(vP.xz,side);
    float seam=max(smoothstep(.465,.485,f.x),smoothstep(.460,.485,f.y)),wear=fbm(q*.9+5.)+(aged-.5)*(aged<.5?.66:.24),old=fbm(q*2.3+vData.x*20.);
    if(look==14.)seam=0.;
    float rivet=(look==14.?0.:1.)*(1.-smoothstep(.10,.16,length(fract(g*vec2(7.,5.))-.5)))*max(step(.40,f.x)*step(f.x,.455),step(.40,f.y)*step(f.y,.455));
    float run=smoothstep(.50,.74,noise(vec2(across*6.,vP.y*.55+3.)))*smoothstep(.75,-.1,n.y)*smoothstep(.08,.5,aged);
    float rust=clamp(smoothstep(.50,.58,wear)+.75*run*smoothstep(.30,.52,old),0.,1.);
    vec3 red_=mix(mix(c_stain,c_red,.35),c_bark,.25*step(.55,old));
    tint=mix(tint,mix(tint,c_stone,.55),smoothstep(-.1,.8,n.y)*step(.40,old)*smoothstep(.0,.5,aged));tint=mix(tint,red_,.82*rust);shade=mix(shade,mix(red_,c_ink,.55),.7*rust);
    tint=mix(tint,shade,.75*seam);tint=mix(tint,mix(tint,vTip,.5),rivet*(1.-rust));tint=mix(tint,shade,.55*step(.80,noise(q*vec2(9.,21.)))*step(.45,wear));
    float grow=smoothstep(.30,.85,n.y)*smoothstep(.40,.54,fbm(q*1.7+11.)+(aged-.5)*(aged<.5?.7:.3));tint=mix(tint,mix(c_moss,c_mint,.3*step(.6,grain)),.92*grow);shade=mix(shade,c_under,.85*grow);polish=(1.-rust)*(1.-grow);
  }
  else if(look==11.){                                      // veil: skin so thin that its veins show
    vec2 g=vec2(vAt.y*7.,vAt.x*5.)*vData.y+vData.x*9.;g+=.55*vec2(fbm(g*1.3),fbm(g*1.3+9.));
    float cell=abs(noise(g*1.6)-.5),fine=abs(noise(g*4.1+3.)-.5),vein=max(1.-smoothstep(.012,.05,cell),.55*(1.-smoothstep(.01,.05,fine)));
    tint=mix(tint,vShade,.55*vein);tint=mix(tint,vTip,.35*smoothstep(.45,.7,fbm(g*.8+4.)));
  }
  else if(look==16.){                                      // crown: leaves over leaves. grain says how many have room on a meter. When they get smaller than nine pixels, leaves of twice the size take over, first here, then there. So far foliage is as rough as if the same brush had dabbed it
    float cube=1./(vData.y*max(1e-6,-(viewMatrix*vec4(vP,1.)).z*perPixel)),step_=max(0.,floor(log2(9./cube)+.8*(noise(q*.9+3.)-.5)+.5));vec3 turn_;vec4 leaf_=crown(vLocal*vData.y*exp2(-step_)+vData.x*9.,n,turn_);
    if(leaf_.x<0.){tint=mix(tint,shade,.75);shade*=.62;}          // between the leaves it is dark. No hole: the round of distances before this one would not know of it, and what nobody paints stays black and has no distance
    else{vec3 deep_=mix(shade,tint,.42*leaf_.w+.30*smoothstep(.3,1.,leaf_.y));tint=mix(mix(tint,shade,.34*leaf_.z),vTip,.42*leaf_.w*smoothstep(.35,1.,leaf_.y));shade=mix(deep_,shade*.72,.8*(1.-smoothstep(.05,.45,leaf_.y)));n=normalize(n+turn_*.9);}
  }

  // #region light
  float facing=dot(n,sunDir)+.13*(grain-.5);
  float sun=sunlit(vP,n);
  float lit=smoothstep(.0,.09,facing)*sun;                  // in the sun or not, with a soft edge
  float high=smoothstep(.56,.64,facing)*sun;                // the parts that face the sun most
  float sky=.5+.5*n.y;                                      // blue light from above fills the shadow
  vec3 c=mix(shade,tint,.10+.26*smoothstep(.35,.45,sky)+.12*smoothstep(.75,.85,sky));
  c=mix(c,c*c_sky*1.6+shade*.12,.22)*(1.+shadeHue);vec3 sunned=tint*(1.+sunHue);
  c=mix(c,sunned,.86*lit);
  c=mix(c,sunned*1.10+c_sun*.07,.75*high);
  if(look==3.)c=mix(c,tint*vec3(1.05,1.12,.62)+c_sun*.10,.6*smoothstep(.0,.35,-dot(normalize(vN)*sign(dot(normalize(vN),v)),sunDir))*mix(.35,1.,sun)*pow(max(0.,dot(-v,sunDir)),.7));
  if(look==16.&&leafy>0.)c=mix(c,tint*vec3(1.16,1.06,.62)+c_sun*.12,leafy*pow(max(0.,dot(-v,sunDir)),.7)*mix(.35,1.,sun)*(.30+.70*(1.-abs(dot(normalize(vN),v)))));
  if(look==11.){float through=smoothstep(-.05,.45,-dot(n,sunDir))*mix(.45,1.,sun);c=mix(c,tint*1.18+c_sun*.16,.80*through*(.55+.45*pow(max(0.,dot(-v,sunDir)),.6)));c=mix(c,tint,.30);}   // the sun behind it shines through
  // Short strokes where the light turns to shadow, across the form, broken like a pen that skips.
  if(look!=6.&&tone<2.5){
    vec2 h=vec2(q.x*1.4+q.y*.5,q.y*17.+1.5*noise(q*3.));
    float stroke=1.-smoothstep(.10,.20,abs(fract(h.y)-.5));stroke*=step(.40,noise(vec2(h.x*5.,floor(h.y)*3.7)));
    float turn=smoothstep(-.42,-.05,facing)*(1.-smoothstep(.0,.34,facing));
    c=mix(c,c*.42+shade*.12,stroke*turn*.62*(1.-smoothstep(14.,24.,length(eye-vP))));
  }
  if(look==7.||look==9.){                                   // opal and film: the color depends on where you look from
    float w=dot(n,v)*1.9+.9*fbm(q*.9)+vData.x*1.3+(look==9.?time*.05:0.);w=fract(w)*4.;
    vec3 o=w<1.?mix(c_mint,c_petal,w):w<2.?mix(c_petal,c_sun,w-1.):w<3.?mix(c_sun,c_sky,w-2.):mix(c_sky,c_mint,w-3.);
    float edge=pow(1.-max(0.,dot(n,v)),1.6);
    c=mix(c,o*(.55+.5*lit),look==9.?.35+.5*edge:.30+.55*edge);
    c+=c_sun*.55*smoothstep(.93,.97,dot(n,normalize(v+sunDir)))*sun;
  }
  if(river+bank>0.){                                        // running water: sky, body color, and lines that drift
    vec2 g=vP.xz;vec3 up=normalize(mix(n,vec3(0.,1.,0.),.8));
    float a=noise(g*vec2(3.,3.)+vec2(time*.5,-time*.7)),b=noise(g*9.-vec2(time*1.1,time*.6));
    vec3 w=mix(c_water,skyColor(reflect(-v,up)),.38+.35*pow(1.-max(0.,v.y),2.));w=mix(w,c_deep,.25*(1.-sun));
    float fast=smoothstep(.02,.22,1.-normalize(vN).y);              // white water where it is steep, thin ripples where it is flat
    w=mix(w,mix(c_foam,c_sun,.4),.80*fast*step(.56,a*.62+b*.46));
    float rip=noise(vec2(g.x*2.2+time*.12,g.y*11.+time*.25));w=mix(w,mix(c_foam,c_sun,.3),.42*(1.-fast)*step(.80,rip));
    c=mix(c,w,river);c=mix(c,mix(c_foam,c_haze,.6),.8*bank*step(.30,a+.2*b));
  }
  float rim=pow(1.-max(0.,dot(n,v)),3.);
  c+=rim*mix(c_haze,c_sun,.5)*.20*(.3+.7*sky)*(look==6.?.25:1.);
  // #endregion
  float dark=1.-.72*smoothstep(.10,.42,dot(c_sky,vec3(.3,.59,.11)));vec3 lampSum=vec3(0.);float fire_=0.,all_=0.;
  for(int i=0;i<12;i++){vec3 d=lamps[i].xyz-vP;float r=length(d),far_=4.*reaches[i];if(lamps[i].w<=0.||r>far_)continue;
    float w=lamps[i].w*pow(1.-r/far_,2.)*(.35+.65*smoothstep(-.1,.5,dot(n,d/max(r,.01))));lampSum+=lampHues[i]*w*1.5;all_+=w;if(reaches[i]>1.)fire_+=w;}
  vec3 lamps_=.9*lampSum/(1.+.9*dot(lampSum,vec3(.33)))*dark,mine_=vec3(0.);
  // Firelight covers up what color a thing has: even blue sand is orange beside a fire. Light alone can only add, so close to it some of the blue goes away as well.
  if(fire_>0.)c*=mix(vec3(1.),vec3(1.06,.90,.52),.85*fire_/(1.+fire_));
  c+=(mix(tint,vec3(.66),fire_>0.?.6*fire_/all_:0.)*.9+.03)*lampSum/(1.+.9*dot(lampSum,vec3(.33)))*dark;
  //OWN
  vec3 lamp=mix(tint*.95,vTip*1.08,smoothstep(.35,.95,max(0.,dot(n,v))));lamp*=mix(1.,.80,smoothstep(.3,.9,fract(vAt.y*8.+.5)*step(.001,glow)));
  c=mix(c,lamp*(1.+.25*glow),clamp(glow*1.2,0.,1.));
  // #region hint
  // For the printer: how shadows are drawn here, lines that follow the form, how deep in the shadow it is, and where a brush would go.
  vec3 px=dFdx(vP),py=dFdy(vP);float way=tone,w=vAt.y;vec2 gu=vec2(dFdx(vAt.x),dFdy(vAt.x)),gw=vec2(dFdx(vAt.y),dFdy(vAt.y)),pace=vPace;
  float own=paceOf(gw,px,py);if(pace.y>0.&&own>5.*pace.y){w=1.-w*pace.y/own;gw*=-pace.y/own;}      // where a tube closes, across runs from its last corner back to 0. Here it goes on to 1
  float u=vAt.x+.03*sin(6.2832*w);gu+=.1885*cos(6.2832*w)*gw;      // the strokes sway a little. Where across changes fast, this brings them closer together
  if(look==6.){                                              // land has layers in place of these two numbers
    float steep=mix(smoothstep(.20,.34,1.-n.y),smoothstep(10.10,10.34,vPace.y),smoothstep(9.1,9.9,vPace.y)*smoothstep(.05,.35,vPace.x));way=tone>0.?tone:steep>.5?3.:9.;
    vec3 up=normalize(vN),cu=vec3(.10,.55,.07),cw=vec3(.31,.06,.27);u=dot(vP,cu);w=dot(vP,cw);gu=vec2(dFdx(u),dFdy(u));gw=vec2(dFdx(w),dFdy(w));
    pace=vec2(length(cu-dot(cu,up)*up),length(cw-dot(cw,up)*up));
  }
  float wide=-(viewMatrix*vec4(vP,1.)).z*perPixel,close_=look==6.?1.:.5,fu=inPixels(gu,pace.x,wide,close_,px,py),fw=inPixels(gw,pace.y,wide,close_,px,py);
  float afar=1.+widen*smoothstep(35.,190.,wide/perPixel);fu*=afar;fw*=afar;      // on what is far away, the strokes of a place with .strokes() stand farther apart
  float round_=way==4.?0.:ruled(u,fu,w,fw),along_=way==4.||way==5.?ruled(w,fw,u,fu):0.,both=max(along_,round_-.42),lines=way==4.?along_:way==5.?both*min(1.,both+.42):round_;      // crossed strokes: the second direction begins where it is darker
  float deep=mix(1.-.40*sky,clamp(.52-.95*facing,0.,1.),sun)*(1.-.8*glow);
  //DEEP
  outHint=vec4((way+16.*floor(code/512.))/255.,lines,clamp(deep,0.,1.),fract(atan(gw.x,-gw.y)/3.14159+1.));
  // #endregion
  outColor=vec4(air(c,vP),glow*(1.-airAmount(vP))+.34*lowmistAlpha(vP)*far);
  outShape=vec4(pack(normalize((viewMatrix*vec4(n,0.)).xyz)),order>0.?order:vData.x,-(viewMatrix*vec4(vP,1.)).z);
}`
// #endregion

// #region beam
// A shaft of light. It stands where the light lands and always points at the sun. It adds light and hides nothing.
const BEAM = ['in float along,across;out vec3 vP,vN;out vec2 vAt;out vec3 vC;in vec4 iA,iB,iC;in vec3 iTint;uniform vec3 sunDir;\nvoid main(){vec3 s=vec3(length(vec3(iA.x,iB.x,iC.x)),length(vec3(iA.y,iB.y,iC.y)),length(vec3(iA.z,iB.z,iC.z))),x=normalize(cross(sunDir,vec3(.31,0.,.95))),z=cross(x,sunDir),q=position*s;vP=vec3(iA.w,iB.w,iC.w)+x*q.x+sunDir*q.y+z*q.z;vN=normalize(x*normal.x+z*normal.z);vAt=vec2(along,across);vC=iTint;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
  SHARED + `layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec3 vP,vN,vC;in vec2 vAt;
void main(){
  vec3 v=normalize(eye-vP);float soft=pow(abs(dot(normalize(vN),v)),1.7),ends=smoothstep(.0,.10,vAt.x)*smoothstep(1.,.45,vAt.x);
  float dust=.55+.45*noise(vec2(vAt.y*8.+time*.03,vAt.x*3.-time*.04))+.5*step(.90,noise(vP.xy*5.+vP.z*3.+vec2(time*.1,-time*.13)))*step(.55,noise(vP.zy*7.-time*.1));
  outColor=vec4(vC*soft*ends*dust*(1.-.6*airAmount(vP))*sunPower,1.);outShape=outHint=vec4(0.);
}`]
// #endregion

// #region glass
// Glass: the sky in it where one looks along the surface, a bright window on the side of the sun, and a line at its edge. What stands behind it shows through.
const GLASS = SHARED + `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw;flat in vec4 vData;
void main(){
  vec3 n=normalize(vN),v=normalize(eye-vP);if(dot(n,v)<0.)n=-n;
  float f=dot(n,v),rim=pow(1.-f,2.4),day=.35+.65*smoothstep(.05,.45,dot(c_sky,vec3(.3,.59,.11)));
  vec3 r=reflect(-v,n),c=mix(vTint,skyColor(normalize(vec3(r.x,abs(r.y)+.08,r.z))),.65);
  float a=.05+.42*rim;
  float side=dot(normalize(vec3(n.x,0.,n.z)+1e-4),normalize(cross(vec3(0.,1.,0.),v)))*sign(dot(sunDir,cross(vec3(0.,1.,0.),v))+1e-4);     // -1 to 1 across the glass, towards the sun
  float shine=smoothstep(.52,.56,side)*(1.-smoothstep(.70,.74,side))+.6*smoothstep(.80,.83,side)*(1.-smoothstep(.86,.89,side));
  shine*=smoothstep(.10,.16,vRaw.x)*(1.-smoothstep(.80,.88,vRaw.x))*(1.-smoothstep(.55,.95,abs(n.y)));
  c=mix(c,mix(c_light,c_haze,.5),shine);a=max(a,.62*shine*day);
  float line=1.-smoothstep(.13,.20,f);c=mix(c,mix(vShade,c_ink,.6),line);a=max(a,.75*line);
  outColor=vec4(air(c,vP),a*(1.-.7*airAmount(vP)));outShape=outHint=vec4(0.);
}`
// The edge of the glass, half a pen stroke wide, is a solid thing, so that the printer draws its outline. Close to the edge, f grows with the
// root of the distance, so f / (2 * how much it grows in a pixel) is the distance in pixels.
const RIM = SHARED + `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec3 vP,vN,vTint,vShade,vTip,vLocal;in vec2 vRaw;flat in vec4 vData;
void main(){
  vec3 n=normalize(vN);float f=abs(dot(n,normalize(eye-vP)));if(f>.5||f/(2.*max(fwidth(f),1e-5))>.5*gap)discard;
  outColor=vec4(air(mix(vShade,c_ink,.6),vP),0.);outShape=vec4(pack(normalize((viewMatrix*vec4(n,0.)).xyz)),vData.x,-(viewMatrix*vec4(vP,1.)).z);outHint=vec4(8./255.,0.,0.,0.);
}`
// #endregion

const SKY = SHARED + `
//SKY
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec3 ray;uniform float skyline,rise;
float ridge(float a,float f,float s){float h=fbm(vec2(a*f+s,s));float spike=pow(noise(vec2(a*f*5.+s*3.,7.)),5.);return h*.75+spike*.55;}
void main(){
  vec3 d=normalize(ray),c=skyColor(d);float glow=0.;
  if(far>.5){
    float night=1.-smoothstep(.08,.25,dot(c_sky,vec3(.3,.6,.1)));
    vec2 st=d.xz/max(d.y+.16,.03);
    vec2 cell=floor(st*70.);float star=hash(cell);float tw=.6+.4*sin(time*2.+star*90.);
    c+=night*c_sun*step(.985,star)*tw*(1.-smoothstep(.05,.22,length(fract(st*70.)-.5)))*smoothstep(.1,.3,d.y);
    if(starry>0.)for(int i=0;i<2;i++){                       // a clear night: more of them, a few of them large, and they reach down to the horizon
      float many=i==0?34.:115.;vec2 at=floor(st*many),off=vec2(hash(at+3.1),hash(at+7.7))*.5-.25;float who=hash(at+19.);
      c+=night*starry*mix(c_sun,c_light,hash(at+5.))*step(i==0?.972:.93,who)*(.65+.35*sin(time*1.3+who*400.))*(1.-smoothstep(.02,i==0?.10:.2,length(fract(st*many)-.5-off)))*smoothstep(.03,.14,d.y)*(i==0?1.:.5);
    }
    float r=acos(clamp(dot(d,sunDir),-1.,1.));
    float disc=(1.-smoothstep(.074,.076,r))*sunPower;c=mix(c,c_sun*1.05,disc);glow=disc*.55;
    c=mix(c,c_sun,.5*(1.-smoothstep(.001,.0028,abs(r-.094)))*(1.-night*.4)*sunPower);
    if(planet.w>.0){                                         // a planet that hangs there by day and night
      vec3 e=normalize(planet.xyz),rx=normalize(cross(e,vec3(0.,1.,0.))),uy=cross(rx,e);vec2 u=vec2(dot(d,rx),dot(d,uy))/planet.w;
      if(dot(d,e)>0.){float c0=cos(.42),s0=sin(.42);u=mat2(c0,-s0,s0,c0)*u;float r0=length(u),ringR=length(vec2(u.x,u.y*4.2));
        float body=1.-smoothstep(.99,1.01,r0);float band=fbm(vec2(u.y*5.+.5*sin(u.x*2.),3.));
        vec3 pc=mix(mix(c_petal,c_haze,.45),mix(c_sky,c_petal,.45),step(.5,band));pc=mix(pc,c_flower,.28*step(.66,band));
        float day=smoothstep(-.35,.45,dot(normalize(vec2(u.x,u.y)+1e-4)*min(r0,1.),normalize(vec2(-.7,.6))));pc=mix(mix(c_sky,pc,.25),pc,day);
        float ring=ringed*step(1.35,ringR)*step(ringR,2.25)*(.55+.45*step(.35,noise(vec2(ringR*14.,2.))));ring*=(r0>1.||u.y<0.)?1.:0.;
        c=mix(c,mix(c,pc,.93),body*(1.-disc));c=mix(c,mix(c_sun,c_petal,.45),ring*.80);
        c=mix(c,mix(c,c_range,.5),(1.-smoothstep(.006,.022,abs(r0-1.)))*(1.-ring)*.6);}
    }
    float w=time*.006;                                       // clouds: long flat brush strokes
    float b=fbm(st*vec2(.55,2.3)+vec2(w,0.))+.35*noise(st*vec2(3.,11.)+w*4.);
    float cloud=smoothstep(.62,.66,b)*smoothstep(.03,.2,d.y);
    c=mix(c,mix(c_haze,c_sun,.4),cloud*mix(.55,.13,night)*(1.-disc)*(1.-.9*starry));
    c=mix(c,mix(c_sky,c_far,.5),smoothstep(.76,.79,b)*.35*smoothstep(.05,.2,d.y)*(1.-disc)*(1.-.9*starry));
    float a=atan(d.x,-d.z),e=d.y;                            // three rows of far hills, each paler than the next
    float back=a-sign(a)*6.28319,seam=.5*smoothstep(2.4,3.14159,abs(a));      // behind the usual camera the row closes: both ends go over into each other
    for(int i=0;i<3;i++){float k=float(i);
      float some=step(.001,rise),in_=0.,steep=(.150-.045*k)*rise;                                     // hills: 0 leaves the horizon to the sea
      float cells=7.+4.*k,ca=a*cells+k*3.7,id=floor(ca)+skySeed*7.,fx=fract(ca)-.5,g0=hash(vec2(id,k+2.))*step(abs(a),3.14159-1.5/cells);   // giant growths stand along each row
      if(skyline>.01&&g0>.45){
        float tall=(.10+.19*hash(vec2(id,k+9.)))*(1.-.22*k)*min(1.,skyline),lean=(hash(vec2(id,4.))-.5)*.5,y=e/tall,cx=(fx-lean*y*y*.5)/cells*6.2831/ .9,wide=tall*(.21+.15*hash(vec2(id,6.)));
        float stem=step(abs(cx),wide*(.20+.30*pow(1.-clamp(y,0.,1.),3.)))*step(e,tall);
        float kind=hash(vec2(id,8.)),top2;vec2 cp=vec2(cx,e-tall);
        if(kind<.36)top2=step(length(cp/vec2(wide*1.9,wide*.62)),1.)*step(-wide*.10,cp.y);          // a cap
        else if(kind<.50)top2=step(abs(length(cp-vec2(wide*.9,0.))-wide*.9),wide*.24)*step(-wide*.8,cp.y+cp.x*.2);   // a curl
        else if(kind<.74){float b=length(cp/vec2(wide*1.1,wide*1.3));top2=step(b,1.);for(int j=0;j<2;j++){vec2 o2=cp-vec2((float(j)*2.-1.)*wide*1.5,-wide*(1.3+float(j)*.8));top2=max(top2,step(length(o2),wide*.72));}}   // bulbs
        else {top2=0.;for(int j=0;j<6;j++){float jj=float(j);vec2 o3=vec2(cx,e-tall*(1.-.15*jj));top2=max(top2,step(length(o3/vec2(wide*(.45+.32*jj),wide*.17)),1.));}}   // discs
        in_=max(stem,top2);
      }
      if(in_<=0.&&e>1.3*steep+.014)continue;                 // a ridge is never higher than 1.3, so there is nothing of this row up here
      float top=steep*mix(ridge(a,2.2+k*1.3,11.+k*5.+skySeed),ridge(back,2.2+k*1.3,11.+k*5.+skySeed),seam)+.012;
      in_=max(in_,some*(1.-smoothstep(top-.0015,top+.0015,e)));
      vec3 h=mix(c_haze,mix(c_far,c_range,.15+.22*k),.40+.22*k);
      h=mix(h,c_haze,.55*smoothstep(top,-.02,e));
      c=mix(c,mix(h,h*.94+c_haze*.05,smoothstep(top,top+.2,e)),in_);glow*=1.-in_;c=mix(c,h*.72,some*.35*(1.-smoothstep(.0,.0018,abs(e-top))));
    }
  }else{float g=length(gl_FragCoord.xy*0.);c=mix(mix(c_haze,c_far,.30),mix(c_sky,c_haze,.45),smoothstep(-.3,.6,d.y))+g;}
  //OWN
  outColor=vec4(c,glow);outShape=vec4(0.,0.,0.,1000.);outHint=vec4(1./255.,0.,0.,.02);
}`

const WATER = SHARED + `
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in vec3 vP;
uniform highp sampler2D reflection,landMap;uniform mat4 mirrorView,viewMatrix;uniform float landSize,hasLand;uniform vec2 landAt;uniform vec3 focus;uniform highp sampler2D under;
in vec4 vSeen;
//WATER
void main(){
  vec2 w=vP.xz;float t=time*.35;
  float a=noise(vec2(w.x*1.1+t*.3,w.y*5.+t)),b=noise(w*vec2(2.7,14.)-vec2(t*.6,t*1.3));
  vec2 bend=vec2(a+.4*b-.7,b-.5);
  vec4 h=mirrorView*vec4(vP,1.);vec2 uv=h.xy/h.w*.5+.5;
  vec3 refl=texture(reflection,clamp(uv+bend*vec2(.030,.012),.002,.998)).rgb;
  vec2 lu=(w-landAt)/landSize+.5;float deep=6.;
  if(hasLand>1.5){vec2 a=abs(w-focus.xz);if(max(a.x,a.y)<landSize*.5-17.)deep=waterY-texture(landMap,w/landSize).r;}      // an endless land: the map repeats, and its squares are filled again on the way
  else if(hasLand>.5&&max(abs(lu.x-.5),abs(lu.y-.5))<.5)deep=waterY-texture(landMap,lu).r;
  vec3 v=normalize(eye-vP);float f=pow(1.-max(0.,v.y),2.2);
  vec3 body=mix(mix(c_foam,c_mint,.35),c_water,smoothstep(.0,.45,deep));body=mix(body,c_deep,smoothstep(.5,2.2,deep)*.7);
  vec3 c=mix(body,refl,clamp(.22+.72*f,0.,.9));
  float streak=smoothstep(.70,.74,a*.6+b*.5);c=mix(c,mix(c_foam,c_sun,.35),.30*streak*(.4+.6*f));
  float s=max(0.,dot(normalize(vec3(bend.x*.25,1.,bend.y*.2)),normalize(v+sunDir)));c+=c_sun*.55*smoothstep(.988,.996,s)*sunPower;
  float shore=deep+.05*sin(time*.9+w.x*1.3+w.y)+.10*(fbm(w*2.2+t*.4)-.5);
  float foam=1.-smoothstep(.02,.045,abs(shore-.05));foam=max(foam,.7*(1.-smoothstep(.008,.022,abs(shore-.17)))*step(.42,noise(w*3.+t)));foam=max(foam,.45*(1.-smoothstep(.006,.016,abs(shore-.33)))*step(.55,noise(w*2.4-t)));
  c=mix(c,mix(c_foam,c_haze,.7),.85*foam*hasLand);
  //OWN
  outColor=vec4(air(c,vP),.34*lowmistAlpha(vP)*far);
  outShape=vec4(pack(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),.013,-(viewMatrix*vec4(vP,1.)).z);
  float flow_=gl_FragCoord.y/gap*.42+2.6*bend.x+1.4*bend.y;outHint=vec4(3./255.,clamp(1.-2.*abs(fract(flow_)-.5)-.45*noise(vec2(gl_FragCoord.x/(gap*9.),floor(flow_)*5.)),0.,1.),.45,.02);
}`

export const WORDS = { NOISE, SHARED, SURFACE, SKY }         // paths.js takes the marks and the sky from here
const SCREEN = `out vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`
// Bright things only: what glows, and the sun.
const BRIGHT = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors;uniform vec2 texel;uniform float amount;
void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 c=texture(colors,xy+texel*(vec2(i&1,i>>1)*2.-1.));if(!(c.r>=0.&&c.g>=0.&&c.b>=0.&&c.a>=0.))continue;c=min(c,vec4(8.));s+=vec4(c.rgb*c.a,c.a);}o=s*.2*amount;}`
const BLUR = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors;uniform vec2 dir;
void main(){vec4 s=vec4(0.);float t=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/22.);s+=w*texture(colors,xy+dir*float(i));t+=w;}o=s/t;}`
// One of the hidden pictures for people. how: 1 for the map of the sun, 2 for the distances from the eye, then the range in meters.
const SHOW = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors;uniform vec3 how;
void main(){vec4 c=texture(colors,xy);float v=how.x>1.5?c.w:1.+89.*c.r;o=how.x>.5?vec4(vec3(pow(1.-clamp((v-how.y)/how.z,0.,1.),1.2)),1.):vec4(pow(max(c.rgb,0.),vec3(1./2.2)),1.);}`
// One pixel of a picture, to be read back.
// Another look at the hidden pictures: how 0 shows the colors, 1 the directions, 2 the distance, and 3 and 4 a color for every number.
const PEEK = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors,shapes;uniform float how;
vec3 unpack(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
vec3 some(float n){return .52+.44*cos(6.28318*(fract(vec3(n*.61803,n*.61803+.33,n*.61803+.67))));}
void main(){vec4 c=texture(colors,xy),s=texture(shapes,xy);bool sky=s.w>900.;vec3 n=sky?vec3(0.,0.,1.):unpack(s.xy),v=c.rgb;
  if(how>.5)v=sky?vec3(.96,.95,.9):.5+.5*n;
  if(how>1.5){float d=log2(max(s.w,.25));v=sky?vec3(1.):mix(vec3(.11,.09,.25),vec3(1.,.9,.7),clamp((d+1.)/9.,0.,1.))*(.84+.16*step(.5,fract(d*2.)));}
  if(how>2.5)v=sky?vec3(.1,.08,.2):some(how>3.5?s.z:floor(s.z*7919.))*(.5+.5*max(0.,dot(n,normalize(vec3(-.3,.7,.6)))));
  o=vec4(v,1.);}`
const ONE = `precision highp float;out vec4 o;uniform highp sampler2D colors;uniform vec2 at;void main(){o=texture(colors,at);}`
// Beams: every pixel walks to the sun and counts how much open sky there is on its way. What lies near the sun counts most, and narrow says how much more.
// With most, the brightness of the beams has a limit.
const SHAFTS = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors,shapes;uniform vec2 sun;uniform float amount,narrow,most;
void main(){float s=0.;vec2 d=(sun-xy)/34.,p=xy;float w=1.;for(int i=0;i<34;i++){p+=d;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)break;float z=texture(shapes,p).w,r=length((p-sun)*vec2(1.6,1.));s+=w*step(500.,z)*exp(-r*narrow);w*=.965;}float v=s/34.*amount;o=vec4(most>0.?most*(1.-exp(-v/most)):v);}`
// #region ink
const INK = SHARED + `
in vec2 xy;out vec4 o;uniform highp sampler2D colors,shapes,hints,bloom,shafts;uniform vec2 size,tanHalf;uniform float nib,corners,bright;
//PEN
${STROKE}
vec3 where(vec2 u,float z){return vec3((u*2.-1.)*tanHalf*z,-z);}
void main(){
  vec4 base=texture(colors,xy),s=texture(shapes,xy);float z=s.w;
  vec3 n=unpack(s.xy),p=where(xy,z);vec3 c=base.rgb;
  bool sky=z>500.;
  vec2 wob=(vec2(noise(gl_FragCoord.xy/19.),noise(gl_FragCoord.xy/19.+40.))-.5)*1.1;
  float line=0.,crease=0.,shut=0.;
  vec3 pen=penOf(s);                                          // from the press: how wide the pen is, how dark it draws, and how strong the strokes in the shadows are
  float thick=nib*pen.x*(.75+.5*noise(gl_FragCoord.xy/47.));
  if(!sky)for(int i=0;i<8;i++){                               // the sky is never the nearer side
    float a=float(i)*.7854;vec2 u=xy+(vec2(cos(a),sin(a))*thick+wob*.35)/size;
    vec4 t=texture(shapes,u);float zt=t.w;
    if(zt>z+.0001||t.z==s.z){                                 // draw on the nearer side only
      float gap=sky?0.:abs(dot(n,where(u,min(zt,400.))-p))/(.02+z*.012);
      line+=smoothstep(.8,2.2,gap)*step(z,zt);
      if(t.z!=s.z&&zt<500.)line+=.8*step(z,zt);
      if(t.z==s.z&&!sky)crease+=smoothstep(.10,.42,1.-dot(n,unpack(t.xy)));
    }
  }
  if(!sky&&s.z!=.013){                                        // corners and contacts are darker: count what rises above the surface
    float turn=hash(gl_FragCoord.xy)*6.283,reach=.55/(z*tanHalf.y*2.);
    for(int i=0;i<12;i++){float r=(float(i)+.6)/12.,a=turn+float(i)*2.4;vec2 u=xy+vec2(cos(a),sin(a))*r*reach*vec2(size.y/size.x,1.);
      vec3 q=where(u,texture(shapes,u).w)-p;float d2=dot(q,q);shut+=max(0.,dot(n,q)-.02-.004*z)/(d2+.03)*step(d2,.7);}
    shut=1.-exp(-shut*.085);
  }
  float a=sky?0.:airAmount(eye-vec3(0.,0.,z));
  vec3 dark=mix(c*c*.42,c*c_deep*1.5,.4);c=mix(c,dark,.72*corners*shut*(1.-a)*(1.-base.a));
  vec4 hint=texture(hints,xy);
  if(pen.z>.0){                                           // colored strokes in the shadow, the way that each surface asks for
    float code=floor(hint.r*255.+.5),way=mod(code,16.),more=floor(code/16.);more=(more>7.5?more-16.:more)/7.;
    float t=clamp(hint.b+.5*more+.5*shut,0.,1.),mark=0.;
    if(way>2.5&&way<5.5)mark=stroked(.41*pow(t,1.7),xy,hint.g);
    else if(way>5.5&&way<6.5||way>8.5)mark=loose(gl_FragCoord.xy,gap*.8,t*(way>8.5?.38:.55));
    else if(way>6.5&&way<7.5)mark=1.3*smoothstep(.50,.62,t);
    c=mix(c,mix(c*.38,c*c_ink*2.2,.35),min(1.,mark*.62*pen.z)*(1.-smoothstep(.0,.7,a))*(1.-base.a));
  }
  float w=clamp(max(line*.42,crease*.17),0.,1.)*pen.y*(1.-.80*smoothstep(.1,.9,a))*(1.-.6*base.a);
  if(abs(s.z-.033)<.004)w*=1.-.9*smoothstep(3.,10.,z);        // a meadow (../luma/vast.js): from farther away its blades are thinner than their outlines, and nothing but ink would be left
  c=mix(c,mix(c*.16,c_ink,.55),w*.88);
  c+=texture(bloom,xy).rgb*.95;
  c+=mix(c_sun,c_haze,.3)*texture(shafts,xy).r;
  o=vec4(pow(max(c*bright,0.),vec3(1./2.2)),clamp(line*.42,0.,1.)*(1.-.8*smoothstep(.1,.9,a)));
}`
// #endregion
// How light the picture is on average, how much that varies, and how much it leans towards the spot color. The last level of this small texture's mipmaps is one pixel with all three.
const METER = `precision highp float;in vec2 xy;out vec4 o;uniform highp sampler2D colors;uniform vec3 spot;
void main(){vec3 s=vec3(0.),sp=normalize(spot-dot(spot,vec3(.3,.59,.11)));for(int i=0;i<16;i++){vec3 c=texture(colors,xy+(vec2(i&3,i>>2)-1.5)/128.).rgb;float l=dot(c,vec3(.3,.59,.11));s+=vec3(l,l*l,max(0.,dot(c-l,sp)));}o=vec4(s/16.,1.);}`
export const STYLES = ['ink', 'paint', 'manga']
// Each print has one slider, from 0 to 1: how heavy the lines are, how large the brush is, how early the dots begin.
export const AMOUNTS = Object.fromEntries(STYLES.map(n => [n, prints[n].state.slider]))

// ---------------------------------------------------------------- one renderer for the page

let gl, quad, flatCamera, sunMap, sunOwner, targets = {}
const uni = value => ({ value })
function renderer() {
  if (gl) return gl
  gl = new T.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' })
  gl.outputColorSpace = T.LinearSRGBColorSpace
  gl.autoClear = false
  flatCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  sunMap = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType) })
  return gl
}
const half = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }
// The hidden picture that the scene is drawn into: colors, then directions, copies and distances, then hints for the printer.
function hidden(w, h) {
  const main = new T.WebGLMultipleRenderTargets(w, h, 3, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false })
  main.texture[1].type = T.FloatType; main.texture[2].type = T.UnsignedByteType; main.texture[0].minFilter = main.texture[0].magFilter = T.LinearFilter
  return main
}
function buffers(w, h) {
  const key = w + 'x' + h
  if (targets[key]) return targets[key]
  for (const k in targets) if (Object.keys(targets).length > 2) { for (const n of ['main', 'mirror', 'under_', 'a', 'b', 'shafts', 'print', 'meter']) targets[k][n]?.dispose(); delete targets[k] }
  const main = hidden(w, h)
  const q = [Math.ceil(w / 4), Math.ceil(h / 4)]
  return targets[key] = {
    main, mirror: new T.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { ...half, depthBuffer: true }),
    get under() { return this.under_ ??= new T.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { ...half, depthBuffer: true }) },          // what lies below the surface, only for a water that asks for it
    a: new T.WebGLRenderTarget(...q, half), b: new T.WebGLRenderTarget(...q, half), shafts: new T.WebGLRenderTarget(...q, half),
    print: new T.WebGLRenderTarget(w, h, { ...half, type: T.UnsignedByteType }),
    meter: new T.WebGLRenderTarget(32, 32, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: true }),
  }
}
// A map of heights in which the card finds a height between two points. Many phones can do this only with numbers of 16 bits, so there each height is rounded.
const heightMap = (N, data, wrap) => {
  const exact = gl.extensions.get('OES_texture_float_linear'), round = exact ? y => y : T.DataUtils.toHalfFloat
  const map = new T.DataTexture(exact ? data : Uint16Array.from(data, round), N, N, T.RedFormat, exact ? T.FloatType : T.HalfFloatType, undefined, wrap, wrap)
  map.minFilter = map.magFilter = T.LinearFilter; return Object.assign(map, { round })
}
// What is transparent changes only the colors, never the second and the third hidden picture. So these are closed while it is drawn: the second holds numbers
// so exact that most phones cannot mix into it, and they would leave out every beam, every glass and all motes.
const narrow = (r, scene, camera, geometry, material) => { if (material.transparent && r.getRenderTarget()?.isWebGLMultipleRenderTargets) { const c = r.getContext(); c.drawBuffers([c.COLOR_ATTACHMENT0, c.NONE, c.NONE]); narrow.on = true } }
const widen = r => { if (narrow.on) { const c = r.getContext(); c.drawBuffers([c.COLOR_ATTACHMENT0, c.COLOR_ATTACHMENT1, c.COLOR_ATTACHMENT2]); narrow.on = false } }
const sheer = mesh => Object.assign(mesh, { onBeforeRender: narrow, onAfterRender: widen })
// Fill a picture with a program. Lists are copied into the vectors that the program already has.
const pass = (material, target, values) => { for (const k in values) { const v = material.uniforms[k]; if (!v) continue; v.value?.set && Array.isArray(values[k]) ? v.value.set(...values[k]) : v.value = values[k] } quad.material = material; gl.setRenderTarget(target); gl.render(quad, flatCamera) }
// For whoever makes the programs of a picture beforehand (ready). ask: the card begins with the program that a thing needs, and nobody waits for it. held: the pictures from which the program reads at this moment.
const ask = ({ thing, material, scene, camera, target }) => {
  const usual = thing.material; thing.material = material
  try { gl.compile({ traverse: f => f(thing), traverseVisible() {} }, camera, scene) } finally { thing.material = usual }
  return { thing, material, camera, target, program: gl.properties.get(material).currentProgram, held: Object.values(material.uniforms ?? {}).filter(u => u.value?.isTexture).map(u => [u, u.value]) }
}
// useOnce: one triangle of the thing in one pixel. Some cards and browsers do a part of their work only when a program is used for the first time.
const useOnce = ({ thing, material, camera, target, held }) => {
  const g = thing.geometry, { start, count } = g.drawRange, many = g.instanceCount, usual = { material: thing.material, visible: thing.visible, frustumCulled: thing.frustumCulled }, now = held.map(([u]) => u.value)
  Object.assign(thing, { material, visible: true, frustumCulled: false }); g.setDrawRange(0, 3); if (many !== undefined) g.instanceCount = 1; held.forEach(([u, v]) => { u.value = v })
  gl.setRenderTarget(target); gl.state.viewport(DOT)
  try { gl.render(thing, camera) } finally { Object.assign(thing, usual); g.setDrawRange(start, count); if (many !== undefined) g.instanceCount = many; held.forEach(([u], i) => { u.value = now[i] }) }
}, DOT = new T.Vector4(0, 0, 1, 1)
const sheets = new Map()                                      // the programs that presses have written
const screenPass = (fragmentShader, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: SCREEN, fragmentShader, uniforms, depthTest: false, depthWrite: false })

export { renderer, buffers, hidden, pass, screenPass, tallOf }                 // for lightbox.js, which develops pictures of true light in the same buffers

// ---------------------------------------------------------------- the stage

const slid = (m, d) => d ? m.map((v, i) => i > 11 && i < 15 ? v + d[i - 12] : v) : m
export class Stage {
  static sieves = true                                        // false: every copy is drawn, whether somebody can see it or not
  static skip = new Set()                                     // for stats.js: parts of a picture that are left out, 'shadows', 'mirror' or 'glow', to see how long they take
  static ordered = true                                       // false: draw in the order of the scene, as before. Same picture, more work (test/pixels.mjs)
  static fine = 1                                             // how fine everything that has grown is drawn, and how far small things reach: 1 is usual, .5 for a slow computer (lab.js)
  static peek = null                                          // for stats.js: another look at the hidden pictures, such as 'triangles' or 'orders'
  static get card() { renderer(); return gl }                 // the renderer that all stages share
  constructor(settings) {
    renderer()
    this.scene = new T.Scene()
    this.land = new T.Group(); this.copies = new T.Group(); this.scene.add(this.land, this.copies)
    this.camera = new T.PerspectiveCamera(40, 1.6, .08, 220)
    this.mirrorCamera = new T.PerspectiveCamera()
    this.sunCamera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 90)
    this.meshes = new Map(); this.time = 0; this.dirtyShadow = true; this.beating_ = 0
    const U = this.U = {
      ...Object.fromEntries(NAMES.map(n => ['c_' + n, uni(new T.Vector3())])),
      time: uni(0), mist: uni(1), wider: uni(1), wind: uni(1), windTurn: uni(new T.Vector2(1, 0)), windLean: uni(new T.Vector2()), unlined: uni(0), far: uni(1), waterY: uni(-99), gap: uni(4), perPixel: uni(.002), widen: uni(0), sunDir: uni(new T.Vector3(0, 1, 0)), eye: uni(new T.Vector3()),
      lamps: uni(Array.from({ length: 12 }, () => new T.Vector4(0, 0, 0, 0))), reaches: uni(new Float32Array(12).fill(1)), lampHues: uni(Array.from({ length: 12 }, () => new T.Vector3(1, .7, .3))), lampColor: uni(new T.Vector3(1, .7, .3)), steps: uni(Array.from({ length: 24 }, () => new T.Vector3())), tread: uni(0), planet: uni(new T.Vector4()), ringed: uni(1), skySeed: uni(0), sunPower: uni(1), sunHue: uni(new T.Vector3()), shadeHue: uni(new T.Vector3()), dusk: uni(new T.Vector4()), halo: uni(new T.Vector2()), leafy: uni(0), clouds: uni(0), starry: uni(0), canopy: uni(0), lowmist: uni(0), pond: uni(Array.from({ length: 16 }, () => new T.Vector4())), clearings: uni(Array.from({ length: 8 }, () => new T.Vector4())), ridge: uni(null), ridgeAt: uni(new T.Vector4()), shadowMap: uni(sunMap.depthTexture), sunView: uni(new T.Matrix4()), mirror: uni(0), order: uni(0), usual: uni(Array(16).fill(1)), focus: uni(new T.Vector3()), shadowing: uni(new T.Vector3(1, 1, 0)), skyline: uni(1), rise: uni(1),
    }
    // tailor(): a kind of stage that has other wishes changes the programs here, before they are built (../luma/eyes.js).
    const common = this.common = { glslVersion: T.GLSL3, side: T.DoubleSide }
    this.surface = new T.ShaderMaterial({ ...common, uniforms: U, vertexShader: VERTEX, fragmentShader: this.tailor(SURFACE.replace('uniform mat4 sunView,viewMatrix;', 'uniform mat4 sunView;')) })
    this.beam = new T.ShaderMaterial({ ...common, uniforms: U, vertexShader: BEAM[0], fragmentShader: this.tailor(BEAM[1]), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })
    this.glass = new T.ShaderMaterial({ ...common, uniforms: U, vertexShader: VERTEX, fragmentShader: this.tailor(GLASS), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })
    this.rim = new T.ShaderMaterial({ ...common, uniforms: U, vertexShader: VERTEX, fragmentShader: this.tailor(RIM) })
    for (const m of [this.surface, this.glass, this.rim]) m.defaultAttributeValues = { hue: [0, 0, 0] }          // what a mesh without such colors gives
    this.depth = new T.ShaderMaterial({ ...common, uniforms: U, vertexShader: `in float along;${PLACE}void main(){gl_Position=projectionMatrix*viewMatrix*vec4(placed(position,along),1.);}`, fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}', colorWrite: false })
    const sky = this.heaven = new T.Mesh(new T.SphereGeometry(100, 32, 20), new T.ShaderMaterial({ ...common, uniforms: U, depthWrite: false, fragmentShader: this.tailor(SKY), vertexShader: 'out vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.9999999;}' }))
    sky.frustumCulled = false; this.scene.add(sky)
    this.waterU = { ...U, reflection: uni(null), mirrorView: uni(new T.Matrix4()), landMap: uni(null), landSize: uni(40), landAt: uni(new T.Vector2()), hasLand: uni(0), under: uni(null) }
    this.water = new T.Mesh(new T.CircleGeometry(95, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ ...common, uniforms: this.waterU, fragmentShader: this.tailor(WATER.replace('uniform mat4 mirrorView,viewMatrix;', 'uniform mat4 mirrorView;')), vertexShader: 'out vec3 vP;out vec4 vSeen;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=vSeen=projectionMatrix*viewMatrix*p;}' }))
    this.water.frustumCulled = false; this.water.visible = false; this.scene.add(this.water)
    this.motes = this.makeMotes(); this.scene.add(this.motes)
    // The same depths for a camera below the water, which must not see what lies under it.
    this.depthAbove = new T.ShaderMaterial({ ...common, uniforms: U, colorWrite: false, vertexShader: this.depth.vertexShader.replace('void main(){', 'uniform float waterY;out float low_;void main(){low_=waterY-.02-placed(position,along).y;'), fragmentShader: 'precision highp float;in float low_;out vec4 o;void main(){if(low_>0.)discard;o=vec4(1.);}' })
    this.passes = {
      bright: screenPass(BRIGHT, { colors: uni(null), texel: uni(new T.Vector2()), amount: uni(1) }),
      blur: screenPass(BLUR, { colors: uni(null), dir: uni(new T.Vector2()) }),
      shafts: screenPass(SHAFTS, { colors: uni(null), shapes: uni(null), sun: uni(new T.Vector2()), amount: uni(0), narrow: uni(3.4), most: uni(0) }),
      meter: screenPass(METER, { colors: uni(null), spot: uni(new T.Vector3()) }), show: screenPass(SHOW, { colors: uni(null), how: uni(new T.Vector3()) }), one: screenPass(ONE, { colors: uni(null), at: uni(new T.Vector2()) }),
    }
    this.grown = Object.fromEntries(['giant', 'tree', 'bush', 'herb', 'cover', 'hanging', 'rock'].map(n => [n, 1])); this.looking = null          // for whoever wants to show how it works: how far each size has grown, and another look at everything: 'forms', 'cells', 'layers' or 'regions'
    this.looks = new Looks(); U.colorsOf = this.looks.colors; this.planted = null; this.poured = null          // the colors of everything that was cast, what has grown here, and the casts that somebody has placed
    this.pens = new Map()                                      // one for each program that a press has written
    this.usual = { surface: this.surface, beam: this.beam, glass: this.glass, rim: this.rim, water: this.water.material, sky: sky.material }; this.words = ''; this.rework = t => t; this.mine = {}
    this.orbit = { turn: 0, tilt: 0, zoom: 1 }; this.eyes = null          // eyes: { from, look, lens } of a visitor, or null
    // For a stage that draws the same moment for two eyes (../luma/eyes.js). paper: print into this target, and leave the canvas alone. both: a camera that sees
    // what either eye sees, so that what is out of sight is found only once. metered: the light was measured already, so that both eyes are printed equally light.
    this.paper = this.both = null; this.metered = false; this.tiny ??= 0          // tiny: the smallest radius, in radians, that a copy may appear with before it is left out
    this.set(settings)
  }

  // The session tells the stage which copies come and go.
  get session() { return this.running }
  set session(s) { this.running = s; if (s) { s.audience = this; s.aside = this.planted?.thicket.solid ? (x, z, room, y) => this.aside(x, z, room, y) : null; s.budget = this.settings.budget } }

  // source is the place as it was written, with its lambdas. settings is what it is at this moment.
  set(settings) {
    this.view = null; this.walked = this.reached = 0
    if (kindOf(settings.state.style) === 'press') engrave(settings.state.style)          // a mistake in a press is reported before anything is drawn
    const source = this.source = settings.state, s = this.settings = early(source), U = this.U, name = typeof source.palette === 'string' ? source.palette : 'a day'
    this.turning = changes(source) || !!source.regions; this.mixture = null
    this.own(); this.weather('soon')
    const [slack, soft, cells] = s.shadows; U.shadowing.value.set(slack / .14, soft === null ? 1 : soft / (.0022 * s.extent), cells >= 2048 ? 0 : cells); U.far.value = s.far ? 1 : 0; U.skyline.value = s.skyline ? 1 : 0; U.rise.value = s.hills
    U.skySeed.value = (hashId(name + s.seed + s.from.join()) * 60) | 0
    if (this.ground !== s.ground || this.trail !== s.trail || this.groundTint !== s.tint.join() + source.palette) { this.ground = s.ground; this.trail = s.trail; this.groundTint = s.tint.join() + source.palette; this.layLand(s) }
    this.regionAt = this.settings.regions && this.charted ? (x, z) => this.charted.chart.regionAt(x, z) : () => 0; if (source.regions && !this.charted) fail('E564', '.regions() needs a chart as the ground of the place', "For example .ground(chart(land, { side: 200, region: where })).")
    this.lens = source.reveal ?? null; const grown = s.grown ?? (s.grows ? grownIn(s) : s.crowd ? crowdIn(s) : null); if (this.grew !== grown) { if (s.soft && grown && this.planted) this.planted.renew(grown); else { this.planted?.dispose(); this.planted = grown ? new Planted(this, grown) : null } this.grew = grown }          // soft: the same place a moment later (sceneof.js)
    this.dirtyShadow = true
  }

  // #region weather
  // What can change: the sun, the colors, the air, the wind, the water, the motes and the planet. They can be lambdas that read the sliders and the time,
  // and the place can be on its way to another one. All of it is asked once for every picture. when: 'soon' is before a part is shown, when no slider
  // has a value yet, and 'now' is its first picture.
  weather(when) {
    const U = this.U, s = when === 'soon' ? this.settings : this.settings = placed(this.source, { t: this.time, walked: this.walked ?? 0, p: slidersOf(this.graph?.values) }), palette = s.palette
    U.mist.value = s.without.includes('air') ? 0 : s.mist; U.wind.value = s.wind; this.blowing(s, when); U.unlined.value = s.unlined ?? 0; U.waterY.value = s.water ?? -99
    this.water.visible = s.water !== null; this.water.position.y = s.water ?? 0
    this.motes.visible = s.motes > 0; this.motes.geometry.setDrawRange(0, s.motes)
    const [pt, ph, ps, ring] = s.planet ?? [0, 0, 0, 1], pa = pt * Math.PI / 180, pe = ph * Math.PI / 180
    U.planet.value.set(Math.sin(pa) * Math.cos(pe), Math.sin(pe), -Math.cos(pa) * Math.cos(pe), ps); U.ringed.value = ring
    if (when || s.sun.join() !== this.sunKey) {
      const [a, h] = s.sun.map(d => d * Math.PI / 180)
      U.sunDir.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)).normalize(); U.sunPower.value = s.sun[2] ?? 1
      this.sunKey = s.sun.join(); this.dirtyShadow = true
    }
    if (s.regions) this.weatherOf(s, when); else {
    const colors = typeof palette === 'string' ? palette : JSON.stringify(palette)          // a mixture is a new object every time, although its colors may be the same
    if (when || colors !== this.shown) {
      this.shown = colors; this.palette = typeof palette === 'string' ? palettes[palette] ?? palettes['Spore Reach'] : palette
      for (const n of NAMES) U['c_' + n].value.set(...color(n, this.palette)); this.palettes = [this.palette]
      if (when !== 'soon') this.recolor(when === 'now')
    } }
    if (!when && (this.beats = (this.beats ?? 0) + 1) % 12 === 0) { this.bright = new Set(); for (const m of this.meshes.values()) for (const n of m.nodes) if (n.paint.glow > .02) this.bright.add(n); this.light() }      // some lamps are lit at dusk
  }
  // From where does the wind come? If this changes while somebody looks, it goes round within some seconds, and with it whatever leans or drifts. What the programs know as usual is a wind from the west.
  blowing(s, when) {
    const U = this.U, given = s.windy, now = this.time ?? 0; if (given === undefined || given === null) { U.windTurn.value.set(1, 0); U.windLean.value.set(0, 0); this.windAt = null; return }
    const goal = +given * Math.PI / 180, was = this.windAt, dt = was && !when ? Math.min(.2, Math.max(0, now - was.at)) : 0, turn = was && this.graph ? was.turn + shortWay(goal - was.turn) * (1 - Math.exp(-dt * 2.6)) : goal; this.windAt = { turn, at: now }
    const x = -Math.sin(turn), z = Math.cos(turn), usual = Math.atan2(.22, 1), a = Math.atan2(z, x) - usual; U.windTurn.value.set(Math.cos(a), Math.sin(a)); U.windLean.value.set(x, z).multiplyScalar(1.1 * (s.leans ?? 1) * Math.min(1.6, s.wind))
  }
  // Several regions: everything keeps the colors of its own region. Only the sky, the air, the light and the water go over to those of the region where the eye is, a little with every picture.
  weatherOf(s, when) {
    const { list, key } = palettesOf(s.regions, { t: this.time, walked: this.walked ?? 0, p: slidersOf(this.graph?.values), hour: s.hour }), at = this.seen?.from ?? this.camera?.position.toArray() ?? s.from, now = this.time, target = mixtureAt(this.charted?.chart, at[0] || at[2] ? at : s.from, list.length)
    const old = this.mixture, share = !old || when ? 1 : 1 - Math.exp(-Math.min(.25, Math.max(0, now - old.at)) / 2.2), W = old && !when ? old.shares.map((v, i) => v + (target[i] - v) * share) : target
    if (when || key !== this.shown || !old || W.some((v, i) => Math.abs(v - old.used[i]) > .004)) { this.palette = blended(list, W); for (const n of NAMES) this.U['c_' + n].value.set(...this.palette[n]); this.mixture = { shares: W, used: W } } else this.mixture = { shares: W, used: old.used }
    this.mixture.at = now; this.U.mist.value = s.without.includes('air') ? 0 : s.mist * W.reduce((sum, w, i) => sum + w * (s.regions.list[i].mist ?? 1), 0)
    this.palettes = list; if (when || key !== this.shown) { this.shown = key; if (when !== 'soon') this.recolor(when === 'now') }
  }
  // Another palette: everybody gets the new colors, and nobody has to be placed again. land: only the land, because the copies come next.
  recolor(land) {
    const s = this.settings
    for (const m of this.land.children) this.paint(m.geometry, 0, { tint: color(s.tint[0], this.palette), shade: color(s.tint[1], this.palette), tip: color(s.tint[2], this.palette) }, true)
    if (!land) for (const [shape, mesh] of this.meshes) { mesh.nodes.forEach((n, i) => this.paint(mesh.geometry, i, this.dress(n))); if (mesh.nodes.length) this.changed(mesh, 0, mesh.nodes.length - 1); const own = ownColors(shape); if (own) this.stain(mesh, own) }
  }
  paint(g, i, d, whole) { const a = g.attributes; a.iTint.array.set(d.tint, i * 3); a.iShade.array.set(d.shade, i * 3); a.iTip.array.set(d.tip, i * 3); if (whole) a.iTint.needsUpdate = a.iShade.needsUpdate = a.iTip.needsUpdate = true }
  // #endregion

  // Small things in the air, if this place or one of its regions has some.
  airborne() {
    const list = this.settings.wisps; if (list?.length) (this.wisping ??= new Wisps(this, sheer)).set(list, { t: this.time, walked: this.walked ?? 0, p: slidersOf(this.graph?.values), hour: this.settings.hour }, this.settings.base ?? this.settings.ground); else this.wisping?.hide()
    const s = this.settings, some = s.adrift || s.regions?.list.some(r => r.air); if (!some) { if (this.floating) this.floating.mesh.visible = false; return }
    (this.floating ??= new Adrift(this, sheer)).set(s.adrift, s.regions, this.charted, { t: this.time, walked: this.walked ?? 0, p: slidersOf(this.graph?.values) })
  }
  // #region own
  // A place can bring lambdas for light, air, water and sky. light.js writes them as functions, and here they are put into the programs.
  own() {
    const { own, without } = this.settings, bare = k => without.includes(k) ? BARE[k] : own[k], made = (kind, value) => value === undefined || value === null ? null : written(kind, value)
    const mine = this.mine = { light: made('light', bare('light')), air: made('air', own.air), haze: made('haze', own.haze), water: made('water', bare('water')), sky: made('sky', bare('sky')) }
    const key = Object.values(mine).map(m => m?.text ?? '').join('\n') + (this.looking ?? '') + (this.source.regions ? ' regions' : '')
    for (const m of Object.values(mine)) if (m) this.U[LISTS[m.kind]] ??= this.waterU[LISTS[m.kind]] = uni([])
    if (key === this.words) return
    this.words = key
    // Every program shares the air. The functions band, below and so on are written before it, once.
    const air = mine.air || mine.haze ? `${mine.air?.text ?? ''}\n${mine.haze?.text ?? ''}
float airAmount(vec3 p){return clamp(${mine.air ? 'airOf(p,usualAir(p))' : 'usualAir(p)'},0.,1.)*far;}
vec3 air(vec3 c,vec3 p){float a=airAmount(p);return mix(c,${mine.haze ? 'hazeOf(p,a,usualHaze(p,a))' : 'usualHaze(p,a)'},a);}` : null
    const tools = `${BASE}float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}\nfloat lum(float c){return c;}\n${DIRECTIONS}\n`
    // The pen fades with the air as well. For air of its own it has to know the whole point, and lines end where the air hides everything.
    const lines = text => mine.air ? text.replace('airAmount(eye-vec3(0.,0.,z))', 'airAmount(pointOf(s,xy))').replace('(1.-.80*smoothstep(.1,.9,a))', '(1.-smoothstep(.1,.95,a))').replace('(1.-.8*smoothstep(.1,.9,a))', '(1.-smoothstep(.1,.95,a))') : text.replace('airAmount(eye-vec3(0.,0.,z))', 'airAmount(lowmist>0.?pointOf(s,xy):eye-vec3(0.,0.,z))').replace('(1.-.80*smoothstep(.1,.9,a))', '(lowmist>0.?1.-smoothstep(.06,.8,a):1.-.80*smoothstep(.1,.9,a))')
    this.rework = text => lines(text.replace(/\/\/AIR\n([\s\S]*?)\/\/END/, (_, usual) => tools + (air ?? usual)))
    const make = (old, change, uniforms = this.U) => { if (!key) return old; const m = new T.ShaderMaterial({ ...this.common, uniforms, vertexShader: old.vertexShader, fragmentShader: change(this.rework(old.fragmentShader)) }); for (const k of ['transparent', 'depthWrite', 'depthTest', 'blending', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha']) m[k] = old[k]; return m }
    const before = [this.surface, this.beam, this.glass, this.rim, this.water.material, this.heaven.material], U = this.usual
    // With regions, a mossy bridge has the moss of the region in which it stands, wherever one looks at it from. The number of the region stands before the point of the number that every copy has.
    const painted = t => seenThrough(this.source.regions ? colored(this.bare = t, { first: 'region_=floor(vData.x);' }) : this.bare = t, this.looking)
    // The same program, seen through the lens in another color, for whoever draws with it himself (throng.js).
    this.seenAs = color => seenThrough(this.source.regions ? colored(this.bare, { first: 'region_=floor(vData.x);' }) : this.bare ?? this.surface.fragmentShader, this.looking, color)
    this.surface = make(U.surface, t => painted(mine.light ? t.replace('//LIGHT', () => `float reached(vec3 p,vec3 n){return sunlit(p,n);}\n${mine.light.text}`).replace('//OWN', 'mine_=lightOf(vP,n,v,tint,shade,lamps_,2.*grain-1.,c);c=mix(mine_,c,river);')
      .replace('//DEEP', 'vec3 apart_=tint-shade;deep=mix(.8*clamp(dot(tint-mine_,apart_)/max(dot(apart_,apart_),1e-4),0.,1.),deep,river)*(1.-.8*glow);') : t))      // strokes are drawn where the color has come close to the shade
    if (this.source.regions) this.surface.vertexShader = VERTEX.replace('iData.x<.03', 'fract(iData.x)<.03')
    this.beam = make(U.beam, t => t); this.glass = make(U.glass, t => t); this.rim = make(U.rim, t => t)
    this.water.material = make(U.water, t => mine.water ? t.replace('//WATER', () => mine.water.text).replace('//OWN', 'c=waterOf(vP,v,uv,vSeen.xy/vSeen.w*.5+.5,deep,c);') : t, this.waterU)
    // The ground ends at some distance, and below the horizon the sky goes on. With air of its own, a place has the same air there, as if the ground went on for 300 meters.
    const beyond = mine.air || mine.haze ? 'c=mix(c,air(c,eye+d*300.),1.-smoothstep(-.03,.01,d.y));' : ''
    this.heaven.material = make(U.sky, t => (mine.sky ? t.replace('//SKY', () => mine.sky.text).replace('//OWN', `c=skyOf(d,c);${without.includes('sky') ? 'glow=0.;' : ''}\n  //OWN`) : t).replace('//OWN', beyond))
    for (const m of before) if (!Object.values(U).includes(m)) m.dispose()
    for (const mesh of this.meshes.values()) mesh.material = this.materialOf(mesh.nodes[0])
    this.land.children.forEach(m => { m.material = this.tide ? this.rolling(this.surface) : this.surface })
    this.pens.forEach(m => m.dispose()); this.pens.clear()
  }
  // The numbers of these lambdas, as they are at this moment.
  numbers() { for (const m of Object.values(this.mine)) if (m) this.U[LISTS[m.kind]].value = listOf(m.numbers, { values: this.graph?.values, t: this.time }) }
  // #endregion

  // #region tide
  // A ground that moves with the time. Its kernel is written into the program that places the corners, so the card works out the height of all
  // 33,000 of them for every picture, and the slopes give the way that the ground faces. The same kernel, in JavaScript, carries whoever stands on it.
  rolling(like) {
    const { values, text } = this.tide, bend = 'float far_=1.-.85*clamp((length(position.xz)-26.)/30.,0.,1.);vec4 rise_=ground_(vec3(position.x,0.,position.z));vec3 '          // far away it lies flat, as every ground does
    return this.tide.made ??= new T.ShaderMaterial({ ...this.common, uniforms: { ...this.U, tide: values }, fragmentShader: like.fragmentShader, vertexShader: like.vertexShader.replace('void main(){', () => `uniform float tide[16];\n${CARD}\n${text}\nvoid main(){`)
      .replace('vec3 p=placed(position,along);', bend + 'p=vec3(position.x,rise_.x*far_,position.z);').replace('vec3 n=normal/s2;', 'vec3 n=vec3(-rise_.y*far_,1.,-rise_.w*far_);').replace('vLocal=position*', 'vLocal=p*') })
  }
  // The same corners, as the sun sees them.
  get shade() { const { values, text } = this.tide; return this.tide.dark ??= new T.ShaderMaterial({ ...this.common, uniforms: { ...this.U, tide: values }, fragmentShader: this.depth.fragmentShader, colorWrite: false, vertexShader: `uniform float time,tide[16];\n${CARD}\n${text}\nvoid main(){float far_=1.-.85*clamp((length(position.xz)-26.)/30.,0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position.x,ground_(vec3(position.x,0.,position.z)).x*far_,position.z,1.);}` }) }
  // Does this ground move? Sliders that it reads become numbers in a list, and everything else is built in.
  tideOf(ground) {
    this.tide?.made?.dispose(); this.tide?.dark?.dispose(); this.tide = null
    const me = kernelOf(ground); if (!me || !compilerReady() || !me.needs().includes('t')) return
    const graph = ground.slopesGraph, sliders = inputsOf(graph).filter(n => n.startsWith('p.')), other = inputsOf(graph).find(n => !n.startsWith('at.') && n !== 't' && !n.startsWith('p.')); if (other) fail('E322', `the ground asks for ${other}, and nobody can say what it is`, 'A ground can read at, noise, t, and sliders as p.name.')
    this.tide = { sliders, values: uni(Array(16).fill(0)), text: cardOf(graph, 'ground_', { values: { t: 'time', ...Object.fromEntries(sliders.map((n, i) => [n, `tide[${i}]`])) } }) }
  }
  // #endregion

  // Ground out to the horizon: rings of corners, close together near the middle.
  layLand(s) {
    this.land.children.forEach(m => m.geometry.dispose()); this.land.clear()
    this.waterU.hasLand.value = 0; this.waterU.landAt.value.set(0, 0)
    this.map = null
    this.tideOf(s.ground); const chart = s.ground === null ? null : chartOf(s.ground); if (this.charted?.chart !== chart) { if (!(s.soft && chart && this.charted?.renew(chart))) { this.charted?.dispose(); this.charted = chart ? new Charted(this, chart) : null } }
    if (s.ground === null) return
    if (chart) { const { n, cell, height } = chart, map = heightMap(n, height, T.ClampToEdgeWrapping); map.needsUpdate = true; this.waterU.landMap.value?.dispose(); this.waterU.landMap.value = map; this.waterU.landSize.value = n * cell; this.waterU.landAt.value.set(chart.x0 + chart.side / 2, chart.z0 + chart.side / 2); this.waterU.hasLand.value = 1; return }
    const f = reader(s.ground), wet = reader(s.wet), trail = reader(s.trail ?? 0), across = [], rings = 150, n = 220, sheet = kindOf(s.ground) === 'ground' ? s.ground.sheet : null, position = sheet?.position ?? [], index = sheet?.index ?? [], along = []
    if (!sheet) for (let j = 0; j <= rings; j++) { const u = j / rings, r = 26 * u * .75 + 70 * u ** 5; for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a), fade = 1 - .85 * clamp((r - 26) / 30); position.push(x, f(x, z) * fade, z) } }
    if (!sheet) for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; index.push(a, b, c, b, d, c) }
    for (let i = 0; i < position.length; i += 3) { const x = position[i], z = position[i + 2]; along.push(1 + clamp(trail(x, z))); across.push(wet(x, z)) }      // a ground is drawn with its own triangles, so that feet can touch them
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals()
    g.setAttribute('along', new T.Float32BufferAttribute(along, 1)); g.setAttribute('across', new T.Float32BufferAttribute(across, 1))
    this.instance(g, [{ m: [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], tint: color(s.tint[0], this.palette), shade: color(s.tint[1], this.palette), tip: color(s.tint[2], this.palette), id: .021, glow: 0, look: MARKS.land, sway: [0, 0] }])
    const mesh = new T.Mesh(g, this.tide ? this.rolling(this.surface) : this.surface); mesh.frustumCulled = false; this.land.add(mesh)
    const N = 256, size = this.shoreline ?? 44, data = new Float32Array(N * N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = f(((i + .5) / N - .5) * size, ((j + .5) / N - .5) * size)
    const map = heightMap(N, data, T.ClampToEdgeWrapping); map.needsUpdate = true; this.waterU.landMap.value?.dispose(); this.waterU.landMap.value = map; this.waterU.landSize.value = size; this.waterU.hasLand.value = 1
  }

  // #region survey
  // The water has to know how deep it is. For an endless land, the depth is kept in a map that repeats every 128 meters.
  // It is cut into squares of 16 meters, and a square is read again when another part of the world has come near.
  survey() {
    const s = this.settings, land = s.ground ?? s.base, W = this.waterU, N = 256, wide = 128, side = 16, k = N * side / wide
    if (s.water === null || land === null || land === undefined) return
    if (this.map?.land !== land) {
      const texture = heightMap(N, new Float32Array(N * N).fill(-9), T.RepeatWrapping)
      W.landMap.value?.dispose(); W.landMap.value = texture; W.landSize.value = wide; W.hasLand.value = 2
      this.map = { land, texture, holds: new Map() }
    }
    const { texture, holds } = this.map, f = reader(land), { x, z } = this.U.focus.value, first = !holds.size
    let read = 0
    for (let j = Math.floor((z - 56) / side); j * side < z + 56; j++) for (let i = Math.floor((x - 56) / side); i * side < x + 56; i++) {
      const slot = ((i % 8) + 8) % 8 + 8 * (((j % 8) + 8) % 8), name = i + ',' + j
      if (holds.get(slot) === name || !first && read > 0) continue            // after the start, one square for each picture
      holds.set(slot, name); read++
      for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const q = i * k + u, r = j * k + v; texture.image.data[((r % N) + N) % N * N + ((q % N) + N) % N] = texture.round(f((q + .5) * wide / N, (r + .5) * wide / N)) }
    }
    if (read) texture.needsUpdate = true
  }
  // #endregion

  makeMotes() {
    const n = 400, p = new Float32Array(n * 3), k = new Float32Array(n)
    for (let i = 0; i < n; i++) { p[i * 3] = (noise(i * 3.7, 1.5) - .5) * 26; p[i * 3 + 1] = noise(i * 5.1, 9.5) * 6; p[i * 3 + 2] = (noise(i * 2.3, 4.5) - .5) * 22; k[i] = noise(i * 9.7, 2.5) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('kind', new T.BufferAttribute(k, 1))
    const m = sheer(new T.Points(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...this.U, pixel: this.pixel = uni(900) }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'in float kind;out float k;uniform float time,pixel;uniform vec3 focus;void main(){k=kind;vec2 box=vec2(26.,22.);vec3 p=position;p.xz=focus.xz+mod(p.xz-focus.xz+.5*box,box)-.5*box;p.y+=focus.y;float t=time*(.12+.2*kind)+kind*50.;p+=vec3(sin(t)*1.3,sin(t*1.7+kind*9.)*.5+.2,cos(t*.8)*1.2);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(pixel*(.018+.03*kind)/-q.z,1.,14.)*(.55+.45*sin(time*1.6+kind*60.));}',
      fragmentShader: SHARED + 'layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in float k;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r);outColor=vec4(mix(c_light,c_sun,k)*a*.8,a*.5);outShape=outHint=vec4(0.);}' })))
    m.frustumCulled = false; m.renderOrder = 5
    return m
  }

  // Write one row of numbers per copy. room is the number of rows, so that copies can join later.
  instance(g, list, room = list.length) {
    for (const [name, size] of ROWS) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(room * size), size).setUsage(T.DynamicDrawUsage))
    list.forEach((c, i) => this.row(g, i, c))
    g.instanceCount = list.length
  }
  row(g, i, c) {
    const a = g.attributes, m = c.m
    a.iA.array.set([m[0], m[4], m[8], m[12]], i * 4); a.iB.array.set([m[1], m[5], m[9], m[13]], i * 4); a.iC.array.set([m[2], m[6], m[10], m[14]], i * 4)
    a.iTint.array.set(c.tint, i * 3); a.iShade.array.set(c.shade, i * 3); a.iTip.array.set(c.tip, i * 3); a.iData.array.set([c.id, c.grain ?? 1, c.glow, c.look], i * 4); a.iSway.array.set(c.sway, i * 2)
    if (c.rise) a.iRise.array.set(c.rise, i * 4)
  }

  // Copies that share a shape are drawn together, in one call.
  show(graph) {
    this.graph = graph; this.moving = []; this.acting = []; this.bright = new Set(); this.fresh = true; this.growing = false      // copies with live settings, copies that act, and copies that glow
    this.weather('now'); this.airborne()
    const groups = new Map(), join = (shape, node) => { if (!groups.has(shape)) groups.set(shape, []); groups.get(shape).push(node) }, { follow, walker, journal, blocks } = this.settings, side = helpers.many && !helpers.broken ? blocks : null, calm = [], walkers = [follow?.name, walker, journal, 'traveler']
    graph.each(node => { const shape = this.prepare(node); if (side && still(node, walkers)) calm.push(node); else if (shape) join(shape, node) })
    if (side) { if (this.blocks?.side !== side) this.blocks = new Blocks(side, b => this.pour(b)); const [singles, done] = this.blocks.set(calm, this.regionAt); for (const n of singles) join(n.shape, n); for (const b of done) join(b.shape, b.node) } else this.blocks = null
    for (const shape of [...this.meshes.keys()]) if (!groups.has(shape)) this.discard(shape)
    for (const shape of [...this.late_?.keys() ?? []]) if (!groups.has(shape)) this.late_.delete(shape)
    for (const [shape, nodes] of groups) this.fill(shape, nodes)
    const { from, look, skyline } = this.settings, endless = !!graph.roaming?.size || !skyline || this.charted?.chart.side > 440 || Math.hypot(...from.map((v, k) => v - look[k])) > 60          // in an endless land, on a large chart, from far above, and where nothing stands on the horizon, one sees farther, on wider water
    this.camera.far = endless ? 460 : 220; this.water.scale.setScalar(endless ? 4 : 1)
    this.light(); this.flush()
    this.dirtyShadow = true
  }
  // What the stage has to know about a copy before it is drawn. Gives the shape, if it has one.
  prepare(node) {
    const host = node.up
    node.bend = host ? host.bend + (host.paintSway ?? 0) * node.u ** 1.5 : 0
    node.paintSway = node.paint.sway ?? 0
    node.root = host?.root ?? (isTile(node) ? node.shape ? node : null : isTile(host) ? node : null)      // the plant that this leaf belongs to
    if (node.live.length || host?.stirs) node.stirs = true
    if (node.live.length) this.moving.push(node)
    if (node.pose) this.growing = true
    if (node.part.acts.length || node.part.keeps.length || node.name === 'traveler') this.acting.push(node)          // the visitor of the large view goes in the place of the traveler, also where the traveler only stands there
    if (!node.shape && !node.live.includes('shape')) return null
    if (node.paint.glow > 0 || node.live.includes('glow')) this.bright.add(node)          // a light that is out now may go on later
    return node.shape
  }
  // Glass is drawn twice: its edge, which is solid, and then the pane.
  materialOf(node) { return { beam: this.beam, glass: [this.rim, this.glass] }[node?.paint.marks] ?? this.surface }
  // Draw these copies of a shape, and nothing else of it.
  fill(shape, nodes) {
    let mesh = this.meshes.get(shape)
    if (shape.label === 'cast' && !isMade(shape) && helpers.many && !helpers.broken) return this.later(shape, nodes)
    if (!mesh) {
      const g = new T.InstancedBufferGeometry()
      if (shape.label === 'cast') { this.poured ??= new Copied(this, ROWS); g.setIndex(cornersFor(shape.levels[0].form).index); g.boundingSphere = new T.Sphere(new T.Vector3(0, (shape.high + shape.low) / 2, 0), Math.hypot(shape.wide, (shape.high - shape.low) / 2)) } else
      if (bends(shape)) this.mold(shape, { geometry: g }); else {
        const was = lap('surface of ' + nodes[0].name), data = shape.mesh(), rough = this.roughly?.(data, nodes); lap(was)
        g.setAttribute('position', new T.BufferAttribute(data.position, 3)); g.setAttribute('normal', new T.BufferAttribute(data.normal, 3))
        g.setAttribute('along', new T.BufferAttribute(data.along, 1)); g.setAttribute('across', new T.BufferAttribute(data.across, 1)); g.setIndex(new T.BufferAttribute(rough?.index ?? data.index, 1)); if (rough) { g.setDrawRange(0, data.index.length); g.rough = rough.levels }          // for far away: the same corners, and fewer triangles between them (../luma/vast.js)
        if (shape.label !== 'patch') g.setAttribute('pace', new T.BufferAttribute(paces(data), 2))
      }
      mesh = sheer(new T.Mesh(g, this.surface)); mesh.frustumCulled = false; this.meshes.set(shape, mesh); this.copies.add(mesh); if (shape.label === 'cast') { mesh.visible = false; mesh.forms = {} }
      if (shape.label === 'patch') { const m = nodes[0].matrix, { radius, middle } = shape.bounds; g.boundingSphere = new T.Sphere(new T.Vector3(m[12], m[13] + middle, m[14]), radius); mesh.frustumCulled = true }      // land that is out of sight is not drawn
    }
    mesh.material = this.materialOf(nodes[0])
    if (Array.isArray(mesh.material)) { const g = mesh.geometry; g.clearGroups(); mesh.material.forEach((_, i) => g.addGroup(0, g.index.count, i)) }
    if (mesh.palette !== this.palette) { const own = ownColors(shape); if (own) this.stain(mesh, own) }
    mesh.from = mesh.to = undefined
    mesh.news = (mesh.news ?? 0) + 1; mesh.nodes = nodes; mesh.room = this.graph.roaming?.size && nodes.length > 1 ? Math.ceil(nodes.length * 1.5) + 8 : nodes.length
    nodes.forEach((node, i) => { node.slot = [shape, i] })
    this.instance(mesh.geometry, nodes.map(n => this.dress(n)), mesh.room)
  }
  // #region pour
  // A block is there (blocks.js): it takes the place of its copies. A large square changes nothing, because it is only for far away.
  pour(block) {
    if (!this.graph) return; if (!block.holds) this.lift(block.nodes)
    this.fill(block.shape, [block.node]); this.flush(); this.dirtyShadow = true; this.news?.()
  }
  // Take these copies out of the lists of what is drawn. The gap that a copy leaves is closed with the last one, so only a few rows have to be sent again.
  lift(nodes) {
    for (const n of nodes) {
      const late = this.late_?.get(n.shape); if (late?.includes(n)) this.late_.set(n.shape, late.filter(q => q !== n)); if (!n.slot) continue
      const [shape, i] = n.slot, mesh = this.meshes.get(shape), last = mesh.nodes.pop(), end = mesh.nodes.length; n.slot = null; if (last === n) { mesh.news = (mesh.news ?? 0) + 1; continue }
      mesh.nodes[i] = last; last.slot = [shape, i]; for (const [name, size] of ROWS) { const a = mesh.geometry.attributes[name].array; a.copyWithin(i * size, end * size, (end + 1) * size) } this.changed(mesh, i)
    }
  }
  // Somebody leaves a block: the others stand for themselves again.
  unpour(block, left) {
    const gone = this.blocks.open(block); for (const b of gone) if (this.meshes.has(b.shape)) this.discard(b.shape); if (!block.done) return
    const back = new Map(); for (const n of block.nodes) if (!left.has(n)) { if (!back.has(n.shape)) back.set(n.shape, []); back.get(n.shape).push(n) } for (const [shape, nodes] of back) this.fill(shape, [...this.meshes.get(shape)?.nodes ?? [], ...nodes])
  }
  // #endregion
  // A cast that nobody has made yet is made by a helper (helpers.js). Its copies come into the picture as soon as it is there.
  later(shape, nodes) {
    const late = this.late_ ??= new Map(), asked = late.has(shape); late.set(shape, nodes); nodes.forEach(n => { n.slot = null }); if (asked) return
    const far = () => { const { x, z } = this.camera.position; let d = Infinity; for (const { matrix: m } of late.get(shape) ?? []) d = Math.min(d, Math.hypot(m[12] - x, m[14] - z)); return d }
    help(() => late.has(shape) && !isMade(shape) ? parcelOf(shape) : null, made => { const list = late.get(shape); late.delete(shape); if (!list) return; if (made) adopt(shape, made); void shape.levels; if (this.graph && list.length) { this.fill(shape, list); this.dirtyShadow = true; this.news?.() } }, shape, this.settings.soft !== undefined ? 'first' : true, far)          // in the scene of a page, what stands alone comes before what has grown
  }
  // #region mold
  // A skin that bends is written into the same buffers again, whenever it has changed. A skin that is found anew for every
  // picture can have more corners than the one before, so its buffers have some room left. Finding it may take half of the time.
  mold(shape, mesh) {
    const begun = performance.now()
    if (mesh.seen?.spent && begun - mesh.seen.when < mesh.seen.spent) return false
    const data = shape.mesh(), anew = data.version === undefined, g = mesh.geometry
    if (mesh.seen?.data === data && mesh.seen.version === data.version) return false
    const n = data.position.length / 3, fits = g.index && g.attributes.position.count >= n && g.index.count >= data.index.length, room = anew ? 1.6 : 1
    for (const [name, size] of [['position', 3], ['normal', 3], ['along', 1], ['across', 1]]) {
      if (!fits) g.setAttribute(name, new T.BufferAttribute(new Float32Array(Math.ceil(n * room) * size), size).setUsage(T.DynamicDrawUsage))
      g.attributes[name].array.set(data[name]); g.attributes[name].needsUpdate = true
    }
    if (!fits) g.setIndex(new T.BufferAttribute(new Uint32Array(Math.ceil(data.index.length * room)), 1).setUsage(T.DynamicDrawUsage))
    if (!fits || anew) { g.index.array.set(data.index); g.index.needsUpdate = true }
    if (!fits && !anew) g.setAttribute('pace', new T.BufferAttribute(paces(data), 2))          // the strokes of a skin that bends move along with it
    g.setDrawRange(0, data.index.length)
    if (anew && data.hue) this.stain(mesh, data.hue)
    mesh.seen = { data, version: data.version, when: performance.now(), spent: anew ? performance.now() - begun : 0 }
    return true
  }
  // #endregion
  // A lump that is made of pieces with different tints. Every corner has a light and a dark color, and says how much of them it takes.
  // The rest is the tint of the part. A graphics card takes only 16 different things for a corner, and there are not many left.
  // So each color is one number, with 256 steps for red, green and blue. The root gives dark colors more of these steps.
  stain(mesh, hue) {
    mesh.palette = this.palette
    if (!hue) return
    const { list, share } = hue, m = list.length, n = share.length / m, g = mesh.geometry, all = g.attributes.position.count, old = g.attributes.hue, out = old?.count === all ? old.array.fill(0) : new Float32Array(3 * all)
    const C = list.map(c => color(c, this.palette)), D = list.map(c => shadowOf(c, this.palette)), step = v => Math.round(255 * Math.sqrt(clamp(v)))
    const mixed = (colors, i, sum) => { let all = 0; for (let k = 0; k < 3; k++) { let v = 0; for (let j = 0; j < m; j++) v += share[i * m + j] * colors[j][k]; all = 256 * all + step(v / sum) } return all }
    for (let i = 0; i < n; i++) {
      let sum = 0; for (let j = 0; j < m; j++) sum += share[i * m + j]
      if (sum > 0) { out[3 * i] = mixed(C, i, sum); out[3 * i + 1] = mixed(D, i, sum); out[3 * i + 2] = Math.min(1, sum) }
    }
    if (out === old?.array) old.needsUpdate = true; else g.setAttribute('hue', new T.BufferAttribute(out, 3))
  }
  discard(shape) { const mesh = this.meshes.get(shape); if (mesh.forms) this.poured.discard(mesh); mesh.geometry.dispose(); for (const k in mesh.sets) mesh.sets[k].g.dispose(); this.copies.remove(mesh); this.meshes.delete(shape) }
  get triangles() { let t = 0; for (const m of this.meshes.values()) t += Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3 * m.nodes.length; return t }

  // #region enter
  // Some copies join the picture, and others leave it, while the rest stay where they are in the list.
  // The gap that a copy leaves is closed with the last one, so only a few rows have to be sent again.
  enter(kids) {
    if (!this.graph) return                                 // nothing is shown yet
    const fresh = new Map()
    for (const kid of kids) walk(kid, n => { const shape = this.prepare(n); if (!shape) return; if (!fresh.has(shape)) fresh.set(shape, []); fresh.get(shape).push(n) })
    for (const [shape, nodes] of fresh) {
      const mesh = this.meshes.get(shape), n = mesh?.nodes.length ?? 0
      if (!mesh || n + nodes.length > mesh.room) { this.fill(shape, [...mesh?.nodes ?? this.late_?.get(shape) ?? [], ...nodes]); continue }
      nodes.forEach((node, k) => { node.slot = [shape, n + k]; mesh.nodes.push(node); this.row(mesh.geometry, n + k, this.dress(node)); this.changed(mesh, n + k) })
    }
    this.dirtyShadow = this.dim = true
  }
  leave(kids) {
    if (!this.graph) return
    const left = new Set(), opened = new Set(), all = []
    for (const kid of kids) walk(kid, n => { left.add(n); this.bright.delete(n); all.push(n); if (n.block && this.blocks) opened.add(n.block) })
    this.lift(all); for (const b of opened) this.unpour(b, left)
    this.moving = this.moving.filter(n => !left.has(n)); this.acting = this.acting.filter(n => !left.has(n))
    this.dirtyShadow = this.dim = true
  }
  // #endregion
  // names: which rows of numbers have changed, if it is not all of them.
  changed(mesh, i, j = i, names = null) { mesh.which = mesh.from === undefined ? names : names && mesh.which && [...new Set([...mesh.which, ...names])]; mesh.from = Math.min(mesh.from ?? i, i); mesh.to = Math.max(mesh.to ?? j, j) }
  // Send the rows that have changed to the graphics card.
  flush() {
    for (const [shape, mesh] of this.meshes) {
      const n = mesh.nodes.length, g = mesh.geometry
      if (!n) { this.discard(shape); continue }
      g.instanceCount = n
      if (mesh.from === undefined) continue
      mesh.news = (mesh.news ?? 0) + 1
      const from = mesh.from, count = Math.min(n - 1, mesh.to) - from + 1
      if (count > 0) for (const [name, size] of ROWS) { if (mesh.which && !mesh.which.includes(name)) continue; const a = g.attributes[name]; a.clearUpdateRanges(); a.addUpdateRange(from * size, count * size); a.needsUpdate = true }
      mesh.from = mesh.to = undefined
    }
  }

  // #region sift
  // What a camera cannot see is left out. For every copy: does the ball around it touch the space in front of the camera?
  // The rows of those that do are written one after another into a second set of buffers, and only these are drawn. name is 'eye', 'mirror' or 'sun'.
  sift(camera, name) {
    const was = lap('sieve')
    const v = SIEVE.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, look = v.join()
    // The six sides of the space that the camera sees. A point lies inside if a * x + b * y + c * z + d is not below 0 for any of them.
    const sides = [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]].map(([k, r]) => { const q = [0, 1, 2, 3].map(c => v[4 * c + 3] + k * v[4 * c + r]), l = Math.hypot(q[0], q[1], q[2]); return q.map(n => n / l) })
    this.sent = this.orders = 0
    if (this.blocks) { const { position: e } = this.stand; this.blocks.choose(e.x, e.z, this.pixelAt(this.high) / FINE) }
    for (const [shape, mesh] of this.meshes) {
      const n = mesh.nodes.length, g = mesh.geometry, each = (g.rough?.[0].count ?? g.index.count) / 3, eyes = g.rough && this.held_?.position
      if (!mesh.visible && !mesh.forms) continue
      if (mesh.forms && mesh.nodes[0]?.block?.off) { this.poured.leave(mesh, this.groupOf(name)); continue }          // a large square stands for its small ones, or the other way round
      if ((!Stage.sieves || bends(shape)) && !mesh.forms) { this.sent += n * Math.min(g.index.count, g.drawRange.count) / 3; this.orders++; continue }
      if (mesh.frustumCulled) { const { center: q, radius: r } = g.boundingSphere; if (sides.every(p => p[0] * q.x + p[1] * q.y + p[2] * q.z + p[3] >= -r)) { this.sent += each; this.orders++ } continue }          // a tile of land knows where it lies, and three.js leaves it out
      const a = g.attributes, A = a.iA.array, B = a.iB.array, C = a.iC.array, W = a.iSway.array, G = a.iData.array, { center: { x, y, z }, radius } = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere)
      const { tiny, held_ } = this, spot = tiny && held_?.position          // for a visitor, what looks very small is left out as well
      const seen = i => {
        const o = 4 * i, X = A[o] * x + A[o + 1] * y + A[o + 2] * z + A[o + 3], Y = B[o] * x + B[o + 1] * y + B[o + 2] * z + B[o + 3], Z = C[o] * x + C[o + 1] * y + C[o + 2] * z + C[o + 3]
        const large = Math.sqrt(Math.max(A[o] ** 2 + B[o] ** 2 + C[o] ** 2, A[o + 1] ** 2 + B[o + 1] ** 2 + C[o + 1] ** 2, A[o + 2] ** 2 + B[o + 2] ** 2 + C[o + 2] ** 2)), r = radius * large + .3 + W[2 * i] + W[2 * i + 1]          // the wind moves it a little
        // Every copy has a limit of its own, so that a meadow grows thinner with the distance and has no edge. A light stays much longer: at night it is the last thing that one sees of a house.
        if (spot) { const u = X - spot.x, v = Y - spot.y, w = Z - spot.z, k = tiny * (.6 + .8 * (i * .618034 % 1)) * (G[o + 2] > .3 ? .2 : 1); if ((radius * large) ** 2 < k * k * (u * u + v * v + w * w)) return false }
        for (let s = 0; s < 6; s++) { const q = sides[s]; if (q[0] * X + q[1] * Y + q[2] * Z + q[3] < -r) return false }
        return true
      }
      if (mesh.forms) { const [t, o] = this.poured.sift(shape, mesh, this.groupOf(name), look, seen, this.high); this.sent += t; this.orders += o; continue }
      // A few triangles are not worth a set of their own. All of them are drawn, or none, if nobody is in the view.
      if (!((this.settings.through || this.held) && n > 1) && (each < 16 || n < 3 || n * each < 3000) || Array.isArray(mesh.material)) { let some = false; for (let i = 0; i < n && !some; i++) some = seen(i); if (some) { this.sent += n * each; this.orders++ } else { mesh.whole = g; mesh.visible = false } continue }
      const set = (mesh.sets ??= {})[name] ??= { g: new T.InstancedBufferGeometry() }
      if (set.of !== g || set.room !== mesh.room) { set.g.setIndex(g.index); this.instance(set.g, [], mesh.room); set.look = null; set.of = g; set.room = mesh.room }
      for (const k in a) if (set.g.attributes[k] !== a[k] && !ROWS.some(([row]) => row === k)) set.g.setAttribute(k, a[k])          // the surface itself is the same, and it is on the card only once
      if (set.look !== look || set.news !== mesh.news || set.n !== n) {
        let k = 0; set.near = Infinity
        for (let i = 0; i < n; i++) if (seen(i)) { if (eyes) { const o = 4 * i, X = A[o] * x + A[o + 1] * y + A[o + 2] * z + A[o + 3], Y = B[o] * x + B[o + 1] * y + B[o + 2] * z + B[o + 3], Z = C[o] * x + C[o + 1] * y + C[o + 2] * z + C[o + 3]; set.near = Math.min(set.near, Math.hypot(X - eyes.x, Y - eyes.y, Z - eyes.z) - radius * Math.hypot(A[o], B[o], C[o])) } for (const [row, size] of ROWS) { const from = a[row].array, to = set.g.attributes[row].array; for (let c = 0; c < size; c++) to[k * size + c] = from[i * size + c] } k++ }
        for (const [row, size] of ROWS) { const q = set.g.attributes[row]; q.clearUpdateRanges(); q.addUpdateRange(0, k * size); q.needsUpdate = true }
        set.g.instanceCount = k; set.look = look; set.news = mesh.news; set.n = n
      }
      // From afar, two corners may become one if they are closer together than three thousandths of the distance to the nearest copy (roughly() in ../luma/vast.js).
      let part = null; if (g.rough) { let l = 0; if (eyes) while (g.rough[l + 1]?.cell <= .003 * set.near) l++; part = g.rough[l]; if (set.g.drawRange.start !== part.from || set.g.drawRange.count !== part.count) set.g.setDrawRange(part.from, part.count) } else if (set.g.drawRange.count !== Infinity) set.g.setDrawRange(0, Infinity)
      this.sent += set.g.instanceCount * (part ? part.count / 3 : each); this.orders += set.g.instanceCount > 0; mesh.whole = g; mesh.geometry = set.g; mesh.visible = set.g.instanceCount > 0
    }
    for (const g of [this.charted, this.planted]) if (g) { const q = g.choose(g === this.charted && name === 'eye' && this.settings.through ? this.camera : camera, this.groupOf(name), this.high);          // whoever looks at what another camera sees still wants to see the land
      this.sent += q.triangles; this.orders += q.orders }
    watch.clock?.sifted(name, this.sent, this.orders); lap(was)
  }
  // For whom are the forms made? For whoever looks at the picture, or for the camera of place().sieve(…). pixelAt: how much of a meter one pixel shows at a distance of one meter. high: so many pixels has the picture of the other camera, usually 800.
  get stand() { return this.settings.through ? this.other() : this.camera }
  pixelAt(h) { const other = this.settings.through ? this.other() : null; return 2 * Math.tan((other ?? this.camera).fov * Math.PI / 360) / (other?.high ?? h) }
  // place().sieve(…) leaves out what another camera would not see.
  other() {
    const { through } = this.settings; if (!through) return null
    const { from, look, lens = 40, wide = 1.6, reach = 60, high = 800 } = resolve(through, { p: slidersOf(this.graph.values), t: this.time }), c = this.through ??= new T.PerspectiveCamera()
    Object.assign(c, { fov: lens, aspect: wide, near: .1, far: reach, high }); c.position.set(...from); c.lookAt(...look); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c
  }
  // Everything is there again.
  whole() { for (const mesh of this.meshes.values()) if (mesh.whole) { mesh.geometry = mesh.whole; mesh.whole = null; mesh.visible = true } }
  // #endregion

  // Glowing copies light what is near them. Twelve lamps are enough if they are spread out.
  // In an endless land they are the nearest ones, and they grow brighter as somebody comes.
  light() {
    const names = this.settings.lamps, within = n => { for (let a = n; a; a = a.up) if (names.includes(a.name)) return true; return false }
    const bright = [...this.bright].filter(n => (!names || within(n)) && (!this.growing || Math.hypot(n.matrix[4], n.matrix[5], n.matrix[6]) > .004)), lamps = this.U.lamps.value, sum = [0, 0, 0], where = n => [n.matrix[12], n.matrix[13], n.matrix[14]]
    let chosen = [], strength = () => Math.min(1.6, bright.length / chosen.length * .5 + .5)
    if (this.graph.roaming?.size) {
      const f = this.U.focus.value, far = new Map(bright.map(n => [n, Math.hypot(n.matrix[12] - f.x, n.matrix[14] - f.z)]))
      chosen = bright.filter(n => far.get(n) < 26).sort((a, b) => far.get(a) - far.get(b))
      chosen = chosen.filter((n, i) => !chosen.slice(0, i).some(o => Math.hypot(o.matrix[12] - n.matrix[12], o.matrix[13] - n.matrix[13], o.matrix[14] - n.matrix[14]) < .9)).slice(0, 12)      // not two in one lantern
      strength = n => 1.3 * clamp((26 - far.get(n)) / 9)
    } else {
      const many = {}, carried = n => { for (let a = n; a; a = a.up) if (a.live.length || a.part.acts.length) return true; return false }
      for (const n of bright) many[n.name] = (many[n.name] ?? 0) + 1
      chosen = bright.filter(n => many[n.name] < 4 && carried(n)).slice(0, 6)      // a single light that moves or blinks always counts
      while (chosen.length < Math.min(12, bright.length)) {     // always take the one farthest from those chosen
        let best = bright[0], far = -1
        for (const n of chosen.length ? bright.filter((_, i) => bright.length < 300 || i % 3 === 0) : bright.slice(0, 1)) { const p = where(n), d = Math.min(99, ...chosen.map(c => Math.hypot(...where(c).map((v, i) => v - p[i])))); if (d > far) { far = d; best = n } }
        chosen.push(best)
      }
    }
    this.lit = chosen.map(node => ({ node, strength: strength(node) }))
    lamps.forEach((l, i) => { const n = chosen[i]; if (n) color(n.paint.tint ?? 'light', this.palette).forEach((v, k) => sum[k] += v / chosen.length); else l.set(0, 0, 0, 0) })
    this.shine()
    if (chosen.length) this.U.lampColor.value.set(...sum)
    this.dim = false
  }

  // Light goes along with what carries it.
  // All lamps share one color, the one of the place. A light with a reach is a fire: it has the color of its flame, it is stronger, its light goes farther, and it is never quite still.
  shine() { const off = this.settings.without.includes('lamps'), at = this.U.time.value; this.lit.forEach(({ node: n, strength }, i) => { const reach = n.paint.reach ?? 1, hue = this.U.lampHues.value[i].copy(this.U.lampColor.value); this.U.reaches.value[i] = reach; if (reach > 1) { const [r, g, b] = color(n.paint.tint ?? 'flower', this.palette); hue.set(.5 * r + .5, .5 * g + .28, .5 * b + .06); strength *= 1.6 * reach } this.U.lamps.value[i].set(n.matrix[12], n.matrix[13], n.matrix[14], off ? 0 : n.paint.glow * strength * (reach > 1 ? 1 + .10 * Math.sin(7.3 * at + i) + .06 * Math.sin(19 * at + 2 * i) : 1)) }) }

  dress(node) {
    const p = node.paint, tint = p.tint ?? 'stone', region = this.settings?.regions ? Math.min(this.palettes.length - 1, this.regionAt(node.matrix[12], node.matrix[14])) : 0, pal = this.settings?.regions ? this.palettes[region] : this.palette, cast = this.settings && node.shape?.label === 'cast'          // true light has no settings here, and takes a cast as a usual surface with colors of its own (trace.js)
    if (p.marks !== undefined && !(p.marks in MARKS)) throw Object.assign(new Error(`there are no marks called '${p.marks}'`), { code: 'E162', hint: `The marks are ${Object.keys(MARKS).join(', ')}.` })
    return {
      m: node.matrix, tint: cast ? Copied.dress(node.shape, region) : color(tint, pal), shade: p.shade !== undefined ? color(p.shade, pal) : shadowOf(tint, pal), tip: color(p.fade ?? tint, pal),
      id: node.block?.node === node ? -1 - node.block.first : region + (node.shape?.plain ? .021 : .05 + .9 * ((node.key ??= hashId(node.path)))), glow: p.glow ?? 0, grain: p.grain ?? 1, look: MARKS[p.marks ?? 'plain'] + 32 * toneOf(node.wish?.tone ?? p.tone) + 512 * ((Math.round(clamp((p.darker ?? 0) + (node.wish?.darker ?? 0), -1, 1) * 7) + 16) % 16) + .499 * clamp(p.wear ?? .5), sway: [node.bend * .1, node.paintSway * .1],
      rise: node.root?.context.tile.emerge && node.shape?.label !== 'patch' ? [node.root.matrix[12], node.root.matrix[14], node.root.context.tile.near, node.root.context.tile.emerge] : null,
    }
  }

  // #region tick
  // Live settings are worked out again for this frame. Everything below a moving copy moves with it.
  tick(t, dt, pointer) {
    this.time = instant.t = t; this.U.time.value = t
    if (!this.graph) return
    if (this.settings.walk) this.goOn(dt); instant.walked = this.walked ?? 0
    if (this.tide) { this.tide.sliders.forEach((n, i) => { this.tide.values.value[i] = this.graph.values[n.slice(2)] ?? 0 }); this.dirtyShadow = true }
    if (this.turning) this.weather(); else if (this.windAt) this.blowing(this.settings); this.airborne(); if (this.planted?.thicket.renews && this.planted.thicket.growing && ++this.beating_ % 3 === 0) this.dirtyShadow = true
    lap('step'); this.session?.tick(dt, pointer); this.session?.adopt?.(this); lap('live')
    if (this.session?.marked) this.retread(dt)
    if (this.settings.follow) this.chase(dt)
    if (this.settings.glance) this.view = { lens: this.settings.lens, ...resolve(this.settings.glance, { t, walked: this.walked ?? 0, p: slidersOf(this.graph.values) }), exact: true }
    lap('lamps'); this.settle(dt); lap('live')
    // A stage for a visitor may let some of them wait: rests(node) says whether a copy keeps its old place in this step (../luma/eyes.js).
    const waits = !this.fresh && this.rests ? n => this.rests(n) : () => false
    const moved = new Set(this.fresh ? this.acting : this.acting.filter(n => !n.still && !waits(n)))
    this.fresh = false
    for (const node of this.moving) {
      if (waits(node)) continue
      const c = node.context; c.t = t; c.since = Stage.calm ? 1e6 : t - (node.start ??= t); if (node.self) c.self = node.self; c.player = pointer; c.near = (name, within) => this.session?.near({ at: { x: node.matrix[12], y: node.matrix[13], z: node.matrix[14] } }, name, within) ?? []
      let same = true
      for (const name of node.live) { c.setting = name; const box = name in MOVES ? node.move : node.paint, value = resolve(node.part.set[name], c); if (box[name] !== value) { box[name] = value; same = false } }
      if (!same) moved.add(node)
    }
    const refresh = (node, from) => {
      if (from) node.from = from(node)
      const before = node.matrix
      node.matrix = slid(this.graph.settle(node), node.slip)          // in a shared world, somebody may still be drawn a little beside his place (share.js)
      if (node.slot) this.rewrite(node)
      for (const line of node.lines) for (const kid of line.kids) { if (!kid.pose) kid.local ??= relative(before, kid.from); refresh(kid, k => multiply(node.matrix, k.pose ? k.pose() : k.local)) }      // a growing piece knows its own frame
      moved.delete(node)
    }
    if (moved.size) this.dirtyShadow = true
    if (this.session?.draw) { this.session.draw(this, t); this.dirtyShadow = true }                    // whoever lives in a table is written by its own program (tables.js)
    lap('rows'); for (const node of [...this.acting, ...this.moving]) if (moved.has(node) && !above(node, moved)) refresh(node)
    lap('skins'); for (const [shape, mesh] of this.meshes) if (bends(shape) && this.mold(shape, mesh)) this.dirtyShadow = true
    lap('lamps'); this.shine()
    if (this.growing && (this.beat = (this.beat ?? 0) + 1) % 24 === 0) this.light()           // the lamps of a growing plant move with it
    lap('send'); this.flush(); lap('page')
  }
  // #endregion

  // #region walked
  // How much of its walk has somebody done? The visitor of the large view, or else the part that goes along. An evening does not become a noon again,
  // so it never goes back, and it goes on a little late, so that nobody sees a step in the light.
  goOn(dt) {
    const { walk, walker } = this.settings, node = this.eyes ? null : this.graph.find(walker)[0], m = node?.matrix, at = this.eyes ? this.eyes.from.map((v, k) => k === 1 ? v - (this.settings.eyes ?? 1.6) : v) : node?.self ? [node.self.at.x, node.self.at.y, node.self.at.z] : m ? [m[12], m[13], m[14]] : null; if (!at) return
    const was = this.reached ?? 0, next = was * walk.seconds + 25; this.reached = Math.max(was, walk.far(at, next) < 25 ? walk.when(at, next) / walk.seconds : 0)          // only the next seconds count: a walk may come back to where it began
    const old = this.walked ?? 0; this.walked = old + Math.min((this.reached - old) * (1 - Math.exp(-1.2 * dt)), 3 * dt / walk.seconds)
  }
  // #endregion

  // #region retread
  // Where animals write on the ground, the trodden places are read again three times in a second. Farther away than 24 meters nobody would see it.
  retread(dt) {
    const land = this.land.children[0]?.geometry.attributes, s = this.settings
    if (!land || !s.trail || this.trodden === this.session && (this.sinceRead += dt) < .3) return
    this.trodden = this.session; this.sinceRead = 0
    const trail = reader(s.trail), p = land.position.array, along = land.along.array
    for (let i = 0; i < along.length; i++) { const x = p[3 * i], z = p[3 * i + 2]; if (x * x + z * z < 576) along[i] = 1 + clamp(trail(x, z)) }
    land.along.needsUpdate = true
  }
  // #endregion

  // Things that go along with whoever the camera follows: motes, the map of the shore, and the lamps.
  settle(dt) {
    const f = this.U.focus.value, look = this.seen?.look
    if (look) f.set(look[0], look[1] - 1, look[2])
    if (!this.graph.roaming?.size) return
    if (!look) f.set(this.settings.look[0], 0, this.settings.look[2])
    this.survey()
    if (this.dim || (this.since = (this.since ?? 0) + dt) > .25) { this.light(); this.since = 0 }
  }

  rewrite(node) {
    const [shape, i] = node.slot, mesh = this.meshes.get(shape), a = mesh.geometry.attributes, m = node.matrix
    this.changed(mesh, i)
    a.iA.setXYZW(i, m[0], m[4], m[8], m[12]); a.iB.setXYZW(i, m[1], m[5], m[9], m[13]); a.iC.setXYZW(i, m[2], m[6], m[10], m[14])
    if (node.live.some(n => n === 'tint' || n === 'glow' || n === 'fade' || n === 'shade')) { const d = this.dress(node); a.iTint.array.set(d.tint, i * 3); a.iShade.array.set(d.shade, i * 3); a.iTip.array.set(d.tip, i * 3); a.iData.array[i * 4 + 2] = d.glow }
  }

  // #region chase
  // The camera follows somebody: behind and above, a little late, and never with a hill in between.
  chase(dt) {
    const now = v => typeof v === 'function' ? v({ t: this.time, walked: this.walked ?? 0 }) : v, { name, ...how } = this.settings.follow, [behind, above, height, rate, turn, side_] = [how.behind, how.above, how.height, how.rate, how.turn, how.side].map(now)          // each of them may change along a walk
    const who = this.session?.led?.(name) ?? this.graph.find(name)[0], m = who?.matrix
    if (!who) return
    const at = who.self?.at ?? { x: m[12], y: m[13], z: m[14] }            // where it stands
    const heading = who.self?.heading ?? Math.atan2(m[8], m[10])           // which way it faces
    const head = [at.x, at.y + height, at.z]
    const v = this.view ??= { look: head, turn: heading, far: 1 }          // what the camera remembers

    // Close a share of the way. It depends on the time that has passed.
    const share = rate => 1 - Math.exp(-rate * dt)
    head[0] -= side_ * Math.cos(v.turn); head[2] += side_ * Math.sin(v.turn)          // to look past somebody: the point lies so many meters to the right
    v.look = v.look.map((q, i) => q + (head[i] - q) * share(rate))
    // shortWay turns to the left or to the right, whichever is shorter.
    // Stage.calm: this reader has asked for less motion.
    if (!Stage.calm) v.turn += shortWay(heading - v.turn) * share(turn)

    // Send a ray from the head to the point behind it where the camera wants to be.
    const long = Math.hypot(behind, above), side = -behind / long
    const back = [side * Math.sin(v.turn), above / long, side * Math.cos(v.turn)]
    const land = this.settings.ground ?? this.settings.base ?? -99
    const hill = hit(land, v.look, back, { reach: long })
    // A hill in between ends the ray. Stay in front of it: come closer at once, and go back slowly.
    const free = hill ? Math.max(.25, (hill.far - .3) / long) : 1          // the free share of the way
    v.far = free < v.far ? free : v.far + (free - v.far) * share(1)
    v.from = v.look.map((q, i) => q + back[i] * long * v.far)
  }
  // #endregion

  // Who looks at the scene? A visitor who walks through it (theater.js), or else the camera of the place, which may follow somebody.
  get seen() { return this.eyes ?? this.view }
  // How high is the ground that is drawn? A land that is not endless lies flatter from 26 meters on (see layLand). null: there is none.
  // feet: how high somebody stands. A land made by floors() has more than one floor (ways.js).
  footing(x, z, feet) {
    const s = this.settings, land = s.ground ?? s.base ?? null; if (land === null) return null
    if (feet !== undefined && kindOf(land) === 'field' && stateOf(land).decks) return floorBelow(land, x, z, feet, name => this.graph?.find(name)).y
    const y = reader(land)(x, z); return s.ground !== null && kindOf(s.ground) !== 'ground' && !this.charted ? y * (1 - .85 * clamp((Math.hypot(x, z) - 26) / 30)) : y
  }
  underfoot(x, z, feet) { const land = this.settings.ground ?? this.settings.base ?? null; return land !== null && kindOf(land) === 'field' && stateOf(land).decks ? floorBelow(land, x, z, feet, name => this.graph?.find(name)).on : null }
  aim(w, h) {
    const v = this.seen, s = v?.from ? { ...this.settings, ...v } : this.settings, o = this.eyes ? STILL : this.orbit, c = this.camera, d = s.from.map((v, i) => v - s.look[i]), r = Math.hypot(...d) * o.zoom
    const turn = Math.atan2(d[0], d[2]) + o.turn, own = Math.asin(d[1] / Math.hypot(...d)), tilt = clamp(own + o.tilt, s.exact ? Math.min(-.12, own) : -.12, 1.5)      // a camera that .view() has set may look up more steeply
    c.fov = s.lens; c.aspect = w / h
    if (c.aspect < 1.25) c.fov = Math.min(75, s.lens * Math.sqrt(1.5 / c.aspect))      // keep the subject in frame on tall screens
    c.position.set(s.look[0] + r * Math.sin(turn) * Math.cos(tilt), s.look[1] + r * Math.sin(tilt), s.look[2] + r * Math.cos(turn) * Math.cos(tilt))
    const floor = s.ground ?? (v ? s.base : null)
    if (floor !== null) c.position.y = Math.max(c.position.y, (this.eyes || kindOf(floor) === 'field' && stateOf(floor).decks ? this.footing(c.position.x, c.position.z, c.position.y) : reader(floor)(c.position.x, c.position.z)) + .35)          // whoever stands below a bridge does not stand on it
    if (s.water !== null) c.position.y = Math.max(c.position.y, s.water + .25)
    c.lookAt(...s.look); if (s.roll) c.rotateZ(s.roll); c.updateMatrixWorld(); c.updateProjectionMatrix()          // roll: whoever flies a curve leans into it
    this.U.eye.value.copy(c.position)
    if (v || this.graph?.roaming?.size) { this.water.position.x = c.position.x; this.water.position.z = c.position.z }
  }

  // #region depths
  // How far away everything is, without a color. `leave` names copies that are left out besides light and glass, which hide nothing.
  depths(camera, material = this.depth, leave = () => false) {
    const hidden = this.scene.children.filter(o => (o !== this.land || this.tide) && o !== this.copies && o.visible)
    hidden.push(...this.copies.children.filter(m => m.visible && (m.material === this.beam || Array.isArray(m.material) || leave(m))))
    hidden.forEach(o => o.visible = false)
    this.scene.overrideMaterial = material; gl.render(this.scene, camera)
    if (this.tide && this.land.children[0] && material === this.depth) { this.land.visible = true; this.copies.visible = false; this.scene.overrideMaterial = this.shade; gl.render(this.scene, camera); this.copies.visible = true }
    this.scene.overrideMaterial = null; hidden.forEach(o => o.visible = true)
  }
  // The scene in color. To find a color takes long, so first only the depths are drawn. Then the card asks for a color where a surface is the nearest one, and
  // nowhere else. For the same reason the sky comes last. Torn sheets are left out of the first round: they have holes, and depths know nothing of holes.
  colored(camera, material) {
    this.heaven.renderOrder = Stage.ordered ? 10 : -10
    if (Stage.ordered && !Stage.peek) this.depths(camera, material, m => torn(m.geometry))
    gl.render(this.scene, camera)
  }
  // #endregion
  // The camera that sees the reflection: the same one, turned over at the surface of the water. This also holds for a head that is tilted to the side.
  mirrored(c, m, y) {
    m.copy(c, false); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false
    m.matrixWorld.makeScale(1, -1, 1).multiply(c.matrixWorld).multiply(TURNED); m.matrixWorld.elements[13] += 2 * y
    m.matrix.copy(m.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.position.setFromMatrixPosition(m.matrixWorld); return m
  }

  castShadow() {
    if (this.settings.without.includes('shadows') || Stage.skip.has('shadows')) { this.U.sunView.value.set(0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 1); this.dirtyShadow = false; return }          // every point lies outside of the map, where nothing throws a shadow
    const s = this.settings, c = this.sunCamera, r = s.extent, d = this.U.sunDir.value, look = new T.Vector3(...(this.seen?.look ?? s.look))
    look.y = Math.max(0, look.y * .5)
    c.left = c.bottom = -r; c.right = c.top = r; c.far = 45 + (s.shadows?.[3] ?? 45); c.position.copy(look).addScaledVector(d, c.far - 45); c.lookAt(look); c.updateMatrixWorld()
    if (this.seen) {                                        // move the map of shadows by whole cells, or the edges of all shadows would crawl
      const cell = 2 * r / 2048, [x, y] = [0, 1].map(k => new T.Vector3().setFromMatrixColumn(c.matrixWorld, k)), off = v => { const q = look.dot(v); return Math.round(q / cell) * cell - q }
      c.position.addScaledVector(x, off(x)).addScaledVector(y, off(y)); c.updateMatrixWorld()
    }
    c.updateProjectionMatrix()
    this.U.sunView.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    this.sift(c, 'sun'); gl.setRenderTarget(sunMap); gl.clear(true, true, false); this.depths(c); this.whole()          // light and glass cast no shadow
    for (const g of [this.charted, this.planted, this.poured]) if (g?.sun.children.length) gl.render(g.sun, c)
    this.dirtyShadow = false; sunOwner = this           // one shadow map serves every stage on the page
  }

  draw(canvas, w, h) {
    const u = this.U, B = this.buffers(w, h), P = this.passes, { gap, usual } = strokesOf(this.sheet, w, h), tall = tallOf(w, h); instant.t = this.time
    this.charted?.dress(this.settings.regions, this.palettes, this.shown, this.settings.soils); this.floating?.materials(); this.wisping?.materials(); const floats = this.floating?.mesh.visible, winks = this.wisping?.light.visible
    if (Stage.fine < .8 && this.frame % 4 === 3 && (this.late = !this.late)) this.frame -= 3          // a slow computer draws the shadows half as often
    if (!this.paper && (gl.domElement.width !== w || gl.domElement.height !== h)) gl.setSize(w, h, false)
    this.aim(w, h)
    if (this.settings.veil) { this.deep ??= this.camera.far; const m = u.mist.value, far = Math.min(this.deep, m > .01 ? Math.max(40, 7 + (5.4 / m) ** (2 / 3) / .026) : Infinity); if (Math.abs(far - this.camera.far) > 2) { this.camera.far = far; this.camera.updateProjectionMatrix() } }
    if (window.__rest && performance.now() - (this.done ?? -1e9) < window.__rest) return false        // a test without a graphics card asks for few pictures, and everything else goes on
    lap('camera'); this.high = h; if (this.planted || this.poured) { this.planted?.materials(); this.poured?.materials(); this.looks.write(this.palettes, this.shown) } this.numbers(); this.pixel.value = h * 1.3; u.gap.value = gap; u.perPixel.value = 2 * Math.tan(this.camera.fov * Math.PI / 360) / h; u.widen.value = this.settings.widen ?? 0; u.usual.value = usual
    if (this.darkens()) { lap('sun'); this.castShadow() }
    const wants = this.mine.water?.asks
    if (this.water.visible && wants?.has('bottom')) { lap('under'); this.lookUnder(B) }
    if (Stage.skip.has('mirror') && this.water.visible) { gl.setRenderTarget(B.mirror); gl.clear(true, true, false) } else
    if (this.water.visible && (!wants || wants.has('mirror') || wants.has('usual'))) {      // the reflection: the same world, seen from below the water
      lap('mirror'); const m = this.mirrored(this.camera, this.mirrorCamera, this.settings.water)
      const eye = u.eye.value.clone(); u.eye.value.copy(m.position)
      this.water.visible = this.motes.visible = false; if (floats) this.floating.mesh.visible = false; if (winks) this.wisping.light.visible = false; u.mirror.value = 1; this.upsideDown(true)
      this.sift(this.both ? this.mirrored(this.both, this.bothBelow ??= new T.PerspectiveCamera(), this.settings.water) : m, 'mirror'); gl.setRenderTarget(B.mirror); gl.clear(true, true, false); this.colored(m, this.depthAbove); this.whole()
      this.water.visible = true; if (floats) this.floating.mesh.visible = true; if (winks) this.wisping.light.visible = true; this.motes.visible = this.settings.motes > 0; u.mirror.value = 0; u.eye.value.copy(eye); this.upsideDown(false)
      this.waterU.reflection.value = B.mirror.texture; this.waterU.mirrorView.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse)
    }
    lap('scene'); this.number(Stage.peek === 'orders'); this.sift(this.held ?? this.other() ?? this.both ?? this.camera, 'eye'); this.told = { sent: Math.round(this.sent), orders: this.orders }; gl.setRenderTarget(B.main); gl.clear(true, true, false); this.colored(this.camera); this.whole()

    const [colors, shapes, hints] = B.main.texture, q = [1 / B.a.width, 1 / B.a.height], [spread, beams] = this.settings.without.includes('shine') ? [0, 0] : this.settings.shine
    lap('glow'); const glows = !Stage.skip.has('glow') && !this.lent; if (!glows && !this.lent) for (const b of [B.a, B.shafts]) { gl.setRenderTarget(b); gl.clear(true, false, false) }
    if (glows) pass(P.bright, B.a, { colors, texel: [1 / w, 1 / h], amount: Math.min(1, spread) })
    if (glows) for (const k of this.halos().map(k => k * Math.max(1, spread))) { pass(P.blur, B.b, { colors: B.a.texture, dir: [q[0] * k, 0] }); pass(P.blur, B.a, { colors: B.b.texture, dir: [0, q[1] * k] }) }
    const sun = u.sunDir.value.clone().multiplyScalar(80).add(this.camera.position), ahead = sun.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new T.Vector3())) > 0
    sun.project(this.camera)
    if (glows) pass(P.shafts, B.shafts, { colors, shapes, sun: [sun.x * .5 + .5, sun.y * .5 + .5], amount: ahead && this.settings.far ? .62 * clamp(u.mist.value, 0, 1.3) * beams * Math.max(1, beams) * u.sunPower.value : 0, narrow: 3.4 * Math.max(1, beams), most: beams > 1 ? .6 : 0 })
    if (glows) { pass(P.blur, B.b, { colors: B.shafts.texture, dir: [q[0] * .6, 0] }); pass(P.blur, B.shafts, { colors: B.b.texture, dir: [0, q[1] * .6] }) }
    this.drawn = { w, h, B, tall }
    if (Stage.peek) this.peep(canvas); else this.print(canvas, this.sheet)
    this.done = performance.now(); lap('page')
  }

  // #region ready
  // Make all programs of a picture before it is drawn.
  // rest gives the page a turn, and told hears how much is done.
  async ready(canvas, w, h, rest, told = () => {}) {
    const all = this.programs(canvas, w, h), end = performance.now() + 90000
    let left = all
    while (left.length && performance.now() < end) {
      const made = left.filter(q => q.program.isReady())
      for (const q of made) { useOnce(q); await rest() }    // one triangle in one pixel
      left = left.filter(q => !made.includes(q))
      told(1 - left.length / all.length)
      if (!made.length) await rest()
    }
    return all.length - left.length
  }
  // #endregion
  // Which programs does a picture need? It is gone through with a `render` that draws nothing: whoever would be drawn asks for his program, and the card begins to make it. Nothing of it reaches the page.
  programs(canvas, w, h) {
    const { render } = gl, asked = new Map()
    gl.render = (scene, camera) => scene.traverseVisible(thing => {
      if (!thing.material) return
      for (const material of [scene.overrideMaterial ?? thing.material].flat()) {
        const target = gl.getRenderTarget(), key = [material.uuid, thing.isInstancedMesh, target?.uuid].join()
        if (!asked.has(key)) asked.set(key, ask({ thing, material, scene, camera, target }))
      }
    })
    this.hand = () => {}; this.done = -1e9; this.dirtyShadow = true
    try { this.draw(canvas, w, h) } finally { gl.render = render; delete this.hand; this.done = -1e9; this.dirtyShadow = true }
    return [...asked.values()]
  }

  // How many forms of what has grown are still being made by helpers (helpers.js). 0: everything is there.
  get waiting() { return (this.planted?.thicket.waiting ?? 0) + (this.late_?.size ?? 0) }
  // Another look at everything: 'forms', 'cells', 'layers', 'regions', or null for the usual one.
  get lens() { return this.looking }
  set lens(name) { if (name && !LOOKS_.includes(name)) fail('E566', `the stage has no lens called '${name}'`, "There are 'forms', 'cells', 'layers', 'regions' and 'net', and null for none."); if (this.looking === (name ?? null)) return; this.looking = name ?? null; this.own() }
  // Layers of what has grown can be left out and put back. whose() tells who is drawn at a pixel: number is the third one of the hidden picture of shapes. { layer, form, row, at }, or null.
  layer(name, on = true) { this.planted?.layer(name, on); this.dirtyShadow = true }
  get layers() { return this.planted?.thicket.beds.map(({ name, size, n, on, layer }) => ({ name, size, count: n, on, why: layer.why ?? null })) ?? [] }
  // others: whoever draws something of his own that is no copy of the graph, such as a throng. He has a number, and answers member(slot), where() and solids(eye).
  whose(number) { const q = rowOf(number); if (q?.thing === 30 && q.row >= THRONGS) { const r = q.row - THRONGS; for (const o of this.others ?? []) if (o.number === r >> 13) { const node = o.member(r & 8191); return node ? { node } : null } return null } if (q?.thing === 30) { const node = this.blocks?.whose(q.row); return node ? { node } : null } return this.planted?.whose(number) ?? null }
  // Whoever stands at (x, z) and is so wide is pushed aside by trunks and rocks that have grown here.
  aside(x, z, room = .3, y = null) { return this.planted ? this.planted.thicket.aside(x, z, room, y) : [x, z] }
  // In the mirror, the same things have grown, in simpler forms.
  upsideDown(on) { for (const g of [this.planted, this.poured]) if (g) { g.groups.eye.visible = !on; g.groups.mirror.visible = on } }

  // A very large picture was taken, and its hidden pictures fill the memory of the card. Let go of them, unless this canvas still needs that size.
  static forget(w, h, canvas) {
    const key = w + 'x' + h, b = targets[key]; if (!b || canvas?.width === w && canvas.height === h) return
    for (const n of ['main', 'mirror', 'under_', 'a', 'b', 'shafts', 'print', 'meter']) b[n]?.dispose(); delete targets[key]
  }

  tailor(text) { return text }
  // lent: this picture was made from another one, whose glow still holds (../luma/eyes.js).
  buffers(w, h) { this.lent = false; return buffers(w, h) }
  // How wide the glow is spread, one round after the other. A stage may do with fewer (../luma/visits.js).
  halos() { return [1, 2.2] }
  /** Which prepared group of the grown and poured things serves this pass: 'eye', 'mirror' or 'sun'. A stage that adds a pass says here which one it is. */
  groupOf(pass) { return pass }
  // Is it time for a new map of shadows?
  darkens() { return this.dirtyShadow || sunOwner !== this || (this.frame = (this.frame ?? 0) + 1) % 4 === 0 }

  // What lies below the surface of the water, as it is seen from above, without the air in between.
  lookUnder(B) {
    const u = this.U, far = u.far.value, hide = [this.water, this.motes, this.heaven, this.floating?.mesh, this.wisping?.light, this.wisping?.smoke].filter(Boolean), were = hide.map(o => o.visible), back = gl.getClearColor(new T.Color())
    hide.forEach(o => { o.visible = false }); u.mirror.value = 2; u.far.value = 0
    gl.setClearColor(new T.Color(...color('deep', this.palette))); gl.setRenderTarget(B.under); gl.clear(true, true, false); gl.render(this.scene, this.camera)
    gl.setClearColor(back); hide.forEach((o, i) => { o.visible = were[i] }); u.mirror.value = 0; u.far.value = far; this.waterU.under.value = B.under.texture
  }

  // One picture from another camera, on another canvas, such as a page of a journal. Afterwards everything is as it was.
  still(canvas, w, h, { from, look, lens }) {
    const { view, orbit, eyes } = this, focus = this.U.focus.value, at = focus.clone()
    this.eyes = null; this.view = { ...view, from, look, lens, exact: true }; this.orbit = { turn: 0, tilt: 0, zoom: 1 }; focus.set(look[0], look[1] - 1, look[2]); this.dirtyShadow = true
    this.done = -1e9; this.draw(canvas, w, h)                 // this one is never left out
    this.view = view; this.orbit = orbit; this.eyes = eyes; focus.copy(at); this.dirtyShadow = true
  }

  // A press of the place itself wins, unless the reader wants the same print everywhere (Stage.always). Otherwise the reader's choice at the top of the page decides.
  get sheet() { const own = this.settings.style; return kindOf(own) === 'press' && !(Stage.always && Stage.style) ? own : sheetOf(Stage.style ?? own) }
  // #region print
  // Print the scene that was drawn last: the lines first, then paper and plates. The hidden pictures stay where they are, so that
  // one scene can be printed several times. part is the piece of the paper that is wanted, and wide and high are its size in pixels.
  print(canvas, press, options) { lap('lines'); this.outline(press); lap('print'); this.put(canvas, engrave(press), press, options) }
  outline(press) {
    const { w, h, B } = this.drawn, { pen, meter, spot } = engrave(press), [colors, shapes, hints] = B.main.texture
    if (!this.pens.has(pen.text)) this.pens.set(pen.text, screenPass(this.rework(this.tailor(INK)).replace('//PEN', () => (this.words ? SMALL.replace(BASE, '') : SMALL) + pen.text), { ...this.U, colors: uni(null), shapes: uni(null), hints: uni(null), bloom: uni(null), shafts: uni(null), size: uni(new T.Vector2()), tanHalf: uni(new T.Vector2()), nib: uni(1), corners: uni(1), bright: uni(1), amount: uni(.5), unit: uni(1), world: uni(new T.Matrix3()), k: uni([]) }))
    pass(this.pens.get(pen.text), B.print, { corners: this.traced || this.settings.without.includes('light') ? 0 : 1, colors, shapes, hints, bloom: B.a.texture, shafts: B.shafts.texture, size: [w, h], nib: Math.max(.8, this.drawn.tall / 620) * turnedOf(press).lines, bright: 2 ** (.8 * turnedOf(press).light), ...this.given(press, pen.numbers) })
    if (meter && !this.metered) pass(this.passes.meter, B.meter, { colors: B.print.texture, spot: this.inkOf(spot) })
  }
  put(canvas, made, press, { part = [0, 0, 1, 1], wide = this.drawn.w, high = this.drawn.h, which = 0 } = {}) {
    const { w, h, B } = this.drawn, [, shapes, hints] = B.main.texture, inks = Object.fromEntries(made.inks.map(n => ['ink_' + n, this.inkOf(n)]))
    if (!sheets.has(made.text)) {
      if (sheets.size > 40) { const [old, m] = sheets.entries().next().value; m.dispose(); sheets.delete(old) }
      sheets.set(made.text, screenPass(made.text, { colors: uni(null), shapes: uni(null), hints: uni(null), meter: uni(null), size: uni(new T.Vector2()), part: uni(new T.Vector4()), turned: uni(new T.Vector4(0, 1, 1, 1)), spot: uni(new T.Vector3()), amount: uni(.5), unit: uni(1), world: uni(new T.Matrix3()), eye: uni(new T.Vector3()), tanHalf: uni(new T.Vector2()), k: uni([]), which: uni(0), ...Object.fromEntries(made.inks.map(n => ['ink_' + n, uni(new T.Vector3())])) }))
    }
    if (!this.paper && (gl.domElement.width < wide || gl.domElement.height < high)) gl.setSize(Math.max(w, wide), Math.max(h, high), false)
    if (!this.paper) gl.setViewport(0, 0, wide, high)
    pass(sheets.get(made.text), this.paper, { colors: B.print.texture, shapes, hints, meter: B.meter.texture, size: [w, h], part, spot: this.inkOf(made.spot), which, ...inks, ...this.given(press, made.numbers) })
    if (!this.paper) this.hand(canvas, wide, high)
  }
  // What the card has drawn goes onto the canvas in the page.
  hand(canvas, wide, high) {
    lap('copy'); const c2 = canvas.getContext('2d')
    if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high }
    c2.drawImage(gl.domElement, 0, gl.domElement.height - high, wide, high, 0, 0, wide, high)
  }
  // ---- for whoever wants to see the inside (stats.js)
  // One of the hidden pictures in place of the print: only the colors, the directions of the surfaces, how far away everything is, or a color of its own for every copy or every order.
  peep(canvas) {
    const { w, h, B } = this.drawn, [colors, shapes] = B.main.texture; lap('print'); gl.setViewport(0, 0, w, h)
    pass(this.passes.peek ??= screenPass(PEEK, { colors: uni(null), shapes: uni(null), how: uni(0) }), null, { colors, shapes, how: { triangles: 0, colors: 0, directions: 1, distance: 2, copies: 3, orders: 4 }[Stage.peek] ?? 0 }); this.hand(canvas, w, h)
  }
  // Each order gets a number, which is told to the surface just before it is drawn. And with 'triangles', only the edges of the triangles are drawn.
  number(on) {
    const edges = Stage.peek === 'triangles'; if (this.numbered === on && this.edged === edges && !on) return
    this.numbered = on; this.edged = edges; for (const m of new Set([this.surface, this.beam, this.rim, this.glass, ...this.land.children.map(m => m.material)])) m.wireframe = edges
    let k = 0; for (const mesh of this.meshes.values()) { const n = ++k; mesh.onBeforeRender = on ? (r, s, c, g, m) => { this.U.order.value = n; m.uniformsNeedUpdate = true } : () => {} }
    for (const mesh of this.land.children) mesh.onBeforeRender = on ? (r, s, c, g, m) => { this.U.order.value = .5; m.uniformsNeedUpdate = true } : () => {}
    this.U.order.value = 0
  }
  // Many points at once, on the graphics card: the third machine for a kernel. The points go there as a picture, a small program looks at each of them,
  // and the results come back as a second picture. For a single list this takes longer than on the processor, because of the way there and back.
  static compute(kernel, points, values = {}) {
    renderer(); const n = points.length / 3, wide = Math.min(n, 1024), high = Math.ceil(n / wide), data = new Float32Array(4 * wide * high); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) data[4 * i + k] = points[3 * i + k]
    const from = new T.DataTexture(data, wide, high, T.RGBAFormat, T.FloatType), to = new T.WebGLRenderTarget(wide, high, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); from.needsUpdate = true
    const text = cardOf(kernel.slopesGraph, 'kernel_', { values: Object.fromEntries(Object.entries(values).map(([n, v]) => [n, `(${v.toFixed(7)})`])) }), m = screenPass(`precision highp float;precision highp int;uniform highp sampler2D points;out vec4 o;\n${CARD}\n${text}\nvoid main(){vec3 at=texelFetch(points,ivec2(gl_FragCoord.xy),0).xyz;o=kernel_(at);}`, { points: uni(from) })
    pass(m, to, {}); const got = new Float32Array(4 * wide * high); gl.readRenderTargetPixels(to, 0, 0, wide, high, got); gl.setRenderTarget(null); m.dispose(); to.dispose(); from.dispose()
    return got.subarray(0, 4 * n)          // for every point the value, and its slopes along x, y and z
  }
  // Does the card accept this program? If not, its answer says what is wrong.
  static fault(text) {
    const c = renderer().getContext(), s = c.createShader(c.FRAGMENT_SHADER); c.shaderSource(s, '#version 300 es\n' + text); c.compileShader(s)
    const said = c.getShaderParameter(s, c.COMPILE_STATUS) ? null : c.getShaderInfoLog(s) || 'The card does not accept this program.'; c.deleteShader(s); return said
  }
  // Show one box of a graph as a picture. Without a number it is the last one, the result.
  peek(canvas, picture, which = picture.steps.length - 1, options) { this.put(canvas, proof(picture), this.sheet, { ...options, which }) }
  // #endregion
  // #region reveal
  // Draw one of the hidden pictures of this scene on a canvas. sun: the view from the sun, near things light and far things dark. mirror: the view from below the water.
  // under: what lies in the water. colors: light and air, before any line is drawn. far: how far away everything is. bright: only what shines. glow: the same, blurred. beams: the rays around the sun.
  reveal(canvas, name, wide, high) {
    const { w, h, B } = this.drawn, r = this.settings.extent, q = this.passes, [colors, shapes] = B.main.texture
    if (name === 'sun' && sunOwner !== this) this.castShadow()
    if (name === 'bright') pass(q.bright, B.b, { colors, texel: [1 / w, 1 / h], amount: 5 })
    const wide_ = Math.min(43, Math.max(r * .6, r / Math.max(.1, Math.tan(Math.asin(this.U.sunDir.value.y)))))          // level ground runs from this much nearer to this much farther away
    const what = { sun: [sunMap.depthTexture, 1, 1 + (this.sunCamera.far - 46 - wide_) * 89 / (this.sunCamera.far - 1), 2 * wide_ * 89 / (this.sunCamera.far - 1)], mirror: [B.mirror.texture], under: [B.under.texture], colors: [colors], far: [shapes, 2, 2, 45], bright: [B.b.texture], glow: [B.a.texture], beams: [B.shafts.texture] }[name]
    if (gl.domElement.width < wide || gl.domElement.height < high) gl.setSize(Math.max(w, wide), Math.max(h, high), false)
    gl.setViewport(0, 0, wide, high); pass(q.show, null, { colors: what[0], how: [what[1] ?? 0, what[2] ?? 0, what[3] ?? 1] })
    if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high }
    canvas.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - high, wide, high, 0, 0, wide, high)
  }
  // What the map of the sun says about a point: its place on the map, from 0 to 1, how far it is from the sun's camera, and the distance that the map holds there. In meters.
  fromSun(point) {
    if (sunOwner !== this || this.dirtyShadow) this.castShadow()
    const p = new T.Vector3(...point).applyMatrix4(this.U.sunView.value).multiplyScalar(.5).addScalar(.5), one = this.one ??= new T.WebGLRenderTarget(1, 1, { type: T.FloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), got = new Float32Array(4)
    pass(this.passes.one, one, { colors: sunMap.depthTexture, at: [p.x, p.y] }); gl.readRenderTargetPixels(one, 0, 0, 1, 1, got)
    return { x: p.x, y: p.y, own: 1 + 89 * p.z, map: 1 + 89 * got[0], way: this.U.sunDir.value.toArray() }
  }
  // #endregion
  given(press, numbers) { const s = press.state; return { k: listOf(numbers, { values: this.graph?.values, t: this.time }), amount: Stage.amounts?.[Object.keys(prints).find(n => prints[n] === press)] ?? s.slider?.[1] ?? .5, unit: this.drawn.tall / 625 * turnedOf(press).size, turned: (({ light, colors, grain, corners }) => [light, colors, grain, corners])(turnedOf(press)), world: new T.Matrix3().setFromMatrix4(this.camera.matrixWorld), eye: this.camera.position.toArray(), tanHalf: [Math.tan(this.camera.fov * Math.PI / 360) * this.drawn.w / this.drawn.h, Math.tan(this.camera.fov * Math.PI / 360)] } }
  inkOf(ink) { return color(ink?.op ? ink.name ?? ink.hex : ink, this.palette).map(v => v ** (1 / 2.2)) }

  // Which copy is under this point of the canvas? Used for clicks.
  ray(x, y) { const v = new T.Vector3(x * 2 - 1, 1 - y * 2, .5).unproject(this.camera), d = v.sub(this.camera.position).normalize(); return { from: this.camera.position.toArray(), to: d.toArray() } }
  // Where does the line from the eye through a place of the picture meet the ground, or the water? x and y are from 0 to 1.
  spot(x, y) {
    const { from, to } = this.ray(x, y), s = this.settings, ground = reader(s.ground ?? s.base ?? 0)
    for (let d = .5; d < 60; d += .08 + d * .008) { const p = from.map((v, k) => v + to[k] * d); if (p[1] <= Math.max(ground(p[0], p[2]), s.water ?? -99)) return { x: p[0], y: p[1], z: p[2] } }
    return null
  }
  // Where on the picture does a point of the world appear? From 0 to 1 across and down. The third number is its distance, negative behind the camera.
  onPaper([x, y, z]) {
    const v = this.camera.matrixWorldInverse.elements, p = this.camera.projectionMatrix.elements
    const a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], c = v[2] * x + v[6] * y + v[10] * z + v[14]
    return [p[0] * a / -c * .5 + .5, .5 - p[5] * b / -c * .5, -c]
  }
  // While nobody sees this stage, the graphics card does not have to hold its meshes. They are sent there again with the next picture.
  rest() { this.planted?.rest(); this.charted?.rest(); this.scene.traverse(m => m.geometry?.dispose()); for (const m of this.meshes.values()) { for (const k in m.sets) m.sets[k].g.dispose(); m.sets = {} } }
  dispose() {
    if (sunOwner === this) sunOwner = null; this.blocks?.close(); this.planted?.dispose(); this.poured?.dispose(); this.charted?.dispose(); this.floating?.dispose(); this.wisping?.dispose(); this.looks.dispose()
    for (const m of this.meshes.values()) for (const k in m.sets) m.sets[k].g.dispose()
    this.scene.traverse(m => { m.geometry?.dispose(); m.dispose?.(); [m.material].flat().forEach(q => q?.dispose()) }); this.waterU.landMap.value?.dispose()
    for (const m of [this.surface, this.beam, this.glass, this.rim, this.depth, this.depthAbove, ...Object.values(this.passes), ...this.pens.values()]) m?.dispose?.()
  }
}

const isTile = node => !!node && !!tileOf(node.context) && !tileOf(node.up?.context)
export const ROWS = [['iA', 4], ['iB', 4], ['iC', 4], ['iTint', 3], ['iShade', 3], ['iTip', 3], ['iData', 4], ['iSway', 2], ['iRise', 4]]      // what is stored for each copy, and how many numbers it takes
// Some surfaces have a color of their own at every corner: a lump of several tints, and plants that were melted with their colors.
const ownColors = shape => shape.label === 'cast' ? null : shape.label === 'lump' || !bends(shape) ? shape.mesh().hue : null
const MOVES = { turn: 1, tilt: 1, roll: 1, lift: 1, push: 1, size: 1, follow: 1 }
const hashId = path => { let h = 7; for (let i = 0; i < path.length; i++) h = Math.imul(h ^ path.charCodeAt(i), 16777619); h ^= h >>> 15; return ((Math.imul(h, 2246822507) ^ h >>> 13) >>> 0) / 4294967296 }
const M = () => new T.Matrix4(), SIEVE = M(), TURNED = M().makeScale(1, -1, 1)
export const torn = g => g.torn ??= !!g.attributes.across?.array.some(v => v > 5)          // forms.js writes the size of the holes into this number
const relative = (a, b) => M().fromArray(a).invert().multiply(M().fromArray(b)).toArray()
const above = (node, set) => { for (let a = node.up; a; a = a.up) if (set.has(a)) return true; return false }
