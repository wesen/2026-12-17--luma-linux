// How many triangles does every plant and every single thing of the long world have in its three forms (near, farther away, far), and how many should it have? The heaviest first.
//   node test/weights.mjs [how many]      Needs Chrome. Nothing is measured, so other programs may run meanwhile.
import {open} from './browser.mjs'
const top = +(process.argv[2] ?? 30), b = await open({width: 640, height: 400})
try {
  console.log(await b.page.evaluate(async top => {
    const s = await (await import('/test/spot.js')).spot('', [28]), {scenery} = s.stage, rows = []; for (const n of Object.keys(scenery.kinds)) scenery.formsOf(n)
    for (const [n, list] of scenery.prepared) for (const v of list) { const k = scenery.kinds[n], big = k.layer === 'large' || k.layer === 'fixed', most = k.most ?? [k.layer === 'large' ? 34000 : 45000, big ? 9000 : 2600, big ? 2600 : 700], t = v.forms.map(f => f.bodies.reduce((n, b) => n + b.triangles, 0)); rows.push({ n: n + (list.length > 1 ? '/' + v.i : ''), lands: (k.lands ?? []).join('+'), t, most, r: v.radius, over: t.map((x, i) => x / most[i]) }) }
    rows.sort((a, b) => b.t[2] - a.t[2]); const line = r => r.n.padEnd(22) + r.lands.slice(0, 26).padEnd(27) + `${r.r.toFixed(1)} m`.padStart(8) + r.t.map((x, i) => `${String(x).padStart(9)} (${Math.round(r.most[i])})`.padEnd(20)).join('')
    return `${rows.length} forms. More than twice the limit: near ${rows.filter(r => r.over[0] > 2).length}, farther away ${rows.filter(r => r.over[1] > 2).length}, far ${rows.filter(r => r.over[2] > 2).length}\n` + 'name'.padEnd(22) + 'where'.padEnd(27) + 'radius'.padStart(8) + '   near (limit)        farther away        far\n' + rows.slice(0, top).map(line).join('\n')
  }, top))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 700), b.wrong) } finally { await b.close() }
process.exit()
