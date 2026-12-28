// The history of island number 1, the one that this book shows. It is written by hand, in the same form as all others: events with causes, traces, a question, and a cause that has left nothing.
// The stories of all other islands are made by saga.js. This one shows what they have to be able to do.
import { SIGNS } from './sagawords.js'

// #region first
// One line for each event: its name here, its year, what kind it is, where, who, because of which others, what has happened, and what is left of it.
const RING = { sign: 'ring', tint: 'sun' }, WAVE = { sign: 'wave', tint: 'water' }, TWO = { signs: ['ring', 'wave'] }, chalk = (sentence, says, more = {}) => ({ key: 'chalk', sentence, says, ...more })
const LINES = [
  // Older than everybody: somebody with horns, and somebody very small.
  ['shells', -400, 'before', 'landing', [], [], 'Somebody with horns came out of the sea, in a shell no larger than a cup. Whenever it got too tight, it moved into one that was twice as large, and left the old one lying there.',
    [{ key: 'shells', count: 6, says: 'Six shells lie in a row, each twice as large as the one before it, and the row points at the mountain.' }]],
  ['notches', -390, 'before', 'moor', [], ['shells'], 'Somebody very small lived with it. Every spring the two of them stood back to back at a pole, to see who had grown. After a few years they had to tie a second pole on top of the first one.',
    [{ key: 'notches', says: 'On a pole are two rows of notches. One ends at the height of a belt. The other one goes up to the top, and there somebody has tied on a second pole.' }]],
  ['prints', -310, 'before', 'sands', [], ['shells', 'notches'], 'The last house was as large as a mountain, and lay far out on the sandbanks. The large one pulled it ashore on its hands, for a whole summer. The small one went ahead and picked up everything that could break.',
    [{ key: 'prints', says: 'Two rows of prints lead across the sand, each as large as a room and full of water, and between them a trough. Somebody very small has gone there, too.' }]],
  ['table', -300, 'before', 'whorl', [], ['notches', 'prints'], 'In the new house they had one table. The small one drank from a cup, and the large one from a bowl as large as a boat. When the bowl broke, the small one mended it.',
    [{ key: 'table', says: 'At one end of a long stone stand a stool and a cup, and at the other end lies a bowl as large as a boat. It has been broken, and mended.' }]],
  ['lamp', -290, 'before', 'whorl', [], ['prints', 'table'], 'In the evening the large one went down to the sea, and often it came back only when it was dark. So the small one hung a lamp at the highest point of the house.',
    [{ key: 'lamp', wonder: 'eye', lit: true, says: 'In a tree at the highest point of the shell a lamp burns.' }]],
  ['died', -80, 'before', 'sands', [], ['lamp'], 'One evening it lay down in the sands, and did not get up again. The small one waited for thirteen days. Then it drew the house once more, with nobody in it, and went up and lit the lamp. One never knows.',
    [{ key: 'drawing', region: 'throat', count: 13, says: 'A drawing in chalk: somebody with horns looks out of a shell, and holds the hand of somebody very small. Below them thirteen days are counted. Beside it the same shell stands alone, with a light on its top.' }, { key: 'hat', region: 'terraces', says: 'A straw hat as large as a hut leans on two poles. In its crown are two round holes.' }]],

  // Two peoples come, and one of them comes because of the other.
  ['ship', 0, 'arrive', 'landing', [0], ['lamp', 'died'], 'The people with the ring came in a ship of iron. It was the third night of a storm, and high above the water they saw a light. Where there is a light, they thought, there is a harbor.',
    [{ key: 'sign', wonder: 'hull', says: 'A ship has run onto the beach at full speed, and its bow points at the lamp on top of the shell. On its innermost rib a ring with a dot is cut in.', ...RING }]],
  ['eye', 1, 'thanks', 'moor', [0], ['ship', 'lamp'], 'They went up to thank whoever had lit it. Nobody was there, and on the next evening it burned again. So they built an eye that never closes, and turned it to the lamp. It has seen who it was, every time. Nobody has ever thought of asking it.',
    [{ key: 'gaze', says: 'A lid in the ground opens, and a lens as large as a table turns to whoever comes.', ...RING }]],
  ['nets', 2, 'work', 'yard', [0], ['ship'], 'What came out of the shell was sweet, and one could eat it. They put up eight frames with nets in them. But they lived in the west, and the wind comes from there. For three years the nets were empty.',
    [{ key: 'frames', count: 8, says: 'Eight frames with rests of nets stand in a row, on that side of the shell from which the wind comes.', ...RING }]],
  ['pipe', 5, 'plenty', 'yard', [0], ['nets'], 'So they laid a pipe on arches up to the lowest hole of the shell, and led what came out of it into a tank as large as a house. Five carts drove it from door to door. Soon every child had two spoons.',
    [{ key: 'sign', wonder: 'dish', says: 'A pipe on arches leads from the machines to the shell. A ring with a dot is cut into each of the arches.', ...RING }]],
  ['boats', 9, 'arrive', 'fen', [1], ['pipe'], 'Three days to the east there is a smaller island, on which something sweet had always come down in the evening. One autumn nothing came down any more. The people with the wave got into their boats and sailed against the wind, to see why. They stayed in the fen. They carried the boats up into the forest, so that nobody would go home in secret.',
    [{ key: 'boat', region: 'forest', says: 'High up in a tree lies a boat without oars, and a garden grows in it.', ...WAVE }]],
  ['cloths', 10, 'work', 'fen', [1], ['boats', 'pipe'], 'When the shell breathed, they stood on their boards in long rows and held up cloths. Hardly anything fell in. On the terraces they set out cups, for whatever might still come.',
    [{ key: 'poles', count: 9, says: 'Poles stand in the water in a row, and between them hang cloths. They hang flat, so that something can fall in.', ...WAVE }, { key: 'bowls', region: 'terraces', count: 24, up: true, says: 'Cups stand on the edges of the terraces, one beside the other, with a wave on each of them. Rain is in them.', ...WAVE }]],

  // They cannot talk to each other. So they leave things, and most of them are misread.
  ['knock', 11, 'rule', 'whorl', [1], ['table', 'cloths'], 'On the first turn of the shell they found a table for two. So somebody lived there. From then on they knocked on the wall before they went in, four times, and then waited for as long as somebody needs to get up.',
    [{ key: 'knock', says: 'Beside the entrance of the shell a stone hangs on a string. Where it strikes, the wall is as hollow as a bowl.', ...WAVE }]],
  ['tones', 12, 'misread', 'yard', [0], ['knock', 'pipe'], 'The knocking ran through the pipe, and among the machines it came out as four tones and a pause. The ring people had never heard anything that fine. They built a machine that plays it once a minute, with the pause.',
    [{ key: 'music', says: 'A machine plays four tones, is silent for a while, and plays them again.', ...RING, own: 'wave' }]],
  ['visit', 13, 'meet', 'yard', [0, 1], ['tones', 'knock'], 'When the wind was right, one heard it in the fen. Somebody knocked over there, four times, and waited. They opened all their doors, and nobody came in. So they put on their best shirts and went there, all of them. Nobody had expected a visit. Everybody laughed, and nobody understood a word.', []],
  ['cup', 13, 'misread', 'yard', [0, 1], ['cloths', 'visit'], 'As a present they left an empty cup. It meant: where we live, nothing comes down any more. The ring people had never seen a cup that thin. They gave it a shelf of its own, with a lamp above it, and dusted it every week.', []],
  ['tea', 14, 'two', 'forest', [0, 1], ['visit'], 'Among the wave people was a boy who did not hear. He was used to not understanding what others say, and so he was the first one who got along with them. A girl of the ring people, who drew on everything, made tea for him. With her people a cup that is turned over means: I have had enough. With his it means: it is empty. It got very late.',
    [chalk([['cup', 'over'], 'is', ['A', 'full'], 'or', ['B', 'empty']], 'A drawing in chalk, no higher than a knee: two cups that are turned over. Beside one of them somebody shakes the head, and beside the other one somebody holds out a hand.', { ...RING, ...TWO })], false],
  ['key', 14, 'key', 'throat', [0, 1], ['tea'], 'After that evening they took a rock, fastened a thing to it, and drew a sign beside it, and then the next one. In the end there were seven things and seven signs, and that was enough for everything that they had to say.',
    [{ key: 'key', count: 7, says: 'On a rock hang seven things, and beside each of them is a sign in chalk: a real shell and a spiral, a piece of net and a grid, a cup and a half circle. It is drawn low, at the height of children.', ...WAVE, ...TWO }], false],
  ['jar', 15, 'token', 'fen', [0, 1], ['key', 'lamp'], 'With seven signs one cannot say where something is. So they built the island once more, in a jar, out of sand and moss. The lamp was the most difficult thing, and they did not leave it out.',
    [{ key: 'jar', says: 'In a jar lies the whole island, with its shell, and in the shell burns a light.', ...WAVE, ...TWO }], false],
  ['pane', 16, 'notice', 'moor', [0, 1], ['key', 'shells', 'notches', 'table', 'died'], 'On their ways they had seen six shells, a pole with notches, a table for two, and a hat with two holes. They put it together. She looked at the mountain through a ring until she saw who was missing there, and drew it on glass.',
    [{ key: 'pane', says: 'On a pane of glass are a few red lines. Through the ring in front of it one sees them lie on the mountain, and somebody looks out at its top.', ...RING, ...TWO }], false],

  // It goes too far.
  ['pacer', 17, 'grows', 'yard', [0], ['pipe'], 'The ring people wanted to be prepared for bad winters. They built a machine on legs that carried the pipe around the shell, to one hole after the other, until nothing went with the wind any more.', []],
  ['scales', 17, 'feel', 'landing', [0, 1], ['pacer', 'key'], 'In the evening the boy laid his hands on the shell and felt that it got weaker. She wanted to be sure. She built a beam with two bowls, let the breath blow into one of them, and laid stones into the other one until it was level. Every evening it took a smaller stone. They told it at home, both of them. Nobody believes a child.',
    [{ key: 'balance', says: 'On one side of a beam lies a stone, on the other side nothing, and both hang at the same height. Below it lie more stones in a row, each smaller than the one before it.', ...RING, ...TWO }, chalk([['shell', 'breath'], 'then', ['shell']], 'A drawing in chalk: the shell with three waves, the shell with two waves, the shell with one. Somebody has tried to wipe it off.', { region: 'terraces', ...RING, ...TWO })], false],
  ['silence', 18, 'turn', 'whorl', [], ['pacer', 'died'], 'One evening in autumn it did not breathe. It had only ever been the wind, in the rooms of somebody who did not live there any more, and now the wind did not get in. But nobody knew that. Among the machines the one on legs stood still, with one foot in the air.',
    [{ key: 'sign', wonder: 'pacer', region: 'yard', says: 'A machine on legs has stopped in the middle of a step, with one foot in the air.', ...RING }]],
  ['horn', 18, 'wait', 'yard', [0], ['silence'], 'The ring people put a horn on the end of the pipe, so that they would hear it at once if it came back. Every evening they sat down in front of it, in rows, and waited.', []],
  ['stones', 19, 'help', 'yard', [], ['notches', 'silence'], 'In that winter things happened that nobody could explain. One morning stones lay under the raised foot, up to its sole, so that the machine did not have to hold it up any more. And in the hollow, where somebody old slept beside a stove, there was always enough wood.',
    [{ key: 'heap', with: 'sign', wonder: 'pacer', hint: true, says: 'Under the raised foot of the machine somebody has piled up stones, up to its sole. None of them is larger than a plum.' }, { key: 'wood', region: 'hollow', says: 'Beside a stove in the dark lies wood, neatly stacked. No piece of it is longer than a finger.' }]],
  ['soup', 19, 'lesson', 'yard', [1, 0], ['silence', 'cup', 'cloths'], 'In the second winter the ring people had nothing left. The wave people had never had much, and knew what grows in the fen. They took the cup down from its shelf, filled it with soup, and put it back. Now everybody understood what an empty cup had meant.',
    [{ key: 'shelf', says: 'A shelf with a lamp above it. In the dust on it is the round print of a cup.', ...RING, own: 'wave' }]],
  ['saws', 19, 'deed', 'whorl', [0], ['soup', 'silence', 'scales'], 'On the next morning all of the ring people went up with saws, also those who had never held one.',
    [{ key: 'cut', of: 'the pipe', says: 'A pipe ends right in front of the lowest hole. The cut is so crooked that many people must have sawn at it, one after the other.', ...RING }]],
  ['wind', 20, 'again', 'whorl', [], ['saws'], 'The wind found its way through the rooms again, and the shell breathed. In the fen they held up their cloths, and this time it was enough for two villages.', []],
  ['gate', 20, 'after', 'whorl', [0, 1], ['saws', 'wind'], 'Together they closed the gate on that side of the shell, so that nobody would get the same idea again. They bolted it from the inside, with two bars, one from each village. So they had to go home over the top.',
    [{ key: 'closed', says: 'The gate on the western side is bolted from the inside with two bars. A ring with a dot is cut into one of them, and a wave into the other one.', ...TWO }]],

  // The cause that has left nothing, and what one sees of it.
  ['oil', 20, 'secret', 'whorl', [], ['gate', 'lamp', 'died'], 'The small one had become too old for so many stairs. When they came over the top, the lamp was out. Nobody said anything. In the night one of them went up again with a can of oil, and in the next night it was another one. Since then it has been somebody else every time, and each of them thinks that nobody else does it. Far below somebody looked up from a bed, and it burned.', [], false],
  ['light', 21, 'question', 'whorl', [0, 1], ['oil'], 'The lamp has not gone out since then. In the fen they say that somebody from the machines lights it, and among the machines they said that it was somebody from the fen.',
    [{ key: 'cans', wonder: 'eye', count: 2, hint: true, says: 'Beside the lamp stand two cans with oil, one of iron with a ring with a dot, and one of clay with a wave. Both are half full.', ...TWO }, { key: 'steps', hint: true, says: 'On the highest stairs are prints of shoes and prints of bare feet. No two of them go side by side.', ...TWO }]],

  // Afterwards.
  ['door', 21, 'after', 'moor', [0, 1], ['knock', 'soup'], 'The wave people did not go to anybody without knocking, and there was no door among the machines. So the ring people put one up on the moor, only for that, and left it ajar.',
    [{ key: 'door', says: 'A door stands ajar in the high grass, and only behind it the ground is trodden.', ...RING, own: 'wave' }]],
  ['leave', 24, 'after', 'landing', [0], ['wind', 'ship'], 'Half of the ring people wanted to go home. They built two boats out of what was left of the ship, and all of them fitted into one. The other one has been lying there ever since, for whoever wants to come after them. The one who drew on everything had to go along.',
    [{ key: 'grooves', count: 2, boats: 1, shore: true, says: 'Two grooves of boats lie side by side in the sand. In one of them lies a boat. The other one leads down to the water, and nothing is in it.', ...RING }]],
  ['straw', 71, 'end', 'landing', [1], ['leave', 'tea'], 'The one who did not hear went down to the beach every evening. When he had become too old for that, he made somebody out of straw, who waited there in his place.',
    [{ key: 'coat', with: 'grooves', shore: true, says: 'Somebody in a coat of straw sits on a log and looks out to the sea, and under the hat is nobody.', ...WAVE }], false],
  ['hat', 73, 'old', 'forest', [0, 1], ['straw', 'tea', 'light'], 'One morning the one of straw wore a hat that nobody in the fen had made. Somebody had come home late, and had seen the lamp from far out. The old man took two cups and went up to the rock where they had sat as children. It got very late. At last she turned her cup over, and this time he knew what it meant.',
    [{ key: 'camp', with: 'chalk', says: 'Cold ash lies between two seats under a rock. Of two cups one stands upside down.', ...TWO }], false],
  ['one', 90, 'customs', 'fen', [0, 1], ['leave', 'knock', 'cloths'], 'Those of the ring people who had stayed moved to the fen, and there were no two villages any more. They went on doing some things, and did not know any more why.',
    [{ key: 'signpost', says: 'On the doors of the village is a sign that stands nowhere else: a ring with a dot and a wave, in one.', ...TWO }]],
  ['rows', 95, 'habit', 'yard', [], ['horn', 'one'], 'Small animals had watched how people sat in rows in front of the horn and waited. They had sat down behind them. When the people were gone, they moved up to the front.',
    [{ key: 'listeners', count: 9, says: 'Nine small ones sit in rows in front of a horn that murmurs, and all of them turn their heads at the same moment.', ...RING }]],
  ['carts', 110, 'habit', 'sands', [], ['pipe', 'one'], 'Nobody had told the five carts that they could stop. Four of them got stuck in the sand, one after the other, and each has got a mound and a wheel on it. The last one drives from one to the next every evening and brings flowers. For itself it has put up a wheel, too, to be on the safe side.',
    [{ key: 'wheels', count: 5, says: 'Five wheels stand upright in five small mounds, with flowers in front of four of them, and an old cart goes from one to the next.', ...RING }]],
]
// What people in the fen still do today, and do not know any more why. And between which places somebody has gone for years.
const CUSTOMS = [['knock', 'Before they go into the shell they knock on its wall, four times, and wait. Ask them why: one does not simply walk in, they say.'], ['cloths', 'When the shell breathes, they come out and hold up cloths, although everybody has enough to eat. Ask them why: otherwise it falls on the ground, they say.']]
const WEAR = [['tea', 'chalk', 'key', 3], ['cloths', 'fen', 'bowls', 30], ['straw', 'fen', 'coat', 47], ['door', 'door', 'yard', 60], ['light', 'fen', 'lamp', 120]]
export function FIRST() {
  const id = Object.fromEntries(LINES.map(([name], i) => [name, i])), of = i => ({ i, ...SIGNS.find(s => s.sign === ['ring', 'wave'][i]), skill: ['build', 'weave'][i], home: ['yard', 'fen'][i], want: ['catch', 'keep'][i] })
  return {
    truth: 'dead', today: 148, peoples: [of(0), of(1)],
    events: LINES.map(([, year, kind, region, who, because, says, leaves, large = true], i) => ({ id: i, kind, year, region, who, because: because.map(b => id[b]).sort((a, b) => a - b), says, large, secret: kind === 'secret', leaves: leaves.map(t => ({ sign: null, tint: null, count: 1, ...t })) })),
    question: { words: 'Who lights the lamp in the crown?', says: 'One can is from the one village, and one from the other. And somebody has collected stones that are no larger than a plum.' },
    customs: CUSTOMS.map(([event, says]) => ({ key: event, says, event: id[event] })), wear: WEAR.map(([event, from, to, years]) => ({ event: id[event], from, to, years })),
  }
}
// #endregion
