// Every tool of the studio says what it can do: --help prints the comment on top of its file. An option that is not mentioned there is a mistake, and nothing happens.
// (Somebody once asked the catalogue for --help, and got a folder with this name and 217 pictures in it.)
import {readFileSync} from 'node:fs'
const lines = readFileSync(process.argv[1], 'utf8').split('\n'), head = lines.slice(0, lines.findIndex(l => !l.startsWith('//'))).map(l => l.replace(/^\/\/ ?/, '')).join('\n'), asked = process.argv.slice(2)
if (asked.includes('--help') || asked.includes('-h')) { console.log(head); process.exit() }
const known = new Set(head.match(/--[a-z]+/g)), odd = asked.find(a => /^--[a-z]+$/.test(a) && !known.has(a))
if (odd) { console.error(`There is no option ${odd}.${known.size ? ` There are: ${[...known].join(', ')}.` : ''}\n\n${head}`); process.exit(1) }
