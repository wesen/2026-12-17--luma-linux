// A hand test of this folder in another engine: the same file, only that its browser comes from othershot.mjs.
//   ENGINE=firefox|webkit node test/other.mjs hands27f.mjs why        what stands behind the name goes to the test. PAGE=/dist/index.html?paged#chapter-27, ROOT=/folder/with/dist, CORES=8
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url)), [, , name, ...given] = process.argv, page = process.env.PAGE ?? '/site/index.html', file = path.join(here, `.other-${process.pid}-${name}`)
let text = fs.readFileSync(path.join(here, name), 'utf8').replace(/from '\.\/shot\.mjs'/, "from './othershot.mjs'")
// Where a test names its page itself, it gets the one that has been asked for.
text = text.replace(/url \+ '\/site\/index\.html'/g, `url + ${JSON.stringify(page)}`)
fs.writeFileSync(file, text); process.on('exit', () => { try { fs.unlinkSync(file) } catch {} })
process.argv = [process.argv[0], path.join(here, name), ...given]
await import(pathToFileURL(file).href)
