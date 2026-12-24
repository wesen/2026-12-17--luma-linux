// What the wearer can read about the things of this world. The specimens come from the library's own field notes, the landmarks and a few others are described here.
import { notes } from '../lib/notes.js'

const LANDMARKS = {
  'The Turning Village': 'A wheel of some old machine. Two trees have grown around its axle and hold it, and people have hung their houses into it. It goes round slowly enough to step off.',
  'The Ship in the Trees': 'A lake was here. When it went away, trees grew under the ship, and lifted it. The anchor is still down.',
  'The Choir': 'Pairs of flowers that lean towards each other. When the wind comes from the water, each pair holds one note.',
  'The Needle’s Eye': 'Two trunks that began as one. Whoever stands behind it at the right hour sees the sun go through.',
  'The Nine-Minute Flower': 'A dry husk, as high as a house. Whoever waits for it sees it open. One of its leaves has fallen, and that is the way in.',
  'The Long Note': 'A horn as high as a tower, and strings from it to the ground. Nobody knows who has tied them. One is broken.',
  'Thirty Doors': 'A shell stands on its mouth where the sea has gone. Every turn of it is a street, and people live on the third floor of a snail. All the doors are open, because nobody here has ever had a reason to close one.',
  'The Two': 'Two that lay down here, one against the other. That was before the forest. They still breathe, and when one of them stops for a moment, the other one waits.',
  'The Garden on Nine Ropes': 'A float has lifted a piece of the meadow out of the ground. Somebody tied it down before it was gone, with nine ropes, because eight were not enough. The garden goes on up there, and what falls down takes root.',
}
const MORE = {
  medusa: ['Medusa', 'Small life', 'In still air, at night.', 'It weighs about as much as the air that it takes the place of. The threads taste the wind, and the bell closes when they find something in it.'],
  oldtree: ['Lantern tree', 'Old growth', 'Where many people have waited.', 'Everybody who passes leaves a lantern, and nobody takes one down.'],
  trumpet: ['Trumpet', 'Old growth', 'On dry ground, alone.', 'The stalk stores one rain. The mouth turns towards the next one, days before anybody else knows of it.'],
  glider: ['Glider', 'Small life', 'High above open land.', 'It does not land here. Look up for a while, and count how seldom it moves.'],
  fiddlehead: ['Fiddlehead', 'Old growth', 'In the shade, beside fallen wood.', 'Every leaf that it will ever have is already rolled up in it.'],
  lamp: ['Path lamp', 'Remains', 'Beside paths, and where paths have been.', 'Somebody planted these. They still bow to whoever they were waiting for.'],
  wick: ['The small one with the lamp', 'Small life', 'Beside you.', 'Its lamp goes on when it is not alone. Nobody has taught it that. It runs ahead and waits at the next bend, and when you come it looks as if it had just stopped there by chance.'],
  snuffer: ['The tall one', 'Giants', 'In narrow places, where no light comes.', 'It cannot bear lights. It does not hate them. They hurt it, as a loud voice hurts somebody who has not slept. It puts its bell over each, quite gently, and waits until it is dark. Then it goes on.'],
  wanderer: ['The three who went ahead', 'By the sea', 'Around the fire.', 'The oldest, the youngest, and the one who writes. They have moved over, so there is room for one more. The soup is still warm.'],
  hill: ['A round hill', 'On the horizon', 'Always in the direction of the sea.', 'It has been there since this morning. However far one walks, it looks just as large. Five trees stand on it. The oldest of us remembers six.'],
  porter: ['Porter', 'Giants', 'On old roads.', 'It carries what a family owns, from one season to the next. Nobody drives it. It knows the way, and the family walks behind. This family must be slow.'],
  'small porter': ['Young porter', 'Giants', 'Behind its mother.', 'It carries nothing yet. It practices. Yesterday it was a stone, today it is a cup.'],
  ferry: ['Ferry', 'Old machines', 'Where the water was deep.', 'It carried people over the lake. Then the lake went away, and it lay down where it was and slept for so long that a tree stands on its deck. It still gets up when a guest comes. Nobody has told it that one can walk now.'],
  tidewalker: ['Tidewalker', 'Giants', 'On the line where the water ends.', 'It turns over what the last wave has brought, looks at it, and puts it back as it was. It has never been seen to sit down.'],
  dart: ['Dart', 'Small life', 'In the air.', 'It never sits down. It eats up there and sleeps up there, one half of it at a time. The flock has no leader. Each looks at the few that are nearest, and there is no more to it than that.'],
  granary: ['Granary', 'Remains', 'Near old gardens.', 'Many small feet have built it from mud, one mouthful after the other, and put lids on it against the rain. A window is lit for every few seeds that lie inside.'],
  gleaner: ['Gleaner', 'Small life', 'Between the garden and the granary.', 'It gathers what falls from the trees, one seed at a time. A lid, a fringe that hides its feet, two feelers, and a fork on its back. It has never asked what the seeds are for.'],
  moth: ['Moth', 'Small life', 'In front of flowers.', 'It stands in the air while it drinks. Its tongue is exactly as long as one kind of flower is deep. If one of the two were gone, we would not understand the other.'],
  napper: ['Napper', 'Small life', 'In the sun, after a meal.', 'Rolled up, with its chin on its tail. It is not ill, and it is not waiting for anything. We sat down beside it for a while. It was the best part of the day.'],
  gourdmother: ['Gourd mother', 'Giants', 'In gardens that nobody looks after.', 'She carries her gourds until they are ripe, and then she looks for a good place for each. What stands in rows here is her doing. She has looked at you, and she has counted you.'],
  jar: ['A closed jar', 'Remains', 'Where somebody wanted to keep something.', 'A piece of the world, and a lid on it. It rains in there when it is cold out here. Nobody has opened it for a hundred years, and everything in it is well.'],
  candles: ['Candle column', 'Old growth', 'Where it is warm for half of the year.', 'An arm for every good year, and a light at the end of each. There is a gap in the middle. Nobody is old enough to explain it.'],
  chimes: ['Chimes', 'Old growth', 'On the side that the wind comes from.', 'It leans over so that its bells hang free. They make no sound that we can hear. The moths turn their heads.'],
  jugs: ['Jug plant', 'Old growth', 'Where the ground has little to give.', 'A leaf that went on as a thread and ended as a jug, with a lid against the rain. Something small may have fallen in. We have looked. It was asleep.'],
  posy: ['Posy', 'Old growth', 'Beside paths.', 'Every stem forks, and every end has a blossom. Nobody has planted it beside the path. The path has moved over to it.'],
  umbel: ['Umbel', 'Old growth', 'Above everything else.', 'All its arms start from one point, as if somebody had opened an umbrella and gone away. When it rains, at least four animals stand below it, and none of them looks at the others.'],
  rosette: ['Rosette', 'Old growth', 'On dry ground, in full sun.', 'Each leaf is turned a little more than a third of a circle from the one before, so that none stands in the shadow of another. It has no idea how well it does this.'],
  fern: ['Fern', 'Old growth', 'In the second shade.', 'Its fronds are rolled up when they are young. On warm mornings one can hear them open, if nobody talks.'],
  balloon: ['Float tree', 'Old growth', 'On open ground.', 'Thin wood, held up by sacs that are lighter than air. In a strong wind it pulls at its roots. We have found holes in the ground, and nothing above them but the sky.'],
  pagoda: ['Pagoda', 'Old growth', 'At the edge of the forest.', 'A disc for each year, smaller towards the top. The lowest one is a table by now. Somebody has eaten here.'],
  fan: ['Dry fan', 'Old growth', 'Where there has been water.', 'All its branches stay in one plane, across a current that has not come by for a long time. It is still ready.'],
  cistern: ['Cistern', 'Old growth', 'Far from water.', 'A tree without leaves. It drinks in the rain until its belly is round, and lives on that for the rest of the year. Whoever puts an ear to it hears the last rain.'],
  canopy: ['Bloom tree', 'Old growth', 'On slopes.', 'It blooms before it has leaves, because it cannot wait.'],
  cushion: ['Moss cushion', 'Old growth', 'On the side of the rain.', 'Green when it is full, straw when it is thirsty. It holds its cups up as high as it can afford. Sit on the stone beside it.'],
  lampflower: ['Lamp flower', 'Old growth', 'Where it is dark for long.', 'Only the water in it keeps it upright. The sugar that it can spare, it burns as light. Nobody knows for whom.'],
  cupflower: ['Cup flower', 'Old growth', 'In groups, never alone.', 'The nectar lies at the bottom of the cup, exactly as deep as the tongue of one single kind of moth is long. The two have agreed on this.'],
  herb: ['One-rain herb', 'Old growth', 'Where the ground was wet once.', 'It lives for one wet time only. It grows up, blooms, lets its seeds fall, and is gone before anybody has found a better name for it.'],
  toadstool: ['Toadstool', 'Old growth', 'Where something has been.', 'What stands above the ground is only its hat. The rest runs below everything here, as thin as hair. You have been walking on it for a while.'],
  reed: ['Reed', 'Old growth', 'With its feet in the water.', 'It bends, so it has never been broken. The small ones sleep in it, one to a stalk.'],
  lily: ['Water lily', 'Old growth', 'On still water.', 'Its leaf lies there as if somebody had put it down for a moment. It carries a lodger, if the lodger sits in the middle.'],
  door: ['Arch', 'Remains', 'At the edge of each land, two of them.', 'On the other side the light is different. Walk through.'],
}
const ALIAS = { calf: 'coneback', sleeper: 'ember', bare: 'elder', curl: 'fiddlehead', cup: 'cupflower', oldlamp: 'lamp', fewribs: 'ribs' }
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
