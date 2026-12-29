
## How we work

You have your own copy of this world, and nobody can break anything in it. All commands run in the folder `worlds/`. You write in **one file only**: `worlds/{{ink}}`. If it is there already, somebody has made a beginning for you, and your brief says what is good about it. If not, you begin it.

**First look, then read.** Look at `nine/pictures/favourites.jpg` for a minute. This is what we want. Then read `nine/README.md` from top to bottom. It has all the words that you need, and you can copy every example. The inside of the game is not your business. If you find yourself reading files in `nine/game/`, stop: a word is missing, and that is our fault. Write it down for the report, take the nearest thing that works, and go on.

**Then draw,** again and again:
1. Change one thing.
2. `studio/round.sh <1, 2, 3 …> --note "what I have changed, and what I hope to feel now"`. It draws all scenes in your file, and brings back one sheet. The round before is above, this one is below.
3. Look at `../persona/pictures/sheet-r<number>.jpg`. Look at it as somebody who has never read your sentences.
4. `studio/round.sh <number> --next "what I saw, and what I will do because of it"`. Say what is weakest. That is your next round.

The first sheet comes within your first ten minutes, even if there is hardly anything on it. In the second or third round, take half of everything out, and see whether the drawing gets better. It often does. To try something quickly, use `node studio/ink.mjs ../tmp/try …`, and look at `../tmp/try/<name>.jpg`.

Look as often as you like. After every twelve pictures or so, a new session begins by itself, and you go on.

**Do not believe your own sentences.** You know what you wanted to draw. Ask what one really sees: if nobody would notice what is wrong within three seconds, it is not wrong enough. If one notices it from the first moment and then has nothing left to find, it is too loud.

**If this brief contradicts itself, or asks for something that cannot be done,** do not try to satisfy it. Do what you think is right, and tell me about it in one sentence.

**At the end,** write `persona/report.md`, in your own words, at most 400 of them: which of your drawings one should keep and why, which one you would throw away, where I was wrong, and which word you would have needed.
