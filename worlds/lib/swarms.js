// The small ones that go about by thousands. Each kind is a throng (throng.js): the card places all of them, and here stands where they go, as a function of the time.
// Whatever the card reads can be asked in JavaScript as well, so a test can go along, an ear can hear them, and somebody who wants to meet them knows where to wait.
import * as T from '../vendor/three.module.min.js'
import { random } from './core.js'
import { windIn } from './breath.js'
import { orb, turned } from './shapes.js'
import { loop } from './stride.js'
import { bodyOf, Throng } from './throng.js'
import { hunting, LAMPS, lampsFor, LAMPSLIPS, MOTHS, mothBodies, mothSpots, visitorBodies, visits, VISITS } from './moths.js'
import { DANCE, dances, lump, midgeBodies, Shifts, slipBodies, SLIPS, SMALL } from './flock.js'
import { gaze, sight } from './giants.js'
import { bitesOf, SPRAY, sprayBodies, sprayOf, splitsOf } from './sands.js'
import { heardFrom } from './cries.js'
import { LINE, lineBody, SCRIBE, Visitor } from './encounters.js'
import { GRASSBACKS, grassbackBodies, grassbacks } from './herd.js'
import { awake, STALKER, stalker } from './stalker.js'
import { CLEARS, cleared, ringOf, sextons } from './remains.js'
import { LEAVINGS, leavings } from './leavings.js'
import { choirs } from './choirs.js'
import { HEARTH, hearthBodies } from './folk.js'
import { marcherBodies, MARCHES } from './marcher.js'
import { beachOf, CRUMBS, crumbBodies, EATERS, extent, gliders, lies, STRANDED, stranded, strandedBodies, SURF, surfBodies } from './shore.js'
import { hold, lerp, nearestTo, soft, TAU } from './earth.js'
import { fitted } from './rounds.js'

// ---------------------------------------------------------------- the marchers of the sands

// #region marchers
// They come out of the sea, walk through the hall of ribs and around the skull, and go into it. Every fourth one carries something: a leaf like a sail, or a crumb of light. Nobody knows what happens in there.
// The stream never stops, and it goes around whoever stands in it.
const fract = v => v - Math.floor(v)
export const MARCH = { region: 'sands', to: 'skull', way: [[-33.4, 38.3], [-28.5, 31.5], [-24.3, 24.1], [-16.6, 16.1], [-6.8, 5.9], [2.8, -4.5], [9.6, -10.5], [15.4, -10.7], [20.8, -6.4], [26, -.3], [29.9, 6.2], [30.9, 13], [30.5, 19.8], [30, 26]], speed: .5, wide: 1.45, many: 2000 }
// An open way through points [x, z], as a list of n points with the same distance from one to the next.
export function strand(points, n = 512) {
  const at = (i, t) => { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => points[hold(k, 0, points.length - 1)]); return [0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) }
  const fine = []; for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 40; k++) fine.push(at(i, k / 40)); fine.push(points.at(-1).slice(0, 2)); const sum = [0]; for (let i = 1; i < fine.length; i++) sum.push(sum[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); const long = sum.at(-1), list = []
  for (let k = 0, i = 1; k < n; k++) { const s = long * k / (n - 1); while (i < fine.length - 1 && sum[i] < s) i++; const t = (s - sum[i - 1]) / (sum[i] - sum[i - 1] || 1); list.push([lerp(fine[i - 1][0], fine[i][0], t), lerp(fine[i - 1][1], fine[i][1], t)]) }
  return { long, list }
}
// A way that goes around whatever has grown there. near(x, z, reach) gives everything solid around a point, [x, z, radius], and room is how much it keeps away from it. Whatever stands in the way is passed on that side on which the way was already, and the way gets there and back smoothly. Its ends stay where they are, and what an end lies in, such as a trunk with a door, is not passed.
export function bypass(points, near, { room = .45, ends = 1.3, n = 140 } = {}) {
  const { long, list } = strand(points, n); if (!near) return list; const step = long / (n - 1), aside = new Float64Array(n), sides = list.map((_, i) => { const [a, b] = [list[Math.max(0, i - 1)], list[Math.min(n - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }), things = new Map()
  const door = t => [list[0], list[n - 1]].some(([x, z]) => Math.hypot(t[0] - x, t[1] - z) < t[2] + room); list.forEach(([x, z], i) => { if (i % 4 === 0) for (const t of near(x, z, 5)) if (!door(t)) things.set(t[0] + ' ' + t[1], t) })
  // For every thing: the point of the way that is nearest to it, how far beside it the thing lies, and so on which side one passes.
  const all = [...things.values()].map(([x, z, r]) => { let k = 0, far = 1e9; list.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < far) { far = d; k = i } }); return { k, r: r + room, off: (x - list[k][0]) * sides[k][0] + (z - list[k][1]) * sides[k][1] } })
  for (let round = 0; round < 40; round++) {
    for (let i = 1; i < n - 1; i++) aside[i] += .5 * ((aside[i - 1] + aside[i + 1]) / 2 - aside[i])
    for (const { k, r, off } of all) for (let i = Math.max(0, k - Math.ceil(r / step)); i <= Math.min(n - 1, k + Math.ceil(r / step)); i++) { const a = (i - k) * step, w = Math.sqrt(Math.max(0, r * r - a * a)), end = Math.min(i, n - 1 - i) * step; if (!w || end < ends) continue; aside[i] = off > 0 ? Math.min(aside[i], off - w) : Math.max(aside[i], off + w) }
  }
  return list.map(([x, z], i) => [x + sides[i][0] * aside[i], z + sides[i][1] * aside[i]])
}
export function march(world, { many = MARCH.many, near = null } = {}) {
  const place = world.places.find(p => p.key === MARCH.region), goal = world.wonders.find(w => w.key === MARCH.to), planned = MARCH.way.map(([u, v]) => place.place(u, v)); if (goal) planned[planned.length - 1] = [...goal.at]
  // They come out of the sea. Where their way begins on land, it is made longer, to the nearest place that is deep enough.
  if (world.chart && world.tables.height.at(...planned[0]) > -.4) { const [x, z] = planned[0]; for (let r = 4, found = false; r < 90 && !found; r += 4) for (let k = 0, m = Math.ceil(r * 1.2); k < m && !found; k++) { const a = x + r * Math.sin(TAU * k / m), b = z + r * Math.cos(TAU * k / m); if (world.tables.height.at(a, b) < -.7) { planned.unshift([a, b]); found = true } } }
  // On an island of another shape a way may lead along the same line. Then they go beside it, and a shorter lane has fewer of them, so that they walk as closely as here.
  const trodden = world.chart && nearestTo(world.ways.filter(w => w.kind === 'trodden').flatMap(w => w.points.map(p => [p[0], p[2]])), 9), points = !world.chart ? planned : fitted(planned, (x, z) => { const h = world.tables.height.at(x, z); return .6 * Math.max(0, 1 - trodden(x, z) / 5) + (h > .3 && world.region(x, z) !== place.key ? .4 : 0) + .2 * Math.max(0, h - 5) + .3 * Math.min(2, near?.(x, z, 2.4).length ?? 0) }, { far: 15, step: 4, open: true })
  const { long, list } = strand(bypass(points, near, { room: 1.7, ends: 5 })), speed = MARCH.speed / long, ways = [list.map(([x, z]) => [x, 0, z, 0])]
  if (world.chart) many = Math.round(many * Math.min(1, long / 112))
  // Which of them are nearer than reach to a point, and how far away is the way itself?
  function around([x, , z], t, reach = 6) {
    let near = 1e9, from = 0, to = -1, at = list[0]; list.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - z); if (d < near) { near = d; at = list[i] } if (d < reach) { if (to < 0) from = i; to = i } }); if (to < 0) return { near, first: 0, count: 0, at }
    const share = q => q / (list.length - 1), first = Math.floor(fract(share(from) - t * speed) * many); return { near, first, count: Math.ceil((share(to) - share(from)) * many) + 1, at }
  }
  return { long, list, ways, speed, many, around, marks: list.filter((_, i) => i % 64 === 0).map(([x, z]) => [x, world.tables.height.at(x, z), z]) }
}
// How many of them are out? In the evening, when the water is high, everybody.
export const marching = hour => .55 + .45 * Math.max(soft(16, 18, hour) * soft(22, 20, hour), soft(4, 5.5, hour) * soft(8.5, 7, hour))
export const MARCHERS = `
uniform vec4 lane_;uniform vec4 splits_[2];uniform vec2 bites_[4];uniform float many2_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float u=fract(luck.w+time*lane_.y);vec4 c=way(0.,u);vec2 f=normalize(way(0.,min(1.,u+.004)).xz-way(0.,max(0.,u-.004)).xz),side=vec2(f.y,-f.x);
  float o=luck.x*2.-1.;o=sign(o)*pow(abs(o),1.3)*lane_.z*(.80+.30*sin(u*44.)+.14*sin(u*97.+2.))+.16*sin(time*.37+luck.y*30.);
  // They walk in columns. By day there are gaps between them, and in the evening everybody is out.
  if(fract(luck.w*13.+.11*sin(luck.w*40.))>many2_){b.show=0.;return b;}
  // Somebody comes up from below (sands.js). They feel it, jump, and make room, and a mouthful of them is missing from then on.
  float m=u*lane_.x,shake=0.;for(int k=0;k<4;k++){float ago=time-bites_[k].x;if(ago>0.&&abs(m-ago*lane_.y*lane_.x-bites_[k].y)<2.3&&abs(o)<.95){b.show=0.;return b;}}
  for(int k=0;k<2;k++){vec4 s=splits_[k];float near_=m-.5*(s.x+s.y);shake+=s.w*exp(-near_*near_/170.);if(s.z>0.){float in_=smoothstep(s.x-2.8,s.x,m)*(1.-smoothstep(s.y,s.y+2.8,m));o=(o<0.?-1.:1.)*(sqrt(o*o+in_*in_*5.6)+in_*.9*luck.z);}}
  // Somebody stands in the stream. It parts before him and closes behind him.
  vec2 g=guest_.xz-c.xz;float a=dot(g,f),q=dot(g,side);if(abs(a)<9.&&abs(q)<9.){float e=o-q,push=2.3*exp(-a*a/3.4);o=q+(e<0.?-1.:1.)*sqrt(e*e+push);}
  vec2 w=c.xz+side*o;float y=land(w);vec3 up_=normalize(vec3(land(w-vec2(.3,0.))-land(w+vec2(.3,0.)),.6,land(w-vec2(0.,.3))-land(w+vec2(0.,.3))));
  b.at=vec3(w.x,y,w.y);face(b,vec3(f.x,0.,f.y)+vec3(side.x,0.,side.y)*.25*sin(u*130.+luck.z*9.),up_);b.z=normalize(b.z-up_*dot(b.z,up_));b.x=cross(up_,b.z);b.y=up_;
  b.size=(.50+.48*luck.z*luck.z)*(.62+.38*skip_)*smoothstep(0.,.012,u)*smoothstep(1.,.985,u);b.beat=u*lane_.x*15.+luck.x*6.283;b.at.y+=b.size*.02*abs(sin(b.beat))+shake*.17*(.4+luck.y)*abs(sin(time*21.+luck.x*50.));b.glow=.35+.65*smoothstep(17.8,20.,hour_)+.65*(1.-smoothstep(4.8,6.8,hour_));b.fresh=.5*fract(luck.z*7.3);return b;
}
${MARCHES}`
// #endregion

// ---------------------------------------------------------------- the fleet of the fen

// #region fleet
// Sailers on the open water before the village. They have no oars and no plan, there is only one wind, so all of them turn at the same moment. When the breath of the shell comes by, their sails take it in, and shine for a while.
export const FLEET = { region: 'fen', way: [[19.1, 35], [26.4, 43.3], [30.9, 54.5], [29, 65.2], [19.1, 68.2], [7, 63.5], [1.5, 53.4], [4.5, 45.2], [11.4, 38.7]], speed: .85, many: 30 }
export function fleet(world) {
  const place = world.places.find(p => p.key === FLEET.region), planned = FLEET.way.map(([u, v]) => place.place(u, v)), high = (x, z) => world.tables.height.at(x, z), way = loop(world.chart ? fitted(planned, (x, z) => .7 * Math.max(0, Math.max(high(x, z), high(x + 3, z), high(x - 3, z), high(x, z + 3), high(x, z - 3)) + .5)) : planned, { closer: .5 }), n = 256, p = { x: 0, y: 0, z: 0, turn: 0 }, row = Array.from({ length: n }, (_, i) => { way.at(way.long * i / (n - 1), p); return [p.x, 0, p.z, 0] }); row[n - 1] = [...row[0]]
  return { long: way.long, ways: [row], speed: FLEET.speed / way.long, middle: t => { way.at(FLEET.speed * t, p); return [p.x, 0, p.z] } }
}
export const SAILERS = `
uniform vec4 lane_;uniform vec2 blows_;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);float u=fract(time*lane_.y+.035*luck.w);vec4 c=way(0.,u),d=way(0.,fract(u+.012));vec2 f=normalize(d.xz-c.xz),side=vec2(f.y,-f.x),o=(luck.xy*2.-1.)*vec2(12.,8.);
  vec2 w=c.xz+side*o.x+f*o.y+vec2(.9*sin(time*.13+luck.x*20.),.9*cos(time*.11+luck.y*20.));vec2 e=w-guest_.xz;float r=length(e);if(r<4.)w+=e/max(r,.1)*1.8*exp(-r*r/3.);
  float dry=smoothstep(-.35,-.05,land(w)),gust=.55+.3*sin(time*.8+w.x*.07)+.15*sin(time*2.1+luck.z*9.),heel=.20*gust;b.at=vec3(w.x,.05*sin(time*1.1+luck.z*20.),w.y);
  vec2 g=normalize(f+.25*vec2(sin(time*.21+luck.w*6.),cos(time*.17+luck.w*5.)));face(b,vec3(g.x,.05*sin(time*.9+luck.y*7.),g.y),vec3(heel,1.,heel*.22));
  b.beat=atan(dot(blows_,b.x.xz),dot(blows_,b.z.xz));b.size=(.85+.75*luck.z)*(1.-dry);b.show=1.-step(.98,dry);float s=gone_-max(0.,length(w)-45.)/5.;b.glow=smoothstep(0.,4.,s)*(1.-smoothstep(38.,70.,s));b.pose=gust;b.fresh=.6*step(.7,luck.x);return b;
}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  if(limb<1.5){p.x+=.24*sin(3.1416*clamp((p.y-.12)/1.7,0.,1.))*(.4+.8*b.pose)*(p.z+.62);turned(p,n,vec3(0.),vec3(0.,1.,0.),clamp(b.beat*.5,-1.1,1.1));}
  else p.xz+=.10*sin(time*2.+p.y*5.+luck.x*9.)*max(0.,-p.y)*vec2(1.,.6);
}`
// The sail is a skin between two ribs. u goes up, and v from the mast to its free edge.
const canvas = (rows, columns) => { const at = (i, j) => { const u = i / rows, v = j / columns, tall = 1.72 - .55 * v; return [0, .14 + tall * u ** .92, -.62 + (1.18 - .50 * u * u) * v + .34 * u] }, list = []; for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) { const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; list.push([a, b, c], [a, c, d]) } return { triangles: list, along: ([, y]) => hold((y - .14) / 1.7) } }
export const sailerBodies = () => [[14, 5, 4, 5], [8, 3, 2, 3]].map(([sides, rows, columns, threads]) => bodyOf([
  { shape: turned([[0, -.12], [.34, -.10], [.56, .02], [.52, .10], [.3, .07], [0, .10]]).sides(sides).steps(sides > 10 ? 6 : 4), size: [.62, 1, 1.15], marks: 'agate', grain: .6, tint: 'petal', fade: 'foam', shade: 'stain' },
  { shape: canvas(rows, columns), limb: 1, marks: 'veil', grain: 1.1, tint: 'flower', fade: 'light', shade: 'red', glow: [0, .5] },
  { shape: Array.from({ length: threads }, (_, i) => { const a = 2.4 * i, x = .3 * Math.sin(a), z = .5 * Math.cos(a); return [[x - .03, -.04, z], [x + .03, -.04, z], [x * 1.3, -.95, z * 1.3]] }), limb: 2, tint: 'petal', fade: 'flower' },
]))
// #endregion

// ---------------------------------------------------------------- midges

// #region midges
// Midges are small things in the air at points, which every place can have (wisps.js). Here is only where a few of them dance: over still water, and in the evening more of them. The great clouds over the fen are a throng of their own (flock.js), because somebody eats them.
export const midgesOf = (world, land) => [['landing', -22, -38], ['landing', 14, -30], ['hollow', 6, 9], ['forest', -24, 10], ['forest', 26, -14]].filter(([key]) => world.places.some(q => q.key === key)).map(([key, u, v], i) => { const p = world.places.find(q => q.key === key), [x, z] = p.place(u, v); return { midges: [x, Math.max(0, land(x, z)) + 1.5 + .3 * (i % 3), z], size: 1.1 + .25 * (i % 3), much: ({ hour = 12 }) => .35 + .65 * soft(15.5, 18.5, hour) * soft(22, 20.5, hour) } })
// #endregion

// ---------------------------------------------------------------- all of them in a picture

// Four numbers for everybody. The last one goes evenly from 0 to 1.
const evenLuck = (many, name) => { const rng = random(name), out = new Float32Array(4 * many); for (let i = 0; i < many; i++) out.set([rng(), rng(), rng(), (i + rng()) / many], 4 * i); return out }
// The nearest of a list who does something just now, or null.
const nearest = (eye, list, does, most) => { let best = null, least = most; for (const w of list) if (does(w)) { const d = Math.hypot(w.x - eye[0], w.z - eye[2]); if (d < least) { least = d; best = w } } return best }
// #region crowds
// The throngs of a world, for one stage. tend() is called for every picture, and mostly says who is too far away to be drawn.
export class Crowds {
  // share: how many there are of each kind, compared with the usual island (sharesIn in world-life.js). all: of those whom nobody has counted.
  constructor(stage, { world, seed = 7, share = {}, herd = 44, region, meets = [], near = null, flock = null, prey = null, meadow = null, garden = null, pasture = null, people = null, hangs = null, clouds = flock?.clouds ?? [] }) {
    share = { all: 1, flock: 1, midge: 1, marcher: 1, moth: 1, glider: 1, stalker: 1, ...share }; Object.assign(this, { stage, share, pasture, prey, hangs, graph: stage.graph, list: [], visitor: new Visitor() }); const lives = key => region(key) >= 0, add = (how, tend) => { const t = new Throng(stage, { region: Math.max(0, region(how.of)), name: how.key, ...how }); this.list.push({ t, tend }); return t }, eyeTo = (e, p) => Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]), look = { audience: stage }, shown = ([x, y, z], r) => sight(look, x, y, z, r, 18) === true          // whoever is behind us is not drawn, unless his shadow could fall into the picture
    // Which body does each of them wear? The first numbers of a list say where it is, far says up to how many meters each body is good enough, and tall how large such an animal is.
    // most: so many of them get the finest body, the nearest ones, even if somebody stands in the middle of all.
    const worn = (A, eye, far, tall, most = 1e9) => {
      const away = i => Math.hypot(eye[0] - A[4 * i], eye[1] - world.tables.height.at(A[4 * i], A[4 * i + 1]) - tall / 2, eye[2] - A[4 * i + 1]), n = A.length / 4; let close = far[0]; if (n > most) close = Math.min(close, Array.from({ length: n }, (_, i) => away(i)).sort((a, b) => a - b)[most])
      return i => { const x = A[4 * i], z = A[4 * i + 1], d = away(i); return d < far.at(-1) && shown([x, world.tables.height.at(x, z) + tall / 2, z], tall) ? Math.max(far.findIndex(f => d < f), d < close ? 0 : 1) : -1 }
    }
    this.high = (x, z) => world.tables.height.at(x, z); this.choirs = choirs(world); this.alone = {}
    // The flock of the gorge, and the midges over the fen whom it eats. band: a few of the flock, evenly along all of it, and where they are now.
    if (share.flock > 0 && flock) {
      const n = Math.round(4000 * Math.max(.1, Math.min(2, share.flock))), few = 96, { ways, round, starts, lasts } = flock; this.shifts = new Shifts(flock); this.band = Array.from({ length: few }, () => [0, -99, 0, 0])
      add({ name: 'slips', of: 'throat', bodies: slipBodies(), many: n, lane: true, motion: SLIPS, ways, uniforms: { beat_: new T.Vector4(round, starts, 0, 0), shift_: new T.Vector4(), legs_: new T.Vector4(lasts[1], lasts[2] ?? 1, lasts[3] ?? 1, lasts[4] ?? 1), last_: -1e6 } }, (t, now) => {
        const { sky } = this, { evening, night, morning, last } = sky; t.U.shift_.value.set(flock.fen ? evening : 1e9, night, morning, 0); t.U.last_.value = last
        // Those who are near the visitor fly one behind the other, so one stretch of the band gets the fine body.
        let any = false, best = 0, from = 0, run = 0; const close = this.band.map((_, i) => { const { at } = flock.at(lump((i + .5) / few), now.t, sky); this.band[i] = at; any ||= shown(at, 12); return eyeTo(now.eye, at) < 27 + at[3] }); now.heard.slips = heardFrom(now.eye, this.band, { full: 12 }); if (!any) return { on: false }
        if (!close.every(Boolean)) for (let i = 0; i < 2 * few; i++) { run = close[i % few] || close[(i + 1) % few] && run ? run + 1 : 0; if (run > best && run <= few) { best = run; from = i - run + 1 } } else best = few
        const count = Math.min(.4 * n, best / few * n); return { first: Math.floor(((from + best / 2) / few * n - count / 2 + n) % n), count: Math.ceil(count), near: best > 0, skip: evening > now.t && this.band.every(p => eyeTo(now.eye, p) > 105) ? 2 : 1 }          // by day, from far away, every second one is enough
      })
    }
    // Midges, whom it eats. They dance over still water, and wherever something lies that they can eat.
    if (share.midge > 0 && clouds.length) {
      const V = () => Array.from({ length: 8 }, () => new T.Vector4()), C = V(), F = V(), eaten = new Array(8).fill(0), floor = new Array(8).fill(0), n = clouds.length, small = Math.min(3, 8 - n), specks = Math.round(720 * (n + small * SMALL) * Math.max(.2, Math.min(2, share.midge))), feeds = flock?.fen && share.flock > 0 ? flock.ways[3] : null, hung = { at: { x: 0, y: 0, z: 0, turn: 0, up: [0, 1, 0] } }
      clouds.forEach(({ at: [x, z], wide, high }, k) => { C[k].set(x, z, wide, high); if (!feeds) return; let q = 0, least = 1e9; feeds.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[2] - z) + p[1] / 4; if (d < least) { least = d; q = i } }); const a = feeds[Math.max(0, q - 2)], b = feeds[Math.min(feeds.length - 1, q + 2)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; F[k].set((b[0] - a[0]) / l, (b[2] - a[2]) / l, feeds[q][1], 0) })
      // The small clouds stand where there is something to eat, or where somebody eats them: around a medusa of the fen, over whoever lies dead on the moor, and early in the morning over what the sea has brought. The three that are nearest to the visitor count.
      const places = now => {
        const list = [], dead = (x, z, much) => much > .02 && list.push({ x, z, y: Math.max(0, this.high(x, z)), wide: .95 * much, high: 3.1 * much, meal: ['dead', 'midge'], up: 1.3 })
        if (hangs) { hangs(now.t, hung); const { x, y, z } = hung.at; list.push({ x, z, y: Math.max(0, this.high(x, z)), wide: 1.7, high: 4.6, meal: hung.open < .3 ? ['midge', 'medusa'] : null, up: Math.min(3, y - 1) }) }
        for (const v of this.lies ?? []) dead(v.x, v.y, soft(18, 66, v.z) * soft(CLEARS.under, CLEARS.digs, v.z)); if (this.ashore) for (const [x, z] of this.ashore) dead(x, z, .8 * soft(.15, .5, lies(now.hour)) * soft(5, 5.6, now.hour)); const far = q => Math.hypot(q.x - now.eye[0], q.z - now.eye[2]); return list.sort((a, b) => far(a) - far(b)).slice(0, small)
      }
      add({ name: 'midges', of: 'fen', bodies: midgeBodies(), many: specks, luck: evenLuck(specks, 'midges' + seed), motion: DANCE, casts: false, uniforms: { clouds_: C, flows_: F, eaten_: eaten, floor_: floor, much_: new T.Vector3(1, n, small) } }, (t, now) => {
        let on = false; clouds.forEach(({ at: [x, z], high }, k) => { let here = 0; for (const p of this.band ?? []) if (p[1] < 10 && Math.hypot(p[0] - x, p[2] - z) < 4.4) here++; const goal = Math.min(1, here / 2), v = F[k].w; F[k].w = v + (goal - v) * (1 - Math.exp(-(goal > v ? 6 : 1.2) * now.dt)); if (F[k].w > .35) now.meals.push({ from: 'midge', to: 'flock', at: [x, 3.5, z] }); eaten[k] = hold(eaten[k] + now.dt * (.07 * F[k].w - .012)); on ||= eyeTo(now.eye, [x, high / 2, z]) < 130 && shown([x, high / 2, z], 6) })
        const much = t.U.much_.value.x = dances(now.hour), extra = places(now); for (let i = 0; i < small; i++) { const q = extra[i], k = n + i; if (!q) { C[k].set(0, 0, 0, 0); continue } C[k].set(q.x, q.z, q.wide, q.high); floor[k] = q.y; const at = [q.x, q.y + q.up, q.z], far = eyeTo(now.eye, at); if (q.meal?.[1] === 'medusa') eaten[k] = hold(eaten[k] + .012 * now.dt, 0, .5); else eaten[k] = Math.max(0, eaten[k] - .03 * now.dt); if (q.meal && much > .3 && q.wide > .5 && far < 60) now.meals.push({ from: q.meal[0], to: q.meal[1], at }); on ||= far < 110 && shown(at, 4) }
        const [x, z] = clouds.map(c => c.at).sort((a, b) => Math.hypot(a[0] - now.eye[0], a[1] - now.eye[2]) - Math.hypot(b[0] - now.eye[0], b[1] - now.eye[2]))[0]; now.heard.midges = [x, 2.6, z, .9 * much]; return { on }
      })
    }
    // The herd of the moor. The processor moves it, because it looks at whoever comes, and nobody moves it when it is too far away to be seen.
    if (herd > 0 && lives('moor')) {
      const h = this.grass = grassbacks(world, { many: herd, seed }), hunter = share.stalker > 0 ? stalker(world, h, { near, seed }) : null, high = (x, z) => world.tables.height.at(x, z), dead = new Map(), lies = Array.from({ length: CLEARS.places }, () => new T.Vector4(0, 0, -1, 0)); let notes = null, last = null; this.hunter = hunter; this.lies = lies
      // One of them died some nights ago, at their other place. Of him, only the ring of mushrooms is left, and it can be seen by day, too.
      const old = hunter?.plan.chances.at(-1)[1] ?? null
      // Whoever hunts them comes first, because they have to know what they can notice of it. Whoever was caught lies there until others have cleared him away.
      if (hunter) {
        add({ name: 'stalker', of: 'moor', bodies: hunter.bodies, many: 1, motion: STALKER, rows: 3 }, (t, now) => {
          notes = null; dead.clear(); for (const v of lies) v.z = -1; if (old) lies.at(-1).set(...old.at, 700, old.turn); if (eyeTo(now.eye, h.middle(now.t)) > 210) { last = null; return { on: false } } const gap = last === null ? 9 : now.t - last, fresh = gap < 0 || gap > 1; last = now.t
          const { rowA, rowB, rowC, herd: seen } = hunter.tend({ t: now.t, dt: fresh ? 0 : Math.min(gap, .1), fresh, guest: this.visitor, hour: now.hour }), { x, z, does } = hunter.state, at = [x, high(x, z) + .5, z]; notes = seen
          if (awake(now.hour) || now.hour < 9.5) hunter.kills(now.t).slice(0, CLEARS.places - 1).forEach((q, k) => { const c = cleared(q, high); dead.set(q.who, c); lies[k].set(...c.at, q.since, c.turn) }); if (does === 'eats' && eyeTo(now.eye, at) < 80) now.meals.push({ from: 'moorling', to: 'stalker', at })
          t.put([rowA, rowB, rowC], worn(rowA, now.eye, [16, 60, 999], 2.6)); return { near: eyeTo(now.eye, at) < 50 }
        })
        // Beside its bed lies what is left of its meals: so one knows that it eats slips, and calves.
        const rest = leavings(world, hunter.plan.home, { near, seed }), bed = [rest.at[0], high(...rest.at) + .15, rest.at[1]]; add({ ...rest, name: 'leavings', of: 'moor', uniforms: { bed_: new T.Vector3(...rest.at, rest.turn) } }, (t, now) => { const far = eyeTo(now.eye, bed), on = far < 48 && shown(bed, 1.5); if (on && far < 9) for (const from of ['flock', 'coneback']) now.meals.push({ from, to: 'stalker', at: bed }); return { on, form: far < 12 ? 0 : 1, near: far < 16 } })
        for (const who of [sextons({ seed }), ringOf({ seed })]) add({ ...who, name: who.key, of: 'moor', uniforms: { lies_: lies } }, (t, now) => { const small = who.key === 'sextons', busy = small ? v => v.z > CLEARS.comes && v.z < CLEARS.gone + 30 : v => v.z > CLEARS.rises, far = Math.min(1e9, ...lies.filter(v => busy(v) && shown([v.x, high(v.x, v.y), v.y], 4)).map(v => eyeTo(now.eye, [v.x, high(v.x, v.y), v.y]))); if (small) for (const v of lies) if (v.z > CLEARS.there && v.z < CLEARS.under && eyeTo(now.eye, [v.x, high(v.x, v.y), v.y]) < 14) now.meals.push({ from: 'dead', to: 'sexton', at: [v.x, high(v.x, v.y) + .1, v.y] }); return { on: far < (small ? 45 : 90), form: far < 13 ? 0 : 1, near: far < 25, amount: (1 + lies.findLastIndex(busy)) / lies.length } })          // only so many places as are needed
      }
      add({ name: 'grassbacks', of: 'moor', bodies: grassbackBodies(), many: h.herd.length, luck: h.luck, motion: GRASSBACKS, rows: 2 }, (t, now) => { const away = eyeTo(now.eye, h.middle(now.t)); if (away > 210) return { on: false }; const { rowA, rowB } = h.tend({ ...now, hunter: notes, lost: dead }), k = nearest(now.eye, h.herd, m => m.up > .8 && m.neck < .35, 70); if (k) now.meals.push({ from: 'grass', to: 'moorling', at: [k.x, world.tables.height.at(k.x, k.z) + .2, k.z] }); t.put([rowA, rowB], worn(rowA, now.eye, [17, 80, 999], 2.6, 18)); return { near: away < 60 } })
    }
    // The marchers. Those who are near the visitor get legs, and all others are drawn in seven strokes. prey: the way of the long animal that comes up below them.
    if (share.marcher > 0 && lives('sands')) {
      const m = march(world, { many: Math.round(MARCH.many * Math.max(.25, Math.min(2, share.marcher))), near }), body = 26 * 1.12 * 1.35, V = n => Array.from({ length: n }, () => new T.Vector4(-99, -99, 0, 0)), splits = V(2), bites = Array.from({ length: 4 }, () => new T.Vector2(1e9, 0)), gates = V(4)
      add({ name: 'marchers', of: 'sands', bodies: marcherBodies(), many: m.many, motion: MARCHERS, ways: m.ways, lane: true, uniforms: { lane_: new T.Vector4(m.long, m.speed, MARCH.wide, 0), splits_: splits, bites_: bites, many2_: 1 } }, (t, now) => {
        const { near: far, first, count, at } = m.around(now.eye, now.t), out = marching(now.hour); now.heard.marchers = [at[0], world.tables.height.at(...at) + .2, at[1], out]; t.U.many2_.value = out; if (prey) { splitsOf(prey, now.t, body).forEach((v, k) => splits[k].set(...v)); bitesOf(prey, now.t).forEach((v, k) => bites[k].set(...v)) }
        const few = Math.min(count, 170); return far > 190 || !m.marks.some(p => shown(p, 9)) ? { on: false } : { first: (first + ((count - few) >> 1)) % m.many, count: few, near: far < 12, skip: far < 60 ? 1 : 3 }
      })
      if (prey) add({ name: 'spray', of: 'sands', bodies: sprayBodies(), many: 420, luck: evenLuck(420, 'spray' + seed), motion: SPRAY, casts: false, uniforms: { gates_: gates } }, (t, now) => {
        const list = sprayOf(prey, now.t, body), w = [0, 0, 0]; let on = false; for (const [since, m] of bitesOf(prey, now.t)) if (now.t - since < 1.8) { const k = prey.strikes.find(q => Math.abs(q.m - 7.6 - m) < 1); now.meals.push({ from: 'marcher', to: 'coiler', at: [k.at[0] - 7.6 * k.dir[0], world.tables.height.at(...k.at) + 1, k.at[1] - 7.6 * k.dir[1]] }) } gates.forEach((g, k) => { const q = list[k]; g.set(...q ?? [0, 0, -1, 0]); if (q?.[3] && shown([q[0], 2, q[1]], 6) && eyeTo(now.eye, [q[0], 2, q[1]]) < 110) on = true })
        // It is heard before it is seen: a deep rolling, which comes nearer.
        const loud = Math.max(...splitsOf(prey, now.t, body).map(s => Math.max(s[3], .75 * s[2]))); prey.at(prey.gone(now.t), w); now.heard.coiler = [w[0], w[1], w[2], loud]; return { on }
      })
    }
    if (share.all > 0 && lives('fen')) { const f = fleet(world), n = Math.round(FLEET.many * Math.max(.4, share.all)); add({ name: 'sailers', of: 'fen', bodies: sailerBodies(), many: n, luck: evenLuck(n, 'sailers' + seed), motion: SAILERS, ways: f.ways, uniforms: { lane_: new T.Vector4(f.long, f.speed, 0, 0), blows_: new T.Vector2(...windIn(world)) } }, (t, now) => { const at = f.middle(now.t), away = eyeTo(now.eye, at); if (away < 60) now.heard.sailers = [at[0], at[1] + .5, at[2], .7]; return { on: away < 190 && shown(at, 17), form: away < 42 ? 0 : 1, near: away < 50 } }) }
    if (share.moth > 0) { const spots = mothSpots(world, (x, z) => world.tables.height.at(x, z)), n = Math.round(130 * Math.min(2, share.moth)); if (spots.day.length || spots.night.length) add({ name: 'moths', of: 'forest', bodies: mothBodies(), many: n, luck: evenLuck(n, 'moths' + seed), motion: MOTHS, ways: spots.ways, casts: false, uniforms: { lane_: new T.Vector4(spots.day.length, spots.night.length, 0, 0) } }, (t, now) => { const dark = now.hour > 19.4 || now.hour < 5.8; let near = 1e9; for (const p of dark ? spots.night : spots.day) if (shown(p, 5)) near = Math.min(near, eyeTo(now.eye, p)); return { on: near < 70 } })
      // And those who eat them there: some of the flock come to the lamps.
      const lamps = share.flock > 0 && spots.night.length ? lampsFor(world, spots.night, near) : []; if (lamps.length) { const at = Array.from({ length: LAMPS.places }, (_, i) => new T.Vector4(...lamps[i] ?? [0, -99, 0, 0])); add({ name: 'lamp slips', of: 'fen', bodies: slipBodies(), many: LAMPS.many, luck: evenLuck(LAMPS.many, 'lamp slips' + seed), motion: LAMPSLIPS, uniforms: { lamps_: at, much_: 0 } }, (t, now) => { const much = t.U.much_.value = hunting(now.hour), p = lamps.filter(q => shown(q, 6.5)).sort((a, b) => eyeTo(now.eye, a) - eyeTo(now.eye, b))[0], near = lamps.reduce((d, q) => Math.min(d, eyeTo(now.eye, q)), 1e9); if (!(much > .05) || near > 90) return { on: false }; if (near < 16) { const q = lamps.find(l => eyeTo(now.eye, l) === near), loud = .4 * much * (1 - near / 16); if (!((now.heard.slips?.[3] ?? 0) > loud)) now.heard.slips = [q[0], q[1], q[2], loud] } if (p && much > .4 && eyeTo(now.eye, p) < 45) now.meals.push({ from: 'moth', to: 'flock', at: p.slice(0, 3) }); return { on: !!p, form: near < 20 ? 0 : 1, near: near < 25 } }) } }
    // The edge of the sea: waves, tiny ones who hide from them, and gliders who pick those up.
    const beach = beachOf(world); if (beach) {
      const V = () => new T.Vector4(beach.long, 0, 0, 0), marks = beach.table.filter((_, i) => i % 24 === 12), close = eye => marks.reduce((d, p) => Math.min(d, Math.hypot(p[0] - eye[0], p[1] - eye[2])), 1e9), inSight = () => marks.some(p => shown([p[0], 0, p[1]], 8))
      add({ name: 'surf', of: 'landing', bodies: surfBodies(), many: 1, motion: SURF, ways: [beach.table], casts: false, uniforms: { beach_: V() } }, (t, now) => { const far = close(now.eye), p = beach.seen(now.eye[0], now.eye[2]), at = beach.at(p.s, 0); now.heard.surf = [at[0], .2, at[1], .8]; return { on: far < 170 && inSight(), form: far < 48 ? 0 : 1 } })
      if (share.glider > 0) {
        add({ name: 'crumbs', of: 'landing', bodies: crumbBodies(), many: 260, luck: evenLuck(260, 'crumbs' + seed), motion: CRUMBS, ways: [beach.table], casts: false, uniforms: { beach_: V() } }, (t, now) => { const p = beach.seen(now.eye[0], now.eye[2]), on = close(now.eye) < 30 && inSight(); if (on && p.far < 16 && extent(p.s, now.t) < .4) { const [x, z] = beach.at(p.s, .7); now.meals.push({ from: 'wrack', to: 'marcher', at: [x, .1, z] }) } return { on } })          // what they pick up is what the wave has left
        // What the sea has brought in the night, and who eats it in the morning.
        const found = stranded(beach, { seed }), there = Array.from({ length: 4 }, () => new T.Vector4()); found.spots.forEach((q, k) => there[k].set(q.s, q.a, q.size, 0)); this.ashore = found.at; const awake = (now, far) => close(now.eye) < far && found.at.some(([x, z]) => shown([x, .5, z], 3.5))
        add({ name: 'stranded', of: 'landing', bodies: strandedBodies(), many: found.many, luck: found.luck, motion: STRANDED, ways: [beach.table], casts: false, uniforms: { beach_: V(), lies_: 0 } }, (t, now) => { const much = t.U.lies_.value = lies(now.hour); return { on: now.hour > 4.4 && now.hour < 17 && awake(now, 110), form: close(now.eye) < 22 ? 0 : 1, much } })
        add({ name: 'eaters', of: 'landing', bodies: marcherBodies(), many: found.many * found.each, luck: found.eaters, motion: EATERS, ways: [beach.table], casts: false, uniforms: { beach_: V(), lies_: 0, spots_: there } }, (t, now) => { const much = t.U.lies_.value = lies(now.hour); if (much > .02 && now.hour > 5.6) for (const [x, z] of found.at) if (Math.hypot(x - now.eye[0], z - now.eye[2]) < 60) now.meals.push({ from: 'dead', to: 'marcher', at: [x, .6, z] }); return { on: much > .02 && now.hour > 5 && awake(now, 90), form: found.at.some(([x, z]) => Math.hypot(x - now.eye[0], z - now.eye[2]) < 9) ? 0 : 1 } })
        const g = gliders(world, beach, { many: Math.max(3, Math.round(9 * Math.min(2, share.glider))), seed }); let last = null
        add(g, (t, now) => { if (close(now.eye) > 120) { last = null; return { on: false } } const gap = last === null ? 9 : now.t - last, fresh = gap < 0 || gap > 1; last = now.t; const { rowA, rowB, rowC, flown } = g.tend({ t: now.t, dt: fresh ? 0 : Math.min(gap, .1), fresh, guest: this.visitor, food: lies(now.hour) > .2 ? found.spots[Math.floor(now.t / 80) % found.many].s + 2.2 : null }); t.put([rowA, rowB, rowC], worn(rowA, now.eye, [14, 130], 1.6)); { const k = nearest(now.eye, g.who, w => w.neck > .6 && w.y < .1, 70); if (k) now.meals.push({ from: 'marcher', to: 'glider', at: [k.x, .2, k.z] }) } const [x, z] = beach.at(g.state.s, 1); now.heard.gliders = [flown ? g.who[0].x : x, flown ? 3 : .5, flown ? g.who[0].z : z, flown ? 1 : .35, flown ? 1.12 : 1]; return { near: close(now.eye) < 40 } })
      }
    }
    // The garden of the coneback: young trees along her way.
    if (garden) add(garden, (t, now) => { const [x, z] = garden.middle, far = Math.hypot(now.eye[0] - x, now.eye[2] - z); if (far > garden.reach + 75) return { on: false }; const { rowA, rowB } = garden.tend(now); t.put([rowA, rowB], worn(rowA, now.eye, [15, 90], 2.6)); return { near: far < garden.reach + 26 } })
    // The people of the turning village, and their fire (folk.js).
    if (people) {
      const [mx, mz] = people.middle, away = now => Math.hypot(now.eye[0] - mx, now.eye[2] - mz), at = new T.Vector3(people.fire[0], people.fire[1], .3); let last = null
      add(people, (t, now) => { const far = away(now); if (far > 125) { last = null; return { on: false } } const gap = last === null ? 9 : now.t - last, fresh = gap < 0 || gap > 1, r = people.tend({ t: now.t, dt: fresh ? 0 : Math.min(gap, .1), fresh, hour: now.hour, guest: this.visitor, lights: now.lights }); last = now.t; at.z = r.heat; if (r.song > .02) now.heard.folk = [at.x, this.high(at.x, at.y) + .9, at.y, .9 * r.song]; const wears = worn(r.rowA, now.eye, [9, 26, 125], 1.4); t.put([r.rowA, r.rowB, r.rowC, r.rowD], i => r.rowD[4 * i] > 0 ? wears(i) : -1); return { near: far < 40 } })
      add({ name: 'hearth', of: people.of, bodies: hearthBodies(), many: 1, luck: new Float32Array(4), motion: HEARTH, uniforms: { fire_: at } }, (t, now) => { const far = away(now); return { on: far < 125 && shown([at.x, 1.5, at.y], 1.5), form: far < 24 ? 0 : 1, near: far < 24 } })
    }
    // Pale moths go from cup to cup, where the visitor is, whatever region that may be.
    if (share.moth > 0 && meadow) { const v = visits(meadow); add({ name: 'cupmoths', of: 'terraces', bodies: visitorBodies(), many: v.many, motion: VISITS, casts: false, rows: 2 }, (t, now) => { const { rowA, rowB, any } = v.tend(now); if (!any) return { on: false }; { let best = -1, least = 30; for (let i = 0; i < v.many; i++) if (rowB[4 * i + 1] > .15 && rowB[4 * i] < .1) { const d = eyeTo(now.eye, [rowA[4 * i], rowA[4 * i + 3], rowA[4 * i + 1]]); if (d < least) { least = d; best = i } } if (best >= 0) now.meals.push({ from: 'nectar', to: 'moth', at: [rowA[4 * best], rowA[4 * best + 3], rowA[4 * best + 1]] }) } const here = Math.max(0, region(world.region(now.eye[0], now.eye[2]))); t.region = here; t.U.region_of.value = here; t.put([rowA, rowB], i => rowB[4 * i + 1] > .004 && shown([rowA[4 * i], rowA[4 * i + 3], rowA[4 * i + 1]], .6) ? 0 : -1); return {} }) }
    // Those whom one meets only once. They see the visitor, and he is the only one for whom they do anything.
    for (const e of meets) {
      this.alone[e.key] = e; if (e.key === 'lanterns') this.row = e          // they are heard, too (voices)
      add({ name: e.key, of: e.of, bodies: e.bodies, many: e.many, luck: e.luck, motion: e.motion, rows: e.rows ?? 2 }, (t, now) => {
        const far = Math.hypot(now.eye[0] - e.at[0], now.eye[2] - e.at[1]); if (far > e.reach) { e.last = null; return { on: false } } const gap = e.last === null || e.last === undefined ? 9 : now.t - e.last, fresh = gap < 0 || gap > 1; e.last = now.t
        const { rowA, rowB, rowC, rowD, eats } = e.tend({ t: now.t, dt: fresh ? 0 : Math.min(gap, .1), fresh, guest: this.visitor, lights: now.lights, hour: now.hour, gone: now.gone }); t.put([rowA, rowB, rowC, rowD], worn(rowA, now.eye, e.fine ?? [18, 999], e.tall ?? 2)); if (eats && eyeTo(now.eye, e.toads.at) < 40) now.meals.push({ from: 'mushroom', to: 'lantern', at: e.toads.at }); return { near: far < 45 }
      })
      if (e.toads) add({ name: 'toadstools', of: e.of, bodies: e.bodies, many: e.toads.many, luck: e.toads.luck, motion: e.motion, rows: 2 }, (t, now) => { const far = eyeTo(now.eye, e.toads.at); if (e.last === null || e.last === undefined || far > 42 || !shown(e.toads.at, 1.2)) return { on: false }; t.put([e.toads.rowA, e.toads.rowB], () => far < 9 ? 0 : 1); return { near: far < 20 } })
      if (e.sketch) add({ name: e.key + ' line', of: e.of, bodies: lineBody(), many: SCRIBE.many, luck: evenLuck(SCRIBE.many, 'line'), motion: LINE, casts: false, uniforms: { sketch_: new T.Vector4(), ring_: new T.Vector4(), fades_: new T.Vector2() } }, t => { if (e.last === null || e.last === undefined || !shown([e.sketch.at[0], 5, e.sketch.at[1]], 8)) return { on: false }; const { at, drawn, fades, ring } = e.sketch; t.U.sketch_.value.set(...at, drawn, 0); t.U.ring_.value.set(...ring); t.U.fades_.value.set(fades, 0); return {} })
    }
  }
  // now: the time, how long ago the breath began, the hour, the eye, where the visitor stands (guest), a list for lights that somebody carries (lights), who is heard and where (heard), and who eats whom at this moment, near the visitor (meals).
  tend(now) {
    const { stage } = this, { from, look } = gaze(stage), m = stage.camera.matrixWorld.elements, dt = this.last === undefined ? 0 : Math.min(.1, Math.max(0, now.t - this.last)); this.last = now.t; now.dt = dt; this.grass?.evening.step(now.t, now.hour); if (this.pasture && this.grass) this.pasture.ago.value = now.t - this.grass.evening.of(now.t); this.sky = this.shifts?.step(now.t, now.hour, now.gone)
    this.visitor.step({ eye: from, look: look ?? [from[0] - m[8], from[1] - m[9], from[2] - m[10]], lens: stage.settings.lens, aspect: stage.camera.aspect, at: now.guest }, dt); for (const { t, tend } of this.list) t.tend({ gone: now.gone, hour: now.hour, guest: now.guest, ...tend(t, now) }); this.voices(now)
  }
  // Who is heard, and from where? The herd tears off grass, says something deep now and then, and drums when it runs. One of them wears a bell. The row of the small ones with their lamps sounds of glass, and becomes silent when they hide. The choirs of the evening have nobody whom one could see (choirs.js).
  voices(now) {
    const { heard, eye, dt } = now, h = this.grass; Object.assign(heard, this.choirs.tend(now, this.visitor, dt, this.hunter && this.hunter.state.does !== 'sleeps' && awake(now.hour) ? [this.hunter.state] : [])); const row = this.row?.who.filter(w => w.on && w.hidden < .4), glass = row?.length && Math.hypot(row[0].x - eye[0], row[0].z - eye[2]) < 60 && heardFrom(eye, row.map(w => [w.x, this.high(w.x, w.z) + .7, w.z]), { close: 4, full: 3 }); if (glass) heard.lanterns = [glass[0], glass[1], glass[2], .7 * glass[3] * row.length / this.row.who.length]
    // Those who are alone. The echo is heard before one sees it. The strangers are only heard while they move, and they only move while nobody looks.
    const { echo, scribe, strangers } = this.alone; if (echo?.state.on && echo.state.step > .1) heard.echo = [echo.state.x, this.high(echo.state.x, echo.state.z) + .1, echo.state.z, .8 * echo.state.step, hold(.62 + .3 * Math.abs(echo.state.v), .7, 1.6)]
    if (scribe && scribe.state.step > .1 && scribe.state.hidden < .3 && Math.hypot(scribe.state.x - eye[0], scribe.state.z - eye[2]) < 30) heard.scribe = [scribe.state.x, this.high(scribe.state.x, scribe.state.z), scribe.state.z, .8 * scribe.state.step]
    if (strangers && Math.hypot(strangers.at[0] - eye[0], strangers.at[1] - eye[2]) < 50) { const came = strangers.who.filter(w => { const d = Math.hypot(w.x - (w.heardAt?.[0] ?? w.x), w.z - (w.heardAt?.[1] ?? w.z)); w.heardAt = [w.x, w.z]; return d > .3 * dt && d < 1 }), at = came.length ? heardFrom(eye, came.map(w => [w.x, this.high(w.x, w.z) + .2, w.z]), { close: 3, full: 2 }) : null; this.drags = (this.drags ?? 0) + ((at ? at[3] : 0) - (this.drags ?? 0)) * Math.min(1, 7 * dt); if (at) this.dragsAt = at; if (this.drags > .02 && this.dragsAt) heard.strangers = [this.dragsAt[0], this.dragsAt[1], this.dragsAt[2], this.drags] } else this.drags = 0
    if (!h || !h.herd.length) return; const [mx, , mz] = h.middle(now.t); if (Math.hypot(mx - eye[0], mz - eye[2]) > 120 || !(Math.hypot(h.herd[0].x - mx, h.herd[0].z - mz) < 60)) return          // far away, or nobody has asked yet where they are
    const y = m => this.high(m.x, m.z) + .8 * m.size, all = h.herd.filter(m => m.x < 1e5), share = f => all.reduce((n, m) => n + f(m), 0) / Math.max(1, all.length), eats = all.filter(m => m.up > .7 && m.neck < .4), near = (list, how) => heardFrom(eye, list.map(m => [m.x, y(m), m.z]), how)
    const runs = share(m => m.step * m.fear), grass = near(eats, { close: 5, full: 3 }), low = near(all, { close: 14, full: 5 }); if (grass) heard.grazing = [grass[0], grass[1], grass[2], .8 * grass[3] * (1 - runs)]; if (low) { heard.lowing = [low[0], low[1], low[2], .55 * low[3] * (.35 + .65 * share(m => m.up))]; if (runs > .02) heard.hooves = [low[0], low[1] - .6, low[2], Math.min(.75, 1.2 * runs)] }
    const b = h.herd[h.bell]; if (b && b.x < 1e5) heard.bell = [b.x, y(b), b.z, .10 + .55 * Math.max(b.step, 1 - b.up > .5 ? 0 : .5 * Math.max(0, 1 - b.neck))]
  }
  get cost() { return this.list.reduce((q, { t }) => { const { triangles, orders } = t.cost; return { triangles: q.triangles + triangles, orders: q.orders + orders } }, { triangles: 0, orders: 0 }) }
  dispose() { for (const { t } of this.list) t.dispose() }
}
// #endregion
