// A large page made by helpers (site/lib/melt.js) is the same as one that the page makes alone, and the page goes on meanwhile. Then the ground of a place, colored by a rule on the graphics card: every pixel has the word that the rule gives there.
// node test/melted.mjs [folder for pictures]
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 400 } }), bad = []
p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 400)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 400)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
let failed = 0; const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
await p.evaluate(async () => { window.R = await import('/site/lib/reverie.js'); window.H = (await import('/site/lib/helpers.js')).helpers; const { atlas, downhill, farFrom, areas } = R
  window.large = () => atlas('Large').size(400, 641).param('wind', 250).map('height', ({ x, z, size, noise }) => 20 * noise(60) + 6 * noise(17, 1) - 4 - 16 * (Math.hypot(x, z) / size * 2) ** 2).map('drift', ({ x, z, wind, noise }) => .5 + .5 * Math.sin((x * Math.cos(wind) + z * Math.sin(wind)) / 60) * noise(40, 2))
    .map('water', downhill('height')).map('brook', farFrom(({ water }) => water > 900)).map('kind', ({ height, brook, drift }) => height < 0 ? 'sea' : brook < 4 ? 'reeds' : drift > .6 ? 'wood' : 'heath').things('trees', null, ({ kind }) => kind === 'wood', { apart: 3 }).once('places', areas('kind')) })
// #region helpers
const names = ['height', 'water', 'brook', 'kind', 'trees', 'places'], print = w => p.evaluate(([w, names]) => { const v = n => { const q = window[w].get(n); return q.v ? [q.words?.join(), q.v.length, q.v.reduce((h, k) => Math.imul(h ^ Math.round(k * 1000), 16777619), 7)].join(' ') : JSON.stringify(q).length + ' ' + q.length }; return names.map(n => `${n}: ${v(n)}`) }, [w, names])
const alone = await p.evaluate(names => { H.many = 0; const t = performance.now(); window.one = large().make(); names.forEach(n => one.get(n)); return performance.now() - t }, names), first = await print('one')
const helped = await p.evaluate(async names => { H.many = 2; let gap = 0, last = performance.now(), on = true; const beat = () => { const t = performance.now(); gap = Math.max(gap, t - last); last = t; if (on) setTimeout(beat, 0) }; beat(); const t = performance.now(); window.two = large().make(); await two.ready(...names); on = false; return { ms: performance.now() - t, gap, broken: H.broken, log: two.log.map(l => l.name) } }, names), second = await print('two')
ok('helpers make the same world', first.join() === second.join(), first.join() === second.join() ? '' : first.map((q, i) => q === second[i] ? '' : `${q} / ${second[i]}`).filter(Boolean).join(', ')); ok('nobody was missing', !helped.broken && names.every(n => helped.log.includes(n)), helped.log.join())
console.log(`     alone ${Math.round(alone)} ms, with two helpers ${Math.round(helped.ms)} ms, and the page never stood still for more than ${Math.round(helped.gap)} ms`)
const turned = await p.evaluate(async names => { const w = two.change({ wind: 100 }); await w.ready(...names); return w.log.filter(l => l.made).map(l => l.name) }, names); ok('a change makes only what hangs on it, with helpers as well', !turned.includes('height') && !turned.includes('water') && turned.includes('kind'), turned.join())
ok('lines that wait for each other are found', await p.evaluate(() => R.atlas().map('a', ({ b }) => b).map('b', ({ a }) => a).make().ready('a').then(() => false, e => e.code === 'E707')))
// #endregion
// #region card
// The islet of chapter 27 on the card: 256 × 256 points of the whole islet, and as many in a square of 5 meters at the edge of the wood. The card draws the word of each point as a color, and we read the colors back.
// The heights and the way to the brook come from tables, mixed as the card mixes them. It does so in steps of 1/256 of a square, so a point that lies within some millimeters of a border may get the word from the other side.
for (const [x0, z0, wide, what] of [[-40, -40, 80, 'the whole islet'], [-3.4, -15, 5, 'the edge of the wood']]) {
  const out = await p.evaluate(async ([x0, z0, wide]) => {
    const T = await import('/site/vendor/three.module.min.js'), { PAGED } = await import('/site/lib/charted.js'), { islet } = R, world = islet.make(), card = world.card('kind'), N = 256
    const { Charted } = await import('/site/lib/charted.js'), U = {}, own = { card, U, chart: {}, taken: null }; Charted.prototype.follow.call(own)
    const r = new T.WebGLRenderer(), to = new T.WebGLRenderTarget(N, N, { magFilter: T.NearestFilter, minFilter: T.NearestFilter }), scene = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;out vec4 o;const float ragged=0.;float noise(vec2 p){return 0.;}${PAGED(card)}void main(){float k=zone(vec2(${x0.toFixed(4)},${z0.toFixed(4)})+gl_FragCoord.xy/${N}.*${wide.toFixed(4)});o=vec4(k/255.,0.,0.,1.);}` })))
    r.setRenderTarget(to); r.render(scene, eye); const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(to, 0, 0, N, N, px); const error = r.getContext().getError(); r.dispose()
    const H = world.get('height'), B = world.get('brook'), rule = islet.lines.find(l => l.name === 'kind').rule, word = (x, z) => rule({ height: H.at(x, z), brook: B.at(x, z), drift: world.exact('drift', x, z) }); let other = 0, far = 0; const seen = new Set()
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) / N * wide, z = z0 + (j + .5) / N * wide, got = card.words[px[4 * (j * N + i)]]; seen.add(got); if (got === word(x, z)) continue; other++; let near = false; for (const a of [-.006, 0, .006]) for (const b of [-.006, 0, .006]) near ||= word(x + a, z + b) === got; if (!near) far++ }
    return { other, far, seen: [...seen], error }
  }, [x0, z0, wide])
  ok(`the card gives the word of the rule: ${what}`, !out.error && out.far === 0 && out.other < 300 && out.seen.length > 1, `${out.seen.join(', ')}; ${out.other} of 65,536 points lie closer than 6 mm to a border and got the other word${out.far ? `, and ${out.far} are wrong` : ''}`)
}
// #endregion
ok('no errors', !bad.length, bad.join(' | ')); await b.close(); s.close(); console.log(failed ? `${failed} failed` : 'melted: all fine'); process.exitCode = failed ? 1 : 0
