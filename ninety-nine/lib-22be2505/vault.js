// The hall. It is 800 meters wide, 940 long and 340 high, and one never gets out of it. It takes the place of the sky.
// All of it is boxes: the relief of the walls, pillars, towers that hang from the ceiling, bridges, ducts, and the rail with the great lamp. The card draws them with one order, the nearest first, so every pixel is worked out once, and only where nothing stands in front of it.
// What the face of a box looks like, storeys, pipes, slats or a number as high as a house, is written in WALLS, for every pixel. Real pillars and blocks of the land have the same marks ('wall', gloom.js), so the land goes on in the hall.
import { random } from './core.js'
import * as T from '../vendor/three.module.min.js'

const uni = value => ({ value }), hold = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
// What a box is. The card reads these numbers.
export const KIND = { room: 0, slab: 1, pillar: 2, tower: 3, bridge: 4, duct: 5, open: 6, mason: 7, carriage: 8, face: 9 }
const STYLE = { mixed: -1, storeys: 0, blank: 1, opening: 2, pipes: 3, slats: 4, lattice: 5 }
// The levels of the hall. On these heights, decks run along all walls and around all pillars, and bridges lie on them.
export const LEVELS = [34, 95, 156, 217, 278], DEEPER = 95          // DEEPER: so many meters behind an open place in the wall one sees another wall

// #region hallfor
// The hall for one number. Everything lies along the same two directions, and on multiples of half a meter.
// wide, deep, high: half of its width, half of its length, and its height. free: within so many meters around the middle there are no pillars, because there lies the land.
export function hallFor({ seed = 1, wide = 400, deep = 470, high = 340, free = 262 } = {}) {
  const rng = random('hall ' + seed), rows = [], pillars = [], pick = list => list[Math.floor(rng() * list.length)], half = v => Math.round(v * 2) / 2
  const put = (kind, [x, y, z], [a, b, c], { tone = 1, style = 'mixed', id = 31 + rows.length % 61, digits = 0 } = {}) => { rows.push({ kind, at: [x, y, z].map(half), half: [a, b, c].map(v => Math.max(.25, half(v))), tone, style: STYLE[style], id, digits }); return rows.at(-1) }
  put(KIND.room, [0, high / 2 - 20, 0], [wide + DEEPER, high / 2 + 20, deep + DEEPER], { id: 11 })

  // The four walls. Each is divided again and again, into large calm fields and small dense ones. A field comes forward by some meters, or it is open, and one looks into the next hall.
  const wall = side => {
    const along = side < 2 ? deep : wide, out = side < 2 ? wide : deep, sign = side % 2 ? 1 : -1, fields = [], gate = side > 1
    const at = (u, v, d) => side < 2 ? [sign * (out + d), v, u] : [u, v, sign * (out + d)], size = (u, v, d) => side < 2 ? [d, v, u] : [u, v, d]
    const cut = (u0, u1, v0, v1, n) => {
      const w = u1 - u0, h = v1 - v0, small = w < 60 && h < 66
      if (small || n > 1 && w < 150 && h < 130 && rng() < .20 || n > 7) { fields.push([u0, u1, v0, v1]); return }
      if (w > h * 1.15 || h < 66) { const m = u0 + 13 * Math.round((w * rng(.30, .70)) / 13); if (m - u0 < 25 || u1 - m < 25) { fields.push([u0, u1, v0, v1]); return } cut(u0, m, v0, v1, n + 1); cut(m, u1, v0, v1, n + 1) }
      else { const inner = LEVELS.filter(y => y > v0 + 20 && y < v1 - 20), m = inner.length ? pick(inner) : null; if (m === null) { fields.push([u0, u1, v0, v1]); return } cut(u0, u1, v0, m, n + 1); cut(u0, u1, m, v1, n + 1) }
    }
    // The gate in the north and in the south wall, out of which the great lamp comes, and into which it goes.
    if (gate) { cut(-along, -25, -20, high, 0); cut(79, along, -20, high, 0); cut(-25, 79, -20, LEVELS[4], 1) } else cut(-along, along, -20, high, 0)
    let last = 0; for (const [u0, u1, v0, v1] of fields) {
      const w = u1 - u0, h = v1 - v0, u = (u0 + u1) / 2, v = (v0 + v1) / 2, open = w > 38 && h > 40 && rng() < .17; let deepness = pick([0, 6, 6, 14, 14, 24, 38, 56].filter(d => d !== last)); if (w * h > 14000) deepness = Math.min(deepness, 14); last = deepness
      if (open) {          // floors and columns, and behind them the light mist of the other hall
        for (let y = v0 + 14; y < v1 - 6; y += pick([14, 20, 28])) put(KIND.duct, at(u, y, 18), size(w / 2, rng(.7, 1.6), 16), { tone: .8 }); for (let k = 0, n = 2 + Math.floor(rng() * 3); k < n; k++) put(KIND.duct, at(u0 + w * (k + .5) / n, v, rng(4, 20)), size(rng(1.2, 2.6), h / 2, 1.5), { tone: .8 }); continue
      }
      const style = rng() < .74 ? pick(['storeys', 'storeys', 'storeys', 'blank', 'blank', 'pipes', 'slats', 'opening']) : 'mixed', big = w * h > 5200 && style === 'blank'
      put(KIND.slab, at(u, v, (DEEPER - deepness) / 2), size(w / 2, h / 2, (DEEPER + deepness) / 2), { style, tone: rng() < .22 ? rng(1.2, 1.7) : rng(.45, 1), digits: big || style === 'blank' && rng() < .4 ? 1 : 0 })
      // What has been hung onto it later: shafts, boxes on brackets, and thin pipes.
      for (let n = Math.floor(rng() * 2.6); n > 0; n--) {
        const what = rng(), f = -deepness; if (what < .45) { const a = rng(1.2, 3.2); put(KIND.duct, at(u0 + rng(.1, .9) * w, v, f - a), size(a, h / 2 - rng(0, 6), a), { tone: .7 }) }
        else if (what < .8) { const a = rng(5, 12), b = rng(4, 9), c = rng(3, 8); put(KIND.slab, at(u0 + a + rng() * Math.max(1, w - 2 * a), v0 + b + rng() * Math.max(1, h - 2 * b), f - c), size(a, b, c), { style: pick(['storeys', 'slats', 'mixed']), tone: rng(.5, .9) }) }
        else { const y = v0 + rng(.2, .9) * h; put(KIND.duct, at(u, y, f - 1.4), size(w / 2 + rng(0, 20), .8, 1.2), { tone: .6 }) }
      }
    }
  }
  for (let side = 0; side < 4; side++) wall(side)

  // Pillars around the land. Some of them have grown: a second shaft at their side, and collars where a deck goes around.
  const turn = rng(6.28), many = 10; for (let i = 0; i < many; i++) {
    const a = (i + rng(-.3, .3)) / many * Math.PI * 2 + turn, r = rng(free, free + 110), x = hold(r * Math.sin(a), -wide + 70, wide - 70), z = hold(r * Math.cos(a), -deep + 80, deep - 80), p = rng(8, 19), q = p * rng(.7, 1.35), y = high / 2 - 20, style = pick(['storeys', 'mixed', 'pipes', 'blank'])
    pillars.push([half(x), half(z), half(p), half(q)]); put(KIND.pillar, [x, y, z], [p, high / 2 + 20, q], { style, tone: .85, digits: 2 })
    if (rng() < .6) { const w = rng(3, 7), s = pick([-1, 1]), top = rng(.45, 1) * high; put(KIND.pillar, [x + s * (p + w), top / 2 - 20, z + rng(-.5, .5) * q], [w, top / 2 + 20, w * rng(.8, 1.6)], { style: 'pipes', tone: .7 }) }
    for (const l of LEVELS) if (rng() < .55) put(KIND.duct, [x, l, z], [p + rng(3, 7), 1.6, q + rng(3, 7)], { tone: .75 })
    if (rng() < .7) { const s = pick([-1, 1]); put(KIND.slab, [x + s * (p + 3), pick(LEVELS) + rng(9, 30), z], [4, rng(4, 9), q * rng(.4, .9)], { style: 'storeys', tone: .8 }) }
  }

  // Whatever hangs from the ceiling. The farther down, the thinner. At the lower end of each there is a light.
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996 + turn * 2, r = i < 6 ? rng(112, 205) : rng(205, 375), x = hold(r * Math.sin(a), -wide + 60, wide - 60), z = hold(r * Math.cos(a) * 1.15, -deep + 60, deep - 60); let w = rng(11, 26), d = w * rng(.6, 1.5), y = high; if (Math.abs(x - 27) < w + 22) continue          // the great lamp has to pass
    const long = rng(60, i < 6 ? 175 : 215), n = 2 + Math.floor(rng() * 3), s = pick(['storeys', 'slats', 'mixed', 'pipes']); let gone = 0
    for (let k = 0; k < n; k++) { const h = long * (k === n - 1 ? 1 - gone : rng(.3, .55) * (1 - gone)); put(KIND.tower, [x + (k ? rng(-2, 2) : 0), y - h / 2, z + (k ? rng(-2, 2) : 0)], [w, h / 2, d], { style: k % 2 ? 'mixed' : s, tone: .55 }); y -= h; gone += h / long; w *= rng(.5, .85); d *= rng(.5, .85) }
    put(KIND.open, [x, y - 9, z], [Math.max(1.5, w * .5), 9, Math.max(1.5, d * .5)], { tone: .5, digits: 3 })
  }

  // Bridges from wall to wall, and what carries them.
  for (let i = 0; i < 11; i++) {
    const across = i % 2, l = LEVELS[1 + i % 4], reach = across ? deep : wide, side = across ? wide : deep, off = i < 3 ? rng(64, 120) * (i % 2 ? 1 : -1) * (i > 1 ? -1 : 1) : pick([-1, 1]) * rng(l < 100 ? 245 : 130, side - 60), y = i < 3 ? LEVELS[4] - (i ? 61 : 0) : l, thin = rng(3, 7), tall = rng(2.5, 4.5), low = rng(4, 8)
    const at = (v, d) => across ? [d, v, 0] : [0, v, d], size = (v, d) => across ? [d, v, reach] : [reach, v, d]
    put(KIND.bridge, at(y, off), size(tall, thin), { style: pick(['storeys', 'slats', 'pipes']), tone: .5 }); put(KIND.open, at(y - tall - low, off), size(low, thin * .8), { tone: .5 })
  }

  // Under the ceiling: ducts as wide as a street, and the two rails.
  for (let i = 0; i < 9; i++) { const across = i % 2, a = rng(2.5, 7), y = high - rng(6, 26); put(KIND.duct, across ? [pick([-1, 1]) * rng(60, wide - 30), y, 0] : [0, y, rng(-deep + 30, deep - 30)], across ? [a, a, deep + 40] : [wide + 40, a, a], { tone: .6 }) }
  for (const s of [-9, 9]) put(KIND.duct, [27 + s, high - 12, 0], [1, 1.5, deep + DEEPER - 1], { tone: .5 })
  for (let z = -deep; z <= deep; z += 47) put(KIND.duct, [27, high - 7, z], [15, 1.2, 1.2], { tone: .5 })
  // The great lamp itself. It goes along with the light.
  put(KIND.carriage, [0, 7, 0], [13.5, 4.5, 20], { tone: .5 }); put(KIND.carriage, [0, 12.5, -12], [10, 2, 2], { tone: .5 }); put(KIND.carriage, [0, 12.5, 12], [10, 2, 2], { tone: .5 }); put(KIND.face, [0, 2.2, 0], [11, .5, 17], {})
  // Cables. They are the only things here that hang as they like: from a tower to a pillar, from a pillar to a wall, some of them in bundles of three.
  const cables = [], ends = [...rows.filter(r => r.kind === KIND.tower).map(r => [r.at[0], r.at[1] - r.half[1] + 3, r.at[2]]), ...pillars.flatMap(([x, z]) => [[x, pick(LEVELS), z], [x, pick(LEVELS) + 12, z]])]
  for (let i = 0; i < 24 && ends.length > 3; i++) {
    const a = pick(ends), side = pick([-1, 1]), b = rng() < .55 ? pick(ends) : rng() < .5 ? [side * wide, pick(LEVELS) + rng(-10, 30), a[2] + rng(-120, 120)] : [a[0] + rng(-120, 120), pick(LEVELS) + rng(-10, 30), side * deep], long = Math.hypot(b[0] - a[0], b[2] - a[2]); if (long < 60 || long > 460 || Math.abs(a[0]) + Math.abs(b[0]) < 60) { continue }
    const sag = long * rng(.10, .24), many = rng() < .35 ? 3 : 1; for (let k = 0; k < many; k++) cables.push([a[0], a[1], a[2], b[0], b[1], b[2] + 3.5 * k, Math.min(sag * (1 + .13 * k), Math.min(a[1], b[1]) - 26), rng(.35, 1.1)])
  }
  return { rows, pillars, cables: cables.filter(c => c[6] > 2), seed, hall: new T.Vector4(wide, deep, high, seed) }
}
// #endregion

// #region mason
// Something is building there. It is as large as a cathedral, dark, and has three lights. In half an hour it climbs once around a field of the wall. A leg is lifted, goes on, and stands. Nobody hears it.
// Gives the boxes of its body and its six legs at a moment: { at, half, turn }, where turn is a quaternion.
const LEGS = 6, MASON = 4 + 2 * LEGS
export function masonAt(t, { side = 1, wide = 400, seed = 1 } = {}, out = []) {
  const u = 150 * Math.sin(t / 290 + seed) + 40 * Math.sin(t / 97), v = 150 + 78 * Math.cos(t / 230 + seed * 2), x = side * (wide - 78), lean = .12 * Math.sin(t / 60)
  const roll = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], put = (k, at, half, a = 0) => { out[k] = { at, half, turn: roll(a) } }
  put(0, [x, v, u], [9, 15, 9], lean); put(1, [x - side * 2, v + 17, u + 17 * Math.sin(-lean)], [6, 5, 6], lean); put(2, [x + side * 8, v - 6, u], [6, 9, 5], lean); put(3, [x - side * 8, v + 4, u], [2, 9, 3], lean)
  for (let i = 0; i < LEGS; i++) {
    const s = i % 2 ? 1 : -1, row = Math.floor(i / 2) - 1, beat = t / 11 + i * .37, k = Math.floor(beat), f = Math.min(1, (beat - k) * 3.5), go = f * f * (3 - 2 * f), step = n => [u + s * (31 + 5 * Math.sin(n * 1.7 + i)), v + row * 24 + 9 * Math.sin(n * 2.3 + i * 2) - 4], [a, b] = [step(k), step(k + 1)], fu = a[0] + (b[0] - a[0]) * go, fv = a[1] + (b[1] - a[1]) * go
    const hu = u + s * 7, hv = v + row * 9, ku = (hu + fu) / 2 + s * 5, kv = Math.max(hv, fv) + 13 - 3 * row, bone = (q, [p0, r0], [p1, r1], w, z) => { const du = p1 - p0, dv = r1 - r0, l = Math.hypot(du, dv); put(q, [z, (r0 + r1) / 2, (p0 + p1) / 2], [w, l / 2, w], Math.atan2(du, dv)) }
    bone(4 + 2 * i, [hu, hv], [ku, kv], 1.7, x - side * 3); bone(5 + 2 * i, [ku, kv], [fu, fv], 1.1, x + side * (1 + 6 * (1 - Math.sin(Math.PI * go))))
  }
  return out
}
// #endregion

// ---------------------------------------------------------------- the program

// #region walls
// A wall that somebody has built, and nobody has ever stopped: blocks of storeys, windows, pipes, slats, openings that lead into the depth, and decks with a railing.
// q: meters along the wall and meters up. d: the way that one looks, along the wall, up, and into it. px: how many meters one pixel shows, along the wall and up. style: -1 for a mixture, or what most of it is.
// Gives x: how light the stone is, y: how much of a line is there, z: a light that somebody has left on, w: whose it is, 0 the building's own, 1 somebody's.
export const WALLS = `
float line_(float d,float w,float px){return (1.-smoothstep(w-.6*px,w+.8*px,d))*clamp(w/px*1.6,.0,1.);}
float step_(float d,float px){return smoothstep(-.6*px,.6*px,d);}
float seenAt(float size,float px){return smoothstep(1.6,4.,size/px);}
// Digits as somebody has sprayed them through a sheet of tin: thick strokes, and where the tin held together there are bridges. ring_ and slab_ say how far it is to the middle of a stroke.
float ring_(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return abs(min(max(q.x,q.y),0.)+length(max(q,0.))-r);}
float slab_(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float l=length(d);d/=l;vec2 q=p-(a+b)*.5;return max(abs(dot(q,d))-l*.5,abs(dot(q,vec2(-d.y,d.x))));}
float digit_(vec2 p,int n){
  if(abs(p.x)>.31||abs(p.y)>.5)return 9.;float d=9.;bool cut_=abs(p.x)<.024;if(n==9){p=-p;n=6;}
  if(n==0)d=ring_(p,vec2(.20,.415),.20);
  else if(n==1){d=min(slab_(p,vec2(.05,-.5),vec2(.05,.5)),slab_(p,vec2(-.16,.29),vec2(.05,.46)));cut_=false;}
  else if(n==2){d=ring_(p-vec2(0.,.215),vec2(.20,.20),.19);if(p.y<.215&&p.x<.03)d=9.;d=min(d,min(slab_(p,vec2(.195,.13),vec2(-.18,-.42)),slab_(p,vec2(-.285,-.415),vec2(.285,-.415))));cut_=cut_&&p.y>.2;}
  else if(n==3){d=min(ring_(p-vec2(0.,.205),vec2(.185,.21),.17),ring_(p+vec2(0.,.205),vec2(.20,.21),.18));if(p.x<-.04&&abs(p.y)<.27)d=9.;}
  else if(n==4){d=min(slab_(p,vec2(.09,-.5),vec2(.09,.5)),min(slab_(p,vec2(-.27,-.14),vec2(.29,-.14)),slab_(p,vec2(.05,.47),vec2(-.21,-.12))));cut_=abs(p.x+.03)<.022&&p.y<-.02;}
  else if(n==5){d=ring_(p+vec2(0.,.155),vec2(.20,.26),.19);if(p.x<-.04&&p.y>-.30)d=9.;d=min(d,min(slab_(p,vec2(-.27,.415),vec2(.26,.415)),slab_(p,vec2(-.19,.46),vec2(-.19,.02))));cut_=cut_&&p.y<.3;}
  else if(n==6){d=ring_(p,vec2(.20,.415),.20);if(p.x>0.&&p.y<.27||p.y<-.1)d=9.;d=min(d,ring_(p+vec2(0.,.155),vec2(.20,.26),.19));}
  else if(n==7){d=min(slab_(p,vec2(-.27,.415),vec2(.27,.415)),slab_(p,vec2(.19,.40),vec2(-.07,-.5)));cut_=abs(p.y-.305)<.022;}
  else d=min(ring_(p-vec2(0.,.215),vec2(.185,.20),.17),ring_(p+vec2(0.,.205),vec2(.20,.21),.18));
  return cut_?9.:d;
}
// p: from the middle of the number, in heights of a digit. n: the number, e: how much of such a height one pixel shows. Gives how much of the pixel is painted.
float number_(vec2 p,float n,float e){
  float many=n<10.?1.:n<100.?2.:n<1000.?3.:n<10000.?4.:n<100000.?5.:n<1e6?6.:7.;const float W=.69;float x=p.x/W+many*.5,i=floor(x);if(i<0.||i>=many||abs(p.y)>.5)return 0.;
  return 1.-smoothstep(.088-.7*e,.088+.7*e,digit_(vec2((x-i-.5)*W,p.y),int(mod(floor(n/pow(10.,many-1.-i)+.001),10.))));
}
vec4 wall(vec2 q,vec3 d,float id,vec2 px,float style){
  float p=max(px.x,px.y),c4=floor(q.x/52.),w=52.,x0=c4*52.;
  if(hash(vec2(c4,id))<.80){float c2=floor(q.x/26.);w=26.;x0=c2*26.;if(hash(vec2(c2,id+3.))<.55){w=13.;x0=floor(q.x/13.)*13.;}}
  float k=x0*.1371+id*3.17,H=13.6+floor(hash(vec2(k,1.))*4.)*10.2,y=q.y+hash(vec2(k,2.))*H,r=floor(y/H);vec2 f=vec2(q.x-x0,y-r*H),s=vec2(w,H);
  float h=hash(vec2(k+7.3,r)),g=hash(vec2(k+19.7,r+5.)),tone=.24+.40*g*g,ink_=0.,lamp=0.,whose=0.;vec2 into=d.xy/max(d.z,.12)*deeply;
  if(style>-.5&&fract(h*37.)<.84)h=style<.5?.2:style<1.5?.45:style<2.5?.6:style<3.5?.73:style<4.5?.85:.95;
  vec2 e=min(f,s-f);ink_=max(ink_,line_(min(e.x,e.y),.10,p));
  float folk=smoothstep(.52,.80,noise(vec2(q.x*.017+id*5.3,q.y*.021+id)));                                                         // somebody lives in some quarters of it, and in others nobody
  if(h<.38){                                                // storeys: a row of windows above the other
    vec2 bay=vec2(g<.5?1.9:2.8,3.2),cell=floor(f/bay),u=(fract(f/bay)-.5)*bay,half_=vec2(bay.x*(.26+.14*fract(g*7.)),.95),v=abs(u)-half_;float in_=step(max(v.x,v.y),0.),see=seenAt(bay.x,p),luck_=hash(cell+vec2(k*7.,r*13.));
    vec2 back=abs(u+into*.42)-half_;float pane=in_*step(max(back.x,back.y),0.);                      // the pane lies deeper than the wall
    float blind=step(.72,luck_)*step(u.y,half_.y*(2.*fract(luck_*31.)-1.));
    tone=mix(tone*.80,mix(tone,mix(tone*.5,mix(.02,tone*.8,blind),pane),in_),see);ink_=max(ink_,see*.85*line_(abs(max(v.x,v.y)),.05,p));ink_=max(ink_,.55*seenAt(3.2,p)*line_(abs(u.y+1.42),.05,px.y));
    float on=step(luck_,.006+.055*folk*folk);if(on>.5&&in_>.5){lamp=(.55+.45*fract(luck_*977.))*mix(1.,pane*(1.-.75*blind),see);whose=step(.62-.35*folk,fract(luck_*4177.));}
    if(on>.5&&see<1.){vec2 a=abs(u)/max(bay*.34,p*.62);lamp=max(lamp,(1.-see)*step(max(a.x,a.y),1.)*(.45+.55*fract(luck_*977.)));whose=step(.62-.35*folk,fract(luck_*4177.));}
  }else if(h<.53){                                          // blank: large plates, and what has run down from every seam
    vec2 b=vec2(6.5,4.6),u=abs(fract(f/b+vec2(.5*mod(floor(f.y/b.y),2.),0.))-.5)*b;float seam=line_(min(b.x*.5-u.x,b.y*.5-u.y),.045,p)*seenAt(4.6,p);tone*=1.12;ink_=max(ink_*.7,.55*seam);
    float run=smoothstep(.52,.80,noise(vec2(q.x*1.9+id,q.y*.06)))*seenAt(.5,px.x);tone*=1.-.45*run;tone=mix(tone,tone*.55,step(.86,noise(q*vec2(.31,.13)+id)));
  }else if(h<.67){                                          // an opening: one looks into another hall, with floors and beams
    vec2 m=vec2(1.7,1.9),o=abs(f-s*.5)-(s*.5-m);float in_=step(max(o.x,o.y),0.),D=9.;ink_=max(ink_,line_(abs(max(o.x,o.y)),.12,p));
    if(in_>.5){vec2 t=(s*.5-m-(f-s*.5)*sign(into+1e-5))/max(abs(into),vec2(1e-4));float far_=min(D,min(t.x,t.y));vec2 a=f+into*far_;                                  // where the way ends: at the back, or at a side
      tone=far_<D-.01?.10+.10*step(t.x,t.y):.05;float z=far_<D-.01?far_:0.;if(far_<D-.01)ink_=max(ink_,.55*line_(abs(fract(z/3.)-.5)*3.,.05,p*2.));
      float floor_=abs(fract(a.y/3.4)-.5)*3.4;ink_=max(ink_,.6*seenAt(3.4,p)*line_(floor_,.09,p));tone=mix(tone,.20,seenAt(3.4,p)*step(floor_,.16));ink_=max(ink_,.45*seenAt(5.,p)*line_(abs(fract(a.x/5.2)-.5)*5.2,.14,p));
      vec2 c=floor(a/vec2(5.2,3.4));float l=hash(c+vec2(k*3.,r));if(l<.012+.06*folk){lamp=.75*exp(-.9*length((fract(a/vec2(5.2,3.4))-.5)*vec2(5.2,3.4)-vec2(0.,1.2)));whose=step(l,.012+.03*folk);}}
    else tone*=1.15;
  }else if(h<.80){                                          // pipes, side by side
    float b=1.5+2.*fract(g*13.),u=fract(f.x/b)-.5,j=floor(f.x/b),round_=sqrt(max(0.,1.-4.*u*u)),see=seenAt(b,px.x);tone=mix(tone*.7,tone*(.25+.95*round_),see);ink_=max(ink_,.9*see*line_((.5-abs(u))*b,.07,px.x));
    float ring=abs(fract(f.y/6.8+hash(vec2(j,k)))-.5)*6.8;ink_=max(ink_,.7*see*seenAt(3.,p)*line_(abs(ring-.28),.05,px.y));tone*=1.-.35*see*step(ring,.28);
  }else if(h<.90){                                          // slats
    float b=1.15,u=fract(f.y/b);float see=seenAt(b,px.y);tone=mix(tone*.62,tone*(.35+.75*u),see);ink_=max(ink_,.7*see*line_(min(u,1.-u)*b,.05,px.y));ink_=max(ink_,.7*line_(abs(fract(f.x/6.5)-.5)*6.5,.10,px.x)*seenAt(6.5,p));
  }else{                                                    // a lattice, and nothing behind it
    vec2 b=vec2(13.,H*.5),u=fract(f/b)-.5;float x=min(abs(u.x-u.y),abs(u.x+u.y))*6.;tone=.05;float beam=step_(.42-x,p);tone=mix(tone,.42,beam);ink_=max(ink_,line_(abs(x-.42),.06,p));float g_=min((.5-abs(u.x))*b.x,(.5-abs(u.y))*b.y);tone=mix(tone,.5,step_(.5-g_,p));ink_=max(ink_,line_(abs(g_-.5),.07,p));
  }
  float B=fract((q.x+hash(vec2(id,4.))*90.)/97.)*97.-6.;if(B<6.&&B>-6.){float a=abs(B);if(a<4.6){tone=.30+.26*step(0.,B*d.x);ink_=line_(min(abs(a-4.6),abs(a-3.9)),.10,px.x);ink_=max(ink_,.8*line_(abs(fract(q.y/7.8)-.5)*7.8,.06,px.y));lamp=0.;}else{tone*=.55;}}      // a buttress
  // A deck on every level of the hall, at the same height everywhere. Below it hang lamps, most of them weak, and a few as strong as a sun. On two of the levels, trains run.
  float Y=mod(q.y-34.,61.),level=floor((q.y-34.)/61.);
  if(Y<1.3){tone=.62;ink_=max(line_(abs(Y-1.3),.09,px.y),.6*line_(abs(Y-.55),.05,px.y));lamp=0.;}
  else if(Y<2.45){float post=line_(abs(fract(q.x/2.4)-.5)*2.4,.045,px.x)*seenAt(2.4,px.x);ink_=max(ink_*.6,max(post,.8*line_(min(abs(Y-2.4),abs(Y-1.9)),.04,px.y)));}
  if(Y>2.45&&Y<5.6&&(level==1.||level==3.)){float way=level==1.?1.:-1.,u=(q.x*way-time*17.)/690.+hash(vec2(level,id*.0)+3.),m=fract(u)*690.;if(m<74.){float a=mod(m,18.5),win=step(1.1,a)*step(a,17.4)*step(.25,fract(a/2.05))*step(3.5,Y)*step(Y,4.9);tone=.10;ink_=line_(min(Y-2.45,5.6-Y),.10,px.y)+line_(min(a,18.5-a),.10,px.x);lamp=mix(.42,win,seenAt(2.,p));whose=0.;}}
  if(Y>2.45){
    float dy=61.-Y,u=q.x/33.,i=floor(u),l=hash(vec2(i,level*7.));if(l>.55&&dy<24.){float dx=(fract(u)-.5-.3*(l-.3))*33.,cone=smoothstep(1.,.2,abs(dx)/(.8+.55*dy))*exp(-.19*dy)*(1.-.8*sunPower);tone*=1.+cone*6.;vec2 a=vec2(dx,dy-.7);lamp=max(lamp,step(length(a),max(.36,p*.75))*.6);}
    u=q.x/143.;i=floor(u);l=hash(vec2(i+40.,level*3.+1.));if(l>.46){float dx=(fract(u)-.5-.5*(l-.73))*143.,w_=1.6+.62*dy,cone=smoothstep(1.,.35,abs(dx)/w_)*exp(-.032*dy)*smoothstep(61.,36.,dy)*(1.-.9*sunPower);tone*=1.+cone*(15.+14.*fract(l*31.));vec2 a=vec2(abs(dx)-1.2,dy-1.);lamp=max(lamp,step(max(a.x,abs(a.y)),max(.7,p*1.3)));}
    if(dy<9.)tone*=mix(.6,1.,dy/9.);
  }
  return vec4(tone,ink_,lamp,whose);
}
`
// #endregion

// #region bars
// During the Passing, everything large throws a shadow over everything else. A ray from the point to the great lamp asks the pillars and the largest of the towers, twenty at most. How far it runs through one of them says how dark it is, so that the edges are soft.
export const POSTS = 20
export const BARRED = `
uniform vec4 posts[${POSTS}];uniform vec2 storeys[${POSTS}];uniform float postsMany;
float barred(vec3 p){
  vec3 d=great.xyz-p,i=1./(d+vec3(equal(d,vec3(0.)))*1e-4);float l=length(d),open_=1.;
  for(int k=0;k<${POSTS};k++){if(float(k)>=postsMany)break;vec4 b=posts[k];vec2 a=(b.xy-b.zw-p.xz)*i.xz,c=(b.xy+b.zw-p.xz)*i.xz,m=min(a,c),n=max(a,c),y=(storeys[k]-p.y)*i.y;float t0=max(max(m.x,m.y),max(min(y.x,y.y),0.)),t1=min(min(n.x,n.y),min(max(y.x,y.y),1.));if(t1>t0)open_=min(open_,1.-smoothstep(.0,1.,(t1-t0)*l/(1.2+l*t0*.020)));}
  return open_;
}`
// #endregion

// #region vault
const PLACED = `
in vec4 bA,bB,bC,bQ;uniform float time;uniform vec4 great;out vec3 vP,vN,vAt;flat out vec4 vHalf,vTell;
vec3 spun(vec3 v){return v+2.*cross(bQ.xyz,cross(bQ.xyz,v)+bQ.w*v);}
void main(){
  vec3 q=position*bB.xyz;if(bB.w<.5)q=-q;vAt=q;vHalf=bB;vTell=bC;vN=spun(normal);vP=bA.xyz+spun(q);if(bB.w>7.5)vP+=great.xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
// The face of a box. shared: what all programs of the look know (gloom.js), open: beams with air between them.
const FACED = (shared, open) => `${shared}
in vec3 vP,vN,vAt;flat in vec4 vHalf,vTell;uniform float perPixel,storey,plain;
layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;
${WALLS}${BARRED}
void main(){
  vec3 d=vP-eye;float far_=length(d);d/=far_;vec3 N=normalize(vN);float dn=max(.05,-dot(d,N)),px=far_*perPixel,p=px/dn,kind=vHalf.w,id=vTell.x,glow=0.,tone=vTell.z;vec4 w=vec4(.30,0.,0.,0.);vec3 a_=abs(N),half_=abs(vHalf.xyz),e3=half_-abs(vAt);
  vec2 e=a_.y>.7?e3.xz:a_.x>.7?e3.zy:e3.xy;float edge=min(e.x,e.y);
  ${open ? `// Beams: two long ones, a post at every ${13} meters, and a cross in every field. What lies between them is air.
  {vec2 s=a_.y>.7?half_.xz:a_.x>.7?half_.zy:half_.xy,q=a_.y>.7?vAt.xz:a_.x>.7?vAt.zy:vAt.xy;if(s.y>s.x){s=s.yx;q=q.yx;}float wide=2.*s.x/max(1.,floor(s.x/max(s.y,2.)+.5)),u=(fract((q.x+s.x)/wide)-.5)*wide,k=2.*s.y/wide,x=min(abs(q.y-u*k),abs(q.y+u*k))/sqrt(1.+k*k),beam=max(.22,.055*s.y),b=min(min(s.y-abs(q.y),wide*.5-abs(u)),x)-beam;if(b>.5*p)discard;w.x=.5;w.y=line_(abs(b),.08,p);
  if(vTell.w>2.5&&a_.y>.7&&N.y<0.&&max(abs(vAt.x),abs(vAt.z))<max(1.,p))w.z=1.;}` : `
  if(a_.y<.7){
    vec3 a=a_.x>.7?vec3(0.,0.,1.):vec3(1.,0.,0.),D=vec3(dot(d,a),d.y,dn);vec2 q=vec2(dot(vP,a),vP.y),P2=vec2(px*length(D.xz)/dn,px*length(D.yz)/dn);
    if(kind<4.5)w=wall(q,D,id,P2,vTell.y);else{float seam=line_(abs(fract((half_.y>half_.x&&half_.y>half_.z?q.y:q.x)/9.)-.5)*9.,.05,p)*seenAt(9.,p);w=vec4(.34,.5*seam,0.,0.);}
    // A number as high as a house, sprayed onto the wall a long time ago. Here and there it is wrong.
    if(vTell.w>.5&&vTell.w<2.5){bool post=vTell.w>1.5;float high=post?min(15.,2.4*min(half_.x,half_.z)/(storey<100.?1.5:2.4)):min(44.,min(half_.y*.8,(a_.x>.7?half_.z:half_.x)*1.5/(storey<10.?.7:storey<100.?1.4:2.3))),y=post?mod(q.y-34.,122.)-31.:vAt.y+half_.y*.12,n=storey+(fract(id*.618)<.12?1.:0.);vec2 at=vec2(a_.x>.7?vAt.z*sign(-N.x):vAt.x*sign(N.z),y)/high;
      float on=number_(at,n,p/high);if(on>0.){float worn=smoothstep(.34,.52,noise(q*.55+id)*.6+noise(q*2.1)*.4);w.x=mix(w.x,1.35,on*worn);w.y*=1.-.8*on*worn;w.z*=1.-on;}}
  }else if(kind<.5&&N.y<0.){                                                     // the ceiling: beams, and between them it goes up into the dark
    vec2 q=vP.xz,b=vec2(46.,31.),into=d.xz/dn*deeply;vec2 f=(fract(q/b)-.5)*b,o=abs(f)-(b*.5-3.2);float in_=step(max(o.x,o.y),0.);w=vec4(.34,line_(abs(max(o.x,o.y)),.16,p),0.,0.);
    if(in_>.5){vec2 t=(b*.5-3.2-f*sign(into+1e-5))/max(abs(into),vec2(1e-4));float D=26.,z=min(D,min(t.x,t.y));vec2 a=f+into*z;w.x=z<D-.01?mix(.22,.05,z/D):.03;w.y=max(w.y,z<D-.01?.5*line_(abs(fract(z/6.)-.5)*6.,.12,p*1.5):.4*line_(min(abs(fract(a.x/9.)-.5)*9.,abs(fract(a.y/9.)-.5)*9.),.15,p));}
    float l=hash(floor(q/b)+id);if(l<.13&&length(f-vec2(0.,b.y*.5-1.6))<max(.8,p))w.z=.8;edge=99.;
  }else{vec2 q=vP.xz;w=vec4(.36,.5*line_(min(abs(fract(q.x/13.)-.5),abs(fract(q.y/13.)-.5))*13.,.06,p)*seenAt(13.,p),0.,0.);if(N.y<0.){vec2 u=(fract(q/26.)-.5)*26.;if(hash(floor(q/26.)+id)<.16&&length(u)<max(.5,p*.8))w.z=.6;}}`}
  if(kind>.5)w.y=max(w.y,line_(edge,.13+.0011*far_,p));
  if(kind>6.5&&kind<7.5){w=vec4(.10,.55*line_(edge,.16,p),0.,0.);if(vTell.w>.5&&length(vAt.zy)<1.3&&a_.x>.7)w.z=1.;}
  float day=sunPower,murk_=murk(far_,.5*(vP.y+eye.y));
  vec3 c=vec3((w.x*.066+w.y*.24)*(1.-.45*step(N.y,-.5))*north_(N)*tone+max(0.,w.x-.75)*.11);              // in the dark: stone that is nearly black, and white scratches
  if(day>.002){vec3 l=great.xyz-vP;float r=length(l);l/=r;float L=max(0.,dot(N,l)),lit=plain>.5||L<=0.?1.:barred(vP+N*.7);vec3 light=vec3((w.x*.95+.10)*(.05+3.1*L*lit/(1.+r*r*.55e-5))*(1.-.90*w.y)*mix(.75,1.,tone));if(kind>8.5)light=vec3(1.6);c=mix(c,light,clamp(day*1.2,0.,1.));glow=kind>8.5?day:0.;}
  if(hall.w>.001)c+=vec3(.94,1.,1.)*hall.w*(1.2*w.x+.15)*exp(-distance(vP,great.xyz)*.021);                    // light in the gate, before the great lamp comes, and around it as long as it is there
  c=mix(c,skyColor(d),kind>7.5?.5*murk_:murk_);
  float on=w.z*(1.-.42*murk_)*(1.-.85*day);if(on>.01){c=mix(c,mix(vec3(.74,.87,.95),c_light*1.25,w.w),min(1.,on*1.3));glow=max(glow,on*.9);}
  outColor=vec4(c,glow);outShape=vec4(0.,0.,0.,1000.);outHint=vec4(8./255.,0.,0.,.02);
}`
// #endregion

// #region cables
// A cable is a band that always turns its broad side to the eye, and is never narrower than a pixel. Where it would be, it takes a part of the color of the mist instead.
const HUNG = `
in vec4 cA,cB;uniform vec3 eye;uniform float perPixel;out vec3 vP;out float vHow;
void main(){float t=position.x,u=4.*t*(1.-t);vec3 a=cA.xyz,b=vec3(cA.w,cB.xy),p=mix(a,b,t)-vec3(0.,cB.z*u,0.),way=normalize(b-a-vec3(0.,cB.z*4.*(1.-2.*t),0.)),v=eye-p;float d=length(v),least=1.25*d*perPixel,w=max(cB.w,least);vHow=cB.w/w;vP=p+normalize(cross(way,v))*w*position.y*.5;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`
const HANGS = shared => `${shared}
in vec3 vP;in float vHow;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;
void main(){vec3 d=vP-eye;float r=length(d);d/=r;vec3 m=skyColor(d);outColor=vec4(mix(m,mix(vec3(.006)+.05*sunPower,m,murk(r,.5*(vP.y+eye.y))),.35+.65*vHow),0.);outShape=vec4(0.,0.,0.,1000.);outHint=vec4(8./255.,0.,0.,.02);}`
// #endregion

// ---------------------------------------------------------------- on the stage

// #region stands
// The hall of one stage: three orders, one for everything that is closed, one for beams with air between them, and one for cables. tend() is asked once for every picture, and sorts them only when somebody has gone on some meters.
export class Vault {
  constructor(given, uniforms) { Object.assign(this, { given, own: { boxes: null, deeply: uni(1), plain: uni(0), storey: uni(1), posts: uni(Array.from({ length: POSTS }, () => new T.Vector4())), storeys: uni(Array.from({ length: POSTS }, () => new T.Vector2())), postsMany: uni(0) }, group: new T.Group(), meshes: [], made: null }); this.group.name = 'hall'; Object.assign(uniforms, this.own); this.to(given.seed) }
  // Another number is another hall. Only the rows change, so it happens at once.
  to(seed) {
    this.hall = hallFor({ ...this.given, seed }); this.own.storey.value = seed; this.side = random('mason ' + seed)() < .5 ? -1 : 1; this.last = null; const { rows, cables } = this.hall; this.lines = cables; if (this.strung) this.string(); this.sets = [rows.filter(r => r.kind !== KIND.open), rows.filter(r => r.kind === KIND.open)]
    this.sets[0].push(...Array.from({ length: MASON }, (_, k) => ({ kind: KIND.mason, at: [0, -900, 0], half: [1, 1, 1], turn: [0, 0, 0, 1], tone: 1, style: -1, id: k, digits: k < 1 || k === 1 || k === 3 ? 1 : 0, mason: k }))); this.reads = null; return this
  }
  // The programs of a stage that wears this look. common: what its materials share, shared(text): puts the air and the colors in.
  build(common, uniforms, shared) {
    this.leave(); const box = new T.BoxGeometry(2, 2, 2), room = [1500, 90]
    this.meshes = this.sets.map((_, k) => {
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', box.attributes.position); g.setAttribute('normal', box.attributes.normal); g.setIndex(box.index); const b = new T.InstancedInterleavedBuffer(new Float32Array(16 * room[k]), 16, 1); b.setUsage(T.DynamicDrawUsage); ['bA', 'bB', 'bC', 'bQ'].forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(b, 4, 4 * i)))
      const m = new T.Mesh(g, new T.ShaderMaterial({ ...common, side: k ? T.DoubleSide : T.FrontSide, uniforms, vertexShader: PLACED, fragmentShader: FACED(shared, k === 1) })); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = 90 + k; m.rows = b; m.room = room[k]; return m
    }); const N = 22, band = new T.InstancedBufferGeometry(), corners = [], index = []; for (let i = 0; i <= N; i++) corners.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); band.setAttribute('position', new T.Float32BufferAttribute(corners, 3)); band.setIndex(index)
    this.strung = new T.Mesh(band, new T.ShaderMaterial({ ...common, side: T.DoubleSide, uniforms, vertexShader: HUNG, fragmentShader: HANGS(shared) })); this.strung.frustumCulled = false; this.strung.matrixAutoUpdate = this.strung.matrixWorldAutoUpdate = false; this.strung.renderOrder = 89; this.string(); this.group.add(...this.meshes, this.strung); this.last = null; return this.group
  }
  string() { const g = this.strung.geometry, n = this.lines.length, b = new T.InstancedInterleavedBuffer(Float32Array.from(this.lines.flat()), 8, 1); g.setAttribute('cA', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('cB', new T.InterleavedBufferAttribute(b, 4, 4)); delete g._maxInstanceCount; g.instanceCount = n }
  // eye: whoever looks. The nearest boxes are drawn first, so nothing is worked out that something else hides. The mirror asks for the same boxes, and there the order does not matter much.
  tend(eye, time) {
    const { last, sets, side, given } = this, far = r => { let s = 0; for (let k = 0; k < 3; k++) { const q = Math.max(0, Math.abs(eye.getComponent(k) - r.at[k]) - r.half[k]); s += q * q } return r.kind === KIND.room ? 1e9 : r.kind >= KIND.carriage ? 4e4 : s }, steps = Math.floor(time * 6)
    const moved = !last || Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z) > 5; if (!moved && steps === this.steps) return; this.steps = steps
    masonAt(time, { side, wide: given.wide, seed: given.seed % 7 }, this.bones ??= []); for (const r of sets[0]) if (r.mason !== undefined) Object.assign(r, this.bones[r.mason])
    sets.forEach((set, k) => {
      if (!moved && k) return; const m = this.meshes[k]; if (!m) return; if (moved) { for (const r of set) r.far = far(r); set.sort((a, b) => a.far - b.far) } const n = Math.min(m.room, set.length), A = m.rows.array
      for (let i = 0; i < n; i++) { const r = set[i], o = 16 * i, q = r.turn; A[o] = r.at[0]; A[o + 1] = r.at[1]; A[o + 2] = r.at[2]; A[o + 3] = 0; A[o + 4] = r.half[0]; A[o + 5] = r.half[1]; A[o + 6] = r.half[2]; A[o + 7] = r.kind; A[o + 8] = r.id; A[o + 9] = r.style; A[o + 10] = r.tone; A[o + 11] = r.digits; A[o + 12] = q ? q[0] : 0; A[o + 13] = q ? q[1] : 0; A[o + 14] = q ? q[2] : 0; A[o + 15] = q ? q[3] : 1 }
      m.rows.needsUpdate = true; m.geometry.instanceCount = n
    }); if (moved) { this.last = { x: eye.x, y: eye.y, z: eye.z }; this.blocks(eye) }
  }
  // Who can throw a shadow over the visitor during the Passing? The real pillars of the land first, then those of the hall, then the largest towers.
  blocks(eye) {
    const { rows } = this.hall, mine = (this.given.pillars?.() ?? []).map(p => [p.at[0], p.at[1], (p.wide ?? 18) / 2, (p.deep ?? p.wide ?? 18) / 2, -20, 340]), list = [...mine, ...rows.filter(r => r.kind === KIND.pillar && r.digits || r.kind === KIND.tower && r.half[0] > 9).map(r => [r.at[0], r.at[2], r.half[0], r.half[2], r.at[1] - r.half[1], r.at[1] + r.half[1]])]
    const { posts, storeys, postsMany } = this.own, near = list.map((b, i) => [i < mine.length ? -1e6 : Math.hypot(b[0] - eye.x, b[1] - eye.z) - 6 * (b[2] + b[3]), b]).sort((a, b) => a[0] - b[0]).slice(0, POSTS); postsMany.value = near.length; near.forEach(([, b], i) => { posts.value[i].set(b[0], b[1], b[2], b[3]); storeys.value[i].set(b[4], b[5]) })
  }
  leave() { for (const m of [...this.meshes, this.strung].filter(Boolean)) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose() } this.meshes = []; this.strung = null }
}
// #endregion
