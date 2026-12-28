// The whole long way in the page, with a simulated head, much faster than anybody can run: does the land keep up, does everything happen in order, and do notes,
// the journal and the remembered place work?      Needs Chrome. Build the page first.
//   node test/journey.mjs folder-of-the-page from to [folder for pictures]      a part of the way, in meters. Three parts can run at the same time.
//   node test/journey.mjs folder-of-the-page note                               leaves a note, opens the page again, and looks for it. Then goes to a place in the six lands with the journal, and back to the note
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [web, from = '0', to = '99999', out] = process.argv.slice(2), noted = from === 'note', root = new URL('..', import.meta.url).pathname, kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 8900 + process.pid % 300 * 2; if (out) await mkdir(out, {recursive: true})
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']}); let failed = true
try {
  const page = await browser.newPage({viewport: {width: 1920, height: 600}}), wrong = [], get = (f, v) => page.evaluate(f, v)
  page.on('pageerror', e => wrong.push(e.stack?.slice(0, 500) ?? e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall|404/.test(m.text())) wrong.push(m.text().slice(0, 400)) })
  const open = async (at = '') => {
    for (let i = 0; ; i++) try { await page.goto(`http://127.0.0.1:${port}/long.html?ws=${port + 1}${at}`); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, {timeout: 45000}).catch(e => { throw Error(wrong.join('\n') || e.message) })
  }
  if (noted) await open('&at=1200'); else {
  await open(+from ? '&at=' + from : '')
  // Along the way, 3 m at each world, for 50 seconds at most. The story and everything else goes on by itself.
  const got = await get(async to => {
    const w = window.worlds, {pilot, land} = w, {spotAt} = w, seen = {phases: [], titles: [], things: new Set(), bare: 0, longest: 0, steps: 0, awake: new Set()}; let m = land.moment.meters, last = performance.now(), before = 0; const began = last, end = Math.min(to, 3666)
    for (;;) {
      await new Promise(r => requestAnimationFrame(r)); const now = performance.now(); seen.longest = Math.max(seen.longest, now - last); last = now; if (land.clock === before) continue; before = land.clock; seen.steps++
      const {phase} = land.story, waits = phase === 'asleep' || land.story.tall.bends > 0 && phase === 'leads'; if (seen.phases.at(-1) !== phase) seen.phases.push(phase)
      const says = w.signs.now?.title || w.signs.now?.text || null; if (says && seen.titles.at(-1) !== says) seen.titles.push(says); for (const t of land.things) seen.things.add(t.page.title); for (const [n, h] of land.stage.homes ?? []) if (h.awake) seen.awake.add(n)
      if (!land.stage.land.children.length) seen.bare++
      if (!waits || m < 8) m += 3; if (m > end || now - began > 50000) break; const s = spotAt(m); pilot.place(s.x, s.z, s.turn, land.ground)
    }
    return {...seen, came: m > end, seconds: Math.round((performance.now() - began) / 1000), things: [...seen.things], awake: [...seen.awake], meters: land.moment.meters, memory: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6), sound: w.speaker?.state, fps: w.status.fps}
  }, +to)
  console.log(`${from} to ${Math.round(got.meters)} m in ${got.steps} steps and ${got.seconds} s, longest pause ${Math.round(got.longest)} ms, ${got.memory} MB, sound ${got.sound}`); console.log('phases: ' + got.phases.join(', ')); console.log('titles: ' + got.titles.join(' | ')); console.log(`${got.things.length} different things could be looked at: ${got.things.join(', ')}`)
  assert.ok(got.came, 'it did not get to the end in time'); assert.equal(got.bare, 0, 'there was no ground'); assert.ok(got.things.length > 12)
  if (out) await page.screenshot({path: `${out}/end-${to}.jpg`, type: 'jpeg', quality: 86, clip: {x: 0, y: 0, width: 960, height: 600}})
  }
  // A note here, and back to it after the page was opened again.
  if (noted) {
  await page.keyboard.press('n'); await page.keyboard.type('We were here.'); await page.keyboard.press('Enter'); await page.waitForTimeout(400); const here = await get(() => ({x: window.worlds.pilot.body.x, z: window.worlds.pilot.body.z}))
  await page.waitForTimeout(2500); await open(); const again = await get(() => ({x: window.worlds.pilot.body.x, z: window.worlds.pilot.body.z, notes: window.worlds.journal.pages.filter(p => p.kind === 'note').length}))
  assert.ok(Math.hypot(again.x - here.x, again.z - here.z) < 3, `opened again ${Math.hypot(again.x - here.x, again.z - here.z).toFixed(1)} m away`); assert.equal(again.notes, 1)
  // The journal leads into the other world, to the place of the entry, and not to where one was there the last time.
  const place = {region: 'night', x: -11, z: 9.5, turn: 1.2}, ready = () => page.waitForFunction(() => window.worlds?.land?.stage.pairReady && !window.worlds.coming, null, {timeout: 60000}), where = () => get(() => ({page: location.pathname, search: location.search, name: window.worlds.land.name, x: window.worlds.pilot.body.x, z: window.worlds.pilot.body.z}))
  const follow = async file => { await page.keyboard.press('j'); await page.waitForTimeout(300); const steps = await get(() => window.worlds.journal.pages.findIndex(e => e.kind === 'note' && e.region !== undefined && !window.worlds.ORDER.includes(e.region))); assert.ok(steps >= 0, 'the journal has no entry of the other world'); for (let i = 0; i < steps; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150) } await Promise.all([page.waitForURL('**/' + file + '*', {timeout: 30000}), page.keyboard.press('e')]); await ready(); return where() }
  await get(async p => { await window.worlds.journal.add({kind: 'note', when: '2026-12-24T12:00:00', ...p, text: 'Over there.'}) }, place); await page.waitForTimeout(500)
  const over = await follow('index.html'); assert.equal(over.name, place.region); assert.ok(Math.hypot(over.x - place.x, over.z - place.z) < 1.5, `came out ${Math.hypot(over.x - place.x, over.z - place.z).toFixed(1)} m away in the six lands`); assert.ok(!/region|turn/.test(over.search), 'the place is still in the address: ' + over.search)
  const back = await follow('long.html'); assert.ok(Math.hypot(back.x - here.x, back.z - here.z) < 3, `came out ${Math.hypot(back.x - here.x, back.z - here.z).toFixed(1)} m away in the long world`)
  }
  assert.deepEqual([...new Set(wrong)], []); failed = false; console.log(noted ? 'The note is still there, and so is the place. The journal leads into the other world and back.' : 'This part of the way works.')
} catch (e) { console.log('FAILED', String(e.stack ?? e).slice(0, 1500)) } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit(failed ? 1 : 0)
