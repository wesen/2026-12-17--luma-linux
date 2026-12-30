// What is built here is built of the same few things: beams, plates, gratings, rails and cables. This file has a builder for them, and the program with which the card draws them (gloom.js, surface).
// Everything of one piece goes into one surface, so that it costs a single order. What a face is made of stands in the first of its two numbers:
//   0 … 90      steel: worn at some places, with streaks that run down
//   100 …       a grating, or a plate in place of one: meters along the way, and as the second number meters across it
//   500 …       a warning edge: stripes, in meters
//   700 …       old concrete that somebody has cast against boards: meters, meters
//   10,000 …    a façade (gloom.js, wall): meters along the wall, to the right of whoever stands in front of it, and as the second number meters above the sea
import { Sheet, tube, shape } from './shapes.js'
import { random, unit, cross } from './core.js'
const hold = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t

// #region marks
export const STEEL = `
void steel(inout vec3 n,vec3 v,inout vec3 tint,inout vec3 shade,inout float glow){
  float wide=-(viewMatrix*vec4(vP,1.)).z*perPixel,p=wide/max(.10,abs(dot(n,v))),t=lum3(tint);vec2 q=vRaw;
  if(q.x>9000.){                                            // a façade, whichever way it looks
    vec3 a=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.)),d=vec3(dot(-v,a),-v.y,max(.02,dot(v,n)));vec4 w=wall(vec2(q.x-10000.,q.y),d,floor(vData.x*97.),vec2(wide*length(vec2(d.x,d.z))/d.z,wide*length(vec2(d.y,d.z))/d.z),1.);
    t*=w.x*2.2;tint=vec3(mix(t,.02,w.y*.9));shade=tint*.5;if(w.z>.02){glow=max(glow,w.z);tint=mix(vec3(.75,.85,.9),c_light*1.2,w.w);vec3 c=tint;shade=c;}
  }else if(q.x>99.5&&q.x<499.){                                   // a grating: bars along the way, and rods across it. One plate in six is closed, and one in twenty is only a board that somebody has laid there
    vec2 f=vec2(q.x-100.,q.y);float i=floor(f.x/1.2),h=hash(vec2(i,floor(vData.x*91.)+3.)),x=fract(f.x/1.2)*1.2,seam=line_(min(x,1.2-x),.018,p);
    if(h<.78){float see=seenAt(.075,p),b=abs(fract(f.y/.075)-.5)*.075,c=abs(fract(x/.30)-.5)*.30,on=max(step(b,.011),step(.139,c));t*=mix(.40,mix(.05,1.25,on),see);t*=mix(1.,mix(.75,1.1,step(.139,c)),seenAt(.30,p)*(1.-see));}
    else if(h<.95){vec2 u=abs(fract(f/vec2(.16,.16)+.5*vec2(mod(floor(f.y/.16),2.),0.))-.5)*.16;t*=.80+.40*seenAt(.16,p)*step(u.x*2.4+u.y,.045);}
    else{t*=.55+.3*noise(vec2(f.x*2.,f.y*17.));seam=max(seam,line_(abs(fract(f.y/.24)-.5)*.24,.008,p)*seenAt(.24,p));}
    t*=.75+.45*noise(vP.xz*1.3+7.);scratch_=seam;tint=vec3(mix(t,t*.06,seam));shade=tint*.5;
  }else if(q.x>499.5&&q.x<699.){                            // stripes that have been walked on for a long time
    float s=fract((q.x-500.+q.y)/.36),on=step(.5,s),old=step(.50,noise(vP.xz*4.+vP.y*3.));t=mix(.025,.90,on);t=mix(t,.16,.75*old);t=mix(t,.36,1.-seenAt(.36,p));tint=vec3(t);shade=tint*.5;
  }else if(q.x>699.5){                                      // concrete: the lines of the boards, holes of the ties, and what has run down
    vec2 f=vec2(q.x-700.,q.y);float b=abs(fract(f.y/.42)-.5)*.42,see=seenAt(.42,p);vec2 g=abs(fract(f/vec2(1.26,.84))-.5)*vec2(1.26,.84);
    t*=.80+.28*hash(vec2(floor(f.y/.42+.5),floor(f.x/2.52)))*see;t*=1.-.45*see*step(.2,b)*step(.204,b);t*=1.-.6*seenAt(.84,p)*step(length(g),.03);
    float run=smoothstep(.55,.82,noise(vec2(dot(vP.xz,vec2(1.7,1.3)),vP.y*.16+3.)))*(1.-smoothstep(.3,.8,n.y));t*=1.-.42*run;t*=.80+.4*fbm(vP.xz*.7+vP.y*.5);tint=vec3(t);shade=tint*.5;
  }else{                                                    // steel
    float a=fbm(vP.xz*1.1+vec2(vP.y*.9,vP.y*.7)+vData.x*9.),run=smoothstep(.56,.80,noise(vec2(dot(vP.xz,vec2(2.7,2.2)),vP.y*.35+5.)))*(1.-smoothstep(.2,.8,abs(n.y)));
    t*=mix(1.,.55,step(.56,a))*(1.-.35*run);t*=1.+.35*step(.8,n.y);tint=vec3(t);shade=tint*.45;
  }
}
`
// #endregion

// #region builder
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = a => Math.hypot(...a), UP = [0, 1, 0]
export { add, sub, long, UP, hold, lerp }
// A smooth line through points, and at every place of it the way ahead, the way to the right and the way up.
export const lineOf = list => {
  const last = list.length - 1, sum = [0]; for (let i = 1; i <= last; i++) sum.push(sum[i - 1] + Math.hypot(...list[i].map((v, k) => v - list[i - 1][k])))
  const long = sum[last], at = d => { const g = hold(d, 0, long); let i = 1; while (i < last && sum[i] < g) i++; const t = (g - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]); return list[i].map((v, k) => lerp(list[i - 1][k], v, t)) }
  return { long, at, frame: d => { const a = at(d - .6), b = at(d + .6), ahead = unit(b.map((v, k) => v - a[k])), right = unit([-ahead[2], 0, ahead[0]]); return { p: at(d), ahead, right, up: unit(cross(right, ahead)) } } }
}
// Many surfaces as one, so that the card gets one order for all of them. tints: a color for each of them, if they are not all alike.
export const bundle = (list, tints = null) => shape('bundle', o => {
  const made = list.map(s => (o.share ?? 1) === 1 ? s.mesh() : s.detail(o.share).mesh()), nc = made.reduce((n, m) => n + m.along.length, 0), ni = made.reduce((n, m) => n + m.index.length, 0), names = tints && [...new Set(tints)]
  const out = { position: new Float32Array(3 * nc), normal: new Float32Array(3 * nc), along: new Float32Array(nc), across: new Float32Array(nc), index: new Uint32Array(ni), ...tints && { hue: { list: names, share: new Float32Array(nc * names.length) } } }; let c = 0, i = 0
  made.forEach((m, k) => { out.position.set(m.position, 3 * c); out.normal.set(m.normal, 3 * c); out.along.set(m.along, c); out.across.set(m.across, c); for (const v of m.index) out.index[i++] = v + c; const n = m.along.length; if (tints) for (let v = 0, q = names.indexOf(tints[k]); v < n; v++) out.hue.share[(c + v) * names.length + q] = 1; c += n })
  return { finished: out }
})
// One surface after the other. tints: the names of the colors that occur, share: which one a corner has.
export class Steel {
  constructor(tints = ['slate', 'stone', 'foam', 'dark']) { this.s = new Sheet(); this.tints = tints; this.who = []; this.now = 0 }
  // From now on, everything has this color.
  in(tint) { const i = this.tints.indexOf(tint); this.now = i < 0 ? this.tints.push(tint) - 1 : i; return this }
  corner(p, u = 0, v = 0) { this.who.push(this.now); return this.s.vertex(p, u, v) }
  // Four corners, one after the other, seen from outside against the clock. uv: two numbers for each of them.
  quad(a, b, c, d, uv = null) { const q = [a, b, c, d].map((p, i) => this.corner(p, ...uv ? uv[i] : [.4, .5])); this.s.index.push(q[0], q[1], q[2], q[0], q[2], q[3]); return this }
  // A box around a middle, along three directions, each of them half as long as the box. open: leave out the faces of the first direction (the ends of a beam that nobody sees).
  box(m, a, b, c, { open = false, kind = 0 } = {}) {
    const sides = [[b, c, a], [b.map(q => -q), a, c], [c, a, b], [c.map(q => -q), b, a], ...open ? [] : [[a, b, c], [a.map(q => -q), c, b]]]
    for (const [n, e, f] of sides) { const o = add(m, n), le = long(e), lf = long(f), uv = kind ? [[kind, 0], [kind + 2 * le, 0], [kind + 2 * le, 2 * lf], [kind, 2 * lf]] : null; this.quad(add(add(o, e, -1), f, -1), add(add(o, e), f, -1), add(add(o, e), f), add(add(o, e, -1), f), uv) }
    return this
  }
  // A beam from one point to another one.
  beam(p, q, wide, high = wide, { up = UP, open = true, kind = 0 } = {}) {
    const d = sub(q, p), l = long(d); if (l < 1e-4) return this; const a = d.map(v => v / l); let r = cross(a, Math.abs(a[1]) > .985 && up === UP ? [1, 0, 0] : up); const lr = long(r) || 1; r = r.map(v => v / lr); const u = cross(r, a)
    return this.box(p.map((v, i) => (v + q[i]) / 2), a.map(v => v * l / 2), r.map(v => v * wide / 2), u.map(v => v * high / 2), { open, kind })
  }
  // A beam that follows a line of frames: side and up are meters from the line, to its right and upwards.
  strip(frames, side, up, wide, high, { kind = 0, level = false } = {}) {
    const ring = ({ p, right, up: u }) => { const m = add(add(p, right, side), UP, up), r = right.map(v => v * wide / 2), h = (level ? UP : u).map(v => v * high / 2); return [add(add(m, r, -1), h, -1), add(add(m, r), h, -1), add(add(m, r), h), add(add(m, r, -1), h)] }
    let d = 0, a = ring(frames[0]); for (let i = 1; i < frames.length; i++) { const b = ring(frames[i]), e = d + long(sub(frames[i].p, frames[i - 1].p)); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; this.quad(a[k], b[k], b[l], a[l], kind ? [[kind + d, k * .3], [kind + e, k * .3], [kind + e, k * .3 + .3], [kind + d, k * .3 + .3]] : null) } a = b; d = e }
    return this
  }
  // The top or the bottom of a deck that follows a line of frames.
  deck(frames, wide, up, { kind = 100, below = false } = {}) {
    let d = 0; for (let i = 1; i < frames.length; i++) { const f = frames[i - 1], g = frames[i], e = d + long(sub(g.p, f.p)), at = (k, s) => add(add(k.p, k.right, s * wide / 2), UP, up), c = [at(f, -1), at(g, -1), at(g, 1), at(f, 1)], uv = [[kind + d, 0], [kind + e, 0], [kind + e, wide], [kind + d, wide]]; below ? this.quad(c[0], c[3], c[2], c[1], null) : this.quad(c[0], c[1], c[2], c[3], uv); d = e }
    return this
  }
  // Several surfaces of the usual kind, as tubes, with it.
  done(...more) {
    const { s, tints, who } = this; s.hue = { list: tints, share: Float32Array.from({ length: who.length * tints.length }, (_, k) => who[Math.floor(k / tints.length)] === k % tints.length ? 1 : 0) }; return s
  }
}
// A surface that somebody builds: made(steel, share) puts everything into it. share: 1 for whoever is near, and less for far away.
// far: the simpler forms that it brings along for the squares of the land (blocks.js), as [share, up to so many meters the form before it is good enough].
export const built = (name, made, tints, far = []) => { const one = (o, share) => { const k = new Steel(tints); made(k, share); return k.done() }; return shape(name, o => { const s = one(o, o.share ?? 1); if (!far.length || o.share < 1) return s; const good = m => m * .00287; s.fine = good(far[0][1]); s.far = () => far.map(([share], i) => Object.assign(one(o, share), { fine: good(far[i + 1]?.[1] ?? 1e4) })); return s }) }
// Frames along a line, about every so many meters. most: where the line is straight, there is one only every so many meters.
export const framesOf = (line, step, { from = 0, to = line.long, most = step } = {}) => {
  const n = Math.max(1, Math.round((to - from) / step)), all = Array.from({ length: n + 1 }, (_, i) => { const d = lerp(from, to, i / n); return { ...line.frame(d), d } }); if (most <= step) return all
  const out = [all[0]]; for (let i = 1; i < n; i++) { const a = out.at(-1), b = all[i], c = all[i + 1], dot = a.ahead[0] * c.ahead[0] + a.ahead[1] * c.ahead[1] + a.ahead[2] * c.ahead[2]; if (dot < .9994 || c.d - a.d > most) out.push(b) } out.push(all[n]); return out
}
// A cable between two points that hangs through. sides: 3 is enough, it is thin.
export const cable = (k, p, q, sag, thick = .03, { pieces = 8, sides = 3 } = {}) => {
  let before = null; for (let i = 0; i <= pieces; i++) { const t = i / pieces, m = p.map((v, j) => lerp(v, q[j], t)); m[1] -= sag * 4 * t * (1 - t); const d = unit(sub(q, p)), r = unit(cross(Math.abs(d[1]) > .98 ? [1, 0, 0] : UP, d)), u = cross(d, r), ring = Array.from({ length: sides }, (_, j) => { const a = j / sides * Math.PI * 2; return k.corner(add(add(m, r, Math.cos(a) * thick), u, Math.sin(a) * thick), .4, .5) }); if (before) for (let j = 0; j < sides; j++) { const l = (j + 1) % sides; k.s.index.push(before[j], before[l], ring[l], before[j], ring[l], ring[j]) } before = ring }
  return k
}
export { tube, random, unit, cross, shape, Sheet }
// #endregion
