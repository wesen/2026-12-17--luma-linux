// The people of the lamps, and two others.
// The people walk from pillar to pillar with their lamps, and count. What they count, they do not say. As soon as a stranger comes, one lamp after the other goes under its cap of tin, and they stand still like posts. Only the breath in the tins on their backs still glows a little, so whoever knows that can find them. If he stands still for a while, without a lamp of his own, they lift the caps again and go on, close by, and count him too.
// Somebody has a red lamp, and goes around on this floor, always a bend ahead. One sees it for two or three seconds, and when one arrives, there is a hook that still swings, and a cup that still steams. And before it somebody runs, with bare feet. Neither of them is ever named, and what they have to do with each other nobody says. Whoever changes something here: read the history of floor 1 first (sagafirst.js).
import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'
import { orb, tube, turned } from './shapes.js'
import { glares, keeper } from './tenants.js'
import { loft } from './heavy.js'
import { mood } from './dark.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, fract = v => v - Math.floor(v), short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))

// #region line
// A way as a line that somebody can walk along: points [x, z] or [x, z, y]. Without a height of its own a point lies on the ground. at(s) gives [x, y, z, which way], s in meters. A closed way has no end, and on an open one they turn round.
export function lineOf(points, { closed = false, high = () => 0 } = {}) {
  const P = closed ? [...points, points[0]] : points, far = [0]; for (let i = 1; i < P.length; i++) far.push(far[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const long = far.at(-1)
  return { long, closed, at(s) { const q = closed ? ((s % long) + long) % long : hold(s, 0, long); let i = 1; while (i < P.length - 1 && far[i] < q) i++; const a = P[i - 1], b = P[i], u = hold((q - far[i - 1]) / (far[i] - far[i - 1] || 1)), x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; return [x, a[2] === undefined ? high(x, z) : a[2] + ((b[2] ?? a[2]) - a[2]) * u, z, Math.atan2(b[0] - a[0], b[1] - a[1])] } }
}
// #endregion

// ---------------------------------------------------------------- the people of the lamps

// #region people
// rounds: [{ way: [[x, z], …], closed, from: how many meters along it they begin, many: 1 to 3, small: true for one who is small, stops: [[share of the way, seconds, which way they look], …] }, …]. SHY: from so many meters on they put out their lamps. TRUST: after so many seconds without a sound and without a lamp they light them again.
export const SHY = 20, TRUST = 9
export function lampfolkOn(stage, rounds, { seed = 1, high = () => 0 } = {}) {
  const rng = random('lampfolk ' + seed), who = [], groups = rounds.map((r, n) => {
    const line = lineOf(r.way, { closed: r.closed, high }), g = { n, line, s: r.from ?? rng(0, line.long), way: r.from === undefined && rng() < .5 && !r.closed ? -1 : 1, does: 'walks', since: 9, stops: (r.stops ?? [[rng(.1, .4), rng(7, 12)], [rng(.6, .9), rng(7, 12)]]).map(([share, wait, look]) => ({ s: share * line.long, wait, look: look ?? null })), next: 0, near: false, counted: false, folk: [] }, many = r.many ?? 1 + Math.floor(rng(0, 2.6))
    for (let k = 0; k < many; k++) { const small = r.small || k === 2 || many === 2 && k === 1 && rng() < .35, w = { i: who.length, k, g, small, size: small ? rng(.60, .68) : rng(.93, 1.07), late: 1.9 * k + rng(0, .4), side: k ? rng(-.5, .5) : 0, luck: rng(), x: 0, y: 0, z: 0, turn: 0, phase: rng(), step: 0, bow: 0, look: 0, lamp: 1, hand: 0, shut: 0, sway: [0, 0], pull: [0, 0], seen: false, hum: 0 }; g.folk.push(w); who.push(w) } return g
  })
  const many = Math.max(1, who.length), rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'lampbearers', bodies: folkBodies(), many, motion: LAMPFOLK, rows: 4 })
  return { t, who, groups, tend(_, { t: time, dt, fresh, dark, guest, eye, lights, heard, says }) {
    let any = false, close = false; const hums = []
    for (const g of groups) {
      let near = 1e9, front = null; for (const w of g.folk) { const d = Math.hypot(w.x - guest.x, w.z - guest.z); if (d < near) { near = d; front = w } } g.far = near; if (fresh) near = 1e9
      const [mx, , mz] = g.line.at(g.s), bright = dark.flare > 0 && dark.awake(mx, mz) < .6, red = dark.lamp.on && !glares(dark.lamp), loud = red ? guest.speed > 2.4 || dark.noise > .5 : dark.lamp.on || guest.speed > .35 || dark.noise > .3, quiet = guest.still > TRUST && !dark.lamp.on; g.since += dt
      if (g.does !== 'hides' && g.does !== 'bows' && near < SHY && loud && Math.abs(front.y - guest.y) < 9) { g.does = 'hides'; g.since = 0; g.front = front }
      else if (bright && g.does !== 'bows') { g.does = 'bows'; g.since = 0; g.front = g.folk[0] }
      else if (g.does === 'bows' && !bright) { g.does = 'lights'; g.since = -1 }
      else if (g.does === 'hides') { if (near > SHY + 4 || quiet || red && !loud) g.calm = (g.calm ?? 0) + dt; else g.calm = 0; if (g.calm > (quiet ? 1 : 2.5)) { g.does = 'lights'; g.since = 0; g.calm = 0 } }
      else if (g.does === 'lights' && g.since > 2.6) { g.does = 'walks'; g.since = 0 }
      else if (g.does === 'counts' && g.since > g.stop.wait) { g.does = 'walks'; g.since = 0 }
      // They know a red lamp. They let it go by, and bow a little.
      else if (red && near < 10 && (g.does === 'walks' || g.does === 'counts') && !(time < g.again) && Math.abs(front.y - guest.y) < 5) { g.does = 'greets'; g.since = 0; g.again = time + 80 }
      else if (g.does === 'greets' && g.since > 5.5 && near > 4 || g.does === 'greets' && g.since > 14) { g.does = 'walks'; g.since = 0 }
      // Whoever has stood still beside their way is counted, too: while they pass him, each of them makes a stroke.
      const passes = g.does === 'walks' && quiet && near < 8; if (g.does === 'walks' && !fresh) {
        g.s += g.way * .82 * dt; const { long, closed } = g.line; if (closed) g.s = ((g.s % long) + long) % long; else if (g.s <= 0 || g.s >= long) { g.s = hold(g.s, 0, long); g.way = -g.way }
        const stop = g.stops.find(q => Math.abs(q.s - g.s) < .3 && g.last !== q); if (stop && !passes) { g.does = 'counts'; g.since = 0; g.stop = stop; g.last = stop } else if (g.last && Math.abs(g.last.s - g.s) > 4) g.last = null
      }
      for (const w of g.folk) {
        const late = g.does === 'counts' && w.k ? lerp(w.late, 1.15 + .95 * (w.k - 1), soft(.5, 3.2, g.since)) : w.late, [x, y, z, a] = g.line.at(g.s - g.way * (w.came = fresh ? late : towards(w.came ?? late, late, dt, 1.4))), to = a + (g.way < 0 ? Math.PI : 0), gx = x + w.side * Math.cos(a), gz = z - w.side * Math.sin(a), d = Math.hypot(x - eye[0], z - eye[2]); w.seen = d < 330 || fresh; if (!w.seen) continue; any = true; if (d < 30) close = true
        const ox = w.x, oz = w.z, first = fresh || w.y === 0 && ox === 0; if (first) { w.x = gx; w.z = gz; w.turn = to } else { w.x = towards(w.x, gx, dt, 3); w.z = towards(w.z, gz, dt, 3) } w.y = y; const went = first ? 0 : Math.hypot(w.x - ox, w.z - oz), v = dt > 0 ? went / dt : 0
        const counts = g.does === 'counts' && w.k === 0, hides = g.does === 'hides' || g.does === 'bows', greets = g.does === 'greets' ? soft(.5 + .5 * w.k, 1.7 + .5 * w.k, g.since) : 0, turn = greets > .05 ? Math.atan2(guest.x - w.x, guest.z - w.z) : counts ? g.stop.look ?? (g.folk.length > 1 ? to + Math.PI : to + Math.PI / 2) : to; if (!hides) w.turn += short(turn - w.turn) * (1 - Math.exp(-3 * dt)); w.step = towards(w.step, soft(.12, .6, v), dt, 7); w.phase = (w.phase + went / (1.25 * w.size)) % 1
        // One lamp after the other: the one who is nearest to the stranger has seen him first.
        const after = .12 + .42 * Math.abs(w.k - (g.front?.k ?? 0)), on = hides ? (g.since > after ? 0 : 1) : g.does === 'lights' ? (g.since < .5 + .5 * w.k ? 0 : .35 + .65 * soft(1.2, 2.4, g.since - .3 * w.k)) * (fract(time * 7.3 + w.luck) < .2 && g.since < 1.8 ? .2 : 1) : 1; w.lamp = fresh ? on : towards(w.lamp, on, dt, on < w.lamp ? 16 : 7)
        // While they hide, their heads turn after him, but only as long as he looks elsewhere.
        const at = Math.atan2(guest.x - w.x, guest.z - w.z), sees = near < 26 && (g.does === 'hides' && g.since > 2.5 || passes); if (!(g.does === 'hides' && guest.ahead(w.x, w.y + 1.5, w.z) > .55)) w.look = towards(w.look, sees ? hold(short(at - w.turn), -1.25, 1.25) : g.does === 'walks' ? .3 * Math.sin(.4 * time + 9 * w.luck) : 0, dt, sees ? 1.6 : 3)
        w.bow = towards(w.bow, greets ? .95 * greets * (g.since > 4 + .5 * w.k && near > 4 ? .2 : 1) : g.does === 'bows' ? 1 : hides ? .55 : counts ? .15 : .12 * w.step, dt, 2.4); w.shut = towards(w.shut, hides ? 1 : 0, dt, 4); const strokes = counts && g.since > 1.2 && g.since < g.stop.wait - 1 ? 1 : passes && Math.hypot(w.x - guest.x, w.z - guest.z) < 5.5 ? soft(.2, .5, fract(time * .22 + .3 * w.k)) * soft(1, .7, fract(time * .22 + .3 * w.k)) : 0; const lifts = w.hand > .7; w.hand = towards(w.hand, strokes, dt, 5); if (w.hand > .7 && !lifts && d < 40) says.push(['stroke', w.x, w.y + 1.4, w.z]); if (hides && w.on > .5 && on < .5 && d < 60) says.push(['cap', w.x, w.y + 1.9, w.z]); w.on = on; if (w.k === 0 && d < 60 && (g.does === 'walks' || g.does === 'counts')) hums.push([d, w.x, w.y + 1.5, w.z, .9 * soft(0, 9, g.since) * (g.n % 3 === 2 ? 0 : 1), 1 + .06 * (g.n % 5 - 2)])
        if (d < 60) for (const c of [0, 1]) { const push = c ? 3.4 * Math.sin(TAU * w.phase) : 4.5 * Math.cos(2 * TAU * w.phase); w.pull[c] += (-27 * w.sway[c] - 1.1 * w.pull[c] + push * w.step) * dt; w.sway[c] += w.pull[c] * dt }
        rows[0].set([w.x, w.z, w.turn, w.y], 4 * w.i); rows[1].set([w.phase, w.step, w.bow, w.look], 4 * w.i); rows[2].set([w.lamp, w.hand, w.size, w.small ? 3 : w.k === 1 ? 1 : 0], 4 * w.i); rows[3].set([w.luck, w.sway[0], w.sway[1], w.shut], 4 * w.i)
        // Three of them stand in the light of three lamps, so none of these may be too bright. Else their coats are white, without a line.
        if (w.lamp > .05 && d < 80) { const c = Math.cos(w.turn), s = Math.sin(w.turn), r = .33 * w.size, f = .56 * w.size; lights.push([w.x + s * f + c * r, w.y + (w.small ? .72 : 2.02) * w.size, w.z + c * f - s * r, (w.small ? .34 : .6) * w.lamp, 'light']) }
      }
    }
    hums.sort((a, b) => a[0] - b[0]).slice(0, 2).forEach((h, i) => { heard[i ? 'folk 2' : 'folk'] = h.slice(1) }); if (!any) return { on: false }; t.put(rows, i => !who[i].seen ? -1 : Math.hypot(who[i].x - eye[0], who[i].z - eye[2]) < 27 ? 0 : 1); return { near: close }
  } }
}
// rowA: x, z, which way, how high. rowB: the phase of the steps, how much they walk, how far they bow, and where the head looks. rowC: how bright the lamp is, whether the hand makes a stroke, size, and kind (0 with a pole, 1 with rolls of paper as well, 3 a small one who carries the lamp in the hand). rowD: luck, how the lamp swings (forwards, to the side), and how closed the coat is.
export const LAMPFOLK = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowC.z;b.show=step(.02,b.size);if(b.show<=0.)return b;b.beat=rowB.x*6.2832;b.at=vec3(rowA.x,rowA.w+.020*abs(sin(b.beat))*rowB.y*b.size,rowA.y);float s=.026*sin(b.beat)*rowB.y;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(s*cos(rowA.z),1.,-s*sin(rowA.z)));b.glow=rowC.x;return b;}
void head(inout vec3 p,inout vec3 n){vec3 neck=vec3(0.,1.47,-.02);turned(p,n,neck,vec3(0.,1.,0.),rowB.w);turned(p,n,neck,vec3(1.,0.,0.),.42*rowB.z);}
void bowed(inout vec3 p,inout vec3 n){turned(p,n,vec3(0.,1.02,0.),vec3(1.,0.,0.),.34*rowB.z*smoothstep(.85,1.35,p.y));}
vec3 hand(float side,float beat){float go=rowB.y;if(side>0.)return rowC.w>2.5?vec3(.24,1.02,.30):mix(vec3(.30,1.14,.31),vec3(.21,1.08,.22),rowD.w);
  vec3 h=mix(vec3(-.235,.88,.04+.12*sin(beat)*go),vec3(-.09,1.00,.19),rowD.w);return mix(h,vec3(-.10+.05*sin(time*5.),1.40+.07*cos(time*6.3),.50),rowC.y);}
// The pole stands on the ground beside every second step. From its foot it goes through the hand.
void pole(float beat,out vec3 foot,out mat3 m){float go=rowB.y;foot=vec3(.33,.10*max(0.,sin(beat))*go,.31+.20*cos(beat)*go-.05*rowD.w);foot.x=mix(foot.x,.23,rowD.w);foot.z=mix(foot.z,.24,rowD.w);vec3 y=normalize(hand(1.,beat)+vec3(.012,0.,.03*(1.-rowD.w))-foot),z=normalize(vec3(0.,0.,1.)-y*y.z);m=mat3(cross(y,z),y,z);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float go=rowB.y,low=clamp(1.-p.y/1.25,0.,1.);
  if(limb<1.5){p.xz*=mix(1.,.84,rowD.w*smoothstep(1.4,.3,p.y));p.x+=(.045*sin(b.beat)*go+.012*sin(time*1.1+rowD.x*20.))*low;p.z+=(-.07*go+.02*sin(time*.8+rowD.x*30.+p.x*5.))*low;bowed(p,n);}
  else if(limb<2.5){head(p,n);bowed(p,n);}
  else if(limb<4.5){float side=limb<3.5?1.:-1.;vec3 h=hand(side,b.beat),from=vec3(side*.155,1.36,.0),w=vec3(0.);bowed(from,w);if(hip.x>.5)p+=h;else along_(p,n,from,mix(from,h,.5)+vec3(side*.10,-.10,-.05),h,1.);}
  else if(limb<6.5){float side=limb<5.5?1.:-1.;p.z+=.12*sin(b.beat)*side*go;p.y+=.06*max(0.,cos(b.beat)*side)*go;}
  else if(limb<8.5){vec3 foot;mat3 m;pole(b.beat,foot,m);bool small_=rowC.w>2.5;
    if(limb<7.5){if(small_){p=vec3(0.,1.,0.);return;}p=foot+m*p;n=m*n;}
    else{vec3 o=small_?hand(1.,b.beat)+vec3(0.,-.03,.02):foot+m*vec3(0.,2.36,.25);if(hip.x>.5)p.y+=.222*smoothstep(.0,.8,rowC.x);turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowD.y);turned(p,n,vec3(0.),vec3(0.,0.,1.),rowD.z);p=o+p*(small_?1.35:1.)*max(1.,distance(b.at,eye)*perPixel*11.);}}          // from far away a lamp is never smaller than two points of the picture
  else if(limb<9.5){p.y=hip.y+(p.y-hip.y)*(.25+.75*smoothstep(-.7,.8,sin(time*1.5+rowD.x*20.)));bowed(p,n);}                          // the slots of the tin: how they breathe
  else if(limb<10.5){if(abs(rowC.w-1.)>.5){p=vec3(0.,1.,-.1);return;}bowed(p,n);}
  else{vec3 q=p,m=n;head(q,m);p=mix(q,p,smoothstep(0.,.8,limb-11.));bowed(p,n);}
}`
const quad = (x0, y0, x1, y1, z, flip = false) => { const a = [x0, y0, z], b = [x1, y0, z], c = [x1, y1, z], d = [x0, y1, z]; return flip ? [[a, c, b], [a, d, c]] : [[a, b, c], [a, c, d]] }
const stick = (r0, r1, sides, steps) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(steps)
const cone = (sides, [r0, y0], [r1, y1], flat = 1) => { const at = (i, r, y) => [r * Math.sin(TAU * i / sides), y, flat * r * Math.cos(TAU * i / sides)], out = []; for (let i = 0; i < sides; i++) { out.push([at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1)]); if (r1) out.push([at(i, r0, y0), at(i + 1, r1, y1), at(i, r1, y1)]) } return { triangles: out, along: ([, y]) => hold((y - y0) / (y1 - y0)) } }
const FOLKPAINTS = [{ tint: 'slate', shade: 'ink', fade: 'stone', tone: 'strokes' }, { tint: 'stone', shade: 'ink', fade: 'foam', tone: 'strokes' }, { tint: 'foam', shade: 'slate', fade: 'foam', tone: 'strokes' }, { tint: 'ink', shade: 'ink', fade: 'slate', tone: 'black' }, { tint: 'light', shade: 'light', fade: 'light', tone: 'white', glow: [mood.lamp(0), .95] }, { tint: 'red', shade: 'red', fade: 'red', tone: 'white', glow: [mood.lamp(0), .95] }, { tint: 'light', shade: 'light', fade: 'light', tone: 'white', glow: .62 }, { tint: 'slate', shade: 'ink', fade: 'stone', marks: 'iron', tone: 'strokes' }]
// The lamp: a lid, a glass between four bars, and a ring by which it hangs. dye 4: amber, dye 5: red. The people have a cap of tin for theirs: it sits above the lid, and comes down over the glass.
const lamp = (limb, dye, size = 1, capped = false) => [{ shape: turned([[0, -.27], [.045, -.262], [.058, -.20], [.056, -.13], [.036, -.085], [0, -.08]]).sides(8).steps(6), dye }, { shape: turned([[.074, -.105], [.070, -.085], [.030, -.050], [.012, -.042], [0, -.040]]).sides(8).steps(4), dye: 7 }, { shape: turned([[0, -.300], [.062, -.298], [.066, -.272], [0, -.270]]).sides(8).steps(3), dye: 7 }, ...[0, 1, 2, 3].map(k => ({ shape: tube([[.066, -.28, 0], [.072, -.19, 0], [.066, -.095, 0]], .005).sides(3).steps(2), turn: 45 + 90 * k, dye: 3 })), { shape: tube([[0, -.045, 0], [0, .01, 0]], .006).sides(3).steps(1), dye: 3 }, ...capped ? [{ shape: turned([[.082, -.285], [.079, -.095], [.070, -.075], [.020, -.066]]).sides(9).steps(4), hip: [1, 0, 0], dye: 1 }] : []].map(q => ({ ...q, limb, size }))
export const folkBodies = () => [bodyOf([
  { shape: turned([[.235, .095], [.262, .11], [.247, .20], [.188, .62], [.150, .96], [.166, 1.12], [.186, 1.34], [.12, 1.45], [.04, 1.48]]).ridges(9, .06).sides(18).steps(9), size: [1, 1, .84], limb: 1, dye: 0 },
  { shape: turned([[.232, 1.02], [.222, 1.10], [.206, 1.26], [.188, 1.37], [.12, 1.46], [.05, 1.485]]).ridges(5, .09).sides(16).steps(6), size: [1.04, 1, .92], limb: 1, dye: 1 },
  // The hood is a long sock of cloth. Its tip hangs down behind.
  { shape: tube([[.02, 1.30, -.27], [.015, 1.50, -.24], [0, 1.625, -.15], [0, 1.665, -.02], [0, 1.655, .10], [0, 1.635, .205]], u => .013 + .150 * soft(0, .58, u) - .012 * soft(.62, .9, u) + .010 * soft(.92, 1, u)).sides(12).steps(11).hollow(), limb: 2, dye: 1 }, { shape: orb({ size: .25, detail: 1 }), size: [.98, 1.04, .62], at: [0, 1.498, .075], limb: 2, dye: 3 },
  // The mask: a plate like the lid of a pot, two round glasses that do not have the same size, and a hose that goes over the shoulder to a tin on the back.
  { shape: turned([[0, .030], [.045, .027], [.075, .014], [.086, 0]]).sides(12).steps(4), size: [.98, 1, 1.22], at: [0, 1.622, .150], tilt: 90, limb: 2, dye: 2 }, ...[[.034, .026], [-.036, .021]].flatMap(([x, r]) => [{ shape: turned([[0, .014], [r, .012], [r * 1.18, 0]]).sides(9).steps(2), at: [x, 1.645, .176], tilt: 90, limb: 2, dye: 3 }, { shape: [[[x - r * .5, 1.648, .193], [x + r * .1, 1.646, .193], [x - r * .2, 1.660, .193]]], limb: 2, dye: 4 }]),
  { shape: turned([[0, .034], [.024, .032], [.030, .010], [.030, 0]]).sides(8).steps(3), at: [.004, 1.565, .165], tilt: 105, limb: 2, dye: 7 }, { shape: tube([[.004, 1.56, .195], [.07, 1.47, .235], [.17, 1.43, .13], [.185, 1.46, -.03], [.13, 1.41, -.19], [.05, 1.33, -.235]], u => .022 + .004 * Math.sin(u * 60)).sides(5).steps(20), limb: (x, y, z) => 11 + .9 * hold((.20 - z) / .30), dye: 7 },
  { shape: turned([[0, 0], [.074, 0], [.086, .018], [.086, .245], [.074, .265], [.036, .275], [.034, .31], [0, .312]]).sides(12).steps(8), at: [.03, 1.03, -.275], limb: 1, dye: 7 }, ...[0, 1, 2].map(k => ({ shape: quad(-.018, 1.125 + .045 * k, .078, 1.14 + .045 * k, -.368, true), limb: 9, hip: [0, 1.1325 + .045 * k, 0], dye: 6 })),
  // Rolls of paper, as long as an arm, for those who carry the lists.
  ...[[-.17, .98, -.17, .02, 1.78, -.30, .030], [-.10, 1.00, -.19, .10, 1.70, -.31, .024], [-.21, 1.04, -.15, -.07, 1.72, -.27, .021]].map(([a, b, c, d, e, f, r]) => ({ shape: tube([[a, b, c], [d, e, f]], r).sides(7).steps(2), limb: 10, dye: 2 })),
  ...[3, 4].flatMap(limb => [{ shape: stick(.062, .050, 7, 7), limb, dye: 0 }, { shape: orb({ size: .085, detail: 1 }), size: [.8, 1.2, .8], at: [0, -.05, 0], limb, hip: [1, 0, 0], dye: 3 }]), ...[1, -1].map((s, i) => ({ shape: orb({ size: .12, detail: 1 }), size: [.80, .66, 1.8], at: [.080 * s, .0, .03], limb: 5 + i, dye: 3 })), ...[1, -1].map((s, i) => ({ shape: tube([[.075 * s, .02, 0], [.07 * s, .20, 0]], .035).sides(5).steps(1), limb: 5 + i, dye: 3 })),
  { shape: tube([[0, 0, 0], [0, 1.2, 0], [0, 2.26, 0], [0, 2.44, .04], [0, 2.50, .14], [0, 2.45, .235], [0, 2.36, .25]], .0125).sides(4).steps(15), limb: 7, dye: 7 }, ...lamp(8, 4, 1.18, true),
], FOLKPAINTS), bodyOf([          // from far away: a coat, a hood, a pole, and a light
  { shape: cone(6, [.262, .10], [.15, .96], .84), limb: 1, dye: 0 }, { shape: cone(6, [.21, .96], [.10, 1.47], .9), limb: 1, dye: 1 }, { shape: tube([[.02, 1.34, -.25], [0, 1.65, -.05], [0, 1.62, .17]], u => .02 + .13 * soft(0, .6, u)).sides(5).steps(3).hollow(), limb: 2, dye: 1 }, { shape: cone(4, [.06, 1.55], [.06, 1.70]), at: [0, 0, .10], limb: 2, dye: 2 }, { shape: tube([[0, 0, 0], [0, 2.4, 0], [0, 2.42, .24]], .016).sides(3).steps(3), limb: 7, dye: 7 }, { shape: { triangles: [...quad(-.062, -.27, .062, -.09, 0), ...quad(-.062, -.27, .062, -.09, 0).map(t => t.map(([x, y]) => [0, y, x]))], along: () => 0 }, limb: 8, dye: 4 },
], FOLKPAINTS)]
export const lampfolk = (rounds, how = {}) => keeper('lampfolk', stage => [lampfolkOn(stage, rounds, how)], how.world)
// #endregion

// ---------------------------------------------------------------- two others

// #region other
// ways: [[[x, z] or [x, z, y], …], …], ways on which they may be seen. sees(a, b): can one look from point a to point b? Without it, everything is open. pillars: [{ at: [x, z], wide, deep }].
// The red lamp appears between FROM and TO meters away, in front of whoever walks, for two or three seconds. Nearer than GONE it is never seen.
export const FROM = 40, TO = 150, GONE = 34
export function otherOn(stage, spots, { seed = 1, high = () => 0, sees = () => true, pillars = [], first = 26, gap = [48, 130] } = {}) {
  const ways = (Array.isArray(spots[0]?.[0]) ? spots : [spots]).filter(w => w.length > 1).map(w => lineOf(w, { high })), rng = random('the other ' + seed), row = [0, 1, 2, 3].map(() => new Float32Array(8)), who = { does: 'waits', wait: first, x: 0, y: 0, z: 0, turn: 0, phase: 0, lamp: 0, step: 0, line: null, s: 0, way: 1, passing: false, sway: 0, pull: 0, look: 0, seen: 0 }, runs = { on: false, x: 0, y: 0, z: 0, turn: 0, phase: 0, s: 0, left: 0, wait: 24 }, goes = { line: null, s: 0, way: 1 }, traces = [], prints = [], t = new Throng(stage, { name: 'others', bodies: [bodyOf(OTHER, FOLKPAINTS), bodyOf(RUNNER, FOLKPAINTS)], many: 2, motion: OTHERS, rows: 4, casts: false })
  // Where could it be now? Somewhere ahead that one can see, and rather where the way goes than beside it.
  const look = (guest, from, to, wide) => { let best = null, most = -9; const eye = [guest.x, guest.y, guest.z]; for (let k = 0; k < 46; k++) { const line = ways[Math.floor(rng() * ways.length)], s = rng(0, line.long), [x, y, z] = line.at(s), d = Math.hypot(x - guest.x, z - guest.z); if (d < from || d > to) continue; const front = guest.ahead(x, guest.y, z); if (front < wide || !sees(eye, [x, y + 1.2, z])) continue; const q = 1.5 * front - Math.abs(d - .5 * (from + to)) / (to - from) + .5 * rng(); if (q > most) { most = q; best = { line, s, x, y, z } } } return best }
  // Two sides of the same pillar, both of which one can see from here, while from neither of them one can see the other.
  const corner = guest => { let best = null, most = 0; for (const { at: [px, pz], wide = 18, deep = 18 } of pillars) { const dx = px - guest.x, dz = pz - guest.z, d = Math.hypot(dx, dz); if (d < 45 || d > 170) continue; const front = guest.ahead(px, guest.y, pz); if (front < .8) continue; const a = wide / 2 + 2.3, b = deep / 2 + 2.3, sides = Math.abs(dx) > Math.abs(dz) ? [[px - .3 * Math.sign(dx) * wide, pz - b], [px - .3 * Math.sign(dx) * wide, pz + b]] : [[px - a, pz - .3 * Math.sign(dz) * deep], [px + a, pz - .3 * Math.sign(dz) * deep]], ok = sides.every(([x, z]) => high(x, z) > .1 && sees([guest.x, guest.y, guest.z], [x, high(x, z) + 1.4, z])); if (ok && front > most) { most = front; best = { sides, px, pz } } } return best }
  const leave = () => { traces.unshift({ x: who.x, y: who.y, z: who.z, turn: who.turn, left: who.time, found: false }); traces.length = Math.min(3, traces.length) }, rest = () => { who.does = 'waits'; who.wait = rng(...gap); return { on: false } }
  const step = (x, y, z, turn, side) => { const c = Math.cos(turn), s = Math.sin(turn); prints.unshift({ x: x + .07 * side * c, y, z: z - .07 * side * s, turn, side, born: who.time }); prints.length = Math.min(36, prints.length) }
  return { t, who, runs, traces, prints, tend(_, { t: time, dt, fresh, dark, guest, lights, heard, says }) {
    who.time = time; who.wait -= dt; const d = Math.hypot(guest.x - who.x, guest.z - who.z), bright = dark.flare > .5; if (fresh) { who.does = 'waits'; who.wait = Math.max(who.wait, 9); runs.on = false }
    // Where is she while nobody sees her? She goes on along her way, at the pace of somebody who looks behind everything. dark.other says it to whoever has a model of the floor.
    if (who.does === 'walks') { goes.line = who.line; goes.s = who.s; goes.way = who.way } else if (ways.length) { goes.line ??= ways.map(l => [Math.hypot(l.at(l.long / 2)[0] - guest.x, l.at(l.long / 2)[2] - guest.z), l]).sort((a, b) => b[0] - a[0])[0][1]; goes.s += goes.way * .9 * dt; if (goes.s <= 0 || goes.s >= goes.line.long) goes.way = -goes.way; goes.s = hold(goes.s, 0, goes.line.long) }
    if (goes.line) { const at = who.does === 'walks' || who.does === 'stands' ? [who.x, who.y, who.z] : goes.line.at(goes.s).slice(0, 3); (dark.whole ?? dark).other = at }
    // Whoever carries a red light himself never meets her. But somebody runs from him.
    const red = dark.lamp.on && !glares(dark.lamp); if (red && who.does === 'waits') { who.wait = Math.max(who.wait, 12); runs.wait -= dt; if (runs.wait <= 0 && !runs.on && !bright) { const p = ways.length ? look(guest, 24, 78, .6) : null; if (!p) runs.wait = 2; else { const [, , , a] = p.line.at(p.s); Object.assign(runs, { on: true, stands: false, line: p.line, s: p.s, way: Math.cos(a - Math.atan2(p.x - guest.x, p.z - guest.z)) >= 0 ? 1 : -1, left: rng(2.4, 3.4), phase: 0, wait: rng(50, 120) }) } } }
    // Four notes, some seconds after it has gone, from where it is by then.
    if (who.sings && (who.sings.in -= dt) <= 0) { says.push(['four', ...who.sings.at]); who.sings = null }
    if (who.does === 'waits') {
      if (bright && !who.passing) {
        who.passing = true; const two = rng() < .4 && corner(guest); if (two) { const [a, b] = rng() < .5 ? two.sides : [...two.sides].reverse(), to = ([x, z]) => Math.atan2(two.px - x, two.pz - z); Object.assign(who, { x: a[0], y: high(...a), z: a[1], turn: to(a) + Math.PI * .75, does: 'stands', lamp: 0, step: 0, phase: 0 }); Object.assign(runs, { on: true, stands: true, x: b[0], y: high(...b), z: b[1], turn: to(b) + Math.PI, phase: 0 }) }
        else { const p = rng() < .5 && ways.length && look(guest, 60, 210, .55); if (p) Object.assign(who, p, { does: 'stands', turn: rng(TAU), lamp: 0, step: 0, phase: 0 }) }
      } else if (!bright) who.passing = false
      if (who.does === 'waits' && who.wait <= 0 && !bright && dark.near < .3) {
        const p = ways.length ? look(guest, FROM + 6, TO, .80) : null; if (!p) { who.wait = 3; if (!runs.on) return { on: false } } else { const [, , , a] = p.line.at(p.s), away = Math.cos(a - Math.atan2(p.x - guest.x, p.z - guest.z)), way = away >= 0 ? 1 : -1
        Object.assign(who, p, { does: 'comes', way, wait: 0, lamp: 0, phase: rng(), step: 1, sway: .2, pull: 0, look: 0 }); who.seen++; if (rng() < .45 || who.seen === 2) { who.wait = rng(3.4, 5.5); Object.assign(runs, { on: true, stands: false, line: p.line, way, s: p.s + way * 3, left: rng(1.5, 2.4), phase: 0 }) } }
      }
      if (who.does === 'waits' && !(runs.on && !runs.stands)) return { on: false }
    }
    // Somebody runs ahead. In the dark one sees the prints: bare feet are warm.
    if (runs.on && !runs.stands) { runs.left -= dt; const was = Math.floor(2 * runs.phase); runs.s += runs.way * 4.7 * dt; const [x, y, z, a] = runs.line.at(runs.s); runs.turn = a + (runs.way < 0 ? Math.PI : 0); runs.phase += 4.7 * dt / 2.5; Object.assign(runs, { x, y, z }); if (Math.floor(2 * runs.phase) !== was) step(x, y, z, runs.turn, Math.floor(2 * runs.phase) % 2 ? 1 : -1); heard.runner = [x, y + .1, z, soft(0, .3, runs.left)]; if (runs.left < 0 || Math.hypot(x - guest.x, z - guest.z) < 22) runs.on = false }
    if (who.does === 'comes') { if (who.wait <= 0) { who.does = 'walks'; who.wait = rng(2.3, 3.4) } }
    if (who.does === 'stands') { if (!bright || d < 45) { runs.on = false; return rest() } }          // the light has gone, and nobody is there any more
    else if (who.does === 'walks') {
      const ends = who.wait <= 0 || d < GONE; who.lamp = towards(who.lamp, ends ? 0 : 1, dt, ends ? 22 : 9); if (ends && who.lamp < .06) { leave(); if (rng() < .6) who.sings = { in: rng(3, 8), at: [who.x + 22 * Math.sin(who.turn), who.y + 1.5, who.z + 22 * Math.cos(who.turn)] }; return rest() }          // a coat closes over the lamp
      const v = who.wait > 1.1 || !who.pause ? 1.15 : .1; who.step = towards(who.step, v > .5 ? 1 : 0, dt, 6); who.s += who.way * v * dt; const [x, y, z, a] = who.line.at(who.s); who.turn = a + (who.way < 0 ? Math.PI : 0); who.phase = (who.phase + Math.hypot(x - who.x, z - who.z) / 1.35) % 1; who.x = x; who.y = y; who.z = z; who.pull += (-20 * who.sway - .5 * who.pull + 4 * Math.sin(TAU * who.phase) * who.step) * dt; who.sway += who.pull * dt; who.look = .8 * Math.sin(1.4 * who.wait)
      const c = Math.cos(who.turn), n = Math.sin(who.turn), q = .9 * who.look; lights.push([who.x + .3 * c + (.35 + .2 * Math.cos(q)) * n, who.y + 1.2, who.z - .3 * n + (.35 + .2 * Math.cos(q)) * c, 1.3 * who.lamp, 'red'])
    }
    row[0].set([who.x, who.z, who.turn, who.y]); row[1].set([who.phase, who.step, 0, who.look]); row[2].set([who.lamp, 0, 1.03, 0]); row[3].set([.3, who.sway, 0, 0]); row[0].set([runs.x, runs.z, runs.turn, runs.y], 4); row[1].set([runs.phase, runs.stands ? 0 : 1, runs.stands ? 0 : 1, runs.stands ? .9 * Math.sin(.9 * time) : 0], 4); row[2].set([0, 0, .98, 1], 4); row[3].set([.7, 0, 0, 0], 4); t.put(row, i => i ? runs.on ? 1 : -1 : who.does === 'comes' || who.does === 'waits' ? -1 : 0); return {}
  } }
}
// rowB: the phase of the steps, how much they walk, how much they run, and where the head looks.
const OTHERS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowC.z;b.beat=rowB.x*6.2832;b.at=vec3(rowA.x,rowA.w+(.03+.07*rowB.z)*abs(sin(b.beat))*rowB.y,rowA.y);float s=.03*sin(b.beat)*rowB.y;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(s*cos(rowA.z)+.24*rowB.z*sin(rowA.z),1.,-s*sin(rowA.z)+.24*rowB.z*cos(rowA.z)));b.glow=rowC.x;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float go=rowB.y,run=rowB.z,low=clamp(1.-p.y/1.2,0.,1.);
  if(limb<1.5){p.x+=.05*sin(b.beat)*go*low;p.z-=(.10*go+.22*run+.03*sin(time*3.+p.x*6.)*go)*low*low;}
  else if(limb<2.5){turned(p,n,vec3(0.,1.5,0.),vec3(0.,1.,0.),rowB.w);}
  else if(limb<4.5){float side=limb<3.5?1.:-1.;vec3 from=vec3(side*.165,1.38,0.),h=run>.5?vec3(side*.20,1.05+.16*side*sin(b.beat),.24*side*sin(b.beat)+.10):side>0.?vec3(.30,1.30,.36):vec3(-.285,.70,.10);if(rowC.w>.5&&run<.5)h=vec3(side*.24,.92,-.12);if(hip.x>.5)p+=h;else along_(p,n,from,mix(from,h,.5)+vec3(side*.07,-.03,-.07),h,1.);}
  else if(limb<6.5){float side=limb<5.5?1.:-1.;p.z+=.20*sin(b.beat)*side*go;p.y+=.09*max(0.,cos(b.beat)*side)*go;}
  else if(limb<7.5){turned(p,n,vec3(0.),vec3(1.,0.,0.),-rowD.y);p*=max(1.,distance(b.at,eye)*perPixel*9.);float q=.55*rowB.w;p+=vec3(.30,1.29,.36)+vec3(sin(q),0.,cos(q)-1.)*.2;}
  else if(limb<8.5){p.x+=.03*sin(b.beat+.6)*go*(1.4-p.y);p.z-=.04*(1.4-p.y)*(1.+sin(b.beat*2.))*go;}                          // what hangs on the back
  else if(limb<10.5){                                       // bare legs: a hip, a knee, a foot
    float side=limb<9.5?1.:-1.,c=b.beat+(side>0.?0.:3.1416);vec3 from=vec3(side*.075,.88,0.),f=vec3(side*.07,.05+.46*max(0.,cos(c))*run*go,(.10+.52*run)*sin(c)*go),k=mix(from,f,.5)+vec3(0.,.02,.05+.17*run*(.5+.5*cos(c)));if(hip.x>.5)p+=f;else along_(p,n,from,k,f,1.);}
  else{float u=clamp((1.74-p.y)/.58,0.,1.),w=time*8.+p.x*31.;p.z-=(.05+.50*run)*u*u+.10*u;p.y+=run*(.30*u*u+.05*sin(w-u*4.)*u);p.x+=(.07*sin(w*.7+u*3.)*run+p.x*.9*run)*u;turned(p,n,vec3(0.,1.5,0.),vec3(0.,1.,0.),rowB.w);}                      // hair
}`
// A long coat with a collar that stands up, and boots. One hand holds the lamp up. The other one is held out, low down and open. A rope over the shoulder. And on the back hangs something with two short sleeves.
const LITTLE = [{ shape: loft((u, v) => { const a = v * TAU, w = .105 + .055 * u - .02 * Math.sin(Math.PI * u), q = soft(0, .06, u); return [w * Math.sin(a) * (.5 + .5 * q), 1.36 - .40 * u, -.275 + .055 * Math.cos(a) * (.4 + .6 * q)] }, 7, 10), dye: 2 }, ...[1, -1].map(s => ({ shape: tube([[.10 * s, 1.33, -.275], [.165 * s, 1.26, -.285], [.185 * s, 1.15, -.27]], u => .042 + .006 * u).sides(7).steps(4).hollow(), dye: 2 })), { shape: turned([[.052, 0], [.060, .035], [.048, .05]]).sides(9).steps(2), at: [0, 1.345, -.275], dye: 2 }, ...[1.29, 1.22, 1.15].map(y => ({ shape: orb({ size: .022, detail: 0 }), at: [.012, y - .011, -.335], dye: 3 }))].map(q => ({ ...q, limb: 8 }))
const OTHER = [{ shape: turned([[.25, .16], [.27, .18], [.20, .70], [.165, 1.02], [.18, 1.20], [.19, 1.38], [.12, 1.48], [.05, 1.50]]).ridges(7, .05).sides(14).steps(10), size: [1, 1, .8], limb: 1, dye: 0 }, { shape: turned([[.10, 1.44], [.135, 1.52], [.15, 1.60], [.146, 1.605], [.10, 1.50]]).sides(12).steps(5), limb: 1, dye: 0 }, { shape: orb({ size: .225, detail: 1 }), size: [.86, 1.14, 1], at: [0, 1.52, .01], limb: 2, dye: 2 }, { shape: tube([[0, 1.52, -.10], [0, 1.66, -.135], [0, 1.785, -.06], [0, 1.79, .03], [0, 1.735, .10]], u => .055 + .075 * Math.sin(Math.PI * hold(.12 + .8 * u))).sides(10).steps(9), limb: 2, dye: 1 },
  { shape: tube([[-.17, 1.45, .02], [.02, 1.36, .19], [.23, 1.05, .10], [.20, .98, -.08], [-.02, 1.30, -.21], [-.17, 1.45, .0]], .030).sides(6).steps(20), limb: 1, dye: 7 }, { shape: tube([[-.165, 1.43, .02], [.0, 1.33, .20], [.22, 1.00, .11], [.19, .93, -.08], [-.02, 1.27, -.215], [-.165, 1.43, .0]], .026).sides(5).steps(20), limb: 1, dye: 7 }, ...LITTLE,
  ...[3, 4].flatMap(limb => [{ shape: stick(.060, .042, 7, 7), limb, dye: 0 }, { shape: orb({ size: .075, detail: 1 }), size: [.72, 1.1, .8], at: [0, -.05, 0], limb, hip: [1, 0, 0], dye: 2 }]), ...[[-.030, -.075, .006], [-.010, -.085, .012], [.010, -.082, .012], [.028, -.066, .006]].map(([x, y, z]) => ({ shape: tube([[x * .8, -.02, z], [x, y, z * 1.6]], .010).sides(4).steps(1), limb: 4, hip: [1, 0, 0], dye: 2 })), { shape: tube([[.02, -.005, .02], [.045, -.045, .035]], .010).sides(4).steps(1), limb: 4, hip: [1, 0, 0], dye: 2 },
  ...[1, -1].flatMap((s, i) => [{ shape: orb({ size: .12, detail: 1 }), size: [.80, .66, 1.85], at: [.085 * s, 0, .03], limb: 5 + i, dye: 3 }, { shape: tube([[.08 * s, .02, 0], [.07 * s, .30, 0]], .045).sides(6).steps(2), limb: 5 + i, dye: 3 }]), ...lamp(7, 5, 1.25)]
// And whoever runs: a short coat that has become too small, bare legs, and long hair.
const RUNNER = [{ shape: tube([[0, 1.42, 0], [0, 1.56, .005]], .044).sides(6).steps(1), limb: 1, dye: 2 }, { shape: turned([[.20, .82], [.205, .84], [.155, 1.10], [.165, 1.28], [.155, 1.38], [.08, 1.46], [.04, 1.48]]).ridges(5, .10).sides(12).steps(8), size: [1, 1, .74], limb: 1, dye: 1 }, { shape: orb({ size: .205, detail: 1 }), size: [.86, 1.14, .96], at: [0, 1.505, .01], limb: 2, dye: 2 }, ...Array.from({ length: 9 }, (_, i) => { const a = -1.5 + 3 * i / 8, x = .095 * Math.sin(a), z = -.085 * Math.cos(a); return { shape: tube([[x * .6, 1.735, z * .4], [x, 1.66, z], [x * 1.3, 1.42, z * 1.35], [x * 1.4, 1.16 + .05 * (i % 3), z * 1.5]], u => .034 - .026 * u * u).sides(4).steps(6), limb: 11, dye: 3 } }),
  ...[3, 4].flatMap(limb => [{ shape: stick(.045, .028, 6, 6), limb, dye: 1 }, { shape: orb({ size: .06, detail: 0 }), size: [.8, 1.2, .8], at: [0, -.035, 0], limb, hip: [1, 0, 0], dye: 2 }]), ...[9, 10].flatMap(limb => [{ shape: stick(.062, .036, 6, 8), limb, dye: 2 }, { shape: orb({ size: .085, detail: 1 }), size: [.8, .6, 2.1], at: [0, -.04, .045], limb, hip: [1, 0, 0], dye: 2 }])]
// #endregion

// #region traces
// What is left where the red lamp has been. An iron rod with a hook, and the hook still swings. A cup on an upturned box, and it still steams. Prints of boots that lead away. They are wet, so one sees them only by lamp. After four minutes nothing of it moves any more, and after ten it is gone, box and all.
export function tracesOn(stage, traces) {
  const many = 3, rows = [0, 1].map(() => new Float32Array(4 * many)), t = new Throng(stage, { name: 'traces', bodies: [bodyOf(TRACE, FOLKPAINTS)], many, motion: TRACES, rows: 2 })
  return { t, tend(_, { t: time, guest, lights, heard, says, world }) {
    let any = false; const old = q => time - q.left; traces.forEach((q, i) => { const d = Math.hypot(q.x - guest.x, q.z - guest.z), age = old(q); q.near = d; if (age > 600 || d > 90) return; any = true; if (d < 3.4 && !q.found) { q.found = true; if (world?.now) world.now.traced = { at: [q.x, q.y, q.z], t: time }; const a = q.turn; says.push(['four', q.x + 70 * Math.sin(a), q.y + 3, q.z + 70 * Math.cos(a)]) } rows[0].set([q.x, q.z, q.turn, q.y], 4 * i); rows[1].set([.75 * Math.exp(-age / 60), Math.exp(-age / 110), age, soft(600, 590, age)], 4 * i); if (d < 24 && age < 300) lights.push([q.x + .5 * Math.cos(q.turn), q.y + .62, q.z - .5 * Math.sin(q.turn), .22 * Math.exp(-age / 110), 'light']); if (d < 20 && age < 200) heard.traces = [q.x, q.y + 1.5, q.z, Math.exp(-age / 60)] })
    if (!any) return { on: false }; t.put(rows, i => traces[i] && traces[i].near < 90 && old(traces[i]) < 600 ? 0 : -1); return { near: true }
  } }
}
const TRACES = `
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,rowB.y,step(.01,rowB.w),0.,0.,0.);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<1.5){turned(p,n,hip,vec3(0.,0.,1.),rowB.x*sin(time*3.6));}
  else if(limb<2.5){float u=p.y,w=p.x,s=time*1.3+hip.x*2.1;p=vec3(.50+.055*sin(s*1.7-u*6.)*u+.018*(hip.x-1.)+w*.011*(1.+1.6*u)*rowB.y*sin(3.1416*min(1.,u*1.05+.02)),.55+u*.40*(.5+.5*rowB.y),.05*cos(s*1.3-u*5.)*u);}
  else{float dry=clamp(rowB.z/90.-hip.x*.05,0.,1.);p.xz=hip.yz+(p.xz-hip.yz)*(1.-dry);vec3 w=b.at+b.x*p.x+b.z*p.z;float y=land(w.xz);if(sheet.w>.5&&abs(y-b.at.y)<1.5)p.y=y-b.at.y+.012;}
}`
const print = (k, x, z) => ({ shape: [[-.045, -.13, .045, -.13, .055, .02], [-.045, -.13, .055, .02, -.05, .02], [-.05, .04, .055, .04, .04, .15], [-.05, .04, .04, .15, -.035, .15]].map(([a, b, c, d, e, f]) => [[x + a, .012, z + b], [x + c, .012, z + d], [x + e, .012, z + f]]), limb: 3, hip: [k, x, z], dye: 3 })
const TRACE = [{ shape: tube([[-.55, 0, 0], [-.55, 1.5, 0], [-.55, 1.62, .0], [-.40, 1.68, 0], [-.24, 1.64, 0]], .014).sides(5).steps(10), dye: 7 }, { shape: turned([[0, 0], [.13, 0], [.12, .02], [.03, .03], [.02, .07], [0, .07]]).sides(8).steps(4), at: [-.55, 0, 0], dye: 7 }, { shape: tube([[-.24, 1.64, 0], [-.24, 1.50, 0], [-.235, 1.42, .02], [-.20, 1.40, .03], [-.17, 1.44, .03]], .007).sides(4).steps(8), limb: 1, hip: [-.24, 1.64, 0], dye: 7 },
  { shape: turned([[.21, 0], [.20, .02], [.185, .40], [.185, .425], [0, .43]]).sides(4).steps(3), at: [.50, 0, 0], turn: 38, dye: 1 }, { shape: turned([[0, .43], [.042, .43], [.052, .445], [.056, .545], [.050, .545], [.046, .45], [0, .448]]).sides(12).steps(7), at: [.50, 0, 0], dye: 2 }, { shape: tube([[.553, .53, 0], [.592, .52, 0], [.590, .47, 0], [.550, .458, 0]], .007).sides(4).steps(6), dye: 2 }, { shape: turned([[0, .52], [.047, .52]]).sides(10).steps(1), at: [.50, 0, 0], dye: 4 },
  ...[0, 1, 2].map(k => ({ shape: { triangles: Array.from({ length: 7 }, (_, i) => { const a = i / 7, b = (i + 1) / 7; return [[[-1, a, 0], [1, a, 0], [1, b, 0]], [[-1, a, 0], [1, b, 0], [-1, b, 0]]] }).flat(), along: ([, y]) => y }, limb: 2, hip: [k, 0, 0], dye: 2 })), ...Array.from({ length: 9 }, (_, k) => print(k, .11 * (k % 2 ? 1 : -1), .9 + .72 * k))]
// Bare feet are warm, and the concrete is not. So in the dark one sees where somebody has run, for a quarter of a minute. Small ones, and always only a few.
export function printsOn(stage, prints) {
  const many = 36, rows = [new Float32Array(4 * many), new Float32Array(4 * many)], t = new Throng(stage, { name: 'prints', bodies: [bodyOf([{ shape: { triangles: BARE, along: () => 0 }, dye: 0 }], [{ tint: 'light', shade: 'light', fade: 'light', tone: 'white', glow: [0, .8] }])], many, motion: PRINTS, rows: 2, casts: false })
  return { t, tend(_, { t: time, guest }) { let any = false; prints.forEach((q, i) => { const age = time - q.born; q.seen = age < 15 && age >= 0 && Math.hypot(q.x - guest.x, q.z - guest.z) < 170; if (!q.seen) return; any = true; rows[0].set([q.x, q.z, q.turn, q.y], 4 * i); rows[1].set([age, q.side, 0, 0], 4 * i) }); if (!any) return { on: false }; t.put(rows, i => prints[i]?.seen ? 0 : -1); return {} } }
}
const PRINTS = `Body live(){float w=exp(-rowB.x/5.)*smoothstep(15.,11.,rowB.x);Body b=Body(vec3(rowA.x,rowA.w+.014,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,w,step(.04,w),0.,0.,0.);if(sheet.w>.5){float y=land(rowA.xy);if(abs(y-rowA.w)<1.2)b.at.y=y+.014;}face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));b.x*=rowB.y;b.size=max(.72+.28*w,distance(b.at,eye)*perPixel*5.);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){}`
// The left one: a heel, the outer edge, the ball, and five toes.
const patch = (x, z, a, b, n = 6) => Array.from({ length: n - 2 }, (_, k) => [0, k + 1, k + 2].map(i => [x + a * Math.sin(TAU * i / n), 0, z + b * Math.cos(TAU * i / n)])), BARE = [...patch(0, -.080, .027, .034), ...[[[-.022, 0, -.07], [.004, 0, -.07], [-.012, 0, .04]], [[-.022, 0, -.07], [-.012, 0, .04], [-.036, 0, .04]]], ...patch(-.004, .052, .038, .026), ...patch(.026, .103, .013, .016, 5), ...patch(.006, .108, .009, .010, 4), ...patch(-.010, .104, .008, .009, 4), ...patch(-.023, .096, .007, .008, 4), ...patch(-.034, .085, .006, .007, 4)]
export const other = (spots, how = {}) => keeper('other', stage => { const both = otherOn(stage, spots, how); return [both, tracesOn(stage, both.traces), printsOn(stage, both.prints)] }, how.world)
// #endregion
