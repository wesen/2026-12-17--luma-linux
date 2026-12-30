// All words of the page around the world: the title, the two tips, the album, the settings, the end of a visit. Whoever builds the page takes them from here, so that every sentence stands in one place.
// There are few of them, and they are small. Nothing here explains the valley, counts, or says how much there still is.
// What stands on things in the valley is in signage.js, who lives there in register.js, what a night is called in nights.js.

// #region cover
export const COVER = {
  title: 'Ninety-Nine', go: 'Take the last train', floor: 'Night',
  says: 'A valley at night, on white paper. One walks, and is looked at.',          // the line that is shown where somebody shares the page
  seen: 'White paper. Eight people stand in a row, with their backs to you. One place between them is free.',          // for whoever does not see the picture
}
// #endregion

// #region labels
// [with keys, with a finger]
export const LABELS = {
  walk: ['W A S D and the mouse', 'The ring walks. Drag to look around.'],          // it stands there until somebody walks
  lamp: ['F for the lantern', 'Light the lantern'],                        // only for whoever seems to be afraid, or lost (cues.js)
  lantern: ['Light the lantern', 'Put the lantern out'], next: 'Another night',          // next: in the white morning, when the night is nearly over
  follow: 'Follow the lights.', nowhere: 'Nobody knows a way from here. Go on a little.', there: 'You are there.', all: 'There is nothing left to show.', led: ['Any key that walks lets you go alone.', 'The ring lets you go alone.'],
  hidden: 'H brings the words back.',
}
export const HELP = {
  title: 'Keys', touch: 'Hands', rows: [['Walk', 'W A S D', 'ring'], ['Look around', 'mouse', 'drag'], ['Run', 'Shift', 'ring, at its edge'], ['Jump', 'Space', 'arrow'], ['Look closely', 'right button', 'two fingers'], ['Lantern', 'F', 'its drawing'], ['Sit, open, take', 'E', 'the words below'], ['No words at all', 'H', '']],
  safe: 'Nobody hurts you here, and you cannot break anything.',
}
// #endregion

// #region album
// What somebody has seen, as pictures (logbook.js).
export const JOURNAL = { title: 'Album', shut: 'Close the album', empty: 'Nothing yet.', back: 'Go back there', save: 'Save' }
// #endregion

// #region end
export const END = { title: 'Do you want to go?', stay: 'Stay', out: 'Get out', again: 'Once more' }          // again: after something has gone wrong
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
  title: 'Settings', shut: 'Close the settings', sound: 'Sound', loud: 'How loud', drawn: 'Draw the sounds, too', picture: 'Picture', pictures: ['small and quick', 'usual', 'sharp'], lines: 'Lines', turn: 'The mouse turns', drag: 'Looking around', slow: 'How fast', words: 'Words on the screen', calm: 'Less motion', lamp: 'The lantern goes out by itself after a minute',
  forget: ['Forget everything', 'The album is thrown away. Yes', 'It is forgotten.'],          // before, when one has clicked once, and after
}
// What goes wrong. Always what has happened, and what one can do.
export const TROUBLE = {
  webgl: 'This browser cannot draw the valley. A current Chrome, Edge, Firefox or Safari can.',
  made: 'The valley could not be made. Load the page again.',
  // A night that cannot be made: the train stops where there is no station. For whoever has stayed for another night the day does not end.
  stops: 'The train has stopped in the fields. Tonight it does not go on.', stays: 'It does not get dark today.', next: 'Another valley', home: 'Go back', desk: 'Back to the map',
  // A night that breaks while somebody is in it.
  breaks: 'Something has gone wrong, and nothing moves any more. All pictures are kept.',
}
// #endregion
