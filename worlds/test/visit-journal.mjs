// A real HTTP and pose connection, with a disposable journal, as in page.mjs.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

const profile = process.argv[2] ?? 'base'
const root = new URL('..', import.meta.url).pathname
const port = 8900 + process.pid % 300 * 2
const kept = await mkdtemp(join(tmpdir(), 'visit-journal-'))
const bridge = spawn('python3', [root+'../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', root+'web',
  '--http-port', String(port), '--ws-port', String(port+1), '--keep', kept], {stdio:'ignore'})
let browser
try {
  browser = await chromium.launch({channel:'chrome', chromiumSandbox:true, args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
  const page = await browser.newPage({viewport:{width:1920,height:600}})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const ready = async name => {
    await page.waitForFunction(id => window.worlds?.land.name === id && worlds.land.stage.pairReady && worlds.status.tracking === 'steady',name,{timeout:60000})
    assert.equal(new URL(page.url()).searchParams.get('tune'),profile)
    assert.equal(await page.evaluate(()=>worlds.land.stage.pairs[0].borrowed),['reuse','fast'].includes(profile))
    console.log(name, await page.evaluate(()=>worlds.status))
  }
  const press = key => page.keyboard.press(key)
  for (let i=0; ; i++) {
    try { await page.goto('http://127.0.0.1:'+port+'/visit.html?tune='+encodeURIComponent(profile)+'&ws='+(port+1)); break }
    catch (error) { if (i > 40 || bridge.exitCode !== null) throw error; await page.waitForTimeout(100) }
  }
  await ready('book/valley28-4')
  await press('n')
  await page.waitForFunction(()=>worlds.mode==='write')
  await page.keyboard.type('At the water')
  await press('Enter')
  await page.waitForFunction(async()=> (await (await fetch('kept/journal.json')).json()).entries.length>0)
  const [note] = JSON.parse(await readFile(join(kept,'journal.json'),'utf8')).entries
  assert.equal(note.text,'At the water')
  await press('m')
  await page.waitForFunction(()=>worlds.mode==='menu')
  await page.evaluate(()=>{worlds.menu.chosen=0;worlds.menu.act('use')})
  await ready('book/game28-1')
  await press('j')
  await page.waitForFunction(()=>worlds.mode==='journal')
  await press('e')
  await ready('book/valley28-4')
  const body = await page.evaluate(()=>worlds.pilot.body)
  assert.deepEqual([body.x,body.z],[note.x,note.z])
  assert.deepEqual(errors,[])
  console.log('Next visit and journal return preserved the pose connection and restored the note location.')
} finally {
  bridge.kill('SIGINT')
  await browser?.close()
  await rm(kept,{recursive:true,force:true})
}
