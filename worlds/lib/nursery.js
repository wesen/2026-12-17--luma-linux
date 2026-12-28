// The garden of the coneback. She eats leaves and cones all day, and their seeds go through her. Where she lets them fall, young trees come up beside her way, one after the other, in a row around the whole glade: the smallest one where she has just been, and the next ones always a little higher.
// After eight rounds a tree is as high as her mouth, and when she comes by the next time she eats it. So the garden is always there, and no tree in it is ever old. In a wood that nobody walks through it would be dark.
// A tree is a function of the time: seed number n falls at the moment n, at the place where she is then. Nobody has to remember anything.
import { random } from './core.js'
import { blade, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { nearestTo, soft, TAU } from './earth.js'

// #region garden
// cow: one of the giants, { moment(t, run), round }. many trees in so many rounds: two numbers without a common factor, so every seed finds a place of its own. free(x, z): moves a spot out of a trunk, or off a way.
export const GARDEN = { many: 27, rounds: 8, high: 2.5 }
export function garden(world, cow, { free = (x, z) => [x, z], seed = 1 } = {}) {
  const { many, rounds, high } = GARDEN, round = cow.round, every = rounds * round / many, rng = random('garden' + seed), run = { at: {} }, height = (x, z) => world.tables.height.at(x, z), rowA = new Float32Array(4 * many), rowB = new Float32Array(4 * many)
  const ways = world.ways.filter(w => w.kind === 'trodden').flatMap(w => w.points), way = nearestTo(ways.map(p => [p[0], p[2]]), 99), near = p => [99, ...world.wonders.map(w => Math.hypot(w.at[0] - p[0], w.at[1] - p[1]))]
  // All places, one for each seed: behind her, and to that side on which nobody walks.
  let mx = 0, mz = 0; for (let k = 0; k < 24; k++) { cow.moment(k * round / 24, run); mx += run.at.x / 24; mz += run.at.z / 24 }
  // The calf walks on the outside of her, so they stand still farther out. Where she rests, more than one seed falls, and each of them wants some room.
  const spots = []; for (let n = 0; n < many; n++) {
    cow.moment((n * every) % round, run); const { x, z, turn } = run.at, fx = Math.sin(turn), fz = Math.cos(turn), out = Math.sign((x - mx) * fz - (z - mz) * fx) || 1; let best = null, most = -1e9
    for (let k = 0; k < 14; k++) { const side = k % 7 === 6 ? -out : out, a = side * rng(3.9, 5.4), b = -2.2 + rng(-1.7, 1.7), p = free(x + a * fz + b * fx, z - a * fx + b * fz); let room = 3; for (const s of spots) room = Math.min(room, Math.hypot(s.x - p[0], s.z - p[1])); const v = room - (side === out ? 0 : 1.2) - 14 * Math.max(0, 1.9 - way(...p)) - (height(...p) < .2 ? 9 : 0) - 2 * Math.max(0, 5.4 - Math.min(...near(p))); if (v > most) { most = v; best = p } }
    spots.push({ x: best[0], z: best[1], from: [x - 3.4 * fx, z - 3.4 * fz], turn: rng(TAU), size: most < -2 ? 0 : rng(.82, 1.18), luck: rng() })
  }
  const middle = [mx, mz]; let reach = 0; for (const s of spots) reach = Math.max(reach, Math.hypot(s.x - mx, s.z - mz))
  // How old is the tree at place k, in seconds, and how high? At its end she eats it from the top.
  const lasts = rounds * round, age = (k, t) => (((t - k * every) % lasts) + lasts) % lasts, tall = (k, t) => { const a = age(k, t), u = a / lasts; return high * spots[k].size * (.10 * soft(9, 30, a) + .90 * soft(.03, .86, u) ** .9) * (1 - .93 * soft(lasts - 7.5, lasts - 2.5, a)) }
  function tend({ t }) { spots.forEach((s, k) => { const a = age(k, t), fall = soft(0, .6, a), x = s.from[0] + (s.x - s.from[0]) * fall, z = s.from[1] + (s.z - s.from[1]) * fall; rowA.set([x, z, s.turn, tall(k, t)], 4 * k); rowB.set([a / lasts, s.size * soft(0, .1, a) * (1 - .8 * soft(.12, .5, a / lasts)), s.luck, 2.3 * Math.max(0, 1 - (a / .6) ** 2)], 4 * k) }); return { rowA, rowB } }
  return { key: 'garden', of: 'forest', bodies: saplings(), many, motion: SAPLINGS, rows: 2, spots, middle, reach, lasts, every, age, tall, tend }
}
// #endregion

// #region saplings
// A stem, and leaves in pairs that come out one after the other. At its foot lies what it has grown from. Limb: 1 for the stem, 2 for the heap, and from 10 on the leaves, each with the height at which it sits (hip.y) and its number.
export const SAPLINGS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.at=vec3(rowA.x,land(rowA.xy)+rowB.w-.02,rowA.y);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));b.pose=rowA.w;b.show=step(.004,rowB.y+rowA.w);b.fresh=.55*(1.-smoothstep(.0,.5,rowB.x));b.beat=time*.9+rowB.z*30.;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float h=b.pose,lean=.10*sin(rowB.z*40.);
  if(limb<1.5){float u=p.y;p=vec3(p.x*(.35+.65*h/2.5),u*h,p.z*(.35+.65*h/2.5));p.x+=lean*h*u*u+.03*h*u*u*sin(b.beat);}
  else if(limb<2.5)p*=rowB.y;
  else{float k=limb-10.,out_=smoothstep(.02+.075*k,.10+.095*k,h/2.5+.02),s=out_*(.30+.36*h);vec3 q=p*s;float u=hip.y;q.y-=.10*s*sin(b.beat*1.3+k)*length(p.xz);p=q+vec3(lean*h*u*u+.03*h*u*u*sin(b.beat),u*h,0.);if(out_<.02)p=vec3(0.,-.1,0.);}
}`
const saplings = () => [[6, 4, 12, 3, 9, 4], [3, 2, 7, 1, 5, 2]].map(([sides, rings, leaves, fold, round, tall]) => bodyOf([
  { shape: tube([[0, 0, 0], [.02, .5, .02], [0, 1, 0]], u => .055 - .040 * u).sides(sides).steps(rings), limb: 1, marks: 'bark', tint: 'wood', shade: 'stain', fade: 'moss' },
  { shape: turned([[.34, -.05], [.30, .08], [.17, .19], [0, .24]]).sides(round).steps(tall), limb: 2, marks: 'stone', tint: 'stain', shade: 'ink', fade: 'wood' },
  ...Array.from({ length: leaves }, (_, i) => { const u = (i + 1) / leaves; return { shape: blade({ length: 1, width: .42, curl: .75, belly: .52, fold: .16 }).steps(fold + 1), turn: 137.5 * i, tilt: 74 - 34 * u, limb: 10 + 9 * u, hip: [0, .22 + .78 * u, 0], marks: 'leaf', tint: 'moss', shade: 'deep', fade: 'mint', dye: 2 } }),
], [{ marks: 'bark', tint: 'wood', shade: 'stain', fade: 'moss' }, { marks: 'stone', tint: 'stain', shade: 'ink', fade: 'wood' }, { marks: 'leaf', tint: 'moss', shade: 'deep', fade: 'mint' }]))
// #endregion
