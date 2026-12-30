// Pictures of the drawings in lines of one chapter, for the reader's package: node test/drawings.mjs 9
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 1000 } })
await p.goto(url + '/site/index.html?paged#chapter-' + process.argv[2]); await p.waitForTimeout(2500)
for (const f of await p.$$(`#chapter-${process.argv[2]} figure.drawing`)) { const id = await f.evaluate(e => e.id); await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await f.screenshot({ path: `shots/drawing-${id}.png` }); console.log(id) }
await b.close(); s.close()
