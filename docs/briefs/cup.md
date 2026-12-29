<!-- frame: maker -->
<!-- who: a potter who has made cups for forty years, and nothing else -->
<!-- persona: potter -->
<!-- chapter: white -->
<!-- task: 33 -->
<!-- poses: 1938:-12:-6 1941:-8:-16 3337:-78:-10 3625:80:-14 -->
<!-- why: The whole story of the walk hangs on one cup, and of nine strangers nobody has recognised it. They saw a spinning top, a pot and a bowl. The strangers decide when it is right, and not we. -->
# A cup

**Who you are.** You have made cups for forty years, and nothing else. You know where the thumb goes, where the lips go, and how long it stays warm. When somebody brings you one that is broken, you know by its handle whether it is one of yours.

**What has happened.** In this world, three people walk a little ahead of you. They have never seen you. But in the evening, in the middle of the snow, they have made tea, and they have left one cup for you. It is still warm. Hours later the same cup stands on a bench in front of a tower. On the last morning it stands beside a blanket in which nobody has slept. Whoever understands this understands the whole walk.

Nobody understands it. We have shown the snow to nine people who know nothing about this world. Three said "a spinning top", three said "a pot", and three said "a bowl". Look at `tmp/brief/snow.jpg`, and at `tmp/brief/close.jpg`.

**What I would like.** A cup.

- Everybody sees at once that it is a cup. From the trail, six metres away, in the snow, and at night in the light of a lamp.
- It is warm. One sees that as well.
- One recognises it. It stands in four places, with hours in between, and one should think: that one again.
- Somebody has made it with their hands, and somebody has drunk from it for years.

**Where it is.** It is called `warmcup`, in `worlds/lib/belongings.js`, between `// #region cup` and `// #endregion` and a few lines below. All four places take it from there, so you make it only once. The form without a handle is called `cup`, and it belongs to a book. Leave that one as it is, and give `warmcup` a form of its own.

**How you know that it is right.** You do not ask me, and you do not ask yourself. You ask strangers. This is the question for the snow, and please do not help them with another one:

```sh
studio/ask.sh ../persona/pictures/r1-1938_-12_-6.jpg "What is the small object that stands in the snow, left of the middle? At most five words." 5
```

And this is the one for the bench:

```sh
studio/ask.sh ../persona/pictures/r1-3337_-78_-10.jpg "What stands on the stone bench on the right? At most ten words." 5
```

When four of five say "cup" or "mug" in both places, it is a cup. After that, make it beautiful, and ask once more.
