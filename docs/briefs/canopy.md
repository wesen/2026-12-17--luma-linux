<!-- frame: programmer -->
<!-- who: a stage lighting designer who has learned to program shaders -->
<!-- chapter: cathedral -->
<!-- why: The crowns of the Moss Cathedral should take most of the light away, so that a clearing really opens. -->
# The shade below crowns

**Who you are.** You build light for the stage. You have hung thousands of lamps, and you know that an audience looks where the light is, and that light only counts if there is darkness around it. Later you learned to program shaders.

**What is missing.** The Moss Cathedral is a forest of trees as thick as houses, and yet it is as bright as a park. The crowns throw shade, but only up to 24 meters from the visitor. Beyond that, all ground lies in the sun. So nothing can *open*, because nothing is closed.

**What I want.** An artist writes `canopy: .8` into a mood, from 0 to 1. Then the crowns take so much of the sunlight. What is left comes through in small, soft flecks, a few in each square of ten meters, and they tremble very slowly. In a clearing, the sun comes in completely. The artist has already said where the clearings are: `open: [{ at: [848, 0], r: 15, high: .5 }]` in the `land` of a chapter. The edge of the light is soft, about four meters wide, and it is not a circle: its outline is uneven, like a gap between crowns.

Look at `tmp/brief/paint-over.jpg`. I have painted there how the light should fall: dark at the sides and in front, and one place in the light. (The hat and the numbers are for somebody else.)

**How others have done something like it.** `cloudShade()` in `lib/stage.js` takes a part of the sunlight away, as a function of the place in the world and the time. The number comes from a mood and goes through `PLAIN` and `AIRS` in `luma/valley.js` and `weather()` in `luma/vast.js`. Your word can go the same way. The clearings are places in the world, so they need a small uniform array, up to eight.

**Think about two things:**
- The shade is taken away from the *sunlight*. If the shade of the mood is bright, the forest stays bright. So give the mood that you try it with a dark green shade, about `[.42, .55, .52]`.
- Trunks, plants and the ground all have to be darker, and high up, at the height of the crowns, it is bright again. The sun does reach the top of the trees.

**Try it like this.** In `luma/places/cathedral.js`, add `land` from 800 to 900 meters (a floor of 26 meters to each side, a clearing at `[848, 0]` with a radius of 15), and a `light` with a mood of your own. `luma/places/README.md` explains the words. This is only a stage to test your word on. Somebody else will compose the place.

**How I will judge it.** By pictures at `812`, `830`, `846:90` and `880:180`. At 812 and 830 it is dark around me, and the clearing glows in front of me. In the clearing I stand in the light, and the forest around me is dark. And by `same.sh` at five places that do not use the word.
