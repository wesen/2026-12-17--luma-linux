// Loaded by studio/far.sh on the other computer, before the tool itself: Chrome is not installed there, but lies in the mirrored folder. Firefox gets a screen of its own that nobody sees (screen.sh).
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {chromium, firefox, webkit} from 'playwright-core'
const tools = resolve(import.meta.dirname, '../../.tools'), executablePath = `${tools}/chrome/chrome`, more = (process.env.CHROME_ARGS ?? '').split(' ').filter(Boolean)
const {launch, launchPersistentContext} = chromium, there = ({channel, ...o} = {}) => ({...o, executablePath, args: [...o.args ?? [], ...more]})
chromium.launch = o => launch.call(chromium, there(o)); chromium.launchPersistentContext = (dir, o) => launchPersistentContext.call(chromium, dir, there(o))

const opens = firefox.launch, wayland = `${tools}/egl-wayland/usr`
firefox.launch = async (o = {}) => {
  if (!existsSync(wayland)) throw Error('Firefox is not ready on this computer yet. Run once: studio/far.sh setup')
  const screen = spawn(resolve(import.meta.dirname, 'screen.sh'), {stdio: ['pipe', 'pipe', 'inherit']}), folder = await new Promise((done, no) => { createInterface({input: screen.stdout}).once('line', done); screen.once('exit', () => no(Error('There is no screen for Firefox'))) })
  const env = {...process.env, ...o.env, XDG_RUNTIME_DIR: folder, WAYLAND_DISPLAY: 'nine-0', MOZ_ENABLE_WAYLAND: '1', __EGL_EXTERNAL_PLATFORM_CONFIG_DIRS: `${wayland}/share/egl/egl_external_platform.d`, LD_LIBRARY_PATH: `${wayland}/lib/x86_64-linux-gnu`}; delete env.DISPLAY
  const ends = () => new Promise(done => { screen.exitCode === null ? screen.once('exit', done) : done(); screen.stdin.end() })
  // Its list of graphics cards does not know a screen like this one.
  try { const browser = await opens.call(firefox, {...o, headless: false, env, firefoxUserPrefs: {'webgl.force-enabled': true, ...o.firefoxUserPrefs}}), {close} = browser; browser.close = async (...a) => { try { await close.apply(browser, a) } finally { await ends() } }; return browser } catch (e) { await ends(); throw e }
}

// WebKit is what Safari is made of. Here it draws with the processor, about one picture in a second. It would ask the system for libraries that far.sh setup has put into its own folder, so it does not ask.
const starts = webkit.launch; webkit.launch = o => { process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1'; return starts.call(webkit, o) }
