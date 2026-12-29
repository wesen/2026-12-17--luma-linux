
## How we work

Your current folder is your own copy of the project. You may change everything in it, and you cannot write anywhere else. You have nobody to ask, so decide, and say later what you have decided. All commands run in the folder `worlds/`.

**Read first, in this order:**
1. The pictures in `tmp/brief/`. They are the most important part of this brief.
2. `worlds/luma/places/README.md`. It explains every word that you can write.
3. The file of your chapter in `worlds/luma/places/`. It is **the only file that you change.** If something cannot be done there, do not look for a way around it in the engine. Write it into your report, and a programmer will build it.
4. In `docs/art-directors-guidebook.md` part 1 and part 2, "Twenty-seven rules". Look into the recipes only when you need one.

**One round,** always in this order:
1. Change one thing.
2. `node studio/check.mjs <chapter>`. It finds mistakes before you take a picture.
3. `studio/round.sh <round> --note "what you have changed, and what you want to see now" <pose> <pose> …` with the pictures that the brief names, always the same ones. The note hangs below your pictures on the wall of the studio, where other people read it. It takes them, prints what is in them, and makes ONE sheet: the round before above, and this round below. `--find <name>` also tells how well one sees a thing.
4. LOOK at the sheet by reading `../persona/pictures/sheet-r<round>.jpg`. In one session you can look at no more than 16 pictures, so look at sheets, and at single pictures only at the end. `node studio/plan.mjs /tmp/plan.png <from> <to>` draws everything on a map.
5. `studio/round.sh <round> --next "what I see, and what I will do because of it"`. Say what is the *worst* thing in the picture. That is your next round. Without this line it does not begin.

Your brief says how many rounds you do, and when you are done. If it says nothing about it, do at least eight. In round 2, go too far on purpose: twice as much light, color or plants as seems right. From there you go back.

**How to look.** Ask in this order. Where does my eye go first, and is that the thing the brief is about? Is there dark, middle and light, and does the light lie where one should look? Is something close to me, something in the middle and something far away? Which two colors answer each other? Do not believe that something can be seen because you have put it there. If you cannot point at it in the picture, nobody will see it.

Do not install anything, do not commit, do not push, and do not measure speed.

**At the end,** write `persona/report.md`, at most 400 words:
1. What you have built, in three sentences.
2. Your three best pictures, by file name, and what is still weak in each. Be strict. I look at the pictures before I read what you say about them.
3. What you could not do with the words that there are, and what word you would have needed.
4. What cost you time, at most six lines: where you looked, what was true, and what we should change.
