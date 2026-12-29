// All words of the page around the world: the cover, the last train, the first labels, the register, the map, the end of a visit. Whoever builds the page takes them from here, so that every sentence stands in one place.
// Every sentence is short, because it is read in the dark, while something else is going on. Nothing here says how the world is meant.
// What stands on things in the valley is in signage.js, who lives there in register.js, what a night is called in nights.js.
import { random } from './core.js'
import { nightName } from './nights.js'
import { STATIONS, TICKET } from './signage.js'

// #region cover
export const COVER = {
  title: 'Ninety-Nine', sign: '九十九',
  below: 'After a hundred years a thing gets a soul. So people throw it away in the ninety-ninth. This is where they threw it.',
  go: n => n === 1 ? 'Take the last train' : `Take the last train, to night ${n}`,
  small: 'Better with sound, and in the evening.',
  floor: 'Night', any: 'Any night', next: 'One night more', same: 'The same number is always the same night.',
  again: n => `Go back to night ${n}`,                                     // for whoever has been here before
  less: 'An earlier night', more: 'A later night', map: 'The map',
  store: 'The storeroom', storeSays: 'Take something from a shelf, and see what can happen to it.',
  about: 'Everything here is made by a program, on this computer, from the number of the night. There are no pictures in it and no recordings.',
  tab: n => `Night ${n} · Ninety-Nine`, says: 'A valley at night, in the rain. One walks, and is looked at.',          // the title of the window, and the line that is shown where somebody shares the page
  seen: 'A black page. Somebody stands there, and his head is a large red eye that looks at you. Where your light falls there is white paper, and on it somebody with a red umbrella.',          // for whoever does not see the picture
}
// #endregion

// #region ride
// While the world is being made, one sits in the last train. Every few seconds it passes a station, with its name on a board, and one sees something through the window. Nothing of this is a message to the visitor.
const SEES = `A crossing. The bar goes up, and nobody crosses.
Something in the fields keeps pace for a while.
All the seats behind you are free.
Everybody looks the other way.
A dog looks at every window, and lies down again.
A tunnel. The seat beside you is folded down.
Somebody on the platform wears your coat.
A full waiting room. The lamp flickers. An empty one.
The name of this station has been painted over.
It rains in at a window that is shut.
A light goes from room to room.
The conductor counts. Then he counts again.
A bridge. There is no water below.
Washing on a line, at night, in the rain.
A scarecrow. A little later the same one.
A bell at a crossing. It stops when one hears it best.
The flowers bend towards the train.
The station master looks in, and shakes his head.
On the wet glass, from outside: not yet.
Somebody holds up a card with a name. It is not yours.
The last of the stone figures has turned its head.
Trees. Something is drawn along the train, like a comb.
Two crows on a wire, and something of the same size.
A hand wipes the glass from outside, to see in.`.split('\n')
// What one sees through the window at a place on the line. In the same night it is always the same.
export const passing = n => SEES[Math.floor(random(`window ${n}`)() * SEES.length)]
// The stations on the way to night n, the last one is the halt in the valley: [{ at, floor, name, sign, sees }]. floor is null: they have a name, and no number.
export function ride(n, many = 6) {
  // On the way to the first night one sees what always stands there. Later ones are different.
  const list = []; STATIONS.slice(0, -1).slice(-many).forEach((s, i) => { let sees = n === 1 ? s.sees : passing(`${n} ${i}`); for (let k = 1; list.some(q => q.sees === sees); k++) sees = passing(`${n} ${i} ${k}`); list.push({ at: s.name, floor: null, name: s.name, sign: s.sign, on: n === 1 ? s.on : null, sees }) })
  const here = STATIONS[STATIONS.length - 1]; return [...list, { at: n, floor: n, name: nightName(n), sign: here.sign, sees: RIDE.here }]
}
export const RIDE = {
  none: '',                                                                // the line above the name, for a station: it has no number
  here: 'Last stop. The door opens by itself.',
  slow: 'The train stands in the fields. They are still laying out the valley.',          // after half a minute
  down: 'It does not go back tonight.',                                    // whoever wants to get on again
  strokes: n => TICKET.punched(n),                                         // the ticket, looked at closely. It has as many holes as the number of the night
}
// #endregion

// #region labels
// Each is shown once, when it is needed, and goes as soon as somebody has done it. [with keys, with a finger]
export const LABELS = {
  walk: ['W A S D to walk. Look around with the mouse.', 'The ring walks. Drag anywhere else to look around.'],
  lamp: ['F for the lantern.', 'Tap for the lantern.'],
  on: 'In its light it is a thing.',                                        // after the lantern has been lit for the first time
  off: 'Without it, it is somebody.',                                       // and when it is put out
  still: 'Stand still, and they go on.',                                    // after something has stopped because of the visitor for the first time
  run: ['Shift to run. Everybody hears it.', 'Push the ring to its edge to run. Everybody hears it.'],
  close: ['Hold the right button to look closely.', 'Two fingers to look closely.'],
  bow: 'Look down and up again. That is a bow.',                            // before the first one who would like one
  calm: 'Stand still with a light. It passes.',                             // when dread is high for the first time
  do: { sit: 'Sit down', up: 'Get up', open: 'Open', close: 'Close', read: 'Read', take: 'Take', put: 'Put back', ride: 'Show the ticket', ring: 'Ring', listen: 'Listen', through: 'Look through', climb: 'Climb', in: 'Get in', out: 'Get out', knock: 'Knock', tap: 'Tap its foot', step: 'Step over it', aside: 'Step aside', fold: 'Fold it up', shut: 'Close it again', stone: 'Put a stone on top', hold: 'Hold the light for her', answer: 'Answer', give: 'Give it back', turn: 'Turn it over', wake: 'Say good evening' },
  key: word => `E: ${word.toLowerCase()}`,
  rails: 'One stroke of a bell.',                                           // before the hour of the ox, only the first time
  cock: 'A cock crows.',                                                    // before the morning, only the first time
  found: title => title, more: 'It is in the register.',
  half: { lamp: 'Now put the light out.', dark: 'Now look at it with the light.' },          // when somebody has seen one half of a page
  lights: ['L asks for a way.', 'Hold the lantern for a way.'], follow: 'Follow the lights.', nowhere: 'Nobody knows a way from here. Go on a little.', there: 'You are there.', all: 'There is nothing left to show.', known: 'It is on your map now.',
  journal: ['J for the register. It has its first page.', 'The register has its first page.'], map: ['M for the map. The way divides here.', 'The way divides here. The map lies behind the three points.'],
  lead: ['T takes you along. You only look.', 'This one takes you along. You only look.'],          // to whoever has lost his way for the second time
  led: ['Any key that walks lets you go alone.', 'The ring lets you go alone.'], sits: ['You sit. Any key that walks gets you up.', 'You sit. The ring gets you up.'], hidden: ['H brings the words back.', 'The settings bring the words back.'],
}
export const HELP = {
  title: 'What you can do', rows: [['Walk', 'W A S D', 'ring at the left'], ['Look', 'mouse', 'drag'], ['Lantern', 'F', 'tap'], ['Bow', 'look down, and up again', 'the same'], ['Run', 'Shift', 'ring, at its edge'], ['Look closely', 'right button', 'two fingers'], ['Sit, take, knock, answer', 'E', 'the word on the screen'], ['Ask for a way', 'L', 'hold the lantern'], ['Register', 'J', 'book'], ['Map', 'M', 'map'], ['Take a picture', 'P', 'eye'], ['Hide all words', 'H', 'in the settings'], ['Leave', 'Esc', 'train']],
  safe: 'Nobody hurts you here, and you cannot break anything.',
}
// #endregion

// #region register
export const JOURNAL = {
  title: 'Register', shut: 'Close the register', tabs: { wonders: 'Places', lives: 'Who lives here', grows: 'What grows', left: 'What was thrown away', rules: 'What one does', off: 'Off the way', own: 'Your pictures', places: 'The map' },
  empty: 'Nobody has been entered yet.', count: (seen, all) => `${seen} of ${all} pages.`,
  told: 'What is told', lamp: 'By lantern', dark: 'Without it', does: 'What one does', noLamp: 'Not seen by lantern yet.', noDark: 'Not seen without the lantern yet.', noDoes: 'Nobody has written down yet what one does.',
  rest: 'Not met yet', all: 'You have met all of them.', back: 'Go back there',
  rules: (found, all) => `${found} of ${all} pages of the small book. The others lie about.`,
  ops: 'What it has been',                                                  // above the nine small signs on the page of a thing: with eyes, in slices, and so on
  off: 'Nothing yet. Leave the way where red lilies stand in a row.', ways: 'Ways that are only on your map', much: 'How much is there?', muchOf: (places, ways, mine, known) => `There are ${places} small places tonight to which no way leads, and ${ways} ways that one has to find. You have seen ${mine} and ${known} of them.`,
  own: ['P takes a picture. The pictures are gone when you close the page, unless you save them.', 'The eye takes a picture. The pictures are gone when you close the page, unless you save them.'], save: 'Save',
  forget: 'Begin a new register', forgets: 'All pages are thrown away.',
}
export const PLAN = { title: n => `Night ${n}: ${nightName(n)}`, says: 'The Heap has grown since this was drawn.', you: 'you', lift: 'station', steps: 'where you have been' }
// #endregion

// #region end
export const END = {
  title: n => `Night ${n}: ${nightName(n)}`,
  was: (minutes, seen, all) => `You were here for ${minutes < 2 ? 'a minute' : `${Math.round(minutes)} minutes`}. ${seen ? `You have met ${seen} of ${all}.` : 'You have met nobody.'}`,
  none: 'You did not leave the platform.',                                   // for whoever goes at once
  called: 'That is what people called it afterwards.',                       // in the late morning, below the name of the night
  stroke: 'There is one more hole in the ticket.',
  stay: 'Stay', down: n => `Stay another night: ${n + 1}`, copy: 'Copy the address of this night', copied: 'Copied. Whoever opens it has the same night.', out: 'Get out',
  code: 'Copy the code of this night', codes: 'Copied. It goes at the end of the address of this page.',          // inside another page, where this one does not know its own address
  back: n => `Night ${n}. You have been here before.`,                       // above the train, when somebody comes to a night for the second time
}
// At 1 the page is black, an eye opens in it, and one stands at the station again. This is all that is said about it.
export const GONE = ['You are at the station. The lantern is lit.', 'Somebody has brought you back to the platform.', 'You sit on the bench. Your shoes are dry.']
// #endregion

// #region storeroom
// The kit lies open (storeroom.js). On the shelves a thing is only a thing, until somebody does something to it.
export const STORE = {
  title: 'The storeroom', below: 'Take one down.', rows: 'Shelves', leave: 'Close the door', back: 'Back to the shelves',
  seen: 'White paper, and things on it in rows.',                            // for whoever does not see the picture
  model: n => `A model, ${n} times smaller`,
  wrongs: 'What can happen to it', strength: 'How much', takeOff: 'Take it back',
  sooner: 'Before that', laterOn: 'After that',                              // the order counts: hair that is cut is something else than slices with hair
  always: 'Also in the light', alwaysSays: 'Without this it happens only in the dark.',
  lamp: 'Lantern', dark: 'In the dark', another: 'Another one', keep: 'Keep it', drop: 'Throw it away',
  own: 'It has no name yet', ownSays: 'You have made it.',
  program: 'These lines make it. You can write in them.',
  noPart: 'These lines make nothing', noPartHint: 'The last one has to be a thing, such as eyed(chest())',
}
// #endregion

// #region settings
export const SETTINGS = {
  title: 'Settings', sound: 'Sound', loud: 'How loud', picture: 'Picture', pictures: ['small and quick', 'usual', 'sharp'], lines: 'Lines', turn: 'The mouse turns', drag: 'Looking around', slow: 'How fast one turns', words: 'Words on the screen', calm: 'No swaying, no shaking, nothing that cuts in', lamp: 'The lantern goes out by itself after a minute',
}
// What goes wrong. Always what has happened, and what one can do.
export const TROUBLE = {
  webgl: 'This browser cannot draw the valley. A current Chrome, Edge, Firefox or Safari can.',
  lost: 'The graphics card has let go of the picture. Load the page again. The register is still there.',
  slow: 'It goes slowly here. A smaller picture helps.', slowYes: 'Make it smaller', slowNo: 'Leave it',
  made: 'This night could not be made. Take the next one.',
  // A night that cannot be made: the train stops where there is no station. For whoever has stayed for another night the day does not end.
  stops: 'The train has stopped in the fields. Tonight it does not go on.', stays: 'It does not get dark today.', next: n => `Night ${n} instead`, home: 'Go back', desk: 'Back to the map',
  // A night that breaks while somebody is in it.
  breaks: 'Something in this night has gone wrong, and it does not move any more. All pages of the register are kept.',
  mute: 'The browser keeps the sound off until you click once.', full: 'The memory of the browser is full. The oldest pictures in the register are gone, and all words are still there.',
}
// #endregion
