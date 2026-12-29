# Only the thicket is left

You did the most difficult thing at once. From 2900 to 2922 metres, one walks out of a sea of light into real darkness, and it takes only a few steps. The pond is quiet, and the great flower stands alone. **All of this stays exactly as it is.** And your report was right in every sentence.

What is left are thirty metres: the thicket from 2866 to 2896.

**1. Nobody should have a leaf in the face.** At 2866 a blade of grass lies across everything like a bar, and at 2890 a black leaf covers half of the world (`tmp/brief/free.jpg`). People walk there with glasses on, and have this leaf a hand's breadth before their eyes. Whatever is taller than a knee stands beside the trail: `clear: .3` and more, never below 0.

**2. The roof begins above your outstretched hand.** If one only makes the trail free, the thicket is open at the top, and then it is a flower bed. So what stands beside the trail has to be tall, and has to lean over it up there, from both sides (`tmp/brief/hall.jpg`). At 2866 this is good already in my try. But from 2874 to 2894 the left side was open again. Close it. One should see the night only through gaps. And then, at 2898, it is over.

**3. Light comes through a leaf.** You wrote it yourself: walls instead of light behind leaves. Two words change that, and I have tried them. `.shade('lawn')` or `.shade('mint')` gives the dark side of a plant a colour, and `.glow(.3)` lets a little light shine through it. Not on all of them. A leaf shines where a lamp stands behind it.

**4. One meadow is not like the next.** Everything glows in the same pink now, and after ten steps one does not see it any more. You know this: in one place there is only one kind, and twenty steps farther on there is another one. Make three places out of these thirty metres. Pink may be in one of them.

These are the words of my try. They stand in your file where you had the roof, the fronds and the leaves:

```js
.trees(kit.parasol({ height: 4.6, wide: 2.3 }).shade('mint').glow(.4), { apart: 2, size: [.9, 1.2], dense: thicket, clear: .5, lean: .7, name: 'parasol roof' })
.trees(kit.fernpalm({ height: 4.6, fronds: 16 }).shade('lawn').glow(.25), { apart: 2.2, size: [.9, 1.2], dense: thicket, clear: .4, name: 'fern arch' })
.bushes(kit.broadleaf({ height: 2.1, leaves: 9, wide: .65 }).shade('lawn').glow(.34), { apart: 1.3, size: [.8, 1.3], dense: thicket, clear: .4, name: 'thicket leaf' })
```

They are a beginning, and not the solution. You are done when you want to stay in there, although you know that the best is still to come. That may take four walks.
