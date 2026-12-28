// One of the marchers: a round back, six thin legs that move in two groups of three, and what it carries. Every sixth of them has a leaf like a sail, every tenth a crumb of light. Thousands of them walk over the sands (swarms.js), and some come ashore where something has been washed up (shore.js).
// luck.y says what this one carries: a leaf below .17, and a crumb between .17 and .27. b.beat is the phase of its steps.
import { orb, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { hold } from './earth.js'

// #region marcher
export const MARCHES = `
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<2.5){float s=limb<1.5?1.:-1.,k=sin(b.beat)*s,up_=max(0.,cos(b.beat)*s),far=smoothstep(.12,.36,abs(p.x));p.z+=.085*k*far;p.y+=.07*up_*far;}
  else if(limb<3.5){if(luck.y>.17){p=vec3(0.,.05,0.);return;}float a=.16*sin(time*1.3+luck.x*20.)+.12;turned(p,n,hip,vec3(1.,0.,0.),-a);turned(p,n,hip,vec3(0.,0.,1.),.10*sin(b.beat));}
  else if(luck.y<.17||luck.y>.27)p=vec3(0.,.05,0.);
}`
const leg = (s, z, group) => { const a = [.15 * s, .12, z], b = [.29 * s, .19, z * 1.35], c = [.37 * s, 0, z * 1.7], w = .022; return { group, list: [[a, [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w]], [[b[0], b[1], b[2] - w], c, [b[0], b[1], b[2] + w]]] } }
const LEGS = [1, -1].flatMap(s => [.15, 0, -.15].map((z, i) => leg(s, z, (i + (s > 0 ? 0 : 1)) % 2 + 1))), sail = (() => { const q = [[-.11, .36, .05], [-.2, .58, .07], [-.13, .80, .08]], rib = [[0, .2, 0], [0, .40, -.02], [0, .62, -.02], [.01, .82, .02], [.03, .98, .10]], r = q.map(([x, y, z]) => [-x + .01, y + .02, z]), side = e => [[rib[0], e[0], rib[1]], [rib[1], e[0], e[1]], [rib[1], e[1], rib[2]], [rib[2], e[1], e[2]], [rib[2], e[2], rib[3]], [rib[3], e[2], rib[4]]]; return { triangles: [...side(q), ...side(r)], along: ([, y]) => hold((y - .2) / .8) } })()
const MARCHPAINTS = [{ tint: 'flower', shade: 'wine', fade: 'light', marks: 'skin' }, { tint: 'ink', shade: 'ink', tone: 'black' }, { tint: 'mint', shade: 'moss', fade: 'foam', marks: 'plain', tone: 'strokes' }, { tint: 'light', shade: 'sun', fade: 'light', glow: [0, 1] }]
export const marcherBodies = () => [
  bodyOf([
    { shape: turned([[.19, .05], [.24, .09], [.22, .19], [.12, .29], [0, .32]]).sides(8).steps(4), size: [1, 1, 1.25], dye: 0 }, { shape: [[[-.09, .10, .25], [.09, .10, .25], [0, .19, .28]], [[-.09, .10, .25], [0, .19, .28], [0, .09, .39]], [[0, .19, .28], [.09, .10, .25], [0, .09, .39]]], dye: 1 },
    ...[1, 2].map(g => ({ shape: LEGS.filter(l => l.group === g).flatMap(l => l.list), limb: g, dye: 1 })), { shape: sail, limb: 3, hip: [0, .2, 0], dye: 2 }, { shape: orb({ size: .19, detail: 0 }), at: [0, .40, 0], limb: 4, dye: 3 },
  ], MARCHPAINTS),
  bodyOf([{ shape: [[[0, .33, 0], [.24, .03, .27], [-.24, .03, .27]], [[0, .33, 0], [-.24, .03, .27], [-.2, .03, -.3]], [[0, .33, 0], [-.2, .03, -.3], [.2, .03, -.3]], [[0, .33, 0], [.2, .03, -.3], [.24, .03, .27]]], dye: 0 }, { shape: { triangles: [[[0, .2, 0], [-.2, .58, .05], [.03, .98, .1]], [[0, .2, 0], [.03, .98, .1], [.21, .6, .05]]], along: sail.along }, limb: 3, hip: [0, .2, 0], dye: 2 }], MARCHPAINTS),
]
// #endregion
