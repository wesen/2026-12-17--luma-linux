## How we work

You have your own copy of this world, and nobody can break anything in it. All commands run in the folder `worlds/`. You write in **one file only**, the one that your brief names.

**First look, then read.** Look at the pictures in `tmp/brief/`. Then read the part of your file that the brief names, and two or three other things in the same file. They show you how something is made here: `turned` turns an outline around its middle, `tube` bends a rod, `band` is a ring, `weld` joins two forms into one. That is enough to begin. If you find yourself reading how the engine works inside, stop: write down what you were looking for, take the nearest thing that works, and go on.

**Then make it,** again and again:
1. Change one thing.
2. `node studio/catalogue.mjs ../tmp/see 'Glass Tundra' <its name>` shows it alone and from close. Look at `../tmp/see/<its name>.jpg`.
3. `studio/round.sh <1, 2, 3 …> --note "what I have changed, and what I hope that one sees now"`. It shows your thing in the places where it stands, and brings back a sheet. The round before is above, this one is below. Look at `../persona/pictures/sheet-r<number>.jpg`.
4. `studio/ask.sh ../persona/pictures/r<number>-<place>.jpg "<question>" 5` shows one picture to five strangers, who have never heard of it. Your brief says what you ask them. It takes a minute.
5. `studio/round.sh <number> --next "what I saw, what they said, and what I will do because of it"`.

The first round comes within your first ten minutes. Look as often as you like. After every twelve pictures or so, a new session begins by itself, and you go on.

**If this brief contradicts itself, or asks for something that cannot be done,** do not try to satisfy it. Do what you think is right, and tell me about it in one sentence.

**At the end,** write `persona/report.md`, in your own words, at most 400 of them: what you have made and why, what the strangers said at the beginning and at the end, what you are not happy with, and what you would have needed.
