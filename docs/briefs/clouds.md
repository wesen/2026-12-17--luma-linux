<!-- frame: programmer -->
<!-- who: a programmer who has made graphics for small outdoor games -->
<!-- chapter: pasture -->
<!-- why: Large patches of shade should drift over the open land, so that a wide view gets depth. -->
# The shade of clouds

**Who you are.** You program graphics for small games that take place outdoors. You like things that are simple, and that one feels before one notices them.

**What is missing.** In the Open Pasture one stands on a crest, at 392 metres, and looks over a wide land. It looks flat, because the light is the same everywhere. Near things throw shade, but only up to 24 metres from the visitor.

**What I want.** Large, soft patches of shade drift slowly over the land, as if clouds passed in front of the sun. An artist asks for it with one number in a mood, `clouds: .5`, from 0 to 1. The shade lies on everything that the sun lights: ground, plants, animals and things. Switch it on in the mood `awake`.

**How I will judge it.** By pictures from the crest, at `394:-4:-7`, `398:18:-9` and `374`, and by six pictures at `394:-4:-7` within 30 seconds (`look.mjs --time`). Between 60 and 200 metres I want to see at least two clear patches of light and two of shade. One should be able to follow a patch with the eyes, and never see an edge.
