// The hatch in the wall of an artist's room. crew.sh loads this before every node program in there (NODE_OPTIONS), and it does two things.
// First, a message from the art director (crew.sh tell) stops every tool of the studio until there is an answer. Not everybody takes their pictures with round.sh, and whoever does not would never hear it.
// Second, tools that need a browser are not started in the room. An order goes to the folder DOOR, door.sh outside has it carried out on another computer, in a room that is just as locked, and the pictures and the words come back. If nobody stands at the hatch, the tool runs here as always.
import {existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {relative} from 'node:path'
const door = process.env.DOOR, args = process.argv.slice(2), tool = process.argv[1] ? relative(process.cwd(), process.argv[1]) : ''
const letters = new URL('../../persona/messages/', import.meta.url).pathname, unread = /^studio\/.*\.mjs$/.test(tool) && !process.env.IN_ROUND && existsSync(letters) ? readdirSync(letters).filter(f => f.endsWith('.txt')).sort() : []
if (unread.length) { await new Promise(r => process.stdout.write(`THE ART DIRECTOR HAS WRITTEN TO YOU, and this command was not carried out. ${unread.map(f => `"${readFileSync(letters + f, 'utf8').replace(/\s+/g, ' ').trim()}"`).join(' And then: ')} -> First answer: studio/round.sh --heard "what I make of it, and what I will do now". Then go on.\n`, r)); process.exit(1) }
if (door && /^studio\/(look|around|catalogue|foot|names|what|hear)\.mjs$/.test(tool) && existsSync(door + '/open') && !args.some(a => ['--help', '-h', '--names', '--colors'].includes(a))) {
  const id = `${door}/${Date.now()}-${process.pid}`; writeFileSync(id + '.new', JSON.stringify([tool, ...args])); renameSync(id + '.new', id + '.order')
  const began = Date.now(), answered = () => existsSync(id + '.answer')
  while (!answered() && existsSync(door + '/open') && Date.now() - began < 280000) await new Promise(r => setTimeout(r, 120))
  if (answered()) { const said = readFileSync(id + '.answer', 'utf8'), code = +readFileSync(id + '.code', 'utf8'); for (const e of ['.answer', '.code']) rmSync(id + e, {force: true}); await new Promise(r => process.stdout.write(said, r)); process.exit(code) }
  rmSync(id + '.order', {force: true})
}
