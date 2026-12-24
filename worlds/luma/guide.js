// What the wearer can read about the things of this world. The specimens come from the library's own field notes, the landmarks and a few others are described here.
import { notes } from '../lib/notes.js'

const LANDMARKS = {
  'The Turning Village': 'A wheel of some old machine. Two trees have grown around its axle and hold it, and people have hung their houses into it. It goes round slowly enough to step off.',
  'The Ship in the Trees': 'A lake was here. When it went away, trees grew under the ship, and lifted it. The anchor is still down.',
  'The Choir': 'Pairs of flowers that lean towards each other. When the wind comes from the water, each pair holds one note.',
  'The Needle’s Eye': 'Two trunks that began as one. Whoever stands behind it at the right hour sees the sun go through.',
  'The Nine-Minute Flower': 'A dry husk, as high as a house. Whoever waits for it sees it open. One of its leaves has fallen, and that is the way in.',
  'The Long Note': 'A horn as high as a tower, and strings from it to the ground. Nobody knows who has tied them. One is broken.',
}
const MORE = {
  medusa: ['Medusa', 'Small life', 'In still air, at night.', 'It weighs about as much as the air that it takes the place of. The threads taste the wind, and the bell closes when they find something in it.'],
  oldtree: ['Lantern tree', 'Old growth', 'Where many people have waited.', 'Everybody who passes leaves a lantern, and nobody takes one down.'],
  trumpet: ['Trumpet', 'Old growth', 'On dry ground, alone.', 'The stalk stores one rain. The mouth turns towards the next one, days before anybody else knows of it.'],
  glider: ['Glider', 'Small life', 'High above open land.', 'It does not land here. Look up for a while, and count how seldom it moves.'],
  fiddlehead: ['Fiddlehead', 'Old growth', 'In the shade, beside fallen wood.', 'Every leaf that it will ever have is already rolled up in it.'],
  lamp: ['Path lamp', 'Remains', 'Beside paths, and where paths have been.', 'Somebody planted these. They still bow to whoever they were waiting for.'],
  door: ['Arch', 'Remains', 'At the edge of each land, two of them.', 'On the other side the light is different. Walk through.'],
}
const ALIAS = { calf: 'coneback' }
/** The page about a thing: { id, title, group, lives, text }, or null. */
export function pageOf(name) {
  if (LANDMARKS[name]) return { id: name, title: name, group: 'Landmark', lives: '', text: LANDMARKS[name] }
  const id = ALIAS[name] ?? name, n = Object.hasOwn(notes, id) ? notes[id] : null
  if (n) return { id, title: n.title, group: n.group, lives: n.lives, text: n.text }
  if (!Object.hasOwn(MORE, id)) return null
  const [title, group, lives, text] = MORE[id]; return { id, title, group, lives, text }
}
/** Everything in a region that has a page, with the place and the size of the ball around it. Those that walk are asked again where they are. */
export function things(graph, boundsOf) {
  const all = []
  graph.each(node => {
    for (let up = node.up; up; up = up.up) if (up.thing_) { up.thing_.parts.push(node); return }
    const page = pageOf(node.name); if (!page) return
    node.thing_ = { page, node, parts: [node] }; all.push(node.thing_)
  })
  return all.map(({ page, node, parts }) => {
    let low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]
    for (const p of parts) { const b = boundsOf(p); if (b) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], b[k] - b[3]); high[k] = Math.max(high[k], b[k] + b[3]) } }
    const m = node.matrix, seen = low[0] < 1e9, middle = seen ? low.map((v, k) => (v + high[k]) / 2) : [m[12], m[13], m[14]], off = [middle[0] - m[12], middle[1] - m[13], middle[2] - m[14]]
    const tall = seen ? high[1] - low[1] : 1, wide = seen ? Math.max(high[0] - low[0], high[2] - low[2]) : 1
    for (const p of parts) delete p.thing_
    return { page, radius: Math.min(tall, wide) / 2 * .8 + Math.abs(tall - wide) * .1, tall, wide, get at() { const p = node.self?.at, q = node.matrix; return p ? [p.x, p.y + off[1], p.z] : [q[12] + off[0], q[13] + off[1], q[14] + off[2]] } }
  })
}
