// Prepares the proposed kind on the merged library: node 07-kind.mjs PROBE/worlds
const {open} = await import(process.argv[2] + '/test/browser.mjs'), b = await open()
try { console.log(JSON.stringify(await b.page.evaluate(async () => {
  await import('/lib/even.js'); const R = await import('/lib/reverie.js'); await R.compiler(); const {understorey} = await import('/lib/understorey.js'), {Vast} = await import('/luma/vast.js'), out = {is: R.kindOf(understorey), gives: R.kindOf(understorey.cablegate())}
  for (const whole of [false, true]) { const s = new Vast(R.place('Spore Reach'), {kinds: {gate: {layer: 'large', variants: 1, palettes: ['Opal Shallows'], make: (i, d) => { const p = understorey.cablegate(); return whole ? p : p.detail(d) }}}, table: {}}); for (const _ of s.scenery.prepare()); out[whole ? 'whole' : 'reduced'] = s.scenery.prepared.get('gate')[0].forms.map(f => f.bodies.reduce((n, q) => n + q.triangles, 0)) }
  return out })), b.wrong) } catch (e) { console.log('FAILED', e.message.slice(0, 500)) } finally { await b.close() } process.exit()
