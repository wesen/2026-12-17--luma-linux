<!-- frame: programmer -->
<!-- who: a programmer for landscapes in games, who has also built real walls of dry stone -->
<!-- chapter: gardens -->
<!-- why: The terraces of the Hanging Gardens should look as if somebody had built them, with a wall of dry stone along each edge. -->
# Walls of dry stone

**Who you are.** You program landscapes for games in which one walks. Before that, you spent two summers in the mountains and built walls of dry stone with your own hands. So you know how they hold: no joint runs through, the large stones lie at the foot and the flat ones on top, and the whole wall leans back a little.

**What is there.** In the Hanging Gardens, an artist writes `ledges: 4, terraces: .64` into the `land` of `luma/places/gardens.js`, and the sides of the valley become wide flat steps. `shaped()` in `luma/valley.js` calculates them. Between two steps the land goes up about 3.5 meters within two meters. Today this looks like natural rock: see `tmp/brief/today.jpg`.

**What I want.** An artist writes `walls: true` next to `terraces`, and a wall of dry stone stands along the front of each step, from its foot to its upper edge. See `tmp/brief/paint-over.jpg`. Only number 1 is yours. The flowers, the ivy and the person are for somebody else.

1. **One sees single stones,** from three meters away and from thirty. No two are alike, and no joint runs through several rows.
2. **It follows the edge** wherever that bends, without gaps between its parts, and it leans back a little.
3. **It never floats, and nothing looks out behind it.** Its foot stands in the ground, and its upper edge is level with the step above it.
4. **The top row is flat, and the sun lies on it.** That bright line is what one sees from far away.
5. **It ends well.** Where the steps end or get lower, the wall gets lower and stops.

**What is difficult about it:**
- The ground is a grid with one point for each meter. It cannot have a vertical face: its edge would have teeth as high as a person. So the wall has to stand in front of the ground and hide it.
- Where the edge runs is not stored anywhere. It follows from the same numbers as the land.
- Everything that stands in the world comes and goes in squares while somebody walks, and it has to be the same wall every time.
- Plants should grow on the steps and not out of the wall.

**How I will judge it.** By pictures at `1118:-40`, `1100`, `1140:60`, `1165:-70` and `1205:150`, and by one from three meters in front of a wall. Then I walk from 1080 to 1250 meters and look for gaps. And by `same.sh` at five places that do not use the word.
