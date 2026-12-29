// What does a piece of a shader cost? Draws the long world with one piece after another left out of the programs of the graphics chip. All versions take turns,
// so whatever else the computer does slows down all of them, and only the differences count. Do not run it beside anything else that draws.
//   node test/parts.mjs pieces meters [meters…]      pieces: names from PIECES, with commas. A plus joins two. Needs Chrome.
//   ROUNDS=20: how often each version draws. SCALE=.5: the size of the pictures. LOOK=paint: another look.
import {open} from './browser.mjs'
export const PIECES = {
  usual: [],
  contacts: [/for\(int i=0;i<12;i\+\+\)\{float r=\(float\(i\)\+\.6\)/, 'for(int i=0;i<0;i++){float r=(float(i)+.6)'],              // the dark corners
  outlines: [/if\(!sky\)for\(int i=0;i<8;i\+\+\)\{/, 'for(int i=0;i<0;i++){'],
  strokes: [/if\(pen\.z>\.0\)\{/, 'if(pen.z>9.){'],                                                                                  // the strokes, where they are printed
  ruled: [/float round_=way==4\.\?0\.:ruled\(u,fu,w,fw\)/, 'float round_=.5+.001*u*fu*w*fw'],             // the strokes, where they are computed
  shade: [/float sun=sunlit\(vP,n\);/, 'float sun=1.;'],                                                                             // the shadows of the sun
  lamps: [/for\(int i=0;i<12;i\+\+\)\{vec3 d=lamps/, 'for(int i=0;i<0;i++){vec3 d=lamps'],
  // Work that is skipped where nobody sees its result, done everywhere again. If a version without a skip is faster, the skip has to go.
  rock_: [/if\(bare>0\.\)\{float/, '{float'],
  trail_: [/if\(walked>\.05\)\{/, '{'],
  ruled_: [/round_=way==4\.\?0\.:ruled\(u,fu,w,fw\),along_=way==4\.\|\|way==5\.\?ruled\(w,fw,u,fu\):0\./, 'round_=ruled(u,fu,w,fw),along_=ruled(w,fw,u,fu)'],
  hills_: [/if\(in_<=0\.&&e>1\.3\*steep\+\.014\)continue;/, ''],
  sky_: [/if\(!sky\)for\(/, 'for('],
  steps: [/if\(tread>\.01&&far_<26\.\)/, 'if(tread>99.)'],                                                                           // the footprints of the wearer
  edge: [/\{ float side_=2\.[\s\S]*?-\.42\); \}/, ''],                                                                               // tufts of grass over the edge of the trail
  stones: [/if\(r>\.80\)\{/, 'if(r>9.){'],                                                                                           // small stones that lie on it
  slabs: [/if\(vPace\.y<-\.01&&abs\(off\)<2\.4\)/, 'if(vPace.y<-99.)'],                                                               // the path of flat stones
  boards: [/if\(planks&&abs\(off\)<1\.4\)/, 'if(false)'],                                                                              // the walk of boards
  rings: [/float ring_=0\.;for\(int i=0;i<10;i\+\+\)/, 'float ring_=0.;for(int i=0;i<0;i++)'],                                          // rings on the water
  noise: [/float noise\(vec2 p\)\{[^}]*\}/g, 'float noise(vec2 p){return .5+.1*p.x*0.;}'],
  hashes: [/uniform sampler2D numbers;float noise\(vec2 p\)\{[^}]*\}/g, 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}'],      // random numbers worked out as in the library, and not read from the table
  hills: [/for\(int i=0;i<3;i\+\+\)\{float k=float\(i\);\n      float some/, 'for(int i=0;i<0;i++){float k=float(i);\n      float some'],     // the rows of hills at the horizon
  clouds: [/float b=fbm\(st\*vec2\(\.55,2\.3\)\+vec2\(w,0\.\)\)\+\.35\*noise\(st\*vec2\(3\.,11\.\)\+w\*4\.\);/, 'float b=0.;'],
  shading: [/if\(abs\(mirror-1\.\)<\.5&&vP\.y<waterY-\.02\|\|mirror>1\.5&&vP\.y>waterY\+\.02\)discard;      \/\/ seen/, 'if(mirror<9.){outColor=vec4(vTint,0.);outShape=vec4(0.,0.,vData.x,-(viewMatrix*vec4(vP,1.)).z);outHint=vec4(0.);return;}//'],      // all of what makes a color out of a surface
  whole: [/ivec2 m=ivec2\(clamp\(xy\+vec2\(cos\(a\),sin\(a\)\)\*r\*reach\*vec2\(size\.y\/size\.x,1\.\),0\.,\.9999\)\*vec2\(textureSize\(small,0\)\)\);vec3 q=where\([^;]*;/, 'vec2 u=xy+vec2(cos(a),sin(a))*r*reach*vec2(size.y/size.x,1.);vec3 q=where(u,texture(shapes,u).w)-p;'],      // the dark corners ask the full picture of distances, and no small one is made
  blind: 'blind',                                                                                                                    // no distances are collected for carrying the picture
  half: 'half',                                                                                                                      // directions and distances with 16 bits for each number, not 32
}
const [pieces = 'usual', ...stops] = process.argv.slice(2), names = ['usual', ...pieces.split(',').filter(n => n !== 'usual')], rounds = +(process.env.ROUNDS ?? 16), scale = +(process.env.SCALE ?? .5), bench = await open({width: 1920, height: 600})
bench.page.on('console', m => process.env.LOUD && console.log('    ' + m.text().slice(0, 200)))
try {
  const plan = names.map(n => ({name: n, half: n.includes('half'), whole: n.includes('whole'), blind: n.includes('blind'), text: n.split('+').map(p => PIECES[p]).filter(p => Array.isArray(p) && p.length).map(([was, now]) => [was.source, was.flags, now])}))
  await bench.page.evaluate(async ([stops, plan, look]) => {
    const { spot } = await import('/test/spot.js'), T = await import('/vendor/three.module.min.js'), known = new Set(), met = new Set(); let now = plan[0]
    // Three.js keeps every program that a material had, by this key. So going back to a version costs nothing.
    T.ShaderMaterial.prototype.customProgramCacheKey = function () { return now.name }
    T.ShaderMaterial.prototype.onBeforeCompile = function (shader) { known.add(this); for (const [was, flags, to] of now.text) { const old = shader.fragmentShader; shader.fragmentShader = old.replace(new RegExp(was, flags), to); if (old !== shader.fragmentShader) met.add(now.name + was) } }
    const one = window.one = await spot('', stops, look)
    const kind = Object.getPrototypeOf(one.stage), above = Object.getPrototypeOf(kind)
    window.use = version => { now = version; one.stage.outline = version.whole ? above.outline : kind.outline; one.stage.ask = version.blind ? function (m, ...rest) { if (m !== this.nearest) kind.ask.call(this, m, ...rest) } : kind.ask; for (const m of known) m.needsUpdate = true; const { shapes = null } = {}, [, t] = one.stage.drawn?.B.main.texture ?? []; const type = version.half ? T.HalfFloatType : T.FloatType; if (t && t.type !== type) { one.stage.drawn.B.main.dispose(); t.type = type } }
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
