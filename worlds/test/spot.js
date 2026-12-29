// Runs in the browser: stands somewhere in the long world and draws it, without the page around it. For parts.mjs and shift.mjs.
// from: where the program is served. A test can serve several versions of it, each under a folder of its own, and each gets its own drawing context.
const far = { at: { x: 9999, y: 0, z: 9999 }, on: false }
// quick: for pictures. Only what stands near the stops is made, and only when it is needed. Do not measure speed with it: the first look at everything new takes longer.
export async function spot(from, stops, look = 'ink', { quick = false } = {}) {
  const get = p => import(from + p); await get('/lib/even.js')
  const [R, T, { Vast }, V, C, { LOOKS }, { watch }] = await Promise.all(['/lib/reverie.js', '/vendor/three.module.min.js', '/luma/vast.js', '/luma/valley.js', '/luma/cast.js', '/luma/looks.js', '/lib/watch.js'].map(get)); await R.compiler()
  const near = ({ at }) => !quick || stops.some(m => Math.hypot(V.wayAt(m).x - at[0], V.wayAt(m).z - at[1]) < 330)
  const stage = new Vast(R.place('Spore Reach').water(0, ({ aslant }) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({ hills: .55 }), { kinds: C.KINDS, table: C.TABLE, fixed: C.FIXED.filter(near), clear: C.clear, growth: C.growth })
  stage.settings.style = LOOKS[look]; if (!quick) for (const _ of stage.scenery.prepare()); stage.scenery.settle()
  for (const p of C.PLACES.filter(p => stops.some(m => Math.abs(p.meters - m) < 300))) stage.add(p.name, p.build(), p)
  const gl = R.Stage.card.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  return {
    R, T, V, stage, watch, gl, LOOKS,
    /** The head at a place of the way. ahead and aside: meters from there, in the direction of the way. turn: to the left, in radians. */
    head(m, { ahead = 0, aside = 0, turn = 0, tilt = -.08, up = 0 } = {}) {
      const at = V.wayAt(m), on = V.wayAt(m + 14), way = Math.atan2(at.x - on.x, at.z - on.z), x = at.x - ahead * Math.sin(way) + aside * Math.cos(way), z = at.z - ahead * Math.cos(way) - aside * Math.sin(way)
      return { position: new T.Vector3(x, stage.heights.at(at.x, at.z) + 1.65 + up, z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(tilt, way + turn, 0, 'YXZ')) }
    },
    /** Lets the land around this place grow, and everything there settle. */
    go(m, view, scale = 1) {
      if (!this.warm) { this.warm = true; if (!quick) this.go(m > 900 ? m - 700 : m + 700, view, scale); for (const p of stage.places.values()) { const { seen } = p; stage.setSeen(p, !seen); stage.setSeen(p, seen) } }      // the first step of a place puts all of it into the scene, also when it sleeps
      const at = V.wayAt(m), head = this.head(m)
      stage.sky = V.skyAt(at.part); for (let q = 23; q >= 0; q--) { const b = V.wayAt(Math.max(0, m - q * .9)); stage.step(b.x, b.z, 0) } while (!stage.grow(50, at.x, at.z))
      stage.hold(head, view, scale); for (let k = 0; k < 6; k++) { stage.lampsAt = -1e9; stage.tick(2 + k / 60, 1 / 60, far) } stage.sun(); stage.world(0); stage.world(1); return head
    },
    /**
     * Milliseconds on the graphics chip for each pass of `draw`, usually one eye. Gives a function that fetches the answer. Ask for it two pictures later: the chip
     * must always have something to do. If it waits for the processor in the middle of a picture, that time counts as well.
     */
    time(draw = () => stage.world(1)) {
      const all = []; let open = null
      const lap = name => { const was = open?.name ?? null; if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); open = null } if (name) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); all.push(open = { name, q }) } return was }
      watch.clock = { lap, tally() {}, sifted() {} }; lap('page'); draw(); lap(null); watch.clock = null; gl.flush()
      return async () => {
        const sum = { all: 0 }
        for (const { name, q } of all) { while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await new Promise(r => setTimeout(r, 0)); const v = gl.getParameter(ext.GPU_DISJOINT_EXT) ? NaN : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); sum[name] = (sum[name] ?? 0) + v; sum.all += v }
        return sum
      }
    },
  }
}
