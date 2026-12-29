// The hatch in the wall of an artist's room. crew.sh loads this before every node program in there (NODE_OPTIONS), and it does nothing, except for the tools that need a browser:
// they are not started in the room. An order goes to the folder DOOR, door.sh outside has it carried out on another computer, in a room that is just as locked, and the pictures and the words come back. If nobody stands at the hatch, the tool runs here as always.
import {existsSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {relative} from 'node:path'
const door = process.env.DOOR, args = process.argv.slice(2), tool = process.argv[1] ? relative(process.cwd(), process.argv[1]) : ''
if (door && /^studio\/(look|around|catalogue|foot|names|what)\.mjs$/.test(tool) && existsSync(door + '/open') && !args.some(a => ['--help', '-h', '--names', '--colors'].includes(a))) {
  const id = `${door}/${Date.now()}-${process.pid}`; writeFileSync(id + '.new', JSON.stringify([tool, ...args])); renameSync(id + '.new', id + '.order')
  const began = Date.now(), answered = () => existsSync(id + '.answer')
  while (!answered() && existsSync(door + '/open') && Date.now() - began < 280000) await new Promise(r => setTimeout(r, 120))
  if (answered()) { const said = readFileSync(id + '.answer', 'utf8'), code = +readFileSync(id + '.code', 'utf8'); for (const e of ['.answer', '.code']) rmSync(id + e, {force: true}); await new Promise(r => process.stdout.write(said, r)); process.exit(code) }
  rmSync(id + '.order', {force: true})
}
