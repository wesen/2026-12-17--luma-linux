const table = text => Object.fromEntries(text.trim().split('\n').map(l => { const [key, title, lamp, dark] = l.split('|').map(s => s.trim()); return [key, { title, lamp, dark }] }))

export const SMALL = table(`
umbrella | Somebody’s Umbrella | Two clogs beside it, dry.                  | It has come nearer.
case     | The Suitcase        | A sleeve is caught in the lid.             | The lid is up by a hand.
desk     | The Dry Desk        | It rains, and it is dry.                   | The pen goes on.
post     | Last Collection     | The slot is wet.                           | The slot has teeth.
string   | The String          | It goes up, and it is tight.               | The other end is at the moon.
ladder   | The Ladder          | It leans against nothing. The rungs are wet. | Somebody sits on top, and looks down.
well     | The Well            | The lid is tied down, from inside.         | The rain makes it blink.
shoes    | Nine Pairs          | Toes to the wall. There is no door.        | Nine shadows. One turns its head.
pillow   | The Second Pillow   | A bed. A pillow, six meters away.          | Somebody sleeps on both.
seesaw   | The Seesaw          | The empty end is down.                     | It breathes.
camera   | The Camera          | Under the cloth are two shoes.             | Somebody bends over it. Stand still.
arms     | Four Arms           | The boards end in hands.                   | One of them points the wrong way.
wardrobe | The Wardrobe        | Shut from outside, by a flat hand.         | An arm comes around the corner.
sewing   | The Long Seam       | It sews, and has no cloth.                 | The stitches follow you.
queue    | The Queue           | Five posts. The last one is warm.          | Nobody has said what is given out.
puddle   | The Puddle          | You are in it, alone.                      | Somebody very large bends over you.
fish     | The Tub             | Red fish. They all turn at once.           | Together they are an eye.
shell    | Too Large           | The shell of a cicada, split open.         | It is still warm inside.
`)

export const HIDDEN = table(`
lost     | Lost Property       | A tag on everything. One shelf is empty.   | Something has been handed in.
below    | Under the Field     | The ceiling is water. It rains on it.      | The roots have been combed.
net      | The Mosquito Net    | Inside it is summer.                       | They lay their hands on it.
quilt    | Under the Quilt     | A low table, and light below it.           | Somebody lifts the roof.
hers     | Her Hair            | All the hair of the valley begins here.    | She hums.
least    | The Smallest Gate   | They go on, each smaller than the last.    | At the end somebody looks back.
lesson   | The Lesson          | A kettle, a broom, a clock, at desks.      | They learn how one blinks.
drawers  | Ninety-Nine Drawers | A label on each.                           | The last one is still coming out.
cards    | The Card Theater    | Every card is a place. You were there.     | The next one is from nearer.
`)

export const GIFTWORDS = {
  bell: { title: 'A Small Bell', says: 'Ring it. Everybody listens.' },
  mirror: { title: 'A Hand Mirror', says: 'It shows who is behind you.' },
  comb: { title: 'A Comb', says: 'Hair lies down before it.' },
  slips: { title: 'Nine Slips', says: 'Whatever wears one stays a thing.' },
}

export const DOING = { walks: 'Somebody comes across the field.', stands: 'Somebody stands and does not come nearer.', runs: 'Somebody runs. Why?', sits: 'Somebody has sat down.', turns: 'Now somebody looks behind them.', lights: 'A light.', darkens: 'The light is out. Good.', reads: 'Somebody reads this.' }
export const LETTERS = `Thank you for the light.
We have kept your place.
Tomorrow it rains again. Bring yourself.
It was nice. You did not notice us.
The umbrella says it was not you.
You left before it got dark. Pity.
Do not turn round for this one.`.split('\n')
export const FOUND = `umbrella, black. Under the bench.
umbrella, black. Under the bench.
one glove. On somebody.
a clock. It was still going.
a shoe, left. In the water.
a hat. Higher up than one can reach.
a key. It fits.
a name. Nobody has asked for it.
a tooth. Behind the piano.
a doll. She came by herself.
a lantern. Lit.
a coat. Buttoned up, and empty.`.split('\n'), EMPTY = n => `Night ${n}. Not here yet.`
export const LESSON = ['How one walks: left, right.', 'How one blinks: both at once.', 'Eyes: 2. Ears: 2. Mouth: 1.', 'Do not move when somebody looks.']
