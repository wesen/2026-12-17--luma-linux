// The sounds that one sees. A sound that matters stands in the picture as a word, drawn by hand, where it comes from (law 10). Twelve words, and no more.
//   DRAWN.slide     { word, kana, says, how, long, lean, size }
// word: what is drawn, in Latin letters. kana: what a Japanese page has in the same place; it is the usual word there and not always the same sound. says: the same for whoever cannot see the picture. how: thin (a fine shaky line), heavy (thick, with a flat edge), wet (it runs a little at its lower ends), wide (letters far apart, as the sound is long).
// long: how many seconds it stands. lean: degrees, up to the right. size: height of a letter in meters at the place where the sound is, when it is as loud as it gets.
// The last letters may be repeated for as long as the sound goes on: stretch('slide', 2) is SUUUUU.

// #region drawn
export const DRAWN = {
  rain:    { word: 'ZAAA', kana: 'ザァァ',  says: 'Rain on a roof.',                 how: 'wide',  long: 2.6, lean: -4, size: .6 },
  slide:   { word: 'SUUU', kana: 'スゥゥ',  says: 'A paper door slides.',            how: 'thin',  long: 1.4, lean: 0,  size: .35 },
  hinge:   { word: 'KII', kana: 'キィィ',   says: 'Wood on wood, slowly.',           how: 'thin',  long: 1.6, lean: 12, size: .3 },
  clapper: { word: 'TOK', kana: 'カチ',   says: 'Two sticks, far away.',           how: 'heavy', long: .8,  lean: 8,  size: .5 },
  step:    { word: 'PSHA', kana: 'ピシャ',  says: 'A wet step.',                     how: 'wet',   long: .9,  lean: -6, size: .28 },
  push:    { word: 'ZUZU', kana: 'ズズ',  says: 'Something heavy is being pushed.', how: 'heavy', long: 1.8, lean: -3, size: .5 },
  bell:    { word: 'GOOON', kana: 'ゴォォン', says: 'A bell, once.',                   how: 'wide',  long: 4,   lean: 3,  size: 1.6 },
  drum:    { word: 'DON', kana: 'ドン',   says: 'A drum.',                         how: 'heavy', long: .7,  lean: 6,  size: .8 },
  wind:    { word: 'HYUU', kana: 'ヒュゥゥ',  says: 'Wind in a narrow place.',         how: 'wide',  long: 2.2, lean: 14, size: .7 },
  open:    { word: 'PCHI', kana: 'パチッ',  says: 'An eye opens.',                   how: 'thin',  long: .6,  lean: 10, size: .16 },
  clap:    { word: 'BSA', kana: 'バサッ',   says: 'An umbrella, or wings.',          how: 'heavy', long: .8,  lean: 16, size: .45 },
  hush:    { word: 'SHIIN', kana: 'シィィン', says: 'All of them have stopped.',       how: 'thin',  long: 2.4, lean: 0,  size: .5 },          // drawn where nothing can be heard any more
}
// #endregion

// #region stretch
// The letter that is held gets longer: the last vowel of the word.
export function stretch(key, much = 0) { const w = DRAWN[key]?.word ?? ''; const at = Math.max(...['A', 'I', 'U', 'E', 'O'].map(v => w.lastIndexOf(v))); return at < 0 || much <= 0 ? w : w.slice(0, at + 1) + w[at].repeat(Math.round(much)) + w.slice(at + 1) }
// #endregion
