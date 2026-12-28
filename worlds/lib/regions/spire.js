// 7. The Whorl: somebody was at home here. Its geometry is in whorl.js. Here is what lies around its foot, and how the shell sits on it.
import { biotope } from '../biotope.js'
import { by, plants as P, edged } from './shared.js'
import { luck, rough, soft, wavy } from '../earth.js'
import { BREAKS, SPIRAL, broken, ledgeLand, outer, skinAt, standing, turnAt } from '../whorl.js'

// From the first dune in the south and from the moor in the west one sees the foot of the shell, and nothing high may stand in front of it.
const SEEN = (x, z) => z > 0 && Math.abs(x) < .42 * z || x < 0 && Math.abs(z) < .5 * -x

// On the ledges the thick and the open take turns: between two places from which one looks out, there is a garden. 0 where the lip is broken, 1 in the middle of a garden.
const garden = t => { let far = 99; for (const b of BREAKS) far = Math.min(far, Math.abs(t - b) * 6.28 * outer(b)); return soft(6, 13, far) * (.55 + .45 * soft(.25, .5, .5 + .5 * Math.sin(17 * t + 1))) * soft(3.42, 3.3, t) }
const onLedges = (at, high, f) => { if (high < 14) return 0; const s = standing(at.x, at.z); return s ? f(garden(s.t), s.wall, s.far, s.t) : 0 }
// What hangs down from the wall and from the lip above. On the western side, stairs hang there, and in the northeast the spring comes out.
const free = t => { const d = ((SPIRAL.from + 360 * t) % 360 + 360) % 360; return broken(t) < .05 && !(d > 225 && d < 345) && !(t > .7 && Math.abs(((d - 145 + 540) % 360) - 180) < 22) }
const veils = () => { const out = []; for (let t = .06, i = 0; t < 4.3; t += 2.6 / (6.28 * outer(t)), i++) { const g = t < 1 ? .55 : garden(t - 1); if (!free(t) || luck(i, 3) > .3 + .6 * g) continue; const { at: [x, y, z], turn, tall } = skinAt(t, .85); out.push([x, y, z, turn + .3 * (luck(i, 4) - .5), (.55 + .8 * luck(i, 5)) * Math.min(1.7, .5 + tall / 16)]) } return out }
const beards = () => { const out = []; for (let t = 1.02, i = 0; t < 4.3; t += 1.5 / (6.28 * outer(t)), i++) { if (!free(t) || luck(i, 6) > .85 * garden(t - 1)) continue; const v = .2 + .32 * luck(i, 7), { at: [x, y, z], turn, tall } = skinAt(t, v, .25); if (tall < 5) continue; out.push([x, y, z, turn + .5 * (luck(i, 8) - .5), .5 + .7 * luck(i, 9)]) } return out }

export const spire = {
  key: 'whorl', title: 'The Whorl', radius: 50, middle: [0, 0],
  says: 'An empty shell, as large as a mountain. It breathes, and nobody knows who has lived in it.',
  shape: 'a spiral with ribs that leans to the southeast', palette: 'Vermilion Basin', night: 'Night Bloom', paint: ['#e9dcc4', '#f7efdd'],
  ground: { soil: 'shell', patch: 'moss', share: .35, size: 7, rock: 'shell', way: 'foam' },
  rock: .6, shore: 9, wild: .5,
  grows: ['canopy', 'curtain', 'moss', 'cushion', 'grass'], lives: ['swallow', 'medusa', 'neighbor', 'lodger'],
  wonders: [
    { key: 'whorl', title: 'The Whorl', world: [0, 0], high: 84, near: 58, keep: 0, chapter: 10, says: 'Something enormous has lived here. It is gone, and the shell has begun to live by itself.' },
    { key: 'mouth', title: 'The Mouth', shell: [.806, .1], high: 16, near: 13, keep: 0, chapter: 24, says: 'The spring comes out of it, and every three minutes the breath.' },
    { key: 'eye', title: 'The Needle’s Eye', shell: [3.9, .1], high: 28, near: 9, keep: 0, chapter: 8, says: 'A tree that divides and closes again, on the highest point of the world. Who lights the lamp in it?' },
  ],
  views: [
    { key: 'window', title: 'A window of the first chamber', from: { world: [-17.4, -40.6] }, look: { region: 'yard', up: 5 }, lens: 58, shape: 'the Rust Garden in a round window', frame: 'the dark wall of the chamber', calm: { shell: [-.02, .8, 1] } },
    { key: 'west', title: 'The ledge: west', from: { shell: [.17, .9, 1.6] }, look: { region: 'moor', up: 6 }, lens: 64, shape: 'the moor and its needle', frame: 'a rib on the left, the edge below', calm: { shell: [.2, 1.4, -4] } },
    { key: 'south', title: 'The ledge: south', from: { shell: [.42, .9, 1.6] }, look: { region: 'landing', up: 0 }, lens: 60, shape: 'the beach where one began, with the ribs of the hull', frame: 'horns of the lip', calm: { world: [6, 0, 112] } },
    { key: 'east', title: 'The ledge: east', from: { shell: [.68, .9, 1.6] }, look: { region: 'forest', up: 16 }, lens: 60, shape: 'the roof of the forest, and one dead crown above it', frame: 'a garden on the right', calm: { world: [90, 24, 10] } },
    { key: 'north', title: 'The ledge: north', from: { shell: [.93, .9, 1.6] }, look: { region: 'throat', up: 26 }, lens: 62, shape: 'the gorge with its bridge, and the sea behind it', frame: 'a tree that has split the shell', calm: { world: [-2, 30, -78] } },
    { key: 'crown', title: 'The crown', from: { shell: [3.46, .5, 1.6] }, look: { shell: [3.95, .1, 13] }, lens: 74, shape: 'the tree with an eye, and a lamp in it', frame: 'the horns of the crown', calm: { shell: [3.8, .5, 1] } },
  ],
  stands: [
    ['veil', [P.creeperLong, P.creeperRed], 'hanging', 0, veils, { triangles: 700, reach: 260, why: 'Hangs from the lip, wherever a garden lies below it.' }],
    ['beard', [P.creeper, P.creeperLong], 'hanging', 0, beards, { triangles: 500, reach: 120, why: 'Holds on to the wall, where it bulges.' }],
  ],
  measure(x, z) { return Math.sqrt(x * x + z * z) - 59 },
  // What has broken off lies around its foot, and moss has made a slope of it.
  // On the ledges soil has gathered along the wall, and gardens stand in it. The edge stays bare: there one looks.
  rhythm: [.8, .3, .8, .3, .8, .3, .8, .3, .6, .3, .6, .2, .4, .2],
  grow: () => edged(biotope('Shell gardens')
    .floor({ moss: ({ foot, noise }) => .9 * by(foot, 4) * soft(.3, .5, noise(5)), straw: ({ noise }) => .5 * soft(.5, .65, noise(8, 3)) }))
    .giants(P.greattree, { apart: 23, dense: ({ high, way, at }) => high < 13 && way > 8 && !SEEN(at.x, at.z) ? .7 : 0, size: [.55, .9], thick: 0 })
    .rocks([P.crag, P.mossrock], { apart: 5, dense: ({ foot, high }) => high < 14 ? .16 + .5 * by(foot, 7) : .12 * by(foot, 3), size: [.5, 1.2] })
    .trees(P.umbrellaLow, { apart: 4.6, dense: ({ high, at }) => high < 13 ? .3 : onLedges(at, high, (g, wall) => g * soft(8, 5, wall)), size: [.6, 1.25], clear: .8, triangles: 2400 })
    .trees(P.fernpalm, { apart: 3.4, dense: ({ high, at }) => high < 13 ? .12 : onLedges(at, high, (g, wall) => .8 * g * soft(7.5, 4.5, wall)), size: [.55, 1], clear: .6, triangles: 900 })
    .bushes(P.thicketLow, { apart: 2.3, dense: ({ foot, high, at }) => high < 14 ? .1 + .7 * by(foot, 3.4) : onLedges(at, high, (g, wall, far) => .1 + .8 * g * Math.max(soft(8, 5, wall), .5 * soft(6.5, 4, far))), clear: .5 })
    .bushes(P.broadleaf, { apart: 1.15, dense: ({ foot, high, at }) => high < 14 ? .06 + .85 * by(foot, 2.8) : onLedges(at, high, (g, wall, far) => g * Math.max(soft(8, 5, wall), .55 * soft(6.5, 4, far))), reach: 40 })
    .bushes(P.broadleafs, { apart: 1.5, dense: ({ high, at }) => onLedges(at, high, (g, wall) => .9 * g * soft(7.5, 5, wall)), reach: 45, name: 'tall leaves' })
    .bushes(P.fernlet, { apart: 1, dense: ({ foot, high, at }) => high < 14 ? .1 + .7 * by(foot, 3.4) : onLedges(at, high, (g, wall, far) => .08 + .8 * g * Math.max(soft(8, 5, wall), .6 * soft(6.5, 4, far))), reach: 40 })
    .herbs(P.blooms, { apart: .75, drifts: 6, share: .35, dense: ({ foot }) => .2 + .8 * by(foot, 5) })
    .herbs(P.cushion, { apart: 1.2, dense: ({ foot }) => .1 + .6 * by(foot, 3) })
    .cover(P.straw, { apart: .7, drifts: 4, share: .5, reach: 14 }),
  land({ seed }) {
    return (x, z) => {
      const r = Math.sqrt(x * x + z * z), a = Math.atan2(x, z), heaps = 1.7 * soft(.1, .7, wavy(9 * a, r / 9, 1, seed)) + .8 * wavy(x, z, 8, seed + 1)
      return 7.6 + 3.2 * soft(64, 49, r) + heaps * soft(74, 58, r) * soft(47, 54, r) + 1.5 * soft(20, -60, x) + .1 * rough(x, z, 3, seed)
    }
  },
  // In the southwest the lip has come down. Its pieces lie on a heap that leans on the wall, and one can climb over them to the ledge.
  raise({ seed }) {
    const a = 322 / 360 * Math.PI * 2, c = Math.sin(a), d = Math.cos(a)
    return (x, z) => { const s = x * c + z * d - 46.4; if (s < -6 || s > 34) return -99; const side = Math.abs(x * d - z * c); if (side > 26) return -99; return 24.3 - .55 * Math.max(0, s) - 1.25 * Math.max(0, side - 2.6 - .22 * s) + (.55 * wavy(x, z, 4, seed + 60) + .7 * wavy(x, z, 9, seed + 61)) * soft(1, 6, s) }
  },
  // The shell itself. null: this point lies outside.
  shell: ledgeLand,
}
