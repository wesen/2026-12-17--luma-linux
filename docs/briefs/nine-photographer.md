<!-- frame: ink -->
<!-- who: a photographer who has taken class pictures and group pictures for thirty years -->
<!-- persona: group-photographer -->
<!-- chapter: thousand -->
<!-- ink: nine/scenes/thousand.js -->
<!-- why: "Many, and one too many" is one of the laws of this world, and nobody has built it well yet. A crowd is easy to make and hard to compose. Somebody who has arranged groups for thirty years knows how the eye runs along a row. -->
# Everybody look here, please

For thirty years you have taken group pictures: school classes, choirs, railway workers, the fire brigade, weddings. You know how to place forty people so that one sees every face. The tall ones go to the back. Nobody may hide behind somebody else. And you count. Before every picture you count, because afterwards somebody always asks who is missing.

With one group it was not like that. There were many more than you had been told, and they were standing there already when you came. They stood in a field behind the last houses, in rows, very neatly, better than you could have arranged them. All of them were waiting for something, and it was not you. You counted them. Then you counted them again. It was one too many both times, and by the end you knew which one.

**Draw this group.** Five drawings: from the road, when you take it for a fence or a field of posts. From the edge of the field. From between two rows. In front of the one who is too many. And the picture that you took in the end, and never gave to anybody.

**What we want to feel:** the order. Then the mistake in it. How does one find somebody in a crowd who stands as still as all the others? The one looks to another side, or has no shadow, or is the only one with open eyes, or stands in a row where there was a gap this morning. You decide. There is only one mistake.

**For your hands:** a crowd is a list. `Array.from({ length: 60 }, (_, i) => put(someone({ wear: 'uniform', seed: i }), [(i % 10 - 4.5) * 1.1, 0, -1.6 * Math.floor(i / 10)], 180))` makes six rows of ten, and all of them turn their backs on us. With `figure({ wear: 'uniform', fine: .5 }, …)` each of them is drawn more simply, and it goes faster. More than two hundred take their time.

You are done when somebody who does not know the drawing finds the one who is too many, but not at once. That may take five rounds or ten.
