// The look of Ninety-Nine: would the card take its programs? No browser, three seconds: node checks/ninetynine.mjs
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { check } from '../test/glsl.mjs'
import { WORDS } from '../site/lib/stage.js'
import { ninetynine, oxenAt, rainAt } from '../site/lib/ninetynine.js'
import { seenLand, colored } from '../site/lib/charted.js'
import { dressed } from '../site/lib/planted.js'
import { SOILS, ROCKS } from '../site/lib/soils.js'
import { engrave, onlyMarks, pruned } from '../site/lib/press.js'

const kit = ninetynine({ seed: 1 }), rework = t => kit.shared(t), bare = kit.surface(rework(WORDS.SURFACE.replace('uniform mat4 sunView,viewMatrix;', 'uniform mat4 sunView;'))), needs = (soils, rocks) => ({ whole: true, needs: { soils: new Set(soils.map(s => SOILS[s].way)), rocks: new Set(rocks.map(r => ROCKS[r].way)) } })
for (const words of ['T_=A_*(', ',A_=', 'lampSum+=lamps[i].w', '.0004),red_*dye_)']) assert(bare.includes(words), `the surface has lost '${words}': somebody has changed the text in which the look puts it`)
kit.vault.build({}, {}, rework(WORDS.SHARED)); const hills = kit.vault.mesh.material
const list = { surface: bare, parts: pruned(colored(onlyMarks(bare, kit.worn.parts), { first: 'region_=floor(vData.x);' })), land: seenLand(bare, needs(['wetland', 'pebbles', 'tufts'], ['beds'])), plants: dressed(bare, { regions: true, whole: true, marks: kit.worn.casts }), 'a crowd': pruned(onlyMarks(colored(bare, { first: 'region_=floor(vData.x);' }), [0])), water: kit.water(rework(WORDS.WATER.replace('uniform mat4 mirrorView,viewMatrix;', 'uniform mat4 mirrorView;'))), hills: hills.fragmentShader, ink: kit.ink(rework(WORDS.SHARED)).replace('//PEN', () => 'uniform mat3 world;' + engrave(kit.press).pen.text), eyes: kit.sight }
const wrong = Object.entries(list).flatMap(([name, text]) => check(text, { name })).concat(check(hills.vertexShader, { name: 'corners of the hills', vertex: true }))
assert.equal(wrong.length, 0, `the card would refuse this:\n${wrong.slice(0, 14).join('\n')}`)
assert(oxenAt(2) === 0 && oxenAt(4) === 1 && oxenAt(6) === 0); assert(rainAt(2) === 1 && rainAt(12) === 0)
console.log(`${Object.keys(list).length + 1} programs, the longest has ${Math.max(...Object.values(list).map(t => t.length)).toLocaleString('en-US')} letters`)
