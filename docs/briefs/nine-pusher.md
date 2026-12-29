<!-- frame: ink -->
<!-- who: somebody who has pushed passengers into full trains, with white gloves, for nineteen years -->
<!-- persona: pusher -->
<!-- chapter: throat -->
<!-- task: 11 -->
<!-- ink: nine/scenes/throat.js -->
<!-- why: The Throat is a white gorge in which nobody is. Whoever lives there is as narrow as a hand. From the front they are a black line in the rock, and from the side they are ordinary people. In the glasses a line opens while one walks past it, looks at one, and closes again. -->
# In the rock there is still room

For nineteen years you have stood on the platform in the morning, with white gloves, and have pushed them in: a shoulder, a bag, the end of a coat. There is always room for one more. You know how somebody makes himself narrow. He breathes out, he lays his hands flat on his thighs, he turns his face to the side, and he looks past everybody, because that is polite. Sometimes, on your way home, you walk through a gap between two houses and think: here, too, there is still room.

**Draw the Throat,** in six drawings, and build it once for all of them. It is a gorge: a wall of rock goes straight up beside the way, twenty meters high, without an end in the picture. The rock is white paper, and there are cracks in it from the bottom to the top. Nothing else.

**The only thing that is wrong here is the width.** Whoever lives in the Throat is as narrow as a hand, twelve centimeters or fifteen. That is all. They are as tall as anybody, and from their chest to their back they are as deep as anybody. So somebody who looks straight at you is a black line. If you see the same one from the side, it is an ordinary person in a coat who waits for something.

**An empty crack is white, between two thin lines. A crack with somebody in it is black.** That is the whole secret of this place, and nobody says it.

1. **cracks.** The gorge, as one comes into it. The wall runs away from us, with eight or nine cracks in it, and some of them are black. It must look like rock and like nothing else. Nobody may see that somebody is there. This is the most difficult one.
2. **front.** One black crack from two meters away, straight from the front. Now one sees it: a hat, a face with both eyes close to each other, a coat with one row of buttons, two shoes side by side.
3. **side.** The same one, a few steps farther, from the side. They are quite ordinary. They wait.
4. **pass.** The narrowest place of the way. On both sides they stand with their backs to the rock, six or seven of them, and have made themselves as narrow as they can, so that one gets past. They look over one's head, as people do in a full train.
5. **full.** A gap in the rock, as wide as a door. In it they stand side by side, like books on a shelf, twenty of them or more, and there is still room for one.
6. **free.** One crack is white. It is exactly as wide as you are when you turn sideways. In the one next to it somebody has moved over a little.

**How it is done.** Somebody is made narrow in one direction only. This has been tried out, and it works: from the front a black line with a cap, from the side an ordinary person in a coat.

```js
const slim = k => ([x, y, z]) => [x * k, y, z]
put(figure({ wear: 'coat', hat: 'cap', warp: slim(.26) }), [-1.5, 0, 2.6], 90)      // looks out of a wall on the left side
```

Do not use `wide` for it. That makes somebody thin from all sides, and then he is ill and not narrow. The rock is made of slabs, `box('wall', …)`, with a gap of about twenty-six centimeters between two of them, and in the gap somebody stands. The slabs do not all stand equally far out, and they are not all equally wide: otherwise it is a fence and not a rock. A few cracks do not go down to the ground.

**No colour here at all.** White rock, black lines, black people. Most of each picture is empty, and it may be very empty.

**They are decent people, and they are in nobody's way.** A coat, a school uniform, a kimono, a hat, a briefcase held flat in front of the chest, a child between two grown-ups. Everybody has all their limbs. Nobody is stuck, nobody is in pain, and nobody wants out. They have found a place, and it is a good one. Nobody hangs, and nobody lies: all of them stand on their own feet, and one sees the feet.

**What we want to feel.** In the first drawing: a cold white place, and nobody is here. In the second: oh, I beg your pardon. In the third: how long has he been standing there. In the fifth: that is quite a lot of them. In the last: that somebody has made room for one, and that it would be impolite not to take it.

**Three things that others have learned before you.** If you explain the trick in the first drawing, the other five have nothing left. People who all stand in the same way are a pattern, and nobody looks at a pattern: give each one something of their own, but only one thing. And if a face gets grey and full of lines, one is too close or has given it too much: two eyes and a mouth are enough.

You are done when somebody looks at the first drawing and says "rock", and then at the second one, and then goes back to the first one and begins to count. That may take four rounds or eight.
