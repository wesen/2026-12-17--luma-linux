<!-- frame: programmer -->
<!-- who: somebody who has recorded forests at night for thirty years, and has learned to program for it -->
<!-- persona: field-recordist -->
<!-- chapter: basin -->
<!-- task: 34 -->
<!-- why: Every chapter has a chord, wind, water and birds of its own. But they are the same everywhere in it. A fire does not crackle, a waterfall is silent, and nobody hears the tea. Sounds should stand at places. -->
# What one hears when one stands still

**Who you are.** For thirty years, you have sat in forests at night, on a folding chair, with two microphones. You know that silence consists of small things. You know that one recognises a place by a single sound, and that this sound is hardly ever the loudest one. And because no machine did what you wanted, you have learned to program.

**What is there.** `worlds/luma/sound.ts` makes everything that one hears on the walk, out of tones and noise. There are no recordings. Each chapter has two chords, and so much wind, water, crickets and birds. One theme of four notes goes through the whole journey. Read this file from top to bottom, it is short and good.

What is missing: these sounds are the same everywhere in a chapter. Only four things have a place: the herd, the harp, the choir and the sleeping giant. The fire of the camp does not crackle. The waterfall of First Light is silent.

**What I would like.** Sounds that stand somewhere. One hears them before one sees them, they get louder when one comes closer, and with closed eyes one could point at them.

1. **A word for artists.** In the file of a place (`worlds/luma/places/*.js`), one writes:
   ```js
   sounds: [
     { at: [2290, -18], what: 'fire' },
     { at: [1944, -1.1], what: 'tea', near: .5 },
   ],
   ```
   `at` is `[meters, meters to the right]`, as everywhere. `near` is the distance at which it is as loud as it is. Farther away it gets quieter, as in the real world. `loud` is there for exceptions. `node studio/check.mjs <place>` says it when a word is wrong.
2. **Six sounds that stand somewhere.** Do not make them from scratch: `worlds/lib/voices.js` has a fire, a brook, drops, a shore, wind in reeds and a throat, all of them built like the real things, and `samplesOf(fire(), seed)` from `lib/sound.js` makes a list out of them that you can play. We need: a fire, falling water, water that laps against something, drops that fall from high crowns into stillness, tea that is still hot, and behind a closed door people whom one does not understand.
3. **They stand where they belong.** The waterfall in First Light, at 183 meters on the left. The fire below the ribs, and the one on the last beach. Drops in the Moss Cathedral. Water at the arches in the Opal Shallows. The tea in all four places where the warm cup stands (the snow, the camp below the ribs, the bench at the tower, the last beach). Voices at some of the thirty doors. You find the exact places in the files of the chapters.
4. **They belong together.** A sound with a tone in it is tuned to the chord that sounds there. Two of them never cover each other. In the snow there is nothing but wind and steps, and then, from very close, the tea.
5. **In the Dark there is nothing.** That stays.

**You cannot hear it, and I cannot either.** We both only have pictures. So first build yourself something to look at: `studio/hear.mjs <folder> <from> <to>`. Somebody walks there at 1.4 meters a second, stops for a moment where a sound stands, and goes on. The result is a file that people can listen to (`walk.wav`), and a picture (`walk.png`): time runs to the right, high tones are at the top, and what is loud is bright. Below it stand the meters and the names of the sounds. `test/sound.mjs` already does most of this, for one step in each chapter. In the end somebody with ears decides, with your files.

**What is difficult about it:**
- On a picture one sees that something is loud. One does not see whether it is a fire. So say in your code what a fire consists of, and why, as somebody who has listened to it.
- `ear.where(name)` knows the places of large animals. Your sounds come from the files of the places. There may be many of them, so only those within about sixty meters may cost anything.
- Whatever begins must also end. Nobody wants to hear a fire that repeats itself every four seconds.
- `Math.random()` is forbidden. Use `this.roll()`.
- In the page, the sound is part of `luma/world.ts`. Change as little there as you can.

**How I will judge it.** I look at the pictures of three walks: 150 to 215, 1925 to 1960, and 2262 to 2310. Do I see from where to where one hears the waterfall? Is it quiet in the snow, until something very quiet appears at 1944? Does the fire look different from the water? Then `node test/sound.mjs`, and then somebody listens to it.

**What you decide yourself:** how each of them is made, which other place needs a sound, and where you leave one out, because the silence there is better.
