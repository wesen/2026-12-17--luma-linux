// Moths. By day they dance in the shafts of light under the trees, and at night around the lamps of the fen. And in the meadows, when the breath has passed at night and the cups stand open, pale ones go from one flower to the next, and drink for a few seconds out of each.
import { random } from './core.js'
import { bodyOf } from './throng.js'
import { left } from './flock.js'
import { soft, TAU } from './earth.js'

// #region moths
// By day they dance in the shafts of light under the trees, and at night around the lamps. spots: [x, y, z, how wide] of the places for the day and for the night.
export const MOTHS = `
uniform vec4 lane_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float night=max(smoothstep(18.6,20.2,hour_),1.-smoothstep(5.,6.6,hour_)),late=step(.5,night),n=mix(lane_.x,lane_.y,late),k=floor(luck.w*n*.99999);vec4 c=texelFetch(ways_,ivec2(int(k),int(late)),0);
  float a=time*(.35+.9*luck.x)*(luck.y<.5?-1.:1.)+luck.z*40.,r=c.w*(.25+.75*luck.y)*(1.+.35*sin(time*.9+luck.x*30.)),tall=mix(3.4,.55*c.w,late);
  vec3 at=c.xyz+vec3(r*cos(a),tall*sin(time*(.23+.3*luck.z)+luck.x*50.),r*sin(a))+.13*vec3(sin(time*7.+luck.x*9.),sin(time*8.3+luck.y*31.),cos(time*6.1+luck.z*17.)),go=vec3(-sin(a),.25*cos(time*.7+luck.x*50.),cos(a))*(luck.y<.5?-1.:1.);
  b.at=at;face(b,go,vec3(0.,1.,0.));b.beat=sin(time*(17.+9.*luck.x)+luck.z*50.);b.size=(.15+.13*luck.z)*abs(night*2.-1.);b.glow=.35;b.show=step(.02,b.size)*step(distance(at,eye),70.);b.fresh=luck.x;return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){turned(p,n,vec3(0.),vec3(0.,0.,1.),(limb<1.5?-1.:1.)*(.35+.95*b.beat));}`
export const mothBodies = () => { const w = [[[0, 0, .30], [.95, 0, .62], [.72, 0, -.10]], [[0, 0, .20], [.72, 0, -.10], [.42, 0, -.72]]], m = w.map(t => t.map(left)); return [bodyOf([{ shape: m, limb: 1, tint: 'foam', fade: 'flower', shade: 'petal', tone: 'white', glow: [0, .8] }, { shape: w, limb: 2, dye: 0 }])] }
export function mothSpots(world, land) {
  const day = world.places.flatMap(p => (p.shafts ?? []).map(([u, v, k]) => { const [x, z] = p.place(u, v); return [x, land(x, z) + 4.4, z, 1.1 * k + .3] })), home = world.wonders.find(w => w.key === 'village'), a = home ? home.turn * TAU / 360 : 0
  const night = home ? [[-2.6, 5], [2.6, 8], [0, 0]].map(([x, z]) => [home.at[0] + x * Math.cos(a) + z * Math.sin(a), home.y + (z ? 2.1 : 5), home.at[1] - x * Math.sin(a) + z * Math.cos(a), z ? .9 : 4]) : []; for (const w of world.ways) if (w.region === 'fen' || w.key === 'ring') w.points.forEach(([x, y, z], i) => { if (w.how[i] === 'boards' && i % 14 === 6 && night.length < 24) night.push([x, y + 2.6, z, 1.5]) })
  const wide = Math.max(day.length, night.length, 1), row = l => Array.from({ length: wide }, (_, i) => l[i % Math.max(1, l.length)] ?? [0, -99, 0, 0]); return { ways: [row(day), row(night)], day, night }
}
// #endregion

// #region hunted
// Where moths dance around a lamp, somebody comes for them. In the evening a few slips leave the band over the fen, and each of them flies loops in the form of an eight, which lead it through the light twice in every round. There it takes a moth along.
// lamps_: x, y, z of a lamp, and in which direction the eight lies, as an angle. much_: how many of them are there at this hour.
export const LAMPS = { many: 9, places: 3, wide: [4.2, 6] }
export const hunting = hour => soft(19.2, 19.9, hour) * soft(23.2, 22.4, hour)
export const LAMPSLIPS = `
uniform vec4 lamps_[3];uniform float much_;
vec3 eight(vec4 l,float a,float wide,float high,float turn_){float s=sin(a),x=wide*s,z=.36*wide*sin(2.*a),c=cos(l.w+turn_),q=sin(l.w+turn_);return vec3(l.x+x*q+z*c,l.y-.2+high*s*s,l.z+x*c-z*q);}
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.show=step(fract(luck.x*7.+luck.z*3.),much_-.001);vec4 l=lamps_[int(luck.w*2.9999)];if(b.show<=0.||l.y<-50.){b.show=0.;return b;}
  float way_=luck.y<.5?-1.:1.,pace=(1.+.4*luck.x)*way_,wide=mix(${LAMPS.wide.map(v => v.toFixed(1))},luck.z),high=1.4+2.3*luck.y,turn_=.35*sin(time*.13+luck.x*30.),a=time*pace+.35*sin(time*.41+luck.z*20.)+luck.z*6.2832;
  vec3 p=eight(l,a,wide,high,turn_),q=eight(l,a+.05*way_,wide,high,turn_),r=eight(l,a+.17*way_,wide,high,turn_),f=normalize(q-p),side=normalize(cross(vec3(0.,1.,0.),f));float bank=clamp(5.*cross(f,normalize(r-q)).y,-1.1,1.1);
  p.y=max(p.y,max(land(p.xz),0.)+.9);b.at=p;face(b,f,vec3(0.,1.,0.)+side*bank);b.beat=mix(.12,sin(time*(13.+4.*luck.z)+luck.x*50.),.9*smoothstep(-.3,.4,sin(time*1.7+luck.x*40.)));b.size=.60+.20*luck.y;b.glow=.8*exp(-.45*distance(p,l.xyz));return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float a=(.16+.85*b.beat)*(1.+.45*abs(p.x));turned(p,n,hip,vec3(0.,0.,1.),limb<1.5?-a:a);}`
// Which lamps? One of the village, on the side where nothing stands, and two along the boards, where there is room for a loop. near(x, z, reach): everything solid around a point (clearing in world-life.js).
export function lampsFor(world, spots, near = () => []) {
  const home = world.wonders.find(w => w.key === 'village'), a = home ? home.turn * TAU / 360 : 0, out = home && spots[1] ? [[...spots[1].slice(0, 3), Math.atan2(Math.cos(a), -Math.sin(a))]] : [], room = ([x, , z]) => near(x, z, 7).reduce((n, s) => n + s[2], 0) + (home ? .05 * Math.hypot(x - home.at[0], z - home.at[1]) : 0)
  const boards = spots.slice(home ? 3 : 0).filter(p => world.region(p[0], p[2]) === (home ? 'fen' : world.region(spots[0][0], spots[0][2]))).sort((p, q) => room(p) - room(q)); for (const p of boards) { if (out.length === LAMPS.places) break; if (out.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 14)) continue; const by = world.ways.flatMap(w => w.points.slice(1).map((q, i) => [q, w.points[i]])).reduce((best, [q, b]) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]); return !best || d < best.d ? { d, turn: Math.atan2(q[0] - b[0], q[2] - b[2]) } : best }, null); out.push([p[0], p[1] + .1, p[2], by.turn]) }
  return out
}
// #endregion

// #region visits
// Whoever drinks from the cups. Every flower has two of them that begin with it: they know the four next ones around it, and make a round, always in the same order. Where they are follows from the time. They only come while the flowers are open, and only in the dark.
// meadow: what cups() gives (answers.js): at(i, j) is the flower in a cell, open(flower, t) how far it is open. tend() writes two lists: x, z, which way it looks, how high it is; how it beats its wings, how large it is, how strongly it shines, and its luck.
export const dark = hour => Math.max(soft(18.9, 20.3, hour), soft(5.8, 4.6, hour))
export function visits(meadow, { cell = 3.4, room = 36, each = 2 } = {}) {
  const many = room * each, rowA = new Float32Array(4 * many), rowB = new Float32Array(4 * many), rounds = new Map()
  const top = f => f.y + (f.floats ? .16 : f.tall) + .30 * f.size, roundOf = f => {
    const old = rounds.get(f.key); if (old) return old; if (rounds.size > 900) rounds.clear(); const [i, j] = f.key.split(',').map(Number), rng = random('visits ' + f.key), others = []
    for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) { const o = meadow.at(a, b); if (o && o !== f && Math.hypot(o.x - f.x, o.z - f.z) < 7.5) others.push([Math.hypot(o.x - f.x, o.z - f.z) * rng(.7, 1.3), o]) }
    const list = [f, ...others.sort((a, b) => a[0] - b[0]).slice(0, 4).map(o => o[1])], mx = list.reduce((s, o) => s + o.x, 0) / list.length, mz = list.reduce((s, o) => s + o.z, 0) / list.length; list.sort((a, b) => Math.atan2(a.x - mx, a.z - mz) - Math.atan2(b.x - mx, b.z - mz))
    const made = { list, who: Array.from({ length: each }, (_, k) => ({ stop: rng(4.4, 6.8), late: rng(60), back: rng() < .5 ? -1 : 1, size: rng(.7, 1.15), luck: rng(), from: k })) }; rounds.set(f.key, made); return made
  }
  function tend({ t, hour }) {
    const night = dark(hour); let any = false; rowB.fill(0); if (night > .01) meadow.run.slots.forEach((f, s) => {
      if (!f || s >= room) return; const { list, who } = roundOf(f), n = list.length; if (n < 2) return
      who.forEach((w, k) => {
        // It sits for half of the time, and then it flies on to the next one, in a bow, never quite straight.
        const u = t / w.stop + w.late, i = Math.floor(u), q = soft(.52, 1, u - i), pick = v => list[(((v * w.back) % n) + n) % n], a = pick(i), b = pick(i + 1), far = Math.hypot(b.x - a.x, b.z - a.z), open = meadow.open(a, t) * (1 - q) + meadow.open(b, t) * q, there = night * soft(.08, .55, open); if (there < .02) return
        const flies = soft(0, .08, q) * soft(1, .92, q), up = (.45 + .16 * far) * Math.sin(Math.PI * q) + 2.6 * (1 - there), wob = flies * .22, x = a.x + (b.x - a.x) * q + wob * Math.sin(5.1 * t + 9 * w.luck), z = a.z + (b.z - a.z) * q + wob * Math.cos(4.3 * t + 7 * w.luck), o = 4 * (s * each + k); any = true
        rowA.set([x, z, flies > .3 ? Math.atan2(b.x - a.x, b.z - a.z) + .5 * Math.sin(3.7 * t + 20 * w.luck) : 6.28 * w.luck + .1 * i, top(a) + (top(b) - top(a)) * q + up + wob * Math.sin(6.3 * t + 5 * w.luck)], o); rowB.set([flies, .30 * w.size * there, .55 + .45 * open, w.luck], o)
      })
    }); return { rowA, rowB, any }
  }
  return { many, tend, roundOf, top }
}
export const VISITS = `
Body live(){Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.y;b.show=step(.004,b.size);b.at=vec3(rowA.x,rowA.w,rowA.y);face(b,vec3(sin(rowA.z),.18*rowB.x,cos(rowA.z)),vec3(0.,1.,0.));b.glow=rowB.z;b.fresh=rowB.w;
  b.beat=mix(.55+.35*sin(time*1.7+rowB.w*40.),sin(time*(15.+6.*rowB.w)+rowB.w*50.),rowB.x);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){if(limb<2.5)turned(p,n,vec3(0.),vec3(0.,0.,1.),(limb<1.5?-1.:1.)*(.30+.85*b.beat));}`
export const visitorBodies = () => { const fore = [[0, 0, .16], [.62, 0, .74], [1.02, 0, .42], [.70, 0, -.02]], hind = [[0, 0, .02], [.70, 0, -.02], [.62, 0, -.52], [.20, 0, -.66]], fan = q => [[q[0], q[1], q[2]], [q[0], q[2], q[3]]], right = [...fan(fore), ...fan(hind)], body = [[[-.05, 0, .32], [.05, 0, .32], [0, .02, -.55]], [[0, .09, .1], [-.05, 0, .32], [0, .02, -.55]], [[.05, 0, .32], [0, .09, .1], [0, .02, -.55]]]
  return [bodyOf([{ shape: right.map(t => t.map(left)), limb: 1, tint: 'foam', fade: 'petal', shade: 'haze', tone: 'white', glow: [.12, .5] }, { shape: right, limb: 2, dye: 0 }, { shape: body, tint: 'petal', shade: 'stain', fade: 'foam', glow: [.05, .3] }])] }
// #endregion
