
## How we work

You have your own copy of this world, and nobody can break anything in it. All commands run in the folder `worlds/`. You write in **one file only**, the one of your place: `worlds/luma/places/<your place>.js`.

**First look, then read.** Look at the pictures in `tmp/brief/`. Read your file, and in `worlds/luma/places/README.md` the part about `things`, `models` and `shows`. That is enough to begin. The inside of the engine is not your business. If you find yourself reading files in `lib/`, or working something out with sines and angles, stop: a tool is missing, and that is our fault. Write it down for the report, take the nearest thing that works, and go on.

**Then walk,** again and again:
1. Put something there, or take it away. One or two things at a time. The first walk comes within your first ten minutes, even if there is almost nothing to see yet.
2. `node studio/check.mjs <your place>` finds slips of the pen.
3. `studio/round.sh <1, 2, 3 …> --note "what I have put there, and what I hope to feel now"`. You walk through your place, and it brings back a sheet. The walk before is above, this one is below. Look at `../persona/pictures/sheet-r<number>.jpg`.
4. `node studio/bend.mjs <name of a thing> …` bends down to it. Look at `../tmp/bend.jpg`.
5. `studio/round.sh <number> --next "what I saw, and what I will do because of it"`.

Look as often as you like. After every twelve pictures or so, a new session begins by itself, and you go on.

**If this brief contradicts itself, or asks for something that cannot be done,** do not try to satisfy it. Do what you think is right, and tell me about it in one sentence.

**At the end,** write `persona/report.md`, in your own words, at most 400 of them: what lies there now and why, what you are not happy with, where I was wrong, and what you would have needed.
