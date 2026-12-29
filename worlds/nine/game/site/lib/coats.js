// Thirteen people in a waiting room, and twelve hooks.
//   coats(w, world)      the thirteen in the waiting room w (waymarks.js), as a part that stands nowhere
//   coatsOn(stage, places, how)      the crowd itself, and places: [[x, y, z, turn], …], the last one is the thirteenth
// They stand in a row with their foreheads at the wall, and all of them have the same coat, the same neck and the same face. That is what one sees through the window, from the halt.
// Whoever goes there with his lantern finds coats. A head sinks into its collar, two hands go up into their sleeves, and what hangs there on twelve hooks is black cloth. For the thirteenth there is no hook. It lies on the floor, and it is wet.
// Whoever puts the light out has them back. They look at the wall. Then he looks away once, and one of them has turned his head, all the way round, and nothing else of him, and his eyes are shut. The next time there are three, then seven, then all.
// If he goes on looking at them then, they open their eyes, all at the same moment. When he looks away after that, they look at the wall, as if nothing had been.
import { filmOf } from './films.js'
import { headed } from './slide.js'
import { keeper } from './tenants.js'
import { Throng } from './throng.js'
import { looks, shows } from './wake.js'
import { watches } from './rows.js'

const RAD = Math.PI / 180, hang = side => ({ at: [side * .245, .80, .03], points: [0, -1, .1], back: [side, 0, .3], curl: .3 })

// #region places
// In the measures of the waiting room: its floor, its wall, and how far away from it they stand. HOOK: how high the hooks are above the floor.
export const FLOOR = .332, WALL = -1.78, OFF = .42, HOOK = 1.555, HOOKS = Array.from({ length: 12 }, (_, i) => -3.55 + 7.1 * i / 11)
export const PLACES = [...HOOKS.map(x => [x, FLOOR, WALL + OFF, 180]), [.5, FLOOR, .25, 180]]
// #endregion

// #region film
// Three poses: he looks at the wall, he has turned his head with his eyes shut, and he looks at us. His body does not move for it. FACE: all of them have it.
const FACE = { hair: 'short', open: 1.08, eye: 1.2, brows: .22, nose: .85, lips: .6, old: .6, long: .24, seed: 13 }, MAN = { high: 1.72, neck: ({ usual }) => 1.45 * usual, wear: 'coat', plain: false, face: FACE }, STANDS = f => ({ feet: [[.085, 0, .02, 6], [-.085, 0, 0, -6]], weight: .5, stoop: 4, look: [f ? 172 : 0, f ? 4 : 6, 0], hands: [hang(1), hang(-1)] })
// Which corner belongs to what: 1 the head and the neck, 2 a hand, 3 a leg or a shoe, 0 the coat.
const partOf = (name, x, y) => name === '' || name !== 'coat' && y > 1.425 ? 1 : ['skin', 'line'].includes(name) ? (y > 1.2 ? 1 : 2) : ['trousers', 'shoe'].includes(name) || name !== 'coat' && y < .235 ? 3 : 0
let film_ = null; const face_ = headed(FACE, { open: f => f > 1 ? FACE.open : 0 }), people = () => film_ ??= filmOf((_, f, fine) => [{ ...MAN, plain: fine < .25 }, STANDS(f)], { frames: 3, forms: [.45, .3, .2], more: (...a) => a[1] < .25 ? [] : face_(...a), tag: partOf })
// b.beat: 0 he looks at the wall, .5 he has turned his head, 1 his eyes are open. b.pose: 0 somebody, 1 a coat. rowB.z: 1, if there is no hook for it.
const COATS = `Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.beat=rowB.x;b.pose=rowB.y;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  filmed(p,n,b.beat*(frames_-1.)/frames_*.9999,0.);float s=smoothstep(0.,1.,b.pose),l=rowB.w;if(s<=0.)return;
  if(hip.z>2.5)p=mix(p,vec3(p.x*.6,.34+.15*p.y,p.z*.5),s);else if(hip.z>1.5)p=mix(p,vec3(sign(p.x)*.268+.12*(p.x-sign(p.x)*.26),.90+.12*(p.y-.85),.02+.12*p.z),s);else if(hip.z>.5)p=mix(p,vec3(p.x*.25,1.36+.02*p.y,.02+.25*p.z),s);
  if(rowB.z<.5){float side=abs(p.x),high=smoothstep(.95,1.38,p.y);p.y+=s*(.085-.62*max(0.,side-.055)*high-.05*smoothstep(.16,.26,side));p.x*=1.-s*(.22+.05*sin(l*40.))*smoothstep(.35,1.1,p.y);p.z=mix(p.z,.325+.20*p.z+.012*sin(p.x*22.+l*30.)*(1.-smoothstep(.3,1.3,p.y)),s);p.x+=s*.022*sin(l*70.)*(1.5-p.y);return;}
  float a=atan(p.x,p.z),r=length(p.xz);p.y=mix(p.y,.014+.075*p.y*(1.+.45*sin(a*4.+1.)),s);p.xz*=1.+s*(1.05+.40*sin(a*3.+2.)+.25*sin(a*5.));p.x+=s*.10;
}`
// #endregion

// #region coats
// How many have turned their heads after he has looked away so many times. AWAY: so long he must have looked elsewhere. NEAR: from so near they mind him, and beyond GONE they forget him. LONG: so many seconds he has to look at all of them before they look at him.
const TURNED = [0, 1, 3, 7, 13], AWAY = .7, NEAR = 15, GONE = 27, LONG = 1.6, DOWN = .42, UP = 1.25
export function coatsOn(stage, places, { far = 150 } = {}) {
  const film = people(), n = places.length, A = new Float32Array(4 * n), B = new Float32Array(4 * n), t = new Throng(stage, { name: 'thirteen', bodies: film.bodies, uniforms: film.uniforms, many: n, motion: film.glsl + COATS, rows: 2 }), mid = [0, 1, 2].map(k => places.reduce((s, p) => s + p[k] / n, 0))
  const who = places.map(([x, y, z, a], i) => ({ i, x, y, z, slow: .15 + .9 * (i * .618 % 1), luck: .002 * i, last: i === n - 1, coat: 0, dark: 9, beat: 0, seen: false })); who.forEach((q, i) => A.set([q.x, q.z, places[i][3] * RAD, q.y], 4 * i)); let away = 0, met = false, times = 0, order = null, long = 0, open = 0, over = false
  return { t, who, tend(_, { t: now, dt, fresh, guest, eye, dark, says }) {
    const near = Math.hypot(eye[0] - mid[0], eye[2] - mid[2]); if (near > far) return { on: false }
    const rung = dark.rung && now - dark.rung.t < dark.rung.long && Math.hypot(dark.rung.at[0] - mid[0], dark.rung.at[2] - mid[2]) < 45, sleep = dark.hush && now - dark.hush.t < dark.hush.long, night = dark.night ?? 1; let seen = false, some = 0
    for (const q of who) {
      const up = !sleep && night > q.luck && !(dark.flare > .5) && !dark.bound?.some(([x, , z, r = 1.5]) => Math.hypot(x - q.x, z - q.z) < r) && (dark.lit?.(q.x, q.y + 1.25, q.z) ?? 0) < .25; q.dark = up ? q.dark + dt : 0
      const goal = up && (fresh || q.dark > q.slow || q.coat === 0) ? 0 : up ? q.coat : 1; if (!rung) q.coat = fresh ? goal : goal > q.coat ? Math.min(1, q.coat + dt / DOWN) : Math.max(0, q.coat - dt / UP); if (q.coat >= 1) q.beat = 0; else if (q.coat < .1) some++
      q.seen = near < 40 && watches(guest, [q.x, q.y + 1.5, q.z], { wide: 52, within: 40 }); seen ||= q.seen
    }
    // He looks at them, and then he does not. As soon as nobody has seen any of them for a moment, some more of them have turned their heads. The nearest one is the first, and the thirteenth is the last.
    if (seen) { away = 0; met = true } else away += dt; if (some < n / 2) { times = long = open = 0; for (const q of who) if (q.coat >= 1) q.beat = 0 }
    if (open >= 1 && !seen && away > AWAY) { times = long = open = 0; over = true; met = false; for (const q of who) q.beat = 0 }
    if (!seen && !rung && !over && met && away > AWAY && near < NEAR && some > n / 2 && times < TURNED.length - 1) { met = false; if (!times) order = [...who].sort((a, b) => (a.last - b.last) || Math.hypot(a.x - guest.x, a.z - guest.z) - Math.hypot(b.x - guest.x, b.z - guest.z)); times++; order.forEach((q, k) => { q.beat = k < TURNED[times] ? .5 : 0 }); if (times < 3) says?.push(['flap', order[0].x, order[0].y + 1.4, order[0].z]) }
    if (times === TURNED.length - 1 && !rung) { if (seen) long += dt; if (long > LONG) { if (!open) { says?.push(['open', mid[0], mid[1] + 1.5, mid[2]]) } open = Math.min(1, open + dt / .5); for (const q of who) q.beat = .5 + .5 * open } }
    if (!seen && near > GONE && away > 3) { times = long = open = 0; over = met = false; for (const q of who) q.beat = 0 }
    const face = who.filter(q => q.beat && q.coat < .5); if (face.length && near < 20) { const turned = face.filter(q => q.seen).length; if (turned) looks(dark, open > .5 ? turned : Math.min(2, turned)); const q = order?.[0]; if (q?.beat) shows(dark, open > .3 ? 'waiting room, open' : 'waiting room', [q.x, q.y + 1.60, q.z], { r: open > .3 ? .16 : .3, shape: open > .3 ? 'strip' : 'circle' }) }
    // A fine head only for those who show it, and only from nearby.
    const fine = new Set(face.map(q => [Math.hypot(q.x - eye[0], q.z - eye[2]), q]).filter(([d]) => d < 6).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, q]) => q)); who.forEach((q, i) => B.set([q.beat, q.coat, q.last ? 1 : 0, (i * .377 + .1) % 1], 4 * i)); t.put([A, B], i => fine.has(who[i]) ? 0 : near < 16 ? 1 : 2); return { near: near < 40 }
  } }
}
export function coats(w, world) {
  const a = (w.turn ?? 0) * RAD, s = Math.sin(a), c = Math.cos(a), y0 = world.tables.height.at(...w.at); return keeper('thirteen', stage => [coatsOn(stage, PLACES.map(([x, y, z, turn]) => [w.at[0] + x * c + z * s, y0 + y, w.at[1] + z * c - x * s, turn + (w.turn ?? 0)]))], world)
}
// #endregion
