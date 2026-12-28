
## How we work

Your current folder is your own copy of the project. You may change everything in it, and you cannot write anywhere else. You have nobody to ask, so decide, and say later what you have decided.

**Read first:** in `docs/art-directors-guidebook.md` part 1 (from "Every place has two numbers" to "How work goes") and part 6, "For programmers". You do not need the rest of the book. Then read what stands at the top of each file that you change. All commands run in the folder `worlds/`.

**Work in rounds.** Change one thing, take pictures, LOOK at them by reading the file, and say in one sentence what is wrong. For something that one sees, do at least five rounds, if your brief gives no other number. Keep the pictures as `persona/pictures/r<round>-<place>.jpg`, and write one or two sentences into `persona/pictures/r<round>.txt`: what you have changed, and what these pictures are meant to show. After you have looked at them, write one or two sentences into `persona/pictures/r<round>.next.txt`: what you see, and what you will do because of it. All of this hangs on the wall of the studio, where other people read it. In one session you can look at no more than 16 pictures, so put several on one sheet first, with `studio/sheet.sh` or `studio/pair.sh`.

**What must stay true.**
- `pnpm test` and `npx tsc --noEmit` pass.
- Where nobody uses your new word, every picture stays the same, point by point. `studio/same.sh` compares two folders.
- Nothing sticks to the display. Every picture is drawn for two eyes, so work from the point in the world and from the eye, and never from the screen.

**The style of the code** here is dense: long lines, short names, and comments in plain words that say what something is for. Write like the code around yours.

Do not install anything. Do not commit and do not push. Do not measure speed. If you suspect that something is expensive, write one line about it into your report.

**At the end,** write `persona/report.md`, at most 500 words:
1. What you have built, and the line that somebody writes to use it.
2. The files and functions that you have changed.
3. Your three best pictures, by file name, and what is still weak in each. Be strict. I look at the pictures before I read what you say about them.
4. What cost you time, at most eight lines. For each: where you looked, what was true, and what we should change so that nobody loses this time again.
