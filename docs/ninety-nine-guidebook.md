# The art guidebook of Ninety-Nine

*How to draw somebody whom one does not forget, on paper that is nearly empty*

![Somebody with hair down to the ground sits on a stool between red flowers. Behind them is the black Heap](pictures/nine-guidebook/cover.jpg)

Ninety-Nine is a valley at night, drawn in black ink on white paper. A last train brings you there, and you walk through ten districts. In each of them people live who are quite ordinary, except for one thing. Nobody wins, nobody chases you, and nothing is explained.

This book says how a place in this valley has to look, and why. It has the same form as [the guidebook of the long walk](art-directors-guidebook.md), but often it says the opposite. There a place gets better when it is full. Here it gets better when you take something away.

| If you | read |
| --- | --- |
| decide how something should look | parts 1 and 2 |
| draw people, things and rooms | parts 1 to 5, and then [all words for drawing](../worlds/nine/README.md) |
| build in the finished valley | parts 1 to 5, and then [how to build in the valley](../worlds/nine/VALLEY.md) |

**Contents**

1. [The valley in five minutes](#1-the-valley-in-five-minutes)
2. [Twenty-six rules](#2-twenty-six-rules)
3. [How to make a district](#3-how-to-make-a-district)
4. [When something looks wrong](#4-when-something-looks-wrong)
5. [Before you say "done"](#5-before-you-say-done)
6. [How this book stays true](#6-how-this-book-stays-true)

---

## 1. The valley in five minutes

### What we are after

![Eight drawings: somebody in a coat, under an umbrella, on a bench, two who fish with legs as high as a house, one who looks into an upper window, an arm with six elbows, somebody in a suitcase, somebody at a wardrobe](pictures/nine-guidebook/favourites.jpg)

These eight drawings are the measure for everything. The owner of the game said about this sheet: "This is my favorite aesthetic." Look at them for a minute before you read on. They have five things in common:

1. **Most of the picture is blank.** The paper is part of the drawing.
2. **Everybody is one black shape.** You would know them by their outline alone.
3. **One measure is wrong, and very wrong.** Or none at all, as with the first three.
4. **Everything else is in order.** The coat is buttoned, and the shoes stand side by side.
5. **The face is calm,** and made of a few thin lines.

This is what it looks like in the valley:

![Six places: the first view from the platform, the rice field, the head on the hill, red flowers, the gorge, the waiting room](pictures/nine-guidebook/six.jpg)

How much of each picture is blank paper, in percent:

| First view | Rice field | Head on the hill | Flowers | Gorge | Waiting room |
| --- | --- | --- | --- | --- | --- |
| 71 | 49 | 50 | 96 | 90 | 81 |

You can measure your own picture. From about 50 on it is right:

```sh
convert mine.jpg -colorspace gray -threshold 93% -format '%[fx:round(100*mean)]' info:
```

A number is a warning and no goal. A picture can be 90 percent white and still be boring.

### Six words that you need

| Word | What it means |
| --- | --- |
| **measure** | A length or a number of a body: how long the neck is, how many elbows there are |
| **district** | One of the ten places of the valley. Nine of them have one wrong measure each, and it belongs to the people who live there. In the tenth nothing is wrong ([rule 22](#rule-22-once-in-a-while-be-kind)) |
| **the free place** | The one spot in each district where somebody is missing ([rule 20](#rule-20-leave-one-place-free)) |
| **the Heap** | The black mountain in the middle. One sees it from nearly everywhere |
| **the glasses** | A VR headset. One can walk through the valley with it, or in a browser |
| **quiet** | The share of a drawing in which nothing is drawn. `ink.mjs`, our drawing program, prints it |

---

## 2. Twenty-six rules

### Paper and ink

#### Rule 1. Say in one sentence what stays with the visitor

![Six people stand across the way in a white gorge](pictures/nine-guidebook/sentence.jpg)

The sentence of this gorge is:

> Six people stand across the way, and make themselves narrow, one after the other, to let one through.

**Why.** Somebody who has walked through ten districts remembers one thing from each. If you do not decide which one it is, nobody will remember anything. The sentence also tells you what to leave out. The rocks and the mountains of the gorge are pale, because they are not in the sentence.

**How.** Write it down before you draw. It should have somebody in it, and something that they do. "A spooky forest" is no sentence. "The white way over the hill was a parting, and I have walked over somebody's head" is one. [The plan](../worlds/nine/plan.md) has such a sentence for each district.

**Check.** Show your best picture to somebody for five seconds. Take it away and ask what was in it. If they do not say your sentence, the picture is about something else.

#### Rule 2. Begin with nothing, and stop early

![The same person in the same room, once with a piano, a chest, desks, a lantern and a kettle, and once alone](pictures/nine-guidebook/empty.jpg)

*The person is the same in both, with legs that are twice as long as they should be. On the left one takes it for somebody who stands behind a desk.*

**Why.** Things hide each other. And in a full room one looks around, but in an empty one there is only one place to look. The emptiness is also what makes one wait for something.

**How.** One thing is near, one thing is far away, and one of the two is somebody. If a drawing does not work, take something out before you put something in.

**Check.** Cover each thing with your thumb, one after the other. If you do not miss it, it goes. When you draw with `ink.mjs`, it prints how much is quiet, and warns you below 50 percent.

#### Rule 3. The paper is white

![The same drawing on cream paper and on white paper](pictures/nine-guidebook/white.jpg)

**Why.** On cream paper it is an old drawing, and an old drawing is about somebody who has been dead for a long time. On white paper it is now.

**How.** The paper is `#ffffff`, everywhere and always. It is white at night as well. No grain, no stains, no yellow edges. The black is flat and has no shine. Between them is one flat gray, for hills that are far away. Only where they stand in the mist does it run out into white. We compared five: with a lighter one the hills had no weight, and with a darker one every picture was about hills.

**Check.** Pick the color of an empty spot in your picture. It has to be 255, 255, 255, or a point or two less where a JPEG has touched it.

#### Rule 4. Whatever is black far away is somebody

![Two people in the white river bed, one on the shoulders of the other, with very long legs and arms. They are black, and the bridge is gray](pictures/nine-guidebook/black-is-somebody.jpg)

*One has the legs, the other the arms, and they fish. The bridge runs past them and gets paler with every pier. They stay black.*

**Why.** This is the most important rule of the valley. Things get paler with the distance, and people never do. So a black stroke on the other side of the valley is a promise. Nobody tells visitors this rule. They learn it by themselves, and from then on an empty hill with one black dot is exciting.

**How.** The print does it for you with everything that is far away. But one walks up to everything, and halfway there it is black already. So do not leave large black things lying about: no black posts, no black bushes. Stairs are black lines on white. The only exception is the Heap, and the Heap is somebody, too ([rule 13](#rule-13-one-black-shape-holds-the-valley-together)).

**Check.** Look at your district from the other side of the valley. Count the black spots, and then count the people. It has to be the same number.

#### Rule 5. No color. If you need one, it is one

![Somebody between red and yellow things, and somebody with one yellow window](pictures/nine-guidebook/colour.jpg)

**Why.** In a black and white picture one looks at the colored spot first, always. With two of them the eye runs back and forth, and nobody looks at the person any more.

**How.** Leave it black and white. If something has to be found, such as the light of a train or a row of flowers, it may be one flat red *or* one flat yellow, in one place of the picture. No shading, no glow, no second color, and no blue. Red is for what somebody has put there with care: gates, bibs, flowers. Yellow is for light behind a window.

The Red Gates are allowed to be red all over. They can do that because it is white before them and white behind them. There is only one such place.

**Check.** `ink.mjs` warns you when red and yellow are in one picture. Then make the picture gray. If it falls apart without its color, the color was hiding a weak drawing.

#### Rule 6. A room is three lines

![A corridor made of a few lines, with six satchels on hooks](pictures/nine-guidebook/room.jpg)

*The corridor of the School: the edges of floor and ceiling, two rows of windows, six hooks.*

**Why.** Everybody has walked along a corridor in a school. Three lines are enough to bring it back, and then it is *their* school. Each thing that you add makes it a little more yours.

**How.** A wall is blank paper with a thin edge. Draw where the floor meets the wall, and where two walls meet, and stop. A door is a line around nothing. And do give people something to stand on: one thin line on the ground through their feet.

```js
rod('black', [[-9, 0, 9], [9, 0, -9]], .005)      // without it somebody floats, and with it somebody stands at an edge
```

**Check.** Take the people out. If the room is still interesting to look at, there is too much in it.

### Bodies

#### Rule 7. One measure is wrong, and it is very wrong

![An ordinary arm, an arm that is a third longer, and one that is much too long](pictures/nine-guidebook/arm.jpg)

*Ordinary, a third longer, and much too long.*

**Why.** Look at the one in the middle. It looks like a mistake by the artist. On the right it can be no mistake, so it must be true. That is the whole trick of this world.

Two wrong measures are weaker than one. Somebody with a long neck *and* six arms is a monster, and a monster is nobody.

**How.** Choose one measure and at least double it. Some of ours are ten times too long. Say it with one word, and leave all the others alone:

```js
figure({ wear: 'coat', leg: 1.75 }, { weight: .8, look: [-20, 16, 0] })      // an ordinary leg is .82
```

It can also be the number of joints, the width, the height, or the direction in which a head looks. [Twenty-four of them](../worlds/nine/README.md) stand on one page with their code. Do not take one that belongs to another district: the neck is the Village, the width is the Throat.

**Check.** Ask somebody what is wrong with this person. If they answer with one word, it is right. If they say "it looks strange", make it longer.

#### Rule 8. Everything else is in order

![An old man with a cap of hair looks at us over his own back, in a friendly way](pictures/nine-guidebook/polite.jpg)

*He looks at you over his own back. He is friendly, old and a little tired.*

**Why.** Nobody is afraid of a scream for long. But if somebody whose head sits the wrong way round nods at you politely, you will think about it on the way home. It has to be somebody whom you might meet at a bus stop.

**How.** Give them ordinary clothes and an ordinary reason to be there. They wait, they sit, they fish, they look for something, they have an appointment. Whatever is wrong does not hurt, and they have got used to it. Nobody attacks. Nobody screams or bleeds. No teeth, no claws, no torn clothes.

**Check.** Say what this person is doing, without mentioning what is wrong. "He is waiting for the train." If there is no such sentence, they are only there to frighten people.

#### Rule 9. A face is a few thin lines, or it is blank

![Four faces: two with gray smudges for eyes and mouth, and two with a few clear lines](pictures/nine-guidebook/faces.jpg)

*All enlarged. The two on the left look like skulls. The two on the right are the same man after the repair.*

**Why.** The eye finds a face before it finds anything else. If the lines run together, it becomes a skull, and then the whole person is a different one.

**How.** Two lids, a nose, a mouth, and that is it. No shading, and no lines for the cheeks. When somebody is so far away that a stroke has no room, leave it out. A white spot below black hair is still a face. A gray spot is dirt. Most of the time the ordinary, calm face is the right one, even for whoever has the longest neck.

**Check.** Take the picture from one meter, from four, and from ten, and enlarge each face. There may be fewer lines from far away, but none of them may be gray.

#### Rule 10. Nobody looks dead

![Black hair on the fourth hook, in many loose strands down to the floor, between satchels](pictures/nine-guidebook/hair.jpg)

*The hair in the School fans out right below the hook, into many loose strands. So it is hair, and not somebody who hangs there.*

**Why.** It would be easy, and it would be cruel. Some people who play this have lost somebody. And whoever is dead cannot be polite to you any more.

**How.** This is the one rule without an exception:

- **No line around a throat,** and none that ends at a head from above. A long neck needs care: a band below the chin looks like a cut.
- **Hair is many thin strands,** loose and spread. One thick strand above a head is a rope. This has happened to us twice, and neither drawing came into the valley.
- **Whoever is folded or lies down is awake.** They have their eyes open and look at you, or they are obviously comfortable.
- **Both feet are on the ground,** or somebody sits. Nobody dangles, and nobody is held up by the head. In the Dry River, two people fish a shadow out of the stones and hold it by its head. From far away it looks like somebody who hangs there. This is still open.

**Check.** Make the picture as small as a stamp. Look at the outline, and not at what you know about it.

#### Rule 11. In a crowd, everybody has one thing of their own

![Ten people in the same coat, and ten people with different clothes and heights](pictures/nine-guidebook/crowd.jpg)

**Why.** Ten people who are all the same are a pattern, and nobody looks at a pattern. In black coats and caps they become soldiers as well, and nobody here is a soldier. On the right one begins to look for people whom one knows.

**How.** Give each one a different piece of clothing, or another height, or something in the hand. One thing is enough. Then let them all do *the same*. That is what makes a crowd uncanny: they are all different, and they all look away.

```js
const WHO = [{ wear: 'coat' }, { wear: 'work', hat: 'straw' }, { wear: 'kimono' }, { wear: 'uniform', high: 1.38 }]
```

There is one exception. When they are all the same person, on purpose, they have to be *exactly* the same.

**Check.** Point at one of them and describe them, so that somebody else finds them.

### Space

#### Rule 12. Draw everything for three distances

![Three folded people on the Heap, above from some steps away, below from close by](pictures/nine-guidebook/distances.jpg)

*Above from some steps away, below from close by.*

**Why.** Nobody appears in front of a picture here. They come walking, and they see your drawing for half a minute before they reach it. If it is the same from everywhere, this half minute is lost. The suitcase on the Heap is luggage from ten steps away. From five it has a face.

**How.** Decide what it is each time:

| From | It is | Example |
| --- | --- | --- |
| far away | a black spot, and one wants to know | something stands in the field |
| about ten steps | something ordinary | a suitcase, a wood, a queue |
| two steps | somebody | and they have been looking at you for a while |

**Check.** Take three pictures from the way on which one comes, from twenty meters, eight and two. Write one sentence below each. If two sentences are the same, one distance is still empty.

#### Rule 13. One black shape holds the valley together

![The Heap from four places. From one of them it has a face](pictures/nine-guidebook/heap.jpg)

**Why.** White paper has no up and no far. Without something large, one is lost after three turns. The Heap is black at every distance. One sees it from the platform, over the roofs and through the hair, and one always knows where one is.

**How.** Leave a gap where one can see it from your district, and let your own people be small in front of it. Do not build a second large black thing. What stands near may be large and black: a roof, a wall, the edge of a door. It is gone after a few steps.

**Check.** Turn round once at every important spot of your district. In one of the directions the Heap should be there. If it is hidden everywhere, that has to be on purpose, as in the corridor of the School.

#### Rule 14. Put somebody small beside whatever is too large

![A black head as large as a hill with a white ear, and a small person who whispers into the ear](pictures/nine-guidebook/small-one.jpg)

*Left, it is a hill with an ear. Right, somebody stands in the ear and tells her something.*

**Why.** Nobody knows how large an ear is if it lies on a hill. It could be a sculpture. Then one sees who is standing in it, and in that moment the hill becomes a head, and one is standing on it.

**How.** Put an ordinary person right beside the large thing, touching it if possible, and give them something to do. They should be the *second* thing that one notices. So make them black, but not in the middle of the picture.

**Check.** Take the small one out, and take the picture again. If nothing is lost, they stand in the wrong place.

#### Rule 15. Let whoever turns round see something else

![Somebody under an umbrella with a face, and the same person from the other side, with buttons and hair instead of a face](pictures/nine-guidebook/turn-round.jpg)

*The first person whom one meets. He has his back to you, and he looks at you. Then one walks past him and turns round: buttons, a collar, and hair.*

**Why.** Whoever has passed somebody strange turns round. That is a gift: you know that they will look, and you know from where.

**How.** Decide for each figure what one sees after one has gone by. Often the ordinary side comes first and the wrong one second. Sometimes it is enough that somebody is still standing exactly as they did. And sometimes the best thing is that there is nobody any more.

**Check.** Take each main picture a second time, from ten steps behind the figure, looking back.

#### Rule 16. Put lines into groups, and leave one large gap

![Forty lines at equal distances, and the same forty in four groups](pictures/nine-guidebook/lines.jpg)

*Forty lines each time.*

**Why.** Equal distances are a fence, and one stays outside. With groups there is a dense part and an open part, and through the open part one goes in.

**How.** Three or four groups, each with another number of lines, and one gap that is larger than all the others. The lines of a group are not equally thick. This is true for trees, hair, rain, cracks in a wall, posts and people.

**Check.** Where does your eye go in? If it finds no place, make the gap twice as wide.

### Time

#### Rule 17. Nothing changes while one looks

![A crowd in the rice field with one free ring, and the same crowd with somebody in it](pictures/nine-guidebook/stays.jpg)

*Look at the ring in the middle. Left it is free. Then one has stood in it for a while, has gone away and looks back.*

**Why.** If something jumps out, one is startled for a second, and after that one knows how it was done. If something *has* changed, one begins to doubt oneself. Was he standing there before?

**How.** Whoever comes, goes or is suddenly nearer waits until nobody looks. In the valley, `unseen(x, y, z, r)` is true when a ball with the radius `r` (in meters) around this point is outside of what the visitor sees. Calm movements are allowed at any time: a head that follows you, a hand that combs. What is forbidden is appearing.

**Check.** Take a film (`night.mjs --film 8:2`) and look at two pictures in a row. If you see somebody arrive, the rule is broken. This is also true from the other end of the valley, because on white paper one sees them there.

#### Rule 18. Do it again, and change one thing

![The same corridor three times. The hair at the fourth satchel gets longer](pictures/nine-guidebook/again.jpg)

*The first, the third and the sixth time.*

**Why.** The first time one looks at a corridor. The second time one compares. From then on the visitor does the work for you, and looks at every hook. One single thing that has changed is much worse than five.

**How.** Repeat exactly, to the last line, and change one thing each time. Always the same one, and always in the same direction. Do not point at it: no light, no sound. Three times are the least, and six are not too many.

**Check.** Put two rounds on top of each other, with `compare` for example. Only one spot may be different.

#### Rule 19. They look where one looks

![People in the rice field, seen from the front. Their coats face us, but on all heads there is only hair](pictures/nine-guidebook/where-one-looks.jpg)

*One stands in the middle of them and has turned round. Their buttons face you, and their faces do not. They have turned their heads as you have turned yours.*

**Why.** The strongest thing that a drawing can do is to notice you. No sound and no shock is needed for it. In the glasses one turns one's own head, so it should be stronger still.

**How.** Let them do what the visitor does, a moment later. The ones nearby begin at once, and those at the end two seconds after them. It should take a while before one understands that one is doing it oneself. Use it rarely. If everybody in the valley looks at you, nobody does.

**Check.** Stand there and turn your head slowly to the left. Then keep still. Only the last movement should come after you have stopped.

### What it is about

#### Rule 20. Leave one place free

![Six people sit on a bench, and the fourth has no face](pictures/nine-guidebook/free.jpg)

*The waiting room. Whoever has stood still at the free seat sits there later, as the fourth one. The face is blank, because one does not know oneself from outside.*

**Why.** This is what the whole game is about. In every district there is one place where somebody is missing: a ring on the water, a hook between two others, a stool with a comb on it. Whoever stands still there stays there. One goes on, and later somebody is standing in that place, and it is oneself.

**How.** Build the row first, and then take one out. A gap says more than a chair on its own. The place has the size of a person, one can reach it on foot, and it looks as if it had been kept for somebody. It is an invitation, so nothing lies in wait there, and one can leave again.

**Check.** Somebody who walks past should not notice it. Somebody who stops for ten seconds should. If it is the first thing that one sees, it is too loud.

#### Rule 21. Explain nothing

![The Heap with two eyes and a mouth made of windows, seen from the one place where it is a face](pictures/nine-guidebook/one-place.jpg)

*The Heap has a face. One sees it only from one spot of the valley, and only if one stands still there.*

**Why.** What somebody finds out alone belongs to them. They will tell others about it. What a sign tells them they have forgotten at the next corner.

**How.** No arrow, no light on it, no sentence about it, no sound when it is found, and no list of what has been found. The signs in the valley say what signs say: the name of a station, waiting room. If you are afraid that people miss it, let them miss it. Put it where they will stop for another reason.

**Check.** Take out whatever you have added so that people understand it. Then ask three people. If one of the three finds it, leave it like that.

#### Rule 22. Once in a while, be kind

![Twenty small figures of stone stand shoulder to shoulder with their backs to us. Beyond them somebody with enormous legs bends down](pictures/nine-guidebook/rest.jpg)

*Twenty small figures of stone, with their backs to you. They stand between you and him.*

**Why.** Somebody who has been uneasy for twenty minutes gets used to it. One friendly place makes them soft again, and the next district works like the first one. Also, it is a sad game more than a cruel one, and here one feels it.

**How.** Among the ten districts one has nothing wrong. Within a district there should be one spot where nothing happens and one can sit down. And whoever is frightening should be friendly at the second look.

**Check.** Ask people afterwards whom they liked. If there is nobody, something is missing.

#### Rule 23. A sound has one wrong measure as well

![The sounds of eight places, drawn: time runs to the right](pictures/nine-guidebook/sound.jpg)

*Eight places, drawn as sound. Time runs to the right, and high notes are at the top.*

**Why.** Eyes can be closed, and ears cannot. So here one needs even less. What can be measured in a sound is its time, and that is what we get wrong.

**How.** Take something that one hears every day. Then let it last too long, go backwards, or come once too often. A sliding door is closed, and it takes fourteen seconds. A ball comes *up* the stairs. Somebody in the loudspeaker breathes in for eleven seconds. One at a time, and then for a while nothing but the rain. No screams, and no music that says what to feel.

**Check.** Play it to somebody without a picture. First they should say what it is, and only then that something is wrong with it.

### Craft

#### Rule 24. White on white: paint it black once

![Somebody waves on the white plain, behind the yellow light from the windows of the train. Between the stripes of light there are gray patches](pictures/nine-guidebook/white-on-white.jpg)

*He should stand on a white plain. The gray patches are mountains, six hundred meters below. The program had never drawn the plain, and nobody had noticed.*

**Why.** On white paper, one cannot see that something white is missing. We had photographed this scene many times and found it right. A smooth white body had also been lying in every stair of the valley, and it hid the longest stair completely.

**How.** When you have built something white, make it black for one picture. Then you see where it is, how far it goes and what it covers. After that make it white again.

**Check.** Look down, and look from the side. People always look at people, and you do, too. So take one picture without anybody in it.

#### Rule 25. What is far away needs fewer and larger parts

![A crowd on the white plain, seen from the last train. The nearest are 28 meters behind the one in front](pictures/nine-guidebook/far-away.jpg)

*Those in the back are about 30 to 50 meters away. A long neck is still a long neck there. A chair was only four small ticks.*

**Why.** The pen has one thickness. From forty meters away a chair, a comb and a hand are as thin as its line, and between two lines there is no room left. Then they turn into gray dirt.

**How.** Give each figure *one* large feature that sticks out of the outline: a neck, an umbrella, a mane. Make it steeper and simpler than it is from close by. For faces, a white spot without lines.

**Check.** Take the picture as wide as it goes (`--wide 3600`) and enlarge the far part. If you can still say who it is, it is right.

#### Rule 26. Look at other nights, and keep the good accidents

![Red posts in complete darkness, and the ways in and out](pictures/nine-guidebook/accident.jpg)

*Night 27. The red gates run through the mountain exactly where the last train goes in. Nobody has planned this.*

**Why.** There are 99 nights, and the valley is another one each time. What fits perfectly in night 1 can stand on a cliff in night 36, and nobody notices, because everybody always looks at night 1. But chance also has better ideas than we have. These gates were not planned, and neither was the yellow train far below the free stool in night 36.

**How.** Look at your district in at least five nights. When something looks strange, ask first if it is wrong or only new. If it is good, keep it, and write down why, so that nobody repairs it.

**Check.** `studio/far.sh studio/night.mjs ../tmp/try 36 --hour 22 38.7,147.4:0` takes a picture in night 36. The last part says where you stand and where you look. Before you say "done", the programs in [the valley's manual](../worlds/nine/VALLEY.md#before-you-say-done) ask all 99.

---

## 3. How to make a district

A good order. The first four steps cost little, and they decide most.

1. **Write the sentence** ([rule 1](#rule-1-say-in-one-sentence-what-stays-with-the-visitor)).
2. **Choose the measure** that nobody else has ([rule 7](#rule-7-one-measure-is-wrong-and-it-is-very-wrong)), and the ordinary thing that these people are doing ([rule 8](#rule-8-everything-else-is-in-order)).
3. **Draw it in six small drawings:** from far away, from ten steps, from two, the same from behind, the free place, and one that you do not know yet.
4. **Take one thing out of each drawing.**
5. **Build it on one spot of the valley,** and walk up to it. A drawing shows it from one side. Now one comes from the other.
6. **Say what changes** while nobody looks ([rule 17](#rule-17-nothing-changes-while-one-looks)), and what one hears ([rule 23](#rule-23-a-sound-has-one-wrong-measure-as-well)).
7. **Put your best picture next to the eight** from part 1. Which one would you hang on your wall? Say why, and repair the first reason.

A drawing for steps 3 and 4 is a few lines, and it takes about a second:

```js
// worlds/nine/scenes/mine.js
export const scenes = [
  { name: 'waits', says: 'Somebody waits in an empty room.', from: [2.6, 1.5, 6.4], look: [0, 1.0, -1], lens: 30,
    make: ({ floor, box, figure }) => [floor(),
      box('wall', [-3, 3], [0, 2.8], [-3.2, -3]), box('wall', [-3.2, -3], [0, 2.8], [-3, 4]),
      figure({ wear: 'coat', leg: 1.75 }, { at: [-1.5, 0, -1.6], turn: 20, weight: .8, look: [-20, 16, 0] })] },
]
```

```sh
cd worlds
node studio/ink.mjs ../tmp/mine nine/scenes/mine.js
```

The pairs of wrong and right drawings in this book are made in the same way. They are in [`worlds/nine/scenes/rules.js`](../worlds/nine/scenes/rules.js), and you can copy from there.

---

## 4. When something looks wrong

| What you see | Why | What to do |
| --- | --- | --- |
| It is empty and boring | Nobody is there, or nobody can be seen from where one comes | One black spot, far away ([rule 4](#rule-4-whatever-is-black-far-away-is-somebody)) |
| It is empty, and still one does not know where to look | Two things are equally strong | Take one out ([rule 2](#rule-2-begin-with-nothing-and-stop-early)) |
| It looks like a mistake | The measure is only a little wrong | Double it ([rule 7](#rule-7-one-measure-is-wrong-and-it-is-very-wrong)) |
| It looks like a monster | Two measures are wrong, or the face is | One measure, and a calm face ([rule 8](#rule-8-everything-else-is-in-order)) |
| It is funny | Somebody makes a gesture, or a face is too large | Hands down, mouth closed. Let them wait |
| Somebody looks like a skull | Lines in the face run together | Leave lines out ([rule 9](#rule-9-a-face-is-a-few-thin-lines-or-it-is-blank)) |
| It looks like a rope | One thick line above a head | Many thin ones, spread, or another idea ([rule 10](#rule-10-nobody-looks-dead)) |
| They look like soldiers | The same clothes, in rows | [Rule 11](#rule-11-in-a-crowd-everybody-has-one-thing-of-their-own) |
| It looks like a fence or a curtain | Lines at equal distances | [Rule 16](#rule-16-put-lines-into-groups-and-leave-one-large-gap) |
| Everything is gray | Hills are the largest shape in the picture | Bring somebody or something black closer, or turn the view to the Heap |
| It looks old | The paper is not white, or something is shaded | [Rule 3](#rule-3-the-paper-is-white) |
| Somebody floats | They touch nothing | One thin line on the ground through the feet ([rule 6](#rule-6-a-room-is-three-lines)) |
| Nobody understands it | Mostly that is right | [Rule 21](#rule-21-explain-nothing). Only if nobody has even stopped, it is too quiet |

If it is not the drawing but the program, look into [the same table in the valley's manual](../worlds/nine/VALLEY.md#when-something-looks-wrong).

---

## 5. Before you say "done"

- [ ] I can say in one sentence what stays with the visitor.
- [ ] At least half of each main picture is blank, and the paper is `#ffffff`.
- [ ] Whatever is black in the distance is somebody.
- [ ] There is no color, or there is one, in one place.
- [ ] One measure is wrong. Somebody else has named it with one word.
- [ ] I can say what these people are doing without mentioning what is wrong with them.
- [ ] As small as a stamp, nobody looks as if they were dead or hanging.
- [ ] I have a picture from twenty meters, from eight and from two, and they say different things.
- [ ] I have walked past everybody and turned round.
- [ ] Nobody appears while one looks.
- [ ] One place is free. It is quiet, and one gets there on foot.
- [ ] Nothing points at anything.
- [ ] There is a spot where nothing happens.
- [ ] I have painted everything white black once.
- [ ] I have looked at five other nights.
- [ ] My best picture has hung next to the eight, and I would hang mine on the wall as well.
- [ ] I have written down what I tried, also what did not work.

---

## 6. How this book stays true

This is the first version, from 29 December 2026. The rules come from one day and one night of work on the valley, and nearly every one of them was paid for with a mistake. The long story is in the two workshop journals of Ninety-Nine.

Some of it we do not know yet. Nobody has looked at the valley through the real glasses, and nobody has told us how the sounds are. So rules 19 and 23 say what we expect.

If a rule turns out to be wrong, change it here, and add a picture that shows why.
