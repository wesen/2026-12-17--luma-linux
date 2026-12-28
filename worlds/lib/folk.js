// The people of the turning village. Their houses hang in the wheel, and once in nine minutes each of them comes down to the ground. Then those who live there step out, or they come home. So nobody can go home whenever he likes, and everybody has something to do until then.
// By day two of them fish, two mend a cloth, two cook, and two look out over the water. When the breath arrives, the cloths are held up: they live on what the shell breathes out. In the evening all who are outside sit around the fire, and sing on the tones of the shell. At night only the two old ones are left, and somebody with a lamp who walks around.
// Children run after everything that moves, also after whoever comes by on the boards. They stop where the water begins.
// Everything here stands in the frame of the wheel: the houses move along x, and all doors look towards z.
import { random } from './core.js'
import { orb, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { hold, lerp, soft, TAU } from './earth.js'

const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), short = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = TAU / 360

// #region day
// The wheel (wonders.js, village): how many seconds a round takes, how far from the axle the houses hang, when house number k is at the bottom, and how many degrees its door is turned.
export const WHEEL = { round: 540, wide: 10, houses: 8, low: k => 210 - 60 * k, door: k => 34 * ((k + 1) % 3) - 34 }
// What they do outside, and where: two places for each work, and what they look at. The people of two houses do the same work and take turns, so there is nearly always somebody who does it.
const WORKS = [
  { does: 'fishes', at: [[7.9, 3.6], [6.6, 6.1]], out: true },
  { does: 'mends', at: [[2.5, 2.9], [4.5, 4.05]], looks: [3.5, 3.5] },
  { does: 'cooks', at: [[-.75, 6], [1.35, 6.3]], looks: [.3, 6.9] },
  { does: 'watches', at: [[-1.7, 7.9], [.2, 9]], out: true },
]
const FIRE = [.3, 6.9], OLD = [[-.95, 7.65], [1.5, 7.8]], CLOTH2 = [[-1.9, 8.1], [.1, 9.2]], PLAY = [[2.2, 5.2], [5.2, 5.6], [6.4, 2.6], [3.6, 1.9], [-.6, 2.6], [-1.4, 4.4], [-.4, 5]]
// What stands there: the feet of the two trees, two lamps, and the fire. x, z, how wide.
const STANDS = [[-8.6, 5.4, 1.1], [-5.2, 7, 1.1], [-3.4, 3.2, 1.1], [-2.6, 5, .3], [2.6, 8, .3], [...FIRE, .7]]
// Around the fire there is room for so many more.
const SEATS = Array.from({ length: 11 }, (_, i) => [FIRE[0] + 1.85 * Math.sin(TAU * i / 11), FIRE[1] + 1.85 * Math.cos(TAU * i / 11)]).filter(p => OLD.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > .8) && STANDS.slice(0, 5).every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > q[2] + .4))
// #endregion

// #region folk
export function folk(world, breath, { seed = 1 } = {}) {
  const w = world.wonders.find(q => q.key === 'village'); if (!w) return null; const a = w.turn * DEG, c = Math.cos(a), s = Math.sin(a), out = (x, z) => [w.at[0] + x * c + z * s, w.at[1] - x * s + z * c]; if (world.tables.height.at(...out(...FIRE)) < .15) return null          // where the water has come over the island, nobody steps out any more
  const back = (x, z) => [(x - w.at[0]) * c - (z - w.at[1]) * s, (x - w.at[0]) * s + (z - w.at[1]) * c]
  const { round, wide, houses, low, door } = WHEEL, rng = random('folk' + seed), many = 2 * houses + 2 + 3, rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), [wx, wz] = breath.wind.to, blows = [wx * c - wz * s, wx * s + wz * c]
  const who = Array.from({ length: many }, (_, i) => { const kind = i < 2 * houses ? 'grown' : i < 2 * houses + 2 ? 'old' : 'child'; return { i, kind, k: i >> 1, pair: i % 2, work: WORKS[i >> 2], size: kind === 'child' ? rng(.58, .72) : kind === 'old' ? .9 : rng(.94, 1.1), luck: (i * .618 + .11) % 1, own: rng(TAU), greets: rng(3, 12), x: 0, z: 0, y: 0, turn: 0, inside: false, leaves: 0, phase: rng(), step: 0, sit: 0, arm: 0, look: 0, cloth: 0, wave: 0, seat: -1 } })
  // How many seconds is it until house k is at the lowest point of its way (below zero), or since then? And is this the round in which its people are outside?
  const near = (k, t) => { const q = (((t - low(k)) % round) + round) % round; return q > round / 2 ? q - round : q }, outside = (k, t) => (((Math.floor((t - low(k)) / round) + k) % 2) + 2) % 2 === 0
  // A point so many meters in front of the middle of a house that is just passing the ground, and how high its floor is.
  const doorway = (k, t, far) => { const q = TAU * near(k, t) / round, d = door(k) * DEG; return [far * Math.sin(d) - wide * Math.sin(q), far * Math.cos(d), wide * (1 - Math.cos(q))] }
  const night = h => Math.max(soft(22.4, 23, h), soft(5.6, 5, h)), evening = h => soft(18.9, 19.6, h) * soft(23, 22.4, h), g = { here: 0, song: 0 }

  // On other islands the ground of the village may be lower on one side. Then nobody goes farther than to where it is dry.
  const dry = ([x, z]) => { for (let k = 0; k < 1; k += .1) { const a = x + (FIRE[0] - x) * k, b = z + (FIRE[1] - z) * k; if (world.tables.height.at(...out(a, b)) > .1) return [a, b] } return FIRE }
  // Where does somebody want to be, what does he look at, and does he sit there? guest: whoever is walking through the fen, in the frame of the wheel.
  function wish(p, t, hour, since, guest) {
    const dark = night(hour) > .5, song = evening(hour) > .5
    if (p.kind === 'old') return { at: OLD[p.pair], to: FIRE, sit: 1, sings: song }
    if (p.kind === 'child') {
      if (guest.far < 27 && guest.still < 7) {          // after him, as far as there is ground. If he is on the island himself, they stay two meters away from him
        const l = Math.hypot(guest.x, guest.z) || 1, u = guest.x / l, v = guest.z / l, r = l < 9.5 ? Math.max(0, l - 1.9) : 8.3, q = (p.i % 3 - 1) * .95; return { at: [hold(u * r + q * Math.abs(v) + (v * r < 1.9 ? -Math.abs(q) * Math.sign(u) : 0), -8.6, 8.6), Math.max(v * r - q * u * Math.sign(v || 1), 1.9 + .55 * (p.i % 3))], to: [guest.x, guest.z], fast: 2.3, wave: true }
      }
      if (song) return { at: SEATS[(p.i * 3) % SEATS.length].map((v, j) => FIRE[j] + (v - FIRE[j]) * 1.45), to: FIRE, sit: .8 }
      const q = t / 5.2 + (p.i % 3) * .55, i = Math.floor(q), f = q - i, n = PLAY.length, [ax, az] = PLAY[((i % n) + n) % n], [bx, bz] = PLAY[(((i + 1) % n) + n) % n]; return { at: [lerp(ax, bx, f), lerp(az, bz, f)], fast: 1.9 }
    }
    const { does, at, looks, out: outward } = p.work, twice = who.some(q => q !== p && q.kind === 'grown' && !q.inside && q.work === p.work && q.pair === p.pair && q.i > p.i)          // for some moments two of them have the same work, and one of them only talks
    if (dark && does === 'watches' && p.pair === 0) return { at: [3.6 + 3.9 * Math.sin(.055 * t), 4.9 + 2.7 * Math.cos(.055 * t)], lamp: true }
    if (song || dark) { if (p.seat < 0) { let best = 1e9; SEATS.forEach(([x, z], n) => { const d = Math.hypot(x - p.x, z - p.z); if (d < best && !who.some(q => q.seat === n)) { best = d; p.seat = n } }) } return { at: SEATS[Math.max(0, p.seat)], to: FIRE, sit: 1, sings: song } } p.seat = -1
    // The cloths go up when the breath arrives, and come down when it is over. Those who look out have the second one.
    if ((does === 'mends' || does === 'watches') && !twice && since > -6 && since < 27) { const [x, z] = (does === 'mends' ? at : CLOTH2)[p.pair]; return { at: [x, z], to: [x - 9 * blows[0], z - 9 * blows[1]], holds: true, arm: soft(-2.2, .6, since) * soft(25, 21, since), cloth: soft(-2.6, .8, since) * soft(26, 22, since) } }
    const [x, z] = at[p.pair], l = Math.hypot(x, z), spot = !twice ? [x, z] : outward ? [x * (1 - 1.05 / l), z * (1 - 1.05 / l)] : [x, z + 1.15]
    return { at: spot, to: outward ? [2 * x, 2 * z] : looks, does: twice ? 'talks' : does, sit: !twice && (does === 'mends' || does === 'fishes' && p.pair) ? 1 : 0, holds: does === 'mends' && !twice }
  }

  function tend({ t, dt, fresh, hour, guest, lights }) {
    const since = breath.since(w.at[0], w.at[1], t), [gx, gz] = back(guest.x, guest.z), far = Math.hypot(gx, gz), seen = { x: gx, z: gz, far, still: guest.still }, dark = night(hour) > .5; g.here = far < 24 ? g.here + dt : 0; let song = 0
    for (const p of who) {
      const { k } = p, gap = near(k, t), late = 2.6 * p.pair, guard = p.work?.does === 'watches' && !p.pair, stays = !dark || guard; let goal = null
      if (p.kind === 'grown') {
        // In and out of the houses, but only while the house is on the ground. Half a minute before it comes down, those who want to go home are waiting for it.
        if (fresh) p.inside = !(stays && outside(k, t))
        if (p.inside && stays && outside(k, t) && gap >= late && gap < 9) { p.inside = false; [p.x, p.z, p.y] = doorway(k, t, .7); p.turn = door(k) * DEG; p.leaves = 1; p.sit = .6 }
        if (!p.inside && !fresh && gap > -26 && gap < 10 && !(stays && outside(k, t + 26))) { const comes = Math.abs(gap + 1 - late) < 7; goal = { at: comes ? doorway(k, t, .6) : [Math.sin(door(k) * DEG) * 2.7 + .9 * p.pair - .45, 2.9], to: [0, 0], comes }; if (comes && Math.hypot(p.x - goal.at[0], p.z - goal.at[1]) < .4) p.inside = true }
      } else if (p.kind === 'child') { if (fresh) p.inside = dark; else if (dark && far > 30) p.inside = true; else if (!dark) p.inside = false }          // nobody sees when they go to bed
      if (p.inside) { p.seat = -1; p.step = p.wave = p.arm = p.cloth = 0; const [x, z] = p.kind === 'child' ? FIRE : doorway(k, t, 0); p.x = x; p.z = z; rows[0].set([...out(x, z), 0, 0], 4 * p.i); rows[3].set([0, 0, p.luck, 0], 4 * p.i); continue }
      goal ??= wish(p, t, hour, since, seen); if (world.chart) goal.at = dry(goal.at); if (fresh) { [p.x, p.z] = goal.at; p.y = 0; p.sit = goal.sit ?? 0; p.cloth = goal.cloth ?? 0; p.arm = goal.arm ?? 0; p.leaves = 0; p.wave = 0; p.step = 0 }
      // Straight to where he wants to be, around whatever stands in the way, and around each other.
      let dx = goal.at[0] - p.x, dz = goal.at[1] - p.z; const left = Math.hypot(dx, dz), v = left > .06 ? Math.min((goal.fast ?? .95) * soft(0, .5, left) + .08, left / Math.max(dt, .016)) : 0; dx /= left || 1; dz /= left || 1; let px = 0, pz = 0
      for (const [x, z, r] of STANDS) { const ex = p.x - x, ez = p.z - z, e = Math.hypot(ex, ez) || 1e-3, room = r + .38; if (e < room) { const side = ex * dz - ez * dx < 0 ? 1 : -1; px += ex / e * (room - e) * 4 + (left > .5 ? side * ez / e * .6 : 0); pz += ez / e * (room - e) * 4 - (left > .5 ? side * ex / e * .6 : 0) } }
      if (left > .5) for (const q of who) if (q !== p && !q.inside) { const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez) || 1e-3; if (e < .75) { px += ex / e * (.75 - e) * 1.8; pz += ez / e * (.75 - e) * 1.8 } }
      if (far < 12) { const ex = p.x - gx, ez = p.z - gz, e = Math.hypot(ex, ez) || 1e-3; if (e < 1.1) { px += ex / e * (1.1 - e) * 5; pz += ez / e * (1.1 - e) * 5 } }
      const ox = p.x, oz = p.z, vx = dx * v + px, vz = dz * v + pz, most = Math.min(1, 2.6 / (Math.hypot(vx, vz) || 1)); if (!fresh) { p.x += vx * most * dt; p.z += vz * most * dt } const sx = p.x - ox, sz = p.z - oz, went = Math.hypot(sx, sz), fast = dt > 0 ? went / dt : 0, walks = fast > .15, face = walks ? Math.atan2(sx, sz) : goal.to ? Math.atan2(goal.to[0] - p.x, goal.to[1] - p.z) : p.turn
      p.turn = fresh ? face : p.turn + short(face - p.turn) * (1 - Math.exp(-(walks ? 7 : 3.5) * dt)); p.step = towards(p.step, soft(.1, .7, fast), dt, 9); p.phase = (p.phase + went / (.62 * p.size)) % 1; p.leaves = Math.max(0, p.leaves - dt / 1.7); p.y = Math.max(0, p.y - .5 * dt)
      const there = left < .7 && !walks, duck = Math.max(p.leaves > .35 ? .6 : 0, goal.comes && Math.hypot(p.x, p.z) < 1.9 ? .6 : 0); p.sit = towards(p.sit, Math.max(duck, there ? goal.sit ?? 0 : 0), dt, 3.6); p.arm = towards(p.arm, goal.arm ?? 0, dt, 5); p.cloth = towards(p.cloth, goal.cloth ?? 0, dt, 4)
      // Somebody comes by: they look up from what they do, and one after the other raises a hand. After a while he belongs to the place, and they go on.
      const curious = soft(26, 20, far) * soft(34, 22, g.here), waves = goal.wave && there ? soft(0, .5, Math.sin(1.1 * t + p.own)) : far < 24 && !goal.arm && p.step < .2 ? soft(p.greets, p.greets + .3, g.here) * soft(p.greets + 2.8, p.greets + 2.4, g.here) : 0; p.wave = towards(p.wave, waves, dt, 9)
      const to = curious > .2 && !goal.arm ? Math.atan2(gx - p.x, gz - p.z) : p.turn + (goal.sings ? .25 : .5 - .3 * (goal.sit ?? 0)) * Math.sin((goal.sings ? .8 : .37) * t + p.own); p.look = towards(p.look, hold(short(to - p.turn), -1.3, 1.3), dt, 4); if (goal.sings && there) song++
      // A cloth hangs between two of them, and the first one of each pair carries it.
      const mate = who[p.i ^ 1], both = goal.holds && !p.pair && !mate.inside && Math.hypot(mate.x - p.x, mate.z - p.z) < 2.9, mx = both ? mate.x - p.x : 0, mz = both ? mate.z - p.z : 0, tool = both ? 4 : goal.lamp ? 3 : there && goal.does === 'fishes' ? 1 : there && goal.does === 'cooks' && !p.pair ? 2 : 0, [X, Z] = out(p.x, p.z)
      rows[0].set([X, Z, p.turn + a, p.y], 4 * p.i); rows[1].set([p.phase, p.step, p.sit, p.wave > .02 ? -p.wave : p.arm], 4 * p.i); rows[2].set([tool, mx * c + mz * s, -mx * s + mz * c, p.cloth], 4 * p.i); rows[3].set([p.size, p.look, p.luck, 1], 4 * p.i); if (goal.lamp && far < 60) lights?.push([X, world.tables.height.at(X, Z) + 1, Z, .8])
    }
    // The fire: embers by day, and flames from the evening on.
    const heat = Math.max(.3, evening(hour), .55 * night(hour)), [fx, fz] = out(...FIRE); if (far < 60 && heat > .5) lights?.push([fx, world.tables.height.at(fx, fz) + .7, fz, 1.1 * heat]); g.song = towards(g.song, Math.min(1, song / 6), fresh ? 9 : dt, .8); return { rowA: rows[0], rowB: rows[1], rowC: rows[2], rowD: rows[3], heat, song: g.song }
  }
  return { key: 'folk', of: 'fen', bodies: folkBodies(), many, motion: FOLK, uniforms: { blows_: [wx, wz] }, rows: 4, who, tend, near, outside, doorway, out, back, stands: STANDS, middle: [...w.at], fire: out(...FIRE), night, evening }
}
// #endregion

// #region body
// rowA: x, z, which way they look, how far above the ground. rowB: the phase of the steps, how much they walk, how far they sit, and the arms: up to 1 both are raised, below 0 one of them waves. rowC: the tool (1 a rod, 2 a ladle, 3 a lamp, 4 a cloth), where the other end of the cloth is, and how far it is up. rowD: size, the turn of the head, and luck.
export const FOLK = `
uniform vec2 blows_;
#define WORN(d) (d<.5?floor(rowD.z*2.999):d)
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowD.x;b.show=step(.02,b.size);if(b.show<=0.)return b;b.beat=rowB.x*6.2832;b.at=vec3(rowA.x,land(rowA.xy)+rowA.w+.025*abs(sin(b.beat))*rowB.y,rowA.y);float s=.05*sin(b.beat)*rowB.y;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(s*cos(rowA.z),1.,-s*sin(rowA.z)));b.glow=1.;b.fresh=.25*fract(rowD.z*7.3);return b;}
// Where is a hand? side: 1 for the right one, and -1 for the left one.
vec3 hand(float side,Body b){
  float sit=rowB.z,arm=rowB.w,tool=rowC.x;vec3 h=vec3(side*.23,.33-.17*sit,.10+.09*sin(b.beat+1.57*side+1.57)*rowB.y);h=mix(h,vec3(side*.13,.30,.24),smoothstep(.6,1.,sit));
  if(tool>.5&&tool<1.5)h=vec3(side*.05,.47-.20*sit,.25+.07*side);if(tool>1.5&&tool<2.5&&side>0.)h=vec3(.06+.08*sin(time*1.7),.52,.34+.08*cos(time*1.7));if(tool>2.5&&tool<3.5&&side>0.)h=vec3(.24,.62,.26);
  if(arm>0.)h=mix(h,vec3(side*.22,1.04,.10),arm);if(arm<0.&&side>0.)h=mix(h,vec3(.30+.10*sin(time*7.5+rowD.z*9.),1.02,.08),-arm);return h;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float sit=rowB.z;
  if(limb<1.5){float h=clamp(p.y/.72,0.,1.);p.y-=.24*sit*h;p.xz*=1.+.20*sit*(1.-h);p.z-=.05*sit*(1.-h);p.x+=.02*sin(time*1.1+rowD.z*20.)*(1.-h)+.03*sin(b.beat)*rowB.y*(1.-h);}
  else if(limb<2.5){float wide=step(.5,fract(rowD.z*5.7));if(hip.x>.5&&hip.x<1.5&&wide>.5||hip.x>1.5&&wide<.5){p=vec3(0.,.55,0.);return;}vec3 o=vec3(0.,.72,0.);turned(p,n,o,vec3(1.,0.,0.),.08+.14*sit*step(0.,rowB.w));turned(p,n,o,vec3(0.,1.,0.),rowD.y);p.y-=.24*sit;}
  else if(limb<4.5){float side=limb<3.5?1.:-1.;vec3 h=hand(side,b),from=vec3(side*.12,.58-.24*sit,.02);along_(p,n,from,mix(from,h,.5)+vec3(side*.09,-.05,-.02),h,1.);}
  else if(limb<6.5){float side=limb<5.5?1.:-1.;p.z+=.15*sin(b.beat)*side*rowB.y+.16*sit;p.y+=.08*max(0.,cos(b.beat)*side)*rowB.y;}
  else if(limb<7.5){if(rowC.x<.5||rowC.x>1.5){p=vec3(0.,.4,0.);return;}float dip=.10*sin(time*.6+rowD.z*20.);vec3 h=hand(1.,b),e=vec3(0.,1.35+dip-.2*sit,2.0);if(p.y>1.5){float u=p.y-2.;p=mix(e,vec3(.05*sin(time*.4),-.50+.03*sin(time*2.1+rowD.z*9.),2.12),u)+vec3(p.x,0.,p.z);}else along_(p,n,vec3(0.,.38-.2*sit,.12),mix(h,e,.45)+vec3(0.,.16,0.),e,1.);}
  else if(limb<8.5){if(rowC.x<1.5||rowC.x>2.5){p=vec3(0.,.4,0.);return;}vec3 h=hand(1.,b),e=vec3(.04+.05*sin(time*1.7),.60,.72+.04*cos(time*1.7));along_(p,n,h,mix(h,e,.5)+vec3(0.,.04,0.),e,1.);}
  else if(limb<9.5){if(rowC.x<2.5||rowC.x>3.5){p=vec3(0.,.4,0.);return;}p+=hand(1.,b)+vec3(.02*sin(time*2.),-.16,.03);}
  else{if(rowC.x<3.5){p=vec3(0.,.4,0.);return;}
    float up_=rowC.w,u=p.x,v=p.y;vec3 d=vec3(rowC.y,0.,rowC.z),side=normalize(vec3(-d.z,0.,d.x)+vec3(1e-4)),blows=vec3(blows_.x,0.,blows_.y);float full=sin(3.1416*u)*sin(3.1416*min(1.,v*1.15))*(.8+.2*sin(time*2.3+u*5.));
    vec3 low=d*u+side*(v-.5)*1.5+vec3(0.,.05+.05*sin(u*9.+v*7.)*sin(v*3.1),0.),high=d*u+vec3(0.,b.size*(.16+.90*v)-.10*sin(3.1416*u)*(1.-v),0.)+blows*full*.62+vec3(0.,.03*sin(time*5.+u*8.),0.),q=mix(low,high,smoothstep(0.,1.,up_));q.y+=.35*up_*(1.-up_);p=vec3(dot(q,b.x),dot(q,b.y),dot(q,b.z))/b.size;vec3 m=normalize(mix(vec3(0.,1.,0.),-blows,up_));n=vec3(dot(m,b.x),dot(m,b.y),dot(m,b.z));}
}`
// A cone without its floor, as few triangles as possible: [radius, height] below and above.
const cone = (sides, [r0, y0], [r1, y1]) => { const at = (i, r, y) => [r * Math.sin(TAU * i / sides), y, r * Math.cos(TAU * i / sides)], out = []; for (let i = 0; i < sides; i++) { out.push([at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1)]); if (r1) out.push([at(i, r0, y0), at(i + 1, r1, y1), at(i, r1, y1)]) } return { triangles: out, along: ([, y]) => hold((y - y0) / (y1 - y0)) } }
const web = (columns, lines) => { const out = [], at = (i, j) => [i / columns, j / lines, 0]; for (let i = 0; i < columns; i++) for (let j = 0; j < lines; j++) out.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]); return { triangles: out, along: ([, y]) => y } }
const stick = (r0, r1, sides, steps) => tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], u => r0 + (r1 - r0) * u).sides(sides).steps(steps), LINE = [[[-.008, 2, 0], [.008, 2, 0], [.008, 3, 0]], [[-.008, 2, 0], [.008, 3, 0], [-.008, 3, 0]]]
const FOLKPAINTS = [{ tint: 'petal', shade: 'wine', fade: 'flower', marks: 'skin', tone: 'strokes' }, { tint: 'mint', shade: 'deep', fade: 'foam', marks: 'skin', tone: 'strokes' }, { tint: 'sun', shade: 'stain', fade: 'light', marks: 'skin', tone: 'strokes' }, { tint: 'ink', shade: 'ink', tone: 'black' }, { tint: 'flower', shade: 'wine', fade: 'light', marks: 'agate', grain: .7 }, { tint: 'straw', shade: 'stain', fade: 'light', marks: 'agate', grain: .5 }, { tint: 'foam', shade: 'petal', fade: 'light', tone: 'strokes', glow: .12 }, { tint: 'light', shade: 'flower', fade: 'light', glow: [.1, 1] }]
export const folkBodies = () => [...[[16, 6, 1, 14, 5, 4, 8, 4], [8, 3, 0, 7, 3, 2, 4, 2]].map(([sides, rings, detail, brim, thin, long, columns, lines]) => bodyOf([
  { shape: turned([[.05, .06], [.31, .08], [.29, .20], [.21, .42], [.15, .58], [.09, .70]]).ridges(8, .07).sides(sides).steps(rings), limb: 1, dye: 0 },
  { shape: orb({ size: .27, detail }), at: [0, .655, .01], limb: 2, dye: 3 },
  // Some wear half a gourd with its stem, like the houses in which they live, and the others a wide hat of reed.
  { shape: turned([[.23, 0], [.25, .06], [.19, .17], [.09, .25], [.05, .34], [.08, .41], [0, .46]]).ridges(7, .05).sides(brim).steps(rings + 1), at: [0, .80, 0], tilt: -5, limb: 2, hip: [1, 0, 0], dye: 4 },
  { shape: turned([[.41, -.02], [.37, .03], [.14, .10], [.05, .17], [0, .18]]).sides(brim).steps(rings), at: [0, .84, 0], tilt: -7, limb: 2, hip: [2, 0, 0], dye: 5 },
  ...[3, 4].map(limb => ({ shape: stick(.05, .035, thin, long), limb, dye: 0 })), ...[1, -1].map((s, i) => ({ shape: orb({ size: .075, detail: 0 }), size: [.9, .7, 1.4], at: [.10 * s, .01, .02], limb: 5 + i, dye: 3 })),
  { shape: stick(.020, .008, 4, long + 2), limb: 7, dye: 3 }, { shape: LINE, limb: 7, dye: 3 }, { shape: orb({ size: .05, detail: 0 }), at: [0, 3, 0], limb: 7, dye: 7 }, { shape: stick(.018, .03, 4, 2), limb: 8, dye: 3 }, { shape: orb({ size: .11, detail }), size: [.9, 1.15, .9], limb: 9, dye: 7 }, { shape: web(columns, lines), limb: 10, dye: 6 },
], FOLKPAINTS)), bodyOf([          // and from far away: a cape, a hat, and what they hold
  { shape: cone(6, [.31, .08], [.09, .70]), limb: 1, dye: 0 }, { shape: cone(5, [.12, .66], [.12, .86]), limb: 2, dye: 3 }, { shape: cone(5, [.25, .82], [.05, 1.18]), limb: 2, hip: [1, 0, 0], dye: 4 }, { shape: cone(6, [.41, .84], [0, 1.02]), limb: 2, hip: [2, 0, 0], dye: 5 },
  { shape: stick(.024, .010, 3, 2), limb: 7, dye: 3 }, { shape: cone(4, [.055, -.05], [0, .08]), limb: 9, dye: 7 }, { shape: web(2, 1), limb: 10, dye: 6 },
], FOLKPAINTS)]
// #endregion

// #region hearth
// The fire, with stones around it and a pot above. fire_: where it is, and how hot: from embers to flames.
export const HEARTH = `
uniform vec3 fire_;
Body live(){Body b=Body(vec3(fire_.x,land(fire_.xy),fire_.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,1.,1.,0.,0.,0.);b.pose=fire_.z;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float k=hip.x,h=p.y;p.y*=b.pose*(.72+.28*sin(time*(7.+k)+k*3.)+.14*sin(time*13.+k));p.xz*=.55+.45*b.pose;p.x+=.10*h*h*sin(time*5.+k*2.)+.03*sin(time*9.+h*6.+k)*h;p.z+=.10*h*h*cos(time*4.3+k*1.7);}`
export const hearthBodies = () => [6, 4].map(sides => bodyOf([
  ...Array.from({ length: 8 }, (_, i) => ({ shape: orb({ size: .13 + .03 * ((i * 3) % 4), detail: 0 }), size: [1, .7, 1.1], at: [.56 * Math.sin(TAU * i / 8), -.03, .56 * Math.cos(TAU * i / 8)], turn: 50 * i, marks: 'stone', tint: 'stone', shade: 'slate', fade: 'petal' })),
  ...[0, 1, 2].map(i => ({ shape: tube([[-.42, .07 + .05 * i, 0], [.42, .12 + .04 * i, .03]], .05).sides(5).steps(2), turn: 62 * i, marks: 'bark', tint: 'bark', shade: 'ink' })),
  ...[0, 1, 2].map(i => ({ shape: tube([[.62 * Math.sin(2.1 * i), 0, .62 * Math.cos(2.1 * i)], [0, 1.32, 0]], .022).sides(4).steps(2), tint: 'ink', shade: 'ink', tone: 'black' })),
  { shape: turned([[0, .34], [.17, .37], [.22, .50], [.19, .62], [.21, .65]]).sides(sides * 2).steps(4), marks: 'iron', tint: 'slate', shade: 'ink', fade: 'stone' }, { shape: tube([[0, .62, 0], [0, 1.3, 0]], .008).sides(3).steps(1), tint: 'ink', shade: 'ink', tone: 'black' },
  ...Array.from({ length: 6 }, (_, i) => ({ shape: turned([[.13, 0], [.12, .14], [.05, .42], [0, .72 + .05 * (i % 3)]]).sides(sides - 1).steps(4), at: [.17 * Math.sin(TAU * i / 6), .08, .17 * Math.cos(TAU * i / 6)], limb: 1, hip: [i, 0, 0], tint: 'sun', shade: 'flower', fade: 'light', glow: .95 })),
]))
// #endregion
