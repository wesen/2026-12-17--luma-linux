// Understorey: the second world, as a kit. It has been built by other people for another place: a building that nobody ever told to stop. Its plants, trees and props were taken over file by file (growths.js, cablewood.js, heap.js, props.js),
// and here stands only what one has to know about them, and who plays which role. What was built is gray. Only what lives has a color, and it glows.
// It is large, so it is loaded when a program names it (later.js).
import './reverie.js'          // this and the next line: by the front door, so that the library stays one file for the reader (pack.mjs)
import { part, live, aloft, orb, tube, times, polar, press, kit, said } from './reverie.js'
import * as ready from './kit.js'
import * as growths from './growths.js'
import * as wood from './cablewood.js'
import * as props from './props.js'
import { Heap } from './heap.js'
import { NAMES } from './palettes.js'
import { meet } from './bare.js'

// #region understorey
const GRAY = Object.fromEntries('101214 3a3f42 fbfdf8 202426 2a2e30 1c1f21 141617 0a0b0c 050506 4a4c4d 8a8d8d 565a59 6b6f6d 2c2f30 0b0d0e 3a403e 5ff2c2 0c1012 c9cfcc 9da19f 54585a 7a7d7b 454849 8fe4ff 22c7e8 ff3b30 a24dff d8cf9a ffb04a'.split(' ').map((hex, i) => [NAMES[i], hex]))
// White ink on black. The light stays as weak as it is (other prints make a dark picture brighter), and a color is kept only where one of its three parts is bright. In this world, only what lives is that bright.
const bright = color => color.red().over(color.green()).over(color.blue())
const scratched = press('White ink').paper(({ color }) => color.power(1.5).times(1.35).richer(bright(color).ramp(.38, .6)), { tooth: .03, corners: .3 }).pen(({ far }) => far.band(3, 40).mix(1.5, .8)).plate('#dfe6e0', ({ edge, crease }) => edge.times(.85).over(crease.times(.42)))
const bulb = (size, tint, glow = 1) => part('bulb').shape(orb({ size, detail: 1 })).tint(tint).shade(tint).glow(glow)
// A footbridge out of a grating and two railings, and a lid that somebody has put over a hole.
const gangway = () => { const h = new Heap(); h.box('steel', [-1, .3, -4.7], [1, .42, 4.7]); for (let i = 0; i < 9; i++) h.box('dark', [-.95, .42, -4.5 + i], [.95, .47, -3.7 + i]); for (const x of [-1, 1]) { h.beam('steel', [x, .3, -4.7], [x, .3, 4.7], .12, .22); h.pipe('steel', [[x, 1.35, -4.6], [x, 1.35, 4.6]], .035); for (let i = 0; i < 6; i++) h.pipe('steel', [[x, .4, -4.5 + 1.8 * i], [x, 1.35, -4.5 + 1.8 * i]], .028) } return h.made('gangway') }
const lid = () => { const h = new Heap(); h.box('plate', [-.5, -.02, -.4], [.5, .05, .4]); h.box('print', [-.42, .05, -.05], [.42, .056, .05]); return h.made('lid') }
// Somebody above still delivers. On its way, things have begun to grow in it.
const load = () => part('load').emit(props.container({ open: true, seed: 5, number: '007' })).emit(part('cable').shape(tube([[0, 0, 0], [0, 9, 0], [0, 20, 0]], .05).sides(4)).tint('stone').shade('slate'), aloft([[-1, 2.6, 2.6], [1, 2.6, 2.6], [-1, 2.6, -2.6], [1, 2.6, -2.6]]))
  .emit(growths.threads({ long: 5, strands: 10 }), aloft([[-1, .1, 1.6], [.8, .1, -1.2], [.2, .1, 2.7]])).emit(growths.crust({ wide: 1.6 }), aloft([[.9, 2.5, 1.2]])).emit(bulb(.5, 'light', .9), aloft([[0, 1.5, 0]]))
const moths = () => part('moths').emit(bulb(.09, 'flower', .9).follow(live(({ t, i }) => polar(137.5 * i + (60 - i) * .6 * t, 1.2 + 3 * (i * .618 % 1), .8 + 3.2 * (i * .755 % 1) + .3 * Math.sin(2 * t + i)))), times(44))
const eyes = () => part('eyes').emit(props.vent({ size: .9 })).emit(bulb(.075, 'mint', live(c => .05 + .95 * said(c, 'out', 1))).lift(live(c => .1 * said(c, 'out', 1) - .1)), aloft([[-.09, .5, .33], [.09, .5, .33]]))

export const understorey = meet(kit('Understorey').says('A building that nobody ever told to stop, and what has moved into it.')
  .things({
    legtree: () => growths.legtree(), cabletree: () => growths.cabletree(), capstack: () => growths.capstack({ height: 5, caps: 7 }), cablegate: () => wood.cablegate(), gangway, load, tank: () => props.tank(),
    tagbush: () => growths.tagbush(), aerial: () => growths.aerial(), dish: () => growths.dish(), ribbonfern: () => growths.ribbonfern(), hosevine: () => growths.hosevine(), fibre: () => growths.fibre(), valve: () => growths.valve(), deadling: () => growths.deadling(), pod: () => growths.podsac(),
    mat: () => growths.mat(), crust: () => growths.crust(), scrap: () => growths.scrap(), cablestump: () => growths.cablestump(), rebar: () => growths.rebar(), crate: () => props.crate(), drum: ({ lies = false }) => props.drum({ lies }), container: ({ open = false }) => props.container({ open }), vent: () => props.vent(), spool: () => props.spool(),
    lamppost: () => props.lamppost(), fusefruit: () => growths.fusefruit(), bench: () => props.bench(), stool: () => props.stool(), cup: () => props.cup(), lid, moths, eyes, visitor: () => ready.traveler(),
    ninedish: () => wood.ninedish(), cablelog: () => wood.cablelog(), switches: () => props.switches(), stove: () => props.stove(), fan: () => props.fan(), junction: () => props.junction(), door: () => props.door(), ladder: () => props.ladder(), railing: () => props.railing(), washing: () => props.washing(), rails: () => props.rails(), pipeend: () => props.pipeend(),
  })
  .about({
    legtree: { says: 'Cables that have taken root. One can walk below it.', tags: ['plant', 'old'], front: null }, cabletree: { says: 'A trunk of cables, and pulses of light in it.', tags: ['plant'], front: null, fits: { high: [9, 12] } }, capstack: { says: 'Fungi, one above the other.', tags: ['plant'], front: null }, cablegate: { says: 'Two trees that have grown together over the way.', tags: ['plant', 'old'], front: 0, fits: { high: [10, 12] } },
    gangway: { says: 'A grating with two railings.', tags: ['made'], on: 'water', front: 0 }, load: { says: 'It hangs on four cables, and somebody has forgotten it.', tags: ['made', 'lost'], on: 'air', front: 0 }, tank: { says: 'Somebody has cut three round windows into it.', tags: ['house'], front: 90 },
    tagbush: { says: 'It rattles, because its leaves are tags.', tags: ['plant'], front: null }, aerial: { says: 'It blinks, and another one answers.', tags: ['plant'], front: null }, dish: { says: 'It turns to whatever sends.', tags: ['plant'], front: null }, ribbonfern: { says: 'A fern out of ribbon cable.', tags: ['plant'], front: null }, hosevine: { says: 'Hoses that climb.', tags: ['plant'], front: 0, fits: { high: 4.12 } },
    fibre: { says: 'Grass with light at its tips.', tags: ['plant'], front: null }, valve: { says: 'Glass bulbs that are still warm.', tags: ['plant'], front: null }, deadling: { says: 'It stopped walking a long time ago.', tags: ['lost', 'animal'], front: 0 }, pod: { says: 'Something in it moves.', tags: ['plant'], front: null },
    mat: { says: 'A flat growth with a rim of light.', tags: ['plant'], front: null }, crust: { says: 'It has grown out of a machine, or into one.', tags: ['plant'], front: null }, scrap: { says: 'What falls down all the time.', tags: ['made'], front: null }, cablestump: { says: 'Somebody has cut it, and it goes on growing.', tags: ['plant', 'old'], front: null },
    rebar: { says: 'A broken corner of a wall.', tags: ['stone'], front: null }, crate: { says: 'It has a number, and nobody has the list.', tags: ['vessel'], front: 0 }, drum: { says: 'Nobody has opened it, and that is good.', tags: ['vessel'], front: null }, container: { says: 'As large as a room.', tags: ['vessel'], front: 0 }, vent: { says: 'Warm air comes out of it.', tags: ['made'], front: 0, fits: { high: 0.94 } }, spool: { says: 'Cable, for whatever comes next.', tags: ['made'], front: 0, centered: true, fits: { high: 1.79 } },
    lamppost: { says: 'Its light has been on for longer than anybody knows.', tags: ['made'], front: 0, fits: { high: 4.2 } }, fusefruit: { says: 'It hangs in the trees and glows.', tags: ['plant'], on: 'ceiling', front: null }, bench: { says: 'Slats on two feet.', tags: ['furniture'], front: 0 }, stool: { says: 'A stool with a ring for the feet.', tags: ['furniture'], front: null }, cup: { says: 'It is clean. So somebody comes here.', tags: ['lost', 'vessel'], front: 0 },
    lid: { says: 'There is a hole below it.', tags: ['made'], front: 0 }, moths: { says: 'They fly to every lamp.', tags: ['animal'], on: 'air' }, eyes: { says: 'Two eyes in a vent. They close when somebody comes.', tags: ['animal'], front: 0 }, visitor: { says: 'A visitor with a hand lamp.', tags: ['person'], front: 0, paints: { flower: 'light' } },
    ninedish: { says: 'Nine dishes would be better. It has one.', tags: ['plant'], front: 0, fits: { high: 14.48 } }, cablelog: { says: 'A trunk that has fallen.', tags: ['plant', 'old'], front: 0, fits: { high: 2.28 } }, switches: { says: 'A wall that still thinks.', tags: ['made'], front: 0, fits: { high: 3.1 } }, stove: { says: 'Somebody has put a kettle on it.', tags: ['furniture'], front: 0, fits: { high: 2.8 } }, fan: { says: 'It turns, and nobody knows for whom.', tags: ['made'], front: 0, on: 'air' }, junction: { says: 'Three pipes and a door.', tags: ['made'], front: 0, fits: { high: 2.04 } },
    door: { says: 'It has a number.', tags: ['piece'], front: 0, fits: { high: 2.3 } }, ladder: { says: 'Fourteen rungs.', tags: ['piece'], front: 0, centered: true, fits: { high: 4.91 } }, railing: { says: 'Four meters of railing.', tags: ['piece'], front: 0, fits: { high: 1.12 } }, washing: { says: 'So people live here.', tags: ['lost'], front: 0, fits: { high: 2.5 } }, rails: { says: 'Four meters of track.', tags: ['piece'], front: 0, fits: { high: 0.08 } }, pipeend: { says: 'It drips.', tags: ['made'], front: 0, centered: true, fits: { high: 1.44 } },
  })
  .roles({
    landmark: 'legtree', giant: 'load', gate: 'cablegate', bridge: 'gangway', dwelling: 'tank', tree: { cabletree: 3, capstack: 2 }, bush: ['tagbush', 'aerial', 'dish', 'ribbonfern'], herb: { fibre: 3, valve: 1, pod: 1, deadling: .3 }, cover: { mat: 2, crust: 1, scrap: 2 }, rock: { crate: 2, drum: 2, rebar: 3, cablestump: 1, container: .7 },
    step: 'lid', lamp: 'lamppost', hanging: 'fusefruit', seat: ['bench', 'stool'], trace: 'cup', swarm: 'moths', shy: 'eyes', guest: 'visitor',
  })
  .habit('aerial', ({ water }) => water < 2.5 ? 5 : .4).habit('mat', ({ water, shade }) => (water < 3 ? 3 : .6) + shade).habit('scrap', ({ way }) => way < 4 ? 2 : .7)
  .light(p => p.palette(GRAY).sun(-52, 46, .42).mist(.42).print(scratched)).ground({ soil: { kind: 'stone', tint: 'slate', light: 'stone', shade: 'dark' }, rock: { kind: 'beds', tint: 'slate', light: 'stone', shade: 'dark', stain: 'slate' }, way: 'stone' }))
// #endregion
