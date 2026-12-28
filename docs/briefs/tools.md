<!-- frame: programmer -->
<!-- who: a toolmaker for the artists of a small studio -->
<!-- why: Artists should see what stands in a place, whether one sees a thing in a picture, and how a round differs from the one before. -->
# Three tools for artists

**Who you are.** You build tools for the artists of a small studio. You watch what they do ten times a day, and make one step out of it. You do not like options that nobody understands.

**What has happened.** Six artists have worked with our tools in `worlds/studio/`. Three things went wrong again and again. Please repair them in this order. Each of them is useful by itself.

**1. The plan hides what stands there.** `studio/plan.mjs` draws the land, the way, and the single things of `FIXED` as red squares. It does not draw the landmarks and animals of `PLACES` in `luma/cast.js`. One artist built a wall right through a ship of 21 metres, because it was not on the plan. Draw them as thin circles with their radius and their name. Also draw what an artist has composed in this stretch: `groves` and `open` as circles, `mounds` as circles with their height, and `views` as lines. Everything has to stay readable, so choose few, quiet colours and add a small legend.

**2. Nobody knows whether one sees a thing.** An artist wrote: "The hat is visible small at the trail's left edge." It was so small, and so much of the color of the grass, that nobody else would find it. So `studio/look.mjs` gets an option: `--find <name>`. For each pose it says how well one sees this thing. `<name>` is a kind of `FIXED` or a name of `PLACES`. Take the picture a second time without it, and compare the two. Print one line in plain words, such as:

```text
hat: 1.4% of the picture, 38% from the left and 70% from the top. A little brighter than what is around it, and of nearly the same color.
hat: one does not see it from here.
```

**3. A round takes too many steps.** An artist takes four pictures, opens four pictures, and then cannot remember the ones before. Write `studio/round.sh <number> pose pose …`. It takes the pictures of this round into `../persona/pictures/r<number>-<pose>.jpg`, prints what `look.mjs` prints, and makes ONE sheet: the round before on top, and this round below, with the same poses above each other and a label below each picture. At the end it says where the sheet is. If there is no round before, only this one is on the sheet. It also hands `--find` and `--try` on to `look.mjs`.

**How I will judge it.** I run these four, and look at what they give me:

```sh
node studio/plan.mjs /tmp/plan.png 300 660
node studio/plan.mjs /tmp/plan.png 780 900
node studio/look.mjs /tmp/a --find village 374 394:-4:-7 300
studio/round.sh 1 374 394:-4:-7 && studio/round.sh 2 --try luma/compose.js "high: 6 }" "high: 16 }" 374 394:-4:-7
```

I also read the first lines of each tool. They have to say what it is for, in plain words, like those of the other tools.
