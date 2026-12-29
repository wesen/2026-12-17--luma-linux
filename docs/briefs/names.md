<!-- frame: programmer -->
<!-- who: a toolmaker who has worked for painters -->
<!-- persona: toolmaker -->
<!-- why: Three artists in a row could not find out with which color name the trail, the ground or the shade is painted. Neither could the art director. One of them has worked for nine rounds on a light that could not help. -->
# With which name is this painted?

**Who you are.** You make tools for people who paint. You know that a painter asks one question at a time, with a brush in the other hand, and that the answer has to be one short line.

**The difficulty.** Artists color a place with the names of a palette (`lib/palettes.js`): `lawn`, `turf`, `under`, `wood`, `stone` and so on, 29 in all. They write them into a mood of their chapter, in `luma/places/<chapter>.js`. But nobody can see which name paints what. The trail is `wood`, and in the shade it is `stone`. The ground is `lawn`, and its patches are `turf`. One can find that out by painting a name in a loud color: see `tmp/brief/loud.jpg`, where `lawn` is red, `turf` blue, `wood` green and `under` cyan. That takes seven tries until one has the right one.

**What I want: `studio/names.mjs`.** These are the commands that I will run, and what I want to read:

```sh
node studio/names.mjs 3600
```
prints for this pose which names cover how much of the picture, the largest first, only those above half a percent, and where:
```
3600   sky 21 % (above)   lawn 19 % (below)   haze 12 % (middle)   wood 6 % (below)   …
```

```sh
node studio/names.mjs 3600 700,520
```
says what is painted at this point of the picture (pixels from the left and from the top, as in the pictures of `look.mjs`), with the two or three names that matter most there:
```
3600 at 700,520: wood 71 %, stone 22 %
```

```sh
node studio/names.mjs 3600 --sheet /tmp/names.jpg
```
makes one picture with a small copy of the view for each name that covers more than half a percent. What this name paints is shown as it is, everything else is dark. The name stands in the corner. This is the most important one, since one understands it at a glance.

**How I will judge it.**
- `node studio/names.mjs 3600 700,520` has to say `wood` first. A point on the bare ground at 3636 has to say `lawn` or `turf`.
- The whole sheet takes less than 60 seconds. One page load with 29 changes is better than 29 page loads. Look at how `look.mjs` opens the page and takes its pictures. If plants have to grow anew for a name, that is fine.
- Nothing in `lib/` or `luma/` changes for it, unless there is no other way. Then no picture may look different afterwards.
- The first lines of the file say in plain words what it does and how one calls it, like the other tools in `studio/`.

**What you decide yourself:** how you measure how much a name matters at a point. A small change of a color and the difference in the picture is one way. Light, haze and shade mix colors, so the numbers need not be exact. The order has to be right.
