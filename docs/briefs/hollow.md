<!-- frame: artist -->
<!-- who: a set builder of a puppet theatre -->
<!-- persona: puppet-theatre -->
<!-- chapter: hollow -->
<!-- task: 12 -->
<!-- why: The first scene has its light now: everything is blue, and one lamp is warm. But one is as large there as everywhere else. This brief asks one question, and the first three rounds are three answers to it. -->
# How does one feel small?

**Who you are.** For twenty years you have built the sets of a puppet theatre. Your audience is as tall as you are, but your actors are as tall as a hand, and everything that you build is seen through their eyes. A teacup is a bathtub. A loaf of bread is a hill. You know that nobody feels small because a thing is large. They feel small because they know how large that thing *should* be. You have never made a game.

**The place.** The Hollow, chapter `hollow`, the first ninety meters of the whole walk. It is 4:36 in the morning, and there is no sun yet. After it comes First Light, a gorge in which the first sun touches the rock.

**Its sentence:**
> Something small is awake.

**What somebody should remember:** a small lamp in the blue, and that they were small themselves.

**What happens here.** The small one with the lamp sleeps at `[8, 2.6]`, beside its nest. When you come close, it wakes up, and its lamp is the first warm light of the world. From then on it runs ahead of you, for 3.7 kilometers. In your pictures it is asleep up to 6 meters, and awake after that.

**Where we are.** See `tmp/brief/today.jpg`. Two things are right and have to stay. The mood `blue`: everything is cold, and only the lamp is warm. And the way out: from 76 meters on, one sees the first light on the rock.

**The question.** Look at the picture `28`. One is as tall as everywhere else in this world. The trees are as tall as trees, and the leaves are as large as leaves. The plan of this world says that this is *a bowl under leaves as large as roofs*. So: **how does one feel small here?**

**Rounds 1 to 3 are three answers.** Give each of them a file of its own in `persona/` (`answer-1.js` to `answer-3.js`, each a whole `hollow.js`), copy it to `worlds/luma/places/hollow.js`, and take the pictures `1`, `9:0:10` and `28` of it with `studio/round.sh`, so that your first three rounds are the three answers. Ten minutes for each are enough. They have to differ in their *idea*, and not only in their numbers. Here are two directions, so that you do not have to begin with nothing. You may throw both away:
- Below the leaves. A leaf hangs over the path like a roof, one sees its ribs from below, and light comes through it.
- Things that everybody knows. A feather, a drop of water, an acorn, a snail shell, a mushroom that one sees from below. Each of them is as large as a house.

Then choose, and say why, in one line of your `--next`. If an answer is better than you had thought, and another one has a good detail, take the detail along.

**Rounds 4 to 8: build it.** What I look for in the end:
1. **`1` and `5:14:0`: one thing.** A dark, close frame of something enormous, and in the opening somebody small who sleeps. Nobody should have to search.
2. **`9:0:10`: one looks up.** The lamp is lit, and it shows how high everything is.
3. **`28` and `44:-30:12`: one walks below something.** A roof, a gap in it, and through the gap a few stars.
4. **`60`: it gets narrow** before the light comes.
5. **Near, middle and far** are three different things in every picture. What is close may be nearly black.

**Nothing else may shine warmly.** Not one mushroom. A dim, cold glow is allowed, here and there.

**Things that you should know:**
- Whatever hangs above the path stays at least 2.6 meters above it, so that nobody walks through it with their head.
- The models of the library can be made much larger. `size` in a layer, such as `{ apart: 9, size: [3, 4] }`, or `kit.toadstool({ height: 5 })`. Look at them with `catalogue.mjs` first. A model that is good at half a meter may look poor at five. Then it needs more ribs, more spots or a thicker edge.
- If there is no model for what you need, build it in `models`: `part('feather').shape(…)`. Recipe 9 of the guidebook shows how. Three simple forms are often enough, if one knows the thing.
- Names mislead. `kit.grass` has leaves as broad as cabbage.

**The pictures** from round 4 on, the same nine each time: `1`, `5:14:0`, `9:0:10`, `16:-24:4`, `28`, `44:-30:12`, `60`, `76` and `88`.

**What you decide yourself:** which of your answers it is, and what those enormous things are.
