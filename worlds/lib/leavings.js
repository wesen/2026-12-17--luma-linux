// What is left of the hunter's meals. By day it sleeps beside a rock on the moor, and whoever goes there can read what it lives on, even if he has never seen it hunt:
// black wings as thin as paper, which tremble in the wind, some ribs and the straw from the back of a moorling, and two pale plates of a young coneback. Nobody carries these away, because nothing on them can be eaten.
import { random } from './core.js'
import { blade, tube } from './shapes.js'
import { bodyOf } from './throng.js'
import { left } from './flock.js'
import { tuft } from './herd.js'
import { TAU } from './earth.js'

// #region leavings
// bed: [x, z, turn], where it sleeps (hunts().home in stalker.js). near(x, z, reach): everything solid around a point. They lie two meters away from it, on the side from which one comes, where the ground is level and nothing stands.
export function leavings(world, [bx, bz], { near = () => [], seed = 1 } = {}) {
  const height = (x, z) => world.tables.height.at(x, z), from = world.ways.flatMap(w => w.points).reduce((a, p) => Math.hypot(p[0] - bx, p[2] - bz) < Math.hypot(a[0] - bx, a[2] - bz) ? p : a, [1e6, 0, 1e6]), to = Math.atan2(from[0] - bx, from[2] - bz); let best = null
  for (let k = -6; k <= 6; k++) for (const far of [2.1, 2.5, 2.9]) { const a = to + .22 * k, x = bx + far * Math.sin(a), z = bz + far * Math.cos(a), rough = Math.max(...[0, 1, 2, 3, 4, 5].map(i => Math.abs(height(x + Math.sin(i), z + Math.cos(i)) - height(x, z)))), price = .5 * Math.abs(k) * .22 + rough + 4 * near(x, z, .9).length + .2 * far; if (!best || price < best.price) best = { x, z, turn: a, price } }
  return { at: [best.x, best.z], turn: best.turn, bodies: leftBodies(seed), many: 1, luck: new Float32Array(4), motion: LEAVINGS }
}
// bed_: x, z, and which way they look. Every piece lies on the ground below it, and the wings (limb 2) tremble when a gust comes by.
export const LEAVINGS = `
uniform vec3 bed_;
Body live(){Body b=Body(vec3(bed_.x,land(bed_.xy),bed_.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);face(b,vec3(sin(bed_.z),0.,cos(bed_.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb>1.5)turned(p,n,hip,normalize(vec3(sin(hip.x*40.),0.,cos(hip.z*40.))),(.10+.30*max(0.,sin(time*.7-hip.x*1.3)))*sin(time*(15.+3.*sin(hip.z*30.))+hip.x*30.)*.45);
  vec3 w=b.at+b.x*hip.x+b.z*hip.z;p.y+=land(w.xz)-b.at.y;
}`
const WING = [[[0, 0, 0], [.33, .01, .06], [.03, 0, -.22]], [[.33, .01, .06], [.68, 0, -.28], [.03, 0, -.22]]]
const LEFTPAINTS = [{ tint: 'ink', shade: 'ink', fade: 'petal', tone: 'black' }, { tint: 'foam', shade: 'petal', fade: 'light', marks: 'bark', tone: 'strokes' }, { tint: 'straw', shade: 'stain', fade: 'foam', tone: 'white' }, { tint: 'straw', shade: 'stain', fade: 'petal', marks: 'leaf' }]
export const leftBodies = (seed = 1) => [true, false].map(fine => {
  const rng = random('leavings' + seed), wings = Array.from({ length: 12 }, (_, i) => { const a = i * 2.39996 + rng(-.3, .3), r = .25 + .30 * Math.sqrt(i + .5), at = [1.25 * r * Math.sin(a), .035 + .004 * i, .8 * r * Math.cos(a)], up = i % 4 === 1; return { shape: i % 2 ? WING : WING.map(t => t.map(left)), size: rng(.62, .92), at, turn: rng(360), tilt: up ? rng(-74, -52) : rng(-9, 9), roll: up ? rng(-20, 20) : rng(-12, 12), limb: 2, hip: at, dye: 0 } })
  const ribs = fine ? Array.from({ length: 6 }, (_, i) => { const at = [-.62 + .015 * i, -.03, -.28 + .095 * i], k = 1 - .1 * Math.abs(i - 2.4); return { shape: tube([[0, 0, 0], [.13 * k, .16 * k, .01], [.10 * k, .33 * k, .03], [-.03, .43 * k, .05]], u => .017 - .009 * u).sides(4).steps(5), at, limb: 1, hip: [at[0], 0, at[2]], dye: 1 } }) : []
  return bodyOf([...wings, ...ribs,
    { shape: tuft(fine ? 16 : 5, 5), size: .52, at: [.72, .09, -.42], turn: 130, tilt: 78, limb: 1, hip: [.72, 0, -.42], dye: 2 },
    { shape: blade({ length: .62, width: .60, curl: -.45, fold: .3, belly: .5 }).steps(fine ? 6 : 2), at: [.34, .02, .44], turn: 205, tilt: 62, limb: 1, hip: [.34, 0, .44], dye: 3 },
    { shape: blade({ length: .50, width: .50, curl: -.55, fold: .3, belly: .5 }).steps(fine ? 6 : 2), at: [-.30, .06, .62], turn: 60, tilt: 96, limb: 1, hip: [-.30, 0, .62], dye: 3 },
  ], LEFTPAINTS)
})
// #endregion
