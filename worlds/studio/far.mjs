// Loaded by studio/far.sh on the other computer, before the tool itself: Chrome is not installed there, but lies in the mirrored folder.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
const executablePath = resolve(import.meta.dirname, '../../.tools/chrome/chrome'), more = (process.env.CHROME_ARGS ?? '').split(' ').filter(Boolean)
const {launch, launchPersistentContext} = chromium, there = ({channel, ...o} = {}) => ({...o, executablePath, args: [...o.args ?? [], ...more]})
chromium.launch = o => launch.call(chromium, there(o)); chromium.launchPersistentContext = (dir, o) => launchPersistentContext.call(chromium, dir, there(o))
