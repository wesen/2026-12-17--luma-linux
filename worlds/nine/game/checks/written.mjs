// The programs that the field guide prints in the packed book are, letter by letter, the ones that it prints in the project, and those run (checks/guide.mjs). After node pack.mjs: node checks/written.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
if (!fs.existsSync('dist/lib/notes.js')) { console.log('written: nothing is packed here'); process.exit(0) }
await import('../site/lib/reverie.js'); const own = await import('../site/lib/notes.js'), packed = await import('../dist/lib/notes.js'), names = Object.keys(own.notes)
assert(names.length > 40); for (const name of names) assert.equal(packed.code(name, {}), own.code(name, {}), `${name} is printed differently in the packed book`)
console.log(`written: ${names.length} specimens, and each of them is printed as its author has written it`)
