// Whatever is written in the valley, on wood, paper, tin and stone. Whoever makes something with writing on it takes the words from here.
//   writingFor('drawer', rng)      one of its kind
//   writingsFor('drawer', 12, rng) twelve different ones
// A sign has one line. What stands there is true, or was; it is never a message to the visitor. Most things in the valley have no writing on them at all.

// #region railway
// The line has seven stations, named after how many houses there are: forty, twenty, twelve, seven, three, one. The last one is called ninety-nine, and nobody has explained it. So the signs count down, and then they do not.
// on: what stands on the platform, for whoever draws it. sees: what one sees of it from the train, which does not stop.
export const STATIONS = [
  ['Forty Houses', '四十', 'nobody', 'A lamp, a bench, and rain. Nobody gets on.'],
  ['Twenty Houses', '二十', 'umbrella', 'Somebody has left an umbrella. It is open.'],
  ['Twelve Houses', '十二', 'shoes', 'Sandals below the bench, in pairs. One pair has turned round.'],
  ['Seven Houses', '七', 'queue', 'A queue. Each of them is a little longer than the one before.'],
  ['Three Houses', '三', 'tall', 'Somebody waits. The light of the lamp ends below his chest.'],
  ['One House', '一', 'faces', 'The platform is full. Everybody has turned round.'],
  ['Tsukumo', '九十九', 'last', 'Last stop. The doors open by themselves.'],
].map(([name, sign, on, sees], i, l) => ({ name, sign, on, sees, before: l[i - 1]?.[0] ?? null, after: l[i + 1]?.[0] ?? null }))
export const HERE = STATIONS[6]                                            // on its sign the name of the next station has been painted over
// The timetable. After midnight a railway goes on counting, because for it the day is not over: 26:10 is ten past two. It is the time at which the clock of the School stands.
export const TIMETABLE = {
  title: 'Tsukumo', arrives: 'arrives', leaves: 'leaves',
  rows: [['6:10', '6:42'], ['7:35', '8:07'], ['12:20', '12:52'], ['16:45', '17:17'], ['18:30', '19:02'], ['21:40', ''], ['26:10', '26:10']],
  notes: { 5: 'last train', 6: 'does not take passengers' },              // by row. The last row is in another hand
}
export const TICKET = { to: 'to Tsukumo', one: 'one way', good: n => n === 1 ? 'good for one night' : `good for ${n} nights`, punched: n => n === 1 ? 'One hole.' : `${n} holes.` }
// #endregion

// #region kinds
const KINDS = {
  // Enamel or painted wood, at the halt.
  notice: `Lost property is kept for ninety-nine years.
Let nothing lean in.
Count yourselves before you get on.
Closed when everybody has gone.
Umbrellas go home by themselves.
Tickets are looked at twice.
The station master is asleep.`,
  // Chalk, on the board of the School.
  board: `Present: 31. Counted again: 32.
Homework: what stood behind you?
Hands. Everybody brings two.
On duty today: the usual one.
Do not run. It gets longer.
Whoever was last has not arrived yet.
Your name. Then the other one.
Quiet, please. It is reading.`,
  // Paper, glued on. Drawers, boxes, jars, the rows of the Dry River.
  drawer: `left gloves
keys, no doors
doors, no keys
string, used
buttons, with eyes
hair, ours
hair, not ours
one sock
handles
spoons, bent
rain, 1 cup
letters, not sent
echo, shut quickly
the rest
the rest of it
empty (heavy)
lids
for later
not for later
corners
last year
smoke
knots
the other half
do not mix`,
  // Strips on doors, posts and things. Moss eats the names on them first.
  strip: `This is a thing.
This, too.
Not this one.
Nobody says: come in.
Back soon.
Do not wake the stairs.
Empty. Do not believe it.
Mind the fire.
Shut from outside.
Knock with your own hand.
It only looks like that.`,
  // Tags of card on things in the Heap, tied on with string.
  tag: `Came back once.
Came back twice.
98
99
99
99
100. Too late.
Works.
Works at night.
Was a present.
Belongs to nobody. Ask him.
Very good to us.
It was full.
Still in use.`,
  // Stones at the way. Some have been moved.
  milestone: `To the station: 1
To the station: 1
Not far.
You have come past here.
Half
Turn round
Here one rests`,
  // On the back of a gate stands who has given it.
  gate: `Given by somebody who came through.
Given by the same.
For a safe way home.
In thanks. It has stopped.
For the one behind me.
Given by all of us.`,
  // Boards at a bridge, a field, a path.
  board2: `One at a time. This means both of you.
Do not count the rows.
Feed nothing here.
Closed at night. Open.`,
  // On the back of a photograph, in a book, under a cup.
  back: `The third from the left is not one of us.
We were five.
Nobody held the camera.
Me, and me.`,
}
// #endregion

// #region telephone
// What one hears when one answers the telephone in its box. People call twice. This one rings once, and then once more.
export const LINE = `Yes. We can see your light.
Is it raining there, too?
You are standing with your back to it.
Wrong number. Stay on the line.
The train at ten past two is late.
Somebody asked for you. He had your coat on.
We have found it. It was still warm.
Then it is on your side.`.split('\n')
// #endregion

// #region writingFor
const lists = Object.fromEntries(Object.entries(KINDS).map(([k, t]) => [k, t.split('\n').map(s => s.trim())]))
export const WRITINGS = Object.keys(lists)
export const writingFor = (kind, rng = Math.random) => { const l = lists[kind] ?? lists.tag; return l[Math.floor(rng() * l.length)] }
export function writingsFor(kind, many, rng = Math.random) { const l = [...lists[kind] ?? lists.tag], out = []; while (out.length < many) { if (!l.length) l.push(...lists[kind] ?? lists.tag); out.push(l.splice(Math.floor(rng() * l.length), 1)[0]) } return out }
export const allWritings = () => ({ ...lists, line: LINE })
// #endregion
