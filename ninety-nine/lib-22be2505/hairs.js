import { random } from './core.js'
import { bodyOf, Throng } from './throng.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, INKED = { tint: 'ink', tone: 'black' }

const strand = (joints, sides) => {
  const position = [], normal = [], along = [], across = [], index = []; for (let j = 0; j <= joints; j++) for (let i = 0; i <= sides; i++) { const a = TAU * i / sides; position.push(Math.sin(a), j / joints, Math.cos(a)); normal.push(Math.sin(a), 0, Math.cos(a)); along.push(j / joints); across.push(i / sides) }
  for (let j = 0; j < joints; j++) for (let i = 0; i < sides; i++) { const p = j * (sides + 1) + i, q = p + sides + 1; index.push(p, p + 1, q, p + 1, q + 1, q) } return { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) }
}
const RISES = `
Body live(){Body b=Body(vec3(rowA.x,land(rowA.xy),rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float u=p.y,L=rowA.w,e=rowB.x,l=rowB.z,h=0.,v=0.,a=0.,ds=u/10.;vec2 to=guest_.xz-rowA.xy,d=vec2(sin(rowA.z),cos(rowA.z));d=normalize(mix(d,to/max(.2,length(to)),.85*rowB.w*e)+vec2(1e-5));
  for(int i=0;i<10;i++){float s=(float(i)+.5)*ds,up_=smoothstep(0.,1.,e*1.75-.75*s);a=up_*(1.52-(.55+.35*l+.5*rowB.w)*pow(s,1.7)+.05*sin(time*(.7+.5*l)+l*40.+s*2.2)*s);h+=cos(a)*ds;v+=sin(a)*ds;}
  vec2 q=vec2(d.y,-d.x);float side=L*(.045*sin(3.3*u+l*31.)-.045*sin(l*31.))*(1.-.6*e)+e*L*.02*sin(time*.9+l*17.+u*2.)*u*u;vec2 at=d*h*L+q*side;
  float g=land(rowA.xy+at)-b.at.y,lies=1.-smoothstep(0.,.25,v*L);vec3 t=normalize(vec3(d.x*cos(a),sin(a),d.y*cos(a))),s1=vec3(q.x,0.,q.y),r=cross(s1,t);float thick=rowB.y*(1.-.86*u)*mix(1.,.8,lies),far_=length(b.at+vec3(at.x,g+v*L,at.y)-eye);thick=max(thick,.55*perPixel*far_*(1.-.35*u));
  n=normalize(s1*n.x+r*n.z);p=vec3(at.x,g+v*L+.012,at.y)+(s1*p.x+r*p.z)*thick;}`
const WAKES = [13, 5.4], UP = 1.7, DOWN = .30
export function hairsOn(stage, world, roots, { name = 'hairs', stands = false } = {}) {
  const n = Math.max(1, roots.length), rng = random('hairs'), who = roots.map(([x, z, a, long, thick = .022], i) => ({ i, x, z, a, long, thick, luck: rng(), up: 0, far: 1e9 })), [A, B] = [0, 1].map(() => new Float32Array(4 * n)), S = { lean: 0, heard: 0 }
  const t = new Throng(stage, { name, bodies: [strand(15, 5), strand(11, 3), strand(6, 3)].map(shape => bodyOf([{ shape, limb: 1, ...INKED }])), many: n, motion: RISES, rows: 2, luck: Float32Array.from({ length: 4 * n }, () => rng()) }); let mx = 0, mz = 0, wide = 0; if (who.length) { mx = who.reduce((s, q) => s + q.x, 0) / n; mz = who.reduce((s, q) => s + q.z, 0) / n; wide = Math.max(...who.map(q => Math.hypot(q.x - mx, q.z - mz))) }
  return { t, who, tend(_, now) {
    const { guest: g, dt, fresh } = now; if (Math.hypot(g.x - mx, g.z - mz) > wide + 230) return { on: false }
    S.lean += ((g.still > 3 ? 1 : 0) - S.lean) * (fresh ? 1 : 1 - Math.exp(-.35 * dt)); let woken = null
    for (const q of who) { const d = q.far = Math.hypot(q.x - g.x, q.z - g.z), want = stands || world.now.combed ? 1 : soft(WAKES[0] + 2 * q.luck, WAKES[1] + 1.5 * q.luck, d), was = q.up, k = fresh ? 1 : 1 - Math.exp(-(want > q.up ? UP * (.7 + .8 * q.luck) : DOWN * (.7 + .9 * q.luck)) * dt); q.up += (want - q.up) * k; if (was < .3 && q.up >= .3 && !fresh) woken = q; A.set([q.x, q.z, q.a, q.long], 4 * q.i); B.set([q.up, q.thick, q.luck, S.lean * soft(12, 4, d)], 4 * q.i) }
    if (woken && now.t - S.heard > .16) { S.heard = now.t; now.says.push(['rises', woken.x, world.tables.height.at(woken.x, woken.z) + 1.4, woken.z, .55, Math.min(1.7, Math.max(.55, 6 / (woken.long || 6)))]) }
    t.put([A, B], i => i >= who.length ? -1 : who[i].far < 14 ? 0 : who[i].far < 45 ? 1 : 2); return {}
  } }
}

const LIGHT = { tint: 'sun', shade: 'foam', glow: .5, marks: 'plain' }
export function headOfHair(stage, { at, r: R, line = .92, from = -23.5, to = 23.4, many = 165, seed = 1, name = 'her hair' }) {
  const rng = random('her hair ' + seed), mix = (a, b, t) => a + (b - a) * t, sheets = [0, 1].map(() => ({ position: [], normal: [], along: [], across: [], index: [] })), [x0, y0, z0] = at(0, 0)
  const strand = (v, side) => { const a = mix(98, 3, v ** .95) / 180 * Math.PI, far = R + .5 - 1.6 * Math.exp(-(((a - 1.5) / .24) ** 2)), p = [mix(from, to, v), line / 2], e = [far * Math.cos(a), Math.max(line / 2 + .1, far * Math.sin(a))], c = [p[0] + .10 * (e[0] - p[0]), p[1] + .62 * (e[1] - p[1])]; return u => { const i = (1 - u) ** 2, j = 2 * u * (1 - u), k = u * u; return [i * p[0] + j * c[0] + k * e[0], side * (i * p[1] + j * c[1] + k * e[1])] } }
  const PUFF = .40, high = (a, b) => PUFF * soft(line / 2 + .04, line / 2 + 1.1, Math.abs(b)) * soft(R + .1, R - 3.4, Math.hypot(a, b))
  const lay = (sheet, path, u0, u1, n, wide, up) => { for (let i = 0; i <= n; i++) { const t = i / n, u = mix(u0, u1, t), [a, b] = path(u), [c, d] = path(u + .01), l = Math.hypot(c - a, d - b) || 1, w = wide(t), q = [-(d - b) / l, (c - a) / l]; for (const k of [-1, 1]) { const [x, y, z] = at(a + k * w * q[0], b + k * w * q[1]), [X, , Z] = at(a + k * (w + 1) * q[0], b + k * (w + 1) * q[1]), m = Math.hypot(X - x, Z - z) || 1; sheet.position.push(x - x0, y + up + high(a, b) - y0, z - z0); sheet.normal.push((X - x) / m, 0, (Z - z) / m); sheet.along.push(t); sheet.across.push(k > 0 ? 1 : 0) } if (i) { const j = sheet.position.length / 3 - 4; sheet.index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) } } }
  for (const side of [-1, 1]) { const a = rng(TAU), b = rng(TAU), off = z => .035 * Math.sin(.9 * z + a) + .022 * Math.sin(2.7 * z + b) + .010 * Math.sin(7.1 * z + a); lay(sheets[0], u => { const z = mix(from + .1, to, u); return [z, side * (line / 2 + .15 + off(z))] }, 0, 1, 90, t => .17 * Math.min(1, 9 * t, 9 * (1 - t)) + .002, .02) }
  const step = (to - from) / many, body = (root, tip) => t => mix(root, 1, soft(0, .012, t)) * (1 - soft(tip, 1, t)) ** .8
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 2; layer++) for (let q = 0; q < many; q++) { const v = (q + .5 * layer + .3 + rng(-.12, .12)) / many, b = body(.8, layer ? .66 : .76), w = step * .5 * rng(1.0, 1.5) * (1 + .35 * v); lay(sheets[0], strand(v, side), rng(0, .006), layer ? rng(.76, .97) : rng(.94, 1.03), 20, t => w * b(t), .012 * layer) }
    for (let q = 0; q < 2.4 * many; q++) { const v = rng() ** .92; lay(sheets[0], strand(v, side), rng(.5, .8), rng(.99, 1.13), 8, t => .034 * rng(.8, 1.1) * (1 - t) ** .6 + .004, .02) }
    for (let q = 0; q < 17; q++) { const v = (q + rng(.15, .85)) / 17, a = rng(.26, .5), l = rng(.22, .42), w = rng(.022, .052); lay(sheets[1], strand(v, side), a, Math.min(.92, a + l), 10, t => w * Math.sin(Math.PI * t) ** .8, .045); if (rng() < .5) lay(sheets[1], strand(v + .009, side), a + .05, Math.min(.86, a + .7 * l), 8, t => .6 * w * Math.sin(Math.PI * t) ** .8, .045) }
  }
  const [dark, light] = sheets.map(q => ({ position: Float32Array.from(q.position), normal: Float32Array.from(q.normal), along: Float32Array.from(q.along), across: Float32Array.from(q.across), index: Uint32Array.from(q.index) }))
  const t = new Throng(stage, { name, bodies: [bodyOf([{ shape: dark, ...INKED }, { shape: light, ...LIGHT }])], many: 1, rows: 1, luck: new Float32Array(4), casts: false, motion: `
Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float d=length(b.at+p-eye);p+=n*perPixel*d*.52*(1.-smoothstep(80.,160.,d));p.y+=.015+min(.0065*d,.6);vec3 to=eye-(b.at+p);p+=to/max(d,.1)*min(.01+.014*d,.8);n=vec3(0.,1.,0.);}` }), A = new Float32Array([x0, y0, z0, 1])
  return { t, who: [], tend() { t.put([A], () => 0); return {} } }
}

export function lineOfHair(stage, points, { many = 9, wide = [.13, .5], thick = .011, seed = 1, shows = () => true, name = 'a lock of hair' } = {}) {
  let P = points; for (let k = 0; k < 2; k++) P = P.map((p, i) => i && i < P.length - 1 ? p.map((v, c) => .5 * v + .25 * (P[i - 1][c] + P[i + 1][c])) : p); const rng = random('lock ' + seed), n = P.length - 1, [x0, y0, z0] = P[0], position = [], normal = [], along = [], across = [], index = [], dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l] })
  for (let k = 0; k < many; k++) { const o = (k + .5) / many - .5, w = thick * rng(.6, 1.5), b = rng(TAU), c = rng(TAU), end = rng() < .3 ? rng(.7, .95) : 1; for (let i = 0; i <= n; i++) { const u = i / n, [x, y, z] = P[i], [p, q] = dir[i], off = (wide[0] + (wide[1] - wide[0]) * u ** .8) * (o + .12 * Math.sin(5 * u + b) * u + .05 * Math.sin(13 * u + c) * u), r = u > end ? .0005 : w * Math.max(.12, 1 - (u / end) ** 5); for (const s of [-1, 1]) { position.push(x - q * (off + s * r) - x0, y + .004 * (k % 3) - y0, z + p * (off + s * r) - z0); normal.push(-q * s, 0, p * s); along.push(u); across.push(s > 0 ? 1 : 0) } if (i) { const a = position.length / 3 - 4; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3) } } }
  const shape = { position: Float32Array.from(position), normal: Float32Array.from(normal), along: Float32Array.from(along), across: Float32Array.from(across), index: Uint32Array.from(index) }, t = new Throng(stage, { name, bodies: [bodyOf([{ shape, ...INKED }])], many: 1, rows: 1, luck: new Float32Array(4), casts: false, motion: 'Body live(){Body b=Body(rowA.xyz,vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,rowA.w,0.,0.,0.);return b;}\nvoid bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){float d=length(b.at+p-eye);p+=n*perPixel*d*.52*(1.-smoothstep(60.,130.,d));p.y+=.004*d;n=vec3(0.,1.,0.);}' }), A = new Float32Array([x0, y0, z0, 1])
  return { t, who: [], tend(_, now) { const { guest: g } = now; if (!shows() || Math.hypot(g.x - x0, g.z - z0) > 180) return { on: false }; t.put([A], () => 0); return {} } }
}
