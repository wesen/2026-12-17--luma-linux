// What does a piece of a shader cost? Draws the long world with one piece after another left out of the programs of the graphics chip. All versions take turns,
// so whatever else the computer does slows down all of them, and only the differences count. Do not run it beside anything else that draws.
//   node test/parts.mjs pieces meters [meters…]      pieces: names from PIECES, with commas. A plus joins two. Needs Chrome.
//   ROUNDS=20: how often each version draws. SCALE=.5: the size of the pictures. LOOK=paint: another look.
import {open} from './browser.mjs'
export const PIECES = {
  usual: [],
  contacts: [/for\(int i=0;i<12;i\+\+\)\{float r=\(float\(i\)\+\.6\)/, 'for(int i=0;i<0;i++){float r=(float(i)+.6)'],              // the dark corners
  outlines: [/for\(int i=0;i<8;i\+\+\)\{\n    float a=float\(i\)\*\.7854/, 'for(int i=0;i<0;i++){\n    float a=float(i)*.7854'],
  strokes: [/if\(pen\.z>\.0\)\{/, 'if(pen.z>9.){'],                                                                                  // the strokes, where they are printed
  ruled: [/float round_=ruled\(u,fu,w,fw\),along_=ruled\(w,fw,u,fu\)/, 'float round_=.5+.001*u*fu*w*fw,along_=round_'],             // the strokes, where they are computed
  shade: [/float sun=sunlit\(vP,n\);/, 'float sun=1.;'],                                                                             // the shadows of the sun
  lamps: [/for\(int i=0;i<12;i\+\+\)\{vec3 d=lamps/, 'for(int i=0;i<0;i++){vec3 d=lamps'],
  steps: [/if\(tread>\.01&&far_<26\.\)/, 'if(tread>99.)'],                                                                           // the footprints of the wearer
  noise: [/float noise\(vec2 p\)\{[^}]*\}/g, 'float noise(vec2 p){return .5+.1*p.x*0.;}'],
  hills: [/for\(int i=0;i<3;i\+\+\)\{float k=float\(i\);\n      float top/, 'for(int i=0;i<0;i++){float k=float(i);\n      float top'],     // the rows of hills at the horizon
  clouds: [/float b=fbm\(st\*vec2\(\.55,2\.3\)\+vec2\(w,0\.\)\)\+\.35\*noise\(st\*vec2\(3\.,11\.\)\+w\*4\.\);/, 'float b=.3;'],
  shading: [/if\(abs\(mirror-1\.\)<\.5&&vP\.y<waterY-\.02\|\|mirror>1\.5&&vP\.y>waterY\+\.02\)discard;      \/\/ seen/, 'if(mirror<9.){outColor=vec4(vTint,0.);outShape=vec4(0.,0.,vData.x,-(viewMatrix*vec4(vP,1.)).z);outHint=vec4(0.);return;}//'],      // all of what makes a color out of a surface
  half: 'half',                                                                                                                      // directions and distances with 16 bits for each number, not 32
}
const [pieces = 'usual', ...stops] = process.argv.slice(2), names = ['usual', ...pieces.split(',').filter(n => n !== 'usual')], rounds = +(process.env.ROUNDS ?? 16), scale = +(process.env.SCALE ?? .5), bench = await open({width: 1920, height: 600})
bench.page.on('console', m => process.env.LOUD && console.log('    ' + m.text().slice(0, 200)))
try {
  const plan = names.map(n => ({name: n, half: n.includes('half'), text: n.split('+').map(p => PIECES[p]).filter(p => Array.isArray(p) && p.length).map(([was, now]) => [was.source, was.flags, now])}))
  await bench.page.evaluate(async ([stops, plan, look]) => {
    const { spot } = await import('/test/spot.js'), T = await import('/vendor/three.module.min.js'), known = new Set(), met = new Set(); let now = plan[0]
    // Three.js keeps every program that a material had, by this key. So going back to a version costs nothing.
    T.ShaderMaterial.prototype.customProgramCacheKey = function () { return now.name }
    T.ShaderMaterial.prototype.onBeforeCompile = function (shader) { known.add(this); for (const [was, flags, to] of now.text) { const old = shader.fragmentShader; shader.fragmentShader = old.replace(new RegExp(was, flags), to); if (old !== shader.fragmentShader) met.add(now.name + was) } }
    const one = window.one = await spot('', stops, look)
    window.use = version => { now = version; for (const m of known) m.needsUpdate = true; const { shapes = null } = {}, [, t] = one.stage.drawn?.B.main.texture ?? []; const type = version.half ? T.HalfFloatType : T.FloatType; if (t && t.type !== type) { one.stage.drawn.B.main.dispose(); t.type = type } }
    window.unmet = () => plan.flatMap(p => p.text.filter(([was]) => !met.has(p.name + was)).map(() => p.name))
  }, [stops.map(Number), plan, process.env.LOOK ?? 'ink'])
  for (const m of stops.map(Number)) {
    const rows = await bench.page.evaluate(async ([m, plan, rounds, scale]) => {
      const { one, use, unmet } = window, view = { width: 1920, height: 1200, ipd: .063, x: 0, y: 0 }, got = {}; use(plan[0]); one.go(m, view, scale)
      for (const p of plan) { use(p); await one.time()() } const line = [], take = async () => { const [name, answer] = line.shift(), t = await answer(); for (const k in t) ((got[name] ??= {})[k] ??= []).push(t[k]) }
      for (let r = 0; r < rounds; r++) for (const p of r % 2 ? plan : [...plan].reverse()) { use(p); one.stage.world(0); one.stage.world(1); line.push([p.name, one.time()]); if (line.length > 1) await take() } while (line.length) await take()
      const low = v => v.filter(Number.isFinite).sort((a, b) => a - b)[Math.floor(v.length * .2)], { w, h } = one.stage.held_, lost = unmet(), base = got[plan[0].name]
      return [...lost.length ? ['  NOT FOUND in any program: ' + lost.join(', ')] : [], `${m} m, ${w} x ${h}`, ...plan.map(({ name: n }) => '  ' + n.padEnd(24) + ['all', 'scene', 'glow', 'lines', 'print'].map(k => `${k} ${low(got[n][k] ?? [0])?.toFixed(2).padStart(5)}`).join('   ') + `   saves: scene ${(low(base.scene) - low(got[n].scene)).toFixed(2).padStart(5)}, lines ${(low(base.lines) - low(got[n].lines)).toFixed(2).padStart(5)}`)]
    }, [m, plan, rounds, scale]); console.log(rows.join('\n'))
  }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
